import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_PROFILES, rankCreators, type Creator } from "./ranking";
import { UNLISTED, type Facet, type MetaResponse, type SearchRequest, type SearchResponse } from "./types";

type Entry = { creator: Creator; vector: Float32Array };

/** Runs once per server instance; a failure is not cached, so the next call retries. */
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () =>
    (pending ??= load().catch((err) => {
      pending = null;
      throw err;
    }));
}

const getCatalog = once(async (): Promise<Entry[]> => {
  const raw = await readFile(path.join(process.cwd(), "data", "catalog.json"), "utf8");
  return (JSON.parse(raw) as (Creator & { embedding: string })[]).map(({ embedding, ...creator }) => {
    const bytes = Uint8Array.from(Buffer.from(embedding, "base64"));
    return { creator, vector: new Float32Array(bytes.buffer) };
  });
});

const getExtractor = once(async () => {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.localModelPath = path.join(process.cwd(), "models");
  env.allowRemoteModels = false;
  return pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
});

async function embed(text: string): Promise<Float32Array> {
  const extract = await getExtractor();
  const out = await extract(text, { pooling: "mean", normalize: true });
  return out.data as Float32Array;
}

/** Vectors are unit length, so the dot product is the cosine similarity. */
function similarity(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

const allows = (selected: string[], value: string) =>
  selected.length === 0 || selected.includes(value || UNLISTED);

export async function searchLocal(req: SearchRequest): Promise<SearchResponse> {
  const start = performance.now();
  const [catalog, vector] = await Promise.all([getCatalog(), embed(req.query)]);

  const candidates = catalog
    .filter(
      ({ creator: c }) =>
        allows(req.platforms, c.platform) && allows(req.regions, c.region) && allows(req.categories, c.category),
    )
    .map((e) => ({ creator: e.creator, similarity: similarity(vector, e.vector) }));

  const ranked = rankCreators(candidates, {
    brand: req.brand ? BRAND_PROFILES[req.brand] : undefined,
    method: req.method,
    salesWeight: req.sales_weight,
    limit: req.limit,
  });
  return { ...ranked, query: req.query, latency_ms: Math.round(performance.now() - start), engine: "local" };
}

export async function getMeta(): Promise<MetaResponse> {
  const catalog = await getCatalog();
  const count = (key: "platform" | "region" | "category"): Facet[] => {
    const counts = new Map<string, number>();
    for (const { creator } of catalog) {
      const value = creator[key] || UNLISTED;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return [...counts]
      .map(([value, n]) => ({ value, count: n }))
      .sort((a, b) => Number(a.value === UNLISTED) - Number(b.value === UNLISTED) || b.count - a.count);
  };
  return {
    total: catalog.length,
    platforms: count("platform"),
    regions: count("region"),
    categories: count("category"),
  };
}

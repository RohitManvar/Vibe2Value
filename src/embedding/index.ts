import { EMBEDDING_CONFIG } from "../config/index.js";

type Extractor = (text: string, options: { pooling: "mean"; normalize: boolean }) => Promise<{ data: unknown }>;

let pending: Promise<Extractor> | null = null;

/** Loads the model once. The first call downloads it (about 23 MB). */
function getExtractor(): Promise<Extractor> {
  pending ??= (async () => {
    const { pipeline } = await import("@huggingface/transformers");
    // q8 matches the precomputed vectors in ui/data/catalog.json.
    return (await pipeline("feature-extraction", EMBEDDING_CONFIG.model, { dtype: "q8" })) as unknown as Extractor;
  })().catch((err) => {
    pending = null;
    throw err;
  });
  return pending;
}

export async function embed(text: string): Promise<number[]> {
  const extract = await getExtractor();
  const output = await extract(text, { pooling: "mean", normalize: true });
  return Array.from(output.data as Float32Array);
}

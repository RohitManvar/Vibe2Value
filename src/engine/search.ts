import { withTransaction, query } from "../db/connection.js";
import { embed } from "../embedding/index.js";
import type { Creator, SearchQuery, SearchResponse } from "../types/index.js";
import { DEFAULT_SALES_WEIGHT, rankCreators } from "./ranking.js";

/**
 * Nearest creators passed on to ranking. Fixed, so that asking for fewer
 * results never changes who is first.
 */
const CANDIDATES = 200;
const UNLISTED = "unlisted";

export async function countCreators(): Promise<number> {
  const result = await query("SELECT COUNT(*) AS total FROM creators;");
  return Number(result.rows[0]?.total ?? 0);
}

function toCreator(row: Record<string, unknown>): Creator {
  return {
    username: row.username as string,
    bio: row.bio as string,
    content_style_tags: (row.content_style_tags as string[]) ?? [],
    projected_score: Number(row.projected_score),
    metrics: {
      follower_count: Number(row.follower_count),
      total_gmv_30d: Number(row.total_gmv_30d),
      avg_views_30d: Number(row.avg_views_30d),
      engagement_rate: Number(row.engagement_rate),
      gpm: Number(row.gpm),
      demographics: {
        major_gender: (row.major_gender as string) ?? "",
        gender_pct: Number(row.gender_pct),
        age_ranges: (row.age_ranges as string[]) ?? [],
      },
    },
    platform: (row.platform as string) ?? "",
    region: (row.region as string) ?? "",
    category: (row.category as string) ?? "",
  };
}

export async function search(input: SearchQuery): Promise<SearchResponse> {
  const start = performance.now();
  const params: unknown[] = [`[${(await embed(input.query)).join(",")}]`];
  const conditions: string[] = [];
  for (const column of ["platform", "region", "category"] as const) {
    const selected = { platform: input.platforms, region: input.regions, category: input.categories }[column];
    if (!selected?.length) continue;
    params.push(selected.map((v) => (v === UNLISTED ? "" : v)));
    conditions.push(`${column} = ANY($${params.length}::text[])`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const rows = await withTransaction(async (client) => {
    // HNSW stops after ef_search rows (40 by default), and filters apply after that.
    await client.query(`SET LOCAL hnsw.ef_search = ${CANDIDATES};`);
    const result = await client.query(
      `SELECT *, 1 - (embedding <=> $1::vector) AS similarity
       FROM creators ${where}
       ORDER BY embedding <=> $1::vector
       LIMIT ${CANDIDATES};`,
      params,
    );
    return result.rows as Record<string, unknown>[];
  });

  const ranked = rankCreators(
    rows.map((row) => ({ creator: toCreator(row), similarity: Number(row.similarity) })),
    {
      brand: input.brand,
      method: input.method ?? "weighted",
      salesWeight: input.salesWeight ?? DEFAULT_SALES_WEIGHT,
      limit: input.limit ?? 20,
    },
  );
  return { ...ranked, query: input.query, latency_ms: Math.round(performance.now() - start), engine: "pgvector" };
}

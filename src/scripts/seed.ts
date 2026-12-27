import { readFileSync } from "node:fs";
import path from "node:path";
import { closePool, withTransaction } from "../db/connection.js";
import { migrate } from "../db/migrate.js";
import type { Creator } from "../types/index.js";

/**
 * Loads ui/data/catalog.json, embeddings included, into Postgres.
 * WARNING: migrate() drops and recreates the creators table.
 */
const catalog = JSON.parse(
  readFileSync(path.resolve(process.cwd(), "ui/data/catalog.json"), "utf8"),
) as (Creator & { embedding: string })[];

await migrate();
await withTransaction(async (client) => {
  for (const c of catalog) {
    const bytes = Uint8Array.from(Buffer.from(c.embedding, "base64"));
    const m = c.metrics;
    await client.query(
      `INSERT INTO creators
        (username, bio, content_style_tags, projected_score, follower_count, total_gmv_30d,
         avg_views_30d, engagement_rate, gpm, major_gender, gender_pct, age_ranges,
         platform, region, category, embedding)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::vector)`,
      [
        c.username, c.bio, c.content_style_tags, c.projected_score, m.follower_count, m.total_gmv_30d,
        m.avg_views_30d, m.engagement_rate, m.gpm, m.demographics.major_gender, m.demographics.gender_pct,
        m.demographics.age_ranges, c.platform, c.region, c.category,
        `[${Array.from(new Float32Array(bytes.buffer)).join(",")}]`,
      ],
    );
  }
});
console.log(`Seeded ${catalog.length} creators.`);
await closePool();

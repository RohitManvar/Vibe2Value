import { parseArgs } from "node:util";
import { closePool } from "../db/connection.js";
import { search } from "../engine/index.js";

/** npm run search -- "street food recipes" --category food --limit 5 [--rrf] */
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    category: { type: "string", multiple: true },
    limit: { type: "string", default: "10" },
    rrf: { type: "boolean", default: false },
  },
});

const { results, total, latency_ms } = await search({
  query: positionals.join(" ") || "Affordable home decor for small apartments",
  categories: values.category,
  method: values.rrf ? "rrf" : "weighted",
  limit: Number(values.limit),
});
console.log(`${total} matches in ${latency_ms}ms`);
console.table(
  results.map((r) => ({
    creator: r.username, category: r.category, fit: r.scores.fit_score,
    sales: r.scores.projected_score, score: r.scores.final_score, gmv: r.metrics.total_gmv_30d,
  })),
);
await closePool();

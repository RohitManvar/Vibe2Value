/**
 * Builds ui/data/catalog.json from data/creators.json and data/dataset.json:
 * one clean list of creators, each with its embedding. The output is committed.
 * Both the web app and the pgvector seed script read it.
 *
 *   npm run catalog
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";

const ui = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => JSON.parse(readFileSync(path.join(ui, "..", "data", f), "utf8"));

/** Average sales of the hackathon creators at each projected score. */
const salesByScore = new Map();
for (const c of read("creators.json")) {
  if (c.metrics.total_gmv_30d > 0) {
    salesByScore.set(c.projected_score, [...(salesByScore.get(c.projected_score) ?? []), c.metrics.total_gmv_30d]);
  }
}
const curve = [...salesByScore]
  .map(([score, sales]) => [score, sales.reduce((a, b) => a + b) / sales.length])
  .sort((a, b) => a[0] - b[0]);

/**
 * Generated profiles have no sales data. Estimate it from the same curve, so
 * that equal scores mean similar sales, and cap it at $0.50 a view, about the most
 * any hackathon creator earns.
 */
function estimateSales(score, views) {
  const [lowScore, lowSales] = curve[0];
  const above = curve.findIndex(([s]) => s >= score);
  let sales;
  if (above === -1) sales = curve.at(-1)[1];
  else if (above === 0) sales = lowSales * Math.max(0, (score - 60) / (lowScore - 60 || 1));
  else {
    const [[s0, v0], [s1, v1]] = [curve[above - 1], curve[above]];
    sales = v0 + ((v1 - v0) * (score - s0)) / (s1 - s0);
  }
  return Math.round(Math.min(sales, views * 0.5) / 10) * 10;
}

const listWords = new Intl.ListFormat("en", { type: "conjunction" });

const FEMALE = new Set(["beauty", "fashion", "lifestyle", "food"]);
const MALE = new Set(["sports", "gaming", "tech"]);
const YOUNG = new Set(["gaming", "music", "education"]);
const OLDER = new Set(["travel", "lifestyle", "food"]);

/** First matching tag decides the category of a hackathon profile. */
const CATEGORY_BY_TAG = [
  ["home", ["Home", "Design", "DIY", "Organization", "Smart Home", "Gardening", "Architecture"]],
  ["beauty", ["Beauty", "Skincare", "Makeup"]],
  ["fashion", ["Fashion", "Streetwear", "Vintage"]],
  ["fitness", ["Fitness", "Health", "Wellness", "Running"]],
  ["sports", ["Sports & Outdoors", "Adventure"]],
  ["food", ["Food", "Nutrition"]],
  ["tech", ["Tech", "Gadgets", "AI"]],
  ["travel", ["Travel"]],
  ["gaming", ["Gaming"]],
  ["music", ["Music"]],
  ["education", ["Education", "Science", "Finance", "Career"]],
];

function fromHackathon(c) {
  // Tags are listed most important first, so the earliest one that maps wins.
  const category = c.content_style_tags
    .map((t) => CATEGORY_BY_TAG.find(([, tags]) => tags.includes(t))?.[0])
    .find(Boolean) ?? "lifestyle";
  // Platform and region are not in the source file. Leave them empty, not guessed.
  return { ...c, platform: "", region: "", category };
}

function fromGenerated(r) {
  const engagement = Math.min(r.engagement_rate / 0.15, 1);
  const reach = Math.min(Math.log10(Math.max(r.views, 1)) / Math.log10(2_000_000), 1);
  const gender = FEMALE.has(r.category) ? "FEMALE" : MALE.has(r.category) ? "MALE" : "MIXED";
  const projected_score = Math.round(60 + (engagement * 0.6 + reach * 0.4) * 36);
  const total_gmv_30d = estimateSales(projected_score, r.views);
  return {
    username: r.username,
    // The source has one post title per profile, and many share the same one.
    bio: `Recent post: “${r.content}”. Also covers ${listWords.format(r.tags)}.`,
    text: r.content,
    content_style_tags: [r.category, ...r.tags],
    projected_score,
    metrics: {
      follower_count: r.followers,
      total_gmv_30d,
      avg_views_30d: r.views,
      engagement_rate: r.engagement_rate,
      gpm: r.views ? Math.round((total_gmv_30d / r.views) * 1000) / 1000 : 0,
      demographics: {
        major_gender: gender,
        gender_pct: gender === "MIXED" ? 50 : 65,
        age_ranges: OLDER.has(r.category) ? ["25-34", "35-44"]
          : YOUNG.has(r.category) ? ["18-24", "13-17"] : ["18-24", "25-34"],
      },
    },
    platform: r.platform,
    region: r.region,
    category: r.category,
  };
}

const byName = new Map();
for (const c of [...read("creators.json").map(fromHackathon), ...read("dataset.json").map(fromGenerated)]) {
  byName.set(c.username, c);
}
const creators = [...byName.values()];

env.localModelPath = path.join(ui, "models");
env.allowRemoteModels = false;
const extract = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });

const vectors = [];
for (const c of creators) {
  // One at a time: with the quantized model, batch padding shifts the vectors.
  const text = `${c.text ?? c.bio}\nCategories: ${c.content_style_tags.join(", ")}`;
  const out = await extract(text, { pooling: "mean", normalize: true });
  vectors.push(Buffer.from(new Float32Array(out.data).buffer).toString("base64"));
}

mkdirSync(path.join(ui, "data"), { recursive: true });
const rows = creators.map(({ text: _, ...c }, i) => JSON.stringify({ ...c, embedding: vectors[i] }));
writeFileSync(path.join(ui, "data", "catalog.json"), `[\n${rows.join(",\n")}\n]\n`);
console.log(`catalog: ${creators.length} creators`);

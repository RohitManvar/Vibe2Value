import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { env, pipeline } from "@huggingface/transformers";
import { rankCreators, type Creator } from "../lib/ranking.ts";

/** Real model, real catalog: guards what people see, not only the arithmetic. */
const ui = path.join(import.meta.dirname, "..");
assert.ok(existsSync(path.join(ui, "models")), "Run `node scripts/fetch-model.mjs` first");

env.localModelPath = path.join(ui, "models");
env.allowRemoteModels = false;
const extract = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
const catalog = (JSON.parse(readFileSync(path.join(ui, "data/catalog.json"), "utf8")) as (Creator & { embedding: string })[])
  .map(({ embedding, ...creator }) => ({
    creator,
    vector: new Float32Array(Uint8Array.from(Buffer.from(embedding, "base64")).buffer),
  }));

async function search(brief: string) {
  const q = (await extract(brief, { pooling: "mean", normalize: true })).data as Float32Array;
  return rankCreators(
    catalog.map(({ creator, vector }) => ({ creator, similarity: vector.reduce((s, v, i) => s + v * q[i], 0) })),
    { limit: 60 },
  );
}

const CASES: [brief: string, categories: string[]][] = [
  ["Affordable home decor for small apartments", ["home"]],
  ["Skincare routine for sensitive skin", ["beauty"]],
  ["Home workouts without equipment", ["fitness", "sports"]],
  ["Solo backpacking on a budget", ["travel"]],
  ["gaming", ["gaming"]],
];

for (const [brief, categories] of CASES) {
  test(`"${brief}" puts ${categories.join(" or ")} creators on top`, async () => {
    const top = (await search(brief)).results.slice(0, 3);
    assert.equal(top.length, 3);
    for (const c of top) assert.ok(categories.includes(c.category), `${c.username} is ${c.category}`);
  });
}

test('"calm and minimal" finds minimalists, though no profile uses those words together', async () => {
  const top = (await search("calm and minimal")).results[0];
  assert.match(top.bio, /minimalis/i);
});

test("nonsense matches nobody", async () => {
  assert.equal((await search("asdf qwer zxcv")).total, 0);
});

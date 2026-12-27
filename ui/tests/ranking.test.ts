import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BRAND_PROFILES, rankCreators, type Creator } from "../lib/ranking.ts";

function creator(username: string, over: { gmv?: number; projected?: number; category?: string } = {}): Creator {
  return {
    username, bio: "", content_style_tags: [], platform: "", region: "",
    category: over.category ?? "", projected_score: over.projected ?? 80,
    metrics: {
      follower_count: 1, total_gmv_30d: over.gmv ?? 20_000, avg_views_30d: 1, engagement_rate: 0.05, gpm: 0.4,
      demographics: { major_gender: "FEMALE", gender_pct: 60, age_ranges: ["25-34"] },
    },
  };
}
const names = (r: { results: { username: string }[] }) => r.results.map((c) => c.username);

test("a creator without sales never outranks one with sales", () => {
  for (const method of ["weighted", "rrf"] as const) {
    const ranked = rankCreators([
      { creator: creator("no-sales", { gmv: 0, projected: 100 }), similarity: 0.6 },
      { creator: creator("few-sales", { gmv: 5, projected: 60 }), similarity: 0.42 },
    ], { method, salesWeight: 0 });
    assert.deepEqual(names(ranked), ["few-sales", "no-sales"]);
  }
});

test("a top seller in the wrong niche is not a match", () => {
  const ranked = rankCreators([
    { creator: creator("on-topic", { projected: 65 }), similarity: 0.55 },
    { creator: creator("off-topic", { projected: 100 }), similarity: 0.15 },
  ], { salesWeight: 1 });
  assert.deepEqual(names(ranked), ["on-topic"]);
  assert.equal(ranked.total, 1);
});

test("the balance decides between fit and sales", () => {
  const pool = [
    { creator: creator("fits", { projected: 65 }), similarity: 0.6 },
    { creator: creator("sells", { projected: 95 }), similarity: 0.42 },
  ];
  assert.equal(names(rankCreators(pool, { salesWeight: 0 }))[0], "fits");
  assert.equal(names(rankCreators(pool, { salesWeight: 1 }))[0], "sells");
});

test("a brand adds points but never removes anyone", () => {
  const pool = [
    { creator: creator("a", { category: "gaming" }), similarity: 0.5 },
    { creator: creator("b", { category: "home" }), similarity: 0.5 },
  ];
  const ranked = rankCreators(pool, { brand: BRAND_PROFILES.brand_smart_home });
  assert.deepEqual(names(ranked), ["b", "a"]);
});

test("the shown parts add up to the final score", () => {
  const [r] = rankCreators([{ creator: creator("a", { gmv: 500 }), similarity: 0.5 }], {
    brand: BRAND_PROFILES.brand_smart_home,
  }).results;
  const s = r.scores;
  const sum = (0.4 * s.fit_score + 0.6 * s.projected_score + s.brand_bonus) * s.sales_multiplier;
  assert.ok(Math.abs(sum - s.final_score) < 0.001);
});

test("limit changes how many are returned, not the order or the total", () => {
  const pool = Array.from({ length: 30 }, (_, i) => ({
    creator: creator(`c${i}`, { projected: 60 + i }), similarity: 0.6 - i * 0.005,
  }));
  const few = rankCreators(pool, { limit: 5 });
  const many = rankCreators(pool, { limit: 30 });
  assert.deepEqual(names(few), names(many).slice(0, 5));
  assert.equal(few.total, 30);
});

test("the web app and the API rank with the same code", () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.equal(read("../lib/ranking.ts"), read("../../src/engine/ranking.ts"));
});

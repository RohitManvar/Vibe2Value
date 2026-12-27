/**
 * Ranking: the one place that decides who comes first.
 *
 * Pure functions, no I/O. The Next app and the Express/pgvector API each keep a
 * copy (ui/lib/ranking.ts and src/engine/ranking.ts) because they are deployed
 * separately; ui/tests/ranking.test.ts fails if the two ever differ.
 */

export interface Creator {
  username: string;
  bio: string;
  content_style_tags: string[];
  projected_score: number;
  metrics: {
    follower_count: number;
    total_gmv_30d: number;
    avg_views_30d: number;
    engagement_rate: number;
    gpm: number;
    demographics: { major_gender: string; gender_pct: number; age_ranges: string[] };
  };
  platform: string;
  region: string;
  category: string;
}

export interface BrandProfile {
  id: string;
  label: string;
  industries: string[];
  target_audience: { gender: string; age_ranges: string[] };
}

export interface Scores {
  /** Raw cosine similarity between brief and profile. */
  semantic_score: number;
  /** Cosine similarity rescaled to the 0-1 range the model really uses. */
  fit_score: number;
  /** projected_score rescaled from 60-100 to 0-1. */
  projected_score: number;
  /** Points added for matching the chosen brand, 0 to 0.05. */
  brand_bonus: number;
  /** Multiplier for creators with little or no sales history. */
  sales_multiplier: number;
  final_score: number;
}

export interface RankedCreator extends Creator {
  scores: Scores;
  rank: number;
}

export type Method = "weighted" | "rrf";

export interface RankOptions {
  /** Share of the score that comes from sales, 0-1. The rest is content fit. */
  salesWeight?: number;
  brand?: BrandProfile | undefined;
  method?: Method;
  limit?: number;
}

export const DEFAULT_SALES_WEIGHT = 0.6;
export const MAX_BRAND_BONUS = 0.05;

/** MiniLM puts unrelated text near 0.15 and a strong brief/profile match near 0.65. */
const FIT_FLOOR = 0.15;
const FIT_CEILING = 0.65;

/**
 * To count as a match, a creator needs 70% of the best similarity for this
 * brief. The bounds stop a poor brief from matching everyone and an exact hit
 * from hiding creators who are still close.
 */
const SHARE_OF_BEST = 0.7;
const CUTOFF_MIN = 0.25;
const CUTOFF_MAX = 0.4;

const RRF_K = 60;

export const BRAND_PROFILES: Record<string, BrandProfile> = {
  brand_smart_home: {
    id: "brand_smart_home",
    label: "Smart Home",
    industries: ["Home"],
    target_audience: { gender: "FEMALE", age_ranges: ["25-34", "35-44"] },
  },
  brand_active_life: {
    id: "brand_active_life",
    label: "Active Life",
    industries: ["Sports", "Health", "Fitness"],
    target_audience: { gender: "MALE", age_ranges: ["18-24", "25-34"] },
  },
  brand_glow_beauty: {
    id: "brand_glow_beauty",
    label: "Glow Beauty",
    industries: ["Beauty", "Fashion"],
    target_audience: { gender: "FEMALE", age_ranges: ["18-24", "25-34"] },
  },
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const round4 = (n: number) => Math.round(n * 1e4) / 1e4;

export function normalizeFit(similarity: number): number {
  return clamp01((similarity - FIT_FLOOR) / (FIT_CEILING - FIT_FLOOR));
}

export function normalizeProjectedScore(score: number): number {
  return clamp01((score - 60) / 40);
}

export function salesMultiplier(gmv: number): number {
  if (gmv <= 0) return 0.25;
  if (gmv < 1000) return 0.6;
  return 1;
}

/** 0-1: industry counts half, audience gender 0.3, audience age 0.2. */
export function brandAffinity(creator: Creator, brand?: BrandProfile): number {
  if (!brand) return 0;
  const tags = [creator.category, ...creator.content_style_tags].map((t) => t.toLowerCase());
  const { major_gender, age_ranges } = creator.metrics.demographics;
  let score = 0;
  if (brand.industries.some((i) => tags.some((t) => t.includes(i.toLowerCase())))) score += 0.5;
  if (brand.target_audience.gender === major_gender.toUpperCase()) score += 0.3;
  if (age_ranges.some((a) => brand.target_audience.age_ranges.includes(a))) score += 0.2;
  return score;
}

type Sortable = {
  metrics: { total_gmv_30d: number };
  scores: { final_score: number };
  username: string;
};

/** Anyone with sales comes before anyone without, then by score. */
export function compareCreators(a: Sortable, b: Sortable): number {
  const hasSales = (c: Sortable) => (c.metrics.total_gmv_30d > 0 ? 1 : 0);
  return (
    hasSales(b) - hasSales(a) ||
    b.scores.final_score - a.scores.final_score ||
    a.username.localeCompare(b.username)
  );
}

export function rankCreators(
  candidates: { creator: Creator; similarity: number }[],
  options: RankOptions = {},
): { results: RankedCreator[]; total: number } {
  const { brand, method = "weighted", limit = 20 } = options;
  const w = clamp01(options.salesWeight ?? DEFAULT_SALES_WEIGHT);

  // Relevance gate: a top seller in the wrong niche is not a result.
  const best = candidates.reduce((m, c) => Math.max(m, c.similarity), 0);
  const cutoff = Math.min(CUTOFF_MAX, Math.max(CUTOFF_MIN, best * SHARE_OF_BEST));
  const matches = candidates.filter((c) => c.similarity >= cutoff);

  const rankBy = (value: (c: (typeof matches)[number]) => number) =>
    new Map([...matches].sort((a, b) => value(b) - value(a)).map((c, i) => [c.creator.username, i + 1]));
  const fitRank = method === "rrf" ? rankBy((c) => c.similarity) : null;
  const salesRank = method === "rrf" ? rankBy((c) => c.creator.projected_score) : null;

  const scored = matches.map(({ creator, similarity }): RankedCreator => {
    const fit = normalizeFit(similarity);
    const sales = normalizeProjectedScore(creator.projected_score);
    const bonus = brandAffinity(creator, brand) * MAX_BRAND_BONUS;
    const multiplier = salesMultiplier(creator.metrics.total_gmv_30d);

    let base: number;
    if (fitRank && salesRank) {
      // Scaled so that first place on both lists scores 1.
      const rr = (r: number) => (RRF_K + 1) / (RRF_K + r);
      base =
        (1 - w) * rr(fitRank.get(creator.username)!) + w * rr(salesRank.get(creator.username)!);
    } else {
      base = (1 - w) * fit + w * sales;
    }

    return {
      ...creator,
      rank: 0,
      scores: {
        semantic_score: round4(similarity),
        fit_score: round4(fit),
        projected_score: round4(sales),
        brand_bonus: round4(bonus),
        sales_multiplier: multiplier,
        final_score: round4(clamp01((base + bonus) * multiplier)),
      },
    };
  });

  scored.sort(compareCreators);
  return {
    total: scored.length,
    results: scored.slice(0, limit).map((c, i) => ({ ...c, rank: i + 1 })),
  };
}

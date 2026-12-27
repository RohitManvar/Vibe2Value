/**
 * Normalize projected_score from dataset range [60, 100] to [0, 1].
 *
 * The dataset provides pre-computed projected_score values.
 * We just normalize them into a comparable range for hybrid scoring.
 */
export function normalizeProjectedScore(score: number): number {
  const clamped = Math.max(60, Math.min(100, score));
  return (clamped - 60) / 40;
}

type Scored = { metrics: { total_gmv_30d: number }; scores: { final_score: number } };

/**
 * Sort order for results: every creator with sales comes before every creator
 * without, then by final score. A score penalty alone cannot guarantee that.
 */
export function compareCreators(a: Scored, b: Scored): number {
  const hasSales = (c: Scored) => (c.metrics.total_gmv_30d > 0 ? 1 : 0);
  return hasSales(b) - hasSales(a) || b.scores.final_score - a.scores.final_score;
}

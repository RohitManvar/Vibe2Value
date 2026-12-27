import { UNLISTED } from "./types";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const NAMES: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube", [UNLISTED]: "Not listed" };

export const count = (n: number) => compact.format(n);
export const money = (n: number) => `$${compact.format(n)}`;
export const percent = (n: number) => `${(n * 100).toFixed(1)}%`;
export const points = (n: number) => Math.round(n * 100);
/** Display name for a platform, category or region. Region codes stay in capitals. */
export const label = (v: string) => NAMES[v] ?? v.charAt(0).toUpperCase() + v.slice(1);

export function audience(d: { major_gender: string; gender_pct: number; age_ranges: string[] }) {
  const gender = { FEMALE: `${d.gender_pct}% women`, MALE: `${d.gender_pct}% men` }[d.major_gender] ?? "Mixed";
  return `${gender}, ages ${d.age_ranges.join(" and ")}`;
}

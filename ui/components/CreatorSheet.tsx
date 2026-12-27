import { Search } from "lucide-react";
import { audience, count, label, money, percent, points } from "@/lib/format";
import type { RankedCreator } from "@/lib/types";
import { Meter, SaveButton } from "./CreatorRow";
import Sheet from "./Sheet";

export default function CreatorSheet({ creator: c, salesWeight, brandLabel, saved, onToggle, onSimilar, onClose }: {
  creator: RankedCreator;
  salesWeight: number;
  brandLabel?: string;
  saved: boolean;
  onToggle: () => void;
  onSimilar: () => void;
  onClose: () => void;
}) {
  const s = c.scores;
  const lines: [string, string][] = [
    [`Content fit, ${points(s.fit_score)} × ${points(1 - salesWeight)}%`, (s.fit_score * (1 - salesWeight) * 100).toFixed(1)],
    [`Sales record, ${points(s.projected_score)} × ${points(salesWeight)}%`, (s.projected_score * salesWeight * 100).toFixed(1)],
  ];
  if (brandLabel) lines.push([`Match with ${brandLabel} audience`, `+${(s.brand_bonus * 100).toFixed(1)}`]);
  if (s.sales_multiplier < 1) {
    lines.push([c.metrics.total_gmv_30d > 0 ? "Under $1K in sales" : "No recorded sales", `× ${s.sales_multiplier}`]);
  }

  const facts: [string, string][] = [
    ["Sales, 30 days", money(c.metrics.total_gmv_30d)],
    ["Followers", count(c.metrics.follower_count)],
    ["Average views", count(c.metrics.avg_views_30d)],
    ["Engagement", percent(c.metrics.engagement_rate)],
    ["Sales per 1K views", c.metrics.avg_views_30d ? money((c.metrics.total_gmv_30d / c.metrics.avg_views_30d) * 1000) : "None"],
    ["Audience", audience(c.metrics.demographics)],
    ["Platform", c.platform ? label(c.platform) : "Not listed"],
    ["Region", c.region || "Not listed"],
  ];

  return (
    <Sheet title={c.username} onClose={onClose}>
      <p className="text-lg leading-relaxed">{c.bio}</p>
      <p className="mt-3 text-[15px] text-muted">{c.content_style_tags.map(label).join(", ")}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <SaveButton saved={saved} name={c.username} onToggle={onToggle} wide />
        <button onClick={onSimilar} className="flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-[15px] font-medium hover:border-muted">
          <Search size={17} /> Find similar
        </button>
      </div>

      <h3 className="mt-9 text-[17px] font-semibold">Why this creator is number {c.rank}</h3>
      <div className="mt-4 flex flex-col gap-2">
        <Meter name="Fit" value={s.fit_score} color="var(--fit)" />
        <Meter name="Sales" value={s.projected_score} color="var(--sales)" />
      </div>
      <dl className="mt-4 text-[15px]">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-1.5">
            <dt className="text-muted">{k}</dt>
            <dd >{v}</dd>
          </div>
        ))}
        <div className="mt-1.5 flex justify-between gap-4 border-t border-line pt-3 font-semibold">
          <dt>Score out of 100</dt>
          <dd >{(s.final_score * 100).toFixed(1)}</dd>
        </div>
      </dl>

      <h3 className="mt-9 text-[17px] font-semibold">Numbers</h3>
      <dl className="mt-2 text-[15px]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5 last:border-0">
            <dt className="shrink-0 text-muted">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}

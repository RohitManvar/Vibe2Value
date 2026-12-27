"use client";

import { money, points } from "@/lib/format";
import type { RankedCreator } from "@/lib/types";

const W = 340;
const H = 300;
const PAD = { left: 34, right: 14, top: 14, bottom: 38 };
const x = (v: number) => PAD.left + v * (W - PAD.left - PAD.right);
const y = (v: number) => H - PAD.bottom - v * (H - PAD.top - PAD.bottom);

/** Every result placed by its two scores. Top right is what a brand wants. */
export default function FitMap({ results, active, onActive, onOpen }: {
  results: RankedCreator[];
  active: string | null;
  onActive: (username: string | null) => void;
  onOpen: (creator: RankedCreator) => void;
}) {
  const current = results.find((r) => r.username === active) ?? results[0];
  // Draw the active and top-ranked dots last so they are never covered.
  const ordered = [...results].sort(
    (a, b) => Number(a === current) - Number(b === current) || b.rank - a.rank,
  );

  return (
    <figure>
      <figcaption className="text-[15px] font-semibold">Content fit against sales record</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`Chart of ${results.length} creators by content fit and sales record. The same scores are in the results list.`}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t} stroke="var(--line)" strokeWidth={1}>
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(1)} opacity={t ? 0.6 : 1} />
            <line x1={x(0)} x2={x(1)} y1={y(t)} y2={y(t)} opacity={t ? 0.6 : 1} />
          </g>
        ))}
        <g fill="var(--muted)" fontSize={11.5}>
          {[0, 50, 100].map((t) => (
            <g key={t}>
              <text x={x(t / 100)} y={y(0) + 15} textAnchor={t === 100 ? "end" : "middle"}>{t}</text>
              {t > 0 && <text x={x(0) - 6} y={y(t / 100) + 4} textAnchor="end">{t}</text>}
            </g>
          ))}
          <text x={(x(0) + x(1)) / 2} y={H - 5} textAnchor="middle">Content fit</text>
          <text transform={`translate(9 ${(y(0) + y(1)) / 2}) rotate(-90)`} textAnchor="middle">Sales record</text>
        </g>
        {ordered.map((r) => {
          const on = r === current;
          const cx = x(r.scores.fit_score);
          const cy = y(r.scores.projected_score);
          return (
            <g key={r.username} className="cursor-pointer" onPointerEnter={() => onActive(r.username)} onClick={() => onOpen(r)}>
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              <circle className="dot" cx={cx} cy={cy} r={on ? 10 : 5} fill={on ? "var(--ink)" : "var(--muted)"} stroke="var(--surface)" strokeWidth={2} />
              {on && (
                <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--surface)" pointerEvents="none">{r.rank}</text>
              )}
            </g>
          );
        })}
      </svg>
      {current && (
        <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-muted">
          <span className="block truncate text-[15px] font-medium text-ink">{current.username}</span>
          Fit {points(current.scores.fit_score)}, sales {points(current.scores.projected_score)}, {money(current.metrics.total_gmv_30d)} sold in 30 days
        </p>
      )}
    </figure>
  );
}

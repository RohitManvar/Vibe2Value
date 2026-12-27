import { Bookmark } from "lucide-react";
import { count, label, money, points } from "@/lib/format";
import type { RankedCreator } from "@/lib/types";

export function Meter({ name, value, color }: { name: string; value: number; color: string }) {
  return (
    <div className="grid grid-cols-[2.6rem_1fr_1.75rem] items-center gap-2 text-sm">
      <span className="text-muted">{name}</span>
      <span className="h-1.5 rounded-full bg-sunken">
        <span className="bar block h-full rounded-full" style={{ width: `${value * 100}%`, background: color }} />
      </span>
      <span className="text-right">{points(value)}</span>
    </div>
  );
}

export function SaveButton({ saved, name, onToggle, wide }: { saved: boolean; name: string; onToggle: () => void; wide?: boolean }) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={wide ? undefined : `Shortlist ${name}`}
      title={wide ? undefined : saved ? "Remove from shortlist" : "Add to shortlist"}
      className={wide
        ? "flex h-11 items-center gap-2 rounded-lg bg-action px-4 text-[15px] font-medium text-on-action"
        : "relative z-10 grid size-11 place-items-center rounded-lg hover:bg-sunken"}
    >
      <Bookmark size={wide ? 17 : 19} fill={saved ? "currentColor" : "none"} />
      {wide && (saved ? "Remove from shortlist" : "Add to shortlist")}
    </button>
  );
}

export default function CreatorRow({ creator: c, active, saved, onActive, onOpen, onToggle }: {
  creator: RankedCreator;
  active: boolean;
  saved: boolean;
  onActive: () => void;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const facts = [label(c.category), c.platform && label(c.platform), c.region, `${count(c.metrics.follower_count)} followers`].filter(Boolean);
  return (
    <li
      onPointerEnter={onActive}
      onFocus={onActive}
      className={`relative grid grid-cols-[1.75rem_1fr_auto] gap-x-3 gap-y-3 border-b border-line px-4 py-5 last:border-b-0 sm:px-5 md:grid-cols-[1.75rem_minmax(0,1fr)_11.5rem_4.5rem_2.75rem] md:items-center md:gap-x-5 ${active ? "bg-ground" : ""}`}
    >
      <span className="pt-0.5 text-lg font-semibold text-muted md:self-start">{c.rank}</span>
      <div className="min-w-0">
        <h3 className="truncate text-[17px] font-semibold">
          {/* The button covers the whole row; the bookmark sits above it. */}
          <button onClick={onOpen} className="max-w-full truncate text-left after:absolute after:inset-0">{c.username}</button>
        </h3>
        <p className="mt-0.5 text-sm text-muted">{facts.join(" · ")}</p>
        <p className="mt-2 line-clamp-2 text-[15px] leading-snug">{c.bio}</p>
      </div>
      <div className="col-start-2 col-end-4 row-start-2 flex flex-col gap-1.5 md:col-auto md:row-auto">
        <Meter name="Fit" value={c.scores.fit_score} color="var(--fit)" />
        <Meter name="Sales" value={c.scores.projected_score} color="var(--sales)" />
      </div>
      <div className="col-start-2 col-end-4 row-start-3 flex items-baseline gap-2 md:col-auto md:row-auto md:block md:text-right">
        <span className="text-lg font-semibold">{money(c.metrics.total_gmv_30d)}</span>
        <span className="text-sm text-muted md:block">in 30 days</span>
      </div>
      <div className="col-start-3 row-start-1 -mr-2 -mt-2 md:col-auto md:row-auto md:m-0">
        <SaveButton saved={saved} name={c.username} onToggle={onToggle} />
      </div>
    </li>
  );
}

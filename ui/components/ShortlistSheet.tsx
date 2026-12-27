import { Download, X } from "lucide-react";
import { audience, count, label, money, percent } from "@/lib/format";
import { toCsv } from "@/lib/shortlist";
import type { Creator } from "@/lib/types";
import Sheet from "./Sheet";

function download(items: Creator[]) {
  const url = URL.createObjectURL(new Blob(["\ufeff", toCsv(items)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "creator-shortlist.csv" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ShortlistSheet({ items, onRemove, onClear, onClose }: {
  items: Creator[];
  onRemove: (c: Creator) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const sum = (f: (c: Creator) => number) => items.reduce((t, c) => t + f(c), 0);
  return (
    <Sheet title="Shortlist" onClose={onClose} width="58rem">
      {items.length === 0 ? (
        <p className="max-w-sm text-[17px] leading-relaxed text-muted">
          Nothing here yet. Use the bookmark next to a creator to save them, then compare and export them here.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[17px]">
              {items.length} {items.length === 1 ? "creator" : "creators"}, {money(sum((c) => c.metrics.total_gmv_30d))} sold in 30 days, {count(sum((c) => c.metrics.follower_count))} followers
            </p>
            <div className="flex gap-2.5">
              <button onClick={onClear} className="h-11 rounded-lg px-3 text-[15px] font-medium text-muted hover:bg-sunken">Clear all</button>
              <button onClick={() => download(items)} className="flex h-11 items-center gap-2 rounded-lg bg-action px-4 text-[15px] font-medium text-on-action">
                <Download size={17} /> Export CSV
              </button>
            </div>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-[15px]">
              <thead className="text-sm text-muted">
                <tr className="border-b border-line [&>th]:py-2.5 [&>th]:pr-5 [&>th]:font-medium">
                  <th>Creator</th><th className="text-right">Sales, 30 days</th><th className="text-right">Followers</th>
                  <th className="text-right">Engagement</th><th>Audience</th><th><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody >
                {items.map((c) => (
                  <tr key={c.username} className="border-b border-line [&>td]:py-3 [&>td]:pr-5">
                    <td>
                      <span className="block font-medium">{c.username}</span>
                      <span className="text-sm text-muted">{[label(c.category), c.platform && label(c.platform), c.region].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td className="text-right">{money(c.metrics.total_gmv_30d)}</td>
                    <td className="text-right">{count(c.metrics.follower_count)}</td>
                    <td className="text-right">{percent(c.metrics.engagement_rate)}</td>
                    <td className="text-sm">{audience(c.metrics.demographics)}</td>
                    <td className="!pr-0">
                      <button onClick={() => onRemove(c)} aria-label={`Remove ${c.username}`} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken">
                        <X size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Sheet>
  );
}

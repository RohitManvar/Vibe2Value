"use client";

import { Bookmark, ChevronDown, Play, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INTRO_REPLAY } from "@/lib/intro";
import { BRAND_PROFILES, DEFAULT_SALES_WEIGHT } from "@/lib/ranking";
import { useShortlist } from "@/lib/shortlist";
import { MAX_RESULTS, type MetaResponse, type RankedCreator, type SearchResponse } from "@/lib/types";
import CreatorRow from "./CreatorRow";
import CreatorSheet from "./CreatorSheet";
import FilterMenu from "./FilterMenu";
import FitMap from "./FitMap";
import Logo from "./Logo";
import ShortlistSheet from "./ShortlistSheet";

const EXAMPLES = [
  "Affordable home decor for small apartments",
  "Skincare routine for sensitive skin",
  "Home workouts without equipment",
  "Solo backpacking on a budget",
];
const PAGE = 20;

interface Params {
  query: string;
  brand: string;
  sales: number;
  platforms: string[];
  regions: string[];
  categories: string[];
  limit: number;
}

const DEFAULTS: Params = {
  query: EXAMPLES[0], brand: "", sales: DEFAULT_SALES_WEIGHT, platforms: [], regions: [], categories: [], limit: PAGE,
};

function fromUrl(): Params {
  const p = new URLSearchParams(window.location.search);
  const list = (k: string) => p.get(k)?.split(",").filter(Boolean) ?? [];
  const sales = Number(p.get("sales") ?? DEFAULT_SALES_WEIGHT * 100) / 100;
  return {
    ...DEFAULTS,
    query: p.get("q")?.trim().slice(0, 300) || DEFAULTS.query,
    brand: p.get("brand")! in BRAND_PROFILES ? p.get("brand")! : "",
    sales: sales >= 0 && sales <= 1 ? sales : DEFAULT_SALES_WEIGHT,
    platforms: list("platform"),
    regions: list("region"),
    categories: list("category"),
  };
}

function toUrl(p: Params): string {
  const q = new URLSearchParams();
  if (p.query !== DEFAULTS.query) q.set("q", p.query);
  if (p.brand) q.set("brand", p.brand);
  if (p.sales !== DEFAULTS.sales) q.set("sales", String(Math.round(p.sales * 100)));
  if (p.platforms.length) q.set("platform", p.platforms.join(","));
  if (p.regions.length) q.set("region", p.regions.join(","));
  if (p.categories.length) q.set("category", p.categories.join(","));
  return q.size ? `/?${q}` : "/";
}

export default function SearchApp({ meta }: { meta: MetaResponse }) {
  const [params, setParams] = useState<Params | null>(null);
  const [draft, setDraft] = useState(DEFAULTS.query);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState<RankedCreator | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lastSales = useRef(DEFAULTS.sales);
  const shortlist = useShortlist();
  const p = params ?? DEFAULTS;

  // The address bar holds the whole search, so any result page can be shared.
  useEffect(() => {
    const load = () => {
      const next = fromUrl();
      setParams(next);
      setDraft(next.query);
    };
    load();
    window.addEventListener("popstate", load);
    return () => window.removeEventListener("popstate", load);
  }, []);

  useEffect(() => {
    if (!params) return;
    const abort = new AbortController();
    const url = toUrl(params);
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, "", url);

    // Only the slider fires many changes in a row.
    const delay = lastSales.current === params.sales ? 0 : 180;
    lastSales.current = params.sales;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abort.signal,
          body: JSON.stringify({
            query: params.query, brand: params.brand || undefined, sales_weight: params.sales,
            platforms: params.platforms, regions: params.regions, categories: params.categories, limit: params.limit,
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) throw new Error(body?.error ?? "Search is not working right now. Try again in a moment.");
        setData(body);
        setError(null);
        setActive(null);
      } catch (err) {
        if (abort.signal.aborted) return;
        setError(err instanceof TypeError ? "Could not connect. Check your internet and try again." : (err as Error).message);
      }
      if (!abort.signal.aborted) setLoading(false);
    }, delay);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [params, attempt]);

  const update = (patch: Partial<Params>) => setParams({ ...p, limit: PAGE, ...patch });
  const search = (query: string) => {
    const clean = query.trim();
    if (clean.length < 2) return;
    setDraft(clean);
    update({ query: clean });
  };
  const filtered = p.platforms.length + p.regions.length + p.categories.length > 0;
  const clearFilters = () => update({ platforms: [], regions: [], categories: [] });
  const results = data?.results ?? [];

  return (
    <div className="mx-auto max-w-[80rem] px-4 sm:px-8">
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <nav className="-mr-3 flex items-center gap-1 text-[15px]">
          <Link href="/about" className="flex h-11 items-center rounded-lg px-3 hover:bg-sunken">How it works</Link>
          <button onClick={() => setListOpen(true)} aria-label={`Shortlist, ${shortlist.items.length} saved`} className="flex h-11 items-center gap-2 rounded-lg px-3 hover:bg-sunken">
            <Bookmark size={18} />
            <span className="hidden sm:inline">Shortlist</span>
            {shortlist.items.length > 0 && <span className="font-semibold">{shortlist.items.length}</span>}
          </button>
        </nav>
      </header>

      <main>
        <h1 className="mt-8 text-[min(2.5rem,9.3vw)] font-semibold leading-[1.05] tracking-[-0.03em] sm:mt-14 sm:text-6xl">
          Describe the creator. <span className="block">See who sells.</span>
        </h1>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); search(draft); }}
          className="mt-7 flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-ink sm:mt-9"
        >
          <Search size={21} className="ml-3 hidden shrink-0 text-muted sm:block" />
          <input
            type="search"
            value={draft}
            maxLength={300}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Describe the creator you need"
            placeholder="Calm, minimal home creator for young renters"
            className="h-12 min-w-0 flex-1 bg-transparent px-2 text-[17px] outline-none placeholder:text-muted sm:text-lg"
          />
          <button className="h-12 rounded-xl bg-action px-5 font-medium text-on-action sm:px-7">Search</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-[15px]">
          {EXAMPLES.filter((e) => e !== p.query).slice(0, 3).map((e) => (
            <button key={e} onClick={() => search(e)} className="min-h-8 text-left text-muted underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink">{e}</button>
          ))}
        </div>

        <section aria-label="Refine" className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-2 gap-2.5 sm:flex">
            <div className="relative">
              <select
                aria-label="Brand profile"
                value={p.brand}
                onChange={(e) => update({ brand: e.target.value })}
                className={`h-11 w-full appearance-none rounded-lg border bg-surface pl-3.5 pr-9 text-[15px] ${p.brand ? "border-ink font-medium" : "border-line hover:border-muted"}`}
              >
                <option value="">Any brand</option>
                {Object.values(BRAND_PROFILES).map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-3.5 text-muted" />
            </div>
            <FilterMenu name="Category" options={meta.categories} selected={p.categories} onChange={(categories) => update({ categories })} />
            <FilterMenu name="Platform" options={meta.platforms} selected={p.platforms} onChange={(platforms) => update({ platforms })} />
            <FilterMenu name="Region" options={meta.regions} selected={p.regions} onChange={(regions) => update({ regions })} />
            {filtered && <button onClick={clearFilters} className="h-11 px-2 text-left text-[15px] text-muted hover:text-ink">Clear filters</button>}
          </div>
          <label className="block w-full lg:w-[22rem]">
            <span className="flex justify-between text-[15px]">
              <span>Content fit <b className="font-semibold">{Math.round((1 - p.sales) * 100)}%</b></span>
              <span>Sales record <b className="font-semibold">{Math.round(p.sales * 100)}%</b></span>
            </span>
            {/* Dragging toward a label gives that label more weight. */}
            <input
              type="range" min={0} max={100} step={5}
              value={Math.round((1 - p.sales) * 100)}
              onChange={(e) => update({ sales: Math.round(100 - Number(e.target.value)) / 100 })}
              aria-label="Weight of content fit, the rest goes to sales record"
              className="balance mt-3 block w-full"
              style={{ "--split": `${Math.round((1 - p.sales) * 100)}%` } as React.CSSProperties}
            />
          </label>
        </section>

        <div className="mt-8 flex min-h-7 items-baseline justify-between gap-4" aria-live="polite">
          {data && !error && (
            <h2 className="text-lg font-semibold">
              {data.total === 0 ? "No creators match" : `${data.total} ${data.total === 1 ? "creator matches" : "creators match"}`}
              <span className="font-normal text-muted"> out of {meta.total}</span>
            </h2>
          )}
        </div>

        {error ? (
          <div role="alert" className="mt-3 rounded-2xl border border-line bg-surface p-6">
            <p className="text-[17px] text-danger">{error}</p>
            <button onClick={() => setAttempt((n) => n + 1)} className="mt-4 h-11 rounded-lg bg-action px-5 font-medium text-on-action">Try again</button>
          </div>
        ) : !data ? (
          <div aria-label="Loading results" className="mt-3 rounded-2xl border border-line bg-surface">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="animate-pulse border-b border-line p-6 last:border-0">
                <div className="h-5 w-48 rounded bg-sunken" />
                <div className="mt-3 h-4 w-3/4 rounded bg-sunken" />
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-line bg-surface p-6">
            <p className="max-w-lg text-[17px] leading-relaxed">
              {filtered
                ? "Nobody fits this brief with these filters on."
                : "Nobody in the catalog is close to this brief. Name a topic, a style or an audience, such as “budget skincare for students”."}
            </p>
            {filtered && <button onClick={clearFilters} className="mt-4 h-11 rounded-lg bg-action px-5 font-medium text-on-action">Clear filters</button>}
          </div>
        ) : (
          <div className={`mt-3 grid items-start gap-6 transition-opacity lg:grid-cols-[minmax(0,1fr)_22rem] ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            <div className="min-w-0">
              <ol className="overflow-hidden rounded-2xl border border-line bg-surface">
                {results.map((c) => (
                  <CreatorRow
                    key={c.username}
                    creator={c}
                    active={active === c.username}
                    saved={shortlist.has(c.username)}
                    onActive={() => setActive(c.username)}
                    onOpen={() => setOpen(c)}
                    onToggle={() => shortlist.toggle(c)}
                  />
                ))}
              </ol>
              {data.total > results.length && results.length < MAX_RESULTS && (
                <button onClick={() => update({ limit: Math.min(p.limit + PAGE, MAX_RESULTS) })} className="mt-4 h-12 w-full rounded-xl border border-line bg-surface font-medium hover:border-muted">
                  Show more
                </button>
              )}
            </div>
            <aside className="sticky top-6 hidden rounded-2xl border border-line bg-surface p-5 lg:block">
              <FitMap results={results} active={active} onActive={setActive} onOpen={setOpen} />
            </aside>
          </div>
        )}
      </main>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line py-8 text-[15px] text-muted">
        <p>Demo catalog of {meta.total} sample creators. Names and sales figures are not real people or accounts.</p>
        <div className="flex items-center gap-6">
          <button onClick={() => window.dispatchEvent(new Event(INTRO_REPLAY))} className="flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 font-medium text-ink hover:border-muted">
            <Play size={16} /> Watch intro
          </button>
          <a href="https://github.com/RohitManvar/Vibe2Value" className="underline underline-offset-4 hover:text-ink">Source code</a>
        </div>
      </footer>

      {open && (
        <CreatorSheet
          key={open.username}
          creator={open}
          salesWeight={p.sales}
          brandLabel={p.brand ? BRAND_PROFILES[p.brand].label : undefined}
          saved={shortlist.has(open.username)}
          onToggle={() => shortlist.toggle(open)}
          onSimilar={() => { search(open.bio.slice(0, 280)); setOpen(null); window.scrollTo({ top: 0 }); }}
          onClose={() => setOpen(null)}
        />
      )}
      {listOpen && (
        <ShortlistSheet items={shortlist.items} onRemove={shortlist.toggle} onClear={shortlist.clear} onClose={() => setListOpen(false)} />
      )}
    </div>
  );
}

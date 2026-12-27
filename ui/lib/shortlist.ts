"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Creator } from "./types";

const KEY = "v2v.shortlist";
const EMPTY: Creator[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Creator[] } = { raw: null, value: EMPTY };

function read(): Creator[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) {
      const parsed: unknown = raw ? JSON.parse(raw) : EMPTY;
      cache = { raw, value: Array.isArray(parsed) ? parsed : EMPTY };
    }
  } catch {
    // Storage blocked or corrupt: keep whatever this tab already has.
  }
  return cache.value;
}

function write(value: Creator[]) {
  const raw = JSON.stringify(value);
  cache = { raw, value };
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // The list still works until the tab closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useShortlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((c: Creator) => {
    const now = read();
    write(now.some((i) => i.username === c.username) ? now.filter((i) => i.username !== c.username) : [...now, c]);
  }, []);
  const clear = useCallback(() => write([]), []);
  return { items, toggle, clear, has: (username: string) => items.some((i) => i.username === username) };
}

export function toCsv(items: Creator[]): string {
  const cell = (v: string | number) => {
    // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
    const s = typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : String(v);
    return `"${s.replaceAll('"', '""')}"`;
  };
  const rows = items.map((c) => [
    c.username, c.platform, c.region, c.category, c.metrics.follower_count, c.metrics.total_gmv_30d,
    c.metrics.avg_views_30d, c.metrics.engagement_rate, c.metrics.demographics.major_gender,
    c.metrics.demographics.age_ranges.join(" "), c.bio,
  ]);
  const head = ["username", "platform", "region", "category", "followers", "sales_30d_usd", "avg_views_30d", "engagement_rate", "audience_gender", "audience_ages", "bio"];
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

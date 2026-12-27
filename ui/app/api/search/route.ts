import { NextResponse } from "next/server";
import { searchLocal } from "@/lib/search";
import { searchRequest, type SearchRequest, type SearchResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const BACKEND_URL = process.env.BACKEND_URL;
const RETRY_AFTER_MS = 60_000;
let backendDownUntil = 0;

/** The pgvector API is optional: if it is missing, slow or broken, return null. */
async function searchBackend(req: SearchRequest): Promise<SearchResponse | null> {
  if (!BACKEND_URL || Date.now() < backendDownUntil) return null;
  try {
    const res = await fetch(`${BACKEND_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as SearchResponse;
    if (data.engine !== "pgvector") throw new Error("backend is an older version");
    return data;
  } catch (err) {
    console.warn("pgvector API unavailable, searching in process:", err instanceof Error ? err.message : err);
    backendDownUntil = Date.now() + RETRY_AFTER_MS;
    return null;
  }
}

export async function POST(request: Request) {
  const parsed = searchRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }
  try {
    return NextResponse.json((await searchBackend(parsed.data)) ?? (await searchLocal(parsed.data)));
  } catch (err) {
    console.error("search failed:", err);
    return NextResponse.json({ error: "Search is not working right now. Try again in a moment." }, { status: 500 });
  }
}

export type { BrandProfile, Creator, Method, RankedCreator } from "../engine/ranking.js";
import type { BrandProfile, Method, RankedCreator } from "../engine/ranking.js";

export interface SearchQuery {
  query: string;
  brand?: BrandProfile | undefined;
  method?: Method | undefined;
  salesWeight?: number | undefined;
  platforms?: string[] | undefined;
  regions?: string[] | undefined;
  categories?: string[] | undefined;
  limit?: number | undefined;
}

export interface SearchResponse {
  results: RankedCreator[];
  /** How many creators matched, not how many were returned. */
  total: number;
  query: string;
  latency_ms: number;
  engine: "pgvector";
}

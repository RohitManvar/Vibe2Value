import { z } from "zod";
import type { RankedCreator } from "./ranking";

export type { BrandProfile, Creator, RankedCreator, Scores } from "./ranking";

/** Filter value for creators whose platform or region is not in the source data. */
export const UNLISTED = "unlisted";
export const MAX_RESULTS = 60;

const list = z.array(z.string().max(40)).max(30).default([]);

export const searchRequest = z.object({
  query: z.string().trim().min(2, "Describe the creator in at least two characters.").max(300, "Keep the brief under 300 characters."),
  brand: z.enum(["brand_smart_home", "brand_active_life", "brand_glow_beauty"]).optional(),
  method: z.enum(["weighted", "rrf"]).default("weighted"),
  sales_weight: z.number().min(0).max(1).default(0.6),
  platforms: list,
  regions: list,
  categories: list,
  limit: z.number().int().min(1).max(MAX_RESULTS).default(20),
});
export type SearchRequest = z.infer<typeof searchRequest>;

export interface SearchResponse {
  results: RankedCreator[];
  /** How many creators matched, not how many were returned. */
  total: number;
  query: string;
  latency_ms: number;
  engine: "local" | "pgvector";
}

export interface Facet { value: string; count: number }
export interface MetaResponse {
  total: number;
  platforms: Facet[];
  regions: Facet[];
  categories: Facet[];
}

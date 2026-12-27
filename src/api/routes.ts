import { Router } from "express";
import { z } from "zod";
import { query } from "../db/connection.js";
import { BRAND_PROFILES, search } from "../engine/index.js";

const router = Router();

const list = z.array(z.string().max(40)).max(30).default([]);
const searchBody = z.object({
  query: z.string().trim().min(2).max(300),
  brand: z.enum(Object.keys(BRAND_PROFILES)).optional(),
  method: z.enum(["weighted", "rrf"]).default("weighted"),
  sales_weight: z.number().min(0).max(1).default(0.6),
  platforms: list,
  regions: list,
  categories: list,
  limit: z.number().int().min(1).max(60).default(20),
});

router.post("/search", async (req, res) => {
  const parsed = searchBody.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    res.status(400).json({ error: `${issue?.path.join(".") || "body"}: ${issue?.message}` });
    return;
  }
  const { brand, sales_weight, ...rest } = parsed.data;
  try {
    res.json(await search({ ...rest, salesWeight: sales_weight, brand: brand ? BRAND_PROFILES[brand] : undefined }));
  } catch (err) {
    console.error("search failed:", err);
    res.status(500).json({ error: "Search failed" });
  }
});

/** Healthy only when the database answers. */
router.get("/health", async (_req, res) => {
  try {
    await query("SELECT 1;");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "database unavailable" });
  }
});

export default router;

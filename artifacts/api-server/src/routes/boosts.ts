import { Router } from "express";
import { db, boostsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { BOOST_TYPES, type BoostType } from "../lib/xp.js";

const router = Router();

router.get("/me/boosts", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const now = new Date();

  const boosts = await db
    .select()
    .from(boostsTable)
    .where(
      and(
        eq(boostsTable.userId, userId),
        gt(boostsTable.expiresAt, now),
      ),
    );

  const result = boosts.map((b) => {
    const meta = BOOST_TYPES[b.type as BoostType] ?? {
      label: b.type,
      desc: "",
    };
    return {
      id: b.id,
      type: b.type,
      label: meta.label,
      desc: meta.desc,
      multiplier: b.multiplier,
      expiresAt: b.expiresAt,
      createdAt: b.createdAt,
    };
  });

  res.json({ boosts: result });
});

router.post("/me/boosts/activate", requireAuth, (_req, res) => {
  res.status(410).json({
    error: "Direct boost activation is no longer supported. Purchase boosts from the Vice Store using Vice Coins.",
  });
});

export default router;

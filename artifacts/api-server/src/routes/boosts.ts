import { Router } from "express";
import { z } from "zod";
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

const activateSchema = z.object({
  type: z.enum([
    "night_owl",
    "rapid_poster",
    "crowd_favorite",
    "streak_multiplier",
    "hype_mode",
  ]),
});

router.post("/me/boosts/activate", requireAuth, async (req, res) => {
  const parsed = activateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid boost type" });
    return;
  }

  const userId = req.user!.id;
  const { type } = parsed.data;
  const meta = BOOST_TYPES[type as BoostType];

  const existing = await db
    .select({ id: boostsTable.id })
    .from(boostsTable)
    .where(
      and(
        eq(boostsTable.userId, userId),
        eq(boostsTable.type, type),
        gt(boostsTable.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "This boost is already active" });
    return;
  }

  const expiresAt = new Date(Date.now() + meta.durationHours * 60 * 60 * 1000);

  const [boost] = await db
    .insert(boostsTable)
    .values({
      userId,
      type,
      multiplier: meta.multiplier,
      expiresAt,
    })
    .returning();

  res.status(201).json({
    boost: {
      id: boost.id,
      type: boost.type,
      label: meta.label,
      desc: meta.desc,
      multiplier: boost.multiplier,
      expiresAt: boost.expiresAt,
      createdAt: boost.createdAt,
    },
  });
});

export default router;

import { Router } from "express";
import { z } from "zod";
import { db, usersTable, purchasesTable, storeItemsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { checkAndUpdateStreak, PUBLIC_USER_FIELDS } from "../lib/xp.js";

const router = Router();

const DEFAULT_NEON_COLORS = [
  "#ff2fa6",
  "#e7c64a",
  "#3ad26b",
  "#ff5b3a",
  "#3a8bd2",
  "#6c4bd4",
];

router.get("/me", requireAuth, async (req, res) => {
  const user = req.user!;
  await checkAndUpdateStreak(user.id, user.gender);

  const [fresh] = await db
    .select(PUBLIC_USER_FIELDS)
    .from(usersTable)
    .where(eq(usersTable.id, user.id))
    .limit(1);

  res.json({ user: fresh ?? user });
});

const characterSchema = z.object({
  gender: z.enum(["male", "female"]).optional(),
  neonColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color (e.g. #ff2fa6)").optional(),
});

router.patch("/me/character", requireAuth, async (req, res) => {
  const parsed = characterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { gender, neonColor } = parsed.data;
  const userId = req.user!.id;

  if (neonColor && !DEFAULT_NEON_COLORS.includes(neonColor)) {
    const purchasedCosmetics = await db
      .select({ metadata: storeItemsTable.metadata })
      .from(purchasesTable)
      .innerJoin(storeItemsTable, eq(purchasesTable.itemId, storeItemsTable.id))
      .where(and(eq(purchasesTable.userId, userId), eq(storeItemsTable.type, "cosmetic")));

    const ownedColors = purchasedCosmetics
      .map((p) => {
        try {
          return (JSON.parse(p.metadata) as Record<string, string>).neonColor ?? null;
        } catch {
          return null;
        }
      })
      .filter(Boolean) as string[];

    if (!ownedColors.includes(neonColor)) {
      res.status(403).json({ error: "Color not unlocked — purchase it in the store first" });
      return;
    }
  }

  const updates: Record<string, string> = {};
  if (gender) updates.gender = gender;
  if (neonColor) updates.neonColor = neonColor;

  if (Object.keys(updates).length === 0) {
    res.json({ user: req.user });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, userId))
    .returning(PUBLIC_USER_FIELDS);

  res.json({ user: updated });
});

export default router;

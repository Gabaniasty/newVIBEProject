import { Router } from "express";
import { z } from "zod";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { checkAndUpdateStreak, PUBLIC_USER_FIELDS } from "../lib/xp.js";

const router = Router();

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
    .where(eq(usersTable.id, req.user!.id))
    .returning(PUBLIC_USER_FIELDS);

  res.json({ user: updated });
});

export default router;

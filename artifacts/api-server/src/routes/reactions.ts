import { Router } from "express";
import { z } from "zod";
import {
  db,
  reactionsTable,
  threadsTable,
  commentsTable,
  usersTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardXp } from "../lib/xp.js";
import { createNotification } from "../lib/notifications.js";

const router = Router();

const REACTION_TYPES = ["fire", "eyes", "heart", "laugh", "down"] as const;
const paramsSchema = z.object({
  targetType: z.enum(["thread", "comment"]),
  targetId: z.string().uuid(),
});
const bodySchema = z.object({ type: z.enum(REACTION_TYPES) });

router.post("/:targetType/:targetId/reactions", requireAuth, async (req, res) => {
  const p = paramsSchema.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid params" }); return; }
  const b = bodySchema.safeParse(req.body);
  if (!b.success) { res.status(400).json({ error: "Invalid reaction type" }); return; }

  const { targetType, targetId } = p.data;
  const { type } = b.data;
  const userId = req.user!.id;

  // Verify target exists + get author
  let authorId: string | null = null;
  let authorGender = "male";
  if (targetType === "thread") {
    const [t] = await db
      .select({ id: threadsTable.id, authorId: threadsTable.authorId, gender: usersTable.gender })
      .from(threadsTable)
      .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
      .where(eq(threadsTable.id, targetId))
      .limit(1);
    if (!t) { res.status(404).json({ error: "Target not found" }); return; }
    authorId = t.authorId;
    authorGender = t.gender ?? "male";
  } else {
    const [c] = await db
      .select({ id: commentsTable.id, authorId: commentsTable.authorId, gender: usersTable.gender })
      .from(commentsTable)
      .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
      .where(eq(commentsTable.id, targetId))
      .limit(1);
    if (!c) { res.status(404).json({ error: "Target not found" }); return; }
    authorId = c.authorId;
    authorGender = c.gender ?? "male";
  }

  // Toggle
  const [existing] = await db
    .select()
    .from(reactionsTable)
    .where(
      and(
        eq(reactionsTable.userId, userId),
        eq(reactionsTable.targetType, targetType),
        eq(reactionsTable.targetId, targetId),
        eq(reactionsTable.reactionType, type),
      ),
    )
    .limit(1);

  let added = false;
  if (existing) {
    await db
      .delete(reactionsTable)
      .where(
        and(
          eq(reactionsTable.userId, userId),
          eq(reactionsTable.targetType, targetType),
          eq(reactionsTable.targetId, targetId),
          eq(reactionsTable.reactionType, type),
        ),
      );
  } else {
    await db.insert(reactionsTable).values({
      userId,
      targetType,
      targetId,
      reactionType: type,
    });
    added = true;
  }

  // Recompute aggregate
  const rows = await db
    .select({ reactionType: reactionsTable.reactionType, userId: reactionsTable.userId })
    .from(reactionsTable)
    .where(
      and(
        eq(reactionsTable.targetType, targetType),
        eq(reactionsTable.targetId, targetId),
      ),
    );
  const counts: Record<string, number> = { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 };
  const mine: string[] = [];
  for (const r of rows) {
    counts[r.reactionType] = (counts[r.reactionType] ?? 0) + 1;
    if (r.userId === userId) mine.push(r.reactionType);
  }

  if (added && authorId && authorId !== userId) {
    await awardXp({
      userId: authorId,
      baseAmount: 2,
      eventType: "reaction_received",
      targetId,
      gender: authorGender,
      skipCoins: true,
    });
    await createNotification({
      userId: authorId,
      actorId: userId,
      type: "reaction",
      targetType,
      targetId,
      body: type,
      dedupWindowSec: 120,
    });
  }

  res.json({ counts, mine, added });
});

export default router;

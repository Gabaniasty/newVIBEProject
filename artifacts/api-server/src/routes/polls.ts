import { Router } from "express";
import { z } from "zod";
import { db, pollsTable, pollOptionsTable, pollVotesTable } from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardXp } from "../lib/xp.js";

const router = Router();
const uuidSchema = z.string().uuid();

router.get("/polls/:id/results", requireAuth, async (req, res) => {
  const p = uuidSchema.safeParse(req.params.id);
  if (!p.success) { res.status(400).json({ error: "Invalid poll ID" }); return; }
  const pollId = p.data;
  const userId = req.user!.id;

  const [poll] = await db.select().from(pollsTable).where(eq(pollsTable.id, pollId)).limit(1);
  if (!poll) { res.status(404).json({ error: "Poll not found" }); return; }
  const options = await db
    .select()
    .from(pollOptionsTable)
    .where(eq(pollOptionsTable.pollId, pollId))
    .orderBy(asc(pollOptionsTable.order));
  const votes = await db
    .select()
    .from(pollVotesTable)
    .where(eq(pollVotesTable.pollId, pollId));
  const counts: Record<string, number> = {};
  const mine: string[] = [];
  for (const v of votes) {
    counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
    if (v.userId === userId) mine.push(v.optionId);
  }
  res.json({
    poll,
    options: options.map((o) => ({ ...o, count: counts[o.id] ?? 0 })),
    mine,
    totalVotes: votes.length,
  });
});

const voteSchema = z.object({
  optionIds: z.array(z.string().uuid()).min(1).max(6),
});

router.post("/polls/:id/vote", requireAuth, async (req, res) => {
  const p = uuidSchema.safeParse(req.params.id);
  if (!p.success) { res.status(400).json({ error: "Invalid poll ID" }); return; }
  const pollId = p.data;
  const b = voteSchema.safeParse(req.body);
  if (!b.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const userId = req.user!.id;
  const gender = req.user!.gender;

  const [poll] = await db.select().from(pollsTable).where(eq(pollsTable.id, pollId)).limit(1);
  if (!poll) { res.status(404).json({ error: "Poll not found" }); return; }
  if (poll.closesAt && poll.closesAt < new Date()) {
    res.status(403).json({ error: "Poll is closed" });
    return;
  }

  const options = await db
    .select({ id: pollOptionsTable.id })
    .from(pollOptionsTable)
    .where(eq(pollOptionsTable.pollId, pollId));
  const validIds = new Set(options.map((o) => o.id));

  const optionIds = b.data.optionIds.filter((id) => validIds.has(id));
  if (optionIds.length === 0) { res.status(400).json({ error: "No valid options" }); return; }

  if (!poll.multiSelect && optionIds.length > 1) {
    res.status(400).json({ error: "Single-select poll" });
    return;
  }

  await db.transaction(async (tx) => {
    if (!poll.multiSelect) {
      await tx
        .delete(pollVotesTable)
        .where(and(eq(pollVotesTable.userId, userId), eq(pollVotesTable.pollId, pollId)));
    }
    for (const optionId of optionIds) {
      await tx
        .insert(pollVotesTable)
        .values({ userId, optionId, pollId })
        .onConflictDoNothing();
    }
  });

  await awardXp({
    userId,
    baseAmount: 2,
    eventType: "poll_voted",
    targetId: pollId,
    gender,
    skipCoins: true,
  });

  // Return updated results
  const votes = await db
    .select()
    .from(pollVotesTable)
    .where(eq(pollVotesTable.pollId, pollId));
  const counts: Record<string, number> = {};
  const mine: string[] = [];
  for (const v of votes) {
    counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
    if (v.userId === userId) mine.push(v.optionId);
  }
  res.json({
    options: options.map((o) => ({ id: o.id, count: counts[o.id] ?? 0 })),
    mine,
    totalVotes: votes.length,
  });
});

export default router;

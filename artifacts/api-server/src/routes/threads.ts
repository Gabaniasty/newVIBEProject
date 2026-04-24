import { Router } from "express";
import { z } from "zod";
import {
  db,
  usersTable,
  threadsTable,
  commentsTable,
  votesTable,
  crewMembersTable,
} from "@workspace/db";
import { eq, desc, asc, and, sql, isNull } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardXp } from "../lib/xp.js";

const router = Router();

const CATEGORIES = [
  "News",
  "Leaks",
  "Theories",
  "Gameplay",
  "GTA Online",
  "Memes",
  "Media",
] as const;

const createThreadSchema = z.object({
  title: z.string().min(3).max(200),
  category: z.enum(CATEGORIES),
  body: z.string().min(10).max(10000),
  crewId: z.string().uuid().optional(),
});

const createCommentSchema = z.object({
  body: z.string().min(1).max(5000),
  parentId: z.string().uuid().optional(),
});

const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

function threadSelect() {
  return {
    id: threadsTable.id,
    title: threadsTable.title,
    category: threadsTable.category,
    body: threadsTable.body,
    score: threadsTable.score,
    commentCount: threadsTable.commentCount,
    createdAt: threadsTable.createdAt,
    authorId: threadsTable.authorId,
    authorUsername: usersTable.username,
    userVote: votesTable.value,
  };
}

const getThreadsQuerySchema = z.object({
  sort: z.enum(["hot", "new", "top"]).default("hot"),
  category: z.enum(CATEGORIES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

router.get("/threads", requireAuth, async (req, res) => {
  const parsed = getThreadsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", details: parsed.error.flatten() });
    return;
  }
  const { sort, category, page } = parsed.data;
  const limit = 20;
  const offset = (page - 1) * limit;
  const userId = req.user!.id;

  const orderBy =
    sort === "new"
      ? [desc(threadsTable.createdAt)]
      : sort === "top"
        ? [desc(threadsTable.score)]
        : [
            sql`(${threadsTable.score}::float + 1) / power(extract(epoch from (now() - ${threadsTable.createdAt})) / 3600.0 + 2, 1.5) desc`,
          ];

  const rows = await db
    .select(threadSelect())
    .from(threadsTable)
    .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
    .leftJoin(
      votesTable,
      and(
        eq(votesTable.targetId, threadsTable.id),
        eq(votesTable.userId, userId),
        eq(votesTable.targetType, "thread"),
      ),
    )
    .where(
      and(
        isNull(threadsTable.crewId),
        category ? eq(threadsTable.category, category) : undefined,
      ),
    )
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);

  res.json({ threads: rows, page, limit });
});

router.post("/threads", requireAuth, async (req, res) => {
  const parsed = createThreadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }
  const { title, category, body, crewId } = parsed.data;
  const userId = req.user!.id;
  const gender = req.user!.gender;

  if (crewId) {
    const [membership] = await db
      .select({ crewId: crewMembersTable.crewId })
      .from(crewMembersTable)
      .where(and(eq(crewMembersTable.userId, userId), eq(crewMembersTable.crewId, crewId)))
      .limit(1);
    if (!membership) {
      res.status(403).json({ error: "You must be a member of this crew to post in its subforum" });
      return;
    }
  }

  const [thread] = await db
    .insert(threadsTable)
    .values({ authorId: userId, title, category, body, crewId })
    .returning();

  await awardXp({ userId, baseAmount: 20, eventType: "thread", targetId: thread.id, gender });

  res.status(201).json({
    thread: {
      ...thread,
      authorUsername: req.user!.username,
      userVote: null,
    },
  });
});

const uuidSchema = z.string().uuid();

async function checkCrewThreadAccess(userId: string, crewId: string | null | undefined): Promise<boolean> {
  if (!crewId) return true;
  const [membership] = await db
    .select({ crewId: crewMembersTable.crewId })
    .from(crewMembersTable)
    .where(and(eq(crewMembersTable.userId, userId), eq(crewMembersTable.crewId, crewId)))
    .limit(1);
  return !!membership;
}

router.get("/threads/:id", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const id = idParsed.data;
  const userId = req.user!.id;

  const [thread] = await db
    .select({ ...threadSelect(), crewId: threadsTable.crewId })
    .from(threadsTable)
    .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
    .leftJoin(
      votesTable,
      and(
        eq(votesTable.targetId, threadsTable.id),
        eq(votesTable.userId, userId),
        eq(votesTable.targetType, "thread"),
      ),
    )
    .where(eq(threadsTable.id, id))
    .limit(1);

  if (!thread) {
    res.status(404).json({ error: "Thread not found" });
    return;
  }

  if (!(await checkCrewThreadAccess(userId, thread.crewId))) {
    res.status(403).json({ error: "This thread is in a crew subforum you are not a member of" });
    return;
  }

  const commentRows = await db
    .select({
      id: commentsTable.id,
      threadId: commentsTable.threadId,
      parentId: commentsTable.parentId,
      body: commentsTable.body,
      score: commentsTable.score,
      createdAt: commentsTable.createdAt,
      authorId: commentsTable.authorId,
      authorUsername: usersTable.username,
      userVote: votesTable.value,
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .leftJoin(
      votesTable,
      and(
        eq(votesTable.targetId, commentsTable.id),
        eq(votesTable.userId, userId),
        eq(votesTable.targetType, "comment"),
      ),
    )
    .where(eq(commentsTable.threadId, id))
    .orderBy(asc(commentsTable.createdAt));

  const topLevel = commentRows.filter((c) => !c.parentId);
  const replies = commentRows.filter((c) => c.parentId);

  const comments = topLevel.map((c) => ({
    ...c,
    replies: replies.filter((r) => r.parentId === c.id),
  }));

  res.json({ thread, comments });
});

router.post("/threads/:id/comments", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const { body, parentId } = parsed.data;
  const userId = req.user!.id;
  const gender = req.user!.gender;

  const result = await db.transaction(async (tx) => {
    const [thread] = await tx
      .select({ id: threadsTable.id, score: threadsTable.score, crewId: threadsTable.crewId })
      .from(threadsTable)
      .where(eq(threadsTable.id, threadId))
      .limit(1);

    if (!thread) return { error: "Thread not found", status: 404 } as const;
    if (!(await checkCrewThreadAccess(userId, thread.crewId))) return { error: "Not a crew member", status: 403 } as const;

    if (parentId) {
      const [parent] = await tx
        .select({ id: commentsTable.id, threadId: commentsTable.threadId, parentId: commentsTable.parentId })
        .from(commentsTable)
        .where(eq(commentsTable.id, parentId))
        .limit(1);

      if (!parent) return { error: "Parent comment not found", status: 404 } as const;
      if (parent.threadId !== threadId) return { error: "Parent comment does not belong to this thread", status: 400 } as const;
      if (parent.parentId !== null) return { error: "Replies can only be made on top-level comments", status: 400 } as const;
    }

    const [comment] = await tx
      .insert(commentsTable)
      .values({ threadId, parentId: parentId ?? null, authorId: userId, body })
      .returning();

    await tx
      .update(threadsTable)
      .set({ commentCount: sql`${threadsTable.commentCount} + 1` })
      .where(eq(threadsTable.id, threadId));

    return { comment, threadScore: thread.score } as const;
  });

  if ("error" in result) {
    res.status(result.status as number).json({ error: result.error });
    return;
  }

  await awardXp({ userId, baseAmount: 8, eventType: "comment", targetId: result.comment.id, gender, threadScore: result.threadScore });

  res.status(201).json({
    comment: { ...result.comment, authorUsername: req.user!.username, userVote: null, replies: [] },
  });
});

async function handleVote(
  voterId: string,
  targetType: "thread" | "comment",
  targetId: string,
  value: 1 | -1 | 0,
  res: import("express").Response,
) {
  const { newScore, effectiveValue, authorId, authorGender } = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(votesTable)
      .where(
        and(
          eq(votesTable.userId, voterId),
          eq(votesTable.targetType, targetType),
          eq(votesTable.targetId, targetId),
        ),
      )
      .limit(1);

    const oldValue = existing?.value ?? 0;
    const isToggle = value !== 0 && value === oldValue;
    const effectiveValue = isToggle ? 0 : value;
    const delta = effectiveValue - oldValue;

    if (effectiveValue === 0) {
      await tx
        .delete(votesTable)
        .where(
          and(
            eq(votesTable.userId, voterId),
            eq(votesTable.targetType, targetType),
            eq(votesTable.targetId, targetId),
          ),
        );
    } else {
      await tx
        .insert(votesTable)
        .values({ userId: voterId, targetType, targetId, value: effectiveValue })
        .onConflictDoUpdate({
          target: [votesTable.userId, votesTable.targetType, votesTable.targetId],
          set: { value: effectiveValue },
        });
    }

    let newScore = 0;
    let authorId: string | null = null;
    let authorGender = "male";

    if (delta !== 0) {
      if (targetType === "thread") {
        const [row] = await tx
          .update(threadsTable)
          .set({ score: sql`${threadsTable.score} + ${delta}` })
          .where(eq(threadsTable.id, targetId))
          .returning({ score: threadsTable.score, authorId: threadsTable.authorId });
        newScore = row?.score ?? 0;
        authorId = row?.authorId ?? null;
      } else {
        const [row] = await tx
          .update(commentsTable)
          .set({ score: sql`${commentsTable.score} + ${delta}` })
          .where(eq(commentsTable.id, targetId))
          .returning({ score: commentsTable.score, authorId: commentsTable.authorId });
        newScore = row?.score ?? 0;
        authorId = row?.authorId ?? null;
      }

      if (authorId) {
        const [author] = await tx
          .select({ gender: usersTable.gender })
          .from(usersTable)
          .where(eq(usersTable.id, authorId))
          .limit(1);
        authorGender = author?.gender ?? "male";
      }
    } else {
      if (targetType === "thread") {
        const [row] = await tx
          .select({ score: threadsTable.score })
          .from(threadsTable)
          .where(eq(threadsTable.id, targetId))
          .limit(1);
        newScore = row?.score ?? 0;
      } else {
        const [row] = await tx
          .select({ score: commentsTable.score })
          .from(commentsTable)
          .where(eq(commentsTable.id, targetId))
          .limit(1);
        newScore = row?.score ?? 0;
      }
    }

    return { newScore, effectiveValue, authorId, authorGender };
  });

  if (effectiveValue === 1 && authorId && authorId !== voterId) {
    await awardXp({
      userId: authorId,
      baseAmount: 5,
      eventType: "vote",
      targetId,
      gender: authorGender,
      threadScore: targetType === "thread" ? newScore : undefined,
    });
  }

  res.json({ score: newScore, userVote: effectiveValue || null });
}

router.post("/threads/:id/vote", requireAuth, async (req, res) => {
  const parsed = voteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "value must be 1, -1, or 0" });
    return;
  }
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const [exists] = await db
    .select({ id: threadsTable.id, crewId: threadsTable.crewId })
    .from(threadsTable)
    .where(eq(threadsTable.id, threadId))
    .limit(1);
  if (!exists) {
    res.status(404).json({ error: "Thread not found" });
    return;
  }
  if (!(await checkCrewThreadAccess(req.user!.id, exists.crewId))) {
    res.status(403).json({ error: "Not a crew member" });
    return;
  }
  await handleVote(req.user!.id, "thread", threadId, parsed.data.value, res);
});

router.post("/comments/:id/vote", requireAuth, async (req, res) => {
  const parsed = voteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "value must be 1, -1, or 0" });
    return;
  }
  const idParsed2 = uuidSchema.safeParse(req.params.id);
  if (!idParsed2.success) { res.status(400).json({ error: "Invalid comment ID" }); return; }
  const commentId = idParsed2.data;
  const [commentWithThread] = await db
    .select({ id: commentsTable.id, crewId: threadsTable.crewId })
    .from(commentsTable)
    .innerJoin(threadsTable, eq(commentsTable.threadId, threadsTable.id))
    .where(eq(commentsTable.id, commentId))
    .limit(1);
  if (!commentWithThread) {
    res.status(404).json({ error: "Comment not found" });
    return;
  }
  if (!(await checkCrewThreadAccess(req.user!.id, commentWithThread.crewId))) {
    res.status(403).json({ error: "Not a crew member" });
    return;
  }
  await handleVote(req.user!.id, "comment", commentId, parsed.data.value, res);
});

export default router;

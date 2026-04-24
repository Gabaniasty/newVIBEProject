import { Router } from "express";
import { z } from "zod";
import {
  db,
  usersTable,
  threadsTable,
  commentsTable,
  votesTable,
  crewMembersTable,
  bookmarksTable,
  reactionsTable,
  moderationLogTable,
  pollsTable,
  pollOptionsTable,
  pollVotesTable,
} from "@workspace/db";
import { eq, desc, asc, and, sql, isNull, ilike, or, inArray, type SQL } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { rateLimitWrites } from "../middlewares/rateLimit.js";
import { awardXp } from "../lib/xp.js";
import { createNotification } from "../lib/notifications.js";
import { resolveMentionUserIds } from "../lib/mentions.js";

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

type ReactionType = "fire" | "eyes" | "heart" | "laugh" | "down";
const REACTION_KEYS: ReactionType[] = ["fire", "eyes", "heart", "laugh", "down"];
void REACTION_KEYS;

const MAX_COMMENT_DEPTH = 8;

const tagSchema = z
  .string()
  .min(2)
  .max(20)
  .regex(/^[a-z0-9_-]+$/i)
  .transform((s) => s.toLowerCase().trim());

const pollInputSchema = z.object({
  question: z.string().min(3).max(200),
  options: z.array(z.string().min(1).max(100)).min(2).max(6),
  multiSelect: z.boolean().default(false),
  closesAt: z.string().datetime().optional(),
});

const createThreadSchema = z.object({
  title: z.string().min(3).max(200),
  category: z.enum(CATEGORIES),
  body: z.string().min(1).max(10000),
  crewId: z.string().uuid().optional(),
  tags: z.array(tagSchema).max(5).optional(),
  type: z.enum(["discussion", "poll"]).default("discussion"),
  poll: pollInputSchema.optional(),
});

const createCommentSchema = z.object({
  body: z.string().min(1).max(5000),
  parentId: z.string().uuid().optional(),
});

const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

const uuidSchema = z.string().uuid();

function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr.filter((t) => typeof t === "string");
  } catch {
    /* ignore */
  }
  return [];
}

function threadSelect() {
  return {
    id: threadsTable.id,
    title: threadsTable.title,
    category: threadsTable.category,
    body: threadsTable.body,
    type: threadsTable.type,
    tags: threadsTable.tags,
    pinned: threadsTable.pinned,
    locked: threadsTable.locked,
    viewCount: threadsTable.viewCount,
    score: threadsTable.score,
    commentCount: threadsTable.commentCount,
    lastActivityAt: threadsTable.lastActivityAt,
    createdAt: threadsTable.createdAt,
    authorId: threadsTable.authorId,
    authorUsername: usersTable.username,
    userVote: votesTable.value,
  };
}

const getThreadsQuerySchema = z.object({
  sort: z.enum(["hot", "new", "top", "active"]).default("hot"),
  category: z.enum(CATEGORIES).optional(),
  tag: z.string().optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

async function checkCrewThreadAccess(userId: string, crewId: string | null | undefined): Promise<boolean> {
  if (!crewId) return true;
  const [membership] = await db
    .select({ crewId: crewMembersTable.crewId })
    .from(crewMembersTable)
    .where(and(eq(crewMembersTable.userId, userId), eq(crewMembersTable.crewId, crewId)))
    .limit(1);
  return !!membership;
}

async function loadReactionsForTargets(
  targets: { type: "thread" | "comment"; id: string }[],
  userId: string,
): Promise<Map<string, { counts: Record<ReactionType, number>; mine: ReactionType[] }>> {
  const result = new Map<string, { counts: Record<ReactionType, number>; mine: ReactionType[] }>();
  if (targets.length === 0) return result;
  const ids = targets.map((t) => t.id);
  const rows = await db
    .select({
      targetType: reactionsTable.targetType,
      targetId: reactionsTable.targetId,
      reactionType: reactionsTable.reactionType,
      userId: reactionsTable.userId,
    })
    .from(reactionsTable)
    .where(inArray(reactionsTable.targetId, ids));
  for (const t of targets) {
    const key = `${t.type}:${t.id}`;
    result.set(key, {
      counts: { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 },
      mine: [],
    });
  }
  for (const r of rows) {
    const key = `${r.targetType}:${r.targetId}`;
    const entry = result.get(key);
    if (!entry) continue;
    entry.counts[r.reactionType as ReactionType] += 1;
    if (r.userId === userId) entry.mine.push(r.reactionType as ReactionType);
  }
  return result;
}

router.get("/threads", requireAuth, async (req, res) => {
  const parsed = getThreadsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", details: parsed.error.flatten() });
    return;
  }
  const { sort, category, tag, q, page } = parsed.data;
  const limit = 20;
  const offset = (page - 1) * limit;
  const userId = req.user!.id;

  const secondarySort =
    sort === "new"
      ? [desc(threadsTable.createdAt)]
      : sort === "top"
        ? [desc(threadsTable.score)]
        : sort === "active"
          ? [desc(threadsTable.lastActivityAt)]
          : [
              sql`(${threadsTable.score}::float + 1) / power(extract(epoch from (now() - ${threadsTable.createdAt})) / 3600.0 + 2, 1.5) desc`,
            ];

  const orderBy = [desc(threadsTable.pinned), ...secondarySort];

  const whereParts: SQL[] = [isNull(threadsTable.crewId)!];
  if (category) whereParts.push(eq(threadsTable.category, category));
  if (tag) whereParts.push(sql`${threadsTable.tags} ilike ${`%"${tag.toLowerCase()}"%`}`);
  if (q) {
    const orClause = or(
      ilike(threadsTable.title, `%${q}%`),
      ilike(threadsTable.body, `%${q}%`),
    );
    if (orClause) whereParts.push(orClause);
  }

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
    .where(and(...whereParts))
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);

  const threads = rows.map((t) => ({ ...t, tags: parseTags(t.tags) }));

  res.json({ threads, page, limit });
});

router.post("/threads", requireAuth, rateLimitWrites, async (req, res) => {
  const parsed = createThreadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }
  const { title, category, body, crewId, tags, type, poll } = parsed.data;
  const userId = req.user!.id;
  const gender = req.user!.gender;

  if (type === "poll" && !poll) {
    res.status(400).json({ error: "poll payload required when type=poll" });
    return;
  }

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

  const tagArr = [...new Set((tags ?? []).map((t) => t.toLowerCase().trim()))].slice(0, 5);

  const [thread] = await db
    .insert(threadsTable)
    .values({
      authorId: userId,
      title,
      category,
      body,
      crewId,
      type,
      tags: JSON.stringify(tagArr),
    })
    .returning();

  if (type === "poll" && poll) {
    const [p] = await db
      .insert(pollsTable)
      .values({
        threadId: thread.id,
        question: poll.question,
        multiSelect: poll.multiSelect,
        closesAt: poll.closesAt ? new Date(poll.closesAt) : null,
      })
      .returning();
    await db
      .insert(pollOptionsTable)
      .values(poll.options.map((label, i) => ({ pollId: p.id, label, order: i })));
    await awardXp({ userId, baseAmount: 15, eventType: "poll_created", targetId: thread.id, gender });
  }

  await awardXp({ userId, baseAmount: 20, eventType: "thread", targetId: thread.id, gender });

  // Notify mentioned users
  const mentions = await resolveMentionUserIds(body);
  for (const m of mentions) {
    if (m.id !== userId) {
      await createNotification({
        userId: m.id,
        actorId: userId,
        type: "mention",
        targetType: "thread",
        targetId: thread.id,
        body: title,
      });
    }
  }

  res.status(201).json({
    thread: {
      ...thread,
      tags: tagArr,
      authorUsername: req.user!.username,
      userVote: null,
    },
  });
});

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

  // Fire-and-forget view count increment
  db.update(threadsTable)
    .set({ viewCount: sql`${threadsTable.viewCount} + 1` })
    .where(eq(threadsTable.id, id))
    .catch(() => {});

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

  type CommentNode = (typeof commentRows)[number] & { replies: CommentNode[] };
  const byId = new Map<string, CommentNode>();
  for (const c of commentRows) byId.set(c.id, { ...c, replies: [] });
  const tree: CommentNode[] = [];
  for (const c of byId.values()) {
    if (c.parentId && byId.has(c.parentId)) {
      byId.get(c.parentId)!.replies.push(c);
    } else {
      tree.push(c);
    }
  }

  // Reactions for thread + comments
  const reactionTargets: { type: "thread" | "comment"; id: string }[] = [
    { type: "thread", id },
    ...commentRows.map((c) => ({ type: "comment" as const, id: c.id })),
  ];
  const reactionMap = await loadReactionsForTargets(reactionTargets, userId);

  // Bookmark status
  const [bookmarkRow] = await db
    .select({ threadId: bookmarksTable.threadId })
    .from(bookmarksTable)
    .where(and(eq(bookmarksTable.userId, userId), eq(bookmarksTable.threadId, id)))
    .limit(1);
  const bookmarked = !!bookmarkRow;

  // Poll payload
  let pollPayload: unknown = null;
  if (thread.type === "poll") {
    const [poll] = await db
      .select()
      .from(pollsTable)
      .where(eq(pollsTable.threadId, id))
      .limit(1);
    if (poll) {
      const options = await db
        .select()
        .from(pollOptionsTable)
        .where(eq(pollOptionsTable.pollId, poll.id))
        .orderBy(asc(pollOptionsTable.order));
      const votes = await db
        .select({ optionId: pollVotesTable.optionId, userId: pollVotesTable.userId })
        .from(pollVotesTable)
        .where(eq(pollVotesTable.pollId, poll.id));
      const counts: Record<string, number> = {};
      const mine: string[] = [];
      for (const v of votes) {
        counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
        if (v.userId === userId) mine.push(v.optionId);
      }
      pollPayload = {
        id: poll.id,
        question: poll.question,
        multiSelect: poll.multiSelect,
        closesAt: poll.closesAt,
        options: options.map((o) => ({ ...o, count: counts[o.id] ?? 0 })),
        mine,
        totalVotes: votes.length,
      };
    }
  }

  const threadReactions = reactionMap.get(`thread:${id}`);
  const threadOut = {
    ...thread,
    tags: parseTags(thread.tags),
    bookmarked,
    reactions: threadReactions?.counts ?? { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 },
    myReactions: threadReactions?.mine ?? [],
    poll: pollPayload,
  };

  function decorate(c: CommentNode): CommentNode & { reactions: Record<string, number>; myReactions: string[] } {
    const key = `comment:${c.id}`;
    const r = reactionMap.get(key);
    return {
      ...c,
      reactions: r?.counts ?? { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 },
      myReactions: r?.mine ?? [],
      replies: c.replies.map(decorate) as CommentNode[],
    };
  }

  res.json({ thread: threadOut, comments: tree.map(decorate) });
});

router.post("/threads/:id/comments", requireAuth, rateLimitWrites, async (req, res) => {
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
      .select({
        id: threadsTable.id,
        score: threadsTable.score,
        crewId: threadsTable.crewId,
        locked: threadsTable.locked,
        authorId: threadsTable.authorId,
      })
      .from(threadsTable)
      .where(eq(threadsTable.id, threadId))
      .limit(1);

    if (!thread) return { error: "Thread not found", status: 404 } as const;
    if (thread.locked) return { error: "Thread is locked", status: 403 } as const;
    if (!(await checkCrewThreadAccess(userId, thread.crewId))) return { error: "Not a crew member", status: 403 } as const;

    let parentAuthorId: string | null = null;
    let depth = 0;
    if (parentId) {
      const [parent] = await tx
        .select({
          id: commentsTable.id,
          threadId: commentsTable.threadId,
          parentId: commentsTable.parentId,
          authorId: commentsTable.authorId,
        })
        .from(commentsTable)
        .where(eq(commentsTable.id, parentId))
        .limit(1);

      if (!parent) return { error: "Parent comment not found", status: 404 } as const;
      if (parent.threadId !== threadId) return { error: "Parent comment does not belong to this thread", status: 400 } as const;
      parentAuthorId = parent.authorId;

      // Compute depth by walking up
      let cur: { parentId: string | null } | null = { parentId: parent.parentId ?? null };
      depth = 1;
      while (cur?.parentId) {
        depth++;
        if (depth > MAX_COMMENT_DEPTH) {
          return { error: `Max reply depth ${MAX_COMMENT_DEPTH} exceeded`, status: 400 } as const;
        }
        const [p] = await tx
          .select({ parentId: commentsTable.parentId })
          .from(commentsTable)
          .where(eq(commentsTable.id, cur.parentId))
          .limit(1);
        cur = p ?? null;
      }
      if (depth >= MAX_COMMENT_DEPTH) {
        return { error: `Max reply depth ${MAX_COMMENT_DEPTH} exceeded`, status: 400 } as const;
      }
    }

    const [comment] = await tx
      .insert(commentsTable)
      .values({ threadId, parentId: parentId ?? null, authorId: userId, body })
      .returning();

    await tx
      .update(threadsTable)
      .set({
        commentCount: sql`${threadsTable.commentCount} + 1`,
        lastActivityAt: new Date(),
      })
      .where(eq(threadsTable.id, threadId));

    return { comment, threadScore: thread.score, threadAuthorId: thread.authorId, parentAuthorId } as const;
  });

  if ("error" in result) {
    res.status(result.status as number).json({ error: result.error });
    return;
  }

  await awardXp({
    userId,
    baseAmount: 8,
    eventType: "comment",
    targetId: result.comment.id,
    gender,
    threadScore: result.threadScore,
  });

  // Notify parent author or thread author
  const notifyTarget = result.parentAuthorId ?? result.threadAuthorId;
  if (notifyTarget && notifyTarget !== userId) {
    await createNotification({
      userId: notifyTarget,
      actorId: userId,
      type: "reply",
      targetType: "comment",
      targetId: result.comment.id,
      body: body.slice(0, 120),
    });
  }

  // Mentions
  const mentions = await resolveMentionUserIds(body);
  for (const m of mentions) {
    if (m.id !== userId && m.id !== notifyTarget) {
      await createNotification({
        userId: m.id,
        actorId: userId,
        type: "mention",
        targetType: "comment",
        targetId: result.comment.id,
        body: body.slice(0, 120),
      });
    }
  }

  res.status(201).json({
    comment: {
      ...result.comment,
      authorUsername: req.user!.username,
      userVote: null,
      replies: [],
      reactions: { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 },
      myReactions: [],
    },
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
    await createNotification({
      userId: authorId,
      actorId: voterId,
      type: "upvote",
      targetType,
      targetId,
      body: "",
      dedupWindowSec: 60,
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

// Bookmarks
router.post("/threads/:id/bookmark", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const userId = req.user!.id;

  const [thread] = await db
    .select({ authorId: threadsTable.authorId, authorGender: usersTable.gender })
    .from(threadsTable)
    .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
    .where(eq(threadsTable.id, threadId))
    .limit(1);
  if (!thread) { res.status(404).json({ error: "Thread not found" }); return; }

  await db
    .insert(bookmarksTable)
    .values({ userId, threadId })
    .onConflictDoNothing();

  if (thread.authorId && thread.authorId !== userId) {
    await awardXp({
      userId: thread.authorId,
      baseAmount: 3,
      eventType: "bookmark_received",
      targetId: threadId,
      gender: thread.authorGender ?? "male",
      skipCoins: true,
    });
  }
  res.json({ bookmarked: true });
});

router.delete("/threads/:id/bookmark", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  await db
    .delete(bookmarksTable)
    .where(and(eq(bookmarksTable.userId, req.user!.id), eq(bookmarksTable.threadId, threadId)));
  res.json({ bookmarked: false });
});

router.get("/me/bookmarks", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const rows = await db
    .select({
      ...threadSelect(),
      bookmarkedAt: bookmarksTable.createdAt,
    })
    .from(bookmarksTable)
    .innerJoin(threadsTable, eq(bookmarksTable.threadId, threadsTable.id))
    .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
    .leftJoin(
      votesTable,
      and(
        eq(votesTable.targetId, threadsTable.id),
        eq(votesTable.userId, userId),
        eq(votesTable.targetType, "thread"),
      ),
    )
    .where(eq(bookmarksTable.userId, userId))
    .orderBy(desc(bookmarksTable.createdAt));
  res.json({ threads: rows.map((r) => ({ ...r, tags: parseTags(r.tags) })) });
});

// Moderation: pin / lock / delete
async function logMod(modId: string, action: string, targetType: string, targetId: string, reason?: string) {
  await db.insert(moderationLogTable).values({
    moderatorId: modId,
    action,
    targetType,
    targetId,
    reason: reason ?? null,
  });
}

router.post("/threads/:id/pin", requireAuth, requireRole("moderator", "admin"), async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const { pinned } = z.object({ pinned: z.boolean() }).parse(req.body ?? {});
  await db.update(threadsTable).set({ pinned }).where(eq(threadsTable.id, threadId));
  await logMod(req.user!.id, pinned ? "pin" : "unpin", "thread", threadId);
  res.json({ pinned });
});

router.post("/threads/:id/lock", requireAuth, requireRole("moderator", "admin"), async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const { locked } = z.object({ locked: z.boolean() }).parse(req.body ?? {});
  await db.update(threadsTable).set({ locked }).where(eq(threadsTable.id, threadId));
  await logMod(req.user!.id, locked ? "lock" : "unlock", "thread", threadId);
  if (locked) {
    const [t] = await db
      .select({ authorId: threadsTable.authorId, title: threadsTable.title })
      .from(threadsTable)
      .where(eq(threadsTable.id, threadId))
      .limit(1);
    if (t?.authorId && t.authorId !== req.user!.id) {
      await createNotification({
        userId: t.authorId,
        actorId: req.user!.id,
        type: "thread_locked",
        targetType: "thread",
        targetId: threadId,
        body: t.title,
      });
    }
  }
  res.json({ locked });
});

router.delete("/threads/:id", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid thread ID" }); return; }
  const threadId = idParsed.data;
  const userId = req.user!.id;
  const role = (req.user as { role?: string }).role ?? "user";

  const [t] = await db
    .select({ authorId: threadsTable.authorId })
    .from(threadsTable)
    .where(eq(threadsTable.id, threadId))
    .limit(1);
  if (!t) { res.status(404).json({ error: "Thread not found" }); return; }

  if (t.authorId !== userId && role !== "moderator" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db
    .update(threadsTable)
    .set({ body: "[removed]", title: "[removed]", locked: true })
    .where(eq(threadsTable.id, threadId));
  await logMod(userId, "delete_thread", "thread", threadId);
  res.json({ deleted: true });
});

router.delete("/comments/:id", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid comment ID" }); return; }
  const commentId = idParsed.data;
  const userId = req.user!.id;
  const role = (req.user as { role?: string }).role ?? "user";

  const [c] = await db
    .select({ authorId: commentsTable.authorId })
    .from(commentsTable)
    .where(eq(commentsTable.id, commentId))
    .limit(1);
  if (!c) { res.status(404).json({ error: "Comment not found" }); return; }
  if (c.authorId !== userId && role !== "moderator" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db
    .update(commentsTable)
    .set({ body: "[removed]" })
    .where(eq(commentsTable.id, commentId));
  await logMod(userId, "delete_comment", "comment", commentId);
  res.json({ deleted: true });
});

export default router;

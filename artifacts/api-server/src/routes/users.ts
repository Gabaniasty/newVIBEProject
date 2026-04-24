import { Router } from "express";
import {
  db,
  usersTable,
  threadsTable,
  commentsTable,
  crewsTable,
  crewMembersTable,
} from "@workspace/db";
import { eq, desc, and, isNull } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/users/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;

  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      equippedBadge: usersTable.equippedBadge,
      xp: usersTable.xp,
      level: usersTable.level,
      role: usersTable.role,
      bio: usersTable.bio,
      avatarUrl: usersTable.avatarUrl,
      reputation: usersTable.reputation,
      influence: usersTable.influence,
      credibility: usersTable.credibility,
      threadCount: usersTable.threadCount,
      commentCount: usersTable.commentCount,
      upvotesReceived: usersTable.upvotesReceived,
      dailyStreak: usersTable.dailyStreak,
      weeklyXp: usersTable.weeklyXp,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const recentThreads = await db
    .select({
      id: threadsTable.id,
      title: threadsTable.title,
      category: threadsTable.category,
      score: threadsTable.score,
      commentCount: threadsTable.commentCount,
      createdAt: threadsTable.createdAt,
    })
    .from(threadsTable)
    .where(and(eq(threadsTable.authorId, id), isNull(threadsTable.crewId)))
    .orderBy(desc(threadsTable.createdAt))
    .limit(10);

  const recentComments = await db
    .select({
      id: commentsTable.id,
      threadId: commentsTable.threadId,
      body: commentsTable.body,
      score: commentsTable.score,
      createdAt: commentsTable.createdAt,
      threadTitle: threadsTable.title,
    })
    .from(commentsTable)
    .innerJoin(threadsTable, eq(commentsTable.threadId, threadsTable.id))
    .where(eq(commentsTable.authorId, id))
    .orderBy(desc(commentsTable.createdAt))
    .limit(10);

  const [membership] = await db
    .select({
      crewId: crewMembersTable.crewId,
      role: crewMembersTable.role,
      name: crewsTable.name,
      tag: crewsTable.tag,
    })
    .from(crewMembersTable)
    .innerJoin(crewsTable, eq(crewsTable.id, crewMembersTable.crewId))
    .where(eq(crewMembersTable.userId, id))
    .limit(1);

  res.json({
    user,
    crew: membership ?? null,
    recentThreads,
    recentComments,
  });
});

export default router;

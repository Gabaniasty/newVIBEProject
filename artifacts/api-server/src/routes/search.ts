import { Router } from "express";
import { z } from "zod";
import { db, threadsTable, usersTable } from "@workspace/db";
import { ilike, or, desc, isNull, and, count, eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

const querySchema = z.object({
  q: z.string().min(1).max(100),
  type: z.enum(["threads", "users", "all"]).default("all"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

router.get("/search", requireAuth, async (req, res) => {
  const p = querySchema.safeParse(req.query);
  if (!p.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { q, type, limit } = p.data;
  const like = `%${q}%`;

  const result: { threads?: unknown[]; users?: unknown[] } = {};

  if (type === "threads" || type === "all") {
    const threads = await db
      .select({
        id: threadsTable.id,
        title: threadsTable.title,
        category: threadsTable.category,
        body: threadsTable.body,
        score: threadsTable.score,
        commentCount: threadsTable.commentCount,
        createdAt: threadsTable.createdAt,
        authorId: threadsTable.authorId,
        authorUsername: usersTable.username,
      })
      .from(threadsTable)
      .leftJoin(usersTable, eq(threadsTable.authorId, usersTable.id))
      .where(
        and(
          isNull(threadsTable.crewId),
          or(ilike(threadsTable.title, like), ilike(threadsTable.body, like))!,
        ),
      )
      .orderBy(desc(threadsTable.score))
      .limit(limit);
    result.threads = threads;
  }

  if (type === "users" || type === "all") {
    const users = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        gender: usersTable.gender,
        neonColor: usersTable.neonColor,
        level: usersTable.level,
        xp: usersTable.xp,
      })
      .from(usersTable)
      .where(ilike(usersTable.username, like))
      .orderBy(desc(usersTable.xp))
      .limit(limit);
    result.users = users;
  }

  res.json(result);
});

// Lightweight user search for mention autocomplete
router.get("/users/search", requireAuth, async (req, res) => {
  const p = z.object({ q: z.string().min(1).max(32) }).safeParse(req.query);
  if (!p.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const rows = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      neonColor: usersTable.neonColor,
    })
    .from(usersTable)
    .where(ilike(usersTable.username, `${p.data.q}%`))
    .limit(8);
  res.json({ users: rows });
});

export default router;

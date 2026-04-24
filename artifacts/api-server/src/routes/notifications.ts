import { Router } from "express";
import { z } from "zod";
import { db, notificationsTable, usersTable } from "@workspace/db";
import { eq, and, isNull, desc, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

const listQuery = z.object({
  unread: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

router.get("/me/notifications", requireAuth, async (req, res) => {
  const p = listQuery.safeParse(req.query);
  if (!p.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const userId = req.user!.id;

  const whereClauses = [eq(notificationsTable.userId, userId)];
  if (p.data.unread) whereClauses.push(isNull(notificationsTable.readAt));

  const rows = await db
    .select({
      id: notificationsTable.id,
      type: notificationsTable.type,
      actorId: notificationsTable.actorId,
      actorUsername: usersTable.username,
      targetType: notificationsTable.targetType,
      targetId: notificationsTable.targetId,
      body: notificationsTable.body,
      readAt: notificationsTable.readAt,
      createdAt: notificationsTable.createdAt,
    })
    .from(notificationsTable)
    .leftJoin(usersTable, eq(notificationsTable.actorId, usersTable.id))
    .where(and(...whereClauses))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(p.data.limit);

  const [unread] = await db
    .select({ c: count() })
    .from(notificationsTable)
    .where(and(eq(notificationsTable.userId, userId), isNull(notificationsTable.readAt)));

  res.json({ notifications: rows, unread: unread?.c ?? 0 });
});

router.post("/me/notifications/read-all", requireAuth, async (req, res) => {
  await db
    .update(notificationsTable)
    .set({ readAt: new Date() })
    .where(and(eq(notificationsTable.userId, req.user!.id), isNull(notificationsTable.readAt)));
  res.json({ ok: true });
});

router.post("/me/notifications/:id/read", requireAuth, async (req, res) => {
  const p = z.string().uuid().safeParse(req.params.id);
  if (!p.success) { res.status(400).json({ error: "Invalid ID" }); return; }
  await db
    .update(notificationsTable)
    .set({ readAt: new Date() })
    .where(and(eq(notificationsTable.id, p.data), eq(notificationsTable.userId, req.user!.id)));
  res.json({ ok: true });
});

export default router;

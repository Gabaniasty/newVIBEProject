import { Router } from "express";
import { z } from "zod";
import { db, followsTable, usersTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardXp } from "../lib/xp.js";
import { createNotification } from "../lib/notifications.js";

const router = Router();
const uuidSchema = z.string().uuid();

router.post("/users/:id/follow", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const followeeId = idParsed.data;
  const followerId = req.user!.id;
  if (followeeId === followerId) { res.status(400).json({ error: "Cannot follow yourself" }); return; }

  const [followee] = await db
    .select({ id: usersTable.id, gender: usersTable.gender })
    .from(usersTable)
    .where(eq(usersTable.id, followeeId))
    .limit(1);
  if (!followee) { res.status(404).json({ error: "User not found" }); return; }

  const result = await db
    .insert(followsTable)
    .values({ followerId, followeeId })
    .onConflictDoNothing()
    .returning();

  if (result.length > 0) {
    await awardXp({
      userId: followeeId,
      baseAmount: 5,
      eventType: "follower_gained",
      targetId: followerId,
      gender: followee.gender,
      skipCoins: true,
    });
    await createNotification({
      userId: followeeId,
      actorId: followerId,
      type: "follow",
      targetType: "user",
      targetId: followerId,
      body: req.user!.username,
    });
  }

  res.json({ following: true });
});

router.delete("/users/:id/follow", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const followeeId = idParsed.data;
  await db
    .delete(followsTable)
    .where(and(eq(followsTable.followerId, req.user!.id), eq(followsTable.followeeId, followeeId)));
  res.json({ following: false });
});

router.get("/users/:id/followers", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const userId = idParsed.data;
  const rows = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      level: usersTable.level,
    })
    .from(followsTable)
    .innerJoin(usersTable, eq(followsTable.followerId, usersTable.id))
    .where(eq(followsTable.followeeId, userId));
  res.json({ users: rows });
});

router.get("/users/:id/following", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const userId = idParsed.data;
  const rows = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      level: usersTable.level,
    })
    .from(followsTable)
    .innerJoin(usersTable, eq(followsTable.followeeId, usersTable.id))
    .where(eq(followsTable.followerId, userId));
  res.json({ users: rows });
});

router.get("/users/:id/follow-status", requireAuth, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const followeeId = idParsed.data;

  const [[followers], [following], [isFollowing]] = await Promise.all([
    db.select({ c: count() }).from(followsTable).where(eq(followsTable.followeeId, followeeId)),
    db.select({ c: count() }).from(followsTable).where(eq(followsTable.followerId, followeeId)),
    db
      .select({ c: count() })
      .from(followsTable)
      .where(and(eq(followsTable.followerId, req.user!.id), eq(followsTable.followeeId, followeeId))),
  ]);

  res.json({
    followers: followers?.c ?? 0,
    following: following?.c ?? 0,
    isFollowing: (isFollowing?.c ?? 0) > 0,
  });
});

export default router;

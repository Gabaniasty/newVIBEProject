import { Router } from "express";
import { db, crewsTable, crewMembersTable, usersTable, threadsTable } from "@workspace/db";
import { eq, desc, sql, count, gt } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { z } from "zod";

const router = Router();

router.get("/crews", async (_req, res) => {
  const crews = await db
    .select({
      id: crewsTable.id,
      name: crewsTable.name,
      tag: crewsTable.tag,
      description: crewsTable.description,
      crewXp: crewsTable.crewXp,
      createdAt: crewsTable.createdAt,
      memberCount: count(crewMembersTable.userId),
    })
    .from(crewsTable)
    .leftJoin(crewMembersTable, eq(crewMembersTable.crewId, crewsTable.id))
    .groupBy(crewsTable.id)
    .orderBy(desc(crewsTable.crewXp));

  res.json({ crews });
});

const createCrewSchema = z.object({
  name: z.string().min(2).max(40).trim(),
  tag: z
    .string()
    .min(2)
    .max(5)
    .toUpperCase()
    .regex(/^[A-Z0-9]+$/, "Tag must be alphanumeric uppercase"),
  description: z.string().max(200).optional(),
});

router.post("/crews", requireAuth, async (req, res) => {
  const parse = createCrewSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0]?.message ?? "Invalid input" });
    return;
  }
  const { name, tag, description } = parse.data;
  const userId = req.user!.id;

  const existing = await db
    .select({ userId: crewMembersTable.userId })
    .from(crewMembersTable)
    .where(eq(crewMembersTable.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "You are already in a crew. Leave it first." });
    return;
  }

  try {
    const [crew] = await db
      .insert(crewsTable)
      .values({ name, tag, description })
      .returning();

    await db.insert(crewMembersTable).values({
      userId,
      crewId: crew.id,
      role: "owner",
    });

    res.status(201).json({ crew });
  } catch {
    res.status(409).json({ error: "Crew name or tag already taken." });
  }
});

router.get("/crews/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const userId = req.user!.id;

  const [crew] = await db
    .select()
    .from(crewsTable)
    .where(eq(crewsTable.id, id))
    .limit(1);

  if (!crew) {
    res.status(404).json({ error: "Crew not found" });
    return;
  }

  const members = await db
    .select({
      userId: crewMembersTable.userId,
      role: crewMembersTable.role,
      joinedAt: crewMembersTable.joinedAt,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      level: usersTable.level,
      xp: usersTable.xp,
    })
    .from(crewMembersTable)
    .innerJoin(usersTable, eq(usersTable.id, crewMembersTable.userId))
    .where(eq(crewMembersTable.crewId, id))
    .orderBy(desc(usersTable.xp));

  const isMember = members.some((m) => m.userId === userId);

  const threads = isMember
    ? await db
        .select({
          id: threadsTable.id,
          title: threadsTable.title,
          category: threadsTable.category,
          score: threadsTable.score,
          commentCount: threadsTable.commentCount,
          createdAt: threadsTable.createdAt,
          authorUsername: usersTable.username,
        })
        .from(threadsTable)
        .innerJoin(usersTable, eq(usersTable.id, threadsTable.authorId))
        .where(eq(threadsTable.crewId, id))
        .orderBy(desc(threadsTable.createdAt))
        .limit(20)
    : [];

  const [rankRow] = await db
    .select({ cnt: count() })
    .from(crewsTable)
    .where(gt(crewsTable.crewXp, crew.crewXp));
  const crewRank = (rankRow?.cnt ?? 0) + 1;

  const [memberCountRow] = await db
    .select({ cnt: count() })
    .from(crewMembersTable)
    .where(eq(crewMembersTable.crewId, id));

  res.json({ crew: { ...crew, rank: crewRank, memberCount: memberCountRow?.cnt ?? 0 }, members, threads, isMember });
});

router.post("/crews/:id/join", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const userId = req.user!.id;

  const [crew] = await db.select().from(crewsTable).where(eq(crewsTable.id, id)).limit(1);
  if (!crew) {
    res.status(404).json({ error: "Crew not found" });
    return;
  }

  const existingMembership = await db
    .select()
    .from(crewMembersTable)
    .where(eq(crewMembersTable.userId, userId))
    .limit(1);

  if (existingMembership.length > 0) {
    if (existingMembership[0].crewId === id) {
      res.status(409).json({ error: "Already in this crew" });
    } else {
      res.status(409).json({ error: "You are in another crew. Leave it first." });
    }
    return;
  }

  await db.insert(crewMembersTable).values({ userId, crewId: id, role: "member" });

  const [memberCount] = await db
    .select({ cnt: count() })
    .from(crewMembersTable)
    .where(eq(crewMembersTable.crewId, id));

  res.json({ success: true, memberCount: memberCount?.cnt ?? 0 });
});

router.post("/crews/:id/leave", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const userId = req.user!.id;

  const [membership] = await db
    .select()
    .from(crewMembersTable)
    .where(eq(crewMembersTable.userId, userId))
    .limit(1);

  if (!membership || membership.crewId !== id) {
    res.status(400).json({ error: "You are not in this crew" });
    return;
  }

  await db.delete(crewMembersTable).where(eq(crewMembersTable.userId, userId));

  const [memberCount] = await db
    .select({ cnt: count() })
    .from(crewMembersTable)
    .where(eq(crewMembersTable.crewId, id));

  if ((memberCount?.cnt ?? 0) === 0) {
    await db.delete(crewsTable).where(eq(crewsTable.id, id));
  } else if (membership.role === "owner") {
    const [nextMember] = await db
      .select()
      .from(crewMembersTable)
      .where(eq(crewMembersTable.crewId, id))
      .orderBy(crewMembersTable.joinedAt)
      .limit(1);
    if (nextMember) {
      await db
        .update(crewMembersTable)
        .set({ role: "owner" })
        .where(eq(crewMembersTable.userId, nextMember.userId));
    }
  }

  res.json({ success: true });
});

router.get("/me/crew", requireAuth, async (req, res) => {
  const userId = req.user!.id;

  const [membership] = await db
    .select({ crewId: crewMembersTable.crewId, role: crewMembersTable.role })
    .from(crewMembersTable)
    .where(eq(crewMembersTable.userId, userId))
    .limit(1);

  if (!membership) {
    res.json({ crew: null });
    return;
  }

  const [crew] = await db
    .select({
      id: crewsTable.id,
      name: crewsTable.name,
      tag: crewsTable.tag,
      description: crewsTable.description,
      crewXp: crewsTable.crewXp,
      createdAt: crewsTable.createdAt,
      memberCount: sql<number>`(SELECT COUNT(*) FROM crew_members WHERE crew_id = ${crewsTable.id})`,
    })
    .from(crewsTable)
    .where(eq(crewsTable.id, membership.crewId))
    .limit(1);

  const [rankRow] = await db
    .select({ cnt: count() })
    .from(crewsTable)
    .where(gt(crewsTable.crewXp, crew?.crewXp ?? 0));
  const crewRank = (rankRow?.cnt ?? 0) + 1;

  res.json({ crew: crew ? { ...crew, rank: crewRank } : null, role: membership.role });
});

export default router;

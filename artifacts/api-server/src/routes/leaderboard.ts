import { Router } from "express";
import { db, usersTable, crewsTable, crewMembersTable } from "@workspace/db";
import { desc, count, eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

const PAGE_SIZE = 50;

router.get("/leaderboard", requireAuth, async (req, res) => {
  const tab = (req.query.tab as string) ?? "global";
  const page = Math.max(0, parseInt((req.query.page as string) ?? "0", 10));
  const offset = page * PAGE_SIZE;

  if (tab === "crews") {
    const crews = await db
      .select({
        id: crewsTable.id,
        name: crewsTable.name,
        tag: crewsTable.tag,
        crewXp: crewsTable.crewXp,
        memberCount: count(crewMembersTable.userId),
      })
      .from(crewsTable)
      .leftJoin(crewMembersTable, eq(crewMembersTable.crewId, crewsTable.id))
      .groupBy(crewsTable.id)
      .orderBy(desc(crewsTable.crewXp))
      .limit(PAGE_SIZE)
      .offset(offset);

    res.json({
      tab,
      entries: crews.map((c, i) => ({
        ...c,
        rank: offset + i + 1,
        score: c.crewXp,
      })),
    });
    return;
  }

  const orderCol = tab === "weekly" ? usersTable.weeklyXp : usersTable.xp;

  const entries = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      level: usersTable.level,
      xp: usersTable.xp,
      weeklyXp: usersTable.weeklyXp,
    })
    .from(usersTable)
    .orderBy(desc(orderCol))
    .limit(PAGE_SIZE)
    .offset(offset);

  res.json({
    tab,
    entries: entries.map((u, i) => ({
      ...u,
      rank: offset + i + 1,
      score: tab === "weekly" ? u.weeklyXp : u.xp,
    })),
  });
});

export default router;

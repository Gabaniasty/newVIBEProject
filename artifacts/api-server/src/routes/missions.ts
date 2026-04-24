import { Router } from "express";
import { db, missionsTable, userMissionsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardXp } from "../lib/xp.js";

const router = Router();

function getNextMidnightUTC(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0),
  );
}

function getNextMondayUTC(): Date {
  const now = new Date();
  const day = now.getUTCDay();
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMonday, 0, 0, 0),
  );
}

router.get("/me/missions", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const now = new Date();

  const allMissions = await db.select().from(missionsTable);

  const result = await Promise.all(
    allMissions.map(async (mission) => {
      let [um] = await db
        .select()
        .from(userMissionsTable)
        .where(
          and(
            eq(userMissionsTable.userId, userId),
            eq(userMissionsTable.missionId, mission.id),
          ),
        )
        .limit(1);

      if (!um || now > um.resetAt) {
        const resetAt =
          mission.type === "daily" ? getNextMidnightUTC() : getNextMondayUTC();

        if (!um) {
          await db.insert(userMissionsTable).values({
            userId,
            missionId: mission.id,
            progress: 0,
            completed: false,
            claimed: false,
            resetAt,
          }).onConflictDoNothing();
        } else {
          await db
            .update(userMissionsTable)
            .set({ progress: 0, completed: false, claimed: false, resetAt })
            .where(
              and(
                eq(userMissionsTable.userId, userId),
                eq(userMissionsTable.missionId, mission.id),
              ),
            );
        }

        um = {
          userId,
          missionId: mission.id,
          progress: 0,
          completed: false,
          claimed: false,
          resetAt,
        };
      }

      return {
        id: mission.id,
        type: mission.type,
        key: mission.key,
        title: mission.title,
        description: mission.description,
        xpReward: mission.xpReward,
        targetCount: mission.targetCount,
        progress: um.progress,
        completed: um.completed,
        claimed: um.claimed,
        resetAt: um.resetAt,
      };
    }),
  );

  const daily = result.filter((m) => m.type === "daily");
  const weekly = result.filter((m) => m.type === "weekly");

  res.json({ daily, weekly });
});

router.post("/me/missions/:id/claim", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id as string;
  const now = new Date();

  const [mission] = await db
    .select()
    .from(missionsTable)
    .where(eq(missionsTable.id, id))
    .limit(1);

  if (!mission) {
    res.status(404).json({ error: "Mission not found" });
    return;
  }

  const [um] = await db
    .select()
    .from(userMissionsTable)
    .where(
      and(
        eq(userMissionsTable.userId, userId),
        eq(userMissionsTable.missionId, id),
      ),
    )
    .limit(1);

  if (!um || now > um.resetAt) {
    res.status(400).json({ error: "Mission period has expired" });
    return;
  }

  if (!um.completed) {
    res.status(400).json({ error: "Mission not completed yet" });
    return;
  }

  if (um.claimed) {
    res.status(409).json({ error: "Already claimed" });
    return;
  }

  await db
    .update(userMissionsTable)
    .set({ claimed: true })
    .where(
      and(
        eq(userMissionsTable.userId, userId),
        eq(userMissionsTable.missionId, id),
      ),
    );

  const [user] = await db
    .select({ gender: usersTable.gender })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (user) {
    await awardXp({
      userId,
      baseAmount: mission.xpReward,
      eventType: "login",
      gender: user.gender,
    });
  }

  res.json({ success: true, xpAwarded: mission.xpReward });
});

export default router;

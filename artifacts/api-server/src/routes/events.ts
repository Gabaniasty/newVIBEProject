import { Router } from "express";
import { db, eventsTable, eventParticipantsTable, usersTable, coinTransactionsTable } from "@workspace/db";
import { eq, and, gte, lt } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { awardCoins } from "../lib/coins.js";

const router = Router();

router.get("/events", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const now = new Date();

  const events = await db
    .select()
    .from(eventsTable)
    .where(
      and(
        eq(eventsTable.active, true),
        gte(eventsTable.endsAt, now),
      ),
    );

  const participations = await db
    .select({ eventId: eventParticipantsTable.eventId })
    .from(eventParticipantsTable)
    .where(eq(eventParticipantsTable.userId, userId));

  const participatedSet = new Set(participations.map((p) => p.eventId));

  const result = events.map((ev) => ({
    ...ev,
    isActive: ev.startsAt <= now && ev.endsAt >= now,
    isUpcoming: ev.startsAt > now,
    participated: participatedSet.has(ev.id),
  }));

  result.sort((a, b) => {
    if (a.isActive && !b.isActive) return -1;
    if (!a.isActive && b.isActive) return 1;
    return a.startsAt.getTime() - b.startsAt.getTime();
  });

  res.json({ events: result });
});

router.get("/events/:id", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id as string;
  const now = new Date();

  const [event] = await db
    .select()
    .from(eventsTable)
    .where(eq(eventsTable.id, id))
    .limit(1);

  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  const [participation] = await db
    .select()
    .from(eventParticipantsTable)
    .where(
      and(
        eq(eventParticipantsTable.userId, userId),
        eq(eventParticipantsTable.eventId, id),
      ),
    )
    .limit(1);

  res.json({
    event: {
      ...event,
      isActive: event.startsAt <= now && event.endsAt >= now,
      isUpcoming: event.startsAt > now,
      participated: !!participation,
    },
  });
});

router.post("/events/:id/participate", requireAuth, (_req, res) => {
  res.status(410).json({
    error: "Manual event joining is no longer supported. Participation is recorded automatically when you post or comment during an active event.",
  });
});

export async function distributeEventRewards(eventId: string): Promise<void> {
  const [event] = await db
    .select()
    .from(eventsTable)
    .where(eq(eventsTable.id, eventId))
    .limit(1);

  if (!event || event.coinReward <= 0) return;

  const participants = await db
    .select({ userId: eventParticipantsTable.userId })
    .from(eventParticipantsTable)
    .where(eq(eventParticipantsTable.eventId, eventId));

  for (const { userId } of participants) {
    await awardCoins(userId, "event_reward", event.coinReward);
  }
}

export async function distributeEndedEvents(): Promise<void> {
  const now = new Date();
  const endedEvents = await db
    .select()
    .from(eventsTable)
    .where(
      and(
        eq(eventsTable.active, true),
        lt(eventsTable.endsAt, now),
      ),
    );

  for (const event of endedEvents) {
    const participants = await db
      .select({ userId: eventParticipantsTable.userId })
      .from(eventParticipantsTable)
      .where(eq(eventParticipantsTable.eventId, event.id));

    const rewardReasonKey = `event_reward:${event.id}`;

    for (const { userId } of participants) {
      if (event.coinReward > 0) {
        const [alreadyRewarded] = await db
          .select({ id: coinTransactionsTable.id })
          .from(coinTransactionsTable)
          .where(
            and(
              eq(coinTransactionsTable.userId, userId),
              eq(coinTransactionsTable.reason, rewardReasonKey),
            ),
          )
          .limit(1);

        if (!alreadyRewarded) {
          await awardCoins(userId, rewardReasonKey, event.coinReward);
        }
      }

      if (event.type === "countdown") {
        await db
          .update(usersTable)
          .set({ equippedBadge: "countdown_badge" })
          .where(eq(usersTable.id, userId));
      }
    }
    await db
      .update(eventsTable)
      .set({ active: false })
      .where(eq(eventsTable.id, event.id));
  }
}

export default router;

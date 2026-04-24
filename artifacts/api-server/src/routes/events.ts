import { Router } from "express";
import { db, eventsTable, eventParticipantsTable, usersTable, coinTransactionsTable } from "@workspace/db";
import { eq, and, lte, gte, lt, isNull } from "drizzle-orm";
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
  const { id } = req.params;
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

router.post("/events/:id/participate", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const now = new Date();

  const [event] = await db
    .select()
    .from(eventsTable)
    .where(
      and(
        eq(eventsTable.id, id),
        eq(eventsTable.active, true),
        lte(eventsTable.startsAt, now),
        gte(eventsTable.endsAt, now),
      ),
    )
    .limit(1);

  if (!event) {
    res.status(404).json({ error: "Event not found or not currently active" });
    return;
  }

  await db
    .insert(eventParticipantsTable)
    .values({ userId, eventId: id })
    .onConflictDoNothing();

  res.json({ success: true, participated: true });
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
          .where(and(eq(usersTable.id, userId), isNull(usersTable.equippedBadge)));
      }
    }
    await db
      .update(eventsTable)
      .set({ active: false })
      .where(eq(eventsTable.id, event.id));
  }
}

export default router;

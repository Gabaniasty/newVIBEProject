import { db, usersTable, boostsTable, xpEventsTable } from "@workspace/db";
import { eq, and, gt, gte, sql, count } from "drizzle-orm";

export const BOOST_TYPES = {
  night_owl: {
    label: "Night Owl",
    desc: "+10% XP (Evenings)",
    multiplier: 1.1,
    durationHours: 24,
  },
  rapid_poster: {
    label: "Rapid Poster",
    desc: "+15% XP when posting frequently (3+ threads/day)",
    multiplier: 1.15,
    durationHours: 12,
  },
  crowd_favorite: {
    label: "Crowd Favorite",
    desc: "+20% rep from upvotes",
    multiplier: 1.2,
    durationHours: 24,
  },
  streak_multiplier: {
    label: "Streak Multiplier",
    desc: "Scaling XP from daily streak",
    multiplier: 1.0,
    durationHours: 24,
  },
  hype_mode: {
    label: "Hype Mode",
    desc: "+25% XP in trending threads",
    multiplier: 1.25,
    durationHours: 6,
  },
} as const;

export type BoostType = keyof typeof BOOST_TYPES;

export function xpForLevel(level: number): number {
  return level <= 1 ? 0 : (level - 1) * level * 50;
}

export function levelFromXp(totalXp: number): number {
  if (totalXp <= 0) return 1;
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * totalXp) / 100)) / 2));
}

export function xpProgress(totalXp: number, level: number) {
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const current = totalXp - floor;
  const needed = ceiling - floor;
  return { current, needed, pct: Math.min(100, Math.round((current / needed) * 100)) };
}

export function getRankTitle(level: number): string {
  if (level <= 5) return "Street Rookie";
  if (level <= 10) return "Hustler";
  if (level <= 18) return "Wheelman";
  if (level <= 28) return "Shot Caller";
  if (level <= 40) return "Mastermind";
  if (level <= 55) return "Kingpin";
  return "Vice Legend";
}

export async function getActiveBoosts(userId: string) {
  return db
    .select()
    .from(boostsTable)
    .where(
      and(
        eq(boostsTable.userId, userId),
        gt(boostsTable.expiresAt, new Date()),
      ),
    );
}

async function getRecentThreadCount(userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await db
    .select({ cnt: count() })
    .from(xpEventsTable)
    .where(
      and(
        eq(xpEventsTable.userId, userId),
        eq(xpEventsTable.type, "thread"),
        gte(xpEventsTable.createdAt, since),
      ),
    );
  return row?.cnt ?? 0;
}

type EventType = "thread" | "comment" | "vote" | "login";

type ComputeContext = {
  eventType: EventType;
  threadScore?: number;
  dailyStreak?: number;
  recentThreadCount?: number;
};

async function computeXpMultiplier(
  userId: string,
  ctx: ComputeContext,
): Promise<number> {
  const boosts = await getActiveBoosts(userId);
  let multiplier = 1.0;
  const hour = new Date().getUTCHours();
  const isEvening = hour >= 18;

  for (const boost of boosts) {
    const type = boost.type as BoostType;

    if (type === "night_owl" && isEvening) {
      multiplier += 0.1;
    } else if (type === "rapid_poster" && ctx.eventType === "thread" && (ctx.recentThreadCount ?? 0) >= 3) {
      multiplier += 0.15;
    } else if (type === "streak_multiplier") {
      const streakBonus = Math.min(0.5, (ctx.dailyStreak ?? 1) * 0.05);
      multiplier += streakBonus;
    } else if (type === "hype_mode" && ctx.eventType === "comment" && (ctx.threadScore ?? 0) > 5) {
      multiplier += 0.25;
    }
  }
  return multiplier;
}

async function computeReputationMultiplier(userId: string): Promise<number> {
  const boosts = await getActiveBoosts(userId);
  for (const boost of boosts) {
    if (boost.type === "crowd_favorite") return 1.2;
  }
  return 1.0;
}

function applyGenderXpPerk(baseXp: number, gender: string, eventType: EventType): number {
  if (gender === "male" && eventType === "thread") return Math.round(baseXp * 1.05);
  if (gender === "female" && eventType === "comment") return Math.round(baseXp * 1.05);
  return baseXp;
}

function applyGenderInfluencePerk(influenceGain: number, gender: string): number {
  return gender === "male" ? Math.round(influenceGain * 1.02) : influenceGain;
}

function applyGenderReputationPerk(repGain: number, gender: string): number {
  return gender === "female" ? Math.round(repGain * 1.02) : repGain;
}

export async function awardXp(opts: {
  userId: string;
  baseAmount: number;
  eventType: EventType;
  targetId?: string;
  gender: string;
  threadScore?: number;
}): Promise<void> {
  const { userId, baseAmount, eventType, targetId, gender, threadScore } = opts;

  const [current] = await db
    .select({ xp: usersTable.xp, dailyStreak: usersTable.dailyStreak })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!current) return;

  let amount = applyGenderXpPerk(baseAmount, gender, eventType);

  const recentThreadCount = eventType === "thread"
    ? await getRecentThreadCount(userId)
    : 0;

  const mult = await computeXpMultiplier(userId, {
    eventType,
    threadScore,
    dailyStreak: current.dailyStreak ?? 1,
    recentThreadCount,
  });
  amount = Math.round(amount * mult);

  await db.insert(xpEventsTable).values({ userId, type: eventType, targetId, amount });

  const newXp = (current.xp ?? 0) + amount;
  const newLevel = levelFromXp(newXp);

  if (eventType === "thread") {
    const baseInfluence = Math.round(amount * 0.02);
    const influenceGain = applyGenderInfluencePerk(baseInfluence, gender);
    await db
      .update(usersTable)
      .set({
        xp: sql`${usersTable.xp} + ${amount}`,
        level: newLevel,
        threadCount: sql`${usersTable.threadCount} + 1`,
        influence: sql`${usersTable.influence} + ${influenceGain}`,
        credibility: sql`${usersTable.threadCount} + ${usersTable.commentCount} + 1`,
      })
      .where(eq(usersTable.id, userId));
  } else if (eventType === "comment") {
    const baseRep = Math.round(amount * 0.02);
    const repGain = applyGenderReputationPerk(baseRep, gender);
    await db
      .update(usersTable)
      .set({
        xp: sql`${usersTable.xp} + ${amount}`,
        level: newLevel,
        commentCount: sql`${usersTable.commentCount} + 1`,
        reputation: sql`${usersTable.reputation} + ${repGain}`,
        credibility: sql`${usersTable.threadCount} + ${usersTable.commentCount} + 1`,
      })
      .where(eq(usersTable.id, userId));
  } else if (eventType === "vote") {
    const repMult = await computeReputationMultiplier(userId);
    const baseRep = 5;
    const repGain = applyGenderReputationPerk(Math.round(baseRep * repMult), gender);
    const baseInfluence = Math.round(amount * 0.02);
    const influenceGain = applyGenderInfluencePerk(baseInfluence, gender);
    await db
      .update(usersTable)
      .set({
        xp: sql`${usersTable.xp} + ${amount}`,
        level: newLevel,
        upvotesReceived: sql`${usersTable.upvotesReceived} + 1`,
        reputation: sql`${usersTable.reputation} + ${repGain}`,
        influence: sql`${usersTable.influence} + ${influenceGain}`,
      })
      .where(eq(usersTable.id, userId));
  } else {
    await db
      .update(usersTable)
      .set({ xp: sql`${usersTable.xp} + ${amount}`, level: newLevel })
      .where(eq(usersTable.id, userId));
  }
}

export async function activateStarterBoost(userId: string): Promise<void> {
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  await db.insert(boostsTable).values({
    userId,
    type: "night_owl",
    multiplier: 1.1,
    expiresAt,
  });
}

export async function checkAndUpdateStreak(
  userId: string,
  gender: string,
): Promise<void> {
  const [user] = await db
    .select({ lastActiveDate: usersTable.lastActiveDate, dailyStreak: usersTable.dailyStreak })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) return;

  const today = new Date().toISOString().slice(0, 10);
  const last = user.lastActiveDate;

  if (last === today) return;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const newStreak = last === yesterday ? (user.dailyStreak ?? 0) + 1 : 1;

  await db
    .update(usersTable)
    .set({ dailyStreak: newStreak, lastActiveDate: today })
    .where(eq(usersTable.id, userId));

  await awardXp({
    userId,
    baseAmount: 15,
    eventType: "login",
    gender,
  });

  if (newStreak >= 3) {
    const existing = await db
      .select({ id: boostsTable.id })
      .from(boostsTable)
      .where(
        and(
          eq(boostsTable.userId, userId),
          eq(boostsTable.type, "streak_multiplier"),
          gt(boostsTable.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await db.insert(boostsTable).values({
        userId,
        type: "streak_multiplier",
        multiplier: 1.0,
        expiresAt,
      });
    }
  }
}

export const PUBLIC_USER_FIELDS = {
  id: usersTable.id,
  username: usersTable.username,
  gender: usersTable.gender,
  neonColor: usersTable.neonColor,
  xp: usersTable.xp,
  level: usersTable.level,
  reputation: usersTable.reputation,
  influence: usersTable.influence,
  credibility: usersTable.credibility,
  threadCount: usersTable.threadCount,
  commentCount: usersTable.commentCount,
  upvotesReceived: usersTable.upvotesReceived,
  dailyStreak: usersTable.dailyStreak,
  lastActiveDate: usersTable.lastActiveDate,
  createdAt: usersTable.createdAt,
} as const;

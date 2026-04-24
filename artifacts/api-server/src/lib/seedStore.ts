import { db, storeItemsTable, eventsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const STORE_ITEMS = [
  {
    type: "boost" as const,
    name: "Night Owl Boost",
    description: "+10% XP during evening hours (18:00–24:00 UTC) for 24h",
    cost: 80,
    metadata: JSON.stringify({ boostType: "night_owl", durationHours: 24 }),
  },
  {
    type: "boost" as const,
    name: "Rapid Poster Boost",
    description: "+15% XP when you post 3+ threads in a day for 12h",
    cost: 60,
    metadata: JSON.stringify({ boostType: "rapid_poster", durationHours: 12 }),
  },
  {
    type: "boost" as const,
    name: "Hype Mode",
    description: "+25% XP for comments on trending threads for 6h",
    cost: 100,
    metadata: JSON.stringify({ boostType: "hype_mode", durationHours: 6 }),
  },
  {
    type: "boost" as const,
    name: "Crowd Favorite",
    description: "+20% reputation from upvotes received for 24h",
    cost: 120,
    metadata: JSON.stringify({ boostType: "crowd_favorite", durationHours: 24 }),
  },
  {
    type: "boost" as const,
    name: "Streak Multiplier",
    description: "Scaling XP bonus from your daily login streak for 24h",
    cost: 90,
    metadata: JSON.stringify({ boostType: "streak_multiplier", durationHours: 24 }),
  },
  {
    type: "cosmetic" as const,
    name: "Cyber Green",
    description: "Unlock neon accent color #00ff88",
    cost: 200,
    metadata: JSON.stringify({ neonColor: "#00ff88" }),
  },
  {
    type: "cosmetic" as const,
    name: "Electric Purple",
    description: "Unlock neon accent color #bf00ff",
    cost: 200,
    metadata: JSON.stringify({ neonColor: "#bf00ff" }),
  },
  {
    type: "cosmetic" as const,
    name: "Solar Orange",
    description: "Unlock neon accent color #ff6b00",
    cost: 200,
    metadata: JSON.stringify({ neonColor: "#ff6b00" }),
  },
  {
    type: "cosmetic" as const,
    name: "Vice Teal",
    description: "Unlock neon accent color #00e5ff",
    cost: 200,
    metadata: JSON.stringify({ neonColor: "#00e5ff" }),
  },
  {
    type: "badge" as const,
    name: "Neon Frame",
    description: "Animated neon border for your avatar",
    cost: 500,
    metadata: JSON.stringify({ badge: "neon_frame" }),
  },
  {
    type: "badge" as const,
    name: "Gold Frame",
    description: "Prestigious gold border reserved for legends",
    cost: 750,
    metadata: JSON.stringify({ badge: "gold_frame" }),
  },
  {
    type: "badge" as const,
    name: "Vice Crown",
    description: "Exclusive crown badge for the ultimate Vice Six OG",
    cost: 1000,
    metadata: JSON.stringify({ badge: "vice_crown" }),
  },
];

const now = new Date();

const EVENTS = [
  {
    title: "GTA VI Countdown",
    type: "countdown" as const,
    description:
      "The wait is almost over. Post in any thread during the countdown window and earn 500 Vice Coins plus the exclusive Countdown badge when GTA VI drops.",
    startsAt: new Date("2026-04-01T00:00:00Z"),
    endsAt: new Date("2026-06-30T23:59:59Z"),
    xpMultiplier: 1.0,
    coinReward: 500,
    active: true,
  },
  {
    title: "Trailer Drop Discussion",
    type: "trailer" as const,
    description:
      "A new trailer just dropped. All posts and comments during this event earn 2× XP. Hype it up.",
    startsAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
    endsAt: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000),
    xpMultiplier: 2.0,
    coinReward: 50,
    active: true,
  },
  {
    title: "Dev Update Digest",
    type: "digest" as const,
    description:
      "Weekly dev update recap. Share your thoughts, theories and analysis. Bonus coins for every contribution this week.",
    startsAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
    endsAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
    xpMultiplier: 1.0,
    coinReward: 100,
    active: true,
  },
];

export async function seedStore(): Promise<void> {
  for (const item of STORE_ITEMS) {
    const [existing] = await db
      .select({ id: storeItemsTable.id })
      .from(storeItemsTable)
      .where(eq(storeItemsTable.name, item.name))
      .limit(1);
    if (!existing) {
      await db.insert(storeItemsTable).values(item);
    }
  }
}

export async function seedEvents(): Promise<void> {
  for (const event of EVENTS) {
    const [existing] = await db
      .select({ id: eventsTable.id })
      .from(eventsTable)
      .where(eq(eventsTable.title, event.title))
      .limit(1);
    if (!existing) {
      await db.insert(eventsTable).values(event);
    }
  }
}

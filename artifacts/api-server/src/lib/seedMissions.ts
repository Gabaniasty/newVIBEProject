import { db, missionsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const MISSIONS = [
  {
    type: "daily" as const,
    key: "post_once",
    title: "First Move",
    description: "Post 1 thread today",
    xpReward: 30,
    targetCount: 1,
  },
  {
    type: "daily" as const,
    key: "comment_three",
    title: "Street Talk",
    description: "Comment 3 times today",
    xpReward: 20,
    targetCount: 3,
  },
  {
    type: "daily" as const,
    key: "earn_five_upvotes",
    title: "Crowd Puller",
    description: "Earn 5 upvotes today",
    xpReward: 25,
    targetCount: 5,
  },
  {
    type: "weekly" as const,
    key: "create_trending_thread",
    title: "Hype Creator",
    description: "Create a trending thread this week",
    xpReward: 150,
    targetCount: 1,
  },
  {
    type: "weekly" as const,
    key: "reach_200_weekly_xp",
    title: "Grind Week",
    description: "Earn 200 XP this week",
    xpReward: 100,
    targetCount: 200,
  },
];

export async function seedMissions(): Promise<void> {
  for (const mission of MISSIONS) {
    await db
      .insert(missionsTable)
      .values(mission)
      .onConflictDoNothing({ target: missionsTable.key });
  }
}

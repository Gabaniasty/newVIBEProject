import {
  pgTable,
  text,
  uuid,
  timestamp,
  integer,
  primaryKey,
  real,
  date,
  boolean,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  gender: text("gender").notNull().default("male"),
  neonColor: text("neon_color").notNull().default("#ff3b8a"),
  equippedBadge: text("equipped_badge"),
  role: text("role").notNull().default("user").$type<"user" | "moderator" | "admin">(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  coinBalance: integer("coin_balance").notNull().default(0),
  reputation: integer("reputation").notNull().default(0),
  influence: integer("influence").notNull().default(0),
  credibility: integer("credibility").notNull().default(0),
  threadCount: integer("thread_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  upvotesReceived: integer("upvotes_received").notNull().default(0),
  dailyStreak: integer("daily_streak").notNull().default(0),
  lastActiveDate: date("last_active_date"),
  weeklyXp: integer("weekly_xp").notNull().default(0),
  weeklyXpReset: date("weekly_xp_reset"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessionsTable = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const threadsTable = pgTable("threads", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorId: uuid("author_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull().default("discussion").$type<"discussion" | "poll">(),
  tags: text("tags").notNull().default("[]"),
  pinned: boolean("pinned").notNull().default(false),
  locked: boolean("locked").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  score: integer("score").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  crewId: uuid("crew_id").references(() => crewsTable.id, { onDelete: "set null" }),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const commentsTable = pgTable("comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  threadId: uuid("thread_id")
    .notNull()
    .references(() => threadsTable.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id").references((): AnyPgColumn => commentsTable.id, {
    onDelete: "cascade",
  }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  score: integer("score").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const votesTable = pgTable(
  "votes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull().$type<"thread" | "comment">(),
    targetId: uuid("target_id").notNull(),
    value: integer("value").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetType, t.targetId] })],
);

export const xpEventsTable = pgTable("xp_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  targetId: uuid("target_id"),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const boostsTable = pgTable("boosts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  multiplier: real("multiplier").notNull().default(1.0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const crewsTable = pgTable("crews", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  tag: text("tag").notNull().unique(),
  description: text("description"),
  crewXp: integer("crew_xp").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const crewMembersTable = pgTable("crew_members", {
  userId: uuid("user_id")
    .notNull()
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  crewId: uuid("crew_id")
    .notNull()
    .references(() => crewsTable.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("member"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
});

export const missionsTable = pgTable("missions", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: text("type").notNull().$type<"daily" | "weekly">(),
  key: text("key").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  xpReward: integer("xp_reward").notNull(),
  targetCount: integer("target_count").notNull(),
});

export const userMissionsTable = pgTable(
  "user_missions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missionsTable.id, { onDelete: "cascade" }),
    progress: integer("progress").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    claimed: boolean("claimed").notNull().default(false),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.missionId] })],
);

export const coinTransactionsTable = pgTable("coin_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const storeItemsTable = pgTable("store_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: text("type").notNull().$type<"boost" | "cosmetic" | "badge">(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  cost: integer("cost").notNull(),
  metadata: text("metadata").notNull().default("{}"),
  active: boolean("active").notNull().default(true),
});

export const purchasesTable = pgTable("purchases", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  itemId: uuid("item_id")
    .notNull()
    .references(() => storeItemsTable.id, { onDelete: "cascade" }),
  purchasedAt: timestamp("purchased_at", { withTimezone: true }).defaultNow().notNull(),
});

export const eventsTable = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull().$type<"countdown" | "trailer" | "digest">(),
  description: text("description").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  xpMultiplier: real("xp_multiplier").notNull().default(1.0),
  coinReward: integer("coin_reward").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const eventParticipantsTable = pgTable(
  "event_participants",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => eventsTable.id, { onDelete: "cascade" }),
    participatedAt: timestamp("participated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

export const reactionsTable = pgTable(
  "reactions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull().$type<"thread" | "comment">(),
    targetId: uuid("target_id").notNull(),
    reactionType: text("reaction_type").notNull().$type<"fire" | "eyes" | "heart" | "laugh" | "down">(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetType, t.targetId, t.reactionType] })],
);

export const bookmarksTable = pgTable(
  "bookmarks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => threadsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.threadId] })],
);

export const followsTable = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    followeeId: uuid("followee_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followeeId] })],
);

export const notificationsTable = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type").notNull().$type<
    "reply" | "mention" | "upvote" | "follow" | "thread_locked" | "announcement" | "reaction"
  >(),
  actorId: uuid("actor_id").references(() => usersTable.id, { onDelete: "set null" }),
  targetType: text("target_type"),
  targetId: uuid("target_id"),
  body: text("body").notNull().default(""),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pollsTable = pgTable("polls", {
  id: uuid("id").defaultRandom().primaryKey(),
  threadId: uuid("thread_id")
    .notNull()
    .unique()
    .references(() => threadsTable.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  multiSelect: boolean("multi_select").notNull().default(false),
  closesAt: timestamp("closes_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pollOptionsTable = pgTable("poll_options", {
  id: uuid("id").defaultRandom().primaryKey(),
  pollId: uuid("poll_id")
    .notNull()
    .references(() => pollsTable.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  order: integer("order").notNull().default(0),
});

export const pollVotesTable = pgTable(
  "poll_votes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    optionId: uuid("option_id")
      .notNull()
      .references(() => pollOptionsTable.id, { onDelete: "cascade" }),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => pollsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.optionId] })],
);

export const moderationLogTable = pgTable("moderation_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  moderatorId: uuid("moderator_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: uuid("target_id").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  createdAt: true,
  passwordHash: true,
});

export type User = typeof usersTable.$inferSelect;
export type Session = typeof sessionsTable.$inferSelect;
export type Thread = typeof threadsTable.$inferSelect;
export type Comment = typeof commentsTable.$inferSelect;
export type Vote = typeof votesTable.$inferSelect;
export type XpEvent = typeof xpEventsTable.$inferSelect;
export type Boost = typeof boostsTable.$inferSelect;
export type Crew = typeof crewsTable.$inferSelect;
export type CrewMember = typeof crewMembersTable.$inferSelect;
export type Mission = typeof missionsTable.$inferSelect;
export type UserMission = typeof userMissionsTable.$inferSelect;
export type CoinTransaction = typeof coinTransactionsTable.$inferSelect;
export type StoreItem = typeof storeItemsTable.$inferSelect;
export type Purchase = typeof purchasesTable.$inferSelect;
export type Event = typeof eventsTable.$inferSelect;
export type EventParticipant = typeof eventParticipantsTable.$inferSelect;
export type Reaction = typeof reactionsTable.$inferSelect;
export type Bookmark = typeof bookmarksTable.$inferSelect;
export type Follow = typeof followsTable.$inferSelect;
export type Notification = typeof notificationsTable.$inferSelect;
export type Poll = typeof pollsTable.$inferSelect;
export type PollOption = typeof pollOptionsTable.$inferSelect;
export type PollVote = typeof pollVotesTable.$inferSelect;
export type ModerationLog = typeof moderationLogTable.$inferSelect;

export type PublicUser = Omit<User, "passwordHash">;

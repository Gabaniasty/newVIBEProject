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
  neonColor: text("neon_color").notNull().default("#ff2fa6"),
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
  score: integer("score").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  crewId: uuid("crew_id").references(() => crewsTable.id, { onDelete: "set null" }),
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

export type PublicUser = Omit<User, "passwordHash">;

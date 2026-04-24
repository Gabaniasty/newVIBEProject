import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { db, usersTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  activateStarterBoost,
  checkAndUpdateStreak,
  awardXp,
  PUBLIC_USER_FIELDS,
} from "../lib/xp.js";

const router = Router();

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function setSessionCookie(res: import("express").Response, token: string) {
  res.cookie("vx_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_MS,
  });
}

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color");

const signupSchema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(6).max(128),
  gender: z.enum(["male", "female"]).default("male"),
  neonColor: hexColor.default("#ff3b8a"),
});

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

router.post("/auth/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const { username, password, gender, neonColor } = parsed.data;

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()))
    .limit(1);

  if (existing) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const lowerUsername = username.toLowerCase();

  const today = new Date().toISOString().slice(0, 10);

  const [user] = await db
    .insert(usersTable)
    .values({
      username: lowerUsername,
      passwordHash,
      gender,
      neonColor,
      dailyStreak: 1,
      lastActiveDate: today,
    })
    .returning(PUBLIC_USER_FIELDS);

  await activateStarterBoost(user.id);

  await awardXp({
    userId: user.id,
    baseAmount: 15,
    eventType: "login",
    gender: user.gender,
  });

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await db.insert(sessionsTable).values({ id: token, userId: user.id, expiresAt });

  setSessionCookie(res, token);
  res.status(201).json({ user });
});

router.post("/auth/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { username, password } = parsed.data;

  const [row] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()))
    .limit(1);

  if (!row) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  const valid = await bcrypt.compare(password, row.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  await checkAndUpdateStreak(row.id, row.gender);

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await db.insert(sessionsTable).values({ id: token, userId: row.id, expiresAt });

  setSessionCookie(res, token);

  const [user] = await db
    .select(PUBLIC_USER_FIELDS)
    .from(usersTable)
    .where(eq(usersTable.id, row.id))
    .limit(1);

  res.json({ user });
});

router.post("/auth/logout", async (req, res) => {
  const token = req.cookies?.vx_session as string | undefined;
  if (token) {
    await db.delete(sessionsTable).where(eq(sessionsTable.id, token));
    res.clearCookie("vx_session", { path: "/" });
  }
  res.json({ ok: true });
});

export default router;

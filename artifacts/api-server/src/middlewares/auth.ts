import type { Request, Response, NextFunction } from "express";
import { db, sessionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { PublicUser } from "@workspace/db";

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      sessionId?: string;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.vx_session as string | undefined;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, token))
    .limit(1);

  if (!session || session.expiresAt < new Date()) {
    res.clearCookie("vx_session", { path: "/" });
    res.status(401).json({ error: "Session expired" });
    return;
  }

  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      gender: usersTable.gender,
      neonColor: usersTable.neonColor,
      xp: usersTable.xp,
      level: usersTable.level,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.id, session.userId))
    .limit(1);

  if (!user) {
    res.clearCookie("vx_session", { path: "/" });
    res.status(401).json({ error: "User not found" });
    return;
  }

  req.user = user;
  req.sessionId = token;
  next();
}

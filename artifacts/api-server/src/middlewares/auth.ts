import type { Request, Response, NextFunction } from "express";
import { db, sessionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { PublicUser } from "@workspace/db";
import { PUBLIC_USER_FIELDS } from "../lib/xp.js";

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
    .select(PUBLIC_USER_FIELDS)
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

export function requireRole(...roles: Array<"moderator" | "admin">) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const userRole = (req.user as { role?: string }).role ?? "user";
    // admin implicitly passes moderator checks
    if (userRole === "admin") {
      next();
      return;
    }
    if (!roles.includes(userRole as "moderator" | "admin")) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    next();
  };
}

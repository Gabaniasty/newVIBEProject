import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

export async function seedAdmin(): Promise<void> {
  const username = process.env.ADMIN_USERNAME;
  if (!username) return;
  const lower = username.toLowerCase();
  const [user] = await db
    .select({ id: usersTable.id, role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.username, lower))
    .limit(1);
  if (!user) {
    logger.info({ username: lower }, "ADMIN_USERNAME not yet registered; skipping role seed");
    return;
  }
  if (user.role === "admin") return;
  await db.update(usersTable).set({ role: "admin" }).where(eq(usersTable.id, user.id));
  logger.info({ username: lower }, "Promoted user to admin");
}

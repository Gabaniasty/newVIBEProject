import { Router } from "express";
import { z } from "zod";
import { db, moderationLogTable, usersTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/mod/log", requireAuth, requireRole("moderator", "admin"), async (_req, res) => {
  const rows = await db
    .select({
      id: moderationLogTable.id,
      moderatorId: moderationLogTable.moderatorId,
      moderatorUsername: usersTable.username,
      action: moderationLogTable.action,
      targetType: moderationLogTable.targetType,
      targetId: moderationLogTable.targetId,
      reason: moderationLogTable.reason,
      createdAt: moderationLogTable.createdAt,
    })
    .from(moderationLogTable)
    .leftJoin(usersTable, eq(moderationLogTable.moderatorId, usersTable.id))
    .orderBy(desc(moderationLogTable.createdAt))
    .limit(200);
  res.json({ entries: rows });
});

const setRoleSchema = z.object({
  role: z.enum(["user", "moderator", "admin"]),
});

router.post("/mod/users/:id/role", requireAuth, requireRole("admin"), async (req, res) => {
  const idP = z.string().uuid().safeParse(req.params.id);
  if (!idP.success) { res.status(400).json({ error: "Invalid user ID" }); return; }
  const b = setRoleSchema.safeParse(req.body);
  if (!b.success) { res.status(400).json({ error: "Invalid role" }); return; }

  const [updated] = await db
    .update(usersTable)
    .set({ role: b.data.role })
    .where(eq(usersTable.id, idP.data))
    .returning({ id: usersTable.id, username: usersTable.username, role: usersTable.role });
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }

  await db.insert(moderationLogTable).values({
    moderatorId: req.user!.id,
    action: `set_role_${b.data.role}`,
    targetType: "user",
    targetId: idP.data,
    reason: null,
  });
  res.json({ user: updated });
});

export default router;

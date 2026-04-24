import { db, notificationsTable } from "@workspace/db";
import { and, eq, gte } from "drizzle-orm";

type NotifType =
  | "reply"
  | "mention"
  | "upvote"
  | "follow"
  | "thread_locked"
  | "announcement"
  | "reaction";

type CreateNotification = {
  userId: string;
  actorId?: string | null;
  type: NotifType;
  targetType?: string | null;
  targetId?: string | null;
  body?: string;
  dedupWindowSec?: number;
};

export async function createNotification(opts: CreateNotification): Promise<void> {
  const dedup = opts.dedupWindowSec ?? 60;
  if (opts.userId === opts.actorId) return; // don't self-notify

  if (dedup > 0 && opts.targetId) {
    const since = new Date(Date.now() - dedup * 1000);
    const [existing] = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.userId, opts.userId),
          eq(notificationsTable.type, opts.type),
          eq(notificationsTable.targetId, opts.targetId),
          gte(notificationsTable.createdAt, since),
        ),
      )
      .limit(1);
    if (existing) return;
  }

  await db.insert(notificationsTable).values({
    userId: opts.userId,
    actorId: opts.actorId ?? null,
    type: opts.type,
    targetType: opts.targetType ?? null,
    targetId: opts.targetId ?? null,
    body: opts.body ?? "",
  });
}

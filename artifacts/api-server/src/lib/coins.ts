import { db, usersTable, coinTransactionsTable } from "@workspace/db";
import { and, eq, gte, sql } from "drizzle-orm";

const COIN_AMOUNTS: Record<string, number> = {
  post: 5,
  comment: 2,
  upvote_received: 1,
  daily_login: 10,
  mission_daily: 15,
  mission_weekly: 50,
  event_reward: 500,
  purchase: 0,
};

export async function awardCoins(
  userId: string,
  reason: string,
  override?: number,
): Promise<number> {
  const amount = override !== undefined ? override : (COIN_AMOUNTS[reason] ?? 0);
  if (amount === 0) return 0;

  await db.transaction(async (tx) => {
    await tx.insert(coinTransactionsTable).values({ userId, amount, reason });
    await tx
      .update(usersTable)
      .set({ coinBalance: sql`${usersTable.coinBalance} + ${amount}` })
      .where(eq(usersTable.id, userId));
  });

  return amount;
}

export async function spendCoins(
  userId: string,
  amount: number,
  reason: string,
): Promise<boolean> {
  const updated = await db
    .update(usersTable)
    .set({ coinBalance: sql`${usersTable.coinBalance} - ${amount}` })
    .where(and(eq(usersTable.id, userId), gte(usersTable.coinBalance, amount)))
    .returning({ id: usersTable.id });

  if (updated.length === 0) return false;

  await db.insert(coinTransactionsTable).values({
    userId,
    amount: -amount,
    reason,
  });

  return true;
}

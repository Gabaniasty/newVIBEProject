import { db, usersTable, coinTransactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

type CoinReason =
  | "post"
  | "comment"
  | "upvote_received"
  | "daily_login"
  | "mission_daily"
  | "mission_weekly"
  | "event_reward"
  | "purchase";

const COIN_AMOUNTS: Record<CoinReason, number> = {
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
  reason: CoinReason,
  override?: number,
): Promise<number> {
  const amount = override !== undefined ? override : COIN_AMOUNTS[reason];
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
  let success = false;
  await db.transaction(async (tx) => {
    const [user] = await tx
      .select({ coinBalance: usersTable.coinBalance })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!user || user.coinBalance < amount) return;

    await tx
      .update(usersTable)
      .set({ coinBalance: sql`${usersTable.coinBalance} - ${amount}` })
      .where(eq(usersTable.id, userId));

    await tx.insert(coinTransactionsTable).values({
      userId,
      amount: -amount,
      reason,
    });

    success = true;
  });
  return success;
}

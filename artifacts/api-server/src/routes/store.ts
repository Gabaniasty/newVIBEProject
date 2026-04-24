import { Router } from "express";
import {
  db,
  storeItemsTable,
  purchasesTable,
  usersTable,
  boostsTable,
  coinTransactionsTable,
} from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { BOOST_TYPES, type BoostType } from "../lib/xp.js";

const router = Router();

router.get("/store/items", requireAuth, async (req, res) => {
  const userId = req.user!.id;

  const [items, myPurchases] = await Promise.all([
    db
      .select()
      .from(storeItemsTable)
      .where(eq(storeItemsTable.active, true)),
    db
      .select({ itemId: purchasesTable.itemId })
      .from(purchasesTable)
      .where(eq(purchasesTable.userId, userId)),
  ]);

  const ownedSet = new Set(myPurchases.map((p) => p.itemId));

  res.json({
    items: items.map((item) => ({
      ...item,
      metadata: JSON.parse(item.metadata),
      owned: ownedSet.has(item.id),
    })),
  });
});

router.post("/store/purchase/:itemId", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const itemId = req.params.itemId as string;

  const [item] = await db
    .select()
    .from(storeItemsTable)
    .where(and(eq(storeItemsTable.id, itemId), eq(storeItemsTable.active, true)))
    .limit(1);

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  if (item.type !== "boost") {
    const [existing] = await db
      .select({ id: purchasesTable.id })
      .from(purchasesTable)
      .where(and(eq(purchasesTable.userId, userId), eq(purchasesTable.itemId, itemId)))
      .limit(1);
    if (existing) {
      res.status(409).json({ error: "Already owned" });
      return;
    }
  }

  const meta = JSON.parse(item.metadata) as Record<string, string>;
  let updatedUser: { coinBalance: number; neonColor: string; equippedBadge: string | null } | undefined;

  try {
    await db.transaction(async (tx) => {
      const deducted = await tx
        .update(usersTable)
        .set({ coinBalance: sql`${usersTable.coinBalance} - ${item.cost}` })
        .where(and(eq(usersTable.id, userId), gte(usersTable.coinBalance, item.cost)))
        .returning({ coinBalance: usersTable.coinBalance, neonColor: usersTable.neonColor, equippedBadge: usersTable.equippedBadge });

      if (deducted.length === 0) {
        throw Object.assign(new Error("Insufficient Vice Coins"), { status: 402 });
      }

      if (item.type !== "boost") {
        const [existingInTx] = await tx
          .select({ id: purchasesTable.id })
          .from(purchasesTable)
          .where(and(eq(purchasesTable.userId, userId), eq(purchasesTable.itemId, itemId)))
          .limit(1);
        if (existingInTx) {
          throw Object.assign(new Error("Already owned"), { status: 409 });
        }
      }

      await tx.insert(coinTransactionsTable).values({
        userId,
        amount: -item.cost,
        reason: `purchase:${item.name}`,
      });

      await tx.insert(purchasesTable).values({ userId, itemId });

      if (item.type === "boost" && meta.boostType) {
        const durationHours = Number(meta.durationHours ?? 24);
        const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);
        const boostMeta = BOOST_TYPES[meta.boostType as BoostType];
        const actualMultiplier = boostMeta?.multiplier ?? 1.0;
        await tx.insert(boostsTable).values({ userId, type: meta.boostType, multiplier: actualMultiplier, expiresAt });
      }

      if (item.type === "cosmetic" && meta.neonColor) {
        const [u] = await tx
          .update(usersTable)
          .set({ neonColor: meta.neonColor })
          .where(eq(usersTable.id, userId))
          .returning({ coinBalance: usersTable.coinBalance, neonColor: usersTable.neonColor, equippedBadge: usersTable.equippedBadge });
        updatedUser = u;
      } else if (item.type === "badge" && meta.badge) {
        const [u] = await tx
          .update(usersTable)
          .set({ equippedBadge: meta.badge })
          .where(eq(usersTable.id, userId))
          .returning({ coinBalance: usersTable.coinBalance, neonColor: usersTable.neonColor, equippedBadge: usersTable.equippedBadge });
        updatedUser = u;
      } else {
        updatedUser = deducted[0];
      }
    });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    if (e.status === 402 || e.status === 409) {
      res.status(e.status).json({ error: e.message });
      return;
    }
    throw err;
  }

  res.json({
    success: true,
    coinBalance: updatedUser?.coinBalance ?? 0,
    neonColor: updatedUser?.neonColor,
    equippedBadge: updatedUser?.equippedBadge ?? null,
  });
});

export default router;

import { Router } from "express";
import {
  db,
  storeItemsTable,
  purchasesTable,
  usersTable,
  boostsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { spendCoins } from "../lib/coins.js";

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
  const { itemId } = req.params;

  const [item] = await db
    .select()
    .from(storeItemsTable)
    .where(and(eq(storeItemsTable.id, itemId), eq(storeItemsTable.active, true)))
    .limit(1);

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const [user] = await db
    .select({ coinBalance: usersTable.coinBalance })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.coinBalance < item.cost) {
    res.status(402).json({ error: "Insufficient Vice Coins" });
    return;
  }

  const meta = JSON.parse(item.metadata) as Record<string, string>;

  const existing = await db
    .select({ id: purchasesTable.id })
    .from(purchasesTable)
    .where(
      and(
        eq(purchasesTable.userId, userId),
        eq(purchasesTable.itemId, itemId),
      ),
    )
    .limit(1);

  if (item.type !== "boost" && existing.length > 0) {
    res.status(409).json({ error: "Already owned" });
    return;
  }

  const success = await spendCoins(userId, item.cost, `purchase:${item.name}`);
  if (!success) {
    res.status(402).json({ error: "Insufficient Vice Coins" });
    return;
  }

  await db.insert(purchasesTable).values({ userId, itemId });

  if (item.type === "boost" && meta.boostType) {
    const durationHours = Number(meta.durationHours ?? 24);
    const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);
    await db.insert(boostsTable).values({
      userId,
      type: meta.boostType,
      multiplier: 1.0,
      expiresAt,
    });
  }

  if (item.type === "cosmetic" && meta.neonColor) {
    await db
      .update(usersTable)
      .set({ neonColor: meta.neonColor })
      .where(eq(usersTable.id, userId));
  }

  if (item.type === "badge" && meta.badge) {
    await db
      .update(usersTable)
      .set({ equippedBadge: meta.badge })
      .where(eq(usersTable.id, userId));
  }

  const [updatedUser] = await db
    .select({ coinBalance: usersTable.coinBalance, neonColor: usersTable.neonColor, equippedBadge: usersTable.equippedBadge })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  res.json({
    success: true,
    coinBalance: updatedUser?.coinBalance ?? 0,
    neonColor: updatedUser?.neonColor,
    equippedBadge: updatedUser?.equippedBadge ?? null,
  });
});

export default router;

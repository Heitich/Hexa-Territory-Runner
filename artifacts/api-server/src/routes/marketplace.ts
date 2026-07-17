import { Router } from "express";
import { db } from "../lib/db";
import { marketItemsTable, inventoryTable, playersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/marketplace/items", async (req, res) => {
  const { category, rarity } = req.query;
  let items = await db.select().from(marketItemsTable).where(eq(marketItemsTable.isAvailable, true));
  if (category) items = items.filter(i => i.category === category);
  if (rarity) items = items.filter(i => i.rarity === rarity);
  res.json(items);
});

router.get("/marketplace/items/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [item] = await db.select().from(marketItemsTable).where(eq(marketItemsTable.id, id)).limit(1);
  if (!item) return res.status(404).json({ error: "Item not found" });
  return res.json(item);
});

router.post("/marketplace/purchase", async (req, res) => {
  const { playerId, itemId, currency } = req.body;
  const [item] = await db.select().from(marketItemsTable).where(eq(marketItemsTable.id, itemId)).limit(1);
  if (!item) return res.status(404).json({ error: "Item not found" });
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, playerId)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });

  const cost = currency === "premium" ? (item.pricePremium ?? 0) : (item.priceCoins ?? 0);
  const balance = currency === "premium" ? player.premiumCoins : player.coins;
  if (balance < cost) return res.status(400).json({ error: "Insufficient funds" });

  const [inv] = await db.insert(inventoryTable).values({ playerId, itemId }).returning();
  if (currency === "premium") {
    await db.update(playersTable).set({ premiumCoins: player.premiumCoins - cost }).where(eq(playersTable.id, playerId));
  } else {
    await db.update(playersTable).set({ coins: player.coins - cost }).where(eq(playersTable.id, playerId));
  }
  return res.json({ success: true, inventoryId: inv.id, newBalance: balance - cost });
});

export default router;

import { Router } from "express";
import { db } from "../lib/db";
import { playersTable, inventoryTable, playerAchievementsTable, achievementsTable, marketItemsTable, locationHistoryTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/players/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, id)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });
  return res.json(player);
});

router.put("/players/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { username, region, city, avatarUrl } = req.body;
  const [updated] = await db.update(playersTable)
    .set({ username, region, city, avatarUrl })
    .where(eq(playersTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "Player not found" });
  return res.json(updated);
});

router.get("/players/:id/inventory", async (req, res) => {
  const id = parseInt(req.params.id);
  const items = await db.select().from(inventoryTable).where(eq(inventoryTable.playerId, id));
  res.json(items);
});

router.get("/players/:id/achievements", async (req, res) => {
  const id = parseInt(req.params.id);
  const rows = await db
    .select({ achievement: achievementsTable, unlockedAt: playerAchievementsTable.unlockedAt })
    .from(playerAchievementsTable)
    .innerJoin(achievementsTable, eq(playerAchievementsTable.achievementId, achievementsTable.id))
    .where(eq(playerAchievementsTable.playerId, id));
  res.json(rows);
});

// Alias: /achievements/player/:playerId (used by generated hooks)
router.get("/achievements/player/:playerId", async (req, res) => {
  const id = parseInt(req.params.playerId);
  const rows = await db
    .select({ achievement: achievementsTable, unlockedAt: playerAchievementsTable.unlockedAt })
    .from(playerAchievementsTable)
    .innerJoin(achievementsTable, eq(playerAchievementsTable.achievementId, achievementsTable.id))
    .where(eq(playerAchievementsTable.playerId, id));
  res.json(rows);
});

// GET /players/:id/stats
router.get("/players/:id/stats", async (req, res) => {
  const id = parseInt(req.params.id);
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, id)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });
  const achievements = await db.select().from(playerAchievementsTable).where(eq(playerAchievementsTable.playerId, id));
  const inventory = await db.select().from(inventoryTable).where(eq(inventoryTable.playerId, id));
  const location = await db.select().from(locationHistoryTable)
    .where(eq(locationHistoryTable.playerId, id))
    .orderBy(desc(locationHistoryTable.recordedAt)).limit(1);
  return res.json({
    id: player.id,
    username: player.username,
    level: player.level,
    xp: player.xp,
    totalDistanceKm: parseFloat(String(player.totalDistanceKm)),
    hexesCaptured: player.hexesCaptured,
    hexesOwned: player.hexesOwned,
    rank: player.rank,
    coins: player.coins,
    premiumCoins: player.premiumCoins,
    achievementCount: achievements.length,
    inventoryCount: inventory.length,
    lastLocation: location[0] ?? null
  });
});

// GET /players/:id/location (GPS history)
router.get("/players/:id/location", async (req, res) => {
  const id = parseInt(req.params.id);
  const history = await db.select().from(locationHistoryTable)
    .where(eq(locationHistoryTable.playerId, id))
    .orderBy(desc(locationHistoryTable.recordedAt)).limit(20);
  res.json(history);
});

// POST /players/:id/location (update GPS position)
router.post("/players/:id/location", async (req, res) => {
  const id = parseInt(req.params.id);
  const { lat, lng, speedKmh, accuracyM, heading } = req.body;
  const [record] = await db.insert(locationHistoryTable).values({
    playerId: id,
    lat: String(lat), lng: String(lng),
    speedKmh: String(speedKmh ?? 0),
    accuracyM: String(accuracyM ?? 0),
    heading: String(heading ?? 0),
  }).returning();
  res.json({ success: true, recordId: record.id });
});

// GET /players (list all)
router.get("/players", async (req, res) => {
  const { region, city, guildId, limit } = req.query;
  let players = await db.select().from(playersTable).orderBy(desc(playersTable.level));
  if (region) players = players.filter(p => p.region === region);
  if (city) players = players.filter(p => p.city === city);
  if (guildId) players = players.filter(p => p.guildId === Number(guildId));
  res.json(players.slice(0, Number(limit) || 50));
});

// Alias: /marketplace/inventory/:playerId (used by generated hooks)
router.get("/marketplace/inventory/:playerId", async (req, res) => {
  const id = parseInt(req.params.playerId);
  const items = await db
    .select({ inventory: inventoryTable, item: marketItemsTable })
    .from(inventoryTable)
    .innerJoin(marketItemsTable, eq(inventoryTable.itemId, marketItemsTable.id))
    .where(eq(inventoryTable.playerId, id));
  res.json(items);
});

export default router;

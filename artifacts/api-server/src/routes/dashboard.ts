import { Router } from "express";
import { db } from "../lib/db";
import {
  playersTable, guildsTable, territoriesTable, gameEventsTable,
  feedPostsTable, notificationsTable, warsTable, seasonsTable
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  const playerId = Number(req.query.playerId);
  if (!playerId) return res.status(400).json({ error: "playerId required" });
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, playerId)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });

  const [activeSeason] = await db.select().from(seasonsTable).where(eq(seasonsTable.status, "active")).limit(1);
  const [activeWar] = await db.select().from(warsTable).where(eq(warsTable.status, "active")).limit(1);
  const [activeEvent] = await db.select().from(gameEventsTable).where(eq(gameEventsTable.status, "active")).limit(1);
  const unreadNotifs = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.playerId, playerId));
  const unreadCount = unreadNotifs.filter(n => n.isRead === 0).length;

  return res.json({
    player,
    activeSeason: activeSeason ?? null,
    activeWar: activeWar ?? null,
    activeEvent: activeEvent ?? null,
    unreadNotifications: unreadCount,
    hexesOwned: player.hexesOwned,
    guildId: player.guildId ?? null
  });
});

router.get("/dashboard/activity", async (req, res) => {
  const playerId = Number(req.query.playerId);
  const limit = Number(req.query.limit) || 10;
  const posts = await db.select().from(feedPostsTable)
    .orderBy(desc(feedPostsTable.createdAt)).limit(limit);
  res.json(posts);
});

router.get("/dashboard/map-snapshot", async (req, res) => {
  const territories = await db.select().from(territoriesTable);
  const neutral = territories.filter(t => t.ownerType === "neutral" || !t.ownerId).length;
  const captured = territories.length - neutral;

  const guildMap = new Map<string, { guildId: number; guildName: string; color: string; count: number }>();
  for (const t of territories) {
    if (t.ownerType === "guild" && t.ownerId) {
      const key = String(t.ownerId);
      const existing = guildMap.get(key);
      if (existing) { existing.count++; }
      else { guildMap.set(key, { guildId: t.ownerId, guildName: t.ownerName ?? "Unknown", color: t.ownerColor ?? "#888", count: 1 }); }
    }
  }

  res.json({
    totalHexes: territories.length,
    capturedHexes: captured,
    neutralCount: neutral,
    guildHexCounts: Array.from(guildMap.values()),
    hotspots: territories.slice(0, 5).map(t => ({
      lat: parseFloat(t.lat),
      lng: parseFloat(t.lng),
      intensity: t.level / 5
    }))
  });
});

export default router;

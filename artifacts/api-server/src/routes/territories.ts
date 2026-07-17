import { Router } from "express";
import { db } from "../lib/db";
import { territoriesTable, playersTable, guildsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/territories", async (req, res) => {
  const { lat, lng, radius } = req.query;
  const territories = await db.select().from(territoriesTable);
  res.json(territories);
});

router.get("/territories/:hexId", async (req, res) => {
  const { hexId } = req.params;
  const [territory] = await db.select().from(territoriesTable).where(eq(territoriesTable.hexId, hexId)).limit(1);
  if (!territory) return res.status(404).json({ error: "Territory not found" });
  return res.json(territory);
});

router.post("/territories/:hexId/capture", async (req, res) => {
  const { hexId } = req.params;
  const { playerId, lat, lng } = req.body;
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, playerId)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });

  const [existing] = await db.select().from(territoriesTable).where(eq(territoriesTable.hexId, hexId)).limit(1);
  const ownerType = player.guildId ? "guild" : "player";
  const ownerId = ownerType === "guild" ? player.guildId! : player.id;
  let ownerName = player.username;
  let ownerColor = "#00bfff";

  if (player.guildId) {
    const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, player.guildId)).limit(1);
    if (guild) { ownerName = guild.name; ownerColor = guild.color; }
  }

  if (existing) {
    await db.update(territoriesTable).set({
      ownerId, ownerType, ownerName, ownerColor, capturedAt: new Date()
    }).where(eq(territoriesTable.hexId, hexId));
  } else {
    await db.insert(territoriesTable).values({
      hexId, ownerId, ownerType, ownerName, ownerColor,
      lat: String(lat), lng: String(lng), capturedAt: new Date()
    });
  }

  const xpGain = 50;
  await db.update(playersTable).set({
    xp: player.xp + xpGain,
    hexesCaptured: player.hexesCaptured + 1
  }).where(eq(playersTable.id, playerId));

  return res.json({ success: true, hexId, xpGained: xpGain, ownerName });
});

// GET /territories/summary
router.get("/territories/summary", async (req, res) => {
  const territories = await db.select().from(territoriesTable);
  const total = territories.length;
  const captured = territories.filter(t => t.ownerId).length;
  const neutral = total - captured;

  const ownerMap = new Map<string, { ownerId: number; ownerName: string; ownerType: string; ownerColor: string; count: number }>();
  for (const t of territories) {
    if (t.ownerId && t.ownerName) {
      const key = `${t.ownerType}-${t.ownerId}`;
      const ex = ownerMap.get(key);
      if (ex) ex.count++;
      else ownerMap.set(key, { ownerId: t.ownerId, ownerName: t.ownerName, ownerType: t.ownerType ?? "player", ownerColor: t.ownerColor ?? "#888", count: 1 });
    }
  }

  res.json({
    totalHexes: total,
    capturedHexes: captured,
    neutralHexes: neutral,
    topOwners: Array.from(ownerMap.values()).sort((a, b) => b.count - a.count).slice(0, 10)
  });
});

export default router;

import { Router } from "express";
import { db } from "../lib/db";
import { seasonsTable, rankingSnapshotsTable, playersTable } from "@workspace/db";
import { eq, desc, asc } from "drizzle-orm";

const router = Router();

router.get("/seasons", async (req, res) => {
  const seasons = await db.select().from(seasonsTable).orderBy(desc(seasonsTable.number));
  res.json(seasons);
});

router.get("/seasons/current", async (req, res) => {
  const [current] = await db.select().from(seasonsTable)
    .where(eq(seasonsTable.status, "active")).limit(1);
  if (!current) return res.status(404).json({ error: "No active season" });
  return res.json(current);
});

// Alias: /seasons/active (used by generated hooks)
router.get("/seasons/active", async (req, res) => {
  const [current] = await db.select().from(seasonsTable)
    .where(eq(seasonsTable.status, "active")).limit(1);
  if (!current) return res.status(404).json({ error: "No active season" });
  return res.json(current);
});

router.get("/seasons/leaderboard", async (req, res) => {
  const { seasonId, type, limit } = req.query;
  const players = await db.select().from(playersTable).orderBy(desc(playersTable.xp)).limit(Number(limit) || 50);
  const leaderboard = players.map((p, i) => ({
    rank: i + 1,
    id: p.id,
    name: p.username,
    xp: p.xp,
    level: p.level,
    hexesOwned: p.hexesOwned,
    distanceKm: p.totalDistanceKm
  }));
  res.json(leaderboard);
});

export default router;

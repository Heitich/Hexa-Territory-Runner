import { Router } from "express";
import { db, runsTable, profilesTable, hexagonsTable } from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";

const router = Router();

async function buildRankings(since: Date) {
  const profile = await db.select().from(profilesTable).where(eq(profilesTable.id, 1)).limit(1);
  if (profile.length === 0) return [];

  const p = profile[0];
  const recentRuns = await db
    .select()
    .from(runsTable)
    .where(and(eq(runsTable.userId, 1), eq(runsTable.status, "completed"), gte(runsTable.startedAt, since)));

  const totalDistance = recentRuns.reduce((acc, r) => acc + r.distanceKm, 0);
  const totalTime = recentRuns.reduce((acc, r) => acc + r.durationSeconds, 0);

  const hexCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(hexagonsTable)
    .where(and(eq(hexagonsTable.userId, 1), gte(hexagonsTable.capturedAt, since)));

  return [
    {
      rank: 1,
      user_id: p.id,
      display_name: p.displayName,
      avatar_url: p.avatarUrl,
      total_distance_km: Math.round(totalDistance * 100) / 100,
      total_runs: recentRuns.length,
      total_time_seconds: totalTime,
      hexagons_captured: Number(hexCount[0]?.count ?? 0),
    },
  ];
}

router.get("/rankings/weekly", async (req, res) => {
  try {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    return res.json(await buildRankings(startOfWeek));
  } catch (err) {
    req.log.error({ err }, "getWeeklyRankings failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/rankings/monthly", async (req, res) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return res.json(await buildRankings(startOfMonth));
  } catch (err) {
    req.log.error({ err }, "getMonthlyRankings failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

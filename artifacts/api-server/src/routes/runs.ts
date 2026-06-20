import { Router } from "express";
import { db, runsTable, profilesTable, hexagonsTable } from "@workspace/db";
import { eq, desc, and, gte, sql } from "drizzle-orm";

const router = Router();
const USER_ID = 1;

function formatRun(r: typeof runsTable.$inferSelect) {
  return {
    id: r.id,
    user_id: r.userId,
    status: r.status,
    started_at: r.startedAt.toISOString(),
    ended_at: r.endedAt ? r.endedAt.toISOString() : null,
    distance_km: r.distanceKm,
    duration_seconds: r.durationSeconds,
    avg_pace_seconds_per_km: r.avgPaceSecondsPerKm,
    avg_speed_kmh: r.avgSpeedKmh,
    calories: r.calories,
    route_points: (r.routePoints as unknown[]) ?? [],
    hexagons_captured: r.hexagonsCaptured,
    notes: r.notes,
  };
}

router.get("/runs", async (req, res) => {
  try {
    const limit = parseInt(String(req.query.limit ?? "20"), 10);
    const offset = parseInt(String(req.query.offset ?? "0"), 10);
    const status = req.query.status as string | undefined;

    const conditions = [eq(runsTable.userId, USER_ID)];
    if (status) conditions.push(eq(runsTable.status, status));

    const runs = await db
      .select()
      .from(runsTable)
      .where(and(...conditions))
      .orderBy(desc(runsTable.startedAt))
      .limit(limit)
      .offset(offset);

    return res.json(runs.map(formatRun));
  } catch (err) {
    req.log.error({ err }, "listRuns failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/runs", async (req, res) => {
  try {
    const { started_at, notes } = req.body;
    const inserted = await db
      .insert(runsTable)
      .values({
        userId: USER_ID,
        status: "active",
        startedAt: started_at ? new Date(started_at) : new Date(),
        notes: notes ?? null,
        routePoints: [],
      })
      .returning();

    return res.status(201).json(formatRun(inserted[0]));
  } catch (err) {
    req.log.error({ err }, "createRun failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/runs/stats/summary", async (req, res) => {
  try {
    const runs = await db
      .select()
      .from(runsTable)
      .where(and(eq(runsTable.userId, USER_ID), eq(runsTable.status, "completed")));

    const totalRuns = runs.length;
    const totalDistanceKm = runs.reduce((acc, r) => acc + r.distanceKm, 0);
    const totalTimeSeconds = runs.reduce((acc, r) => acc + r.durationSeconds, 0);
    const longestRunKm = runs.reduce((acc, r) => Math.max(acc, r.distanceKm), 0);

    const pacedRuns = runs.filter(r => r.avgPaceSecondsPerKm);
    const avgPace = pacedRuns.length
      ? Math.round(pacedRuns.reduce((acc, r) => acc + (r.avgPaceSecondsPerKm ?? 0), 0) / pacedRuns.length)
      : null;
    const bestPace = pacedRuns.length
      ? Math.min(...pacedRuns.map(r => r.avgPaceSecondsPerKm ?? Infinity))
      : null;

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const thisWeekRuns = runs.filter(r => r.startedAt >= startOfWeek);
    const thisWeekDistance = thisWeekRuns.reduce((acc, r) => acc + r.distanceKm, 0);

    // streak calculation
    let streakDays = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dayRuns = runs.filter(r => {
        const rd = new Date(r.startedAt);
        rd.setHours(0, 0, 0, 0);
        return rd.getTime() === d.getTime();
      });
      if (dayRuns.length > 0) streakDays++;
      else if (i > 0) break;
    }

    return res.json({
      total_runs: totalRuns,
      total_distance_km: Math.round(totalDistanceKm * 100) / 100,
      total_time_seconds: totalTimeSeconds,
      avg_pace_seconds_per_km: avgPace,
      current_streak_days: streakDays,
      longest_run_km: Math.round(longestRunKm * 100) / 100,
      best_pace_seconds_per_km: bestPace === Infinity ? null : bestPace,
      this_week_distance_km: Math.round(thisWeekDistance * 100) / 100,
      this_week_runs: thisWeekRuns.length,
    });
  } catch (err) {
    req.log.error({ err }, "getRunSummary failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/runs/stats/weekly", async (req, res) => {
  try {
    const runs = await db
      .select()
      .from(runsTable)
      .where(and(eq(runsTable.userId, USER_ID), eq(runsTable.status, "completed")));

    const weeks: Record<string, { distance_km: number; runs: number; time_seconds: number }> = {};

    for (let i = 7; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - d.getDay() - i * 7);
      d.setHours(0, 0, 0, 0);
      const key = d.toISOString().split("T")[0];
      weeks[key] = { distance_km: 0, runs: 0, time_seconds: 0 };
    }

    for (const run of runs) {
      const runDate = new Date(run.startedAt);
      const dayOfWeek = runDate.getDay();
      const weekStart = new Date(runDate);
      weekStart.setDate(weekStart.getDate() - dayOfWeek);
      weekStart.setHours(0, 0, 0, 0);
      const key = weekStart.toISOString().split("T")[0];
      if (weeks[key]) {
        weeks[key].distance_km += run.distanceKm;
        weeks[key].runs += 1;
        weeks[key].time_seconds += run.durationSeconds;
      }
    }

    return res.json(
      Object.entries(weeks).map(([week_start, stats]) => ({
        week_start,
        distance_km: Math.round(stats.distance_km * 100) / 100,
        runs: stats.runs,
        time_seconds: stats.time_seconds,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "getWeeklyStats failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/runs/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const runs = await db
      .select()
      .from(runsTable)
      .where(and(eq(runsTable.id, id), eq(runsTable.userId, USER_ID)))
      .limit(1);

    if (runs.length === 0) return res.status(404).json({ error: "Run not found" });
    return res.json(formatRun(runs[0]));
  } catch (err) {
    req.log.error({ err }, "getRun failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/runs/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const {
      status, ended_at, distance_km, duration_seconds,
      avg_pace_seconds_per_km, avg_speed_kmh, calories,
      route_points, hexagons_captured, notes,
    } = req.body;

    const updateData: Record<string, unknown> = {};
    if (status !== undefined) updateData.status = status;
    if (ended_at !== undefined) updateData.endedAt = new Date(ended_at);
    if (distance_km !== undefined) updateData.distanceKm = distance_km;
    if (duration_seconds !== undefined) updateData.durationSeconds = duration_seconds;
    if (avg_pace_seconds_per_km !== undefined) updateData.avgPaceSecondsPerKm = avg_pace_seconds_per_km;
    if (avg_speed_kmh !== undefined) updateData.avgSpeedKmh = avg_speed_kmh;
    if (calories !== undefined) updateData.calories = calories;
    if (route_points !== undefined) updateData.routePoints = route_points;
    if (hexagons_captured !== undefined) updateData.hexagonsCaptured = hexagons_captured;
    if (notes !== undefined) updateData.notes = notes;

    const updated = await db
      .update(runsTable)
      .set(updateData)
      .where(and(eq(runsTable.id, id), eq(runsTable.userId, USER_ID)))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: "Run not found" });

    // If completing a run, update profile stats
    if (status === "completed") {
      const run = updated[0];
      await db
        .update(profilesTable)
        .set({
          totalRuns: sql`total_runs + 1`,
          totalDistanceKm: sql`total_distance_km + ${run.distanceKm}`,
          totalTimeSeconds: sql`total_time_seconds + ${run.durationSeconds}`,
          hexagonsCaptured: sql`hexagons_captured + ${run.hexagonsCaptured}`,
        })
        .where(eq(profilesTable.id, USER_ID));
    }

    return res.json(formatRun(updated[0]));
  } catch (err) {
    req.log.error({ err }, "updateRun failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/runs/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(runsTable).where(and(eq(runsTable.id, id), eq(runsTable.userId, USER_ID)));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteRun failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

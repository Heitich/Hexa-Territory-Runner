import { Router } from "express";
import { db, hexagonsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();
const USER_ID = 1;

function formatHexagon(h: typeof hexagonsTable.$inferSelect) {
  return {
    id: h.id,
    h3_index: h.h3Index,
    user_id: h.userId,
    run_id: h.runId,
    captured_at: h.capturedAt.toISOString(),
    center_lat: h.centerLat,
    center_lng: h.centerLng,
  };
}

router.get("/hexagons", async (req, res) => {
  try {
    const hexagons = await db
      .select()
      .from(hexagonsTable)
      .where(eq(hexagonsTable.userId, USER_ID))
      .orderBy(desc(hexagonsTable.capturedAt));

    return res.json(hexagons.map(formatHexagon));
  } catch (err) {
    req.log.error({ err }, "listHexagons failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/hexagons", async (req, res) => {
  try {
    const { run_id, hexagons } = req.body as {
      run_id?: number;
      hexagons: Array<{ h3_index: string; center_lat: number; center_lng: number }>;
    };

    if (!hexagons || hexagons.length === 0) {
      return res.status(201).json([]);
    }

    // Get existing h3 indices to avoid duplicates
    const existing = await db
      .select({ h3Index: hexagonsTable.h3Index })
      .from(hexagonsTable)
      .where(eq(hexagonsTable.userId, USER_ID));

    const existingSet = new Set(existing.map(e => e.h3Index));
    const newHexagons = hexagons.filter(h => !existingSet.has(h.h3_index));

    if (newHexagons.length === 0) return res.status(201).json([]);

    const inserted = await db
      .insert(hexagonsTable)
      .values(
        newHexagons.map(h => ({
          h3Index: h.h3_index,
          userId: USER_ID,
          runId: run_id ?? null,
          centerLat: h.center_lat,
          centerLng: h.center_lng,
          capturedAt: new Date(),
        }))
      )
      .returning();

    return res.status(201).json(inserted.map(formatHexagon));
  } catch (err) {
    req.log.error({ err }, "captureHexagons failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/hexagons/stats", async (req, res) => {
  try {
    const hexagons = await db
      .select()
      .from(hexagonsTable)
      .where(eq(hexagonsTable.userId, USER_ID));

    const totalCaptured = hexagons.length;
    const uniqueH3 = new Set(hexagons.map(h => h.h3Index));
    const uniqueHexagons = uniqueH3.size;
    // H3 resolution 9 cell is ~0.1 km²
    const areaCoveredKm2 = Math.round(uniqueHexagons * 0.1054 * 100) / 100;
    const mostRecent = hexagons.length > 0
      ? hexagons.reduce((a, b) => a.capturedAt > b.capturedAt ? a : b).capturedAt.toISOString()
      : null;

    return res.json({
      total_captured: totalCaptured,
      unique_hexagons: uniqueHexagons,
      area_covered_km2: areaCoveredKm2,
      most_recent_capture: mostRecent,
    });
  } catch (err) {
    req.log.error({ err }, "getHexagonStats failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

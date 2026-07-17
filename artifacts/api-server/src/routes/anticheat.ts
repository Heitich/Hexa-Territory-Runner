import { Router } from "express";
import { db } from "../lib/db";
import { cheatFlagsTable, locationHistoryTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const MAX_SPEED_KMH = 25;

const router = Router();

router.post("/anticheat/report", async (req, res) => {
  const { playerId, type, details } = req.body;
  const [flag] = await db.insert(cheatFlagsTable).values({ playerId, type, severity: "medium", details }).returning();
  res.json({ flagId: flag.id, status: "flagged" });
});

router.get("/anticheat/flags/:playerId", async (req, res) => {
  const playerId = parseInt(req.params.playerId);
  const flags = await db.select().from(cheatFlagsTable)
    .where(eq(cheatFlagsTable.playerId, playerId))
    .orderBy(desc(cheatFlagsTable.detectedAt));
  res.json(flags);
});

router.post("/anticheat/validate-location", async (req, res) => {
  const { playerId, lat, lng, speedKmh, accuracyM } = req.body;
  const speed = Number(speedKmh ?? 0);
  const flagged = speed > MAX_SPEED_KMH;
  const flagReason = flagged ? `Speed ${speed} km/h exceeds max ${MAX_SPEED_KMH} km/h` : undefined;

  await db.insert(locationHistoryTable).values({
    playerId, lat: String(lat), lng: String(lng),
    speedKmh: String(speed), accuracyM: String(accuracyM ?? 0),
    flagged, flagReason
  });

  if (flagged) {
    await db.insert(cheatFlagsTable).values({ playerId, type: "speed_hack", severity: "high", details: flagReason });
  }

  res.json({ valid: !flagged, flagged, flagReason: flagReason ?? null });
});

export default router;

import { Router } from "express";
import { db, profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();
const USER_ID = 1;

router.get("/profile", async (req, res) => {
  try {
    let profiles = await db.select().from(profilesTable).where(eq(profilesTable.id, USER_ID)).limit(1);
    if (profiles.length === 0) {
      // Auto-create default profile
      profiles = await db
        .insert(profilesTable)
        .values({ username: "runner", displayName: "Runner" })
        .returning();
    }
    const p = profiles[0];
    return res.json({
      id: p.id,
      username: p.username,
      display_name: p.displayName,
      bio: p.bio,
      avatar_url: p.avatarUrl,
      total_distance_km: p.totalDistanceKm,
      total_runs: p.totalRuns,
      total_time_seconds: p.totalTimeSeconds,
      level: p.level,
      hexagons_captured: p.hexagonsCaptured,
      created_at: p.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "getProfile failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/profile", async (req, res) => {
  try {
    const { username, display_name, bio, avatar_url } = req.body;
    const updateData: Record<string, unknown> = {};
    if (username !== undefined) updateData.username = username;
    if (display_name !== undefined) updateData.displayName = display_name;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar_url !== undefined) updateData.avatarUrl = avatar_url;

    const updated = await db
      .update(profilesTable)
      .set(updateData)
      .where(eq(profilesTable.id, USER_ID))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }
    const p = updated[0];
    return res.json({
      id: p.id,
      username: p.username,
      display_name: p.displayName,
      bio: p.bio,
      avatar_url: p.avatarUrl,
      total_distance_km: p.totalDistanceKm,
      total_runs: p.totalRuns,
      total_time_seconds: p.totalTimeSeconds,
      level: p.level,
      hexagons_captured: p.hexagonsCaptured,
      created_at: p.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "updateProfile failed");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

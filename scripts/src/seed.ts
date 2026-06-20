import { db, profilesTable, runsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Upsert default profile
  const existing = await db.select().from(profilesTable).where(eq(profilesTable.id, 1)).limit(1);
  if (existing.length === 0) {
    await db.insert(profilesTable).values({
      username: "runner",
      displayName: "Runner",
      bio: "Running to conquer the world, one hexagon at a time.",
      totalDistanceKm: 0,
      totalRuns: 0,
      totalTimeSeconds: 0,
      level: 1,
      hexagonsCaptured: 0,
    });
    console.log("Created default profile.");
  } else {
    console.log("Profile already exists, skipping.");
  }

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});

import { pgTable, serial, integer, real, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const runsTable = pgTable("runs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(1),
  status: text("status").notNull().default("active"), // active | paused | completed
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  distanceKm: real("distance_km").notNull().default(0),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  avgPaceSecondsPerKm: integer("avg_pace_seconds_per_km"),
  avgSpeedKmh: real("avg_speed_kmh"),
  calories: integer("calories"),
  routePoints: jsonb("route_points").notNull().default([]),
  hexagonsCaptured: integer("hexagons_captured").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRunSchema = createInsertSchema(runsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRun = z.infer<typeof insertRunSchema>;
export type Run = typeof runsTable.$inferSelect;

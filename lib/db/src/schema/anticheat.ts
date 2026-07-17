import { pgTable, text, serial, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cheatFlagsTable = pgTable("cheat_flags", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  type: text("type").notNull(),
  severity: text("severity").notNull().default("low"),
  details: text("details"),
  resolved: boolean("resolved").notNull().default(false),
  detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
});

export const locationHistoryTable = pgTable("location_history", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  lat: numeric("lat", { precision: 10, scale: 7 }).notNull(),
  lng: numeric("lng", { precision: 10, scale: 7 }).notNull(),
  speedKmh: numeric("speed_kmh", { precision: 6, scale: 2 }).notNull().default("0"),
  accuracyM: numeric("accuracy_m", { precision: 8, scale: 2 }),
  heading: numeric("heading", { precision: 6, scale: 2 }),
  flagged: boolean("flagged").notNull().default(false),
  flagReason: text("flag_reason"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCheatFlagSchema = createInsertSchema(cheatFlagsTable).omit({ id: true, detectedAt: true });
export type InsertCheatFlag = z.infer<typeof insertCheatFlagSchema>;
export type CheatFlag = typeof cheatFlagsTable.$inferSelect;

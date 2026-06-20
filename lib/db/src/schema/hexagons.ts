import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const hexagonsTable = pgTable("hexagons", {
  id: serial("id").primaryKey(),
  h3Index: text("h3_index").notNull(),
  userId: integer("user_id").notNull().default(1),
  runId: integer("run_id"),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  centerLat: real("center_lat").notNull(),
  centerLng: real("center_lng").notNull(),
});

export const insertHexagonSchema = createInsertSchema(hexagonsTable).omit({ id: true });
export type InsertHexagon = z.infer<typeof insertHexagonSchema>;
export type Hexagon = typeof hexagonsTable.$inferSelect;

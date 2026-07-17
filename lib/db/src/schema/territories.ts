import { pgTable, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const territoriesTable = pgTable("territories", {
  hexId: text("hex_id").primaryKey(),
  ownerId: integer("owner_id"),
  ownerType: text("owner_type").notNull().default("neutral"),
  ownerName: text("owner_name"),
  ownerColor: text("owner_color"),
  level: integer("level").notNull().default(1),
  xpValue: integer("xp_value").notNull().default(10),
  isUnderSiege: boolean("is_under_siege").notNull().default(false),
  lat: text("lat").notNull(),
  lng: text("lng").notNull(),
  neighborhood: text("neighborhood"),
  city: text("city"),
  capturedAt: timestamp("captured_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertTerritorySchema = createInsertSchema(territoriesTable).omit({ updatedAt: true });
export type InsertTerritory = z.infer<typeof insertTerritorySchema>;
export type Territory = typeof territoriesTable.$inferSelect;

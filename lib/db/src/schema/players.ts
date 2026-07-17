import { pgTable, text, serial, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const playersTable = pgTable("players", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  totalDistanceKm: numeric("total_distance_km", { precision: 10, scale: 3 }).notNull().default("0"),
  hexesCaptured: integer("hexes_captured").notNull().default(0),
  hexesOwned: integer("hexes_owned").notNull().default(0),
  rank: integer("rank").notNull().default(0),
  guildId: integer("guild_id"),
  avatarUrl: text("avatar_url"),
  skinId: integer("skin_id"),
  region: text("region").notNull().default("Global"),
  city: text("city"),
  isOnline: boolean("is_online").notNull().default(false),
  coins: integer("coins").notNull().default(500),
  premiumCoins: integer("premium_coins").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPlayerSchema = createInsertSchema(playersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof playersTable.$inferSelect;

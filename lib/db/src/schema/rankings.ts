import { pgTable, text, serial, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const rankingSnapshotsTable = pgTable("ranking_snapshots", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id"),
  guildId: integer("guild_id"),
  periodType: text("period_type").notNull(), // week | month | alltime
  periodKey: text("period_key").notNull(),   // e.g. "2024-W01", "2024-06", "alltime"
  category: text("category").notNull(),      // global | city | neighborhood | guild | season
  scopeValue: text("scope_value"),           // city name, neighborhood, guildId, seasonId
  rank: integer("rank").notNull(),
  score: integer("score").notNull().default(0),
  hexesOwned: integer("hexes_owned").notNull().default(0),
  distanceKm: numeric("distance_km", { precision: 10, scale: 3 }).notNull().default("0"),
  medalType: text("medal_type"), // gold | silver | bronze | null
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const territoryDominationTable = pgTable("territory_domination", {
  id: serial("id").primaryKey(),
  hexId: text("hex_id").notNull(),
  ownerId: integer("owner_id"),
  guildId: integer("guild_id"),
  ownerName: text("owner_name").notNull(),
  ownerType: text("owner_type").notNull(), // player | guild
  ownerColor: text("owner_color"),
  hexLevel: integer("hex_level").notNull().default(1),
  xpAccumulated: integer("xp_accumulated").notNull().default(0),
  captureTitle: text("capture_title"),
  isAllTime: boolean("is_all_time").notNull().default(false),
  ownedFrom: timestamp("owned_from", { withTimezone: true }).notNull().defaultNow(),
  ownedUntil: timestamp("owned_until", { withTimezone: true }),
});

export const prestigeTable = pgTable("prestige", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id"),
  guildId: integer("guild_id"),
  entityType: text("entity_type").notNull(), // player | guild
  entityName: text("entity_name").notNull(),
  region: text("region").notNull().default("Global"),
  city: text("city"),
  prestigeScore: integer("prestige_score").notNull().default(0),
  title: text("title").notNull().default("Rookie"),
  badge: text("badge"),
  trophyCount: integer("trophy_count").notNull().default(0),
  hexesPeak: integer("hexes_peak").notNull().default(0),
  dominationWeeks: integer("domination_weeks").notNull().default(0),
  seasonWins: integer("season_wins").notNull().default(0),
  warWins: integer("war_wins").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRankingSnapshotSchema = createInsertSchema(rankingSnapshotsTable).omit({ id: true, recordedAt: true });
export type InsertRankingSnapshot = z.infer<typeof insertRankingSnapshotSchema>;
export type RankingSnapshotRow = typeof rankingSnapshotsTable.$inferSelect;

export const insertPrestigeSchema = createInsertSchema(prestigeTable).omit({ id: true, updatedAt: true });
export type InsertPrestige = z.infer<typeof insertPrestigeSchema>;
export type Prestige = typeof prestigeTable.$inferSelect;

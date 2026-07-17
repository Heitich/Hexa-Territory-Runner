import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const warsTable = pgTable("wars", {
  id: serial("id").primaryKey(),
  attackerGuildId: integer("attacker_guild_id").notNull(),
  defenderGuildId: integer("defender_guild_id").notNull(),
  attackerName: text("attacker_name").notNull(),
  defenderName: text("defender_name").notNull(),
  attackerScore: integer("attacker_score").notNull().default(0),
  defenderScore: integer("defender_score").notNull().default(0),
  status: text("status").notNull().default("pending"),
  region: text("region").notNull(),
  hexesAtStake: integer("hexes_at_stake").notNull().default(5),
  winnerId: integer("winner_id"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

export const warLogTable = pgTable("war_log", {
  id: serial("id").primaryKey(),
  warId: integer("war_id").notNull(),
  event: text("event").notNull(),
  actor: text("actor").notNull(),
  hexId: text("hex_id"),
  ts: timestamp("ts", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWarSchema = createInsertSchema(warsTable).omit({ id: true, startedAt: true });
export type InsertWar = z.infer<typeof insertWarSchema>;
export type War = typeof warsTable.$inferSelect;

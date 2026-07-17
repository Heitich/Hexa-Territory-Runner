import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const guildsTable = pgTable("guilds", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  tag: text("tag").notNull().unique(),
  emblem: text("emblem").notNull().default("🛡️"),
  region: text("region").notNull().default("Global"),
  city: text("city"),
  description: text("description"),
  level: integer("level").notNull().default(1),
  totalXp: integer("total_xp").notNull().default(0),
  hexesOwned: integer("hexes_owned").notNull().default(0),
  rank: integer("rank").notNull().default(0),
  memberCount: integer("member_count").notNull().default(1),
  isRecruiting: boolean("is_recruiting").notNull().default(true),
  founderId: integer("founder_id").notNull(),
  color: text("color").notNull().default("#00bfff"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const guildMembersTable = pgTable("guild_members", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  guildId: integer("guild_id").notNull(),
  role: text("role").notNull().default("member"),
  contributionXp: integer("contribution_xp").notNull().default(0),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const alliancesTable = pgTable("alliances", {
  id: serial("id").primaryKey(),
  guildId: integer("guild_id").notNull(),
  alliedGuildId: integer("allied_guild_id").notNull(),
  status: text("status").notNull().default("pending"),
  message: text("message"),
  proposedAt: timestamp("proposed_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
});

export const insertGuildSchema = createInsertSchema(guildsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertGuild = z.infer<typeof insertGuildSchema>;
export type Guild = typeof guildsTable.$inferSelect;

export const insertGuildMemberSchema = createInsertSchema(guildMembersTable).omit({ id: true, joinedAt: true });
export type InsertGuildMember = z.infer<typeof insertGuildMemberSchema>;
export type GuildMember = typeof guildMembersTable.$inferSelect;

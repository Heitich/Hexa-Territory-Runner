import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const marketItemsTable = pgTable("market_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  rarity: text("rarity").notNull().default("common"),
  description: text("description").notNull(),
  priceCoins: integer("price_coins"),
  pricePremium: integer("price_premium"),
  imageUrl: text("image_url").notNull(),
  previewUrl: text("preview_url"),
  isAvailable: boolean("is_available").notNull().default(true),
  isSeasonal: boolean("is_seasonal").notNull().default(false),
  isLimitedEdition: boolean("is_limited_edition").notNull().default(false),
  ownedCount: integer("owned_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inventoryTable = pgTable("inventory", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  itemId: integer("item_id").notNull(),
  equippedAt: timestamp("equipped_at", { withTimezone: true }),
  acquiredAt: timestamp("acquired_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMarketItemSchema = createInsertSchema(marketItemsTable).omit({ id: true, createdAt: true });
export type InsertMarketItem = z.infer<typeof insertMarketItemSchema>;
export type MarketItem = typeof marketItemsTable.$inferSelect;

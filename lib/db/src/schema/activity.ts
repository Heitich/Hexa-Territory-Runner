import { pgTable, serial, integer, text, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const activityTable = pgTable("activity_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(1),
  type: text("type").notNull(), // conquest | defense | invasion | level_up | goal_complete | run_complete
  title: text("title").notNull(),
  description: text("description"),
  xpEarned: integer("xp_earned").notNull().default(0),
  h3Index: text("h3_index"),
  runId: integer("run_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activityTable).omit({ id: true, createdAt: true });
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activityTable.$inferSelect;

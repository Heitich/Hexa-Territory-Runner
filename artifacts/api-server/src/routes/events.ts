import { Router } from "express";
import { db } from "../lib/db";
import { gameEventsTable, eventParticipantsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/events", async (req, res) => {
  const { status } = req.query;
  let events = await db.select().from(gameEventsTable).orderBy(desc(gameEventsTable.startAt));
  if (status) events = events.filter(e => e.status === status);
  res.json(events);
});

router.get("/events/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [event] = await db.select().from(gameEventsTable).where(eq(gameEventsTable.id, id)).limit(1);
  if (!event) return res.status(404).json({ error: "Event not found" });
  return res.json(event);
});

router.post("/events/:id/join", async (req, res) => {
  const eventId = parseInt(req.params.id);
  const { playerId } = req.body;
  const [existing] = await db.select().from(eventParticipantsTable)
    .where(eq(eventParticipantsTable.playerId, playerId)).limit(1);
  if (existing) return res.status(409).json({ error: "Already joined" });
  const [p] = await db.insert(eventParticipantsTable).values({ eventId, playerId }).returning();
  await db.update(gameEventsTable).set({ participantCount: db.$count(eventParticipantsTable, eq(eventParticipantsTable.eventId, eventId)) }).where(eq(gameEventsTable.id, eventId));
  return res.status(201).json(p);
});

export default router;

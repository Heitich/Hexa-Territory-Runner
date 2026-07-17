import { Router } from "express";
import { db } from "../lib/db";
import { warsTable, warLogTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/wars", async (req, res) => {
  const { status, guildId } = req.query;
  let wars = await db.select().from(warsTable).orderBy(desc(warsTable.startedAt));
  if (status) wars = wars.filter(w => w.status === status);
  if (guildId) wars = wars.filter(w => w.attackerGuildId === Number(guildId) || w.defenderGuildId === Number(guildId));
  res.json(wars);
});

router.post("/wars", async (req, res) => {
  const { attackerGuildId, defenderGuildId, attackerName, defenderName, region, hexesAtStake } = req.body;
  const [war] = await db.insert(warsTable).values({
    attackerGuildId, defenderGuildId, attackerName, defenderName, region,
    hexesAtStake: hexesAtStake ?? 5, status: "active"
  }).returning();
  res.status(201).json(war);
});

router.get("/wars/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [war] = await db.select().from(warsTable).where(eq(warsTable.id, id)).limit(1);
  if (!war) return res.status(404).json({ error: "War not found" });
  return res.json(war);
});

router.get("/wars/:id/log", async (req, res) => {
  const id = parseInt(req.params.id);
  const log = await db.select().from(warLogTable).where(eq(warLogTable.warId, id)).orderBy(desc(warLogTable.ts));
  res.json(log);
});

router.post("/wars/:id/surrender", async (req, res) => {
  const id = parseInt(req.params.id);
  const { guildId } = req.body;
  const [war] = await db.select().from(warsTable).where(eq(warsTable.id, id)).limit(1);
  if (!war) return res.status(404).json({ error: "War not found" });
  const winnerId = war.attackerGuildId === guildId ? war.defenderGuildId : war.attackerGuildId;
  const [updated] = await db.update(warsTable)
    .set({ status: "ended", winnerId, endedAt: new Date() })
    .where(eq(warsTable.id, id))
    .returning();
  return res.json({ success: true, war: updated });
});

export default router;

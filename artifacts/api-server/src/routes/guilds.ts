import { Router } from "express";
import { db } from "../lib/db";
import { guildsTable, guildMembersTable, alliancesTable, playersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/guilds", async (req, res) => {
  const { region } = req.query;
  let q = db.select().from(guildsTable).orderBy(desc(guildsTable.hexesOwned));
  const guilds = await q;
  if (region) {
    res.json(guilds.filter(g => g.region === region));
  } else {
    res.json(guilds);
  }
});

router.post("/guilds", async (req, res) => {
  const { name, tag, emblem, region, city, description, founderId, color } = req.body;
  const [guild] = await db.insert(guildsTable).values({ name, tag, emblem, region, city, description, founderId, color }).returning();
  await db.insert(guildMembersTable).values({ playerId: founderId, guildId: guild.id, role: "leader" });
  await db.update(playersTable).set({ guildId: guild.id }).where(eq(playersTable.id, founderId));
  res.status(201).json(guild);
});

router.get("/guilds/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, id)).limit(1);
  if (!guild) return res.status(404).json({ error: "Guild not found" });
  return res.json(guild);
});

router.get("/guilds/:id/members", async (req, res) => {
  const id = parseInt(req.params.id);
  const members = await db
    .select({ member: guildMembersTable, player: playersTable })
    .from(guildMembersTable)
    .innerJoin(playersTable, eq(guildMembersTable.playerId, playersTable.id))
    .where(eq(guildMembersTable.guildId, id));
  res.json(members);
});

router.post("/guilds/:id/join", async (req, res) => {
  const guildId = parseInt(req.params.id);
  const { playerId } = req.body;
  const [existing] = await db.select().from(guildMembersTable)
    .where(eq(guildMembersTable.playerId, playerId)).limit(1);
  if (existing) return res.status(409).json({ error: "Already in a guild" });
  const [member] = await db.insert(guildMembersTable).values({ playerId, guildId, role: "member" }).returning();
  await db.update(playersTable).set({ guildId }).where(eq(playersTable.id, playerId));
  await db.update(guildsTable).set({ memberCount: db.$count(guildMembersTable, eq(guildMembersTable.guildId, guildId)) }).where(eq(guildsTable.id, guildId));
  return res.status(201).json(member);
});

router.get("/guilds/:id/alliances", async (req, res) => {
  const id = parseInt(req.params.id);
  const alliances = await db.select().from(alliancesTable).where(eq(alliancesTable.guildId, id));
  res.json(alliances);
});

router.get("/guilds/:id/stats", async (req, res) => {
  const id = parseInt(req.params.id);
  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, id)).limit(1);
  if (!guild) return res.status(404).json({ error: "Guild not found" });
  const members = await db.select().from(guildMembersTable).where(eq(guildMembersTable.guildId, id));
  return res.json({
    id: guild.id,
    name: guild.name,
    level: guild.level,
    totalXp: guild.totalXp,
    hexesOwned: guild.hexesOwned,
    rank: guild.rank,
    memberCount: members.length,
    region: guild.region,
    city: guild.city,
  });
});

export default router;

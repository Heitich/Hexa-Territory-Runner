import { Router } from "express";
import { db } from "../lib/db";
import {
  playersTable, guildsTable, territoriesTable,
  rankingSnapshotsTable, territoryDominationTable, prestigeTable
} from "@workspace/db";
import { eq, desc, and, asc } from "drizzle-orm";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MEDAL_TITLES: Record<string, { medal: string; title: string }> = {
  "1": { medal: "gold",   title: "Lenda Territorial" },
  "2": { medal: "silver", title: "Guardião Supremo" },
  "3": { medal: "bronze", title: "Conquistador Elite" },
};

function getMedalTitle(rank: number) {
  return MEDAL_TITLES[String(rank)] ?? { medal: null, title: getRankTitle(rank) };
}

function getRankTitle(rank: number): string {
  if (rank <= 10) return "Mestre Regional";
  if (rank <= 25) return "Corredor de Elite";
  if (rank <= 50) return "Veterano";
  if (rank <= 100) return "Competidor";
  return "Estreante";
}

function currentPeriodKey(periodType: string): string {
  const now = new Date();
  if (periodType === "week") {
    const jan1 = new Date(now.getFullYear(), 0, 1);
    const week = Math.ceil(((now.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
    return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
  }
  if (periodType === "month") return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return "alltime";
}

function prevPeriodKey(periodType: string): string {
  const now = new Date();
  if (periodType === "week") {
    const prev = new Date(now); prev.setDate(prev.getDate() - 7);
    const jan1 = new Date(prev.getFullYear(), 0, 1);
    const week = Math.ceil(((prev.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
    return `${prev.getFullYear()}-W${String(week).padStart(2, "0")}`;
  }
  if (periodType === "month") {
    const prev = new Date(now); prev.setMonth(prev.getMonth() - 1);
    return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
  }
  return "alltime";
}

// ─── GET /rankings/history/player ─────────────────────────────────────────────
router.get("/rankings/history/player", async (req, res) => {
  const { playerId, periodType = "week", category = "global", scopeValue, limit } = req.query;
  if (!playerId) return res.status(400).json({ error: "playerId required" });

  const snapshots = await db.select()
    .from(rankingSnapshotsTable)
    .where(
      and(
        eq(rankingSnapshotsTable.playerId, Number(playerId)),
        eq(rankingSnapshotsTable.periodType, String(periodType)),
        eq(rankingSnapshotsTable.category, String(category))
      )
    )
    .orderBy(desc(rankingSnapshotsTable.recordedAt))
    .limit(Number(limit) || 12);

  return res.json(snapshots);
});

// ─── GET /rankings/position ────────────────────────────────────────────────────
router.get("/rankings/position", async (req, res) => {
  const { playerId, category = "global", scopeValue } = req.query;
  if (!playerId) return res.status(400).json({ error: "playerId required" });

  const pid = Number(playerId);
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, pid)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });

  // Get all players for current ranking in scope
  let allPlayers = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned));
  if (category === "city" && scopeValue) allPlayers = allPlayers.filter(p => p.city === scopeValue);
  if (category === "guild" && scopeValue) allPlayers = allPlayers.filter(p => String(p.guildId) === scopeValue);

  const currentRank = allPlayers.findIndex(p => p.id === pid) + 1 || allPlayers.length;
  const currentScore = player.hexesOwned;

  // Find previous snapshot (last week)
  const prevKey = prevPeriodKey("week");
  const [prevSnap] = await db.select()
    .from(rankingSnapshotsTable)
    .where(
      and(
        eq(rankingSnapshotsTable.playerId, pid),
        eq(rankingSnapshotsTable.periodType, "week"),
        eq(rankingSnapshotsTable.category, String(category)),
        eq(rankingSnapshotsTable.periodKey, prevKey)
      )
    )
    .limit(1);

  const previousRank = prevSnap?.rank ?? null;
  const delta = previousRank != null ? previousRank - currentRank : null;
  const deltaDirection = delta == null ? "new" : delta > 0 ? "up" : delta < 0 ? "down" : "same";

  // Top 3
  const top3 = allPlayers.slice(0, 3);
  const distanceToTop3 = currentRank <= 3 ? 0 : currentRank - 3;
  const scoreToTop3 = top3[2] ? top3[2].hexesOwned - currentScore : null;
  const top3Names = top3.map(p => p.username);

  const { medal, title } = getMedalTitle(currentRank);
  const totalPlayers = allPlayers.length;
  const percentile = totalPlayers > 0 ? Math.round(((totalPlayers - currentRank) / totalPlayers) * 100) : 0;

  return res.json({
    playerId: pid,
    playerName: player.username,
    avatarUrl: player.avatarUrl,
    currentRank,
    previousRank,
    delta,
    deltaDirection,
    distanceToTop3,
    scoreToTop3,
    category,
    scopeValue: scopeValue ?? null,
    medal,
    title,
    percentile,
    currentScore,
    previousScore: prevSnap?.score ?? null,
    scoreDelta: prevSnap ? currentScore - prevSnap.score : null,
    top3Names
  });
});

// ─── GET /rankings/top3 ───────────────────────────────────────────────────────
router.get("/rankings/top3", async (req, res) => {
  const { category = "global", scopeValue, type = "players" } = req.query;

  if (type === "guilds") {
    let guilds = await db.select().from(guildsTable).orderBy(desc(guildsTable.hexesOwned)).limit(3);
    if (category === "city" && scopeValue) guilds = guilds.filter(g => g.city === scopeValue);
    const leaders = guilds.slice(0, 3).map((g, i) => {
      const { medal, title } = getMedalTitle(i + 1);
      const [prestige] = [null]; // could join prestige table
      return {
        rank: i + 1, id: g.id, name: g.name, score: g.hexesOwned,
        hexesOwned: g.hexesOwned, distanceKm: 0,
        medal, title, region: g.region, avatarUrl: g.emblem,
        weeklyChange: null, streak: null, trophyCount: 0, dominationWeeks: 0
      };
    });
    return res.json({ category, scopeValue: scopeValue ?? null, type: "guilds", updatedAt: new Date().toISOString(), leaders });
  }

  let allPlayers = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned));
  if (category === "city" && scopeValue) allPlayers = allPlayers.filter(p => p.city === scopeValue);
  if (category === "guild" && scopeValue) allPlayers = allPlayers.filter(p => String(p.guildId) === scopeValue);

  const top3 = allPlayers.slice(0, 3);

  // Fetch prestige data
  const prestigeRows = await db.select().from(prestigeTable)
    .where(eq(prestigeTable.entityType, "player"));

  const leaders = top3.map((p, i) => {
    const { medal, title } = getMedalTitle(i + 1);
    const pres = prestigeRows.find(pr => pr.playerId === p.id);
    return {
      rank: i + 1,
      id: p.id,
      name: p.username,
      score: p.hexesOwned,
      hexesOwned: p.hexesOwned,
      distanceKm: parseFloat(String(p.totalDistanceKm)),
      medal,
      title: pres?.title ?? title,
      region: p.region,
      avatarUrl: p.avatarUrl,
      weeklyChange: null,
      streak: null,
      trophyCount: pres?.trophyCount ?? 0,
      dominationWeeks: pres?.dominationWeeks ?? 0
    };
  });

  return res.json({
    category,
    scopeValue: scopeValue ?? null,
    type: "players",
    updatedAt: new Date().toISOString(),
    leaders
  });
});

// ─── GET /rankings/territory-history ──────────────────────────────────────────
router.get("/rankings/territory-history", async (req, res) => {
  const { hexId, limit } = req.query;
  if (!hexId) return res.status(400).json({ error: "hexId required" });

  const history = await db.select()
    .from(territoryDominationTable)
    .where(eq(territoryDominationTable.hexId, String(hexId)))
    .orderBy(desc(territoryDominationTable.ownedFrom))
    .limit(Number(limit) || 20);

  const enriched = history.map(row => ({
    ...row,
    daysHeld: row.ownedUntil
      ? Math.round((new Date(row.ownedUntil).getTime() - new Date(row.ownedFrom).getTime()) / 86400000)
      : Math.round((Date.now() - new Date(row.ownedFrom).getTime()) / 86400000)
  }));

  return res.json(enriched);
});

// ─── GET /rankings/city ───────────────────────────────────────────────────────
router.get("/rankings/city", async (req, res) => {
  const { city, type = "players", limit } = req.query;
  if (!city) return res.status(400).json({ error: "city required" });

  if (type === "guilds") {
    const guilds = await db.select().from(guildsTable)
      .where(eq(guildsTable.city, String(city)))
      .orderBy(desc(guildsTable.hexesOwned))
      .limit(Number(limit) || 50);
    return res.json(guilds.map((g, i) => ({
      rank: i + 1, id: g.id, name: g.name, score: g.hexesOwned,
      hexesOwned: g.hexesOwned, distanceKm: 0,
      region: g.region, city: g.city,
      medal: i < 3 ? ["gold","silver","bronze"][i] : null,
      title: getMedalTitle(i + 1).title
    })));
  }

  const players = await db.select().from(playersTable)
    .where(eq(playersTable.city, String(city)))
    .orderBy(desc(playersTable.hexesOwned))
    .limit(Number(limit) || 50);

  return res.json(players.map((p, i) => ({
    rank: i + 1, id: p.id, name: p.username, score: p.hexesOwned,
    hexesOwned: p.hexesOwned,
    distanceKm: parseFloat(String(p.totalDistanceKm)),
    region: p.region, city: p.city,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

// ─── GET /rankings/neighborhood ───────────────────────────────────────────────
router.get("/rankings/neighborhood", async (req, res) => {
  const { neighborhood, type = "players", limit } = req.query;
  if (!neighborhood) return res.status(400).json({ error: "neighborhood required" });

  // filter by neighborhood in territories
  const territories = await db.select().from(territoriesTable)
    .where(eq(territoriesTable.neighborhood, String(neighborhood)));

  const ownerCounts = new Map<string, { ownerId: number; ownerName: string; count: number }>();
  for (const t of territories) {
    if (t.ownerId && t.ownerName) {
      const key = `${t.ownerType}-${t.ownerId}`;
      const ex = ownerCounts.get(key);
      if (ex) ex.count++;
      else ownerCounts.set(key, { ownerId: t.ownerId, ownerName: t.ownerName, count: 1 });
    }
  }

  const sorted = Array.from(ownerCounts.values()).sort((a, b) => b.count - a.count).slice(0, Number(limit) || 50);
  return res.json(sorted.map((o, i) => ({
    rank: i + 1, id: o.ownerId, name: o.ownerName, score: o.count,
    hexesOwned: o.count, distanceKm: 0,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

// ─── GET /rankings/prestige ────────────────────────────────────────────────────
router.get("/rankings/prestige", async (req, res) => {
  const { type = "players", limit } = req.query;
  const entityType = type === "guilds" ? "guild" : "player";

  const rows = await db.select()
    .from(prestigeTable)
    .where(eq(prestigeTable.entityType, entityType))
    .orderBy(desc(prestigeTable.prestigeScore))
    .limit(Number(limit) || 100);

  res.json(rows.map((r, i) => ({
    rank: i + 1,
    id: r.playerId ?? r.guildId,
    name: r.entityName,
    avatarUrl: null,
    prestigeScore: r.prestigeScore,
    title: r.title,
    badge: r.badge,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    trophyCount: r.trophyCount,
    hexesPeak: r.hexesPeak,
    dominationWeeks: r.dominationWeeks,
    region: r.region,
    city: r.city,
    guildName: null,
    seasonWins: r.seasonWins,
    warWins: r.warWins
  })));
});

// ─── GET /rankings/global (alias used by generated hooks) ────────────────────
router.get("/rankings/global", async (req, res) => {
  const { type = "players", region, limit } = req.query;
  if (type === "guilds") {
    let guilds = await db.select().from(guildsTable).orderBy(desc(guildsTable.hexesOwned)).limit(Number(limit) || 50);
    if (region) guilds = guilds.filter(g => g.region === region);
    return res.json(guilds.map((g, i) => ({
      rank: i + 1, id: g.id, name: g.name, level: g.level,
      hexesOwned: g.hexesOwned, score: g.hexesOwned, totalXp: g.totalXp,
      memberCount: g.memberCount, region: g.region,
      medal: i < 3 ? ["gold","silver","bronze"][i] : null,
      title: getMedalTitle(i + 1).title
    })));
  }
  let players = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned)).limit(Number(limit) || 50);
  if (region) players = players.filter(p => p.region === region);
  return res.json(players.map((p, i) => ({
    rank: i + 1, id: p.id, name: p.username, level: p.level,
    xp: p.xp, hexesOwned: p.hexesOwned, score: p.hexesOwned,
    distanceKm: parseFloat(String(p.totalDistanceKm)),
    region: p.region, city: p.city,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

// ─── GET /rankings/regional ────────────────────────────────────────────────────
router.get("/rankings/regional", async (req, res) => {
  const { region, type = "players", limit } = req.query;
  let players = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned)).limit(Number(limit) || 50);
  if (region) players = players.filter(p => p.region === region || p.city === region);
  return res.json(players.map((p, i) => ({
    rank: i + 1, id: p.id, name: p.username, level: p.level,
    xp: p.xp, hexesOwned: p.hexesOwned, score: p.hexesOwned,
    distanceKm: parseFloat(String(p.totalDistanceKm)),
    region: p.region, city: p.city,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

// ─── GET /rankings/nearby ──────────────────────────────────────────────────────
router.get("/rankings/nearby", async (req, res) => {
  const { lat, lng, radius, limit } = req.query;
  const players = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned)).limit(Number(limit) || 20);
  return res.json(players.map((p, i) => ({
    rank: i + 1, id: p.id, name: p.username, level: p.level,
    xp: p.xp, hexesOwned: p.hexesOwned, score: p.hexesOwned,
    distanceKm: parseFloat(String(p.totalDistanceKm)),
    region: p.region, city: p.city,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

// ─── GET /rankings (global leaderboard) ───────────────────────────────────────
router.get("/rankings", async (req, res) => {
  const { type = "players", region, limit } = req.query;

  if (type === "guilds") {
    let guilds = await db.select().from(guildsTable).orderBy(desc(guildsTable.hexesOwned)).limit(Number(limit) || 50);
    if (region) guilds = guilds.filter(g => g.region === region);
    return res.json(guilds.map((g, i) => ({
      rank: i + 1, id: g.id, name: g.name, level: g.level,
      hexesOwned: g.hexesOwned, totalXp: g.totalXp,
      memberCount: g.memberCount, region: g.region,
      medal: i < 3 ? ["gold","silver","bronze"][i] : null,
      title: getMedalTitle(i + 1).title
    })));
  }

  let players = await db.select().from(playersTable).orderBy(desc(playersTable.hexesOwned)).limit(Number(limit) || 50);
  if (region) players = players.filter(p => p.region === region);

  return res.json(players.map((p, i) => ({
    rank: i + 1, id: p.id, name: p.username, level: p.level,
    xp: p.xp, hexesOwned: p.hexesOwned,
    distanceKm: parseFloat(String(p.totalDistanceKm)),
    region: p.region, city: p.city,
    medal: i < 3 ? ["gold","silver","bronze"][i] : null,
    title: getMedalTitle(i + 1).title
  })));
});

export default router;

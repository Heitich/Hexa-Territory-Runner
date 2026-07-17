import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import pg from "pg";
import * as schema from "@workspace/db";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function seed() {
  console.log("🌱 Seeding Call of Running...");

  // ── Clear existing data (reset sequences so IDs start from 1) ────────────
  const tables = [
    "prestige","territory_domination","ranking_snapshots","cheat_flags",
    "location_history","notifications","feed_posts","event_participants",
    "game_events","player_achievements","achievements","inventory",
    "market_items","war_log","wars","alliances","guild_members",
    "guilds","territories","seasons","players"
  ];
  for (const t of tables) {
    try { await pool.query(`TRUNCATE TABLE "${t}" RESTART IDENTITY CASCADE`); } catch (_) {
      try { await pool.query(`DELETE FROM "${t}"`); } catch (__) {}
    }
  }
  console.log("🧹 Tables cleared");

  // ── Players ────────────────────────────────────────────────────────────────
  const players = await db.insert(schema.playersTable).values([
    { username: "ShadowRunner", level: 28, xp: 142500, totalDistanceKm: "387.4", hexesCaptured: 312, hexesOwned: 47, rank: 1, region: "Brasil", city: "São Paulo", coins: 2400, premiumCoins: 150, isOnline: true },
    { username: "CyberStrider", level: 24, xp: 98200, totalDistanceKm: "241.1", hexesCaptured: 198, hexesOwned: 38, rank: 2, region: "Brasil", city: "São Paulo", coins: 1800, premiumCoins: 50 },
    { username: "NeonPacer",    level: 21, xp: 74300, totalDistanceKm: "189.6", hexesCaptured: 142, hexesOwned: 31, rank: 3, region: "Brasil", city: "Rio de Janeiro", coins: 1200 },
    { username: "VoltSprinter", level: 18, xp: 55100, totalDistanceKm: "134.2", hexesCaptured: 98,  hexesOwned: 22, rank: 4, region: "Brasil", city: "São Paulo", coins: 900 },
    { username: "GhostTracer",  level: 15, xp: 38700, totalDistanceKm: "89.3",  hexesCaptured: 67,  hexesOwned: 14, rank: 5, region: "Brasil", city: "Curitiba", coins: 600 },
    { username: "QuantumDash",  level: 12, xp: 22400, totalDistanceKm: "51.7",  hexesCaptured: 45,  hexesOwned: 9,  rank: 6, region: "Brasil", city: "Belo Horizonte", coins: 400 },
    { username: "IronJogger",   level: 10, xp: 14100, totalDistanceKm: "31.2",  hexesCaptured: 28,  hexesOwned: 5,  rank: 7, region: "Brasil", city: "São Paulo", coins: 300 },
    { username: "NovaBolt",     level: 8,  xp: 8300,  totalDistanceKm: "18.9",  hexesCaptured: 14,  hexesOwned: 3,  rank: 8, region: "Brasil", city: "São Paulo", coins: 200 },
  ]).returning();

  console.log(`✅ ${players.length} players created`);

  // ── Guilds ─────────────────────────────────────────────────────────────────
  const guilds = await db.insert(schema.guildsTable).values([
    { name: "Ordem do Asfalto", tag: "ODA", emblem: "⚡", region: "Brasil", city: "São Paulo", description: "Dominadores das ruas de SP", founderId: players[0].id, color: "#00e5ff", level: 12, hexesOwned: 85, rank: 1, memberCount: 3 },
    { name: "Corredores Neon",  tag: "CNX", emblem: "🌙", region: "Brasil", city: "Rio de Janeiro", description: "Guerreiros da cidade maravilhosa", founderId: players[2].id, color: "#b24bf3", level: 8, hexesOwned: 52, rank: 2, memberCount: 2 },
    { name: "Thunder Pack",     tag: "TDP", emblem: "🔥", region: "Brasil", city: "Curitiba", description: "Velocidade e estratégia", founderId: players[4].id, color: "#39ff14", level: 5, hexesOwned: 23, rank: 3, memberCount: 2 },
  ]).returning();

  console.log(`✅ ${guilds.length} guilds created`);

  // Update players with guild IDs
  await db.update(schema.playersTable).set({ guildId: guilds[0].id }).where(eq(schema.playersTable.id, players[0].id));
  await db.update(schema.playersTable).set({ guildId: guilds[0].id }).where(eq(schema.playersTable.id, players[1].id));
  await db.update(schema.playersTable).set({ guildId: guilds[1].id }).where(eq(schema.playersTable.id, players[2].id));

  // ── Guild Members ─────────────────────────────────────────────────────────
  await db.insert(schema.guildMembersTable).values([
    { playerId: players[0].id, guildId: guilds[0].id, role: "leader",  contributionXp: 48000 },
    { playerId: players[1].id, guildId: guilds[0].id, role: "officer", contributionXp: 32000 },
    { playerId: players[2].id, guildId: guilds[1].id, role: "leader",  contributionXp: 24000 },
    { playerId: players[3].id, guildId: guilds[1].id, role: "member",  contributionXp: 18000 },
    { playerId: players[4].id, guildId: guilds[2].id, role: "leader",  contributionXp: 12000 },
    { playerId: players[5].id, guildId: guilds[2].id, role: "member",  contributionXp: 7000 },
  ]);

  // ── Territories (São Paulo hexes) ─────────────────────────────────────────
  const spHexes = [
    { hexId: "8866b8a2bffffff", lat: "-23.5505", lng: "-46.6333", neighborhood: "Centro",      city: "São Paulo" },
    { hexId: "8866b8a2b7fffff", lat: "-23.5612", lng: "-46.6559", neighborhood: "Pinheiros",   city: "São Paulo" },
    { hexId: "8866b8a297fffff", lat: "-23.5489", lng: "-46.6388", neighborhood: "República",   city: "São Paulo" },
    { hexId: "8866b8a28ffffff", lat: "-23.5720", lng: "-46.6400", neighborhood: "Vila Madalena", city: "São Paulo" },
    { hexId: "8866b8a2a7fffff", lat: "-23.5450", lng: "-46.6200", neighborhood: "Liberdade",   city: "São Paulo" },
    { hexId: "8866b8a293fffff", lat: "-23.5590", lng: "-46.6500", neighborhood: "Consolação",  city: "São Paulo" },
    { hexId: "8866b8a291fffff", lat: "-23.5480", lng: "-46.6450", neighborhood: "Higienópolis", city: "São Paulo" },
    { hexId: "8866b8a29bfffff", lat: "-23.5660", lng: "-46.6320", neighborhood: "Ibirapuera",  city: "São Paulo" },
    { hexId: "8866b8a283fffff", lat: "-23.5750", lng: "-46.6250", neighborhood: "Moema",       city: "São Paulo" },
    { hexId: "8866b8a287fffff", lat: "-23.5820", lng: "-46.6150", neighborhood: "Itaim Bibi",  city: "São Paulo" },
  ];

  await db.insert(schema.territoriesTable).values([
    { ...spHexes[0], ownerId: guilds[0].id, ownerType: "guild", ownerName: "Ordem do Asfalto", ownerColor: "#00e5ff", level: 4, xpValue: 40 },
    { ...spHexes[1], ownerId: guilds[0].id, ownerType: "guild", ownerName: "Ordem do Asfalto", ownerColor: "#00e5ff", level: 3, xpValue: 30 },
    { ...spHexes[2], ownerId: guilds[0].id, ownerType: "guild", ownerName: "Ordem do Asfalto", ownerColor: "#00e5ff", level: 2, xpValue: 20 },
    { ...spHexes[3], ownerId: guilds[1].id, ownerType: "guild", ownerName: "Corredores Neon",  ownerColor: "#b24bf3", level: 3, xpValue: 30 },
    { ...spHexes[4], ownerId: players[0].id, ownerType: "player", ownerName: "ShadowRunner",  ownerColor: "#00bfff", level: 2, xpValue: 20 },
    { ...spHexes[5], ownerId: players[3].id, ownerType: "player", ownerName: "VoltSprinter",  ownerColor: "#00bfff", level: 1, xpValue: 10 },
    { ...spHexes[6], ownerType: "neutral", level: 1, xpValue: 10 },
    { ...spHexes[7], ownerId: guilds[0].id, ownerType: "guild", ownerName: "Ordem do Asfalto", ownerColor: "#00e5ff", level: 2, xpValue: 20 },
    { ...spHexes[8], ownerId: guilds[1].id, ownerType: "guild", ownerName: "Corredores Neon",  ownerColor: "#b24bf3", level: 1, xpValue: 10 },
    { ...spHexes[9], ownerType: "neutral", level: 1, xpValue: 10 },
  ]);

  console.log("✅ Territories seeded");

  // ── Season ────────────────────────────────────────────────────────────────
  const [season] = await db.insert(schema.seasonsTable).values({
    name: "Temporada 1 — Despertar Urbano",
    number: 1,
    status: "active",
    startDate: "2026-06-01",
    endDate: "2026-08-31",
    resetType: "partial",
    rewards: JSON.stringify({ first: "Título Lendário + 2000 coins", second: "500 coins", third: "200 coins" })
  }).returning();

  console.log("✅ Season seeded");

  // ── War ───────────────────────────────────────────────────────────────────
  await db.insert(schema.warsTable).values({
    attackerGuildId: guilds[0].id,
    defenderGuildId: guilds[1].id,
    attackerName: "Ordem do Asfalto",
    defenderName: "Corredores Neon",
    attackerScore: 14,
    defenderScore: 9,
    status: "active",
    region: "São Paulo",
    hexesAtStake: 8
  });

  console.log("✅ War seeded");

  // ── Market Items ──────────────────────────────────────────────────────────
  await db.insert(schema.marketItemsTable).values([
    { name: "Rastro de Luz Cyan",    category: "trail",   rarity: "epic",      description: "Deixa rastro de neon cyan ao correr", priceCoins: 800,  imageUrl: "https://placehold.co/200x200/001a2e/00e5ff?text=Trail", isAvailable: true },
    { name: "Capacete Fantasma",     category: "skin",    rarity: "legendary", description: "Visual semi-transparente com aura pulsante", pricePremium: 200, imageUrl: "https://placehold.co/200x200/1a0030/b24bf3?text=Skin", isAvailable: true },
    { name: "Aura Relâmpago",        category: "aura",    rarity: "rare",      description: "Efeito elétrico ao redor do avatar", priceCoins: 400,  imageUrl: "https://placehold.co/200x200/002000/39ff14?text=Aura", isAvailable: true },
    { name: "Hex Turbo Pack",        category: "boost",   rarity: "common",    description: "2x XP por hexágono por 24h", priceCoins: 150,  imageUrl: "https://placehold.co/200x200/101010/ffffff?text=Boost", isAvailable: true },
    { name: "Coroa do Lendário",     category: "title",   rarity: "legendary", description: "Título exclusivo de prestígio máximo", pricePremium: 500, imageUrl: "https://placehold.co/200x200/2a1a00/ffd700?text=Crown", isAvailable: true, isLimitedEdition: true },
    { name: "Skin Neon Predator",    category: "skin",    rarity: "epic",      description: "Outfit dark com detalhes neon verde", priceCoins: 1200, imageUrl: "https://placehold.co/200x200/001000/39ff14?text=Neon", isAvailable: true, isSeasonal: true },
  ]);

  console.log("✅ Market items seeded");

  // ── Achievements ──────────────────────────────────────────────────────────
  const achievements = await db.insert(schema.achievementsTable).values([
    { name: "Primeira Conquista",   description: "Capture seu primeiro hexágono", category: "territory", icon: "🏁", xpReward: 100,  coinReward: 50,  rarity: "common" },
    { name: "Dominador Regional",   description: "Possua 25 hexágonos ao mesmo tempo", category: "territory", icon: "👑", xpReward: 500,  coinReward: 200, rarity: "rare" },
    { name: "Lenda Territorial",    description: "Possua 50 hexágonos ao mesmo tempo", category: "territory", icon: "🏆", xpReward: 2000, coinReward: 1000, rarity: "legendary" },
    { name: "Maratonista",          description: "Corra 100km no total", category: "distance", icon: "🏃", xpReward: 500,  coinReward: 100, rarity: "rare" },
    { name: "Ultra Runner",         description: "Corra 500km no total", category: "distance", icon: "⚡", xpReward: 3000, coinReward: 500, rarity: "epic" },
    { name: "Guerreiro de Guilda",  description: "Participe de 5 guerras de território", category: "social", icon: "⚔️", xpReward: 300,  coinReward: 150, rarity: "rare" },
    { name: "Top 3 Global",         description: "Alcance o Top 3 no ranking global", category: "ranking", icon: "🥇", xpReward: 5000, coinReward: 2000, rarity: "legendary" },
    { name: "Campeão de Temporada", description: "Termine uma temporada em 1º lugar", category: "ranking", icon: "🏅", xpReward: 10000, coinReward: 5000, rarity: "legendary", isSecret: false, totalEarned: 0 },
  ]).returning();

  // Grant some achievements to player 1
  await db.insert(schema.playerAchievementsTable).values([
    { playerId: players[0].id, achievementId: achievements[0].id, xpGranted: 100 },
    { playerId: players[0].id, achievementId: achievements[1].id, xpGranted: 500 },
    { playerId: players[0].id, achievementId: achievements[3].id, xpGranted: 500 },
  ]);

  console.log("✅ Achievements seeded");

  // ── Events ────────────────────────────────────────────────────────────────
  await db.insert(schema.gameEventsTable).values([
    { name: "Operação Neon Rush",    type: "blitz",    status: "active",   description: "Capture o máximo de hexágonos em 48h! Bônus 2x XP.", startAt: new Date("2026-06-17T00:00:00Z"), endAt: new Date("2026-06-19T23:59:00Z"), reward: "500 XP + Skin Neon Predator", bonusMultiplier: "2.0", targetRegion: "São Paulo", participantCount: 47 },
    { name: "Guerra das Zonas Sul",  type: "war",      status: "active",   description: "Batalha territorial pela Zona Sul de SP.", startAt: new Date("2026-06-15T00:00:00Z"), endAt: new Date("2026-06-22T23:59:00Z"), reward: "Título Dominador + 1000 coins", bonusMultiplier: "1.5", targetRegion: "São Paulo", participantCount: 23 },
    { name: "Corrida da Lua Cheia",  type: "seasonal", status: "upcoming", description: "Evento especial de lua cheia — corrida noturna.", startAt: new Date("2026-07-01T21:00:00Z"), endAt: new Date("2026-07-02T05:00:00Z"), reward: "Aura Lunar Exclusiva", bonusMultiplier: "3.0", participantCount: 0 },
  ]);

  console.log("✅ Events seeded");

  // ── Social Feed ───────────────────────────────────────────────────────────
  await db.insert(schema.feedPostsTable).values([
    { playerId: players[0].id, playerName: "ShadowRunner", guildName: "Ordem do Asfalto", type: "capture",     content: "Capturou o hexágono Centro, subindo para 47 hexes!", hexId: "8866b8a2bffffff", likes: 12 },
    { playerId: players[2].id, playerName: "NeonPacer",    guildName: "Corredores Neon",  type: "achievement",  content: "Desbloqueou a conquista Dominador Regional 👑", likes: 8 },
    { playerId: players[0].id, playerName: "ShadowRunner", guildName: "Ordem do Asfalto", type: "ranking",     content: "Assumiu a liderança do ranking global com 47 hexes!", likes: 31 },
    { playerId: players[1].id, playerName: "CyberStrider", guildName: "Ordem do Asfalto", type: "war",         content: "Ordem do Asfalto está vencendo a guerra por 14x9!", likes: 19 },
    { playerId: players[4].id, playerName: "GhostTracer",  guildName: "Thunder Pack",     type: "run",         content: "Completou 89km! Meta de 100km quase lá 🏃", likes: 5 },
    { playerId: players[0].id, playerName: "ShadowRunner", guildName: "Ordem do Asfalto", type: "capture",     content: "ShadowRunner dominou Ibirapuera! Hexágono nível 2.", hexId: "8866b8a29bfffff", likes: 7 },
  ]);

  // ── Notifications ─────────────────────────────────────────────────────────
  await db.insert(schema.notificationsTable).values([
    { playerId: players[0].id, type: "war",     title: "Guerra Ativa!",           body: "Ordem do Asfalto está em guerra com Corredores Neon. Score: 14x9", isRead: 0 },
    { playerId: players[0].id, type: "rank",    title: "Você é #1 Global!",       body: "Parabéns! Você assumiu a liderança do ranking global.", isRead: 0 },
    { playerId: players[0].id, type: "event",   title: "Operação Neon Rush",      body: "Evento ativo! Capture hexágonos com 2x XP até amanhã.", isRead: 1 },
    { playerId: players[0].id, type: "achieve", title: "Nova Conquista!",          body: "Você desbloqueou Maratonista: 100km corridos!", isRead: 1 },
  ]);

  console.log("✅ Social/notifications seeded");

  // ── Historical Ranking Snapshots ──────────────────────────────────────────
  // Simulate weekly history for the top player (ShadowRunner)
  const weeks = ["2026-W20", "2026-W21", "2026-W22", "2026-W23", "2026-W24"];
  const weekRanks = [5, 4, 3, 2, 1];
  const weekScores = [22, 29, 35, 41, 47];
  const weekHexes = [22, 29, 35, 41, 47];

  const snapshotValues = [];
  for (let i = 0; i < weeks.length; i++) {
    snapshotValues.push({
      playerId: players[0].id,
      periodType: "week",
      periodKey: weeks[i],
      category: "global",
      rank: weekRanks[i],
      score: weekScores[i],
      hexesOwned: weekHexes[i],
      distanceKm: String(200 + i * 37),
      medalType: weekRanks[i] <= 3 ? ["gold","silver","bronze"][weekRanks[i]-1] : null
    });
    // Also city-level snapshots
    snapshotValues.push({
      playerId: players[0].id,
      periodType: "week",
      periodKey: weeks[i],
      category: "city",
      scopeValue: "São Paulo",
      rank: weekRanks[i],
      score: weekScores[i],
      hexesOwned: weekHexes[i],
      distanceKm: String(200 + i * 37),
      medalType: weekRanks[i] <= 3 ? ["gold","silver","bronze"][weekRanks[i]-1] : null
    });
  }

  // Add snapshots for other players (last week)
  for (let i = 1; i < Math.min(players.length, 5); i++) {
    snapshotValues.push({
      playerId: players[i].id,
      periodType: "week",
      periodKey: "2026-W24",
      category: "global",
      rank: i + 1,
      score: players[i].hexesOwned,
      hexesOwned: players[i].hexesOwned,
      distanceKm: players[i].totalDistanceKm,
      medalType: i < 3 ? ["gold","silver","bronze"][i] : null
    });
  }

  // Monthly snapshots
  const months = ["2026-03", "2026-04", "2026-05", "2026-06"];
  const monthRanks = [8, 4, 2, 1];
  for (let i = 0; i < months.length; i++) {
    snapshotValues.push({
      playerId: players[0].id,
      periodType: "month",
      periodKey: months[i],
      category: "global",
      rank: monthRanks[i],
      score: 10 + i * 10,
      hexesOwned: 10 + i * 10,
      distanceKm: String(80 + i * 100),
      medalType: monthRanks[i] <= 3 ? ["gold","silver","bronze"][monthRanks[i]-1] : null
    });
  }

  await db.insert(schema.rankingSnapshotsTable).values(snapshotValues);
  console.log("✅ Ranking snapshots seeded");

  // ── Territory Domination History ──────────────────────────────────────────
  await db.insert(schema.territoryDominationTable).values([
    { hexId: "8866b8a2bffffff", ownerId: players[2].id, ownerName: "NeonPacer",           ownerType: "player", ownerColor: "#b24bf3", hexLevel: 1, xpAccumulated: 450,  captureTitle: "Primeiro Conquistador",  ownedFrom: new Date("2026-05-01"), ownedUntil: new Date("2026-05-20") },
    { hexId: "8866b8a2bffffff", ownerId: players[1].id, ownerName: "CyberStrider",        ownerType: "player", ownerColor: "#00bfff", hexLevel: 2, xpAccumulated: 780,  captureTitle: "Reconquistador",         ownedFrom: new Date("2026-05-20"), ownedUntil: new Date("2026-06-01") },
    { hexId: "8866b8a2bffffff", ownerId: guilds[0].id,  ownerName: "Ordem do Asfalto",   ownerType: "guild",  ownerColor: "#00e5ff", hexLevel: 4, xpAccumulated: 2100, captureTitle: "Senhor do Centro",       ownedFrom: new Date("2026-06-01"), isAllTime: true },
    { hexId: "8866b8a2b7fffff", ownerId: players[0].id, ownerName: "ShadowRunner",        ownerType: "player", ownerColor: "#00bfff", hexLevel: 2, xpAccumulated: 650,  captureTitle: "Pioneiro",               ownedFrom: new Date("2026-05-15"), ownedUntil: new Date("2026-06-05") },
    { hexId: "8866b8a2b7fffff", ownerId: guilds[0].id,  ownerName: "Ordem do Asfalto",   ownerType: "guild",  ownerColor: "#00e5ff", hexLevel: 3, xpAccumulated: 1200, captureTitle: "Guardião de Pinheiros",  ownedFrom: new Date("2026-06-05"), isAllTime: true },
  ]);

  // ── Prestige Table ────────────────────────────────────────────────────────
  await db.insert(schema.prestigeTable).values([
    { playerId: players[0].id, entityType: "player", entityName: "ShadowRunner", region: "Brasil", city: "São Paulo", prestigeScore: 14250, title: "Lenda Territorial",   badge: "🏆", trophyCount: 7, hexesPeak: 47, dominationWeeks: 3, seasonWins: 0, warWins: 2 },
    { playerId: players[1].id, entityType: "player", entityName: "CyberStrider", region: "Brasil", city: "São Paulo", prestigeScore: 9820,  title: "Guardião Supremo",   badge: "🥈", trophyCount: 4, hexesPeak: 38, dominationWeeks: 1, seasonWins: 0, warWins: 1 },
    { playerId: players[2].id, entityType: "player", entityName: "NeonPacer",    region: "Brasil", city: "Rio de Janeiro", prestigeScore: 7430, title: "Conquistador Elite", badge: "🥉", trophyCount: 2, hexesPeak: 31, dominationWeeks: 0, seasonWins: 0, warWins: 0 },
    { guildId: guilds[0].id,   entityType: "guild",  entityName: "Ordem do Asfalto", region: "Brasil", city: "São Paulo", prestigeScore: 24000, title: "Guilda Dominante",  badge: "⚡", trophyCount: 12, hexesPeak: 85, dominationWeeks: 5, seasonWins: 0, warWins: 3 },
    { guildId: guilds[1].id,   entityType: "guild",  entityName: "Corredores Neon",  region: "Brasil", city: "Rio de Janeiro", prestigeScore: 15200, title: "Guilda Veterana", badge: "🌙", trophyCount: 6, hexesPeak: 52, dominationWeeks: 2, seasonWins: 0, warWins: 1 },
  ]);

  console.log("✅ Prestige table seeded");
  console.log("🎉 Seed complete! Call of Running is ready.");
  await pool.end();
}

seed().catch(err => { console.error(err); process.exit(1); });

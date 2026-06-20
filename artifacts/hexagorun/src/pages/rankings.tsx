import { useState } from "react";
import { useGetWeeklyRankings, useGetMonthlyRankings, type GetWeeklyRankingsQueryResult } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Hexagon, Zap } from "lucide-react";
import { formatDistance, formatDuration } from "@/lib/format";
import { getRank, RANKS } from "@/lib/game";

type RankEntry = GetWeeklyRankingsQueryResult[number];

// Mock rival entries to fill the leaderboard
const MOCK_RIVALS: RankEntry[] = [
  { rank: 2, user_id: 2, display_name: "SpeedKing_SC", avatar_url: null, total_distance_km: 47.2, total_runs: 9, total_time_seconds: 16200, hexagons_captured: 134 },
  { rank: 3, user_id: 3, display_name: "TerrainX",     avatar_url: null, total_distance_km: 38.5, total_runs: 7, total_time_seconds: 13860, hexagons_captured: 98 },
  { rank: 4, user_id: 4, display_name: "Runner_42",    avatar_url: null, total_distance_km: 31.1, total_runs: 6, total_time_seconds: 11196, hexagons_captured: 76 },
  { rank: 5, user_id: 5, display_name: "Urban_Wolf",   avatar_url: null, total_distance_km: 25.8, total_runs: 5, total_time_seconds: 9288,  hexagons_captured: 61 },
  { rank: 6, user_id: 6, display_name: "Corredora_SC", avatar_url: null, total_distance_km: 18.4, total_runs: 4, total_time_seconds: 6624,  hexagons_captured: 44 },
];

const MEDAL_COLORS = [
  "text-yellow-400 bg-yellow-400/15 border-yellow-400/30",
  "text-slate-300  bg-slate-300/15  border-slate-300/30",
  "text-amber-600  bg-amber-600/15  border-amber-600/30",
];

function RankBadge({ xp }: { xp: number }) {
  const rank = getRank(xp);
  return (
    <span className="font-display text-[9px] uppercase tracking-widest font-bold" style={{ color: rank.color }}>
      {rank.name}
    </span>
  );
}

function EntryCard({ entry, i, isMe }: { entry: RankEntry; i: number; isMe: boolean }) {
  const fakeXp = Math.round(entry.total_distance_km * 50 + entry.hexagons_captured * 25 + entry.total_runs * 100);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: i * 0.055 }}
      className={`game-card rounded-2xl p-4 relative overflow-hidden ${isMe ? "border-primary/30" : "border-border/50"}`}
    >
      {isMe && <div className="absolute inset-0 bg-primary/5 pointer-events-none" />}

      <div className="flex items-center gap-3 relative">
        {/* Rank number */}
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-display font-black text-sm flex-shrink-0 border ${
          i < 3 ? MEDAL_COLORS[i] : "bg-muted border-border text-muted-foreground"
        }`}>
          {i + 1}
        </div>

        {/* Avatar */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm flex-shrink-0 ${
          isMe ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
        }`}>
          {entry.display_name.slice(0, 2).toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className={`font-display font-bold text-sm ${isMe ? "text-primary" : "text-foreground"}`}>{entry.display_name}</p>
            {isMe && <span className="font-display text-[8px] uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 rounded px-1 py-0.5">Você</span>}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <RankBadge xp={fakeXp} />
            {entry.hexagons_captured > 0 && (
              <div className="flex items-center gap-0.5">
                <Hexagon size={9} className="text-primary" />
                <span className="font-display text-[9px] text-primary font-bold">{entry.hexagons_captured}</span>
              </div>
            )}
          </div>
        </div>

        {/* Score */}
        <div className="text-right flex-shrink-0">
          <p className="font-display font-black text-base text-foreground">{formatDistance(entry.total_distance_km)}<span className="text-xs font-normal text-muted-foreground"> km</span></p>
          <div className="flex items-center justify-end gap-0.5 mt-0.5">
            <Zap size={9} className="text-accent" />
            <span className="font-display text-[10px] font-bold text-accent">{fakeXp.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function RankingsPage() {
  const { data: weekly, isLoading: wLoad } = useGetWeeklyRankings();
  const { data: monthly, isLoading: mLoad } = useGetMonthlyRankings();
  const [tab, setTab] = useState<"weekly" | "monthly">("weekly");

  function buildList(data: GetWeeklyRankingsQueryResult | undefined) {
    const entries = data ?? [];
    const all = [...entries];
    // Merge mock rivals, skip if user already ranks high
    for (const mock of MOCK_RIVALS) {
      if (!all.find(e => e.rank === mock.rank)) all.push(mock);
    }
    return all.sort((a, b) => a.rank - b.rank).slice(0, 10);
  }

  const list = buildList(tab === "weekly" ? weekly : monthly);
  const loading = tab === "weekly" ? wLoad : mLoad;

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-4">
        <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">Classificação</p>
        <h1 className="font-display text-3xl font-black text-foreground">Rankings</h1>
      </div>

      {/* Rank tiers legend */}
      <div className="px-5 mb-4">
        <div className="flex gap-1.5 flex-wrap">
          {RANKS.slice(0, 5).map(r => (
            <span key={r.name} className="font-display text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full border"
              style={{ color: r.color, borderColor: `${r.color}40`, background: `${r.color}15` }}>
              {r.name}
            </span>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="px-5 mb-4">
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          {(["weekly", "monthly"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg font-display text-xs uppercase tracking-widest font-bold transition-all ${
                tab === t ? "bg-primary text-primary-foreground glow-primary-sm" : "text-muted-foreground"
              }`}
            >
              {t === "weekly" ? "Semana" : "Mês"}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 space-y-2">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="game-card rounded-2xl h-20 animate-pulse" />
          ))
        ) : (
          list.map((entry, i) => (
            <EntryCard key={entry.user_id} entry={entry} i={i} isMe={entry.user_id === 1} />
          ))
        )}
      </div>
    </div>
  );
}

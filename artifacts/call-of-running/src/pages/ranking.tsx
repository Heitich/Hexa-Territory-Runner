import {
  useGetGlobalRanking,
  useGetPlayerPositionSummary,
  useGetTop3Leaders,
  useGetPlayerRankingHistory,
  useGetPrestigeBoard,
  useGetCityRanking,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Medal, Map, Shield, TrendingUp, TrendingDown, Minus, Star, Award, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

const PLAYER_ID = 1;

const MEDAL_CONFIG = {
  gold:   { bg: "from-yellow-500/30 to-yellow-900/10",  border: "border-yellow-500",  shadow: "shadow-[0_0_20px_rgba(234,179,8,0.4)]",  text: "text-yellow-400",  glyph: "🥇", rank: 1 },
  silver: { bg: "from-gray-400/20 to-gray-900/10",       border: "border-gray-400",    shadow: "shadow-[0_0_12px_rgba(156,163,175,0.3)]", text: "text-gray-300",    glyph: "🥈", rank: 2 },
  bronze: { bg: "from-amber-700/20 to-amber-900/10",     border: "border-amber-600",   shadow: "shadow-[0_0_12px_rgba(180,83,9,0.3)]",   text: "text-amber-600",   glyph: "🥉", rank: 3 },
};

function DeltaBadge({ delta, direction }: { delta: number | null; direction: string }) {
  if (direction === "new") return <span className="text-[10px] font-mono bg-primary/20 text-primary px-1.5 py-0.5 uppercase">NEW</span>;
  if (delta == null || direction === "same") return <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-0.5"><Minus className="w-3 h-3" /> –</span>;
  if (direction === "up") return (
    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-0.5">
      <TrendingUp className="w-3 h-3" /> +{Math.abs(delta)}
    </span>
  );
  return (
    <span className="text-[10px] font-mono text-red-400 flex items-center gap-0.5">
      <TrendingDown className="w-3 h-3" /> {delta}
    </span>
  );
}

function PositionCard({ playerId }: { playerId: number }) {
  const { data: pos, isLoading } = useGetPlayerPositionSummary({ playerId, category: "global" });

  if (isLoading) return <Skeleton className="h-28 w-full" />;
  if (!pos) return null;

  const rankNum = pos.currentRank ?? 0;
  const medalKey = rankNum === 1 ? "gold" : rankNum === 2 ? "silver" : rankNum === 3 ? "bronze" : null;
  const mc = medalKey ? MEDAL_CONFIG[medalKey as keyof typeof MEDAL_CONFIG] : null;

  return (
    <div className={cn(
      "border p-4 bg-gradient-to-br from-sidebar to-background relative overflow-hidden",
      mc ? `${mc.border} ${mc.shadow}` : "border-border"
    )}>
      {mc && (
        <div className="absolute top-2 right-2 text-2xl">{mc.glyph}</div>
      )}
      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Sua Posição Global</div>
      <div className="flex items-end gap-3 mb-3">
        <div className={cn("text-5xl font-mono font-black", mc ? mc.text : "text-primary")}>
          #{rankNum}
        </div>
        <div className="pb-1 flex flex-col gap-1">
          <DeltaBadge delta={pos.delta ?? null} direction={pos.deltaDirection ?? "same"} />
          <div className="text-[10px] font-mono text-muted-foreground">vs semana passada #{pos.previousRank ?? "–"}</div>
        </div>
      </div>

      {pos.title && (
        <div className={cn("text-xs font-mono font-bold uppercase tracking-wider mb-2", mc ? mc.text : "text-primary")}>
          <Crown className="w-3 h-3 inline mr-1" />{pos.title}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-background/50 p-2">
          <div className="text-xs font-mono font-bold">{pos.currentScore}</div>
          <div className="text-[9px] text-muted-foreground uppercase font-mono">hexes</div>
        </div>
        <div className="bg-background/50 p-2">
          <div className="text-xs font-mono font-bold">{pos.percentile}%</div>
          <div className="text-[9px] text-muted-foreground uppercase font-mono">percentil</div>
        </div>
        <div className="bg-background/50 p-2">
          <div className={cn("text-xs font-mono font-bold", pos.distanceToTop3 === 0 ? "text-yellow-400" : "text-foreground")}>
            {pos.distanceToTop3 === 0 ? "Top 3 ✓" : `${pos.distanceToTop3} para Top3`}
          </div>
          <div className="text-[9px] text-muted-foreground uppercase font-mono">distância</div>
        </div>
      </div>

      {pos.scoreToTop3 != null && pos.scoreToTop3 > 0 && (
        <div className="mt-2 text-[10px] font-mono text-muted-foreground">
          Faltam <span className="text-primary font-bold">{pos.scoreToTop3} hexes</span> para entrar no Top 3
          {pos.top3Names && pos.top3Names.length > 0 && <> — líderes: {pos.top3Names.slice(0, 3).join(", ")}</>}
        </div>
      )}
    </div>
  );
}

function HistoryChart({ playerId, periodType }: { playerId: number; periodType: string }) {
  const { data: history, isLoading } = useGetPlayerRankingHistory({ playerId, periodType: periodType as any, category: "global", limit: 8 });

  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (!history || history.length === 0) return (
    <div className="text-center py-6 text-muted-foreground font-mono text-xs uppercase">Sem histórico ainda</div>
  );

  const sorted = [...history].sort((a, b) => a.periodKey.localeCompare(b.periodKey));
  const maxRank = Math.max(...sorted.map(s => s.rank));
  const minRank = Math.min(...sorted.map(s => s.rank));
  const range = maxRank - minRank || 1;

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1 h-20">
        {sorted.map((snap, i) => {
          const normalized = 1 - ((snap.rank - minRank) / range);
          const height = Math.max(12, normalized * 64 + 8);
          const medalKey = snap.rank === 1 ? "gold" : snap.rank === 2 ? "silver" : snap.rank === 3 ? "bronze" : null;
          const mc = medalKey ? MEDAL_CONFIG[medalKey as keyof typeof MEDAL_CONFIG] : null;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="text-[9px] font-mono text-muted-foreground">#{snap.rank}</div>
              <div
                className={cn(
                  "w-full border-t-2 transition-all",
                  mc ? `bg-gradient-to-t ${mc.bg} ${mc.border.replace("border","border-t")}` : "bg-muted/30 border-t-border"
                )}
                style={{ height }}
              />
              <div className="text-[8px] font-mono text-muted-foreground truncate w-full text-center">
                {snap.periodKey.replace(/^\d{4}-/, "")}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Podium({ leaders }: { leaders: any[] }) {
  if (!leaders || leaders.length < 3) return null;
  const order = [leaders[1], leaders[0], leaders[2]];
  const heights = ["h-24", "h-32", "h-20"];

  return (
    <div className="flex justify-center items-end gap-2 mb-6 mt-2 px-2">
      {order.map((item, i) => {
        const actualRank = i === 1 ? 1 : i === 0 ? 2 : 3;
        const medalKey = actualRank === 1 ? "gold" : actualRank === 2 ? "silver" : "bronze";
        const mc = MEDAL_CONFIG[medalKey];
        return (
          <div key={item.id} className={cn("flex flex-col items-center", actualRank === 1 ? "w-[38%]" : "w-[28%]")}>
            <div className="text-xl mb-1">{mc.glyph}</div>

            <div className={cn(
              "w-12 h-12 border-2 overflow-hidden flex items-center justify-center bg-background mb-2",
              mc.border, mc.shadow
            )}>
              {item.avatarUrl
                ? <img src={item.avatarUrl} alt={item.name} className="w-full h-full object-cover" />
                : <span className="text-lg font-bold">{item.name.charAt(0)}</span>
              }
            </div>

            <div className="text-[10px] font-mono font-bold text-center uppercase truncate w-full px-1 mb-1">{item.name}</div>

            {item.title && (
              <div className={cn("text-[8px] font-mono text-center truncate w-full px-1 mb-2 uppercase", mc.text)}>
                {item.title}
              </div>
            )}

            {item.trophyCount > 0 && (
              <div className="flex items-center gap-0.5 mb-2">
                {Array(Math.min(item.trophyCount, 5)).fill(0).map((_, j) => (
                  <Star key={j} className={cn("w-2.5 h-2.5 fill-current", mc.text)} />
                ))}
              </div>
            )}

            <div className={cn(
              "w-full border-t-2 bg-gradient-to-t flex flex-col items-center pt-2 gap-1",
              mc.border, mc.bg, heights[i]
            )}>
              <div className="text-xs font-mono font-bold">{item.hexesOwned}</div>
              <div className="text-[9px] text-muted-foreground font-mono uppercase">hexes</div>
              {item.weeklyChange != null && (
                <DeltaBadge delta={item.weeklyChange} direction={item.weeklyChange > 0 ? "up" : item.weeklyChange < 0 ? "down" : "same"} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LeaderboardRow({ item, rank, type }: { item: any; rank: number; type: string }) {
  const medalKey = rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : null;
  const mc = medalKey ? MEDAL_CONFIG[medalKey as keyof typeof MEDAL_CONFIG] : null;

  return (
    <div className={cn(
      "flex items-center gap-3 p-3 border-b border-border last:border-0",
      mc && `bg-gradient-to-r ${mc.bg}`
    )}>
      <div className={cn("w-7 text-center font-mono font-bold text-sm shrink-0", mc ? mc.text : "text-muted-foreground")}>
        {mc ? mc.glyph : `#${rank}`}
      </div>

      <div className={cn(
        "w-9 h-9 border overflow-hidden flex items-center justify-center bg-background shrink-0",
        mc ? mc.border : "border-border"
      )}>
        {item.avatarUrl
          ? <img src={item.avatarUrl} alt={item.name} className="w-full h-full object-cover" />
          : <span className="text-sm font-bold">{item.name.charAt(0)}</span>
        }
      </div>

      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm truncate uppercase font-mono">{item.name}</div>
        <div className={cn("text-[10px] font-mono uppercase truncate", mc ? mc.text : "text-muted-foreground")}>
          {item.title || (item.city ?? item.region ?? "–")}
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-sm font-bold font-mono">{item.hexesOwned ?? item.score ?? 0}</div>
        <div className="text-[10px] text-muted-foreground font-mono flex items-center gap-0.5 justify-end">
          <Map className="w-3 h-3" /> hexes
        </div>
      </div>
    </div>
  );
}

export default function Ranking() {
  const { data: players, isLoading: lpPlayers } = useGetGlobalRanking({ type: "players", limit: 50 });
  const { data: guilds,  isLoading: lpGuilds  } = useGetGlobalRanking({ type: "guilds",  limit: 50 });
  const { data: top3p  } = useGetTop3Leaders({ category: "global", type: "players" });
  const { data: prestige, isLoading: lpPrestige } = useGetPrestigeBoard({ type: "players", limit: 50 });

  return (
    <div className="p-4 space-y-5 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-primary uppercase flex items-center gap-2">
          <Trophy className="w-7 h-7" /> Rankings
        </h1>
        <p className="text-muted-foreground font-mono text-xs uppercase tracking-widest">Prestígio · Competição · Reconhecimento</p>
      </header>

      {/* ── Player's own position card ── */}
      <PositionCard playerId={PLAYER_ID} />

      {/* ── History chart ── */}
      <div className="border border-border bg-sidebar p-4 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-primary">Evolução de Posição</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Semanal</div>
            <HistoryChart playerId={PLAYER_ID} periodType="week" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Mensal</div>
            <HistoryChart playerId={PLAYER_ID} periodType="month" />
          </div>
        </div>
      </div>

      {/* ── Main tabs ── */}
      <Tabs defaultValue="global" className="w-full">
        <TabsList className="w-full grid grid-cols-4 rounded-none bg-sidebar border border-border p-0 h-10">
          {(["global","guilds","city","prestige"] as const).map(t => (
            <TabsTrigger key={t} value={t}
              className="rounded-none data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary font-mono uppercase tracking-widest text-[10px] h-full">
              {t === "global" ? "Global" : t === "guilds" ? "Guilds" : t === "city" ? "Cidade" : "Prestígio"}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Global players */}
        <TabsContent value="global" className="mt-4 outline-none space-y-1">
          {lpPlayers ? (
            <div className="space-y-2">{Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (
            <>
              {top3p?.leaders && top3p.leaders.length >= 3 && (
                <Podium leaders={top3p.leaders} />
              )}
              <div className="border border-border bg-sidebar">
                {(players ?? []).map((item: any, i: number) => (
                  <LeaderboardRow key={item.id} item={item} rank={i + 1} type="players" />
                ))}
              </div>
            </>
          )}
        </TabsContent>

        {/* Guilds */}
        <TabsContent value="guilds" className="mt-4 outline-none">
          {lpGuilds ? (
            <div className="space-y-2">{Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (
            <div className="border border-border bg-sidebar">
              {(guilds ?? []).map((item: any, i: number) => (
                <LeaderboardRow key={item.id} item={item} rank={i + 1} type="guilds" />
              ))}
            </div>
          )}
        </TabsContent>

        {/* City ranking */}
        <TabsContent value="city" className="mt-4 outline-none">
          <CityRankingTab />
        </TabsContent>

        {/* Prestige all-time */}
        <TabsContent value="prestige" className="mt-4 outline-none space-y-1">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-yellow-400" />
            <span className="text-xs font-mono font-bold text-yellow-400 uppercase">Hall da Fama — Todos os Tempos</span>
          </div>
          {lpPrestige ? (
            <div className="space-y-2">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : (
            <div className="border border-border bg-sidebar">
              {(prestige ?? []).map((item: any, i: number) => (
                <PrestigeRow key={item.id} item={item} rank={i + 1} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CityRankingTab() {
  const { data, isLoading } = useGetCityRanking({ city: "São Paulo", type: "players", limit: 30 });
  return (
    <div className="space-y-3">
      <div className="text-[10px] font-mono text-muted-foreground uppercase">São Paulo · Top Corredores</div>
      {isLoading ? (
        <div className="space-y-2">{Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <div className="border border-border bg-sidebar">
          {(data ?? []).map((item: any, i: number) => (
            <LeaderboardRow key={item.id} item={item} rank={i + 1} type="players" />
          ))}
        </div>
      )}
    </div>
  );
}

function PrestigeRow({ item, rank }: { item: any; rank: number }) {
  const medalKey = rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : null;
  const mc = medalKey ? MEDAL_CONFIG[medalKey as keyof typeof MEDAL_CONFIG] : null;

  return (
    <div className={cn(
      "flex items-center gap-3 p-3 border-b border-border last:border-0",
      mc && `bg-gradient-to-r ${mc.bg}`
    )}>
      <div className={cn("w-7 text-center font-mono font-bold text-sm shrink-0", mc ? mc.text : "text-muted-foreground")}>
        {mc ? mc.glyph : `#${rank}`}
      </div>

      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm truncate uppercase font-mono">{item.name}</div>
        <div className={cn("text-[10px] font-mono uppercase flex items-center gap-1", mc ? mc.text : "text-muted-foreground")}>
          <Crown className="w-3 h-3" /> {item.title}
        </div>
      </div>

      <div className="text-right shrink-0 space-y-0.5">
        <div className="text-sm font-bold font-mono text-primary">{item.prestigeScore?.toLocaleString()}</div>
        <div className="text-[10px] text-muted-foreground font-mono uppercase">prestígio</div>
        <div className="flex items-center gap-0.5 justify-end">
          {Array(Math.min(item.trophyCount ?? 0, 5)).fill(0).map((_, j) => (
            <Trophy key={j} className={cn("w-2.5 h-2.5", mc ? mc.text : "text-muted-foreground")} />
          ))}
        </div>
      </div>
    </div>
  );
}

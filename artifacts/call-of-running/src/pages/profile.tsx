import { useParams } from "wouter";
import { useGetPlayer, useGetPlayerStats } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, Map, Swords, Shield, Trophy } from "lucide-react";

export default function Profile() {
  const { id } = useParams();
  const playerId = parseInt(id || "1", 10);

  const { data: player, isLoading: isLoadingPlayer } = useGetPlayer(playerId, { query: { enabled: !!playerId, queryKey: ['player', playerId] } });
  const { data: stats, isLoading: isLoadingStats } = useGetPlayerStats(playerId, { query: { enabled: !!playerId, queryKey: ['playerStats', playerId] } });

  if (isLoadingPlayer || isLoadingStats) {
    return <div className="p-4 space-y-4"><Skeleton className="h-48 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (!player || !stats) {
    return <div className="p-4 text-center">Operative not found.</div>;
  }

  return (
    <div className="pb-20 bg-background min-h-screen">
      {/* Profile Hero */}
      <div className="relative pt-12 pb-6 px-4 bg-sidebar border-b border-border flex flex-col items-center text-center">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary via-background to-background" />
        
        <div className="w-24 h-24 rounded-full border-4 border-primary overflow-hidden relative z-10 mb-4 bg-background">
          <img src={player.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.username}`} alt={player.username} className="w-full h-full object-cover mix-blend-luminosity" />
        </div>
        
        <h1 className="text-2xl font-bold uppercase relative z-10 tracking-widest">{player.username}</h1>
        
        <div className="flex items-center gap-4 mt-2 relative z-10 text-xs font-mono uppercase text-muted-foreground">
          <span className="text-primary font-bold">LVL {player.level}</span>
          <span className="w-1 h-1 rounded-full bg-border" />
          <span>{player.region}</span>
        </div>

        {player.guildId && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-background border border-border relative z-10">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-mono text-xs uppercase font-bold">{player.guildName}</span>
          </div>
        )}
      </div>

      <div className="p-4 space-y-4 -mt-2">
        <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Service Record</h2>
        
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4">
              <Activity className="w-5 h-5 text-secondary mb-2" />
              <div className="text-2xl font-bold font-mono">{stats.totalDistanceKm}km</div>
              <div className="text-[10px] uppercase font-mono text-muted-foreground">Total Distance</div>
            </CardContent>
          </Card>
          
          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4">
              <Map className="w-5 h-5 text-primary mb-2" />
              <div className="text-2xl font-bold font-mono">{stats.hexesCaptured}</div>
              <div className="text-[10px] uppercase font-mono text-muted-foreground">Hexes Captured</div>
            </CardContent>
          </Card>
          
          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4">
              <Swords className="w-5 h-5 text-destructive mb-2" />
              <div className="text-2xl font-bold font-mono">{stats.invasionsLaunched}</div>
              <div className="text-[10px] uppercase font-mono text-muted-foreground">Invasions</div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4">
              <Trophy className="w-5 h-5 text-yellow-500 mb-2" />
              <div className="text-2xl font-bold font-mono">{stats.achievementsUnlocked}</div>
              <div className="text-[10px] uppercase font-mono text-muted-foreground">Medals</div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card border-border rounded-none mt-4">
          <CardContent className="p-0">
            <div className="grid grid-cols-2 divide-x divide-y divide-border text-center">
              <div className="p-4">
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Rank</div>
                <div className="font-bold">{player.rank > 0 ? `#${player.rank}` : 'Unranked'}</div>
              </div>
              <div className="p-4">
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Top Speed</div>
                <div className="font-bold">{stats.topSpeedKmh || 0} km/h</div>
              </div>
              <div className="p-4">
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Avg Speed</div>
                <div className="font-bold">{stats.avgSpeedKmh || 0} km/h</div>
              </div>
              <div className="p-4">
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Active Days</div>
                <div className="font-bold">{stats.daysPlayed}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

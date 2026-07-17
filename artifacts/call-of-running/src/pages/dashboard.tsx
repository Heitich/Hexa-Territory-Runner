import { useGetDashboardSummary, useGetRecentActivity, useGetPlayerStats, useGetActiveSeason, useListEvents } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Shield, Activity, Map as MapIcon, Swords, Crown, Medal } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const playerId = 1;

  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ playerId });
  const { data: stats, isLoading: isLoadingStats } = useGetPlayerStats(playerId);
  const { data: activities, isLoading: isLoadingActivities } = useGetRecentActivity({ playerId, limit: 10 });
  const { data: season, isLoading: isLoadingSeason } = useGetActiveSeason();
  const { data: events, isLoading: isLoadingEvents } = useListEvents({ status: "active" });

  if (isLoadingSummary || isLoadingStats || isLoadingSeason || isLoadingEvents) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-32 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!summary || !stats || !season) {
    return <div className="p-4 text-center text-muted-foreground">Commander data unavailable.</div>;
  }

  const xpProgress = (summary.player.xp / (summary.xpToNextLevel + summary.player.xp)) * 100;

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-primary uppercase">Commander File</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">{summary.player.username}</p>
      </header>

      {/* Level & XP */}
      <Card className="bg-sidebar border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full border-2 border-primary bg-background flex items-center justify-center relative overflow-hidden">
                <img src={summary.player.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=Commander"} alt="Avatar" className="w-full h-full object-cover opacity-80 mix-blend-luminosity" />
                <div className="absolute inset-0 bg-primary/10" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">LVL {summary.player.level}</div>
                <div className="text-sm text-primary font-mono">{summary.player.rank > 0 ? `Rank #${summary.player.rank}` : 'Unranked'}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-accent">{summary.player.guildName || 'No Guild'}</div>
              <div className="text-xs text-muted-foreground uppercase">{summary.player.region}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono text-muted-foreground uppercase">
              <span>{summary.player.xp} XP</span>
              <span>{summary.xpToNextLevel} to Next</span>
            </div>
            <Progress value={xpProgress} className="h-2 bg-muted [&>div]:bg-primary" />
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-card border-border hover-elevate">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-2">
            <MapIcon className="w-6 h-6 text-primary" />
            <div className="text-2xl font-bold">{summary.hexesOwnedNow}</div>
            <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">Hexes Controlled</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border hover-elevate">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-2">
            <Activity className="w-6 h-6 text-secondary" />
            <div className="text-2xl font-bold">{summary.weeklyDistanceKm || 0}km</div>
            <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">Weekly Dist.</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border hover-elevate">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-2">
            <Swords className="w-6 h-6 text-destructive" />
            <div className="text-2xl font-bold">{summary.activeWarCount}</div>
            <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">Active Wars</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border hover-elevate">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-2">
            <Crown className="w-6 h-6 text-accent" />
            <div className="text-2xl font-bold">{summary.seasonRank || '-'}</div>
            <div className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">Season Rank</div>
          </CardContent>
        </Card>
      </div>

      {/* Active Events */}
      {events && events.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Active Directives</h2>
          <div className="flex overflow-x-auto gap-4 pb-2 snap-x">
            {events.map(event => (
              <Card key={event.id} className="min-w-[280px] snap-center bg-card border-border relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent pointer-events-none" />
                <CardContent className="p-4 relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <Medal className="w-4 h-4 text-primary" />
                    <span className="text-xs font-mono text-primary uppercase">{event.type.replace('_', ' ')}</span>
                  </div>
                  <div className="font-bold mb-1">{event.name}</div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{event.description}</div>
                  {event.bonusMultiplier && (
                    <div className="mt-3 inline-block px-2 py-1 bg-primary/20 text-primary text-xs font-mono rounded">
                      {event.bonusMultiplier}x MULTIPLIER
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Combat Record (Stats) */}
      <div className="space-y-4">
        <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Combat Record</h2>
        <Card className="bg-card border-border">
          <CardContent className="p-0">
            <div className="grid grid-cols-2 divide-x divide-y divide-border">
              <div className="p-4 flex justify-between items-center">
                <span className="text-xs text-muted-foreground font-mono uppercase">Captures</span>
                <span className="font-bold">{stats.hexesCaptured}</span>
              </div>
              <div className="p-4 flex justify-between items-center">
                <span className="text-xs text-muted-foreground font-mono uppercase">Lost</span>
                <span className="font-bold">{stats.hexesLost}</span>
              </div>
              <div className="p-4 flex justify-between items-center">
                <span className="text-xs text-muted-foreground font-mono uppercase">Invasions</span>
                <span className="font-bold text-destructive">{stats.invasionsLaunched}</span>
              </div>
              <div className="p-4 flex justify-between items-center">
                <span className="text-xs text-muted-foreground font-mono uppercase">Repelled</span>
                <span className="font-bold text-secondary">{stats.invasionsRepelled}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="space-y-4">
        <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Action Log</h2>
        <div className="space-y-3">
          {isLoadingActivities ? (
            Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
          ) : activities && activities.length > 0 ? (
            activities.map(activity => (
              <div key={activity.id} className="flex gap-4 items-center bg-card border border-border p-3 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-sidebar flex items-center justify-center border border-border flex-shrink-0">
                  {activity.type === 'capture' && <MapIcon className="w-4 h-4 text-primary" />}
                  {activity.type === 'war' && <Swords className="w-4 h-4 text-destructive" />}
                  {activity.type === 'achievement' && <Trophy className="w-4 h-4 text-accent" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{activity.description}</div>
                  <div className="text-xs text-muted-foreground flex gap-2 mt-1 font-mono">
                    <span>{activity.timestamp && !isNaN(new Date(activity.timestamp).getTime()) ? format(new Date(activity.timestamp), 'HH:mm') : '--:--'}</span>
                    {activity.xpGained > 0 && <span className="text-primary">+{activity.xpGained} XP</span>}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center p-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
              No recent actions recorded.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

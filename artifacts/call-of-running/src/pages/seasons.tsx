import { useListSeasons, useGetActiveSeason } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Calendar, Target, Trophy, Clock } from "lucide-react";
import { format } from "date-fns";

export default function Seasons() {
  const { data: activeSeason, isLoading: isLoadingActive } = useGetActiveSeason();
  const { data: seasons, isLoading: isLoadingList } = useListSeasons();

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-accent uppercase">Seasons</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Temporal Directives</p>
      </header>

      {/* Active Season Hero */}
      <div className="space-y-2">
        <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
          <Target className="w-4 h-4 text-accent" /> Active Directive
        </h2>
        
        {isLoadingActive ? (
          <Skeleton className="h-48 w-full" />
        ) : activeSeason ? (
          <Card className="bg-card border-accent/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-2xl -mr-10 -mt-10" />
            <CardContent className="p-6 relative z-10">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="text-xs font-mono text-accent font-bold uppercase mb-1">Season {activeSeason.number}</div>
                  <h3 className="text-2xl font-bold uppercase">{activeSeason.name}</h3>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-mono font-bold text-foreground">{activeSeason.daysRemaining}</div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase">Days Left</div>
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-xs font-mono text-muted-foreground uppercase">
                  <span>Progress</span>
                  <span>{activeSeason.progressPercent}%</span>
                </div>
                <Progress value={activeSeason.progressPercent} className="h-2 bg-muted [&>div]:bg-accent" />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Start Date</div>
                  <div className="font-mono text-sm">{format(new Date(activeSeason.startDate), 'MMM dd, yyyy')}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">End Date</div>
                  <div className="font-mono text-sm">{format(new Date(activeSeason.endDate), 'MMM dd, yyyy')}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="p-8 border border-dashed border-border text-center text-muted-foreground font-mono text-sm uppercase">
            No active season
          </div>
        )}
      </div>

      {/* Archives */}
      <div className="space-y-4">
        <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
          <Clock className="w-4 h-4" /> Archives
        </h2>
        
        <div className="space-y-3">
          {isLoadingList ? (
            Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
          ) : seasons && seasons.filter(s => s.status === 'ended').length > 0 ? (
            seasons.filter(s => s.status === 'ended').map(season => (
              <Card key={season.id} className="bg-sidebar border-border rounded-none">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-background border border-border flex items-center justify-center flex-shrink-0">
                      <Trophy className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="text-xs font-mono text-muted-foreground uppercase mb-0.5">S{season.number}</div>
                      <div className="font-bold text-sm uppercase">{season.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono text-muted-foreground uppercase">{format(new Date(season.endDate), 'MMM yyyy')}</div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="p-8 border border-dashed border-border text-center text-muted-foreground font-mono text-sm uppercase">
              Archive empty
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

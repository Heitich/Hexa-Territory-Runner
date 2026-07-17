import { useListWars } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Swords, AlertTriangle, ShieldAlert, Skull } from "lucide-react";
import { format } from "date-fns";

export default function Wars() {
  const { data: wars, isLoading } = useListWars({ status: "active" });

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-destructive uppercase">War Room</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Active Conflicts</p>
      </header>

      {/* Global War Status */}
      <div className="bg-destructive/10 border border-destructive/30 p-4 relative overflow-hidden flex items-center gap-4">
        <AlertTriangle className="w-8 h-8 text-destructive animate-pulse" />
        <div>
          <div className="font-mono text-destructive uppercase text-sm font-bold tracking-widest">Threat Level Critical</div>
          <div className="text-xs text-muted-foreground">Multiple regional conflicts detected. Prepare for engagement.</div>
        </div>
        <div className="absolute right-0 top-0 bottom-0 opacity-10">
          <Skull className="w-32 h-32 -mr-8 -mt-8" />
        </div>
      </div>

      <div className="space-y-6">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)
        ) : wars && wars.length > 0 ? (
          wars.map(war => (
            <Card key={war.id} className="bg-card border-border rounded-none relative overflow-visible">
              {/* Corner Accents */}
              <div className="absolute -top-1 -left-1 w-2 h-2 bg-destructive" />
              <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-destructive" />
              
              <CardContent className="p-0">
                {/* Header */}
                <div className="bg-sidebar border-b border-border p-3 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-destructive" />
                    <span className="font-mono text-xs text-destructive uppercase tracking-widest">War #{war.id}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase bg-background px-2 py-1 border border-border">
                    {war.region} Sector
                  </div>
                </div>

                {/* Matchup */}
                <div className="p-4 flex items-center justify-between">
                  <div className="flex-1 text-center">
                    <div className="w-12 h-12 mx-auto mb-2 bg-background border border-border flex items-center justify-center">
                      <ShieldAlert className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="font-bold text-sm truncate px-2">{war.attackerName}</div>
                    <div className="text-xs text-muted-foreground uppercase font-mono mt-1">Aggressor</div>
                  </div>
                  
                  <div className="px-4 flex flex-col items-center">
                    <div className="text-2xl font-bold font-mono tracking-tighter">
                      <span className="text-accent">{war.attackerScore || 0}</span>
                      <span className="text-muted-foreground mx-2">-</span>
                      <span className="text-primary">{war.defenderScore || 0}</span>
                    </div>
                    <Badge variant="outline" className="mt-2 text-[10px] uppercase font-mono border-destructive text-destructive rounded-none">
                      Active
                    </Badge>
                  </div>

                  <div className="flex-1 text-center">
                    <div className="w-12 h-12 mx-auto mb-2 bg-background border border-border flex items-center justify-center">
                      <ShieldAlert className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="font-bold text-sm truncate px-2">{war.defenderName}</div>
                    <div className="text-xs text-muted-foreground uppercase font-mono mt-1">Defender</div>
                  </div>
                </div>

                {/* Footer stats */}
                <div className="bg-sidebar/50 border-t border-border p-2 px-4 flex justify-between items-center text-xs font-mono text-muted-foreground">
                  <div>Started: {format(new Date(war.startedAt), 'MMM dd, HH:mm')}</div>
                  <div className="flex items-center gap-1 text-secondary">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                    {war.hexesAtStake || 0} Hexes at Stake
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
           <div className="text-center p-12 border border-dashed border-border text-muted-foreground uppercase tracking-widest font-mono text-sm">
            All sectors secure. No active wars.
          </div>
        )}
      </div>
    </div>
  );
}

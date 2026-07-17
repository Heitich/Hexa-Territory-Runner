import { useParams } from "wouter";
import { useGetGuild, useJoinGuild } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Users, Map, Swords, ChevronRight, ShieldAlert, Crosshair } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function GuildDetail() {
  const { id } = useParams();
  const guildId = parseInt(id || "0", 10);
  const playerId = 1; // Demo player
  const { toast } = useToast();

  const { data: guild, isLoading } = useGetGuild(guildId, { 
    query: { enabled: !!guildId, queryKey: ['guild', guildId] } 
  });
  
  const joinMutation = useJoinGuild();

  const handleJoin = () => {
    joinMutation.mutate({ id: guildId, data: { playerId } }, {
      onSuccess: () => {
        toast({ title: "Enlistment successful", description: `You have joined ${guild?.name}.` });
      },
      onError: (err) => {
        toast({ title: "Enlistment failed", description: "Could not join faction.", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-4 space-y-4"><Skeleton className="h-64 w-full" /><Skeleton className="h-32 w-full" /></div>;
  }

  if (!guild) {
    return <div className="p-4 text-center">Faction not found.</div>;
  }

  return (
    <div className="pb-20 bg-background min-h-screen">
      {/* Hero Banner */}
      <div className="relative h-64 border-b border-border bg-sidebar overflow-hidden">
        <div className="absolute inset-0 opacity-20 flex items-center justify-center">
          {guild.emblem ? (
            <img src={guild.emblem} alt="Emblem" className="w-full h-full object-cover blur-sm" />
          ) : (
            <ShieldAlert className="w-64 h-64 text-primary" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        
        <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end gap-4">
          <div className="w-20 h-20 bg-background border-2 border-primary flex items-center justify-center z-10 flex-shrink-0">
            {guild.emblem ? (
              <img src={guild.emblem} alt="Emblem" className="w-full h-full object-cover mix-blend-luminosity" />
            ) : (
              <ShieldAlert className="w-10 h-10 text-primary" />
            )}
          </div>
          <div className="flex-1 pb-1">
            <div className="text-sm font-mono text-primary font-bold">[{guild.tag}]</div>
            <h1 className="text-3xl font-bold uppercase leading-tight">{guild.name}</h1>
            <div className="text-xs font-mono text-muted-foreground uppercase flex items-center gap-2 mt-1">
              <span>{guild.region}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>Rank {guild.rank}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6 -mt-2 relative z-20">
        {/* Action Bar */}
        <div className="flex gap-2">
          <Button 
            onClick={handleJoin} 
            disabled={joinMutation.isPending || !guild.isRecruiting} 
            className="flex-1 font-mono uppercase tracking-widest rounded-none border-primary bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground transition-all"
            variant="outline"
          >
            {guild.isRecruiting ? 'Enlist' : 'Closed'}
          </Button>
          <Button variant="outline" className="w-12 px-0 rounded-none border-border">
            <Crosshair className="w-5 h-5 text-muted-foreground" />
          </Button>
        </div>

        {/* Description */}
        {guild.description && (
          <div className="text-sm text-muted-foreground border-l-2 border-primary pl-4 py-1 italic">
            "{guild.description}"
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4 flex items-center gap-3">
              <Users className="w-8 h-8 text-primary" />
              <div>
                <div className="text-2xl font-bold">{guild.memberCount}</div>
                <div className="text-[10px] uppercase font-mono text-muted-foreground">Operatives</div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border rounded-none">
            <CardContent className="p-4 flex items-center gap-3">
              <Map className="w-8 h-8 text-secondary" />
              <div>
                <div className="text-2xl font-bold">{guild.hexesOwned}</div>
                <div className="text-[10px] uppercase font-mono text-muted-foreground">Territories</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Roster Preview */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Active Roster</h2>
            <Button variant="ghost" size="sm" className="h-8 text-xs font-mono text-primary px-2">View All <ChevronRight className="w-3 h-3 ml-1" /></Button>
          </div>
          <div className="space-y-2">
            {guild.members?.slice(0, 5).map(member => (
              <div key={member.id} className="flex items-center justify-between bg-sidebar border border-border p-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-background border border-border flex items-center justify-center">
                    <span className="text-xs font-mono font-bold text-muted-foreground">{member.username.substring(0,2).toUpperCase()}</span>
                  </div>
                  <div>
                    <div className="font-medium text-sm">{member.username}</div>
                    <div className="text-[10px] font-mono text-primary uppercase">{member.role}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold">{member.contributionXp} XP</div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase">Contributed</div>
                </div>
              </div>
            ))}
            {(!guild.members || guild.members.length === 0) && (
              <div className="text-center p-4 border border-dashed border-border text-xs text-muted-foreground font-mono uppercase">Classified</div>
            )}
          </div>
        </div>

        {/* Active Wars Preview */}
        <div className="space-y-3">
          <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-widest">Ongoing Conflicts</h2>
          <div className="space-y-2">
            {guild.activeWars?.slice(0, 3).map(war => (
              <div key={war.id} className="bg-card border-l-4 border-l-destructive border-t border-b border-r border-border p-3">
                <div className="flex justify-between items-center mb-2">
                  <div className="text-xs font-mono text-destructive uppercase">War #{war.id}</div>
                  <div className="text-[10px] text-muted-foreground font-mono">{format(new Date(war.startedAt), 'MMM dd')}</div>
                </div>
                <div className="flex items-center justify-between">
                  <div className={`font-bold ${war.attackerGuildId === guildId ? 'text-primary' : ''}`}>{war.attackerName}</div>
                  <Swords className="w-4 h-4 mx-2 text-muted-foreground" />
                  <div className={`font-bold ${war.defenderGuildId === guildId ? 'text-primary' : ''}`}>{war.defenderName}</div>
                </div>
              </div>
            ))}
            {(!guild.activeWars || guild.activeWars.length === 0) && (
              <div className="text-center p-4 border border-dashed border-border text-xs text-muted-foreground font-mono uppercase">No active conflicts</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

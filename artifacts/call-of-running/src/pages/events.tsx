import { useListEvents, useJoinEvent } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Medal, Clock, Target } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Events() {
  const { data: events, isLoading, refetch } = useListEvents({ status: "active" });
  const joinMutation = useJoinEvent();
  const { toast } = useToast();
  const playerId = 1;

  const handleJoin = (eventId: number) => {
    joinMutation.mutate({ id: eventId, data: { playerId } }, {
      onSuccess: () => {
        toast({ title: "Joined Directive", description: "You have enlisted in the event." });
        refetch();
      }
    });
  };

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-primary uppercase">Directives</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Global Events</p>
      </header>

      <div className="space-y-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-64 w-full rounded-none" />)
        ) : events && events.length > 0 ? (
          events.map(event => (
            <Card key={event.id} className="bg-card border-border rounded-none overflow-hidden relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="h-32 bg-sidebar border-b border-border relative overflow-hidden flex items-center justify-center">
                {event.bannerUrl ? (
                  <img src={event.bannerUrl} alt={event.name} className="w-full h-full object-cover opacity-50 mix-blend-luminosity" />
                ) : (
                  <Target className="w-16 h-16 text-primary/20" />
                )}
                <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] font-mono font-bold uppercase px-2 py-1 flex items-center gap-1">
                  <Medal className="w-3 h-3" /> {event.type.replace('_', ' ')}
                </div>
                {event.bonusMultiplier && (
                  <div className="absolute top-2 right-2 bg-accent text-accent-foreground text-[10px] font-mono font-bold uppercase px-2 py-1">
                    {event.bonusMultiplier}x Bonus
                  </div>
                )}
              </div>

              <CardContent className="p-4 relative z-10">
                <h3 className="font-bold text-lg uppercase mb-1">{event.name}</h3>
                <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{event.description}</p>
                
                <div className="flex justify-between items-center text-xs font-mono text-muted-foreground mb-4 bg-sidebar p-2 border border-border">
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {format(new Date(event.endAt), 'MMM dd')}</div>
                  <div className="flex items-center gap-1"><Target className="w-3 h-3" /> {event.participantCount} Active</div>
                </div>

                <Button 
                  onClick={() => handleJoin(event.id)} 
                  disabled={joinMutation.isPending}
                  className="w-full rounded-none border-primary font-mono uppercase tracking-widest bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground" 
                  variant="outline"
                >
                  Join Directive
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center p-12 border border-dashed border-border text-muted-foreground uppercase tracking-widest font-mono text-sm">
            No active directives.
          </div>
        )}
      </div>
    </div>
  );
}

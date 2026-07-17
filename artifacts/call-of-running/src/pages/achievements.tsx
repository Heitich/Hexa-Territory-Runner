import { useListAchievements, useGetPlayerAchievements } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Lock, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

export default function Achievements() {
  const playerId = 1;
  const { data: achievements, isLoading: isLoadingAll } = useListAchievements();
  const { data: playerAchievements, isLoading: isLoadingPlayer } = useGetPlayerAchievements(playerId);

  const unlockedIds = new Set(playerAchievements?.map(a => a.achievementId) || []);

  if (isLoadingAll || isLoadingPlayer) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-12 w-48" />
        <div className="grid grid-cols-1 gap-4">
          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 pb-20 bg-background min-h-screen">
      <header>
        <h1 className="text-3xl font-mono font-bold tracking-tighter text-yellow-500 uppercase">Honors</h1>
        <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Service Medals</p>
      </header>

      <div className="flex items-center gap-4 bg-sidebar border border-border p-4 mb-6">
        <div className="w-12 h-12 rounded-full border-2 border-yellow-500 flex items-center justify-center bg-yellow-500/10 text-yellow-500">
          <Trophy className="w-6 h-6" />
        </div>
        <div>
          <div className="text-2xl font-bold font-mono">
            {playerAchievements?.length || 0} <span className="text-muted-foreground text-sm">/ {achievements?.length || 0}</span>
          </div>
          <div className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Medals Secured</div>
        </div>
      </div>

      <div className="space-y-3">
        {achievements?.map(achievement => {
          const isUnlocked = unlockedIds.has(achievement.id);
          const unlockedData = playerAchievements?.find(a => a.achievementId === achievement.id);
          
          return (
            <Card key={achievement.id} className={`border-border rounded-none ${isUnlocked ? 'bg-card' : 'bg-sidebar/50 opacity-60'}`}>
              <CardContent className="p-4 flex gap-4 items-center">
                <div className={`w-14 h-14 flex items-center justify-center border ${
                  isUnlocked ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-500' : 'border-border bg-background text-muted-foreground'
                }`}>
                  {isUnlocked ? <Trophy className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <div className="font-bold text-sm truncate uppercase">{achievement.name}</div>
                    {isUnlocked && <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />}
                  </div>
                  
                  <div className="text-xs text-muted-foreground line-clamp-2 mb-2">
                    {achievement.description}
                  </div>
                  
                  <div className="flex justify-between items-center text-[10px] font-mono uppercase">
                    <span className={`px-1.5 py-0.5 border ${
                      achievement.rarity === 'legendary' ? 'text-yellow-500 border-yellow-500/30' :
                      achievement.rarity === 'epic' ? 'text-purple-500 border-purple-500/30' :
                      achievement.rarity === 'rare' ? 'text-blue-500 border-blue-500/30' :
                      'text-muted-foreground border-border'
                    }`}>
                      {achievement.rarity}
                    </span>
                    
                    {isUnlocked && unlockedData ? (
                      <span className="text-primary">{format(new Date(unlockedData.unlockedAt), 'MMM dd, yyyy')}</span>
                    ) : (
                      <span className="text-muted-foreground">+{achievement.xpReward} XP</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

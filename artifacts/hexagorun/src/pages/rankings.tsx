import {
  useGetWeeklyRankings,
  useGetMonthlyRankings,
  type GetWeeklyRankingsQueryResult,
} from "@workspace/api-client-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Hexagon } from "lucide-react";
import { formatDistance, formatDuration } from "@/lib/format";
import { motion } from "framer-motion";

type RankEntry = GetWeeklyRankingsQueryResult[number];

function RankList({ data, loading }: { data: GetWeeklyRankingsQueryResult | undefined; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-16">
        <Trophy size={40} className="text-muted-foreground mx-auto mb-3" />
        <p className="text-foreground font-bold">No rankings yet</p>
        <p className="text-muted-foreground text-sm mt-1">Complete a run to appear here!</p>
      </div>
    );
  }

  const rankIcon = (rank: number) => {
    if (rank === 1) return <Trophy size={18} className="text-yellow-400" />;
    if (rank === 2) return <Medal size={18} className="text-gray-300" />;
    if (rank === 3) return <Medal size={18} className="text-amber-600" />;
    return <span className="text-sm font-bold text-muted-foreground w-[18px] text-center">#{rank}</span>;
  };

  return (
    <div className="space-y-3">
      {data.map((entry: RankEntry, i: number) => (
        <motion.div
          key={entry.user_id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.06 }}
        >
          <Card className={`rounded-2xl border-border/50 ${entry.rank <= 3 ? "bg-primary/5 border-primary/20" : "bg-card"}`} data-testid={`card-rank-${entry.rank}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-8 flex items-center justify-center">{rankIcon(entry.rank)}</div>
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-foreground text-sm">
                  {entry.display_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-foreground">{entry.display_name}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <p className="text-xs text-muted-foreground">{entry.total_runs} runs</p>
                    <p className="text-xs text-muted-foreground">{formatDuration(entry.total_time_seconds)}</p>
                    {entry.hexagons_captured > 0 && (
                      <div className="flex items-center gap-0.5">
                        <Hexagon size={10} className="text-primary" />
                        <p className="text-xs text-primary font-medium">{entry.hexagons_captured}</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-foreground text-lg">{formatDistance(entry.total_distance_km)}</p>
                  <p className="text-xs text-muted-foreground">km</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

export default function RankingsPage() {
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyRankings();
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlyRankings();

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6">
        <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Global</p>
        <h1 className="text-3xl font-black text-foreground mt-1">Rankings</h1>
      </div>

      <div className="px-5">
        <Tabs defaultValue="weekly">
          <TabsList className="w-full rounded-xl mb-4 bg-card border border-border">
            <TabsTrigger value="weekly" className="flex-1 rounded-lg" data-testid="tab-weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="flex-1 rounded-lg" data-testid="tab-monthly">Monthly</TabsTrigger>
          </TabsList>
          <TabsContent value="weekly">
            <RankList data={weekly} loading={weeklyLoading} />
          </TabsContent>
          <TabsContent value="monthly">
            <RankList data={monthly} loading={monthlyLoading} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

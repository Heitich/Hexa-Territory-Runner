import { useListRuns, getListRunsQueryKey, useDeleteRun } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Trash2, Hexagon, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPace, formatDuration, formatDistance, formatRelativeDate } from "@/lib/format";
import { motion } from "framer-motion";

export default function HistoryPage() {
  const { data: runs, isLoading } = useListRuns(
    { limit: 50, offset: 0 },
    { query: { queryKey: getListRunsQueryKey({ limit: 50, offset: 0 }) } }
  );
  const deleteRun = useDeleteRun();
  const queryClient = useQueryClient();

  function handleDelete(id: number, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    deleteRun.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRunsQueryKey() });
      },
    });
  }

  const completed = runs?.filter(r => r.status === "completed") ?? [];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6">
        <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Your</p>
        <h1 className="text-3xl font-black text-foreground mt-1">History</h1>
      </div>

      <div className="px-5">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        ) : completed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-5xl mb-4">🏃</p>
            <p className="text-foreground font-bold text-lg">No runs yet</p>
            <p className="text-muted-foreground text-sm mt-2">Start your first run to see your history here.</p>
            <Link href="/run">
              <button className="mt-6 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm active:scale-95 transition-transform">
                Start a Run
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((run, i) => (
              <motion.div
                key={run.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Link href={`/history/${run.id}`}>
                  <Card className="rounded-2xl border-border/50 bg-card active:opacity-80 transition-opacity" data-testid={`card-run-${run.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-muted-foreground font-medium">
                              {formatRelativeDate(run.started_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="text-xl font-black text-foreground">{formatDistance(run.distance_km)} <span className="text-sm font-medium text-muted-foreground">km</span></p>
                            </div>
                            <div className="h-8 w-px bg-border" />
                            <div>
                              <p className="text-sm font-semibold text-foreground">{formatDuration(run.duration_seconds)}</p>
                              <p className="text-xs text-muted-foreground">duration</p>
                            </div>
                            <div className="h-8 w-px bg-border" />
                            <div>
                              <p className="text-sm font-semibold text-foreground">{formatPace(run.avg_pace_seconds_per_km)}</p>
                              <p className="text-xs text-muted-foreground">min/km</p>
                            </div>
                          </div>
                          {run.hexagons_captured > 0 && (
                            <div className="flex items-center gap-1 mt-2">
                              <Hexagon size={12} className="text-primary" />
                              <span className="text-xs text-primary font-medium">{run.hexagons_captured} hexagons</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            data-testid={`button-delete-run-${run.id}`}
                            onClick={(e) => handleDelete(run.id, e)}
                            className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                          <ChevronRight size={16} className="text-muted-foreground" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { useListRuns, getListRunsQueryKey, useDeleteRun } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Trash2, Hexagon, ChevronRight, Radio } from "lucide-react";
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
    e.preventDefault(); e.stopPropagation();
    deleteRun.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRunsQueryKey() }) });
  }

  const completed = runs?.filter(r => r.status === "completed") ?? [];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6">
        <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">Suas</p>
        <h1 className="font-display text-3xl font-black text-foreground">Corridas</h1>
      </div>

      <div className="px-5">
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        ) : completed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Radio size={28} className="text-primary" />
            </div>
            <p className="font-display font-bold text-base text-foreground">Nenhuma corrida ainda</p>
            <p className="font-display text-xs text-muted-foreground mt-2 mb-6 uppercase tracking-wide">Inicie sua primeira corrida!</p>
            <Link href="/run">
              <button className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-display text-xs uppercase tracking-widest font-bold glow-primary-sm">
                Correr Agora
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((run, i) => (
              <motion.div key={run.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link href={`/history/${run.id}`}>
                  <div className="game-card rounded-2xl p-4 active:opacity-80 transition-opacity">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
                          {formatRelativeDate(run.started_at)}
                        </p>
                        <div className="flex items-center gap-3">
                          <p className="font-display text-2xl font-black text-foreground">{formatDistance(run.distance_km)}<span className="text-sm font-medium text-muted-foreground"> km</span></p>
                          <div className="h-8 w-px bg-border" />
                          <div>
                            <p className="font-display text-sm font-bold text-foreground">{formatDuration(run.duration_seconds)}</p>
                            <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">tempo</p>
                          </div>
                          <div className="h-8 w-px bg-border" />
                          <div>
                            <p className="font-display text-sm font-bold text-foreground">{formatPace(run.avg_pace_seconds_per_km)}</p>
                            <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">pace</p>
                          </div>
                        </div>
                        {run.hexagons_captured > 0 && (
                          <div className="flex items-center gap-1 mt-2">
                            <Hexagon size={11} className="text-primary" />
                            <span className="font-display text-[10px] text-primary font-bold">{run.hexagons_captured} hexágonos</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={(e) => handleDelete(run.id, e)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
                          <Trash2 size={15} />
                        </button>
                        <ChevronRight size={15} className="text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

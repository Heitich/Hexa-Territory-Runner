import { useGetRunSummary, useGetWeeklyStats, useListRuns, getListRunsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Play, Flame, Trophy, Hexagon, TrendingUp, Clock, MapPin, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPace, formatDuration, formatDistance, formatRelativeDate } from "@/lib/format";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { motion } from "framer-motion";
import { format } from "date-fns";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.4 } }),
};

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetRunSummary();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyStats();
  const { data: runs, isLoading: runsLoading } = useListRuns(
    { limit: 5, offset: 0 },
    { query: { queryKey: getListRunsQueryKey({ limit: 5, offset: 0 }) } }
  );

  const weeklyData = weekly?.slice(-6).map(w => ({
    label: format(new Date(w.week_start), "MMM d"),
    km: Math.round(w.distance_km * 10) / 10,
    runs: w.runs,
  })) ?? [];

  return (
    <div className="flex flex-col min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="px-5 pt-12 pb-6">
        <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
          <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Welcome back</p>
          <h1 className="text-3xl font-black text-foreground mt-1">HexaGoRun</h1>
        </motion.div>
      </div>

      {/* Start Run Button */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp} className="px-5 mb-6">
        <Link href="/run">
          <button
            data-testid="button-start-run"
            className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground rounded-2xl py-5 font-bold text-lg shadow-lg shadow-primary/30 active:scale-[0.97] transition-transform"
          >
            <Play size={24} strokeWidth={3} className="ml-1" />
            Start Run
          </button>
        </Link>
      </motion.div>

      {/* Stats Grid */}
      <div className="px-5 mb-6">
        <div className="grid grid-cols-2 gap-3">
          {summaryLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))
          ) : (
            <>
              <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
                <Card className="rounded-2xl border-border/50 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={16} className="text-primary" />
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total km</span>
                    </div>
                    <p className="text-3xl font-black text-foreground" data-testid="text-total-distance">
                      {formatDistance(summary?.total_distance_km)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{summary?.total_runs ?? 0} runs</p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp}>
                <Card className="rounded-2xl border-border/50 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Flame size={16} className="text-orange-500" />
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Streak</span>
                    </div>
                    <p className="text-3xl font-black text-foreground" data-testid="text-streak">
                      {summary?.current_streak_days ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">days in a row</p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
                <Card className="rounded-2xl border-border/50 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Hexagon size={16} className="text-primary" />
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Hexagons</span>
                    </div>
                    <p className="text-3xl font-black text-foreground" data-testid="text-hexagons">
                      {summary?.total_runs !== undefined ? (summary.total_runs * 0) + (summary?.this_week_runs ?? 0) : 0}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">territory owned</p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
                <Card className="rounded-2xl border-border/50 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap size={16} className="text-yellow-500" />
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Best pace</span>
                    </div>
                    <p className="text-3xl font-black text-foreground" data-testid="text-best-pace">
                      {formatPace(summary?.best_pace_seconds_per_km)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">min/km</p>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          )}
        </div>
      </div>

      {/* This Week */}
      <motion.div initial="hidden" animate="visible" custom={6} variants={fadeUp} className="px-5 mb-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">This Week</h2>
        <Card className="rounded-2xl border-border/50 bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-2xl font-black text-foreground">
                  {formatDistance(summary?.this_week_distance_km)} <span className="text-base font-medium text-muted-foreground">km</span>
                </p>
                <p className="text-xs text-muted-foreground">{summary?.this_week_runs ?? 0} runs this week</p>
              </div>
            </div>
            {weeklyLoading ? (
              <Skeleton className="h-32" />
            ) : (
              <ResponsiveContainer width="100%" height={100}>
                <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="bg-popover border border-border rounded-lg px-2 py-1 text-xs text-foreground">
                          {payload[0].value} km
                        </div>
                      ) : null
                    }
                  />
                  <Bar dataKey="km" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Runs */}
      <motion.div initial="hidden" animate="visible" custom={7} variants={fadeUp} className="px-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">Recent Runs</h2>
          <Link href="/history" className="text-xs text-primary font-medium">View all</Link>
        </div>

        {runsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        ) : runs?.length === 0 ? (
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground text-sm">No runs yet. Start your first one!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {runs?.filter(r => r.status === "completed").slice(0, 5).map((run) => (
              <Link key={run.id} href={`/history/${run.id}`}>
                <Card className="rounded-2xl border-border/50 bg-card active:opacity-80 transition-opacity" data-testid={`card-run-${run.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-foreground text-base">{formatDistance(run.distance_km)} km</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatRelativeDate(run.started_at)} &middot; {formatDuration(run.duration_seconds)}
                        </p>
                      </div>
                      <div className="text-right">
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
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

import { useState } from "react";
import {
  useListGoals,
  useCreateGoal,
  useDeleteGoal,
  getListGoalsQueryKey,
  type ListGoalsQueryResult,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, CheckCircle2, Target, TrendingUp, Clock, Hexagon, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

type GoalItem = ListGoalsQueryResult[number];

const goalIcons: Record<string, React.ElementType> = {
  distance: TrendingUp,
  runs: Target,
  time: Clock,
  hexagons: Hexagon,
  streak: Flame,
};

const goalColors: Record<string, string> = {
  distance: "text-primary",
  runs: "text-blue-500",
  time: "text-purple-500",
  hexagons: "text-primary",
  streak: "text-orange-500",
};

function GoalCard({ goal, onDelete }: { goal: GoalItem; onDelete: (id: number) => void }) {
  const progress = Math.min((goal.current_value / goal.target_value) * 100, 100);
  const Icon = goalIcons[goal.type] ?? Target;
  const color = goalColors[goal.type] ?? "text-primary";
  const isComplete = goal.status === "completed" || progress >= 100;

  return (
    <Card className={`rounded-2xl border-border/50 bg-card ${isComplete ? "opacity-70" : ""}`} data-testid={`card-goal-${goal.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
            {isComplete ? <CheckCircle2 size={20} className="text-primary" /> : <Icon size={20} className={color} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-foreground text-sm leading-snug">{goal.title}</p>
              <button
                data-testid={`button-delete-goal-${goal.id}`}
                onClick={() => onDelete(goal.id)}
                className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0 p-0.5"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 capitalize">{goal.period} &middot; {goal.type}</p>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-muted-foreground">
                  {goal.current_value} / {goal.target_value} {goal.unit}
                </span>
                <span className="text-xs font-semibold text-foreground">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const GOAL_TYPES = [
  { value: "distance", label: "Distance (km)" },
  { value: "runs", label: "Number of Runs" },
  { value: "time", label: "Time (minutes)" },
  { value: "hexagons", label: "Hexagons" },
  { value: "streak", label: "Running Streak (days)" },
];

const GOAL_PERIODS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "custom", label: "Custom" },
];

const DEFAULT_UNITS: Record<string, string> = {
  distance: "km",
  runs: "runs",
  time: "minutes",
  hexagons: "hexagons",
  streak: "days",
};

export default function GoalsPage() {
  const { data: goals, isLoading } = useListGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "distance", period: "weekly", target: "", title: "" });

  function handleDelete(id: number) {
    deleteGoal.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() }),
    });
  }

  function handleCreate() {
    if (!form.title || !form.target) return;
    createGoal.mutate(
      {
        data: {
          type: form.type as "distance" | "runs" | "time" | "hexagons" | "streak",
          period: form.period as "daily" | "weekly" | "monthly" | "custom",
          target_value: parseFloat(form.target),
          unit: DEFAULT_UNITS[form.type] ?? "units",
          title: form.title,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
          setOpen(false);
          setForm({ type: "distance", period: "weekly", target: "", title: "" });
        },
      }
    );
  }

  const activeGoals = goals?.filter((g) => g.status === "active") ?? [];
  const completedGoals = goals?.filter((g) => g.status !== "active") ?? [];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-6 flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Your</p>
          <h1 className="text-3xl font-black text-foreground mt-1">Goals</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button data-testid="button-add-goal" className="mt-4 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30 active:scale-95 transition-transform">
              <Plus size={20} />
            </button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl mx-4">
            <DialogHeader>
              <DialogTitle>New Goal</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">Goal Name</Label>
                <Input
                  data-testid="input-goal-title"
                  placeholder="e.g. Run 30km this week"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">Type</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger className="mt-1" data-testid="select-goal-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOAL_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">Period</Label>
                <Select value={form.period} onValueChange={v => setForm(f => ({ ...f, period: v }))}>
                  <SelectTrigger className="mt-1" data-testid="select-goal-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOAL_PERIODS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">Target ({DEFAULT_UNITS[form.type]})</Label>
                <Input
                  data-testid="input-goal-target"
                  type="number"
                  placeholder="e.g. 30"
                  value={form.target}
                  onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <Button
                data-testid="button-create-goal"
                onClick={handleCreate}
                disabled={createGoal.isPending}
                className="w-full"
              >
                {createGoal.isPending ? "Creating..." : "Create Goal"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-5">
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        ) : activeGoals.length === 0 && completedGoals.length === 0 ? (
          <div className="text-center py-16">
            <Target size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-foreground font-bold">No goals yet</p>
            <p className="text-muted-foreground text-sm mt-1 mb-4">Set your first goal to stay motivated!</p>
          </div>
        ) : (
          <>
            {activeGoals.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">Active</h2>
                <div className="space-y-3 mb-6">
                  {activeGoals.map((goal, i) => (
                    <motion.div key={goal.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <GoalCard goal={goal} onDelete={handleDelete} />
                    </motion.div>
                  ))}
                </div>
              </>
            )}
            {completedGoals.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">Completed</h2>
                <div className="space-y-3">
                  {completedGoals.map((goal, i) => (
                    <motion.div key={goal.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <GoalCard goal={goal} onDelete={handleDelete} />
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

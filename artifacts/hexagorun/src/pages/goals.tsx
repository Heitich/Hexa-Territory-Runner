import { useState } from "react";
import { useListGoals, useCreateGoal, useDeleteGoal, getListGoalsQueryKey, type ListGoalsQueryResult } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, CheckCircle2, Target, TrendingUp, Clock, Hexagon, Flame, Zap, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";

type GoalItem = ListGoalsQueryResult[number];

const goalIcons: Record<string, React.ElementType> = {
  distance: TrendingUp, runs: Target, time: Clock, hexagons: Hexagon, streak: Flame,
};
const goalColors: Record<string, string> = {
  distance: "text-primary bg-primary/15", runs: "text-blue-400 bg-blue-400/15",
  time: "text-purple-400 bg-purple-400/15", hexagons: "text-primary bg-primary/15",
  streak: "text-orange-400 bg-orange-400/15",
};
const goalUnits: Record<string, string> = {
  distance: "km", runs: "corridas", time: "horas", hexagons: "hexágonos", streak: "dias",
};
const goalTypeLabels: Record<string, string> = {
  distance: "Distância", runs: "Corridas", time: "Tempo", hexagons: "Hexágonos", streak: "Sequência",
};
const XP_REWARD = 200;

function GoalCard({ goal, onDelete }: { goal: GoalItem; onDelete: () => void }) {
  const Icon = goalIcons[goal.type] ?? Target;
  const colorClass = goalColors[goal.type] ?? "text-primary bg-primary/15";
  const pct = goal.target_value > 0 ? Math.min(100, (goal.current_value / goal.target_value) * 100) : 0;
  const done = goal.status === "completed";

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className={`game-card rounded-2xl p-4 relative overflow-hidden ${done ? "border-primary/30" : "border-border/50"}`}>
      {done && <div className="absolute inset-0 bg-primary/5 pointer-events-none" />}

      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
          {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <p className={`font-display font-bold text-sm ${done ? "text-primary" : "text-foreground"}`}>{goal.title}</p>
            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
              {done && (
                <div className="flex items-center gap-0.5">
                  <Zap size={10} className="text-accent" />
                  <span className="font-display text-[10px] font-bold text-accent">+{XP_REWARD}</span>
                </div>
              )}
              <button onClick={onDelete} className="text-muted-foreground hover:text-destructive transition-colors p-1">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          <p className="font-display text-xs text-muted-foreground mt-0.5 uppercase tracking-wide">
            {goalTypeLabels[goal.type]} · {goal.period}
          </p>
        </div>
      </div>

      <div className="xp-bar h-2 mb-2" style={done ? { background: "hsl(182 100% 40% / 0.2)" } : {}}>
        <div
          className="xp-bar-fill"
          style={{
            width: `${pct}%`,
            background: done
              ? "linear-gradient(90deg, hsl(182,100%,35%), hsl(182,100%,55%))"
              : "linear-gradient(90deg, hsl(182,100%,25%), hsl(182,100%,45%))",
          }}
        />
      </div>
      <div className="flex justify-between items-center">
        <span className="font-display text-[10px] text-muted-foreground">{goal.current_value} / {goal.target_value} {goalUnits[goal.type]}</span>
        <span className={`font-display text-[10px] font-bold ${done ? "text-primary" : "text-muted-foreground"}`}>{Math.round(pct)}%</span>
      </div>
    </motion.div>
  );
}

export default function GoalsPage() {
  const { data: goals, isLoading } = useListGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "distance", period: "weekly", target: "", title: "" });

  function handleDelete(id: number) {
    deleteGoal.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() }) });
  }

  function handleCreate() {
    const unit = goalUnits[form.type];
    const title = form.title || `${goalTypeLabels[form.type]} · ${form.target} ${unit}`;
    createGoal.mutate({
      data: {
        type: form.type as GoalItem["type"],
        period: form.period as GoalItem["period"],
        target_value: parseFloat(form.target),
        unit,
        title,
      },
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
        setOpen(false);
        setForm({ type: "distance", period: "weekly", target: "", title: "" });
      },
    });
  }

  const active = goals?.filter(g => g.status === "active") ?? [];
  const completed = goals?.filter(g => g.status === "completed") ?? [];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-4 flex items-center justify-between">
        <div>
          <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">Suas</p>
          <h1 className="font-display text-3xl font-black text-foreground">Metas</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground glow-primary-sm">
              <Plus size={20} strokeWidth={2.5} />
            </button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border/60 rounded-3xl mx-4">
            <DialogHeader>
              <DialogTitle className="font-display font-black text-foreground">Nova Meta</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">Tipo</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger className="bg-muted border-border font-display text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(goalTypeLabels).map(([v, l]) => (
                      <SelectItem key={v} value={v} className="font-display text-sm">{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">Período</Label>
                <Select value={form.period} onValueChange={v => setForm(f => ({ ...f, period: v }))}>
                  <SelectTrigger className="bg-muted border-border font-display text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[["daily","Diário"],["weekly","Semanal"],["monthly","Mensal"],["custom","Personalizado"]].map(([v,l]) => (
                      <SelectItem key={v} value={v} className="font-display text-sm">{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">
                  Meta ({goalUnits[form.type]})
                </Label>
                <Input value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                  type="number" placeholder="Ex: 30" className="bg-muted border-border font-display text-sm" />
              </div>
              <div>
                <Label className="font-display text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">Título (opcional)</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Nome da meta..." className="bg-muted border-border font-display text-sm" />
              </div>
              <button
                onClick={handleCreate}
                disabled={!form.target || createGoal.isPending}
                className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-display text-sm uppercase tracking-widest font-bold disabled:opacity-50 glow-primary-sm"
              >
                {createGoal.isPending ? "Criando..." : "Criar Meta"}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-5 space-y-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
        ) : active.length === 0 && completed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Target size={28} className="text-primary" />
            </div>
            <p className="font-display font-bold text-base text-foreground">Sem metas ainda</p>
            <p className="font-display text-xs text-muted-foreground mt-1 uppercase tracking-wide">Crie sua primeira meta!</p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <>
                <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground pt-2 px-1">Ativas</p>
                <AnimatePresence>
                  {active.map(g => (
                    <GoalCard key={g.id} goal={g} onDelete={() => handleDelete(g.id)} />
                  ))}
                </AnimatePresence>
              </>
            )}
            {completed.length > 0 && (
              <>
                <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground pt-4 px-1">Concluídas</p>
                <AnimatePresence>
                  {completed.map(g => (
                    <GoalCard key={g.id} goal={g} onDelete={() => handleDelete(g.id)} />
                  ))}
                </AnimatePresence>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

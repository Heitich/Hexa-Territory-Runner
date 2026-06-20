import { useLocation } from "wouter";
import { Link } from "wouter";
import { Hexagon, Zap, TrendingUp, Clock, Share2, Home } from "lucide-react";
import { motion } from "framer-motion";
import { formatPace, formatDuration, formatDistance } from "@/lib/format";
import { getRank, getNextRank, xpProgress } from "@/lib/game";
import { useGetProfile } from "@workspace/api-client-react";

export default function RunSummaryPage() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split("?")[1] ?? "");

  const km = parseFloat(params.get("km") ?? "0");
  const secs = parseInt(params.get("secs") ?? "0", 10);
  const hexes = parseInt(params.get("hexes") ?? "0", 10);
  const xp = parseInt(params.get("xp") ?? "0", 10);

  const { data: profile } = useGetProfile();
  const totalXp = (profile?.xp ?? 0) + xp;
  const rank = getRank(totalXp);
  const nextRank = getNextRank(totalXp);
  const progress = xpProgress(totalXp);

  const pace = secs > 0 && km > 0 ? Math.round(secs / km) : null;

  const stats = [
    { label: "Distância",     value: `${formatDistance(km)} km`, icon: TrendingUp, color: "text-primary" },
    { label: "Tempo",         value: formatDuration(secs),        icon: Clock,       color: "text-blue-400" },
    { label: "Pace médio",    value: `${formatPace(pace)}/km`,    icon: TrendingUp,  color: "text-purple-400" },
    { label: "Hexágonos",     value: String(hexes),               icon: Hexagon,     color: "text-primary" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col px-5 pt-12 pb-8">
      {/* XP explosion header */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 12, stiffness: 200 }}
        className="text-center mb-8"
      >
        <p className="font-display text-sm uppercase tracking-widest text-muted-foreground mb-2">Corrida Concluída</p>
        <div className="relative inline-flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl" />
          <div className="relative flex items-center gap-3">
            <Zap size={28} className="text-accent text-glow-gold" />
            <span className="font-display text-6xl font-black text-accent text-glow-gold">+{xp}</span>
            <span className="font-display text-2xl font-bold text-muted-foreground mt-3">XP</span>
          </div>
        </div>
      </motion.div>

      {/* Rank progress */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="game-card rounded-2xl p-4 mb-4 relative overflow-hidden"
      >
        <div className="corner-decoration corner-tl" />
        <div className="corner-decoration corner-tr" />
        <div className="corner-decoration corner-bl" />
        <div className="corner-decoration corner-br" />

        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">Rank atual</p>
            <p className="font-display text-xl font-black text-primary text-glow">{rank.name}</p>
          </div>
          {nextRank && (
            <div className="text-right">
              <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">Próximo</p>
              <p className="font-display text-sm font-bold text-foreground">{nextRank.name}</p>
            </div>
          )}
        </div>

        <div className="xp-bar h-3 mb-2">
          <motion.div
            className="xp-bar-fill h-full"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ delay: 0.4, duration: 1.2, ease: "easeOut" }}
          />
        </div>
        <div className="flex justify-between">
          <span className="font-display text-xs text-primary font-bold">{totalXp.toLocaleString()} XP</span>
          {nextRank && <span className="font-display text-xs text-muted-foreground">{nextRank.minXp.toLocaleString()} XP</span>}
        </div>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08 }}
              className="game-card rounded-2xl p-4 relative"
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className={s.color} />
                <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</span>
              </div>
              <p className="font-display text-2xl font-black text-foreground">{s.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* XP breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="game-card rounded-2xl p-4 mb-6"
      >
        <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Pontuação detalhada</p>
        {[
          { label: `${hexes} hexágonos × 25`, value: hexes * 25 },
          { label: `${km.toFixed(1)} km × 50`, value: Math.floor(km * 50) },
          { label: "Bônus corrida completa", value: 100 },
        ].map(r => (
          <div key={r.label} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
            <span className="font-display text-xs text-muted-foreground">{r.label}</span>
            <span className="font-display text-sm font-bold text-accent">+{r.value}</span>
          </div>
        ))}
      </motion.div>

      {/* Actions */}
      <div className="flex gap-3 mt-auto">
        <Link href="/" className="flex-1">
          <button className="w-full flex items-center justify-center gap-2 bg-muted border border-border rounded-2xl py-4 font-display text-sm uppercase tracking-widest font-bold text-foreground">
            <Home size={16} />
            Base
          </button>
        </Link>
        <Link href="/history" className="flex-1">
          <button className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-2xl py-4 font-display text-sm uppercase tracking-widest font-bold glow-primary-sm">
            Ver histórico
          </button>
        </Link>
      </div>
    </div>
  );
}

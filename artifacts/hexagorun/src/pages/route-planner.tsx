import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Swords, Shield, Compass, Clock, Zap, Play, ChevronRight } from "lucide-react";
import { ROUTE_MODES, type RouteMode } from "@/lib/game";

const KM_OPTIONS = [3, 5, 10, 15, 21];

const PACE_EST = 360; // 6:00 min/km estimate

function formatPaceStr(secs: number) {
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}

const MODE_ICONS = { conquer: Swords, defend: Shield, explore: Compass };

export default function RoutePlannerPage() {
  const [, setLocation] = useLocation();
  const [selectedKm, setSelectedKm] = useState(5);
  const [selectedMode, setSelectedMode] = useState<RouteMode>("conquer");

  const mode = ROUTE_MODES.find(m => m.id === selectedMode)!;
  const estSecs = Math.round(selectedKm * PACE_EST);
  const estXp = Math.round(selectedKm * 50 * mode.xpBonus + selectedKm * 8 * 25 * mode.xpBonus + 100);

  function handleStart() {
    setLocation("/run");
  }

  return (
    <div className="flex flex-col min-h-screen bg-background px-5 pt-12 pb-24">
      {/* Header */}
      <div className="mb-8">
        <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Planejamento</p>
        <h1 className="font-display text-3xl font-black text-foreground">Rota</h1>
      </div>

      {/* Distance selection */}
      <div className="mb-8">
        <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Distância</p>
        <div className="flex gap-2 flex-wrap">
          {KM_OPTIONS.map(km => (
            <motion.button
              key={km}
              whileTap={{ scale: 0.93 }}
              onClick={() => setSelectedKm(km)}
              className={`flex-1 min-w-[50px] py-3 rounded-xl font-display font-bold text-sm uppercase tracking-wide transition-all ${
                selectedKm === km
                  ? "bg-primary text-primary-foreground glow-primary-sm"
                  : "bg-muted border border-border text-muted-foreground"
              }`}
            >
              {km}km
            </motion.button>
          ))}
        </div>
      </div>

      {/* Mode selection */}
      <div className="mb-8">
        <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Modo</p>
        <div className="space-y-3">
          {ROUTE_MODES.map(m => {
            const Icon = MODE_ICONS[m.id as keyof typeof MODE_ICONS];
            const active = selectedMode === m.id;
            return (
              <motion.button
                key={m.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedMode(m.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${
                  active
                    ? "border-primary/50 bg-primary/10"
                    : "border-border bg-card hover:border-border/80"
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? "bg-primary/20" : "bg-muted"}`}>
                  <Icon size={20} className={active ? "text-primary" : "text-muted-foreground"} />
                </div>
                <div className="flex-1">
                  <p className={`font-display font-bold text-sm uppercase tracking-wide ${active ? "text-primary" : "text-foreground"}`}>{m.label}</p>
                  <p className="font-display text-xs text-muted-foreground mt-0.5">{m.desc}</p>
                </div>
                <div className="text-right">
                  <p className={`font-display text-xs font-bold ${active ? "text-accent" : "text-muted-foreground"}`}>×{m.xpBonus}</p>
                  <p className="font-display text-[9px] text-muted-foreground uppercase">XP Bônus</p>
                </div>
                {active && <ChevronRight size={16} className="text-primary" />}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Estimate card */}
      <motion.div
        layout
        className="game-card rounded-2xl p-5 mb-6 relative overflow-hidden"
      >
        <div className="corner-decoration corner-tl" />
        <div className="corner-decoration corner-br" />

        <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground mb-4">Estimativa</p>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
              <Clock size={18} className="text-primary" />
            </div>
            <p className="font-display text-xl font-black text-foreground">{formatPaceStr(estSecs)}</p>
            <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground mt-0.5">Duração</p>
          </div>
          <div className="text-center">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-2">
              <Zap size={18} className="text-accent" />
            </div>
            <p className="font-display text-xl font-black text-accent">+{estXp.toLocaleString()}</p>
            <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground mt-0.5">XP Ganho</p>
          </div>
          <div className="text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
              <span className="text-primary font-display font-bold text-sm">H3</span>
            </div>
            <p className="font-display text-xl font-black text-foreground">~{Math.round(selectedKm * 8)}</p>
            <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground mt-0.5">Hexágonos</p>
          </div>
        </div>
      </motion.div>

      {/* Start button */}
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={handleStart}
        className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground rounded-2xl py-5 font-display font-black text-base uppercase tracking-widest glow-primary"
      >
        <Play size={22} strokeWidth={3} className="ml-1" />
        Iniciar {selectedKm}km — {mode.label}
      </motion.button>
    </div>
  );
}

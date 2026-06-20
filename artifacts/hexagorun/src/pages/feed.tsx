import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Hexagon, Zap, Shield, Swords, TrendingUp, Target, Radio } from "lucide-react";
import { BASE_LAT, BASE_LNG, ACTIVITY_ICONS } from "@/lib/game";
import { latLngToCell } from "h3-js";

interface FeedEvent {
  id: number;
  type: string;
  title: string;
  description: string;
  xp: number;
  time: string;
  user: string;
  isMe: boolean;
}

// Generate a realistic fake feed
function generateFeed(): FeedEvent[] {
  const names = ["Rival_7", "Runner42", "SpeedKing", "TerrainX", "você", "você", "você", "Rival_3", "Runner99", "você"];
  const events: Omit<FeedEvent, "id" | "time" | "user" | "isMe">[] = [
    { type: "conquest",      title: "Hexágono conquistado",   description: "Centro de Urussanga capturado",        xp: 25 },
    { type: "run_complete",  title: "Corrida concluída",       description: "5.2km em 29:15 — pace 5:37",           xp: 360 },
    { type: "invasion",      title: "Invasão detectada!",      description: "Rival tentou tomar Rua XV hexágono",   xp: 0 },
    { type: "defense",       title: "Território defendido",    description: "Praça Central — 3 tentativas recusadas", xp: 75 },
    { type: "level_up",      title: "Nível alcançado!",        description: "Corredor → Velocista",                xp: 500 },
    { type: "conquest",      title: "Hexágono conquistado",   description: "Bairro Feliz capturado",               xp: 25 },
    { type: "run_complete",  title: "Corrida concluída",       description: "3.0km em 18:30 — pace 6:10",           xp: 225 },
    { type: "invasion",      title: "Invasão detectada!",      description: "Rival avança no setor norte",          xp: 0 },
    { type: "goal_complete", title: "Meta concluída!",         description: "30km semanais atingidos",              xp: 200 },
    { type: "conquest",      title: "Hexágono conquistado",   description: "Avenida principal expandida",          xp: 25 },
  ];

  const now = Date.now();
  return events.map((e, i) => {
    const userIdx = i % names.length;
    const user = names[userIdx];
    const mins = i * 14 + Math.round(Math.random() * 10);
    const t = now - mins * 60 * 1000;
    const date = new Date(t);
    const diffMin = Math.round((now - t) / 60000);
    const timeStr = diffMin < 60 ? `${diffMin}min` : `${Math.round(diffMin / 60)}h`;
    return { ...e, id: i + 1, time: timeStr, user, isMe: user === "você" };
  });
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  conquest: Hexagon,
  run_complete: Radio,
  invasion: Swords,
  defense: Shield,
  level_up: TrendingUp,
  goal_complete: Target,
};

const TYPE_COLORS: Record<string, string> = {
  conquest: "text-primary bg-primary/15",
  run_complete: "text-blue-400 bg-blue-400/15",
  invasion: "text-destructive bg-destructive/15",
  defense: "text-accent bg-accent/15",
  level_up: "text-purple-400 bg-purple-400/15",
  goal_complete: "text-emerald-400 bg-emerald-400/15",
};

export default function FeedPage() {
  const [feed] = useState<FeedEvent[]>(generateFeed);
  const [live, setLive] = useState(false);
  const [liveEvents, setLiveEvents] = useState<FeedEvent[]>([]);

  useEffect(() => {
    if (!live) return;
    const interval = setInterval(() => {
      setLiveEvents(prev => [{
        id: Date.now(),
        type: "invasion",
        title: "Invasão ao vivo!",
        description: `Rival_${Math.floor(Math.random() * 9) + 1} está avançando no setor`,
        xp: 0,
        time: "agora",
        user: `Rival_${Math.floor(Math.random() * 9) + 1}`,
        isMe: false,
      }, ...prev.slice(0, 2)]);
    }, 3000);
    return () => clearInterval(interval);
  }, [live]);

  const allEvents = [...liveEvents, ...feed];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-4 flex items-center justify-between">
        <div>
          <p className="font-display text-[11px] uppercase tracking-widest text-muted-foreground mb-0.5">Território</p>
          <h1 className="font-display text-3xl font-black text-foreground">Feed</h1>
        </div>
        <button
          onClick={() => setLive(v => !v)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full border font-display text-[10px] uppercase tracking-widest font-bold transition-all ${
            live ? "bg-destructive/20 border-destructive/50 text-destructive" : "bg-muted border-border text-muted-foreground"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${live ? "bg-destructive animate-pulse" : "bg-muted-foreground"}`} />
          {live ? "Ao vivo" : "Live"}
        </button>
      </div>

      {/* Live alert */}
      {liveEvents.length > 0 && (
        <div className="px-5 mb-3">
          <div className="bg-destructive/10 border border-destructive/30 rounded-2xl px-4 py-3 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-destructive animate-pulse flex-shrink-0" />
            <p className="font-display text-xs text-destructive font-bold">
              {liveEvents.length} invasão{liveEvents.length > 1 ? "ões" : ""} em andamento!
            </p>
          </div>
        </div>
      )}

      <div className="px-5 space-y-2">
        {allEvents.map((event, i) => {
          const Icon = TYPE_ICONS[event.type] ?? Hexagon;
          const colorClass = TYPE_COLORS[event.type] ?? "text-primary bg-primary/15";

          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i < 3 ? i * 0.06 : 0 }}
              className={`game-card rounded-2xl p-4 ${event.isMe ? "border-primary/20" : "border-border/50"}`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                  <Icon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-sm text-foreground leading-snug">{event.title}</p>
                      <p className="font-display text-xs text-muted-foreground mt-0.5 leading-snug">{event.description}</p>
                    </div>
                    {event.xp > 0 && (
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <Zap size={10} className="text-accent" />
                        <span className="font-display text-xs font-bold text-accent">+{event.xp}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold ${event.isMe ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      {event.user.slice(0, 1).toUpperCase()}
                    </div>
                    <span className={`font-display text-[10px] font-bold ${event.isMe ? "text-primary" : "text-muted-foreground"}`}>{event.user}</span>
                    <span className="font-display text-[10px] text-muted-foreground ml-auto">{event.time}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { MapContainer, TileLayer, Polyline, Polygon, CircleMarker, useMap } from "react-leaflet";
import { latLngToCell, cellToBoundary, gridDisk } from "h3-js";
import { useCreateRun, useUpdateRun, useCaptureHexagons, getListRunsQueryKey, getGetRunSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Square, Hexagon, Volume2, VolumeX, Navigation, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { HEX_COLORS, BASE_LAT, BASE_LNG, XP_HEX_CAPTURE, XP_PER_KM } from "@/lib/game";
import { formatPace, formatDuration, formatDistance } from "@/lib/format";

const RES = 10;

// Simulated route near Urussanga SC — 60 waypoints forming a loop
function buildSimRoute(startLat: number, startLng: number) {
  const pts: [number, number][] = [];
  const steps = 120;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = 0.0035;
    pts.push([
      startLat + r * Math.sin(t) + r * 0.3 * Math.sin(t * 3),
      startLng + r * 1.4 * Math.cos(t) + r * 0.2 * Math.cos(t * 2),
    ]);
  }
  return pts;
}

function MapFollow({ pos }: { pos: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.setView(pos, map.getZoom()); }, [pos, map]);
  return null;
}

const speak = (text: string) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "pt-BR"; u.rate = 0.95;
  window.speechSynthesis.speak(u);
};

const MOTIVATIONAL = [
  "Força! Continue assim!",
  "Você está conquistando território!",
  "Imparável! Mais um km!",
  "Hexágonos capturados! Siga em frente!",
  "Ritmo perfeito! Não pare!",
];

export default function ActiveRunPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<"idle" | "active" | "paused" | "done">("idle");
  const [runId, setRunId] = useState<number | null>(null);
  const [simIndex, setSimIndex] = useState(0);
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [capturedSet, setCapturedSet] = useState<Set<string>>(new Set());
  const [newlyConquered, setNewlyConquered] = useState<Set<string>>(new Set());
  const [elapsed, setElapsed] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [lastVoiceKm, setLastVoiceKm] = useState(0);

  const capturedRef = useRef<Set<string>>(new Set());
  const trailRef = useRef<[number, number][]>([]);
  const startTimeRef = useRef(0);
  const pausedRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simRoute = useRef(buildSimRoute(BASE_LAT, BASE_LNG));

  const createRun = useCreateRun();
  const updateRun = useUpdateRun();
  const captureHexagons = useCaptureHexagons();

  const currentPos: [number, number] = trail.length > 0 ? trail[trail.length - 1] : [BASE_LAT, BASE_LNG];

  function calcDist(pts: [number, number][]) {
    if (pts.length < 2) return 0;
    let d = 0;
    for (let i = 1; i < pts.length; i++) {
      const R = 6371;
      const dLat = ((pts[i][0] - pts[i-1][0]) * Math.PI) / 180;
      const dLng = ((pts[i][1] - pts[i-1][1]) * Math.PI) / 180;
      const a = Math.sin(dLat/2)**2 + Math.cos(pts[i-1][0]*Math.PI/180)*Math.cos(pts[i][0]*Math.PI/180)*Math.sin(dLng/2)**2;
      d += R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }
    return d;
  }

  const distKm = calcDist(trail);
  const pace = elapsed > 0 && distKm > 0 ? Math.round(elapsed / distKm) : null;

  const stopAll = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (simRef.current) { clearInterval(simRef.current); simRef.current = null; }
    pausedRef.current = elapsed;
  }, [elapsed]);

  const startSim = useCallback(() => {
    simRef.current = setInterval(() => {
      setSimIndex(idx => {
        const next = (idx + 1) % simRoute.current.length;
        const pt = simRoute.current[next];

        trailRef.current = [...trailRef.current, pt];
        setTrail([...trailRef.current]);

        // Hex capture
        const cell = latLngToCell(pt[0], pt[1], RES);
        if (!capturedRef.current.has(cell)) {
          capturedRef.current = new Set([...capturedRef.current, cell]);
          setCapturedSet(new Set(capturedRef.current));
          setNewlyConquered(prev => { const s = new Set([...prev, cell]); setTimeout(() => setNewlyConquered(p => { const r = new Set(p); r.delete(cell); return r; }), 600); return s; });
          setXpEarned(x => x + XP_HEX_CAPTURE);
        }
        return next;
      });
    }, 180); // ~180ms per step = fast simulation
  }, []);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now() - pausedRef.current * 1000;
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsed(s);
      // XP for distance
      const km = calcDist(trailRef.current);
      const baseXp = Math.floor(km) * XP_PER_KM;
      setXpEarned(Math.floor(baseXp + capturedRef.current.size * XP_HEX_CAPTURE));
    }, 1000);
  }, []);

  const handleStart = () => {
    createRun.mutate(
      { data: { started_at: new Date().toISOString() } },
      {
        onSuccess: (run) => {
          setRunId(run.id);
          localStorage.setItem("hexagorun-active-run", String(run.id));
          setStatus("active");
          trailRef.current = [[BASE_LAT, BASE_LNG]];
          capturedRef.current = new Set();
          setTrail([[BASE_LAT, BASE_LNG]]);
          pausedRef.current = 0;
          startTimer();
          startSim();
          if (voiceEnabled) speak("Corrida iniciada! Conquiste seu território!");
        },
      }
    );
  };

  const handlePause = () => {
    setStatus("paused");
    stopAll();
    if (voiceEnabled) speak("Corrida pausada.");
  };

  const handleResume = () => {
    setStatus("active");
    startTimeRef.current = Date.now() - pausedRef.current * 1000;
    timerRef.current = setInterval(() => { setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000)); }, 1000);
    startSim();
    if (voiceEnabled) speak("Continuando!");
  };

  const handleFinish = () => {
    if (!runId) return;
    stopAll();
    setStatus("done");

    const km = calcDist(trailRef.current);
    const pace2 = elapsed > 0 && km > 0 ? Math.round(elapsed / km) : null;
    const hexCount = capturedRef.current.size;
    const totalXp = Math.floor(km * XP_PER_KM + hexCount * XP_HEX_CAPTURE + 100);

    updateRun.mutate({
      id: runId,
      data: {
        status: "completed",
        ended_at: new Date().toISOString(),
        distance_km: Math.round(km * 1000) / 1000,
        duration_seconds: elapsed,
        avg_pace_seconds_per_km: pace2 ?? undefined,
        avg_speed_kmh: elapsed > 0 ? Math.round(km / (elapsed / 3600) * 100) / 100 : 0,
        route_points: trailRef.current.map(([lat, lng]) => ({ lat, lng, timestamp: new Date().toISOString() })),
        hexagons_captured: hexCount,
      },
    }, {
      onSuccess: () => {
        if (hexCount > 0) {
          const hexList = Array.from(capturedRef.current).map(h3 => {
            const b = cellToBoundary(h3)[0];
            return { h3_index: h3, center_lat: b[0], center_lng: b[1] };
          });
          captureHexagons.mutate({ data: { run_id: runId, hexagons: hexList } });
        }
        queryClient.invalidateQueries({ queryKey: getListRunsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetRunSummaryQueryKey() });
        localStorage.removeItem("hexagorun-active-run");
        if (voiceEnabled) speak(`Corrida finalizada! ${km.toFixed(1)} quilômetros. ${hexCount} hexágonos capturados. ${totalXp} pontos de XP!`);
        setTimeout(() => setLocation(`/run/summary?km=${km.toFixed(2)}&secs=${elapsed}&hexes=${hexCount}&xp=${totalXp}`), 1500);
      },
    });
  };

  // Voice km announcements
  useEffect(() => {
    if (!voiceEnabled || status !== "active") return;
    const km = Math.floor(distKm);
    if (km > lastVoiceKm && km > 0) {
      setLastVoiceKm(km);
      const msg = MOTIVATIONAL[km % MOTIVATIONAL.length];
      const paceStr = pace ? `Ritmo ${Math.floor(pace/60)} minutos ${pace%60} segundos. ` : "";
      speak(`${km} quilômetro${km > 1 ? "s" : ""}. ${paceStr}${msg}`);
    }
  }, [distKm, voiceEnabled, status, lastVoiceKm, pace]);

  useEffect(() => () => { stopAll(); }, [stopAll]);

  // Nearby neutral hexes to show on map
  const nearbyHexes = trail.length > 0
    ? gridDisk(latLngToCell(currentPos[0], currentPos[1], RES), 3)
    : [];

  return (
    <div className="fixed inset-0 bg-background flex flex-col">
      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={[BASE_LAT, BASE_LNG]}
          zoom={16}
          className="h-full w-full"
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {status !== "idle" && <MapFollow pos={currentPos} />}

          {/* Neutral nearby grid */}
          {nearbyHexes.map(cell => {
            if (capturedSet.has(cell)) return null;
            const b = cellToBoundary(cell).map(([a, c]) => [a, c] as [number, number]);
            return (
              <Polygon key={cell} positions={b}
                pathOptions={{ color: HEX_COLORS.neutral.stroke, fillColor: HEX_COLORS.neutral.fill, fillOpacity: 0.2, weight: 0.5 }}
              />
            );
          })}

          {/* Conquered hexes */}
          {Array.from(capturedSet).map(cell => {
            const b = cellToBoundary(cell).map(([a, c]) => [a, c] as [number, number]);
            const isNew = newlyConquered.has(cell);
            return (
              <Polygon key={cell} positions={b}
                pathOptions={{
                  color: HEX_COLORS.own.stroke,
                  fillColor: HEX_COLORS.own.fill,
                  fillOpacity: isNew ? 0.9 : HEX_COLORS.own.fillOpacity,
                  weight: isNew ? 2.5 : 1.5,
                }}
              />
            );
          })}

          {/* Route trail */}
          {trail.length > 1 && (
            <Polyline positions={trail} pathOptions={{ color: "hsl(182,100%,55%)", weight: 4, opacity: 0.95 }} />
          )}

          {/* Current position */}
          {status !== "idle" && (
            <CircleMarker
              center={currentPos}
              radius={8}
              pathOptions={{ color: "hsl(0,0%,100%)", fillColor: "hsl(182,100%,50%)", fillOpacity: 1, weight: 2.5 }}
            />
          )}
        </MapContainer>

        {/* Top controls */}
        <div className="absolute top-0 left-0 right-0 z-[1000] px-4 pt-12 flex items-center justify-between">
          <div className="game-card rounded-xl px-3 py-1.5 flex items-center gap-1.5">
            <Navigation size={12} className={status === "active" ? "text-primary" : "text-muted-foreground"} />
            <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">
              {status === "idle" ? "Pronto" : status === "active" ? "Ativo" : status === "paused" ? "Pausado" : "Finalizado"}
            </span>
          </div>
          <button onClick={() => setVoiceEnabled(v => !v)} className="game-card rounded-xl p-2 text-muted-foreground">
            {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>

        {/* Live XP counter */}
        {status !== "idle" && (
          <div className="absolute top-24 right-4 z-[1000]">
            <div className="game-card rounded-xl px-3 py-2 text-center">
              <div className="flex items-center gap-1.5">
                <Zap size={14} className="text-accent" />
                <span className="font-display text-lg font-bold text-accent text-glow-gold">+{xpEarned}</span>
              </div>
              <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">XP</p>
            </div>
          </div>
        )}

        {/* Hex capture counter */}
        {capturedSet.size > 0 && (
          <div className="absolute top-24 left-4 z-[1000]">
            <div className="game-card rounded-xl px-3 py-2 text-center">
              <div className="flex items-center gap-1.5">
                <Hexagon size={14} className="text-primary" />
                <span className="font-display text-lg font-bold text-primary text-glow">{capturedSet.size}</span>
              </div>
              <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">Hexs</p>
            </div>
          </div>
        )}
      </div>

      {/* Stats + controls panel */}
      <motion.div
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        className="bg-card/95 border-t border-border/50 px-5 pt-4 pb-8"
        style={{ backdropFilter: "blur(20px)" }}
      >
        {/* Stat row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "KM", value: formatDistance(distKm) },
            { label: "TEMPO", value: formatDuration(elapsed) },
            { label: "PACE", value: formatPace(pace) },
          ].map(s => (
            <div key={s.label} className="text-center relative">
              <div className="corner-decoration corner-tl" />
              <div className="corner-decoration corner-tr" />
              <div className="corner-decoration corner-bl" />
              <div className="corner-decoration corner-br" />
              <p className="font-display text-2xl font-bold text-foreground font-mono py-2">{s.value}</p>
              <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6">
          {status === "idle" && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handleStart}
              disabled={createRun.isPending}
              className="w-20 h-20 rounded-full bg-primary flex items-center justify-center glow-primary disabled:opacity-50"
            >
              <Play size={32} strokeWidth={3} className="text-primary-foreground ml-1" />
            </motion.button>
          )}

          {status === "active" && (
            <>
              <motion.button whileTap={{ scale: 0.92 }} onClick={handleFinish}
                className="w-16 h-16 rounded-full bg-destructive/20 border border-destructive/50 flex items-center justify-center text-destructive">
                <Square size={22} strokeWidth={2.5} />
              </motion.button>
              <motion.button whileTap={{ scale: 0.92 }} onClick={handlePause}
                className="w-20 h-20 rounded-full bg-primary flex items-center justify-center glow-primary">
                <Pause size={30} strokeWidth={3} className="text-primary-foreground" />
              </motion.button>
            </>
          )}

          {status === "paused" && (
            <>
              <motion.button whileTap={{ scale: 0.92 }} onClick={handleFinish}
                className="w-16 h-16 rounded-full bg-destructive/20 border border-destructive/50 flex items-center justify-center text-destructive">
                <Square size={22} strokeWidth={2.5} />
              </motion.button>
              <motion.button whileTap={{ scale: 0.92 }} onClick={handleResume}
                className="w-20 h-20 rounded-full bg-primary flex items-center justify-center glow-primary">
                <Play size={30} strokeWidth={3} className="text-primary-foreground ml-1" />
              </motion.button>
            </>
          )}

          {status === "done" && (
            <div className="text-center py-4">
              <p className="font-display text-primary font-bold text-lg text-glow">Corrida salva!</p>
              <p className="text-muted-foreground text-sm mt-1">Redirecionando...</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

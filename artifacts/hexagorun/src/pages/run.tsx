import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useCreateRun, useUpdateRun, useCaptureHexagons, getListRunsQueryKey, getGetRunSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Play, Pause, Square, Hexagon, Volume2, VolumeX, Navigation } from "lucide-react";
import { MapContainer, TileLayer, Polyline, Polygon, useMap } from "react-leaflet";
import { latLngToCell, cellToBoundary } from "h3-js";
import { formatPace, formatDuration, formatDistance } from "@/lib/format";
import { motion } from "framer-motion";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix leaflet default icon
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface LatLng { lat: number; lng: number; timestamp: string }

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

const speak = (text: string) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "pt-BR";
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
};

const VOICE_INTERVAL_KM = 1;

export default function RunPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<"idle" | "active" | "paused" | "done">("idle");
  const [runId, setRunId] = useState<number | null>(null);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [capturedHexagons, setCapturedHexagons] = useState<Set<string>>(new Set());
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [lastVoiceKm, setLastVoiceKm] = useState(0);
  const [lastVoiceAnnouncedKm, setLastVoiceAnnouncedKm] = useState(0);
  const [geoError, setGeoError] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedSecondsRef = useRef<number>(0);
  const routeRef = useRef<LatLng[]>([]);
  const hexagonsRef = useRef<Set<string>>(new Set());

  const createRun = useCreateRun();
  const updateRun = useUpdateRun();
  const captureHexagons = useCaptureHexagons();

  // Load persisted active run
  useEffect(() => {
    const savedId = localStorage.getItem("hexagorun-active-run");
    if (savedId) setRunId(parseInt(savedId, 10));
  }, []);

  function calcDistance(pts: LatLng[]): number {
    if (pts.length < 2) return 0;
    let d = 0;
    for (let i = 1; i < pts.length; i++) {
      const R = 6371;
      const dLat = ((pts[i].lat - pts[i - 1].lat) * Math.PI) / 180;
      const dLng = ((pts[i].lng - pts[i - 1].lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((pts[i - 1].lat * Math.PI) / 180) *
          Math.cos((pts[i].lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      d += R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    return d;
  }

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now() - pausedSecondsRef.current * 1000;
    timerRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    pausedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const startGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation not supported by this browser.");
      return;
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const pt: LatLng = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestamp: new Date().toISOString(),
        };
        setPosition([pt.lat, pt.lng]);
        setGeoError(null);

        routeRef.current = [...routeRef.current, pt];
        setRoutePoints([...routeRef.current]);

        const km = calcDistance(routeRef.current);
        setDistanceKm(km);

        // Capture hexagons
        const cell = latLngToCell(pt.lat, pt.lng, 9);
        if (!hexagonsRef.current.has(cell)) {
          hexagonsRef.current = new Set([...hexagonsRef.current, cell]);
          setCapturedHexagons(new Set(hexagonsRef.current));
        }

        // Voice feedback
        const nextVoiceThreshold = lastVoiceKm + VOICE_INTERVAL_KM;
        if (voiceEnabled && km >= nextVoiceThreshold && km > lastVoiceAnnouncedKm) {
          setLastVoiceKm(Math.floor(km));
          setLastVoiceAnnouncedKm(km);
          const paceSeconds = elapsedSeconds > 0 ? Math.round(elapsedSeconds / km) : 0;
          const mins = Math.floor(paceSeconds / 60);
          const secs = paceSeconds % 60;
          const motivational = [
            "Continue assim, voce esta arrasando!",
            "Forca! Voce consegue!",
            "Ritmo perfeito, mantenha!",
            "Mais um km conquistado!",
            "Voce e imparavel!",
          ];
          const msg = motivational[Math.floor(Math.random() * motivational.length)];
          speak(`${Math.floor(km)} quilometro. Ritmo ${mins} minutos e ${secs} segundos. ${msg}`);
        }
      },
      (err) => setGeoError(`GPS error: ${err.message}`),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [voiceEnabled, lastVoiceKm, lastVoiceAnnouncedKm, elapsedSeconds]);

  const stopGPS = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const handleStart = useCallback(async () => {
    createRun.mutate(
      { data: { started_at: new Date().toISOString() } },
      {
        onSuccess: (run) => {
          setRunId(run.id);
          localStorage.setItem("hexagorun-active-run", String(run.id));
          setStatus("active");
          routeRef.current = [];
          hexagonsRef.current = new Set();
          setRoutePoints([]);
          setCapturedHexagons(new Set());
          setElapsedSeconds(0);
          setDistanceKm(0);
          pausedSecondsRef.current = 0;
          startGPS();
          startTimer();
          if (voiceEnabled) speak("Corrida iniciada. Boa sorte!");
        },
      }
    );
  }, [createRun, startGPS, startTimer, voiceEnabled]);

  const handlePause = useCallback(() => {
    setStatus("paused");
    stopTimer();
    stopGPS();
    if (voiceEnabled) speak("Corrida pausada.");
  }, [stopTimer, stopGPS, voiceEnabled]);

  const handleResume = useCallback(() => {
    setStatus("active");
    startTimer();
    startGPS();
    if (voiceEnabled) speak("Continuando.");
  }, [startTimer, startGPS, voiceEnabled]);

  const handleFinish = useCallback(() => {
    if (!runId) return;
    stopTimer();
    stopGPS();
    setStatus("done");

    const pts = routeRef.current;
    const km = calcDistance(pts);
    const pace = elapsedSeconds > 0 && km > 0 ? Math.round(elapsedSeconds / km) : null;
    const hexCount = hexagonsRef.current.size;

    updateRun.mutate(
      {
        id: runId,
        data: {
          status: "completed",
          ended_at: new Date().toISOString(),
          distance_km: Math.round(km * 1000) / 1000,
          duration_seconds: elapsedSeconds,
          avg_pace_seconds_per_km: pace ?? undefined,
          avg_speed_kmh: elapsedSeconds > 0 ? Math.round((km / (elapsedSeconds / 3600)) * 100) / 100 : 0,
          route_points: pts,
          hexagons_captured: hexCount,
        },
      },
      {
        onSuccess: () => {
          // Save hexagons
          if (hexagonsRef.current.size > 0) {
            const hexList = Array.from(hexagonsRef.current).map(h3 => {
              const [lat, lng] = cellToBoundary(h3)[0];
              return { h3_index: h3, center_lat: lat, center_lng: lng };
            });
            captureHexagons.mutate({ data: { run_id: runId, hexagons: hexList } });
          }
          localStorage.removeItem("hexagorun-active-run");
          queryClient.invalidateQueries({ queryKey: getListRunsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRunSummaryQueryKey() });
          if (voiceEnabled) speak(`Corrida concluida! Parabens! ${km.toFixed(2)} quilometros em ${Math.floor(elapsedSeconds / 60)} minutos.`);
          setTimeout(() => setLocation("/history"), 2500);
        },
      }
    );
  }, [runId, stopTimer, stopGPS, elapsedSeconds, updateRun, captureHexagons, queryClient, voiceEnabled, setLocation]);

  // Cleanup
  useEffect(() => {
    return () => {
      stopGPS();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stopGPS]);

  const avgPace = distanceKm > 0 && elapsedSeconds > 0 ? Math.round(elapsedSeconds / distanceKm) : null;
  const hexPolygons = Array.from(capturedHexagons).map(cell => {
    const boundary = cellToBoundary(cell);
    return boundary.map(([lat, lng]) => [lat, lng] as [number, number]);
  });

  const defaultCenter: [number, number] = position ?? [-23.5505, -46.6333];

  return (
    <div className="fixed inset-0 z-10 bg-background flex flex-col" data-testid="page-run">
      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={defaultCenter}
          zoom={16}
          className="h-full w-full"
          zoomControl={false}
          style={{ background: "#1a1b1e" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap contributors'
          />
          {position && <MapRecenter center={position} />}
          {routePoints.length > 1 && (
            <Polyline
              positions={routePoints.map(p => [p.lat, p.lng] as [number, number])}
              color="hsl(80, 100%, 50%)"
              weight={4}
              opacity={0.9}
            />
          )}
          {hexPolygons.map((poly, i) => (
            <Polygon
              key={i}
              positions={poly}
              pathOptions={{
                color: "hsl(80, 100%, 50%)",
                fillColor: "hsl(80, 100%, 50%)",
                fillOpacity: 0.25,
                weight: 1,
              }}
            />
          ))}
        </MapContainer>

        {/* GPS Status */}
        <div className="absolute top-4 left-4 z-[1000]">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-md ${geoError ? "bg-destructive/80 text-destructive-foreground" : "bg-black/50 text-white"}`}>
            <Navigation size={12} className={position ? "text-primary" : "text-muted-foreground"} />
            {geoError ? "GPS Error" : position ? "GPS Active" : "Locating..."}
          </div>
        </div>

        {/* Voice toggle */}
        <button
          data-testid="button-voice-toggle"
          onClick={() => setVoiceEnabled(v => !v)}
          className="absolute top-4 right-4 z-[1000] bg-black/50 backdrop-blur-md text-white p-2.5 rounded-full"
        >
          {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

        {/* Hexagon count badge */}
        {capturedHexagons.size > 0 && (
          <div className="absolute top-16 right-4 z-[1000] flex items-center gap-1 bg-primary/90 text-primary-foreground px-3 py-1.5 rounded-full text-xs font-bold">
            <Hexagon size={12} />
            {capturedHexagons.size}
          </div>
        )}
      </div>

      {/* Stats Bar */}
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 20 }}
        className="bg-card/95 backdrop-blur-xl border-t border-border px-6 pt-4 pb-8"
      >
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center">
            <p className="text-3xl font-black text-foreground font-mono" data-testid="text-distance">
              {formatDistance(distanceKm)}
            </p>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">km</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-black text-foreground font-mono" data-testid="text-duration">
              {formatDuration(elapsedSeconds)}
            </p>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">time</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-black text-foreground font-mono" data-testid="text-pace">
              {formatPace(avgPace)}
            </p>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">min/km</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6">
          {status === "idle" && (
            <button
              data-testid="button-start"
              onClick={handleStart}
              disabled={createRun.isPending}
              className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/40 active:scale-95 transition-transform disabled:opacity-50"
            >
              <Play size={32} strokeWidth={3} className="ml-1" />
            </button>
          )}

          {status === "active" && (
            <>
              <button
                data-testid="button-finish"
                onClick={handleFinish}
                className="w-16 h-16 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center active:scale-95 transition-transform"
              >
                <Square size={24} strokeWidth={2.5} />
              </button>
              <button
                data-testid="button-pause"
                onClick={handlePause}
                className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/40 active:scale-95 transition-transform"
              >
                <Pause size={32} strokeWidth={3} />
              </button>
            </>
          )}

          {status === "paused" && (
            <>
              <button
                data-testid="button-finish"
                onClick={handleFinish}
                className="w-16 h-16 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center active:scale-95 transition-transform"
              >
                <Square size={24} strokeWidth={2.5} />
              </button>
              <button
                data-testid="button-resume"
                onClick={handleResume}
                className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/40 active:scale-95 transition-transform"
              >
                <Play size={32} strokeWidth={3} className="ml-1" />
              </button>
            </>
          )}

          {status === "done" && (
            <div className="text-center">
              <p className="text-primary font-bold text-lg">Run saved!</p>
              <p className="text-muted-foreground text-sm">Redirecting...</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

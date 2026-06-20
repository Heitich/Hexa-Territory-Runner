import { useGetRun, getGetRunQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Hexagon, Clock, MapPin, TrendingUp, Zap } from "lucide-react";
import { MapContainer, TileLayer, Polyline, Polygon } from "react-leaflet";
import { cellToBoundary, latLngToCell } from "h3-js";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPace, formatDuration, formatDistance, formatRelativeDate } from "@/lib/format";
import { motion } from "framer-motion";
import { HEX_COLORS } from "@/lib/game";

export default function HistoryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();

  const { data: run, isLoading } = useGetRun(id, {
    query: { enabled: !!id, queryKey: getGetRunQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen pb-20">
        <div className="px-5 pt-12 pb-4 flex items-center gap-3">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <div className="space-y-1"><Skeleton className="h-3 w-20" /><Skeleton className="h-6 w-40" /></div>
        </div>
        <Skeleton className="h-56 mx-5 rounded-2xl" />
        <div className="px-5 mt-4 grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="font-display text-muted-foreground uppercase tracking-widest text-sm">Corrida não encontrada</p>
      </div>
    );
  }

  const routePoints = (run.route_points as Array<{ lat: number; lng: number }>) ?? [];
  const polyline = routePoints.map(p => [p.lat, p.lng] as [number, number]);
  const hexCells = new Set(routePoints.map(p => latLngToCell(p.lat, p.lng, 9)));
  const hexPolygons = Array.from(hexCells).map(cell =>
    cellToBoundary(cell).map(([lat, lng]) => [lat, lng] as [number, number])
  );
  const center = polyline.length > 0 ? polyline[Math.floor(polyline.length / 2)] : [-28.5211, -49.3201] as [number, number];

  const xpEarned = Math.round((run.distance_km ?? 0) * 50 + (run.hexagons_captured ?? 0) * 25 + 100);

  const stats = [
    { label: "Distância",  value: `${formatDistance(run.distance_km)} km`, sub: "percorrida",  icon: TrendingUp, color: "text-primary" },
    { label: "Tempo",      value: formatDuration(run.duration_seconds),     sub: "total",        icon: Clock,      color: "text-blue-400" },
    { label: "Pace Médio", value: `${formatPace(run.avg_pace_seconds_per_km)}/km`, sub: "ritmo", icon: TrendingUp, color: "text-purple-400" },
    { label: "Hexágonos",  value: String(run.hexagons_captured ?? 0),       sub: "capturados",  icon: Hexagon,    color: "text-primary" },
  ];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <button
          onClick={() => setLocation("/history")}
          className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">{formatRelativeDate(run.started_at)}</p>
          <h1 className="font-display text-xl font-black text-foreground">{formatDistance(run.distance_km)} km</h1>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Zap size={13} className="text-accent" />
          <span className="font-display text-sm font-bold text-accent">+{xpEarned} XP</span>
        </div>
      </div>

      {/* Map */}
      {polyline.length > 0 ? (
        <div className="mx-5 h-56 rounded-2xl overflow-hidden border border-border/50">
          <MapContainer center={center} zoom={15} className="h-full w-full" zoomControl={false} scrollWheelZoom={false} attributionControl={false}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Polyline positions={polyline} pathOptions={{ color: "hsl(182,100%,55%)", weight: 3.5, opacity: 0.95 }} />
            {hexPolygons.map((poly, i) => (
              <Polygon key={i} positions={poly}
                pathOptions={{ color: HEX_COLORS.own.stroke, fillColor: HEX_COLORS.own.fill, fillOpacity: 0.4, weight: 1 }} />
            ))}
          </MapContainer>
        </div>
      ) : (
        <div className="mx-5 h-48 rounded-2xl bg-card border border-border/50 flex items-center justify-center">
          <div className="text-center">
            <MapPin size={28} className="text-muted-foreground mx-auto mb-2" />
            <p className="font-display text-xs uppercase tracking-widest text-muted-foreground">Sem dados de rota</p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="px-5 mt-4 grid grid-cols-2 gap-3">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className="game-card rounded-2xl p-4 relative overflow-hidden">
              <div className="corner-decoration corner-tl" />
              <div className="corner-decoration corner-br" />
              <div className="flex items-center gap-2 mb-2">
                <Icon size={13} className={s.color} />
                <span className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">{s.label}</span>
              </div>
              <p className="font-display text-2xl font-black text-foreground">{s.value}</p>
              <p className="font-display text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

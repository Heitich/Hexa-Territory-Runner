import { useGetRun, getGetRunQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Hexagon, Clock, Zap, Flame, MapPin } from "lucide-react";
import { MapContainer, TileLayer, Polyline, Polygon } from "react-leaflet";
import { cellToBoundary } from "h3-js";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPace, formatDuration, formatDistance, formatRelativeDate } from "@/lib/format";
import { latLngToCell } from "h3-js";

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
          <Skeleton className="w-8 h-8 rounded-full" />
          <Skeleton className="h-8 w-40" />
        </div>
        <Skeleton className="h-64 mx-5 rounded-2xl" />
        <div className="px-5 mt-4 grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Run not found</p>
      </div>
    );
  }

  const routePoints = (run.route_points as Array<{ lat: number; lng: number }>) ?? [];
  const polyline = routePoints.map(p => [p.lat, p.lng] as [number, number]);

  // Compute hexagons from route points
  const hexCells = new Set(routePoints.map(p => latLngToCell(p.lat, p.lng, 9)));
  const hexPolygons = Array.from(hexCells).map(cell =>
    cellToBoundary(cell).map(([lat, lng]) => [lat, lng] as [number, number])
  );

  const center = polyline.length > 0
    ? polyline[Math.floor(polyline.length / 2)]
    : [-23.5505, -46.6333] as [number, number];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <button
          data-testid="button-back"
          onClick={() => setLocation("/history")}
          className="p-2 rounded-full bg-card border border-border text-foreground active:opacity-70"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <p className="text-xs text-muted-foreground">{formatRelativeDate(run.started_at)}</p>
          <h1 className="text-xl font-black text-foreground">{formatDistance(run.distance_km)} km run</h1>
        </div>
      </div>

      {/* Map */}
      {polyline.length > 0 ? (
        <div className="mx-5 h-64 rounded-2xl overflow-hidden border border-border">
          <MapContainer
            center={center}
            zoom={15}
            className="h-full w-full"
            zoomControl={false}
            scrollWheelZoom={false}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            <Polyline positions={polyline} color="hsl(80, 100%, 50%)" weight={3} />
            {hexPolygons.map((poly, i) => (
              <Polygon
                key={i}
                positions={poly}
                pathOptions={{ color: "hsl(80, 100%, 50%)", fillColor: "hsl(80, 100%, 50%)", fillOpacity: 0.2, weight: 1 }}
              />
            ))}
          </MapContainer>
        </div>
      ) : (
        <div className="mx-5 h-48 rounded-2xl bg-card border border-border flex items-center justify-center">
          <div className="text-center">
            <MapPin size={32} className="text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">No route data</p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="px-5 mt-4">
        <div className="grid grid-cols-2 gap-3">
          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <MapPin size={14} className="text-primary" />
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Distance</span>
              </div>
              <p className="text-2xl font-black text-foreground">{formatDistance(run.distance_km)}</p>
              <p className="text-xs text-muted-foreground">km</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock size={14} className="text-blue-500" />
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Duration</span>
              </div>
              <p className="text-2xl font-black text-foreground">{formatDuration(run.duration_seconds)}</p>
              <p className="text-xs text-muted-foreground">hh:mm:ss</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Zap size={14} className="text-yellow-500" />
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Avg Pace</span>
              </div>
              <p className="text-2xl font-black text-foreground">{formatPace(run.avg_pace_seconds_per_km)}</p>
              <p className="text-xs text-muted-foreground">min/km</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/50 bg-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Hexagon size={14} className="text-primary" />
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Hexagons</span>
              </div>
              <p className="text-2xl font-black text-foreground">{run.hexagons_captured}</p>
              <p className="text-xs text-muted-foreground">captured</p>
            </CardContent>
          </Card>

          {run.calories && (
            <Card className="rounded-2xl border-border/50 bg-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Flame size={14} className="text-orange-500" />
                  <span className="text-xs text-muted-foreground uppercase tracking-wide">Calories</span>
                </div>
                <p className="text-2xl font-black text-foreground">{run.calories}</p>
                <p className="text-xs text-muted-foreground">kcal</p>
              </CardContent>
            </Card>
          )}
        </div>

        {run.notes && (
          <Card className="rounded-2xl border-border/50 bg-card mt-3">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Notes</p>
              <p className="text-sm text-foreground">{run.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

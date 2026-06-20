import { useListHexagons, useGetHexagonStats } from "@workspace/api-client-react";
import { MapContainer, TileLayer, Polygon } from "react-leaflet";
import { Hexagon, Map as MapIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cellToBoundary } from "h3-js";
import { motion } from "framer-motion";

export default function HexagonsMapPage() {
  const { data: hexagons, isLoading } = useListHexagons();
  const { data: stats } = useGetHexagonStats();

  const hexPolygons = hexagons?.map(h => ({
    id: h.id,
    h3: h.h3_index,
    polygon: cellToBoundary(h.h3_index).map(([lat, lng]) => [lat, lng] as [number, number]),
    center: [h.center_lat, h.center_lng] as [number, number],
  })) ?? [];

  const mapCenter: [number, number] = hexPolygons.length > 0
    ? hexPolygons[0].center
    : [-23.5505, -46.6333];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="px-5 pt-12 pb-4">
        <p className="text-muted-foreground text-sm font-medium tracking-widest uppercase">Your</p>
        <h1 className="text-3xl font-black text-foreground mt-1">Territory</h1>
      </div>

      {/* Stats bar */}
      <div className="px-5 mb-4">
        <div className="flex gap-3">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex-1">
            <Card className="rounded-2xl border-border/50 bg-card">
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-black text-primary">{stats?.unique_hexagons ?? 0}</p>
                <p className="text-xs text-muted-foreground">hexagons</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="flex-1">
            <Card className="rounded-2xl border-border/50 bg-card">
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-black text-foreground">{stats?.area_covered_km2?.toFixed(2) ?? "0.00"}</p>
                <p className="text-xs text-muted-foreground">km² covered</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex-1">
            <Card className="rounded-2xl border-border/50 bg-card">
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-black text-foreground">{stats?.total_captured ?? 0}</p>
                <p className="text-xs text-muted-foreground">total visits</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Map */}
      {isLoading ? (
        <Skeleton className="mx-5 h-96 rounded-2xl" />
      ) : hexPolygons.length === 0 ? (
        <div className="mx-5 flex flex-col items-center justify-center h-64 bg-card rounded-2xl border border-border">
          <MapIcon size={40} className="text-muted-foreground mb-3" />
          <p className="text-foreground font-bold">No territory yet</p>
          <p className="text-muted-foreground text-sm mt-1">Run to capture hexagons!</p>
        </div>
      ) : (
        <div className="mx-5 h-96 rounded-2xl overflow-hidden border border-border">
          <MapContainer center={mapCenter} zoom={14} className="h-full w-full" zoomControl={false}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
            {hexPolygons.map(h => (
              <Polygon
                key={h.id}
                positions={h.polygon}
                pathOptions={{
                  color: "hsl(80, 100%, 50%)",
                  fillColor: "hsl(80, 100%, 50%)",
                  fillOpacity: 0.35,
                  weight: 1.5,
                }}
              />
            ))}
          </MapContainer>
        </div>
      )}

      {/* Recent hexagons list */}
      {hexagons && hexagons.length > 0 && (
        <div className="px-5 mt-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">Recent Captures</h2>
          <div className="space-y-2">
            {hexagons.slice(0, 8).map((h, i) => (
              <motion.div
                key={h.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="rounded-xl border-border/50 bg-card">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Hexagon size={16} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-xs font-mono text-foreground">{h.h3_index.slice(0, 12)}...</p>
                      <p className="text-xs text-muted-foreground">{new Date(h.captured_at).toLocaleDateString()}</p>
                    </div>
                    <div className="ml-auto text-xs text-muted-foreground">
                      {h.center_lat.toFixed(4)}, {h.center_lng.toFixed(4)}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useCallback, useEffect } from "react";
import { Link } from "wouter";
import { MapContainer, TileLayer, Polygon, useMapEvents } from "react-leaflet";
import { latLngToCell, cellToBoundary, gridDisk } from "h3-js";
import { useListHexagons } from "@workspace/api-client-react";
import { Play, Hexagon, TrendingUp, Shield, Swords, ChevronUp, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BASE_LAT, BASE_LNG, HEX_COLORS, HEX_STATE_LABELS, type HexState, getRank, xpProgress } from "@/lib/game";
import { useGetProfile } from "@workspace/api-client-react";

const RES = 10;
const GRID_RADIUS = 6;

function generateHexGrid(lat: number, lng: number, ownedSet: Set<string>) {
  const center = latLngToCell(lat, lng, RES);
  const cells = gridDisk(center, GRID_RADIUS);

  return cells.map((cell) => {
    const owned = ownedSet.has(cell);
    // Deterministic rival/contested based on cell hash
    const hash = cell.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    let state: HexState;
    if (owned) {
      state = "own";
    } else if (hash % 7 === 0) {
      state = "rival";
    } else if (hash % 11 === 0) {
      state = "contested";
    } else {
      state = "neutral";
    }
    const boundary = cellToBoundary(cell).map(([a, b]) => [a, b] as [number, number]);
    const center2 = boundary.reduce((acc, [a, b]) => [acc[0] + a / boundary.length, acc[1] + b / boundary.length], [0, 0]);
    return { cell, state, boundary, center: center2 as [number, number] };
  });
}

function MapClickHandler({ onHexClick, hexes }: {
  onHexClick: (hex: ReturnType<typeof generateHexGrid>[0]) => void;
  hexes: ReturnType<typeof generateHexGrid>;
}) {
  useMapEvents({
    click(e) {
      const clicked = latLngToCell(e.latlng.lat, e.latlng.lng, RES);
      const h = hexes.find(x => x.cell === clicked);
      if (h) onHexClick(h);
    },
  });
  return null;
}

interface HexInfo {
  cell: string;
  state: HexState;
  center: [number, number];
}

const STRENGTH: Record<HexState, number> = { own: 82, rival: 67, contested: 45, neutral: 0 };
const HASH_STR = (s: string) => s.split("").reduce((a, c) => a + c.charCodeAt(0), 0);

export default function HomeMapPage() {
  const { data: ownedHexes } = useListHexagons();
  const { data: profile } = useGetProfile();
  const [selectedHex, setSelectedHex] = useState<HexInfo | null>(null);
  const [mapCenter] = useState<[number, number]>([BASE_LAT, BASE_LNG]);

  const ownedSet = new Set((ownedHexes ?? []).map(h => h.h3_index));
  const hexes = generateHexGrid(mapCenter[0], mapCenter[1], ownedSet);

  const ownCount = hexes.filter(h => h.state === "own").length;
  const rivalCount = hexes.filter(h => h.state === "rival").length;
  const contestedCount = hexes.filter(h => h.state === "contested").length;

  const rank = getRank(profile?.xp ?? 0);
  const progress = xpProgress(profile?.xp ?? 0);

  return (
    <div className="fixed inset-0 bg-background flex flex-col overflow-hidden">
      {/* Map */}
      <div className="flex-1 relative scanlines">
        <MapContainer
          center={mapCenter}
          zoom={15}
          className="h-full w-full"
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onHexClick={setSelectedHex} hexes={hexes} />
          {hexes.map(({ cell, state, boundary }) => (
            <Polygon
              key={cell}
              positions={boundary}
              pathOptions={{
                color: HEX_COLORS[state].stroke,
                fillColor: HEX_COLORS[state].fill,
                fillOpacity: HEX_COLORS[state].fillOpacity,
                weight: state === "own" ? 1.5 : 1,
              }}
              eventHandlers={{ click: () => setSelectedHex({ cell, state, center: boundary[0] }) }}
            />
          ))}
        </MapContainer>

        {/* Top HUD */}
        <div className="absolute top-0 left-0 right-0 z-[1000] px-4 pt-12 pb-3">
          <div className="flex items-center justify-between">
            {/* Rank badge */}
            <div className="game-card rounded-xl px-3 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
                <span className="text-primary font-display text-xs font-bold">{profile?.level ?? 1}</span>
              </div>
              <div>
                <p className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">Rank</p>
                <p className="font-display text-xs font-bold text-primary text-glow leading-none">{rank.name}</p>
              </div>
            </div>

            {/* XP bar mini */}
            <div className="game-card rounded-xl px-3 py-2 min-w-[120px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-[9px] uppercase tracking-widest text-muted-foreground">XP</span>
                <span className="font-display text-[10px] text-primary font-bold">{(profile?.xp ?? 0).toLocaleString()}</span>
              </div>
              <div className="xp-bar h-1.5">
                <div className="xp-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Territory stats strip */}
        <div className="absolute top-28 left-4 right-4 z-[1000]">
          <div className="flex gap-2 justify-center">
            {[
              { label: "Seus", count: ownCount, color: "text-primary" },
              { label: "Rival", count: rivalCount, color: "text-destructive" },
              { label: "Disputado", count: contestedCount, color: "text-accent" },
            ].map(s => (
              <div key={s.label} className="game-card rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                <Hexagon size={10} className={s.color} />
                <span className={`font-display text-xs font-bold ${s.color}`}>{s.count}</span>
                <span className="font-display text-[9px] text-muted-foreground uppercase tracking-wide">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Start Run button */}
        <div className="absolute bottom-24 left-0 right-0 z-[1000] flex justify-center px-6">
          <Link href="/run" className="w-full max-w-xs">
            <motion.button
              whileTap={{ scale: 0.95 }}
              className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground rounded-2xl py-4 font-display font-bold text-base uppercase tracking-widest glow-primary"
            >
              <Play size={22} strokeWidth={3} className="ml-1" />
              Iniciar Corrida
            </motion.button>
          </Link>
        </div>
      </div>

      {/* Hex detail bottom sheet */}
      <AnimatePresence>
        {selectedHex && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="absolute bottom-0 left-0 right-0 z-[2000] bg-card border-t border-border/60 rounded-t-3xl px-5 pt-4 pb-24"
          >
            {/* Corners */}
            <div className="corner-decoration corner-tl rounded-tl-3xl" />
            <div className="corner-decoration corner-tr rounded-tr-3xl" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <div className={`rank-badge mb-1 ${
                  selectedHex.state === "own" ? "border-primary/40 text-primary bg-primary/10" :
                  selectedHex.state === "rival" ? "border-destructive/40 text-destructive bg-destructive/10" :
                  selectedHex.state === "contested" ? "border-accent/40 text-accent bg-accent/10" :
                  "border-border text-muted-foreground bg-muted/50"
                }`}>
                  <Hexagon size={8} />
                  {HEX_STATE_LABELS[selectedHex.state]}
                </div>
                <p className="font-mono text-[11px] text-muted-foreground">{selectedHex.cell.slice(0, 14)}…</p>
              </div>
              <button onClick={() => setSelectedHex(null)} className="p-2 rounded-xl bg-muted text-muted-foreground">
                <X size={16} />
              </button>
            </div>

            {/* Strength bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-display text-[10px] uppercase tracking-widest text-muted-foreground">Força</span>
                <span className="font-display text-xs font-bold text-foreground">{STRENGTH[selectedHex.state]}%</span>
              </div>
              <div className="xp-bar h-2">
                <div
                  className="xp-bar-fill"
                  style={{
                    width: `${STRENGTH[selectedHex.state]}%`,
                    background: selectedHex.state === "own" ? "linear-gradient(90deg, hsl(182,100%,35%), hsl(182,100%,55%))" :
                                selectedHex.state === "rival" ? "linear-gradient(90deg, hsl(350,95%,40%), hsl(350,95%,60%))" :
                                "linear-gradient(90deg, hsl(45,100%,40%), hsl(45,100%,60%))",
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { label: "Dono", value: selectedHex.state === "own" ? "Você" : selectedHex.state === "rival" ? `Rival ${HASH_STR(selectedHex.cell) % 9 + 1}` : "—" },
                { label: "Valor XP", value: `+${25 + (HASH_STR(selectedHex.cell) % 4) * 10}` },
                { label: "Última def.", value: selectedHex.state === "own" ? "2h atrás" : "—" },
              ].map(item => (
                <div key={item.label} className="bg-muted/50 rounded-xl p-2.5 text-center">
                  <p className="font-display text-[9px] uppercase tracking-widest text-muted-foreground mb-0.5">{item.label}</p>
                  <p className="font-display text-sm font-bold text-foreground">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Link href="/run" className="flex-1">
                <button className="w-full flex items-center justify-center gap-2 bg-primary/10 border border-primary/30 text-primary rounded-xl py-2.5 font-display text-xs uppercase tracking-widest font-bold">
                  <Swords size={14} />
                  Conquistar
                </button>
              </Link>
              {selectedHex.state === "own" && (
                <Link href="/run" className="flex-1">
                  <button className="w-full flex items-center justify-center gap-2 bg-accent/10 border border-accent/30 text-accent rounded-xl py-2.5 font-display text-xs uppercase tracking-widest font-bold">
                    <Shield size={14} />
                    Defender
                  </button>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom nav spacer */}
      <div className="h-16 flex-shrink-0" />
    </div>
  );
}

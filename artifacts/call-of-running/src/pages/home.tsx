import "leaflet/dist/leaflet.css";
import { useEffect, useState, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Polygon, useMap, CircleMarker } from "react-leaflet";
import L from "leaflet";
import { latLngToCell, cellToBoundary } from "h3-js";
import { 
  useListTerritories, 
  useGetTerritorySummary, 
  useGetMapSnapshot, 
  useGetDashboardSummary,
  useUpdatePlayerLocation,
  useCaptureTerritory
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Play, Square, Crosshair, Map as MapIcon, Flag, Activity, Navigation, Shield, Award } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AnimatePresence, motion } from "framer-motion";

// Fix Leaflet's default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle map centering and tracking
function MapUpdater({ center, tracking }: { center: [number, number] | null; tracking: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (center && tracking) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, tracking, map]);
  return null;
}

export default function Home() {
  const playerId = 1;
  const { toast } = useToast();
  
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [tracking, setTracking] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionStats, setSessionStats] = useState({ distance: 0, time: 0, captures: 0 });
  const [selectedHex, setSelectedHex] = useState<string | null>(null);
  const [captureAnimation, setCaptureAnimation] = useState<{hexId: string, lat: number, lng: number} | null>(null);
  
  const lastPositionRef = useRef<[number, number] | null>(null);
  const sessionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { data: territories, refetch: refetchTerritories } = useListTerritories({ 
    lat: position?.[0], 
    lng: position?.[1], 
    radius: 5 
  }, { query: { enabled: !!position, queryKey: ['territories', position?.[0], position?.[1]] } });
  
  const { data: summary } = useGetDashboardSummary({ playerId });
  
  const updateLocationMutation = useUpdatePlayerLocation();
  const captureMutation = useCaptureTerritory();

  // Watch position
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, speed, heading, accuracy } = pos.coords;
        const newPos: [number, number] = [latitude, longitude];
        setPosition(newPos);

        // Update location to server if running
        if (isRunning) {
          updateLocationMutation.mutate({
            id: playerId,
            data: {
              playerId,
              lat: latitude,
              lng: longitude,
              speedKmh: speed ? speed * 3.6 : 0,
              accuracyM: accuracy,
              heading: heading || undefined
            }
          });

          // Calc session distance roughly
          if (lastPositionRef.current) {
            const dist = L.latLng(newPos).distanceTo(L.latLng(lastPositionRef.current)) / 1000; // km
            setSessionStats(prev => ({ ...prev, distance: prev.distance + dist }));
          }
          
          // Try to capture current hex
          const currentHexId = latLngToCell(latitude, longitude, 8);
          const currentTerritory = territories?.find(t => t.hexId === currentHexId);
          
          if (!currentTerritory || (currentTerritory.ownerId !== playerId && currentTerritory.ownerType !== 'guild')) {
            captureMutation.mutate({
              hexId: currentHexId,
              data: { playerId, lat: latitude, lng: longitude }
            }, {
              onSuccess: (res) => {
                if (res.success) {
                  setSessionStats(prev => ({ ...prev, captures: prev.captures + 1 }));
                  setCaptureAnimation({ hexId: res.hexId, lat: latitude, lng: longitude });
                  refetchTerritories();
                  setTimeout(() => setCaptureAnimation(null), 2000);
                  toast({ title: "Territory Captured!", description: `+${res.xpGained} XP` });
                }
              }
            });
          }
        }
        
        lastPositionRef.current = newPos;
      },
      (error) => {
        console.error("GPS error:", error);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isRunning, playerId, territories]);

  // Session timer
  useEffect(() => {
    if (isRunning) {
      sessionIntervalRef.current = setInterval(() => {
        setSessionStats(prev => ({ ...prev, time: prev.time + 1 }));
      }, 1000);
    } else {
      if (sessionIntervalRef.current) clearInterval(sessionIntervalRef.current);
    }
    return () => {
      if (sessionIntervalRef.current) clearInterval(sessionIntervalRef.current);
    };
  }, [isRunning]);

  const toggleRun = () => {
    if (!isRunning) {
      setSessionStats({ distance: 0, time: 0, captures: 0 });
    }
    setIsRunning(!isRunning);
    setTracking(true);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getPace = () => {
    if (sessionStats.distance === 0) return "0:00";
    const paceSeconds = sessionStats.time / sessionStats.distance;
    const m = Math.floor(paceSeconds / 60).toString().padStart(2, '0');
    const s = Math.floor(paceSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Convert territory data to polygons
  const hexPolygons = useMemo(() => {
    if (!territories) return [];
    return territories.map(t => {
      const boundary = cellToBoundary(t.hexId);
      // Map colors: own = cyan, neutral = gray, other = red
      let color = "#555";
      let fillColor = "#333";
      
      if (t.ownerId === playerId) {
        color = "#00c3ff";
        fillColor = "#00c3ff";
      } else if (t.ownerType === 'guild') {
        color = t.ownerColor || "#888";
        fillColor = t.ownerColor || "#888";
      } else if (t.ownerType === 'player' && t.ownerId !== playerId) {
        color = "#ff4444";
        fillColor = "#ff4444";
      }

      return {
        id: t.hexId,
        positions: boundary,
        color,
        fillColor,
        data: t
      };
    });
  }, [territories, playerId]);

  const selectedTerritoryData = territories?.find(t => t.hexId === selectedHex);

  return (
    <div className="relative w-full" style={{ height: "calc(100dvh - 56px)" }}>
      {/* HUD: Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 z-[400] pointer-events-none flex justify-between items-start">
        <div className="pointer-events-auto bg-card/90 backdrop-blur border border-border p-2 px-3 rounded flex items-center gap-3">
          <div className="w-8 h-8 rounded border border-primary overflow-hidden">
            <img src={summary?.player?.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=Commander"} alt="Avatar" className="w-full h-full object-cover mix-blend-luminosity" />
          </div>
          <div>
            <div className="font-bold font-mono text-sm leading-tight text-primary uppercase">{summary?.player?.username || 'GUEST'}</div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase">Rank #{summary?.player?.rank || 0}</div>
          </div>
        </div>
        
        <div className="pointer-events-auto bg-card/90 backdrop-blur border border-border p-2 flex flex-col items-end gap-1">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
            <span className="text-muted-foreground">HEX</span>
            <span className="text-primary">{summary?.hexesOwnedNow || 0}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
            <span className="text-muted-foreground">LVL</span>
            <span className="text-accent">{summary?.player?.level || 1}</span>
          </div>
        </div>
      </div>

      {/* Map */}
      <MapContainer 
        center={position || [51.505, -0.09]} 
        zoom={14} 
        zoomControl={false}
        className="w-full h-full z-0 bg-background"
        style={{ background: "#0d0d14" }}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        
        {position && (
          <>
            <MapUpdater center={position} tracking={tracking} />
            <CircleMarker center={position} radius={6} pathOptions={{ color: 'hsl(199, 100%, 55%)', fillColor: 'hsl(199, 100%, 55%)', fillOpacity: 1 }} />
            <CircleMarker center={position} radius={20} pathOptions={{ color: 'hsl(199, 100%, 55%)', fillColor: 'hsl(199, 100%, 55%)', fillOpacity: 0.2, weight: 1 }} className="animate-ping" />
          </>
        )}

        {hexPolygons.map(hex => (
          <Polygon 
            key={hex.id} 
            positions={hex.positions as any} 
            pathOptions={{ 
              color: hex.color, 
              fillColor: hex.fillColor, 
              fillOpacity: hex.id === selectedHex ? 0.6 : 0.3,
              weight: hex.id === selectedHex ? 3 : 1
            }} 
            eventHandlers={{
              click: () => {
                setSelectedHex(hex.id);
                setTracking(false);
              }
            }}
          />
        ))}
      </MapContainer>

      {/* Capture Animation Overlay */}
      <AnimatePresence>
        {captureAnimation && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            className="absolute inset-0 pointer-events-none flex items-center justify-center z-[500]"
          >
            <div className="flex flex-col items-center justify-center text-primary drop-shadow-[0_0_15px_rgba(0,195,255,1)]">
              <Flag className="w-24 h-24 mb-4" />
              <h2 className="text-4xl font-black font-mono tracking-widest uppercase">Captured</h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recenter Button */}
      {!tracking && position && (
        <button 
          className="absolute bottom-32 right-4 z-[400] w-12 h-12 bg-card border border-border flex items-center justify-center rounded-full shadow-lg"
          onClick={() => setTracking(true)}
        >
          <Crosshair className="w-5 h-5 text-primary" />
        </button>
      )}

      {/* HUD: Bottom Action Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/90 to-transparent p-4 pt-12 z-[400]">
        {isRunning ? (
          <div className="bg-card/90 backdrop-blur border-t-2 border-t-primary border-x border-border border-b border-border p-4 shadow-[0_0_20px_rgba(0,195,255,0.15)] flex flex-col gap-4 relative overflow-hidden">
            {/* Running scanline effect */}
            <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/50 animate-[pulse_2s_ease-in-out_infinite]" />
            
            <div className="grid grid-cols-4 gap-2 text-center divide-x divide-border">
              <div>
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Time</div>
                <div className="font-bold font-mono text-lg">{formatTime(sessionStats.time)}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Dist</div>
                <div className="font-bold font-mono text-lg text-primary">{sessionStats.distance.toFixed(2)}<span className="text-[10px] text-muted-foreground">km</span></div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Pace</div>
                <div className="font-bold font-mono text-lg">{getPace()}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Caps</div>
                <div className="font-bold font-mono text-lg text-secondary">{sessionStats.captures}</div>
              </div>
            </div>
            
            <Button 
              variant="destructive" 
              className="w-full font-mono uppercase tracking-widest rounded-none h-12 text-sm"
              onClick={toggleRun}
            >
              <Square className="w-4 h-4 mr-2" fill="currentColor" /> Terminate Session
            </Button>
          </div>
        ) : (
          <Button 
            className="w-full font-mono uppercase tracking-widest rounded-none h-14 text-base bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(0,195,255,0.3)]"
            onClick={toggleRun}
          >
            <Play className="w-5 h-5 mr-2" fill="currentColor" /> Initialize Run
          </Button>
        )}
      </div>

      {/* Selected Territory Sheet */}
      <Sheet open={!!selectedHex} onOpenChange={(open) => !open && setSelectedHex(null)}>
        <SheetContent side="bottom" className="h-[50vh] bg-card border-t-2 border-t-primary px-0 py-6">
          {selectedTerritoryData ? (
            <div className="px-6 h-full flex flex-col">
              <SheetHeader className="mb-6 text-left">
                <div className="flex items-center gap-2 mb-1 text-primary">
                  <MapIcon className="w-4 h-4" />
                  <span className="text-xs font-mono uppercase tracking-widest">Sector {selectedHex?.substring(0, 8)}</span>
                </div>
                <SheetTitle className="text-2xl font-bold uppercase truncate">
                  {selectedTerritoryData.neighborhood || selectedTerritoryData.city || 'Uncharted Territory'}
                </SheetTitle>
              </SheetHeader>
              
              <div className="flex-1 overflow-y-auto space-y-4">
                <div className="bg-sidebar border border-border p-4 flex justify-between items-center">
                  <div>
                    <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Status</div>
                    <div className="font-bold uppercase flex items-center gap-2">
                      {selectedTerritoryData.ownerType === 'neutral' ? (
                        <span className="text-muted-foreground">Neutral Zone</span>
                      ) : (
                        <>
                          <Shield className="w-4 h-4" style={{ color: selectedTerritoryData.ownerColor || '#888' }} />
                          <span style={{ color: selectedTerritoryData.ownerColor || '#888' }}>
                            Owned by {selectedTerritoryData.ownerName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Value</div>
                    <div className="font-bold font-mono text-accent">{selectedTerritoryData.xpValue} XP</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="border border-border p-3">
                    <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Level</div>
                    <div className="font-bold font-mono text-lg">{selectedTerritoryData.level}</div>
                  </div>
                  <div className="border border-border p-3">
                    <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Last Cap</div>
                    <div className="font-bold font-mono text-sm truncate">
                      {selectedTerritoryData.capturedAt ? new Date(selectedTerritoryData.capturedAt).toLocaleDateString() : 'Never'}
                    </div>
                  </div>
                </div>
                
                {selectedTerritoryData.isUnderSiege && (
                  <div className="bg-destructive/10 border border-destructive p-3 flex items-center gap-3 text-destructive">
                    <Activity className="w-5 h-5 animate-pulse" />
                    <span className="text-sm font-bold uppercase font-mono tracking-widest">Active Conflict Zone</span>
                  </div>
                )}
              </div>
              
              <div className="pt-4 border-t border-border mt-auto">
                <Button 
                  className="w-full rounded-none font-mono uppercase tracking-widest"
                  disabled={selectedTerritoryData.ownerId === playerId}
                  onClick={() => {
                     // Normally you'd have to be there to capture. 
                     // For demo purposes, we close it and tell them to walk there.
                     toast({ title: "Target locked", description: "Proceed to sector to initiate capture." });
                     setSelectedHex(null);
                  }}
                >
                  <Navigation className="w-4 h-4 mr-2" /> 
                  {selectedTerritoryData.ownerId === playerId ? 'Sector Secured' : 'Set Waypoint'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-muted-foreground font-mono uppercase">
              No sector data available
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

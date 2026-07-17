import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { cellToBoundary } from "h3-js";
import type { HexState } from "@/lib/game";
import { HEX_COLORS } from "@/lib/game";

export type HexFeature = {
  cell: string;
  state: HexState;
  boundary: Array<[number, number]>;
  center: [number, number];
};

type MapLibreMapProps = {
  center: [number, number];
  zoom?: number;
  hexes: HexFeature[];
  onHexClick?: (hex: HexFeature) => void;
};

function generateHexGeoJSON(hexes: HexFeature[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: hexes.map((h) => {
      const coords = cellToBoundary(h.cell, true).map(([lat, lng]) => [lng, lat]);
      // Ensure closed ring
      if (
        coords.length === 0 ||
        coords[0][0] !== coords[coords.length - 1][0] ||
        coords[0][1] !== coords[coords.length - 1][1]
      ) {
        coords.push(coords[0]);
      }
      const color = HEX_COLORS[h.state];
      return {
        type: "Feature",
        properties: {
          cell: h.cell,
          state: h.state,
          fill: color.fill,
          stroke: color.stroke,
          fillOpacity: color.fillOpacity,
        },
        geometry: {
          type: "Polygon",
          coordinates: [coords],
        },
      };
    }),
  };
}

function addHexSourceAndLayers(map: maplibregl.Map, hexes: HexFeature[]) {
  if (map.getSource("hexes")) return;

  map.addSource("hexes", {
    type: "geojson",
    data: generateHexGeoJSON(hexes),
  });

  map.addLayer({
    id: "hex-fill",
    type: "fill",
    source: "hexes",
    paint: {
      "fill-color": ["get", "fill"],
      "fill-opacity": ["get", "fillOpacity"],
    },
  });

  map.addLayer({
    id: "hex-stroke",
    type: "line",
    source: "hexes",
    paint: {
      "line-color": ["get", "stroke"],
      "line-width": 1,
      "line-opacity": 0.8,
    },
  });
}

export default function MapLibreMap({
  center,
  zoom = 15,
  hexes,
  onHexClick,
}: MapLibreMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [],
      },
      center: [center[1], center[0]],
      zoom,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right",
    );

    map.on("load", () => {
      map.addSource("osm", {
        type: "raster",
        tiles: [
          "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
          "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
          "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
        ],
        tileSize: 256,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      });
      map.addLayer({ id: "osm", type: "raster", source: "osm" });
      addHexSourceAndLayers(map, hexes);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const update = () => {
      const source = map.getSource("hexes") as maplibregl.GeoJSONSource | undefined;
      if (source) {
        source.setData(generateHexGeoJSON(hexes));
      } else if (map.isStyleLoaded()) {
        addHexSourceAndLayers(map, hexes);
      }
    };

    if (map.loaded()) {
      update();
    } else {
      map.once("load", update);
    }
  }, [hexes]);

  useEffect(() => {
    if (!onHexClick) return;
    const map = mapRef.current;
    if (!map) return;

    const handler = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      const features = map.queryRenderedFeatures(e.point, { layers: ["hex-fill"] });
      const cell = features[0]?.properties?.cell as string | undefined;
      if (cell) {
        const hex = hexes.find((h) => h.cell === cell);
        if (hex) onHexClick(hex);
      }
    };

    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [hexes, onHexClick]);

  return <div ref={containerRef} className="h-full w-full" />;
}

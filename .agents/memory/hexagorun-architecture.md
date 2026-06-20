---
name: HexaGoRun architecture
description: Key decisions and gotchas for the HexaGoRun GPS running PWA built in this project.
---

## Single-user design
- All API routes hardcode `USER_ID = 1`; no auth layer.
- GET `/api/profile` auto-inserts a default profile if none exists — no separate seed step needed.

## Key package decisions
- `react-leaflet` + `leaflet` + `h3-js` installed in `@workspace/hexagorun`
- `@types/leaflet` must be installed as a devDependency — without it, TypeScript errors on all MapContainer/TileLayer/Polyline props
- `framer-motion`, `recharts`, `date-fns`, `wouter` all installed as dependencies

## H3 hexagons
- Resolution 9 (~0.1 km² per cell) used throughout
- `latLngToCell(lat, lng, 9)` to compute cell from GPS point
- `cellToBoundary(cell)` returns `[lat, lng][]` — map to `[lat, lng] as [number, number][]` for Leaflet Polygon
- Hexagons saved in bulk via POST `/api/hexagons` at run completion, deduped server-side

## DB schema
- `profiles` — auto-increments, id=1 is the default user
- `runs` — status: active|paused|completed; route_points stored as JSONB
- `hexagons` — unique h3_index per user enforced at API layer (not DB constraint)
- `goals` — type: distance|runs|time|hexagons|streak; period: daily|weekly|monthly|custom

## Voice feedback
- `window.speechSynthesis`, lang `pt-BR`, every 1km during active run
- Announces: distance, pace (min:sec), random motivational phrase in Portuguese
- Stored in localStorage key `hexagorun-settings`; volume controlled via settings page

## Theme
- Stored in localStorage key `hexagorun-theme`; ThemeProvider reads on mount
- Primary color: `hsl(80, 100%, 50%)` = electric green (#CCFF00)
- Bottom nav hidden on `/run` route (fullscreen map)

## Generated types usage
- Import hooks from `@workspace/api-client-react`
- For component prop types, use `ListGoalsQueryResult[number]`, `GetWeeklyRankingsQueryResult[number]` etc.
- Never use complex `ReturnType` conditionals — TypeScript can't resolve them cleanly with generic hooks

**Why:** Complex conditional types on generic hook return values resolve to `never` in TypeScript.
**How to apply:** Import the `*QueryResult` type exports from the generated API file and index into them.

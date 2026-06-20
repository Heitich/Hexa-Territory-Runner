# HexaGoRun

GPS running app with hexagonal territory conquest — track runs, capture H3 hexagons on a real-time map, get voice feedback in pt-BR, and conquer your neighborhood grid.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied to /api)
- `pnpm --filter @workspace/hexagorun run dev` — run the frontend (port 23445, proxied to /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui + framer-motion + Leaflet + react-leaflet + h3-js + recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for all endpoints)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas
- `lib/db/src/schema/` — Drizzle ORM schema (profiles, runs, hexagons, goals)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/hexagorun/src/pages/` — React pages (dashboard, run, history, hexagons, rankings, goals, profile, settings)
- `artifacts/hexagorun/src/components/` — shared components (bottom-nav, theme-provider, shadcn/ui)

## Architecture decisions

- Single user app (userId=1, no auth) — profile is auto-created on first GET /api/profile
- H3 hexagon resolution 9 (~0.1 km² per cell) used for territory capture
- Route points stored as JSONB in runs table; hexagons stored separately in hexagons table
- Voice feedback via window.speechSynthesis in pt-BR, announced every 1km during active run
- Theme stored in localStorage key "hexagorun-theme"; active run ID in "hexagorun-active-run"
- Bottom nav hidden on /run page (fullscreen map mode)

## Product

- Dashboard — stats overview, weekly bar chart (recharts), recent runs list
- Run — fullscreen Leaflet map, real-time GPS tracking, H3 hexagon polygon overlay, voice feedback, start/pause/stop controls
- History — list of completed runs with delete, links to detail pages
- History Detail — run route map with polyline + hexagons, full stats breakdown
- Territory Map — all captured hexagons on Leaflet map, coverage stats
- Rankings — weekly/monthly leaderboard tabs
- Goals — create/delete goals with progress bars (distance/runs/time/hexagons/streak)
- Profile — editable name/bio, lifetime stats, level progress bar
- Settings — dark/light theme toggle, voice on/off, volume slider, announcement interval

## User preferences

_None yet recorded._

## Gotchas

- Always run codegen after changing `openapi.yaml` before typechecking
- Profile GET auto-creates the default profile if none exists (no separate seed needed)
- react-leaflet requires `@types/leaflet` installed for TypeScript to not error on MapContainer props
- Run `pnpm --filter @workspace/db run push` after schema changes

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

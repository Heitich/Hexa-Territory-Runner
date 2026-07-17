---
name: Route aliases for Orval generated hooks
description: The generated API hooks call specific URL paths that may differ from manually written routes
---

Orval generates hook names from OpenAPI operationIds, and calls URL paths exactly as defined in the spec. When route files use different paths than the spec, the frontend gets 404s.

**Why:** The OpenAPI spec defines `/rankings/global` but the backend route was `/rankings`. The generated `useGetGlobalRanking` hook calls `/api/rankings/global` not `/api/rankings`.

**How to apply:** Always add route aliases that match the generated hook URLs. Current aliases added:
- `/rankings/global` → global leaderboard
- `/rankings/regional` → regional leaderboard  
- `/rankings/nearby` → nearby players
- `/seasons/active` → alias for /seasons/current
- `/social/feed` + `/social/feed/:id/like` → aliases for /feed
- `/notifications/:playerId/read` → alias for /notifications/read
- `/achievements/player/:playerId` → alias for /players/:id/achievements
- `/marketplace/inventory/:playerId` → alias for /players/:id/inventory
- `/players/:id/stats` and `/players/:id/location` → new routes in players.ts
- `/territories/summary` → territory stats endpoint
- `/guilds/:id/stats` → guild stats endpoint
- `/wars/:id/surrender` → surrender endpoint

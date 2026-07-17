---
name: Seed idempotency
description: How to make the seed script safe to re-run without duplicate key errors
---

Use `TRUNCATE TABLE "{t}" RESTART IDENTITY CASCADE` instead of `DELETE FROM "{t}"`.

**Why:** PostgreSQL serial/sequence IDs do NOT reset with DELETE. After deleting and re-inserting, new rows get IDs continuing from where the old ones left off (e.g., after deleting rows 1-8, new rows start at 9). Frontend code hardcoded to `PLAYER_ID = 1` then fails to find the player with 404.

**How to apply:** In the seed script, iterate through tables in FK-safe dependency order (children first, parents last) and use TRUNCATE RESTART IDENTITY CASCADE. Fall back to DELETE if TRUNCATE fails.

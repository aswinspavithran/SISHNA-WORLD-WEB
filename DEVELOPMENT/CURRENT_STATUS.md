# SISHNA WORLD — CURRENT STATUS
- Date: 2026-12-13 (session 2)
- Branch: develop | Build: `npm run build` PASSES (Next 15.5.29)
- Active task: TASK-006 IN PROGRESS (4 of 8 regions playable)

## Completed since session 1
- TASK-005 cloud extension: Firebase sync layer (pull newer-wins, debounced push, toggle, status pill)
- TASK-006 partial: region registry (lib/game/regions.ts), WorldManager scene switching,
  region-aware ground/obstacles/interactables in PlayerController (circle + AABB colliders),
  World Map panel with fast travel, **Dream Carnival** + **Neon City** fully built
- Shared enterProfile session flow (login + session restore now identical)

## Playable right now
Paradise Island (3 chests) · Dream Carnival (2 chests) · Neon City (2 chests) · Mystery Forest (2 chests) — switch via World Map

## Session 2b fixes (f02aa34)
- PIN screen now has explicit "UNLOCK & ENTER WORLD" button (user bug report: no button after PIN)
- Fixed auto-submit closure that sent only 4 digits to the server
- Cloud/auth calls hard-capped (6s auth guard, 4s login merge) so login can never hang

## Blocked on user (Firebase)
Anonymous auth disabled on sishna-world project (verified: auth/admin-restricted-operation).
To activate cloud saves: 1) Firebase console → Authentication → Sign-in method → Anonymous → Enable.
2) Deploy firestore.rules (firebase deploy --only firestore:rules).
Until then, cloud status shows "enable Anonymous auth" and local IndexedDB saves work fully offline.

## Next
- TASK-006: build Snow Adventure, Ocean World, Galaxy Zone (+ mansion TASK-011)
- Then TASK-007 (arcade 24 games)

## Honest limitations
- Cloud sync dormant until provider enabled (code complete + tested to that boundary)
- Regions unbuilt: mystery_forest, snow_adventure, ocean_world, galaxy_zone, mansion
- Audio system still pending (TASK-016)
- Vercel prod env needed: PROFILE_PINS, SESSION_SECRET, NEXT_PUBLIC nothing (firebase config is in code by design)

## Session 3 — realism pass
- Added: ACES tone mapping, soft shadows, procedural IBL, HDR bloom + vignette (quality-gated)
- Procedural canvas textures (facades, fabric, grass, wood, speckle) + organic merged geometry
- Paradies Island: slope-aware rock/snow coloring, reflective PBR water, palm fronds, noisy crowns
- Neon City: setback towers, glowing window facades, sidewalks, lane dashes, antennas
- Carnival: striped stalls, ferris rim bulbs, grass/sand ground textures
- Mystery Forest: moss ground texture, organic tree crowns

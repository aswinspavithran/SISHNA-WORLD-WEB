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


## Session 4 (2026-12-13) — Vercel live + visual asset pipeline + character realism

1. **Vercel production LIVE**: https://sishna-world.vercel.app (TASK-019 DONE). Framework fixed to Next.js, PROFILE_PINS + SESSION_SECRET env vars set server-side, production deploy from develop verified end-to-end (login/session/rate-limit).
2. **Visual asset pipeline (TASK-022, batch 1)**: 9 AI-generated WebP assets in public/assets/** per naming convention; DEVELOPMENT/ASSET_MANIFEST.md (design system + prompts); GameButton interactive component with full state support wired into login CTA, loading screen, world-map cards, avatar save.
3. **Character realism (TASK-023)**: Avatar3D.tsx fully rebuilt as a detailed human — face (eyes/blink/iris/brows/nose/lips/ears), layered hair, hands with individual fingers, clothing (tee/collar/sneakers), hierarchical joint rig with damped animation system (idle/walk/run/jump/turn + wave/talk/celebrate gestures, look-around, pupil tracking). Awaiting visual QA.
4. Firebase (TASK-021) still blocked on user: anonymous auth enable + rules deploy.
5. Fantasy login redesign (fix for "login page not visible"): root cause was absolutely-positioned background layers painting over static profile cards (missing z-order). ProfileSelect rebuilt — content now z-10 above parallax backdrop; added rotating magic circle, seeded twinkling starfield + shooting star, drifting glow orbs, mouse parallax, crest profile cards with hover shine, gem PIN slots with pop animation, glowing lettered keypad, pulsing shine-sweep unlock CTA, self-hosted Cinzel Decorative (display) + Quicksand (body) fonts via @fontsource (offline/preview-safe). Pushed a01061f, production redeployed and verified (dpl_Dm6GoneWn5iJxHzYAp3v1wkMkYZi PROMOTED).

## Session 5 (2026-12-13) — reference-driven identity, wardrobe foundation, Paradise landmarks

1. **Mandatory references committed**: DEVELOPMENT/references/{Sishna and Aswin Character Sheets.png, Sishna World_ Paradise Island Map.png}; CHARACTER_BIBLE/WORLD_BIBLE/ASSET_BIBLE updated with canonical identity specs, the 9-location Paradise map table, and reference-priority rules (TASK-024/025/026 added).
2. **Identity system (TASK-025)**: lib/game/wardrobe.ts IDENTITY_PRESETS (Sishna = maroon kurta/cream salwar/ponytail/backpack, Aswin = black shirt/grey jeans/curly hair/backpack); AvatarConfig extended (pantsColor/hairStyle/dress/backpack/skinTone, optional so v1 saves stay valid); defaultSave(saveId) applies the per-profile identity; Avatar3D renders ponytail/long/curly hair variants, kurta/saree(+pallu)/gown overlays, backpack, stride damping inside long dresses.
3. **Wardrobe foundation (TASK-026)**: 20 items across identity/casual/traditional (incl. Kerala Kasavu + silk sarees)/western/special; Avatar Studio wardrobe tabs apply outfit-only patches to the draft — face/body identity never changes.
4. **Paradise Island landmarks (TASK-024)**: shared PARADISE_LANDMARKS layout (village SW, mystic arch W, ruins center-S, lighthouse SE, beach pier E) exported from regions.ts and used by BOTH renderer and collision — 5 terracotta-roof houses, striped lighthouse with lamp light, ruins gate/stairs/broken columns, glowing purple portal arch, pier with moored boats.
5. **Preview proxy fix**: allowedDevOrigins now uses bare-hostname wildcard `*.e2b.app` (Next matches hostname, not full URL — full URL had flipped warn→block and 403'd all preview assets; verified CSS/JS 200 with preview Origin).

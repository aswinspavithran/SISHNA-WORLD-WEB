# TECHNICAL_ARCHITECTURE — SISHNA WORLD

## Stack
Next.js (App Router) + React + TypeScript + Tailwind CSS v4;
Three.js + @react-three/fiber + @react-three/drei (GLB/GLTF, AnimationMixer, WebGL);
Zustand (game state) + Framer Motion (UI); IndexedDB (saves) + LocalStorage (settings);
Next.js route handlers = secure backend (PIN verification, sessions, dev authorization);
Firebase/Firestore = optional cloud backup when env configured (offline-first without it).
Deploy: GitHub + Vercel. No paid APIs. No multiplayer. No external AI.

## Security model (two profiles)
- PINs live ONLY in server env (PROFILE_PINS / hashed). Never in client JS.
- POST /api/auth/login → server verifies PIN (constant-time compare of SHA-256),
  rate-limits (5 fails → 60s lockout per IP+profile), sets httpOnly signed session
  cookie { profileId, role, exp } HMAC-SHA256 with SESSION_SECRET.
- Client trusts NO browser-supplied role: /api/auth/session returns server truth.
- /api/dev/* routes require session.role === 'developer' (server-side). SISHNA cannot access.
- Saves keyed by profile: IndexedDB namespace per profile
  (sishna_world__sishna_player_save / sishna_world__aswin_developer_save);
  Firestore paths players/{saveId}/progress when cloud enabled.

## Module map (never one giant component)
- app/ — routes, API handlers (auth, dev verify, future cloud save)
- components/profile/ — profile selection, PIN entry
- components/intro/ — cinematic intro, loading screen
- components/game/ — GameShell (persistent canvas + overlays)
  - player/ — PlayerController, Avatar, input (keyboard + mobile joystick), camera rig
  - world/ — regions (ParadiseIsland first), terrain, water, vegetation, sky/day-night
  - ui/ — HUD, nav, interaction prompts
- components/dev/ — ASWIN-only overlay panel (tabs: world/quest/minigame/birthday/save/debug)
- lib/auth/ — session signing, rate limit, profiles
- lib/save/ — IndexedDB wrapper, autosave, import/export
- stores/ — profileStore, saveStore, settingsStore, uiStore, devStore

## Performance
Lazy per-region scene loading, InstancedMesh, frustum culling, resolution scale,
graphics presets LOW/MED/HIGH/ULTRA with auto-detect + manual override,
debounced saves (10–15s + event-driven), avoid re-renders in useFrame loops,
error boundaries so a failed region/game never crashes the app.

## Save schema (per profile, v1)
{ version, world, position{x,y,z}, rotation, camera, checkpoint, quests, unlockedRegions,
  discoveredLocations, collectibles, coins, gems, tickets, avatar, pets, mansion,
  miniGameScores, achievements, familyProgress, companionPrefs, birthdayProgress,
  memoryWorldProgress, specialSurpriseProgress, settings, lastSaved }

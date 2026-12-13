# SISHNA WORLD — MASTER TASK LIST
Central tracker. Format: Task ID | Title | Assigned AI | Status | Files | Subtasks | Deps | Tests | Bugs | Commit | Next.

## TASK-001 — Stage 1: Project scaffold + docs foundation
- Assigned AI: LM Arena (session 2026-12-13)
- Branch: develop
- Status: DONE
- Required files: package.json, tsconfig, next config, tailwind, app shell, bibles, dev docs
- Created: (pending) Modified: (pending)
- Completed subtasks: [x] repo inspected [x] branch develop created [x] GAME/CHARACTER/WORLD/ASSET/GAMEPLAY/TECHNICAL docs [x] DEVELOPMENT_RULES
- Completed subtasks (cont): [x] Next.js 15 + R3F 9 + Tailwind 4 scaffold [x] npm run build passes [x] pushed
- Dependencies: none
- Testing: npm run build PASSED (4 routes, 0 errors)
- Known bugs: none
- Latest commit: f47fca7
- Next action: none (complete)

## TASK-002 — Stage 2: Two-profile auth + sessions + dev authorization
- Status: DONE (2a28c53) — server PIN verify, HMAC sessions, 5-fail lockout, /api/dev gate, PIN pad UI
- Required: app/api/auth/*, lib/auth/*, components/profile/*, rate limiting, signed httpOnly cookies, /api/dev gate

## TASK-003 — Stage 3: Intro, loading screen, avatar selection, main menu shell
- Status: DONE (85b580a) — loading progress, cinematic intro, avatar picker, 11-item nav shell

## TASK-004 — Stage 4: Player controller, camera, collision, Paradise Island
- Status: DONE (f47fca7) — WASD+joystick, jump/sprint, orbit camera, circle colliders, terrain, water, instanced vegetation, 3 chests + sign + portal interactables

## TASK-005 — Stage 5: IndexedDB save system, autosave, import/export, Continue Adventure
- Status: DONE for local (9dcf8e1) — per-profile DB namespaces, 12s autosave, export/import, session resume. Cloud Firestore sync pending (needs Firebase env, see TASK-019)

## TASK-006 — Stage 6: World map + remaining 7 regions
- Status: IN PROGRESS (5b3ada8) — DONE: region registry, world-map fast travel panel, region-aware physics/ground/obstacles, Dream Carnival (ferris wheel, carousel, bumper cars, stalls, balloons), Neon City (blocks, neon strips, signs, hover cars, grid streets). DONE also: Mystery Forest (enchanted trees w/ rune rings, glowing mushroom instances, ruins, sealed secret door, puzzle chamber, glowing pond + waterfall, fireflies, 2 chests). PENDING: Snow Adventure, Ocean World, Galaxy Zone, mansion (planned)

## TASK-007 — Stage 7: Arcade 24 games
- Status: PENDING (depends TASK-003)

## TASK-008 — Stage 8: Jyothi Engineering College + time scenarios + NPCs + 24 college games
- Status: PENDING (depends TASK-006)

## TASK-009 — Stage 9: GEC / Huggamug / Rapid Tech + story unlock system
- Status: PENDING (depends TASK-008)

## TASK-010 — Stage 10: Aswin companion AI + scooter + exit choice
- Status: PENDING (depends TASK-009)

## TASK-011 — Stage 11: Mansion + family + pets + avatar studio
- Status: PENDING (depends TASK-004)

## TASK-012 — Stage 12: Missions, rewards, collectibles, achievements, Random Fun Center
- Status: PENDING (depends TASK-003)

## TASK-013 — Stage 13: Birthday Adventure (7 stars, treasure room)
- Status: PENDING (depends TASK-006)

## TASK-014 — Stage 14: Aswin's Special Surprise (8 phases, candle mic/touch, cake cutting)
- Status: PENDING (depends TASK-010, TASK-013)

## TASK-015 — Stage 15: Developer panel tabs + save management + debug
- Status: PENDING (depends TASK-002, TASK-005)

## TASK-016 — Stage 16: Audio system + settings panel
- Status: PENDING (depends TASK-003)

## TASK-017 — Stage 17: Performance presets, mobile optimization, error boundaries
- Status: PENDING (depends TASK-004)

## TASK-018 — Stage 18: QA — acceptance tests 1–10, mobile/desktop matrix
- Status: PENDING (depends all)

## TASK-019 — Stage 19: Production build + Vercel deployment
- Status: DONE (2026-12-13) — LIVE at https://sishna-world.vercel.app (production deploy dpl_GWHqTByBYcJzEG6UsfF5wKSA9tCr from develop@e77e331, build 70s, PROMOTED)
- Fixed: Vercel project framework was "Other" (caused STATIC_BUILD_NO_OUT_DIR static-site failure) → set to Next.js; production branch was github-connection-test → production deployed from develop (user should switch Production Branch to develop in dashboard for auto-deploys)
- Server env vars created on Vercel (encrypted): PROFILE_PINS, SESSION_SECRET
- Verified live: homepage 200, ASWIN/SISHNA login 200, session cookie roundtrip, wrong PIN 401, rate limit active

## TASK-020 — Stage 20: ECE faculty NPC system at GEC (8 faculty + Lalu Sir ROS Lab + schedules)
- Status: PENDING (depends TASK-009)


## TASK-021 — Firebase cloud save sync
- Assigned AI: LM Arena
- Status: IN PROGRESS (039c516, 6ba3890)
- DONE: firebase SDK, lib/cloud/{firebase,sync}.ts, anonymous auth attempt + graceful auth-needed status, pull-merge newer-wins on login, debounced push after local saves, cloud backup toggle + status pill, firestore.rules + firebase.json
- BLOCKED ON USER: enable Anonymous sign-in (Firebase console → Authentication → Sign-in method → Anonymous → Enable) and deploy rules (`firebase deploy --only firestore:rules` or console paste)
- Verified: build passes; SDK confirmed auth/admin-restricted-operation until provider enabled
- Next: after provider enable — live sync test, then optional firebase-admin custom tokens for per-uid isolation


## TASK-022 — AI-generated visual asset pipeline
- Assigned AI: LM Arena
- Status: IN PROGRESS (batch 1 done)
- DONE batch 1: design system (palette/style/lighting tokens), naming convention, folder structure public/assets/{backgrounds,birthday,worlds,ui/buttons,ui/icons,characters,collectibles,audio}, 9 WebP assets generated (main menu bg, loading bg, birthday bg, 4 region thumbs, 2 button plates), DEVELOPMENT/ASSET_MANIFEST.md with exact prompts, GameButton component (hover/pressed/disabled/focus-visible/touch states, live text over plate art), wired: login backdrop, loading backdrop, world-map region cards, UNLOCK CTA, SAVE LOOK, switch profile
- NEXT batch 2: remaining region thumbs, arcade/mansion/avatar-studio backgrounds, achievement art, collectible/inventory icons, decorative frames, bg_surprise, mobile variants
- Acceptance: art-directed screens, no flattened screenshots, all buttons interactive + keyboard/touch accessible, every asset listed in manifest

## TASK-023 — Critical character realism upgrade (human-like 3D avatars)
- Assigned AI: LM Arena
- Status: IN PROGRESS (humanoid rig v1 done, pending visual QA)
- DONE: full rewrite of components/game/player/Avatar3D.tsx — no more capsules/spheres-only body:
  - Head: shaped skull + jaw, ears, nose (bridge/tip/nostrils), lips (upper/lower), eyebrows, eyes with sclera/iris/pupil/highlight + tracking groups, blinking eyelids (random 2.1–5.5s), layered hair (volume, fringe, side locks, ponytail)
  - Body: neck, t-shirt torso with collar + deltoids, arms with sleeves/elbows/wrists, hands with palms + 4 fingers × 2 phalanges + thumb each, legs with knees + jeans + sneakers (sole/toe)
  - Rig: hierarchical joints (hips/knees/shoulders/elbows/spine/neck/head) with damped pose system
  - Animations: idle breathing + weight sway, walk, run (lean + stride), turn lean (direction-change detection), jump tuck (vertical velocity), wave/talk/celebrate gestures (optional prop), look-around head tracking, eye pupil tracking, random blinking — all transitions damped (no teleporting)
  - Materials shared/disposed via useMemo; castShadow on major meshes
- API: <Avatar3D /> unchanged; new optional props avatarOverride + gesture (for companion/NPC reuse in TASK-010/008)
- NEXT: visual QA from front/side/back (user eyes on dev server), NPC/companion instances with per-character configs, sitting/holding poses when contexts land (mansion/college stages)
- Acceptance test (user): walk/run/turn/idle in game; face/hands/fingers/clothing visible; human silhouette, not primitive shapes; performance OK on laptop + mobile

## TASK-024 — Paradise Island: 9 canonical locations (per reference map)
- Assigned AI: LM Arena
- Status: IN PROGRESS (spec committed; landmarks partial)
- Reference: DEVELOPMENT/references/Sishna World_ Paradise Island Map.png (layout source of truth)
- Scope: Island Village, Mystic Forest, Golden Beach, Paradise Lake, Waterfall Valley, Ancient Ruins, Crystal Peak, Sky Islands, Lighthouse Point — connected terrain, collision, interactions, per WORLD_BIBLE table
- Next: terrain zones + landmark geometry per location, then interaction/collision verification pass

## TASK-025 — Base characters per reference sheet (Sishna & Aswin)
- Assigned AI: LM Arena
- Status: IN PROGRESS
- Reference: DEVELOPMENT/references/Sishna and Aswin Character Sheets.png
- DONE: identity presets (lib/game/wardrobe.ts), AvatarConfig extended (pantsColor/hairStyle/dress/backpack/skinTone), Avatar3D renders ponytail/long/curly hair, kurta/saree/gown dresses, backpack, per-profile default saves
- Next: visual QA vs sheet, stubble shading for Aswin, expression states (smile/laugh) on the rig

## TASK-026 — Modular clothing / wardrobe system
- Assigned AI: LM Arena
- Status: IN PROGRESS (foundation)
- DONE: lib/game/wardrobe.ts (categories: identity, casual, traditional incl. sarees/Kasavu, western, special), AvatarPanel wardrobe tabs applying item patches to draft avatar, dress overlay meshes on base rig
- Next: saree drape variants + pallu animation, accessories (earrings/bangles), preview rotate/zoom, favourites, full item catalogue

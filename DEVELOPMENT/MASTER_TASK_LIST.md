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
- Status: PENDING (depends TASK-018)

## TASK-020 — Stage 20: ECE faculty NPC system at GEC (8 faculty + Lalu Sir ROS Lab + schedules)
- Status: PENDING (depends TASK-009)


## TASK-021 — Firebase cloud save sync
- Assigned AI: LM Arena
- Status: IN PROGRESS (039c516, 6ba3890)
- DONE: firebase SDK, lib/cloud/{firebase,sync}.ts, anonymous auth attempt + graceful auth-needed status, pull-merge newer-wins on login, debounced push after local saves, cloud backup toggle + status pill, firestore.rules + firebase.json
- BLOCKED ON USER: enable Anonymous sign-in (Firebase console → Authentication → Sign-in method → Anonymous → Enable) and deploy rules (`firebase deploy --only firestore:rules` or console paste)
- Verified: build passes; SDK confirmed auth/admin-restricted-operation until provider enabled
- Next: after provider enable — live sync test, then optional firebase-admin custom tokens for per-uid isolation

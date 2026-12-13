# SISHNA WORLD — MASTER TASK LIST

Status legend: [x] done · [~] partial · [ ] planned

## 1. Foundation
- [x] Next.js 14 + TypeScript + three.js + zustand project
- [x] Design system (globals.css): palette, frames, buttons, panels, HUD
- [x] State machine (intro → avatar → menu → world/arcade/surprise/pet/mansion/achievements/settings)
- [x] Save system: IndexedDB + localStorage mirror + debounced writes + export/import/reset
- [x] Firebase config + optional cloud backup (fails silently, offline-first)
- [x] Procedural audio engine: per-mood generative music + SFX (click/pickup/reward/achievement/blow/fireworks)

## 2. Visual asset pipeline
- [x] ASSET_BIBLE.md: naming convention, manifest, AI slot spec
- [x] AI generation pipeline scripts (rate-limit friendly) + procedural fallback art for every slot
- [x] Crafted logo (gold typography), button plates, panel frames
- [x] Stylized background scenes (sunset island, night garden, neon skyline, …)
- [x] Provided art integrated: Paradise Island map, character sheets
- [~] AI-generated replacements for background/card slots (service rate-limited during build — slots and prompts documented in ASSET_BIBLE §5, pipeline ready)

## 3. Characters (realistic humans, no primitives)
- [x] Sishna — textured human female (Mixamo Michelle), 1.62m normalized
- [x] Aswin — photoreal scanned human male (Avaturn), dark shirt + jeans look
- [x] 10 NPC humans from the same rigged models with clothing tint variants (Anusree, Aravind, Mubi, Farah, Amal, Gouri, Kiran, Sneha, Firoz, Professor Devan)
- [x] True world-space animation retargeting (scripts/retarget_michelle.mjs) — Idle/Walk/Run/Cheer/Talk/Samba
- [x] Animation state machine with crossfade + alias fallbacks
- [x] Skeletal rigs verified: face, hands w/ fingers (65-joint), legs, clothing
- [x] Companion AI: follow/walk/run/catch-up/teleport recovery/idle look-at
- [x] NPC wandering + interaction lines + wave on greet
- [ ] Facial morph-target expressions (blend shapes present on gentleman; full FK faces pending)
- [ ] Additional clips: sit, stand-up, jump-and-fall (currently aliased to Idle)

## 4. Paradise Island (real 3D geometry — never a fake background)
- [x] Procedural island terrain with vertex-coloured beach→grass→rock→snow bands
- [x] Animated ocean (vertex waves), gradient sky dome, canvas clouds, fog, day/night cycle
- [x] 8 zones: Island Village, Mystic Forest, Golden Beach, Crystal Peak, Waterfall Valley, Ancient Ruins, Sky Islands, Lighthouse Point
- [x] Village houses, lanterns, cafe; glowing mushrooms + fireflies forest; crystals peak; waterfall + bridge; ruins with runes; rotating lighthouse beam; floating sky islands + magic portal (two-way teleport)
- [x] Instanced flowers, palms, rocks; shadow casting; quality presets (low/med/high)
- [x] Third-person controller: WASD/arrows, mouse-drag camera, wheel zoom, sprint, jump, gravity, collision circles, terrain clamp
- [x] Mobile: virtual joystick + jump/run/interact buttons + touch camera
- [x] Collectibles: coins, gems, hearts, 7 birthday stars (persistent)
- [x] Interactables: welcome sign, cafe, bench, telescope, ancient chest, sky portal
- [x] Minimap (SVG) + zone detection + HUD chips
- [x] Balloons + fireworks + celebration dance system

## 5. Arcade (14 fully playable games)
- [x] Memory Match, Whack-a-Mole, Reaction Test, Number Puzzle (8-puzzle), Word Guess, Maze Escape, Bubble Pop, Flappy Flying, Match Three, Treasure Hunt, Endless Runner, Rhythm Tap, Island Bowling, Penalty Shootout
- [x] Shared shell: best score, plays, coin rewards, high-score detection, achievements
- [ ] Remaining 10 of the 24-game target (roadmap: kart race, fishing, cooking, jigsaw, block puzzle, archery, basketball, snowboard, space survival, football league)

## 6. Birthday adventure
- [x] 7 hidden birthday stars across the island
- [x] Completion cinematic: dance, fireworks, editable message (BIRTHDAY_MESSAGE in config.ts), replayable
- [x] Main world stays playable without the storyline

## 7. Aswin's Special Surprise ("Our Memory World")
- [x] Phase 1 Mysterious Invitation (exact doc copy)
- [x] Phase 2 Secret Garden: night sky, glowing flowers, fireflies, butterflies, 3 garden stars, treasure chest + golden key, portal unlock
- [x] Phase 3 Special Birthday Room: cake, candles, balloons, fairy lights, gifts, golden dust
- [x] Phase 4 Make a Wish (honour-based, private input stored locally, skip allowed)
- [x] Phase 5 Candle blowing: microphone (Web Audio, local-only) + press-and-hold fallback, progressive extinguish, confetti
- [x] Phase 6 Cake cutting: knife → slices separate → celebration
- [x] Phase 7 Aswin's personal message: typewriter + recorded voice (assets/audio/aswin_message.mp3), editable in config.ts
- [x] Phase 8 Bonus secrets: hidden message, wish generator, funny challenges, trophy
- [x] Permanent Aswin companion inside the surprise (no skip/hide), stuck-recovery
- [x] Exit companion choice ("YES, COME WITH ME") per spec §27

## 8. Meta systems
- [x] Achievements (12) with popup toasts
- [x] Pet world: adopt/naming, feed/play/groom, decaying stats
- [x] Mansion: 10 purchasable decorations with coin economy
- [x] Avatar studio: character sheets + outfit selection (persisted)
- [x] Settings: volumes, sensitivity, quality, fullscreen, save export/import, guarded reset
- [x] "Created with care by Aswin." credit across screens

## 9. Deployment
- [x] Production build passes (Next.js standalone)
- [x] Assets: all referenced paths exist (no fake paths)
- [x] Push to GitHub develop → Vercel auto-deploy pipeline
- [ ] Vercel deployment protection (SSO) must be disabled by Aswin for public access — see CURRENT_STATUS.md

## 10. Known follow-ups
- [ ] Replace procedural background/card art slots with AI art when the generation service quota resets (pipeline ready, see ASSET_BIBLE §5)
- [ ] More NPC schedules (day/night routines) and college memory world (Jyothi College) as phase 2 content
- [ ] Kart racing / fishing / cooking games toward the 24-game target
- [ ] Facial expression morphs wired to dialogue

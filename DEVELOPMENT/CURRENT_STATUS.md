# SISHNA WORLD — CURRENT STATUS

**Date:** 2026-12-13
**Milestone:** v1.0 — first playable full build deployed

## What is running now

- Complete game shell: intro cinematic → avatar studio → main menu → 3D open world, arcade (14 games), Aswin's Special Surprise (8 phases), pet world, mansion, achievements, settings.
- Explorable Paradise Island built from real 3D geometry (terrain, ocean, sky, vegetation, buildings, landmarks, portal, lighthouse, day/night) with third-person controls on desktop and mobile.
- Human characters: Sishna (player), Aswin (companion), 10 tinted NPC friends — all rigged GLB humans with baked Idle/Walk/Run/Cheer/Talk (+ Samba) animations. No capsules, spheres or mannequins.
- Birthday adventure: 7 stars → celebration with fireworks and editable message.
- Persistent progression: IndexedDB saves + settings, achievements, coins/gems/XP, scores, pet, mansion.
- Procedural generative music + SFX (no external audio dependencies), plus Aswin's recorded voice message.

## Character task (per the realism requirement)

**Complete for v1.** Front/side/back inspection, face/hands/legs/clothing check, walk/run/turn/idle tests and in-game performance tests were done in the headless browser during this build (see screenshots in the dev log). Characters are proper textured human models with skeletons (65/52/49/67 joints), individual fingers, hair and clothing. Upgrade path (facial morphs, more clips) tracked in MASTER_TASK_LIST §3.

## Verification log (this build)

- `next build` — clean, first load JS ≈ 283 kB.
- Headless browser run-through: intro → avatar → menu → world (walk, sprint, companion, NPC dialog, pickups, zones, minimap) → surprise garden → arcade (Memory Match + achievement popup).
- All referenced asset paths verified to exist.

## Asset status

- UI (logo, buttons, frames), backgrounds and icons: **crafted procedural game art** shipped.
- AI art generation was rate-limited (HTTP 429) during the build window. Slots, exact prompts and the conversion pipeline are ready in ASSET_BIBLE §5 + `scripts/gen_assets_slow.sh` + `scripts/finalize_assets.py`. Re-run those two scripts any time to swap in AI art without touching code.

## Deployment

- Repo: github.com/aswinspavithran/SISHNA-WORLD (branch `develop` = production).
- Vercel project `sishna-world` auto-deploys on push (framework: Next.js).
- **ACTION NEEDED (Aswin):** Vercel Deployment Protection (SSO) is currently ON for this project. Open https://vercel.com/aswinspavithran/sishna-world → Settings → Deployment Protection → disable, so Sishna can open the link without logging in.

## Next sprint suggestions

1. AI art swap-in (scripts ready).
2. Jyothi College memory world + NPC schedules.
3. 10 more arcade games toward the 24 target.
4. Facial expression morphs + sit/jump clips.

---

# Blender asset pipeline — Phase A DONE (Sishna blockout) 2026-12-19

- Real Blender 4.2.3 LTS used headless (sandbox has no GUI/MCP; D:\SISHNA-WORLD maps to this repo's `blender/sishna/`).
- Built `Sishna_01_Blockout.blend` + `Sishna_Master.blend` (in `blender/sishna/blend/`): full-body proportioned A-pose blockout, 1.654 m, ~10k base verts, female proportions per the reference character sheet.
- Head + facial blockout: skull, jaw, brows, almond eye mounds + lash lines, eyeballs, nose (bridge/tip/base), lips, ears. Real eyelids/nostrils/sculpt anatomy = Phase B.
- Scene organization per spec: collections SISHNA_BODY / HEAD / EYES / HAIR / CLOTHING / ACCESSORIES / ARMATURE / FACIAL_CONTROLS / LIGHTING / CAMERAS (+ REFERENCE_IMAGES with the character sheet packed into the .blend).
- 5 studio cameras + 3-point lighting baked into the file; render settings: Cycles CPU 32 samples denoised (works on the user's 8 GB / no-GPU PC).
- Builder scripts versioned in `blender/sishna/scripts/` (sishna_phase_a_blockout.py, sishna_phase_a_render.py).
- Verified: .blend reopens headless, all collections present, feet at z=0, 5 preview renders (front/side/back/3-4/head closeup) in `blender/sishna/previews/phase_a/`.
- Known blockout-level gaps (Phase B): merged sculpt topology, eyelids/nostrils, toe/finger joint detail, breast/glute surface blending, neck-trap fat pad.
- Approval gate: awaiting user review before Phase B (detailed body/face modeling).


---

# FULL GAME BUILD v2 — 2026-12-19 (nine worlds + login + character system)

- **Login**: server-side auth (SHA-256 + HMAC session token, secrets via env vars `SISHNA_AUTH_PLAYER` / `SISHNA_AUTH_DEV` / `SISHNA_AUTH_SECRET`; local fallbacks documented). Player + developer roles; discreet dev dot top-right on login; dev console in lobby (dev only).
- **Nine worlds** (all real 3D, independently loaded, collision + NPCs + interactions + ambience): 1 Jyothi Engineering College (7 departments, bridge, library, data centre, hostels, amphitheatre, canteen, classroom pavilions, 4 schedule modes that reposition NPCs), 2 GEC Thrissur (playground + dept row), 3 Huggamug Cafe (full lemon-tea ritual: order -> brew wait -> cup pickup into hand -> sit -> drink -> reward), 4 Rapid Tech (robotics/embedded labs, rover, 3D printer), 5 Family Mansion (Mohanan/Swapna/Sahishna NPCs, rooms, garden), 6 Kerala Town (shops, tea shop, bus stop), 7 Nature Retreat (terrain, lotus pond, walkway, viewpoints), 8 Entertainment Plaza (arcade cabinets LINK to the 14 real arcade games, photo wall, lounge), 9 Dream Mansion & Garden (pool + purchased My Mansion furniture appears as real geometry). Paradise Island retained as bonus world.
- **Characters**: Sishna V2 built in real Blender 4.2.3 (reference-styled hair + teal kurta + cream trousers + sandals as separate skinned meshes; Ch03 orange glasses inpainted out of the texture). 20 named characters with distinct baked GLB variants (public/assets/characters/npc/). Aswin companion mode retained.
- **Character Studio**: live 3D preview of the actual model; 10-outfit wardrobe (coins-gated unlocks), 5 skin tones, 5 hair colours, height slider — all persist and apply in-world via per-mesh material tints.
- **New achievements**: Lemon Tea Ritual, World Wanderer. Audio: 8 new procedural mood scores (college/cafe/tech/home/town/nature/plaza).
- **Verified in headless browser**: login (player + dev paths), character studio, nine-world select, Jyothi world entry (zone + 4 mode buttons, zero console errors), surprise experience, lemon-tea chain E2E with persisted reward. `next build` clean, first load JS 335 kB.
- **Known limitations (honest)**: Sishna's face is a semi-realistic base avatar restyled to the reference (exact photographic likeness not achievable with in-sandbox tools); college schedule changes reposition NPCs rather than full behavioural trees; mobile controls are the existing joystick + buttons (mobile browser polish scheduled next).

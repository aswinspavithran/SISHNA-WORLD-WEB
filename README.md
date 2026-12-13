# SISHNA WORLD

**A World of Endless Little Adventures.**

A premium 3D open-world browser game created with care by **Aswin** as a special birthday surprise for **Sishna**.

Explore Paradise Island, meet friends, play 14 arcade games, find the seven birthday stars, adopt a pet, decorate a mansion — and unlock **Aswin's Special Surprise**, a secret multi-phase adventure made just for one person.

![zones](public/assets/worlds/island_map.webp)

## Play

- **Live:** https://sishna-world.vercel.app (deployed from this repo's `develop` branch via Vercel)
- **Desktop:** WASD/arrows to move, Shift to sprint, Space to jump, E to interact, mouse-drag to orbit the camera, wheel to zoom.
- **Mobile/tablet:** virtual joystick + RUN/JUMP/INTERACT buttons; drag to orbit.

## What's inside

| Area | Details |
| --- | --- |
| Paradise Island | Real 3D explorable world with 8 zones: Island Village, Mystic Forest, Golden Beach, Crystal Peak, Waterfall Valley, Ancient Ruins, Sky Islands, Lighthouse Point |
| Characters | Sishna (you), Aswin (companion), 10 friends — realistic rigged human GLB models with baked animations (no primitives) |
| Arcade | 14 playable mini-games with high scores and coin rewards |
| Birthday Adventure | Seven magical stars hidden across the island → celebration cinematic |
| Aswin's Special Surprise | 8-phase secret adventure: invitation → secret garden → birthday room → wish → candle blowing (mic or touch) → cake cutting → personal message with voice → bonus secrets |
| Meta | Achievements, pet world, dream mansion, avatar studio, day/night cycle, generative music & SFX |
| Saves | Offline-first (IndexedDB + localStorage) with export/import; optional Firebase cloud backup |

## Tech

Next.js 14 · TypeScript · three.js (WebGL) · zustand · Web Audio API · Firebase (optional) · Vercel

All personal text (birthday message, Aswin's letter) lives in [`src/game/data/config.ts`](src/game/data/config.ts) — edit and redeploy to update.

## Development

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

Asset pipeline and art direction: see [ASSET_BIBLE.md](ASSET_BIBLE.md).
Development progress: [DEVELOPMENT/MASTER_TASK_LIST.md](DEVELOPMENT/MASTER_TASK_LIST.md) · [DEVELOPMENT/CURRENT_STATUS.md](DEVELOPMENT/CURRENT_STATUS.md).

## Character pipeline

Real human characters from rigged GLB models (Mixamo-standard skeletons) with animations
retargeted in world space (`scripts/retarget_michelle.mjs`) — Idle, Walk, Run, Cheer, Talk, Samba.
The character realism acceptance test (front/side/back, face, hands, legs, clothing, animations,
in-game performance) was completed for v1 — see DEVELOPMENT/CURRENT_STATUS.md.

---

*Created with care by Aswin. Happy Birthday, Sishna!*

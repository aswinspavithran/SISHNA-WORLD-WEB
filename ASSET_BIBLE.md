# ASSET_BIBLE — SISHNA WORLD

## Licensing policy
- Free/permissive assets only (CC0 / MIT / own procedural generation).
- No paid APIs, no subscriptions, no external AI services.
- Procedural geometry preferred for terrain, props, vegetation, primitives-based characters
  until GLB models are added with recorded license + source.

## Asset registry format (extend when adding assets)
| ID | Path | Type | License | Source | LOD/Texture status |
|----|------|------|---------|--------|--------------------|
| (none yet) | | | | | |

## Procedural assets in use (realism pass session 3)
- terrain: noise-displaced plane, vertex colors by height
- water: animated translucent plane (sine ripple in shader-free vertex anim)
- vegetation: instanced trunks + canopies (InstancedMesh)
- avatar/NPC: primitive-built humanoid (capsule body, sphere head, limb groups) with
  AnimationMixer-style procedural limb swing (no external rig needed yet)

## Optimization rules
Instancing for repeated objects, frustum culling on, compressed textures when GLBs land,
lazy region loading, object pooling for particles, target 30 FPS mobile / 60 FPS desktop.

## Realism pass additions (session 3)
- lib/game/textures.ts: canvas-generated PBR maps — ground speckle, grass blades, window facades
  (4 variants, lit-window glow), striped fabric, wood planks; organic merged geometry —
  palm frond canopies, noisy tree crowns, deformed rocks
- Rendering: ACES filmic tone mapping, PCF soft shadows, procedural IBL (drei Environment +
  Lightformers, zero network), @react-three/postprocessing Bloom + Vignette (MEDIUM+)
- Neon City: setback tower stacks, facade emissive textures, sidewalk plinths, road dashes,
  rooftop antennas; Carnival: fabric stripes, ferris rim bulbs, textured ground


## Visual asset pipeline (session 4, TASK-022)

Full system, naming convention, folder map, asset table and regeneration prompts live in **DEVELOPMENT/ASSET_MANIFEST.md**. Rules:
- All full-screen art = AI-generated WebP under public/assets/ (never CSS-only scenes for menus/loading; never a static image standing in for an explorable 3D world).
- All command buttons = components/ui/GameButton.tsx (plate art as background-image, live HTML label, hover/pressed/disabled/focus-visible/touch states). Never flatten a screenshot into UI.
- Every new asset is added to ASSET_MANIFEST.md in the same commit. Regenerate with the stored prompt + the design-system prefix for consistency.


## Mandatory visual references (session 5)

1. `DEVELOPMENT/references/Sishna and Aswin Character Sheets.png` — character source of truth
2. `DEVELOPMENT/references/Sishna World_ Paradise Island Map.png` — Paradise Island source of truth

Reference priority: (1) never redesign the characters or replace the island with an unrelated design; (2) the images are design references, not in-game backdrops; (3) technical details not visible in the images → creative judgement that does not contradict them; (4) keep identity consistent across all development stages and AI agents.

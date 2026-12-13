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

## Procedural assets in use (Stage 1–2)
- terrain: noise-displaced plane, vertex colors by height
- water: animated translucent plane (sine ripple in shader-free vertex anim)
- vegetation: instanced trunks + canopies (InstancedMesh)
- avatar/NPC: primitive-built humanoid (capsule body, sphere head, limb groups) with
  AnimationMixer-style procedural limb swing (no external rig needed yet)

## Optimization rules
Instancing for repeated objects, frustum culling on, compressed textures when GLBs land,
lazy region loading, object pooling for particles, target 30 FPS mobile / 60 FPS desktop.

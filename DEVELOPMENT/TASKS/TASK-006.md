# TASK-006 — World map + regions
- Status: IN PROGRESS | Branch: develop | Commits: 5b3ada8 (core), + carnival/neon in same commit
- Files: lib/game/regions.ts, components/game/world/{WorldManager,DreamCarnival,NeonCity}.tsx,
  components/menu/WorldMapPanel.tsx, PlayerController region-awareness, GameShell, MenuOverlay, DevPanel
- Completed: registry (8 region defs), fast-travel map (3 playable, 5 planned with task badges),
  flat-region ground/obstacles/interactables, AABB+circle colliders, world-change repositioning,
  Dream Carnival: ferris wheel w/ 12 counter-rotating cabins, carousel w/ 6 horses, 3 bumper cars,
  4 stalls, ticket booth, entrance arch, balloons, sunset sky, 2 chests + sign
  Neon City: 36-building block layout w/ streets, neon strips + 6 signs, stars, grid roads,
  2 hover cars, 2 chests + billboard
- Pending: mystery_forest, snow_adventure, ocean_world, galaxy_zone, mansion interiors
- Known bugs: none found in build; visual QA pending in browser
- Next: build Mystery Forest next (puzzle chambers + glowing mushrooms)

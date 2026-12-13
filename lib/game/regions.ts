import { heightAt } from "./terrain";
import { getObstacles as islandObstacles } from "./vegetation";
import { getInteractables as islandInteractables, type Interactable } from "./interactables";

export type Obstacle =
  | { kind: "circle"; x: number; z: number; r: number }
  | { kind: "box"; minX: number; maxX: number; minZ: number; maxZ: number };

export interface RegionDef {
  id: string;
  name: string;
  tagline: string;
  status: "playable" | "planned";
  task: string;
  spawn: { x: number; z: number };
}

export const REGIONS: RegionDef[] = [
  { id: "paradise_island", name: "Paradise Island", tagline: "Tropical beaches, waterfalls & hidden caves", status: "playable", task: "TASK-004", spawn: { x: 0, z: 8 } },
  { id: "dream_carnival", name: "Dream Carnival", tagline: "Ferris wheel, carousel & bumper cars", status: "playable", task: "TASK-006", spawn: { x: 0, z: 42 } },
  { id: "neon_city", name: "Neon City", tagline: "Skyscrapers, glowing streets & rooftop parkour", status: "playable", task: "TASK-006", spawn: { x: 0, z: 35 } },
  { id: "mystery_forest", name: "Mystery Forest", tagline: "Enchanted trees, ruins & puzzle chambers", status: "playable", task: "TASK-006", spawn: { x: 0, z: 14 } },
  { id: "snow_adventure", name: "Snow Adventure", tagline: "Ski, snowboard & sled down the peaks", status: "planned", task: "TASK-006", spawn: { x: 0, z: 0 } },
  { id: "ocean_world", name: "Ocean World", tagline: "Underwater cities & coral reefs", status: "planned", task: "TASK-006", spawn: { x: 0, z: 0 } },
  { id: "galaxy_zone", name: "Galaxy Zone", tagline: "Space stations & zero-gravity missions", status: "planned", task: "TASK-006", spawn: { x: 0, z: 0 } },
  { id: "sishnas_dream_mansion", name: "Sishna's Dream Mansion", tagline: "Rooms, pool, cinema & family", status: "planned", task: "TASK-011", spawn: { x: 0, z: 0 } },
];

export function groundAt(world: string, x: number, z: number): number {
  if (world === "paradise_island") return heightAt(x, z);
  return 0; // authored flat regions
}

const CARNIVAL_CIRCLES: { x: number; z: number; r: number }[] = [
  { x: -28, z: -20, r: 4.2 },   // ferris hub
  { x: 22, z: -10, r: 7.2 },    // carousel
  { x: 0, z: 30, r: 11.6 },     // bumper arena
  { x: -10, z: 8, r: 2.4 },     // stalls
  { x: 10, z: 8, r: 2.4 },
  { x: -10, z: -2, r: 2.4 },
  { x: 10, z: -2, r: 2.4 },
  { x: 0, z: 47, r: 1.8 },      // ticket booth
];

const NEON_BUILDINGS: { x: number; z: number; w: number; d: number }[] = (() => {
  // Deterministic block layout: streets along both axes, buildings in blocks.
  const out: { x: number; z: number; w: number; d: number }[] = [];
  let seed = 77123;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let ix = -3; ix <= 3; ix++) {
    for (let iz = -3; iz <= 3; iz++) {
      if (ix === 0 || iz === 0) continue; // streets on axes
      const x = ix * 16 + (rnd() - 0.5) * 3;
      const z = iz * 16 + (rnd() - 0.5) * 3;
      if (Math.hypot(x - 0, z - 35) < 15) continue; // spawn clearance
      out.push({ x, z, w: 7 + rnd() * 4, d: 7 + rnd() * 4 });
    }
  }
  return out;
})();

export function getNeonBuildings() {
  return NEON_BUILDINGS;
}

const CARNIVAL_INTERACTS: Interactable[] = [
  { id: "sign_carnival", kind: "sign", label: "Read the carnival sign", x: 0, y: 0, z: 38 },
  { id: "chest_prize_ticket", kind: "chest", label: "Open the prize stall treasure", x: -14, y: 0, z: 14, reward: 35, collectible: "carnival_prize_ticket" },
  { id: "chest_ferris_token", kind: "chest", label: "Open the ferris wheel treasure", x: 16, y: 0, z: -18, reward: 50, collectible: "ferris_golden_token" },
];

const FOREST_OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: 34, z: 6, r: 7.4 },      // pond
  { x: 26.5, z: -24.5, r: 2.2 }, // secret door pillars
  { x: 0, z: -38, r: 9.6 },      // puzzle chamber edge (outer ring kept out)
  { x: 30, z: -22, r: 2.2 },
];

const FOREST_INTERACTS: Interactable[] = [
  { id: "sign_forest", kind: "sign", label: "Read the mossy sign", x: 0, y: 0, z: 10 },
  { id: "chest_moonlit_acorn", kind: "chest", label: "Open the ruins treasure", x: -24, y: 0, z: -10, reward: 45, collectible: "moonlit_acorn" },
  { id: "chest_rune_stone", kind: "chest", label: "Open the secret door treasure", x: 31, y: 0, z: -31, reward: 55, collectible: "rune_stone" },
];

const NEON_INTERACTS: Interactable[] = [
  { id: "sign_neon", kind: "sign", label: "Read the neon billboard", x: 0, y: 0, z: 31 },
  { id: "chest_neon_crystal", kind: "chest", label: "Open the street treasure", x: 8, y: 0, z: 24, reward: 45, collectible: "neon_crystal" },
  { id: "chest_holo_star", kind: "chest", label: "Open the block treasure", x: -24, y: 0, z: -8, reward: 55, collectible: "holo_star" },
];

/** Paradise Island landmark layout (TASK-024) — shared by renderer + collision.
 *  Positions follow the canonical map (DEVELOPMENT/references/Sishna World_ Paradise Island Map.png):
 *  Village SW, Mystic arch W, Ruins center-S, Lighthouse SE, Golden Beach pier E. */
export const PARADISE_LANDMARKS = {
  houses: [
    { x: -28, z: 24, rot: 0.4 },
    { x: -22, z: 29, rot: -0.3 },
    { x: -33, z: 18, rot: 0.9 },
    { x: -24, z: 17, rot: 0.1 },
    { x: -31, z: 27, rot: -0.7 },
  ],
  lighthouse: { x: 34, z: 30 },
  ruins: { x: 4, z: -16 },
  mysticArch: { x: -40, z: -6 },
  pier: { x: 52, z: 4, x2: 88 }, // Golden Beach pier runs east
};

export function regionObstacles(world: string): Obstacle[] {
  if (world === "dream_carnival") return CARNIVAL_CIRCLES.map((c) => ({ kind: "circle" as const, ...c }));
  if (world === "mystery_forest") {
    const treeCircles = FOREST_OBSTACLES.map((c) => ({ kind: "circle" as const, ...c }));
    // enchanted tree trunks from the same deterministic seed as the renderer
    let s = 5150;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 14 + rnd() * 46;
      treeCircles.push({ kind: "circle" as const, x: Math.cos(a) * r, z: Math.sin(a) * r, r: 0.85 });
    }
    // ruins columns (same layout as renderer)
    const cols = [[0, 0], [5, 1], [10, 2], [2, 6], [7, 7], [12, 8]];
    for (const [cx, cz] of cols)
      treeCircles.push({ kind: "circle" as const, x: -30 + cx, z: -18 + cz, r: 1.15 });
    return treeCircles;
  }
  if (world === "neon_city") {
    const PAD = 1.3; // covers sidewalk plinths added in the realism pass
    return NEON_BUILDINGS.map((b) => ({
      kind: "box" as const,
      minX: b.x - b.w / 2 - PAD,
      maxX: b.x + b.w / 2 + PAD,
      minZ: b.z - b.d / 2 - PAD,
      maxZ: b.z + b.d / 2 + PAD,
    }));
  }
  // paradise (+ landmark colliders, TASK-024)
  const base = islandObstacles().map((o) => ({ kind: "circle" as const, x: o.x, z: o.z, r: o.r }));
  const L = PARADISE_LANDMARKS;
  const boxes = L.houses.map((h) => ({
    kind: "box" as const,
    minX: h.x - 2.1,
    maxX: h.x + 2.1,
    minZ: h.z - 2.1,
    maxZ: h.z + 2.1,
  }));
  const circles = [
    { kind: "circle" as const, x: L.lighthouse.x, z: L.lighthouse.z, r: 2.6 },
    { kind: "circle" as const, x: L.mysticArch.x - 2.4, z: L.mysticArch.z, r: 1.1 },
    { kind: "circle" as const, x: L.mysticArch.x + 2.4, z: L.mysticArch.z, r: 1.1 },
    { kind: "circle" as const, x: L.ruins.x, z: L.ruins.z, r: 1.4 },
    { kind: "circle" as const, x: L.ruins.x + 5, z: L.ruins.z + 1, r: 1.1 },
    { kind: "circle" as const, x: L.ruins.x + 3, z: L.ruins.z + 5, r: 1.1 },
    { kind: "circle" as const, x: L.ruins.x - 4, z: L.ruins.z + 3, r: 1.1 },
  ];
  return [...base, ...boxes, ...circles];
}

export function regionInteractables(world: string): Interactable[] {
  if (world === "dream_carnival") return CARNIVAL_INTERACTS;
  if (world === "mystery_forest") return FOREST_INTERACTS;
  if (world === "neon_city") return NEON_INTERACTS;
  return islandInteractables();
}

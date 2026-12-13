import { heightAt, slopeAt } from "./terrain";

// Deterministic PRNG so renderer instances and collision data always match.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Placement { x: number; y: number; z: number; r: number; s: number; rot: number }

export interface VegetationData {
  palms: Placement[];
  trees: Placement[];
  rocks: Placement[];
}

let cached: VegetationData | null = null;

export function getVegetation(): VegetationData {
  if (cached) return cached;
  const rnd = mulberry32(20261213);
  const palms: Placement[] = [];
  const trees: Placement[] = [];
  const rocks: Placement[] = [];

  for (let i = 0; i < 900; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = Math.sqrt(rnd()) * 104;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const h = heightAt(x, z);
    const sl = slopeAt(x, z);
    const roll = rnd();
    if (h > 0.7 && h < 4.5 && sl < 0.45 && roll < 0.5) {
      palms.push({ x, y: h, z, r: 0.55, s: 0.8 + rnd() * 0.6, rot: rnd() * Math.PI * 2 });
    } else if (h > 2.5 && h < 12 && sl < 0.7 && roll < 0.75) {
      trees.push({ x, y: h, z, r: 0.7, s: 0.7 + rnd() * 0.8, rot: rnd() * Math.PI * 2 });
    } else if (h > -1.5 && sl < 1.2 && roll < 0.2) {
      rocks.push({ x, y: h, z, r: 0.75, s: 0.5 + rnd() * 1.1, rot: rnd() * Math.PI * 2 });
    }
  }
  cached = { palms, trees, rocks };
  return cached;
}

export function getObstacles(): { x: number; z: number; r: number }[] {
  const v = getVegetation();
  const out: { x: number; z: number; r: number }[] = [];
  for (const p of v.palms) out.push({ x: p.x, z: p.z, r: p.r * p.s });
  for (const p of v.trees) out.push({ x: p.x, z: p.z, r: p.r * p.s });
  for (const p of v.rocks) out.push({ x: p.x, z: p.z, r: p.r * p.s * 0.8 });
  return out;
}

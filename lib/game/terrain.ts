// Procedural island terrain — pure functions shared by renderer and player physics.

function hash2(ix: number, iy: number): number {
  let n = (ix * 374761393 + iy * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  const ux = smooth(fx), uy = smooth(fy);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * noise2(x * f, y * f);
    amp *= 0.5;
    f *= 2.1;
  }
  return v; // ~0..1
}

export const ISLAND_RADIUS = 110;
export const WATER_LEVEL = 0;

export function heightAt(x: number, z: number): number {
  const d = Math.hypot(x, z) / ISLAND_RADIUS;
  const edge = Math.min(1, Math.max(0, (d - 0.55) / 0.45));
  const falloff = 1 - smooth(edge);
  const n = fbm(x * 0.018 + 7.3, z * 0.018 + 2.1);
  const hills = n * n * 17;
  return (hills + 1.4) * falloff - 7 * (1 - falloff);
}

export function slopeAt(x: number, z: number): number {
  const e = 0.7;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

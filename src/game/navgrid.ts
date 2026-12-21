// SISHNA WORLD — Avakin-style click-to-move navigation (A* on walkability grid)
// Genuine 3D pathfinding: grid built from engine colliders + slope limits,
// 8-connected A* with corner-cut prevention, line-of-sight path smoothing.
import * as THREE from 'three';

export interface CircleObstacle { x: number; z: number; r: number }
export interface BoxObstacle { x: number; z: number; hw: number; hd: number }

export interface NavOptions {
  cell?: number;                 // grid cell size (m)
  maxSlope?: number;             // reject cells steeper than this (dy/dx)
  bounds?: number;               // half-size of walkable square
  extraBlocked?: ((x: number, z: number) => boolean) | null;
}

export class NavGrid {
  readonly cell: number;
  readonly n: number;
  readonly half: number;
  private blocked: Uint8Array;
  private height: Float32Array;

  constructor(
    private groundFn: (x: number, z: number) => number,
    circles: CircleObstacle[],
    boxes: BoxObstacle[],
    opts: NavOptions = {}
  ) {
    this.cell = opts.cell ?? 0.6;
    this.half = opts.bounds ?? 88;
    this.n = Math.ceil((this.half * 2) / this.cell);
    const N = this.n * this.n;
    this.blocked = new Uint8Array(N);
    this.height = new Float32Array(N);
    const maxSlope = opts.maxSlope ?? 0.85;
    const cs = this.cell;
    for (let j = 0; j < this.n; j++) {
      for (let i = 0; i < this.n; i++) {
        const idx = j * this.n + i;
        const x = -this.half + (i + 0.5) * cs;
        const z = -this.half + (j + 0.5) * cs;
        const h = this.groundFn(x, z);
        this.height[idx] = h;
        // slope check (max of 4 neighbours' gradient)
        const hx = this.groundFn(x + cs * 0.5, z) - h;
        const hz = this.groundFn(x, z + cs * 0.5) - h;
        const slope = Math.max(Math.abs(hx), Math.abs(hz)) / cs;
        if (slope > maxSlope) this.blocked[idx] = 1;
      }
    }
    // stamp obstacles
    for (const c of circles) this.stampCircle(c.x, c.z, c.r + 0.45);
    for (const b of boxes) this.stampBox(b.x, b.z, b.hw + 0.45, b.hd + 0.45);
    if (opts.extraBlocked) {
      for (let j = 0; j < this.n; j++)
        for (let i = 0; i < this.n; i++) {
          const x = -this.half + (i + 0.5) * cs;
          const z = -this.half + (j + 0.5) * cs;
          if (opts.extraBlocked(x, z)) this.blocked[j * this.n + i] = 1;
        }
    }
  }

  private stampCircle(cx: number, cz: number, r: number) {
    const cs = this.cell;
    const i0 = Math.max(0, Math.floor((cx - r + this.half) / cs));
    const i1 = Math.min(this.n - 1, Math.ceil((cx + r + this.half) / cs));
    const j0 = Math.max(0, Math.floor((cz - r + this.half) / cs));
    const j1 = Math.min(this.n - 1, Math.ceil((cz + r + this.half) / cs));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = -this.half + (i + 0.5) * cs;
        const z = -this.half + (j + 0.5) * cs;
        if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) this.blocked[j * this.n + i] = 1;
      }
  }

  private stampBox(cx: number, cz: number, hw: number, hd: number) {
    const cs = this.cell;
    const i0 = Math.max(0, Math.floor((cx - hw + this.half) / cs));
    const i1 = Math.min(this.n - 1, Math.ceil((cx + hw + this.half) / cs));
    const j0 = Math.max(0, Math.floor((cz - hd + this.half) / cs));
    const j1 = Math.min(this.n - 1, Math.ceil((cz + hd + this.half) / cs));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) this.blocked[j * this.n + i] = 1;
  }

  isBlocked(x: number, z: number): boolean {
    const i = Math.floor((x + this.half) / this.cell);
    const j = Math.floor((z + this.half) / this.cell);
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return true;
    return this.blocked[j * this.n + i] === 1;
  }

  private hIdx(i: number, j: number): number {
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return 0;
    return this.height[j * this.n + i];
  }

  /** A* 8-connected with corner-cut prevention; returns smoothed world waypoints. */
  findPath(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] | null {
    const cs = this.cell;
    const si = Math.floor((from.x + this.half) / cs);
    const sj = Math.floor((from.z + this.half) / cs);
    let ti = Math.floor((to.x + this.half) / cs);
    let tj = Math.floor((to.z + this.half) / cs);
    ti = Math.max(0, Math.min(this.n - 1, ti));
    tj = Math.max(0, Math.min(this.n - 1, tj));
    const idx = (i: number, j: number) => j * this.n + i;
    if (this.blocked[idx(ti, tj)]) {
      // nudge: find nearest free cell around target (spiral up to r=4)
      let found = false;
      outer: for (let r = 1; r <= 4; r++)
        for (let dj = -r; dj <= r; dj++)
          for (let di = -r; di <= r; di++) {
            const i2 = ti + di, j2 = tj + dj;
            if (i2 < 0 || j2 < 0 || i2 >= this.n || j2 >= this.n) continue;
            if (!this.blocked[idx(i2, j2)]) { ti = i2; tj = j2; found = true; break outer; }
          }
      if (!found) return null;
    }
    const N = this.n * this.n;
    const g = new Float32Array(N).fill(Infinity);
    const f = new Float32Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const open: number[] = [];
    const inOpen = new Uint8Array(N);
    const closed = new Uint8Array(N);
    const s = idx(si, sj), t = idx(ti, tj);
    const hEst = (i: number, j: number) => {
      const di = Math.abs(i - ti), dj = Math.abs(j - tj);
      return (Math.max(di, dj) + 0.4142 * Math.min(di, dj)) * cs;
    };
    g[s] = 0; f[s] = hEst(si, sj);
    open.push(s); inOpen[s] = 1;
    const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
                  [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    let iter = 0;
    const maxIter = 26000;
    while (open.length && iter++ < maxIter) {
      // pop lowest f
      let bi = 0;
      for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
      const cur = open[bi];
      open[bi] = open[open.length - 1]; open.pop();
      inOpen[cur] = 0;
      if (cur === t) break;
      closed[cur] = 1;
      const ci = cur % this.n, cj = (cur - ci) / this.n;
      for (const [di, dj, w] of dirs) {
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= this.n || nj >= this.n) continue;
        const nIdx = idx(ni, nj);
        if (this.blocked[nIdx] || closed[nIdx]) continue;
        // corner-cut prevention: diagonal needs both orthogonals free
        if (di !== 0 && dj !== 0) {
          if (this.blocked[idx(ci + di, cj)] || this.blocked[idx(ci, cj + dj)]) continue;
        }
        // gentle slope step cost (avoid stairs of steep cells)
        const dh = Math.abs(this.hIdx(ni, nj) - this.hIdx(ci, cj));
        const step = w * cs * (1 + dh * 0.6);
        const ng = g[cur] + step;
        if (ng < g[nIdx]) {
          g[nIdx] = ng;
          f[nIdx] = ng + hEst(ni, nj);
          prev[nIdx] = cur;
          if (!inOpen[nIdx]) { open.push(nIdx); inOpen[nIdx] = 1; }
        }
      }
    }
    if (prev[t] === -1 && t !== s) return null;
    // reconstruct
    const cells: [number, number][] = [];
    let cur = t;
    while (cur !== -1 && cur !== s) {
      const i = cur % this.n, j = (cur - i) / this.n;
      cells.push([i, j]);
      cur = prev[cur];
    }
    cells.reverse();
    if (!cells.length) return [];
    // world points (at ground height)
    const wpts = cells.map(([i, j]) => {
      const x = -this.half + (i + 0.5) * cs;
      const z = -this.half + (j + 0.5) * cs;
      return new THREE.Vector3(x, this.hIdx(i, j), z);
    });
    return this.smooth(from, wpts, to);
  }

  /** Line-of-sight smoothing (Bresenham on grid) — removes zigzag. */
  private los(ax: number, az: number, bx: number, bz: number): boolean {
    const cs = this.cell;
    let i = Math.floor((ax + this.half) / cs), j = Math.floor((az + this.half) / cs);
    const i2 = Math.floor((bx + this.half) / cs), j2 = Math.floor((bz + this.half) / cs);
    const di = Math.abs(i2 - i), dj = Math.abs(j2 - j);
    const si = i < i2 ? 1 : -1, sj = j < j2 ? 1 : -1;
    let err = di - dj;
    const guard = di + dj + 8;
    for (let k = 0; k < guard; k++) {
      if (i === i2 && j === j2) return true;
      const e2 = err * 2;
      if (e2 > -dj) { err -= dj; i += si; }
      if (e2 < di) { err += di; j += sj; }
      if (i < 0 || j < 0 || i >= this.n || j >= this.n) return false;
      if (this.blocked[j * this.n + i]) return false;
    }
    return false;
  }

  private smooth(from: THREE.Vector3, pts: THREE.Vector3[], to: THREE.Vector3): THREE.Vector3[] {
    const out: THREE.Vector3[] = [];
    let cur = new THREE.Vector2(from.x, from.z);
    let k = 0;
    while (k < pts.length) {
      let far = k;
      for (let m = pts.length - 1; m > k; m--) {
        if (this.los(cur.x, cur.y, pts[m].x, pts[m].z)) { far = m; break; }
      }
      out.push(pts[far]);
      cur = new THREE.Vector2(pts[far].x, pts[far].z);
      k = far + 1;
    }
    // replace last with exact clicked destination if free
    const last = out[out.length - 1];
    if (last && !this.isBlocked(to.x, to.z)) out[out.length - 1] = to.clone();
    return out;
  }
}

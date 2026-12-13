"use client";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ---------- deterministic PRNG ---------- */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function finish(c: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- ground / nature ---------- */
export function groundSpeckle(base: string, specks: string[], seed: number, repeat = 12): THREE.CanvasTexture {
  const { c, g } = canvas(256, 256);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = specks[Math.floor(r() * specks.length)];
    const x = r() * 256, y = r() * 256, s = 1 + r() * 3.2;
    g.globalAlpha = 0.25 + r() * 0.55;
    g.fillRect(x, y, s, s);
  }
  g.globalAlpha = 1;
  return finish(c, repeat);
}

export function grassBlades(seed: number): THREE.CanvasTexture {
  const { c, g } = canvas(256, 256);
  g.fillStyle = "#3f7d3a";
  g.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  for (let i = 0; i < 900; i++) {
    const x = r() * 256, y = r() * 256;
    g.strokeStyle = r() > 0.5 ? "#4f9648" : "#356b31";
    g.globalAlpha = 0.5 + r() * 0.5;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 5);
    g.stroke();
  }
  g.globalAlpha = 1;
  return finish(c, 20);
}

/* ---------- buildings ---------- */
export function windowFacade(opts: {
  seed: number;
  cols: number;
  rows: number;
  litRatio?: number;
  bg?: string;
}): THREE.CanvasTexture {
  const { seed, cols, rows, litRatio = 0.42, bg = "#0a0a14" } = opts;
  const W = 256, H = 512;
  const { c, g } = canvas(W, H);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // subtle facade bands
  const r = rng(seed);
  const cw = W / cols, ch = H / rows;
  const palette = ["#22d3ee", "#f472b6", "#fde68a", "#a78bfa", "#67e8f9"];
  for (let iy = 0; iy < rows; iy++) {
    for (let ix = 0; ix < cols; ix++) {
      const x = ix * cw, y = iy * ch;
      const lit = r() < litRatio;
      if (lit) {
        const col = palette[Math.floor(r() * palette.length)];
        g.fillStyle = col;
        g.globalAlpha = 0.55 + r() * 0.45;
        g.shadowColor = col;
        g.shadowBlur = 6;
        g.fillRect(x + cw * 0.18, y + ch * 0.2, cw * 0.64, ch * 0.58);
        g.shadowBlur = 0;
      } else {
        g.fillStyle = "#12121e";
        g.globalAlpha = 1;
        g.fillRect(x + cw * 0.18, y + ch * 0.2, cw * 0.64, ch * 0.58);
      }
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ---------- fabric / stripes ---------- */
export function stripeFabric(a: string, b: string, seed = 7): THREE.CanvasTexture {
  const { c, g } = canvas(128, 128);
  const r = rng(seed);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect(i * 16, 0, 16, 128);
  }
  // fabric shading
  for (let i = 0; i < 500; i++) {
    g.globalAlpha = 0.06 + r() * 0.08;
    g.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
    g.fillRect(r() * 128, r() * 128, 2, 2);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function woodPlanks(seed = 3): THREE.CanvasTexture {
  const { c, g } = canvas(128, 128);
  const r = rng(seed);
  g.fillStyle = "#8a5a2b";
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    g.fillStyle = `rgba(60,35,12,${0.35 + r() * 0.25})`;
    g.fillRect(0, y, 128, 2);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(255,220,160,${0.04 + r() * 0.07})`;
      g.fillRect(r() * 128, y + 3 + r() * 11, 10 + r() * 30, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ---------- organic geometry ---------- */
/** Palm canopy: merged drooping fronds (one geometry, instanced). */
export function palmCanopyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const frond = new THREE.BoxGeometry(0.34, 0.07, 3.1);
    frond.translate(0, 0, 1.5);
    const droop = new THREE.Matrix4().makeRotationX(0.38 + (i % 3) * 0.1);
    const spin = new THREE.Matrix4().makeRotationY((i / 8) * Math.PI * 2 + (i % 2) * 0.12);
    frond.applyMatrix4(droop);
    frond.applyMatrix4(spin);
    parts.push(frond);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.ConeGeometry(2, 1.5, 7);
}

/** Tree crown: merged blobs (organic silhouette, instanced). */
export function treeCrownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bumps = [
    { p: [0, 0, 0], s: 1.5 },
    { p: [0.9, 0.4, 0.3], s: 1.05 },
    { p: [-0.8, 0.35, -0.4], s: 1.0 },
    { p: [0.2, 0.7, -0.7], s: 0.9 },
    { p: [-0.3, 0.6, 0.7], s: 0.85 },
  ];
  for (const b of bumps) {
    const ico = new THREE.IcosahedronGeometry(b.s, 1);
    // organic vertex noise
    const pos = ico.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = 1 + 0.16 * Math.sin(x * 4.1 + y * 3.3) * Math.cos(z * 3.7);
      pos.setXYZ(i, x * n, y * n * 0.88, z * n);
    }
    ico.computeVertexNormals();
    ico.translate(b.p[0], b.p[1], b.p[2]);
    parts.push(ico);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.IcosahedronGeometry(2, 1);
}

/** Rock: noise-deformed dodecahedron (natural, instanced). */
export function rockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(0.9, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const r = rng(99);
  const offs: number[] = [];
  for (let i = 0; i < pos.count; i++) offs.push(0.82 + r() * 0.42);
  for (let i = 0; i < pos.count; i++) {
    const k = offs[i];
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.75, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

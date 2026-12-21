// SISHNA WORLD — runtime HD character fixup (v10 eyes on the deployed v7 GLB)
//
// The shipped Sishna_HD.glb (v7 base, "Body_Sishna") has:
//   - sculpted-shut eyes and misplaced sclera spheres
//   - a full-body "Top" garment mesh that wrongly covers the face
//   - a washed hair cap and flat skin material
//
// This module repairs all of it in the browser, with pure code (no extra assets):
//   1. clamps the Top garment back below the chin
//   2. repaints materials (warm brown skin canvas, dark hair, mauve top)
//   3. opens the sculpted eye sockets by deforming the body vertices
//   4. builds true recessed 3D eyeballs — sclera ball + textured iris cap +
//      dark lash line + lid skirts + blinking upper lids — parented to the
//      head bone so they follow animation
//
// The SMR_* (v9/v10) base is already correct and returns null (no patch).
import * as THREE from 'three';

export interface RtEyes {
  upperLids: THREE.Mesh[];
  blinkScale: number;
}

const SKIN_BASE = 0x8a5034;
const SCLERA_DEPTH_FIX = 0.004;   // nudge the shipped scleras to the socket plane
const SOCKET_A = 0.0122;          // socket half-width  (m)
const SOCKET_B = 0.0068;          // socket half-height (m)
const SOCKET_N = 2.3;             // superellipse exponent
const MAX_PUSH = 0.0105;          // socket-opening depth (m)

function makeSkinTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#96603c');
  grad.addColorStop(0.5, '#8a5034');
  grad.addColorStop(1, '#7c4529');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 2 + Math.random() * 7;
    const a = 0.05 + Math.random() * 0.08;
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,205,170,${a})` : `rgba(70,30,12,${a})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeIrisTexture(): THREE.CanvasTexture {
  const W = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = W;
  const g = c.getContext('2d')!;
  const cx = W / 2;
  const grad = g.createRadialGradient(cx, cx, 2, cx, cx, cx);
  grad.addColorStop(0.00, '#1a0f06');
  grad.addColorStop(0.30, '#2a1808');
  grad.addColorStop(0.34, '#9a6530');
  grad.addColorStop(0.55, '#a87038');
  grad.addColorStop(0.85, '#6a4620');
  grad.addColorStop(0.95, '#241505');
  grad.addColorStop(1.00, '#180f04');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, W);
  g.globalAlpha = 0.35;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 + Math.random() * 0.1;
    const r0 = W * 0.16, r1 = W * (0.44 + Math.random() * 0.04);
    g.strokeStyle = i % 2 ? '#a8763a' : '#3a2410';
    g.lineWidth = 1 + Math.random() * 1.6;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cx + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1);
    g.stroke();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function findBone(root: THREE.Object3D, name: string): THREE.Bone | null {
  let found: THREE.Bone | null = null;
  const want = name.toLowerCase();
  root.traverse(o => {
    if (!found && (o as THREE.Bone).isBone) {
      const n = o.name.toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (n === 'mixamorig' + want || n.endsWith(want)) found = o as THREE.Bone;
    }
  });
  return found;
}

/** Lid material matching the body skin (texture or colour). */
function skinFromBody(body: THREE.Mesh): THREE.MeshStandardMaterial | null {
  const src = body.material as THREE.MeshStandardMaterial;
  if (!src) return null;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  if (src.map) { m.map = src.map; m.color.set(0xffffff); }
  else m.color.copy(src.color);
  return m;
}

export function applyHdFixup(model: THREE.Object3D): RtEyes | null {
  const meshes: THREE.Mesh[] = [];
  model.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  const body = meshes.find(m => /body_sishna/i.test(m.name));
  if (!body) return null; // SMR_* (v9/v10) base — already correct

  model.updateMatrixWorld(true);

  // eye anchors: the shipped scleras, pulled forward out of the skull
  const anchors: Record<string, THREE.Vector3> = {};
  let scleraR = 0.0118;
  for (const m of meshes) {
    const n = m.name.toLowerCase();
    if (/^sclerasishnal/.test(n) || n === 'sclerasishna l') {
      m.geometry.computeBoundingSphere();
      const s = new THREE.Vector3(); m.getWorldScale(s);
      anchors.L = m.localToWorld(m.geometry.boundingSphere!.center.clone());
      scleraR = m.geometry.boundingSphere!.radius * Math.max(s.x, s.y, s.z);
    } else if (/^sclerasishnar/.test(n) || n === 'sclerasishna r') {
      m.geometry.computeBoundingSphere();
      anchors.R = m.localToWorld(m.geometry.boundingSphere!.center.clone());
    }
  }
  if (!anchors.L || !anchors.R) return null;
  const fwd = new THREE.Vector3(0, 0, 1);           // face forward in glTF world
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3(1, 0, 0);
  anchors.L.addScaledVector(fwd, SCLERA_DEPTH_FIX);
  anchors.R.addScaledVector(fwd, SCLERA_DEPTH_FIX);
  scleraR = Math.min(0.0124, Math.max(0.0110, scleraR));
  // The shipped scleras are ~1 cm too wide-set and high. Override with socket
  // centres measured on this exact GLB (they match the sculpted lids).
  anchors.L.set(0.0275, 1.5275, 0.1295);
  anchors.R.set(-0.0275, 1.5275, 0.1295);

  // ---- 1) clamp the Top garment below the chin
  const top = meshes.find(m => /top/i.test(m.name) && !/body|hair/i.test(m.name));
  let moved = 0;
  if (top) {
    const pos = top.geometry.attributes.position as THREE.BufferAttribute;
    // SkinnedMesh: raw verts live in bind space (same units as world at rest)
    const clampY = anchors.L.y - 0.092;              // chin / collar line
    const neck = new THREE.Vector3(0, clampY, anchors.L.z - 0.004);
    const tv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > clampY) {
        // pull the head-covering verts down AND into the neck axis
        tv.set(
          neck.x + (pos.getX(i) - neck.x) * 0.12,
          clampY - (pos.getY(i) - clampY) * 0.05,
          neck.z + (pos.getZ(i) - neck.z) * 0.12
        );
        pos.setXYZ(i, tv.x, tv.y, tv.z);
        moved++;
      }
    }
    if (moved) { pos.needsUpdate = true; top.geometry.computeVertexNormals(); }
  }

  // ---- 2) material repaint
  let skinTex: THREE.CanvasTexture | null = null;
  model.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    const n = (m.name || '').toLowerCase();
    if (n.includes('skin_sishna')) {
      if (!skinTex) skinTex = makeSkinTexture();
      m.map = skinTex;
      m.color.set(0xffffff);
      m.roughness = 0.55; m.metalness = 0;
      m.side = THREE.FrontSide;
      m.needsUpdate = true;
    } else if (n.includes('m_hair_batch') || n.includes('haircap')) {
      m.color.set(0x171210);
      m.roughness = 0.52; m.metalness = 0;
      m.needsUpdate = true;
    } else if (n.includes('sishna_top')) {
      m.map = null;
      m.color.set(0xb26e80);
      m.roughness = 0.68; m.metalness = 0;
      m.needsUpdate = true;
    }
  });

  // ---- 3) remove broken eye parts + stray empties
  const killNames = /sclerasishna|irissishna|icosphere/i;
  const doomed: THREE.Object3D[] = [];
  model.traverse(o => { if (killNames.test(o.name)) doomed.push(o); });
  for (const d of doomed) d.parent?.remove(d);

  // ---- 4) open the sculpted sockets: push the closed-lid skin back
  // SkinnedMesh bind space == world units at rest, so raw verts compare
  // directly against the world-space anchors.
  const pos = body.geometry.attributes.position as THREE.BufferAttribute;
  const bv = new THREE.Vector3();
  const intoHead = new THREE.Vector3(0, 0, -1);    // world forward is +Z
  let opened = 0;
  for (let i = 0; i < pos.count; i++) {
    bv.fromBufferAttribute(pos, i);
    let best = -1;
    for (const tag of ['L', 'R'] as const) {
      const rel = bv.clone().sub(anchors[tag]!);
      const ex = rel.dot(side) / SOCKET_A;
      const ez = rel.dot(up) / SOCKET_B;
      const d = Math.pow(Math.pow(Math.abs(ex), SOCKET_N) + Math.pow(Math.abs(ez), SOCKET_N), 1 / SOCKET_N);
      if (d < 1) best = Math.max(best, 1 - d);
    }
    if (best > 0) {
      const push = MAX_PUSH * Math.pow(best, 1.2);
      bv.addScaledVector(intoHead, push);
      pos.setXYZ(i, bv.x, bv.y, bv.z);
      opened++;
    }
  }
  if (opened) {
    pos.needsUpdate = true;
    body.geometry.computeVertexNormals();
  }

  // ---- 5) build the eyes in HEAD-LOCAL space
  const head = findBone(model, 'Head');
  const parentObj: THREE.Object3D = head ?? body;
  parentObj.updateWorldMatrix(true, false);
  const headWorldPos = new THREE.Vector3();
  parentObj.getWorldPosition(headWorldPos);
  // Children are placed in world-metre offsets relative to the head origin;
  // the group scale cancels the skeleton's inherited 0.01 shrink so the
  // metre-sized geometry renders at true size.
  const fwdLocal = new THREE.Vector3(0, 0, 1);

  const eyes = new THREE.Group();
  eyes.name = 'RtEyes';
  const irisTex = makeIrisTexture();
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.28, metalness: 0 });
  const irisMat = new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.18, metalness: 0 });
  const lidMat = skinFromBody(body) ?? new THREE.MeshStandardMaterial({ color: SKIN_BASE, roughness: 0.55 });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.45 });

  const upperLids: THREE.Mesh[] = [];

  for (const tag of ['L', 'R'] as const) {
    const anchor = anchors[tag]!;
    const R = scleraR;
    const eyeOrigin = anchor.clone().addScaledVector(fwdLocal, R * 0.10);
    const bcW = anchor.clone().addScaledVector(fwdLocal, -(R - 0.0018)); // ball centre (world)
    const rel = (w: THREE.Vector3) => w.clone().sub(eyeOrigin);          // eye-relative metres

    const eye = new THREE.Group();
    eye.name = `RtEye${tag}`;
    eye.position.copy(rel(eyeOrigin));   // == anchor - headWorld + fwd*R*0.1

    // sclera ball
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), scleraMat);
    ball.position.copy(rel(bcW));
    eye.add(ball);

    // iris cap on the ball's front pole
    const irisTheta = Math.asin(0.52);
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.004, 28, 10, 0, Math.PI * 2, 0, irisTheta),
      irisMat
    );
    iris.position.copy(rel(bcW));
    iris.setRotationFromEuler(new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fwdLocal)
    ));
    eye.add(iris);

    // lid skirts: loft from the ball almond out to the socket rim
    const NA = 30, ROWS = 5;
    const almondDir = (phi: number, aM: number, bM: number, sign: number) => {
      const cph = Math.cos(phi), sph = Math.sin(phi);
      const ex = Math.pow(Math.abs(cph), 2 / SOCKET_N) * Math.sign(cph) * aM * sign;
      const ez = Math.pow(Math.abs(sph), 2 / SOCKET_N) * Math.sign(sph) * bM;
      return new THREE.Vector3(ex, 0, ez);
    };
    const buildSkirt = (upper: boolean) => {
      const grid: THREE.Vector3[][] = [];
      for (let i = 0; i <= NA; i++) {
        const phi = upper ? (Math.PI * i) / NA : Math.PI + (Math.PI * i) / NA;
        const dirB = almondDir(phi, R * 0.80, R * 0.42, tag === 'L' ? 1 : -1);
        const dirR = almondDir(phi, SOCKET_A * 0.995, SOCKET_B * 0.995, tag === 'L' ? 1 : -1);
        const ballPt = bcW.clone()
          .add(dirB.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fwdLocal)));
        // pull onto the ball surface
        const off = ballPt.clone().sub(bcW);
        ballPt.copy(bcW).addScaledVector(off.normalize(), R * 1.002);
        const rimPt = anchor.clone().addScaledVector(fwdLocal, 0.0004)
          .add(dirR.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fwdLocal)));
        const col: THREE.Vector3[] = [];
        for (let r = 0; r <= ROWS; r++) {
          col.push(rel(ballPt.clone().lerp(rimPt, r / ROWS)));
        }
        grid.push(col);
      }
      const verts: number[] = []; const idx: number[] = [];
      for (const col of grid) for (const p of col) verts.push(p.x, p.y, p.z);
      for (let i = 0; i < NA; i++) for (let r = 0; r < ROWS; r++) {
        const a = i * (ROWS + 1) + r, b = (i + 1) * (ROWS + 1) + r;
        idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, lidMat);
      mesh.name = `Rt${upper ? 'Upper' : 'Lower'}Skirt${tag}`;
      return mesh;
    };
    eye.add(buildSkirt(true));
    eye.add(buildSkirt(false));

    // dark lash line along the upper rim
    const lashPts: number[] = []; const lashIdx: number[] = [];
    const NB = 28;
    for (let i = 0; i <= NB; i++) {
      const phi = (Math.PI * i) / NB;
      const dirR = almondDir(phi, SOCKET_A * 0.94, SOCKET_B * 0.90, tag === 'L' ? 1 : -1)
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fwdLocal));
      const p0 = anchor.clone().addScaledVector(fwdLocal, 0.0012).add(dirR);
      const p1 = p0.clone().addScaledVector(fwdLocal, -0.0014);
      const q0 = rel(p0); const q1 = rel(p1);
      lashPts.push(q0.x, q0.y, q0.z, q1.x, q1.y, q1.z);
      if (i < NB) { const a = i * 2; lashIdx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lashPts, 3));
    lg.setIndex(lashIdx);
    lg.computeVertexNormals();
    eye.add(new THREE.Mesh(lg, lashMat));

    // blinking upper lid: shell over the ball, pivots around the ball centre
    const lidTheta = Math.PI * 0.40;
    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.02, 28, 10, 0, Math.PI * 2, 0, lidTheta),
      lidMat
    );
    upper.position.copy(rel(bcW));
    const qUp = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      fwdLocal.clone().multiplyScalar(0.55).add(up.clone().multiplyScalar(0.84)).normalize()
    );
    upper.setRotationFromQuaternion(qUp);
    upper.userData.baseQuat = upper.quaternion.clone();
    upper.name = `RtUpperLid${tag}`;
    eye.add(upper);
    upperLids.push(upper);

    // subtle lower lid
    const lower = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.015, 24, 8, 0, Math.PI * 2, Math.PI * 0.66, Math.PI * 0.16),
      lidMat
    );
    lower.position.copy(rel(bcW));
    const qLo = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      fwdLocal.clone().multiplyScalar(0.30).add(up.clone().multiplyScalar(-0.95)).normalize()
    );
    lower.setRotationFromQuaternion(qLo);
    eye.add(lower);

    eyes.add(eye);
  }

  parentObj.add(eyes);
  eyes.scale.setScalar(98);   // cancels the skeleton's inherited ~0.01 shrink
  model.updateMatrixWorld(true);

  return { upperLids, blinkScale: 1 };
}

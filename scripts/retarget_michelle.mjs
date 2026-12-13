#!/usr/bin/env node
/**
 * SISHNA WORLD — true animation retargeting (world-space mapping).
 *
 * Michelle's armature carries +90°X with a compensating -90°X on Hips, while
 * Soldier/Xbot use different frames. Name-mapped clips are therefore wrong.
 * This script maps every animated bone rotation through WORLD space:
 *
 *   Q_target_local(t) = inv(Q_target_parent_world_anim(t)) * Q_source_world_anim(t)
 *
 * which is exact when both skeletons share the same rest pose in world space
 * (they do — both are standard Mixamo T-pose rigs). Hips translation is
 * mapped through the static parent world matrices, preserving bobbing.
 *
 * Output: Sishna.glb with Samba (own) + Idle/Walk/Run (Soldier) + Cheer/Talk (Xbot).
 */
import { NodeIO } from '@gltf-transform/core';
import fs from 'fs';

const ROOT = '/home/z/my-project/sishna-world/public/assets/characters';

// ---------- tiny quat / mat helpers ----------
const qid = [0, 0, 0, 1];
function qMul(a, b) { // a * b
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz
  ];
}
function qInv(q) { const [x, y, z, w] = q; const d = x * x + y * y + z * z + w * w; return [-x / d, -y / d, -z / d, w / d]; }
function qSlerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) { d = -d; bb = [-b[0], -b[1], -b[2], -b[3]]; }
  if (d > 0.9995) {
    return a.map((v, i) => v + (bb[i] - v) * t);
  }
  const th = Math.acos(Math.min(1, d));
  const st = Math.sin(th);
  const wa = Math.sin((1 - t) * th) / st, wb = Math.sin(t * th) / st;
  return a.map((v, i) => v * wa + bb[i] * wb);
}

// ---------- GLB parsing ----------
function parseGLB(path) {
  const data = fs.readFileSync(path);
  const jsonLen = data.readUInt32LE(12);
  const json = JSON.parse(data.slice(20, 20 + jsonLen).toString('utf8'));
  const binOff = 20 + jsonLen;
  const binLen = data.readUInt32LE(binOff);
  const bin = data.slice(binOff + 8, binOff + 8 + binLen);
  return { json, bin };
}

function readAccessor(json, bin, idx) {
  const acc = json.accessors;
  const a = acc[idx];
  const bv = json.bufferViews[a.bufferView];
  const compType = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
  const nComp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const byteOff = (bv.byteOffset || 0) + (a.byteOffset || 0);
  // Construct a proper view over the underlying ArrayBuffer (element-wise copy from a Buffer would misinterpret bytes!)
  const arr = new compType(bin.buffer, bin.byteOffset + byteOff, a.count * nComp);
  return { arr, count: a.count, nComp };
}

// ---------- node tree with rest TRS ----------
function buildTree(json) {
  const rawNodes = json.nodes;
  const nodes = rawNodes.map((n, i) => ({
    i,
    name: n.name || `node${i}`,
    t: n.translation || [0, 0, 0],
    r: n.rotation || [0, 0, 0, 1],
    s: n.scale || [1, 1, 1],
    children: []
  }));
  for (let i = 0; i < rawNodes.length; i++) {
    for (const ci of (rawNodes[i].children || [])) nodes[i].children.push(nodes[ci]);
  }
  const byName = new Map();
  for (const n of nodes) if (!byName.has(n.name)) byName.set(n.name, n);
  const roots = json.scenes[json.scene || 0].nodes.map(i => nodes[i]);
  return { nodes, byName, roots };
}

// collect bones in hierarchy order (top-down)
function hierarchyOrder(roots) {
  const out = [];
  const walk = (n, depth) => {
    out.push({ n, depth });
    for (const c of n.children) walk(c, depth + 1);
  };
  for (const r of roots) walk(r, 0);
  return out;
}

function sampleTrack(track, t) {
  const { times, values, interp } = track;
  const n = times.length;
  if (n === 0) return null;
  if (t <= times[0]) return values[0];
  if (t >= times[n - 1]) return values[n - 1];
  let lo = 0;
  while (lo < n - 1 && times[lo + 1] <= t) lo++;
  const hi = Math.min(n - 1, lo + 1);
  const f = (t - times[lo]) / Math.max(1e-6, times[hi] - times[lo]);
  if (values[0].length === 4) return qSlerp(values[lo], values[hi], f);
  return values[lo].map((v, i) => v + (values[hi][i] - v) * f);
}

function loadAnimTracks(json, bin, animIdx) {
  const anim = json.animations[animIdx];
  const tracks = new Map(); // nodeName -> {rotation?: track, translation?: track}
  for (const ch of anim.channels) {
    const node = json.nodes[ch.target.node];
    const name = node.name;
    const samp = anim.samplers[ch.sampler];
    const input = readAccessor(json, bin, samp.input);
    const output = readAccessor(json, bin, samp.output);
    const times = Array.from(input.arr);
    const values = [];
    for (let i = 0; i < output.count; i++) values.push(Array.from(output.arr.slice(i * output.nComp, (i + 1) * output.nComp)));
    if (!tracks.has(name)) tracks.set(name, {});
    tracks.get(name)[ch.target.path] = { times, values, interp: samp.interpolation || 'LINEAR' };
    tracks.get(name).nodeIndex = ch.target.node;
  }
  return { name: anim.name, tracks, channels: anim.channels, samplers: anim.samplers };
}

// ---------- main ----------
async function main() {
  const io = new NodeIO();
  const { json: tjson, bin: tbin } = parseGLB('/tmp/chars/Michelle.glb');
  const ttree = buildTree(tjson);
  const tOrder = hierarchyOrder(ttree.roots);

  // source GLBs
  const soldier = parseGLB(`${ROOT}/NPC_Male.glb`);
  const soldierTree = buildTree(soldier.json);
  const xbot = parseGLB('/tmp/chars/Xbot.glb');
  const xbotTree = buildTree(xbot.json);

  // rest world quaternions
  function restWorldQuats(tree) {
    const map = new Map(); // node -> quat
    const walk = (n, qParent) => {
      const qw = qMul(qParent, n.r);
      map.set(n, qw);
      for (const c of n.children) walk(c, qw);
    };
    for (const r of tree.roots) walk(r, qid);
    return map;
  }
  const sRestQ = restWorldQuats(soldierTree);
  const xRestQ = restWorldQuats(xbotTree);
  const tRestQ = restWorldQuats(ttree);

  // rest world MATRICES (for hips position mapping) — compose TRS down the tree
  function mat4Compose(t, q, s) {
    const [x, y, z, w] = q;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    const sx = s[0], sy = s[1], sz = s[2];
    return [
      (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
      (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
      (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
      t[0], t[1], t[2], 1
    ];
  }
  function m4Mul(a, b) { // column-major: a * b
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function m4Inv(m) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return m4Identity();
    det = 1.0 / det;
    return [
      (a11 * b11 - a12 * b10 + a13 * b09) * det,
      (a02 * b10 - a01 * b11 - a03 * b09) * det,
      (a31 * b05 - a32 * b04 + a33 * b03) * det,
      (a22 * b04 - a21 * b05 - a23 * b03) * det,
      (a12 * b08 - a10 * b11 - a13 * b07) * det,
      (a00 * b11 - a02 * b08 + a03 * b07) * det,
      (a32 * b02 - a30 * b05 - a33 * b01) * det,
      (a20 * b05 - a22 * b02 + a23 * b01) * det,
      (a10 * b10 - a11 * b08 + a13 * b06) * det,
      (a01 * b08 - a00 * b10 - a03 * b06) * det,
      (a30 * b04 - a31 * b02 + a33 * b00) * det,
      (a21 * b02 - a20 * b04 - a22 * b01) * det,
      (a11 * b07 - a10 * b09 - a12 * b06) * det,
      (a00 * b09 - a01 * b07 + a02 * b06) * det,
      (a31 * b01 - a30 * b03 - a32 * b00) * det,
      (a20 * b03 - a21 * b01 + a22 * b00) * det
    ];
  }
  function m4Identity() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function restWorldMat(tree) {
    const map = new Map();
    const walk = (n, mParent) => {
      const m = m4Mul(mParent, mat4Compose(n.t, n.r, n.s));
      map.set(n, m);
      for (const c of n.children) walk(c, m);
    };
    for (const r of tree.roots) walk(r, m4Identity());
    return map;
  }
  const soldierRestMat = restWorldMat(soldierTree);
  const tRestMat = restWorldMat(ttree);

  // ---------- retarget one source animation onto Michelle ----------
  function retargetAnim(srcTree, srcRestQ, srcTracks) {
    // map source bone name -> target node (same mixamorig names)
    const result = new Map(); // srcBoneName -> {rotation?: {times, values}, translation?: ...}
    const srcQAnim = new Map(); // node -> animated world quat cache per time handled per-bone below

    // For correctness process source hierarchy top-down; cache per bone animated world quat at sampled times is complex with differing keyframes.
    // Strategy: per bone, iterate its rotation track times; parent's animated world quat is sampled via recursive walk with memo per (bone,time).
    const qMemo = new Map(); // key: node.i + '@' + time.toFixed(4)
    function worldQuat(node, t, restQMap, tracks) {
      const key = node.i + '@' + t.toFixed(4);
      if (qMemo.has(key)) return qMemo.get(key);
      const tr = tracks.get(node.name);
      let qLocal = node.r;
      if (tr && tr.rotation && tr.rotation.times && tr.rotation.times.length > 0) {
        const s = sampleTrack(tr.rotation, t);
        if (s && s.length === 4 && s.every(v => Number.isFinite(v))) qLocal = s;
      }
      // find parent: walk tree upward — precompute parent map
      const parent = parentMap.get(node);
      const qParent = parent && parent !== node ? worldQuat(parent, t, restQMap, tracks) : qid;
      const qw = qMul(qParent, qLocal);
      qMemo.set(key, qw);
      return qw;
    }

    // build parent map for source tree
    const parentMap = new Map();
    const walkP = (n, p) => { parentMap.set(n, p); for (const c of n.children) walkP(c, n); };
    for (const r of srcTree.roots) walkP(r, null);

    // map source bone -> target node by name (also plain-name fallback)
    function targetFor(name) {
      let tn = ttree.byName.get(name);
      if (!tn) tn = ttree.byName.get(name.replace('mixamorig:', ''));
      if (!tn) tn = ttree.byName.get('mixamorig:' + name.replace('mixamorig:', ''));
      return tn;
    }

    // precompute target parent maps + animated world quats for target
    const tParentMap = new Map();
    const walkT = (n, p) => { tParentMap.set(n, p); for (const c of n.children) walkT(c, n); };
    for (const r of ttree.roots) walkT(r, null);

    for (const [boneName, tr] of srcTracks) {
      const targetNode = targetFor(boneName);
      if (!targetNode) continue;
      const srcNode = srcTree.byName.get(boneName);
      if (!srcNode) continue;
      if (tr.rotation) {
        const times = tr.rotation.times;
        const out = [];
        for (const t of times) {
          // source animated world quat
          qMemo.clear();
          const qsw = worldQuat(srcNode, t, srcRestQ, srcTracks);
          // target parent animated world quat (target uses SAME converted tracks we are building — but parents may not be converted yet;
          // process hierarchy order: use target REST world quat for parents that have no converted track yet, else recurse through converted values)
          // Simplified exact approach: compute target parent world quat by walking target tree, sampling CONVERTED tracks if exists else rest.
          const tParent = tParentMap.get(targetNode);
          let qtp;
          if (!tParent) qtp = qid;
          else {
            // walk up collecting needed chain, then compute top-down
            const chain = [];
            let cur = tParent;
            while (cur) { chain.push(cur); cur = tParentMap.get(cur); }
            chain.reverse();
            qtp = qid;
            for (const cn of chain) {
              const conv = result.get(cn.name);
              const qLocal = conv && conv.rotation ? sampleTrack(conv.rotation, t) : cn.r;
              qtp = qMul(qtp, qLocal);
            }
          }
          const qtl = qMul(qInv(qtp), qsw);
          out.push(qtl);
        }
        result.set(boneName, { rotation: { times, values: out } });
      }
      if (tr.translation && boneName.toLowerCase().includes('hips')) {
        console.log(`    [src] ${boneName} trans times=${tr.translation.times.length} values=${tr.translation.values.length}`);
        // hips translation: T_t = inv(Wt_parent_rest) * Ws_parent_rest * T_s(t)
        const sParent = parentMap.get(srcNode);
        const tParentN = tParentMap.get(targetNode);
        const WsP = sParent ? restMatOf(srcTree, sParent) : m4Identity();
        const WtP = tParentN ? restMatOf(ttree, tParentN) : m4Identity();
        if (!WsP || !WtP) console.log('  ! debug', boneName, 'sParent', !!sParent, 'tParentN', !!tParentN);
        const WtPinv = m4Inv(WtP);
        const times = tr.translation.times;
        const out = [];
        for (const t of times) {
          const p = sampleTrack(tr.translation, t);
          if (!p) continue;
          // world pos = WsP * p  (p is local translation)
          const wp = [
            WsP[0] * p[0] + WsP[4] * p[1] + WsP[8] * p[2] + WsP[12],
            WsP[1] * p[0] + WsP[5] * p[1] + WsP[9] * p[2] + WsP[13],
            WsP[2] * p[0] + WsP[6] * p[1] + WsP[10] * p[2] + WsP[14]
          ];
          // target local = WtPinv * wp
          const lp = [
            WtPinv[0] * wp[0] + WtPinv[4] * wp[1] + WtPinv[8] * wp[2] + WtPinv[12],
            WtPinv[1] * wp[0] + WtPinv[5] * wp[1] + WtPinv[9] * wp[2] + WtPinv[13],
            WtPinv[2] * wp[0] + WtPinv[6] * wp[1] + WtPinv[10] * wp[2] + WtPinv[14]
          ];
          out.push(lp);
        }
        const cur = result.get(boneName) || {};
        cur.translation = { times, values: out };
        console.log(`    [conv] ${boneName} trans times=${times.length} out=${out.length}`);
        result.set(boneName, cur);
      }
    }
    return result;
  }

  function restMatOf(tree, node) {
    // compute rest world matrix of a node (static)
    const chain = [];
    let cur = node;
    while (cur) { chain.push(cur); cur = parentMapOf(tree).get(cur); }
    chain.reverse();
    let m = m4Identity();
    for (const n of chain) m = m4Mul(m, mat4Compose(n.t, n.r, n.s));
    return m;
  }
  const treeParentMaps = new WeakMap();
  function parentMapOf(tree) {
    if (!treeParentMaps.has(tree)) {
      const pm = new Map();
      const walk = (n, p) => { pm.set(n, p); for (const c of n.children) walk(c, n); };
      for (const r of tree.roots) walk(r, null);
      treeParentMaps.set(tree, pm);
    }
    return treeParentMaps.get(tree);
  }

  // ---------- build animations into Michelle doc ----------
  const doc = await io.read('/tmp/chars/Michelle.glb');
  const root = doc.getRoot();
  const allNodes = new Map();
  const walkN = (n) => { allNodes.set(n.getName(), n); for (const c of n.listChildren()) walkN(c); };
  for (const n of root.listNodes()) walkN(n);
  // keep only Samba from Michelle's own anims
  for (const a of [...root.listAnimations()]) {
    const an = a.getName() || '';
    if (/samba/i.test(an)) a.setName('Samba');
    else a.dispose();
  }
  const buffer = root.listBuffers()[0];

  const JOBS = [
    ['Idle', soldier.json, soldier.bin, 0],
    ['Walk', soldier.json, soldier.bin, 3],
    ['Run', soldier.json, soldier.bin, 1],
    ['Cheer', xbot.json, xbot.bin, 0],
    ['Talk', xbot.json, xbot.bin, 1]
  ];

  for (const [outName, sjson, sbin, idx] of JOBS) {
    const animData = loadAnimTracks(sjson, sbin, idx);
    const tree = sjson.animations[idx] && (outName === 'Idle' || outName === 'Walk' || outName === 'Run') ? soldierTree : xbotTree;
    const restQ = (tree === soldierTree) ? sRestQ : xRestQ;
    const converted = retargetAnim(tree, restQ, animData.tracks);
    const anim = doc.createAnimation();
    anim.setName(outName);
    let channels = 0;
    for (const [boneName, tr] of converted) {
      const tn = allNodes.get(boneName) || allNodes.get(boneName.replace('mixamorig:', ''));
      if (!tn) continue;
      if (tr.rotation) {
        const times = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(tr.rotation.times)).setBuffer(buffer);
        const values = doc.createAccessor().setType('VEC4').setArray(new Float32Array(tr.rotation.values.flat())).setBuffer(buffer);
        const sampler = doc.createAnimationSampler();
        sampler.setInput(times); sampler.setOutput(values); sampler.setInterpolation('LINEAR');
        const ch = doc.createAnimationChannel();
        ch.setTargetNode(tn); ch.setTargetPath('rotation'); ch.setSampler(sampler);
        anim.addSampler(sampler); anim.addChannel(ch);
        channels++;
      }
      if (tr.translation) {
        console.log(`    trans ${boneName}: times=${tr.translation.times.length} values=${tr.translation.values.length}`);
        const times = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(tr.translation.times)).setBuffer(buffer);
        const values = doc.createAccessor().setType('VEC3').setArray(new Float32Array(tr.translation.values.flat())).setBuffer(buffer);
        const sampler = doc.createAnimationSampler();
        sampler.setInput(times); sampler.setOutput(values); sampler.setInterpolation('LINEAR');
        const ch = doc.createAnimationChannel();
        ch.setTargetNode(tn); ch.setTargetPath('translation'); ch.setSampler(sampler);
        anim.addSampler(sampler); anim.addChannel(ch);
        channels++;
      }
    }
    console.log(`  + ${outName}: ${channels} channels`);
  }

  const { unpartition, dedup, prune } = await import('@gltf-transform/functions');
  await doc.transform(prune(), dedup(), unpartition());
  await io.write(`${ROOT}/Sishna.glb`, doc);
  console.log(`=> Sishna.glb ${(fs.statSync(`${ROOT}/Sishna.glb`).size / 1e6).toFixed(2)} MB, anims: ${root.listAnimations().length}`);
}

main().catch(e => { console.error(e); process.exit(1); });

#!/usr/bin/env node
/**
 * SISHNA WORLD — character animation baking v2
 * Sources locomotion clips from standard Mixamo-rig models (Soldier, Xbot)
 * whose skeleton hierarchy exactly matches the targets, then remaps each
 * animation's channels onto the target skeleton by bone name.
 */
import { NodeIO } from '@gltf-transform/core';
import { mergeDocuments, unpartition, dedup, prune } from '@gltf-transform/functions';
import fs from 'fs';

const io = new NodeIO();
const ROOT = '/home/z/my-project/sishna-world/public/assets/characters';

const JOB = {
  Sishna: {
    base: '/tmp/chars/Michelle.glb',
    out: `${ROOT}/Sishna.glb`,
    // [outName, sourceFile, sourceAnimIndex]
    clips: [
      ['Idle', '/home/z/my-project/sishna-world/public/assets/characters/NPC_Male.glb', 0],   // Soldier Idle
      ['Walk', '/home/z/my-project/sishna-world/public/assets/characters/NPC_Male.glb', 3],   // Soldier Walk
      ['Run', '/home/z/my-project/sishna-world/public/assets/characters/NPC_Male.glb', 1],    // Soldier Run
      ['Cheer', '/tmp/chars/Xbot.glb', 0],                                                    // Xbot agree
      ['Talk', '/tmp/chars/Xbot.glb', 1]                                                      // Xbot headShake
    ],
    keepOwnSamba: true
  },
  Aswin: {
    base: '/tmp/chars/cand/Btw-Harsh_Harsh-3Dportfolio.glb',
    out: `${ROOT}/Aswin.glb`,
    clips: [
      ['Idle', '/tmp/chars/Xbot.glb', 2],   // idle
      ['Walk', '/tmp/chars/Xbot.glb', 6],   // walk
      ['Run', '/tmp/chars/Xbot.glb', 3],    // run
      ['Cheer', '/tmp/chars/Xbot.glb', 0],  // agree
      ['Talk', '/tmp/chars/Xbot.glb', 1]    // headShake
    ]
  },
  NPC_Gentleman: {
    base: '/tmp/chars/readyplayer.me.glb',
    out: `${ROOT}/NPC_Gentleman.glb`,
    clips: [
      ['Idle', '/tmp/chars/Xbot.glb', 2],
      ['Walk', '/tmp/chars/Xbot.glb', 6],
      ['Cheer', '/tmp/chars/Xbot.glb', 0],
      ['Talk', '/tmp/chars/Xbot.glb', 1]
    ]
  }
};

function collectNodes(root, map) {
  const walk = (n) => {
    map.set(n.getName(), n);
    for (const c of n.listChildren()) walk(c);
  };
  for (const n of root.listNodes()) walk(n);
}

async function bake(name, cfg) {
  console.log(`\n=== Baking ${name} ===`);
  const baseDoc = await io.read(cfg.base);
  const baseRoot = baseDoc.getRoot();
  const allNodes = new Map();
  collectNodes(baseRoot, allNodes);
  const baseScene = baseRoot.listScenes()[0];

  if (cfg.keepOwnSamba) {
    for (const anim of baseRoot.listAnimations()) {
      const an = anim.getName() || '';
      if (/samba/i.test(an)) anim.setName('Samba');
      else if (/tpose/i.test(an)) anim.setName('TPose');
    }
  }

  for (const [outName, srcFile, srcIdx] of cfg.clips) {
    const srcDoc = await io.read(srcFile);
    // detach source scene subtrees so only the animation + nodes merge in
    for (const scene of srcDoc.getRoot().listScenes()) {
      for (const child of [...scene.listChildren()]) scene.removeChild(child);
    }
    const srcAnims = srcDoc.getRoot().listAnimations();
    const srcAnim = srcAnims[srcIdx];
    if (!srcAnim) { console.log(`  ! missing anim idx ${srcIdx} in ${srcFile}`); continue; }
    const srcAnimCount = srcAnims.length;

    const prevSet = new Set(baseRoot.listAnimations());
    // track base scene children before merge
    const prevSceneChildren = new Set(baseScene ? baseScene.listChildren() : []);
    await mergeDocuments(baseDoc, srcDoc);
    // remove any scene children added by the merge (imported skeleton/mesh roots)
    if (baseScene) {
      for (const child of [...baseScene.listChildren()]) {
        if (!prevSceneChildren.has(child)) baseScene.removeChild(child);
      }
    }
    const added = baseRoot.listAnimations().filter(a => !prevSet.has(a));

    // The merged doc adds one animation per source animation — find the one matching srcAnim by channel count
    let baked = null;
    const wantChannels = srcAnim.listChannels().length;
    for (const a of added) {
      if (a.listChannels().length === wantChannels) { baked = a; break; }
    }
    if (!baked && added.length) baked = added[added.length - 1];
    if (!baked) { console.log(`  ! could not locate merged clip for ${outName}`); continue; }

    let remapped = 0, skipped = 0;
    for (const ch of baked.listChannels()) {
      const tNode = ch.getTargetNode();
      if (!tNode) { skipped++; continue; }
      const tName = tNode.getName();
      // source bones are mixamorig:X; target skeletons use either mixamorig:X (Michelle) or X (Avaturn/RPM)
      const candidates = [tName, tName.replace('mixamorig:', ''), 'mixamorig:' + tName.replace('mixamorig:', '')];
      let baseNode = null;
      for (const c of candidates) { baseNode = allNodes.get(c); if (baseNode) break; }
      if (!baseNode) { skipped++; continue; }
      ch.setTargetNode(baseNode);
      remapped++;
    }
    baked.setName(outName);
    // dispose all other imported animations (they belong to the imported skeleton)
    for (const a of added) {
      if (a !== baked) a.dispose();
    }
    console.log(`  + ${outName} <- ${srcFile.split('/').pop()}#${srcIdx} (remapped ${remapped}, skipped ${skipped})`);
  }

  for (const a of [...baseRoot.listAnimations()]) {
    const an = a.getName() || '';
    if (an === 'TPose' || /^Armature/.test(an)) a.dispose();
  }

  // dispose orphaned nodes imported by merges (not part of any scene, not in base set)
  const keep = new Set(allNodes.keys());
  const imported = baseRoot.listNodes().filter(n => !keep.has(n.getName()));
  // deepest first so children go before parents
  imported.sort((a, b) => b.listChildren().length - a.listChildren().length);
  let disposed = 0;
  for (const n of imported) {
    try { n.dispose(); disposed++; } catch { /* still referenced */ }
  }
  for (const s of baseRoot.listScenes()) {
    if (s !== baseScene && s.listChildren().length === 0) s.dispose();
  }
  console.log(`  disposed ${disposed} imported nodes`);

  await baseDoc.transform(prune(), dedup(), unpartition());
  await io.write(cfg.out, baseDoc);
  const size = fs.statSync(cfg.out).size;
  console.log(`  => ${cfg.out} (${(size / 1e6).toFixed(2)} MB), animations: ${baseRoot.listAnimations().length}`);
}

for (const [name, cfg] of Object.entries(JOB)) await bake(name, cfg);
console.log('\nDONE v2');

#!/usr/bin/env node
/**
 * SISHNA WORLD - Character animation baking pipeline.
 * Bakes Ready Player Me animation-library clips onto the game characters,
 * producing single self-contained animated GLBs.
 *
 * Skeletons:
 *  - Aswin (Avaturn): plain Mixamo-style names (Hips, Spine, ...) -> direct map
 *  - Sishna (Michelle): "mixamorig:" prefixed names -> prefix remap
 *  - NPC Gentleman (RPM): plain names -> direct map
 */
import { NodeIO } from '@gltf-transform/core';
import { mergeDocuments, unpartition, dedup, prune } from '@gltf-transform/functions';

const io = new NodeIO();

const ROOT = '/home/z/my-project/sishna-world/public/assets/characters';
const ANIM = '/tmp/anims';

const JOB = {
  // output: [basename, baseGlb, prefixMap(bool), clips: {outName: srcFile}]
  Aswin: {
    base: `${ROOT}/Aswin_Base.glb`,
    prefix: '',
    clips: {
      Idle: 'M_Standing_Idle_001.glb',
      Walk: 'M_Walk_001.glb',
      WalkBack: 'M_Walk_Backwards_001.glb',
      Jog: 'M_Jog_001.glb',
      Run: 'M_Run_001.glb',
      Jump: 'M_Walk_Jump_001.glb',
      Fall: 'M_Falling_Idle_002.glb',
      Dance: 'M_Dances_001.glb',
      Talk: 'M_Talking_Variations_001.glb',
      Cheer: 'M_Standing_Expressions_001.glb'
    }
  },
  Sishna: {
    base: `${ROOT}/Sishna_Base.glb`,
    prefix: 'mixamorig:',
    keepOwn: true, // keep Michelle's own SambaDance + TPose, renamed
    clips: {
      Idle: 'F_Standing_Idle_001.glb',
      Walk: 'F_Walk_002.glb',
      WalkBack: 'F_Walk_Backwards_001.glb',
      Jog: 'F_Jog_001.glb',
      Run: 'F_Run_001.glb',
      Jump: 'F_Walk_Jump_001.glb',
      Fall: 'F_Falling_Idle_001.glb',
      Dance: 'F_Dances_001.glb',
      Talk: 'F_Talking_Variations_001.glb',
      Cheer: 'F_Dances_004.glb'
    }
  },
  NPC_Gentleman: {
    base: `${ROOT}/NPC_Gentleman_Base.glb`,
    prefix: '',
    clips: {
      Idle: 'M_Standing_Idle_001.glb',
      Walk: 'M_Walk_001.glb',
      Wave: 'M_Standing_Expressions_002.glb',
      Talk: 'M_Talking_Variations_002.glb'
    }
  }
};

function normalizeName(n) {
  // RPM library nodes may live under "RootNode"/"Armature" parents; bone names are clean.
  return n;
}

async function bake(name, cfg) {
  console.log(`\n=== Baking ${name} ===`);
  const baseDoc = await io.read(cfg.base);
  const baseRoot = baseDoc.getRoot();

  const sceneNodes = new Map();
  for (const n of baseRoot.listNodes()) sceneNodes.set(n.getName(), n);
  // some models nest nodes deeply
  function collectNodes(node, map) {
    map.set(node.getName(), node);
    for (const c of node.listChildren()) collectNodes(c, map);
  }
  const allNodes = new Map();
  for (const n of baseRoot.listNodes()) collectNodes(n, allNodes);

  // Keep own animations (e.g. Michelle SambaDance)
  const keepAnimations = [];
  if (cfg.keepOwn) {
    for (const anim of baseDoc.getRoot().listAnimations()) {
      const an = anim.getName() || '';
      if (/samba/i.test(an)) anim.setName('Samba');
      else if (/tpose/i.test(an)) anim.setName('TPose');
      else continue;
      keepAnimations.push(an);
    }
    console.log('keeping own animations:', keepAnimations.join(', '));
  }

  for (const [outName, file] of Object.entries(cfg.clips)) {
    const srcDoc = await io.read(`${ANIM}/${file}`);
    const srcRoot = srcDoc.getRoot();
    const anims = srcRoot.listAnimations();
    if (!anims.length) { console.log(`  ! no animation in ${file}`); continue; }

    // Record source node name -> base target node before merge (by name in src doc)
    const srcAnim = anims[0];
    const srcChannels = srcAnim.listChannels();
    const nameOf = (node) => node.getName();

    // merge src into base (dedups buffers)
    await mergeDocuments(baseDoc, srcDoc);

    // After merge, find the newly added animation(s)
    const allAnims = baseDoc.getRoot().listAnimations();
    // The merged animation is the last one whose name matches srcAnim name or newly added
    let baked = null;
    const beforeNames = new Set();
    // We track by: after merge, animation count increased; pick the one not seen before merge
    const prevAnims = allAnims.slice(0, allAnims.length - anims.length);
    for (const a of prevAnims) beforeNames.add(a);
    const added = allAnims.filter(a => !beforeNames.has(a));
    baked = added[0];

    if (!baked) { console.log(`  ! could not locate merged animation for ${file}`); continue; }

    // Remap channels: find target node in base skeleton by name
    let remapped = 0, skipped = 0;
    for (const ch of baked.listChannels()) {
      const tNode = ch.getTargetNode();
      if (!tNode) { skipped++; continue; }
      const tName = nameOf(tNode);
      let baseNode = allNodes.get(tName);
      if (!baseNode && cfg.prefix) baseNode = allNodes.get(cfg.prefix + tName);
      if (!baseNode) { skipped++; continue; } // bone missing on this avatar (e.g. fingers)
      ch.setTargetNode(baseNode);
      remapped++;
    }

    // Remove imported helper nodes that are now orphaned (not part of scene)
    // They are detached from any scene, harmless, but clean them for size.
    const sceneSet = new Set();
    for (const n of baseRoot.listNodes()) sceneSet.add(n);
    // do not aggressively delete; gltf-transform merge leaves them unreferenced
    baked.setName(outName);
    console.log(`  + ${outName} <- ${file} (channels remapped: ${remapped}, skipped: ${skipped})`);
  }

  // Strip T-Pose helper animations if any (keep clean set)
  for (const a of [...baseDoc.getRoot().listAnimations()]) {
    if (a.getName() === 'TPose') { a.dispose(); }
  }

  const outPath = `${ROOT}/${name}.glb`;
  await baseDoc.transform(prune(), dedup(), unpartition());
  await io.write(outPath, baseDoc);
  const size = (await import('fs')).statSync(outPath).size;
  console.log(`  => wrote ${outPath} (${(size / 1e6).toFixed(2)} MB), animations: ${baseDoc.getRoot().listAnimations().length}`);
}

for (const [name, cfg] of Object.entries(JOB)) {
  await bake(name, cfg);
}
console.log('\nALL CHARACTERS BAKED');

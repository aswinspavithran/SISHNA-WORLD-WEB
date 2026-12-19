#!/usr/bin/env node
/**
 * SISHNA WORLD — NPC variant library baker.
 * Clones base characters and bakes per-character material colours so every named
 * NPC is a distinct GLB (not a runtime tint). Outputs public/assets/characters/npc/<id>.glb
 */
import { NodeIO } from '@gltf-transform/core';
import * as path from 'path';
import * as fs from 'fs';

const io = new NodeIO();
const ROOT = '/home/z/my-project/sishna-world/public/assets/characters';
const OUT = path.join(ROOT, 'npc');
fs.mkdirSync(OUT, { recursive: true });

// charId -> { base, colors: {meshNameIncludes: hex}, scale? }
const FEMALE_BASE = path.join(ROOT, 'Sishna_V2.glb');
const MALE_BASE = path.join(ROOT, 'NPC_Gentleman.glb');

const JOBS = {
  swapna: { base: FEMALE_BASE, cols: { kurta: 0x8a2f3f, trouser: 0x6a4a5a, hair: 0x3a3230 } },
  sahishna: { base: FEMALE_BASE, cols: { kurta: 0x6a9ad0, trouser: 0x2a3a5a, hair: 0x14100e }, scale: 0.84 },
  anusree: { base: FEMALE_BASE, cols: { kurta: 0xc05a7a, trouser: 0x3a5a6a, hair: 0x141414 } },
  farah: { base: FEMALE_BASE, cols: { kurta: 0x8a5a7a, trouser: 0x4a3a5a, hair: 0x201818 } },
  soorya: { base: FEMALE_BASE, cols: { kurta: 0xd09a4a, trouser: 0x6a4a3a, hair: 0x181212 } },
  aysel: { base: FEMALE_BASE, cols: { kurta: 0x4a8a8a, trouser: 0x2a4a4a, hair: 0x141414 } },
  mariya: { base: FEMALE_BASE, cols: { kurta: 0xa04a6a, trouser: 0x4a3a4a, hair: 0x181414 } },
  gouri: { base: FEMALE_BASE, cols: { kurta: 0x3a7a6a, trouser: 0x2a4a4a, hair: 0x141414 } },
  anagha: { base: FEMALE_BASE, cols: { kurta: 0x7a6ad0, trouser: 0x3a3a5a, hair: 0x101010 } },
  aiswarya: { base: FEMALE_BASE, cols: { kurta: 0xc07a5a, trouser: 0x5a3a2a, hair: 0x181414 } },
  mohanan: { base: MALE_BASE, cols: { top: 0x8a6a42, bottom: 0x5a4632, hair: 0x9a9a9a, beard: 0x9a9a9a } },
  mubi: { base: MALE_BASE, cols: { top: 0x5a7a4a, bottom: 0x2a3a4a, hair: 0x1a1a1a, beard: 0x1a1a1a } },
  aravind: { base: MALE_BASE, cols: { top: 0x4a6a8a, bottom: 0x3a3a3a, hair: 0x1a1a1a, beard: 0x241812 } },
  amal: { base: MALE_BASE, cols: { top: 0x6a5a3a, bottom: 0x333a2a, hair: 0x181818, beard: 0x181818 } },
  firoz: { base: MALE_BASE, cols: { top: 0x5a3a5a, bottom: 0x2a2a3a, hair: 0x141414, beard: 0x141414 } },
  kiran: { base: MALE_BASE, cols: { top: 0x3a4a6a, bottom: 0x2a2a2a, hair: 0x1a1a1a, beard: 0x2a2a2a } },
  joe: { base: MALE_BASE, cols: { top: 0x3a6a5a, bottom: 0x2a3a3a, hair: 0x201810, beard: 0x201810 } },
  abhay: { base: MALE_BASE, cols: { top: 0x4a4a6a, bottom: 0x26262e, hair: 0x141414, beard: 0x141414 } }
};

function hexToRgbArray(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, 1];
}

async function bake(id, job) {
  const doc = await io.read(job.base);
  const root = doc.getRoot();
  // recolor materials whose mesh name matches
  for (const mesh of root.listMeshes()) {
    const name = (mesh.getName() || '').toLowerCase();
    for (const [key, hex] of Object.entries(job.cols)) {
      if (name.includes(key)) {
        const col = hexToRgbArray(hex);
        for (const prim of mesh.listPrimitives()) {
          const mat = prim.getMaterial();
          if (!mat) continue;
          mat.setBaseColorFactor(col);
        }
      }
    }
  }
  if (job.scale) {
    for (const scene of root.listScenes()) {
      for (const node of scene.listChildren()) {
        if (node.getMesh()) {
          const s = node.getScale() ?? [1, 1, 1];
          node.setScale(s.map(v => v * job.scale));
        }
      }
    }
  }
  const out = path.join(OUT, `${id}.glb`);
  await io.write(out, doc);
  console.log(`baked ${id} -> ${out} (${fs.statSync(out).size} bytes)`);
}

const only = process.argv[2];
(async () => {
  for (const [id, job] of Object.entries(JOBS)) {
    if (only && id !== only) continue;
    try {
      await bake(id, job);
    } catch (e) {
      console.error(`FAILED ${id}:`, e.message);
    }
  }
  console.log('NPC library done');
})();

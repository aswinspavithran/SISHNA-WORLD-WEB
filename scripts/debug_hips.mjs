import fs from 'fs';
const ROOT = '/home/z/my-project/sishna-world/public/assets/characters';
function parseGLB(path) {
  const data = fs.readFileSync(path);
  const jl = data.readUInt32LE(12);
  console.log('jsonLen', jl, 'fileLen', data.length);
  const json = JSON.parse(data.slice(20, 20 + jl).toString('utf8'));
  return json;
}
const s = parseGLB(ROOT + '/NPC_Male.glb');
console.log('keys:', Object.keys(s).join(','));
console.log('animations:', s.animations?.length);
const anim = s.animations[0];
const hipsCh = anim.channels.find(c => s.nodes[c.target.node].name === 'mixamorig:Hips' && c.target.path === 'translation');
console.log('hips channel found:', !!hipsCh);
const samp = anim.samplers[hipsCh.sampler];
const acc = s.accessors[samp.input];
const bv = s.bufferViews[acc.bufferView];
console.log('input accessor:', acc.count, 'bv off:', bv.byteOffset, 'len:', bv.byteLength);

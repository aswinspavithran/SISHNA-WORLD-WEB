// SISHNA WORLD — prebuild asset fetch
// The repo ships source + manifest; binary assets (GLB models, art, audio)
// are fetched from the SISHNA-WORLD-WEB repository at build time so every
// Vercel deployment has the full asset library without bloating this repo.
// Locally, existing files are kept (fast no-op).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'public', 'assets');
const MANIFEST = path.join(ASSETS, 'MANIFEST.json');
const RAW_BASE = 'https://raw.githubusercontent.com/aswinspavithran/SISHNA-WORLD-WEB/main/public/assets';

const B64_OVERRIDE = {
  'characters/Sishna_HD.glb': 'characters/Sishna_HD_b64.txt',
};

async function fetchOne(rel, dest, size) {
  const url = `${RAW_BASE}/${rel}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000 && size > 10000) throw new Error(`too small (${buf.length})`);
      fs.writeFileSync(dest, buf);
      return true;
    } catch (e) {
      if (attempt === 2) { console.warn(`[fetch-assets] FAILED ${rel}: ${e.message}`); return false; }
      await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return false;
}

async function main() {
  if (!fs.existsSync(MANIFEST)) { console.log('[fetch-assets] no manifest, skip'); return; }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const rels = Object.keys(manifest);
  let need = 0, done = 0, fail = 0;

  // b64 overrides first (guaranteed-new assets ship with the repo)
  for (const [glb, txt] of Object.entries(B64_OVERRIDE)) {
    const txtPath = path.join(ASSETS, txt);
    const glbPath = path.join(ASSETS, glb);
    if (fs.existsSync(txtPath)) {
      try {
        const b64 = fs.readFileSync(txtPath, 'utf8').trim();
        fs.writeFileSync(glbPath, Buffer.from(b64, 'base64'));
        console.log(`[fetch-assets] decoded override ${glb} (${(b64.length / 1e6).toFixed(1)} MB b64)`);
      } catch (e) { console.warn(`[fetch-assets] override decode failed: ${e.message}`); }
    }
  }

  const jobs = [];
  for (const rel of rels) {
    const dest = path.join(ASSETS, rel);
    if (B64_OVERRIDE[rel] && fs.existsSync(dest)) continue; // overridden above
    if (fs.existsSync(dest)) {
      const st = fs.statSync(dest);
      const want = manifest[rel];
      if (st.size > 500 && (want === undefined || Math.abs(st.size - want) / Math.max(1, want) < 0.25)) continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    need++;
    jobs.push({ rel, dest, size: manifest[rel] });
  }
  console.log(`[fetch-assets] ${rels.length} files in manifest, ${need} to fetch`);

  const CONC = 6;
  let idx = 0;
  async function worker() {
    while (idx < jobs.length) {
      const j = jobs[idx++];
      const ok = await fetchOne(j.rel, j.dest, j.size);
      if (ok) done++; else fail++;
      if ((done + fail) % 10 === 0) console.log(`[fetch-assets] ${done + fail}/${jobs.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  console.log(`[fetch-assets] done: ${done} fetched, ${fail} failed, ${rels.length - need} cached`);
  if (fail > 0 && done === 0) {
    console.warn('[fetch-assets] all fetches failed — continuing with whatever exists');
  }
}

main().catch(e => { console.warn('[fetch-assets] error', e); });

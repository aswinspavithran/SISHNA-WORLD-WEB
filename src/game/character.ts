// SISHNA WORLD — 3D character system (v3)
// One facade for two backends:
//   • parametric humans (human.ts) for all 20 named characters — realistic
//     faces, living eyes, expressions, blinking, procedural animation
//   • baked GLB loading for anything else (custom assets)
// The public API is unchanged, so every engine keeps working.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { Human, HumanAnim } from './human';
import { humanLookFor, HUMAN_LOOKS, HumanLook } from './data/characters';
import { GAME, STORAGE_KEYS } from './data/config';
import { applyHdFixup, RtEyes } from './hdFixup';

export type AnimName =
  | 'Idle' | 'Walk' | 'WalkBack' | 'Jog' | 'Run' | 'Jump' | 'Fall'
  | 'Dance' | 'Talk' | 'Cheer' | 'Samba' | 'Wave'
  | 'Sit' | 'Drink' | 'Door';

export class GameCharacter {
  root: THREE.Group = new THREE.Group();
  mixer: THREE.AnimationMixer | null = null;
  actions: Partial<Record<AnimName, THREE.AnimationAction>> = {};
  current: AnimName | null = null;
  loaded = false;
  name: string;
  height = 1.65;
  parametric = false;
  human: Human | null = null;
  private fadeSpeed = 0.22;
  private onLoaded?: () => void;
  private gltfModel: THREE.Object3D | null = null;
  private rtEyes: RtEyes | null = null;

  constructor(name: string, url: string, onLoaded?: () => void, opts?: { forceParametric?: boolean; glbUrl?: string }) {
    this.name = name;
    this.onLoaded = onLoaded;
    const useHD = !!(GAME.sishnaHD && name === 'Sishna' && !opts?.forceParametric);
    if (opts?.glbUrl) {
      url = opts.glbUrl;
    } else if (useHD) {
      url = '/assets/characters/Sishna_HD.glb';
    }
    const look = (useHD || opts?.glbUrl) ? null : resolveLook(name, url);
    if (look) {
      this.setupParametric(look);
    } else {
      const loader = new GLTFLoader();
      // Deployments whose asset library predates a model fall back to the
      // public SISHNA-WORLD-WEB repository (raw fetch, CORS-enabled).
      const RAW_ASSETS = 'https://raw.githubusercontent.com/aswinspavithran/SISHNA-WORLD-WEB/main/public';
      const attempt = (src: string, isFallback: boolean) => {
        loader.load(src, (gltf: GLTF) => this.setup(gltf), undefined, () => {
          if (!isFallback && src.startsWith('/')) {
            attempt(RAW_ASSETS + src, true);
            return;
          }
          console.warn(`[character] failed to load ${src}`);
        });
      };
      attempt(url, false);
    }
  }

  // ---------- parametric backend ----------
  private setupParametric(look: HumanLook) {
    this.parametric = true;
    const human = new Human(look);
    this.human = human;
    this.height = look.height;
    this.loaded = true;
    this.current = 'Idle';
    this.root.add(human.root);
    // Defer the callback: engines create `const c = new GameCharacter(...)` and
    // assign it inside the onLoaded callback — a synchronous call would run
    // before the constructor returns (TDZ ReferenceError).
    const cb = this.onLoaded;
    if (cb) setTimeout(() => cb(), 0);
  }

  // ---------- GLB backend ----------
  private setup(gltf: GLTF) {
    const model = gltf.scene;
    // Repair the shipped HD base (open sockets, real eyes, materials) first so
    // bounds, tints and morph driving all see the corrected character.
    this.rtEyes = applyHdFixup(model);
    let skm: THREE.SkinnedMesh | null = null;
    model.traverse((o) => {
      const obj = o as THREE.Mesh;
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if ((o as THREE.SkinnedMesh).isSkinnedMesh && !skm) skm = o as THREE.SkinnedMesh;
        if (obj.material) {
          const m = obj.material as THREE.MeshStandardMaterial;
          m.side = THREE.FrontSide;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.7;
          if (m.roughness > 0.92) m.roughness = 0.78;
        }
      }
    });
    if (skm) skm.frustumCulled = false;
    this.gltfModel = model;
    this.root.add(model);

    const bounds = this.computeBounds(model, skm);
    const size = new THREE.Vector3();
    bounds.getSize(size);
    if (size.y > 0.01 && (size.y > 4 || size.y < 0.9)) {
      const s = 1.62 / size.y;
      model.scale.setScalar(s);
      this.height = size.y * s;
    } else if (size.y > 0.01) {
      this.height = size.y;
    }

    this.mixer = new THREE.AnimationMixer(model);
    this.mixer.addEventListener('finished', () => {
      // one-shot clips (Jump/Drink/Door) return to idle automatically
      if (this.current === 'Jump' || this.current === 'Drink' || this.current === 'Door') {
        this.play('Idle', 0.18);
      }
    });
    for (const clip of gltf.animations) {
      const nm = (clip.name || '').split('|').pop() as string;
      const key = this.resolveAnim(nm);
      if (key && !this.actions[key]) {
        this.actions[key] = this.mixer.clipAction(clip);
      }
    }
    (['Idle', 'Walk', 'WalkBack', 'Jog', 'Run', 'Fall', 'Dance', 'Talk', 'Cheer', 'Samba', 'Wave', 'Sit'] as AnimName[])
      .forEach(k => { const a = this.actions[k]; if (a) a.loop = THREE.LoopRepeat; });
    (['Jump', 'Drink', 'Door'] as AnimName[]).forEach(k => {
      const a = this.actions[k];
      if (a) { a.loop = THREE.LoopOnce; a.clampWhenFinished = true; }
    });

    this.loaded = true;
    this.play('Idle');
    this.applyGlbLookTint();
    this.onLoaded?.();
  }

  /** Wardrobe bridge: recolour the top garment material from the saved look. */
  private applyGlbLookTint() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.save);
      if (!raw || !this.gltfModel) return;
      const save = JSON.parse(raw);
      const custom = save?.appearance?.custom;
      const hex = custom?.top || custom?.color || null;
      if (!hex) return;
      const c = new THREE.Color(hex);
      this.gltfModel.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && m.name && /kurta|top|shirt|blouse|frock/i.test(m.name)) {
          m.color.lerp(c, 0.85);
        }
      });
    } catch { /* cosmetic only */ }
  }

  private computeBounds(model: THREE.Object3D, _skm: THREE.SkinnedMesh | null): THREE.Box3 {
    model.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const skinnedMeshes: THREE.SkinnedMesh[] = [];
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes.push(o as THREE.SkinnedMesh);
      else if ((o as THREE.Mesh).isMesh) box.expandByObject(o);
    });
    if (skinnedMeshes.length === 0) {
      box.setFromObject(model);
      return box;
    }
    const v = new THREE.Vector3();
    const meshBox = new THREE.Box3();
    for (const sm of skinnedMeshes) {
      const posAttr = sm.geometry.attributes.position;
      if (!posAttr) continue;
      const stride = Math.max(1, Math.floor(posAttr.count / 2500));
      meshBox.makeEmpty();
      for (let i = 0; i < posAttr.count; i += stride) {
        sm.getVertexPosition(i, v);
        meshBox.expandByPoint(v);
      }
      meshBox.applyMatrix4(sm.matrixWorld);
      box.union(meshBox);
    }
    return box;
  }

  private resolveAnim(raw: string): AnimName | null {
    const n = raw.toLowerCase();
    if (n.includes('idle')) return 'Idle';
    if (n.includes('walkback') || n.includes('walk_back')) return 'WalkBack';
    if (n.includes('walk')) return 'Walk';
    if (n.includes('jog')) return 'Jog';
    if (n.includes('run')) return 'Run';
    if (n.includes('jump')) return 'Jump';
    if (n.includes('fall')) return 'Fall';
    if (n.includes('dance') || n.includes('samba')) return n.includes('samba') ? 'Samba' : 'Dance';
    if (n.includes('talk')) return 'Talk';
    if (n.includes('sit')) return 'Sit';
    if (n.includes('drink')) return 'Drink';
    if (n.includes('door')) return 'Door';
    if (n.includes('expression') || n.includes('cheer') || n.includes('stand')) return 'Cheer';
    return null;
  }

  private static ALIASES: Partial<Record<AnimName, AnimName>> = {
    Jog: 'Run', WalkBack: 'Walk', Jump: 'Idle', Fall: 'Idle',
    Wave: 'Cheer', Dance: 'Cheer', Talk: 'Cheer', Cheer: 'Talk',
    Sit: 'Idle', Drink: 'Cheer', Door: 'Cheer'
  };

  play(name: AnimName, fade = this.fadeSpeed) {
    const prevName = this.current;
    this.current = name;
    if (this.human) {
      this.human.play(name as HumanAnim, fade);
      return;
    }
    if (!this.mixer) return;
    let target = name;
    const seen = new Set<AnimName>();
    while (!this.actions[target] && GameCharacter.ALIASES[target] && !seen.has(target)) {
      seen.add(target);
      target = GameCharacter.ALIASES[target]!;
    }
    const next = this.actions[target];
    if (!next) return;
    const prev = prevName && this.actions[prevName] ? this.actions[prevName] : null;
    next.reset();
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, fade, true);
    }
  }

  update(dt: number) {
    if (this.human) { this.human.update(dt); return; }
    if (this.mixer) this.mixer.update(dt);
    this.updateFacialMorphs(dt);
  }

  // ---------- facial morphs (v7 HD GLB: Blink/Smile/AAH/OOH/BrowRaise) ----------
  private blinkClock = Math.random() * 3;
  private blinkPhase = -1;
  private talkClock = 0;

  /** Runtime-built lids (hdFixup) blink even without morph targets. */
  private applyRtBlink(k: number) {
    if (!this.rtEyes) return;
    for (const lid of this.rtEyes.upperLids) {
      const base = lid.userData.baseQuat as THREE.Quaternion | undefined;
      if (!base) continue;
      lid.quaternion.copy(base).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), k * 1.15));
    }
  }

  private updateFacialMorphs(dt: number) {
    if (!this.gltfModel) return;
    this.gltfModel.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
      const dict = mesh.morphTargetDictionary;
      const infl = mesh.morphTargetInfluences;
      const set = (name: string, v: number) => {
        const i = dict[name];
        if (i !== undefined) infl[i] = v;
      };
      // blink loop every 2.5-5s
      this.blinkClock -= dt;
      if (this.blinkPhase < 0 && this.blinkClock <= 0) { this.blinkPhase = 0; }
      if (this.blinkPhase >= 0) {
        this.blinkPhase += dt * 7;
        const k = Math.max(0, Math.sin(Math.min(1, this.blinkPhase) * Math.PI));
        set('Blink', k);
        this.applyRtBlink(k);
        if (this.blinkPhase >= 1) { this.blinkPhase = -1; this.blinkClock = 2.2 + Math.random() * 3; set('Blink', 0); this.applyRtBlink(0); }
      }
      // talk mouth movement while Talk animation plays
      if (this.current === 'Talk') {
        this.talkClock += dt;
        const a = 0.35 + 0.3 * Math.sin(this.talkClock * 9.3) * Math.sin(this.talkClock * 4.1);
        set('AAH', Math.max(0, a));
        set('OOH', Math.max(0, -a * 0.7));
        set('Smile', 0.25);
      } else {
        set('AAH', 0); set('OOH', 0);
        set('Smile', 0.18);
      }
    });
  }

  setExpression(name: string) {
    if (this.human) this.human.setExpression(name as never);
  }

  setTalking(on: boolean) {
    if (this.human) this.human.setTalking(on);
  }

  /** Procedural wave overlay — plays the Wave state on parametric humans. */
  waveOverride(on: boolean) {
    if (this.human) {
      this.human.play(on ? 'Wave' : 'Idle');
      return;
    }
    const arm = this.findBone('RightArm') || this.findBone('mixamorig:RightArm');
    const fore = this.findBone('RightForeArm') || this.findBone('mixamorig:RightForeArm');
    if (!arm) return;
    arm.userData.waving = on;
    if (fore) fore.userData.waving = on;
  }

  /** Sit / stand (works for both parametric humans and the HD GLB). */
  setSitting(on: boolean) {
    if (this.human) {
      this.human.play(on ? 'Sit' : 'Idle');
      return;
    }
    if (on) this.play('Sit');
    else if (this.current === 'Sit') this.play('Idle');
  }

  findBone(n: string): THREE.Bone | null {
    let found: THREE.Bone | null = null;
    this.root.traverse((o) => {
      if (!found && (o as THREE.Bone).isBone && (o.name === n || o.name === 'mixamorig:' + n)) found = o as THREE.Bone;
    });
    return found;
  }

  /** Face a world point smoothly. */
  lookAtSmooth(targetX: number, targetZ: number, dt: number, speed = 10) {
    const dx = targetX - this.root.position.x;
    const dz = targetZ - this.root.position.z;
    if (Math.abs(dx) < 0.001 && Math.abs(dz) < 0.001) return;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - this.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.root.rotation.y += diff * Math.min(1, speed * dt);
  }

  dispose() {
    if (this.human) this.human.dispose();
  }
}

// ---------- look resolution ----------
// Priority: explicit human: URL → name lookup → GLB filename → generic model.
const GENERIC_MODEL_LOOKS: Record<string, string[]> = {
  male: ['aravind', 'amal', 'joe', 'kiran', 'soorya', 'mubi', 'firoz'],
  gentleman: ['mohanan', 'abhay', 'firoz', 'amal'],
  female: ['anusree', 'mariya', 'anagha', 'aiswarya', 'gouri', 'aysel']
};

function hashName(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function resolveLook(name: string, url: string): HumanLook | null {
  // explicit scheme: human:<charId>[?skin=0x..&top=..&hair=..&height=..&outfit=id&hairStyle=..]
  // The optional `l=` param carries the full customised HumanLook JSON built by
  // the Character Creator and applied verbatim on top of the base identity.
  if (url.startsWith('human:')) {
    const [id, query] = url.slice(6).split('?');
    const base = HUMAN_LOOKS[id] ? { ...HUMAN_LOOKS[id] } : null;
    if (!base) return null;
    if (query) {
      const q = new URLSearchParams(query);
      const customJson = q.get('l');
      if (customJson) {
        try {
          const custom = JSON.parse(customJson) as Partial<HumanLook>;
          return { ...base, ...custom } as HumanLook;
        } catch { /* malformed custom look — fall through to plain params */ }
      }
      const num = (k: string) => (q.get(k) !== null ? Number(q.get(k)) : undefined);
      const skin = num('skin'), top = num('top'), bottom = num('bottom'), footwear = num('footwear');
      const hair = num('hair'), height = num('height');
      const outfit = q.get('outfit'), hairStyle = q.get('hairStyle');
      if (skin !== undefined) base.skin = skin;
      if (top !== undefined) base.top = top;
      if (bottom !== undefined) base.bottom = bottom;
      if (footwear !== undefined) base.footwear = footwear;
      if (hair !== undefined) base.hairColor = hair;
      if (height !== undefined) base.height = Math.max(1.1, Math.min(1.9, height));
      if (outfit && ['kurta', 'kurti', 'saree', 'shirt', 'tshirt', 'blazer', 'hoodie'].includes(outfit)) {
        base.outfit = outfit as HumanLook['outfit'];
      }
      if (hairStyle && ['long', 'braid', 'bob', 'ponytail', 'bun', 'short', 'buzz'].includes(hairStyle)) {
        base.hairStyle = hairStyle as HumanLook['hairStyle'];
      }
    }
    return base;
  }
  // name lookup (island NPCs pass proper names)
  const byName = name ? name.trim().toLowerCase() : '';
  if (byName && HUMAN_LOOKS[byName]) return { ...HUMAN_LOOKS[byName] };
  // GLB filename mapping
  const file = url.toLowerCase();
  const m = file.match(/npc\/([a-z_]+)\.glb/);
  if (m && HUMAN_LOOKS[m[1]]) return { ...HUMAN_LOOKS[m[1]] };
  if (file.includes('sishna')) return { ...HUMAN_LOOKS.sishna };
  if (file.includes('aswin')) return { ...HUMAN_LOOKS.aswin };
  // generic fallback by model class, varied per name
  const model = file.includes('gentleman') ? 'gentleman' : file.includes('female') ? 'female' : 'male';
  const pool = GENERIC_MODEL_LOOKS[model] || GENERIC_MODEL_LOOKS.male;
  const pick = pool[hashName(name || url) % pool.length];
  return { ...HUMAN_LOOKS[pick] };
}

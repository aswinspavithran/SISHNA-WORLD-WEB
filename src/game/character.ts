// SISHNA WORLD — 3D character system
// Loads baked GLB human characters and runs an animation state machine.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type AnimName =
  | 'Idle' | 'Walk' | 'WalkBack' | 'Jog' | 'Run' | 'Jump' | 'Fall'
  | 'Dance' | 'Talk' | 'Cheer' | 'Samba' | 'Wave';

export class GameCharacter {
  root: THREE.Group = new THREE.Group();
  mixer: THREE.AnimationMixer | null = null;
  actions: Partial<Record<AnimName, THREE.AnimationAction>> = {};
  current: AnimName | null = null;
  loaded = false;
  name: string;
  height = 1.65;
  private fadeSpeed = 0.22;
  private onLoaded?: () => void;

  constructor(name: string, url: string, onLoaded?: () => void) {
    this.name = name;
    this.onLoaded = onLoaded;
    const loader = new GLTFLoader();
    loader.load(url, (gltf: GLTF) => this.setup(gltf), undefined, () => {
      console.warn(`[character] failed to load ${url}`);
    });
  }

  private setup(gltf: GLTF) {
    const model = gltf.scene;
    let skm: THREE.SkinnedMesh | null = null;
    model.traverse((o) => {
      const obj = o as THREE.Mesh;
      if (obj.isMesh) {
        obj.castShadow = true;
        if ((o as THREE.SkinnedMesh).isSkinnedMesh && !skm) skm = o as THREE.SkinnedMesh;
        if (obj.material) {
          const m = obj.material as THREE.MeshStandardMaterial;
          m.side = THREE.FrontSide;
        }
      }
    });
    if (skm) skm.frustumCulled = false; // skinned bounds don't track bones reliably
    this.root.add(model);

    // Normalize scale to ~1.62m height using skinning-aware bounds.
    // glTF character exports already stand on y=0; do NOT shift — offsetting
    // by armature-space bounds displaces the rendered body.
    const bounds = this.computeBounds(model, skm);
    const size = new THREE.Vector3();
    bounds.getSize(size);
    if (size.y > 0.01 && (size.y > 4 || size.y < 0.9)) {
      // unusual unit scale (cm exports or miniatures) — normalize
      const s = 1.62 / size.y;
      model.scale.setScalar(s);
      this.height = size.y * s;
    } else if (size.y > 0.01) {
      this.height = size.y;
    }

    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      const nm = (clip.name || '').split('|').pop() as string;
      const key = this.resolveAnim(nm);
      if (key && !this.actions[key]) {
        this.actions[key] = this.mixer.clipAction(clip);
      }
    }
    // ensure loops
    (['Idle', 'Walk', 'WalkBack', 'Jog', 'Run', 'Fall', 'Dance', 'Talk', 'Cheer', 'Samba', 'Wave'] as AnimName[])
      .forEach(k => { const a = this.actions[k]; if (a) a.loop = THREE.LoopRepeat; });
    const jump = this.actions['Jump'];
    if (jump) jump.loop = THREE.LoopOnce;
    if (jump) jump.clampWhenFinished = true;

    this.loaded = true;
    this.play('Idle');
    this.onLoaded?.();
  }

  /** Skinning-aware bounds: samples ALL skinned meshes through the skinning pipeline. */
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
    if (n.includes('expression') || n.includes('cheer') || n.includes('stand')) return 'Cheer';
    return null;
  }

  private static ALIASES: Partial<Record<AnimName, AnimName>> = {
    Jog: 'Run', WalkBack: 'Walk', Jump: 'Idle', Fall: 'Idle',
    Wave: 'Cheer', Dance: 'Cheer', Talk: 'Cheer', Cheer: 'Talk'
  };

  play(name: AnimName, fade = this.fadeSpeed) {
    if (!this.mixer || this.current === name) return;
    // resolve alias chain (guards against cycles)
    let target = name;
    const seen = new Set<AnimName>();
    while (!this.actions[target] && GameCharacter.ALIASES[target] && !seen.has(target)) {
      seen.add(target);
      target = GameCharacter.ALIASES[target]!;
    }
    const next = this.actions[target];
    if (!next) return;
    const prev = this.current ? this.actions[this.current] : null;
    next.reset();
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, fade, true);
    }
    this.current = name;
  }

  update(dt: number) {
    if (this.mixer) this.mixer.update(dt);
  }

  /** Procedural wave overlay — raises right arm and swings. */
  waveOverride(on: boolean) {
    const hips = this.findBone('Hips');
    if (!hips) return;
    const arm = this.findBone('RightArm') || this.findBone('mixamorig:RightArm');
    const fore = this.findBone('RightForeArm') || this.findBone('mixamorig:RightForeArm');
    if (!arm) return;
    arm.userData.waving = on;
    if (fore) fore.userData.waving = on;
  }

  findBone(n: string): THREE.Bone | null {
    // Blender/glTF exporters may strip ':' from bone names — match normalized,
    // testing both the bare name and the 'mixamorig:' prefixed form.
    const norm = (s: string) => s.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    const targets = new Set([norm(n), norm('mixamorig:' + n)]);
    let found: THREE.Bone | null = null;
    this.root.traverse((o) => {
      if (!found && (o as THREE.Bone).isBone && targets.has(norm(o.name))) found = o as THREE.Bone;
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
}

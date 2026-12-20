// SISHNA WORLD — shared third-person world engine for the nine worlds
// Real geometry, collision, NPC schedules (college modes), sitting, door
// transitions, held objects (cups), interaction prompts, pickups, zones.
// Public surface mirrors IslandEngine so one screen can drive both.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameCharacter } from './character';
import { audio } from './audio';
import { charById } from './data/characters';
import { WorldMode } from './data/worlds';

export interface WorldNPCDef {
  charId: string;
  x: number; z: number;
  wander: number;
  lines: string[];
  schedule?: Partial<Record<WorldMode, { x: number; z: number; anim?: string; lines?: string[] }>>;
  rot?: number;
}

export type InteractKind =
  | 'door' | 'chair' | 'counter' | 'sign' | 'computer' | 'display' | 'book'
  | 'bench' | 'bed' | 'shop' | 'pool' | 'photo' | 'arcade' | 'custom';

export interface WorldInteractable {
  id: string;
  label: string;
  x: number; z: number;
  r: number;
  kind: InteractKind;
  lines?: string[];
  to?: { x: number; z: number; zone?: string };
  seat?: { x: number; z: number; rot: number };
  action?: string;
}

export interface WorldZone { name: string; x: number; z: number; r: number }

export interface WorldConfig {
  id: string;
  name: string;
  mood: string;
  groundColor: number;
  groundSize?: number;
  heightAt?: (x: number, z: number) => number;
  sky: { top: number; mid: number; bot: number; fog: number; sun: number; hemi: number; ambient?: number };
  sunPos?: [number, number, number];
  sunIntensity?: number;
  spawn: { x: number; z: number };
  zones: WorldZone[];
  npcs: WorldNPCDef[];
  interactables: WorldInteractable[];
  pickups?: { id: string; kind: 'coin' | 'gem'; x: number; z: number; value: number }[];
  heldItem?: 'cup' | null;
  /** Scenery builder — runs after ground/lights, before NPCs/pickups spawn. */
  build?: (api: WorldAPI) => void;
}

export interface WorldCallbacks {
  quality: 'low' | 'medium' | 'high';
  sensitivity: number;
  startMode?: WorldMode | null;
  onPrompt: (p: string | null) => void;
  onDialog: (npcId: string, name: string, lines: string[]) => void;
  onPickup: (kind: 'coin' | 'gem', id: string, value: number) => void;
  onZone: (name: string) => void;
  onMinimap: (x: number, z: number, yaw: number) => void;
  onAction?: (action: string) => void;
  onModeChanged?: (mode: WorldMode) => void;
}

interface NpcState {
  def: WorldNPCDef;
  char: GameCharacter;
  target: THREE.Vector2;
  waitTimer: number;
  talking: boolean;
}

interface PickupState {
  id: string; kind: 'coin' | 'gem'; value: number;
  group: THREE.Group; taken: boolean;
}

const KEYMAP: Record<string, string> = {
  KeyW: 'f', ArrowUp: 'f',
  KeyS: 'b', ArrowDown: 'b',
  KeyA: 'l', ArrowLeft: 'l',
  KeyD: 'r', ArrowRight: 'r',
  Space: 'jump',
  ShiftLeft: 'sprint', ShiftRight: 'sprint'
};

function skyTexture(top: number, mid: number, bot: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#' + top.toString(16).padStart(6, '0'));
  grad.addColorStop(0.55, '#' + mid.toString(16).padStart(6, '0'));
  grad.addColorStop(1, '#' + bot.toString(16).padStart(6, '0'));
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function labelSprite(text: string, color = '#fff3d9'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(14,26,56,0.78)';
  g.beginPath(); g.roundRect(8, 8, 240, 48, 14); g.fill();
  g.strokeStyle = 'rgba(245,196,81,0.8)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = color;
  g.font = 'bold 24px Trebuchet MS, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text.slice(0, 20), 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(1.7, 0.42, 1);
  return sp;
}

const NPC_GLB_URLS: Record<string, string> = {
  anusree: '/assets/characters/npc/Anusree.glb', mubi: '/assets/characters/npc/Mubi.glb',
  aravind: '/assets/characters/npc/Aravind.glb', farah: '/assets/characters/npc/Farah.glb',
  amal: '/assets/characters/npc/Amal.glb', firoz: '/assets/characters/npc/Firoz.glb',
  kiran: '/assets/characters/npc/Kiran.glb', soorya: '/assets/characters/npc/Soorya.glb',
  aysel: '/assets/characters/npc/Aysel.glb', mariya: '/assets/characters/npc/Mariya.glb',
  joe: '/assets/characters/npc/Joe.glb', gouri: '/assets/characters/npc/Gouri.glb',
  anagha: '/assets/characters/npc/Anagha.glb', aiswarya: '/assets/characters/npc/Aiswarya.glb',
  abhay: '/assets/characters/npc/Abhay.glb', sneha: '/assets/characters/npc/Sneha.glb',
  indrajith: '/assets/characters/npc/Indrajith.glb',
  mohanan: '/assets/characters/Mohanan_HD.glb', swapna: '/assets/characters/Swapna_HD.glb',
  sahishna: '/assets/characters/Sahishna_HD.glb', aswin: '/assets/characters/Aswin_HD.glb'
};

export class WorldEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private canvas: HTMLCanvasElement;
  private cb: WorldCallbacks;
  private config: WorldConfig;
  private disposed = false;
  private paused = false;

  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0, active: false };
  private velY = 0;
  private grounded = true;
  private camYaw = Math.PI * 0.9;
  private camPitch = 0.32;
  private camDist = 6.5;
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private sprintMobile = false;
  private minimapTimer = 0;
  private sitting: WorldInteractable | null = null;

  private player!: GameCharacter;
  private aswin: GameCharacter | null = null;
  private npcs: NpcState[] = [];
  private pickups: PickupState[] = [];
  private colliders: { x: number; z: number; r: number }[] = [];
  private pickupIds: Set<string>;
  private talkedTo: Set<string>;
  private heldItem: 'cup' | null = null;
  private heldMesh: THREE.Mesh | null = null;
  private mode: WorldMode | null = null;
  private interactables: WorldInteractable[];
  private currentZone = '';
  private fireworks: { pts: THREE.Points; vel: Float32Array; life: number }[] = [];
  private joyVec = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement, config: WorldConfig, cb: WorldCallbacks, opts: {
    collected?: Set<string>;
    talkedTo?: Set<string>;
    playerUrl: string;
    aswinCompanion?: boolean;
  }) {
    this.canvas = canvas;
    this.config = config;
    this.cb = cb;
    this.pickupIds = opts.collected || new Set();
    this.talkedTo = opts.talkedTo || new Set();
    this.heldItem = config.heldItem ?? null;
    this.interactables = config.interactables;
    this.mode = cb.startMode ?? null;

    // ---------- renderer / scene ----------
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: cb.quality !== 'low' });
    this.renderer.setPixelRatio(cb.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    if (cb.quality === 'high') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.scene = new THREE.Scene();
    const size = config.groundSize ?? 180;
    this.scene.fog = new THREE.Fog(config.sky.fog, size * 0.35, size * 1.15);
    this.scene.background = skyTexture(config.sky.top, config.sky.mid, config.sky.bot);
    // Soft PBR environment so skin, eyes and cloth read as real materials
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.32;
      pmrem.dispose();
    } catch { /* environment lighting is optional polish */ }

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);

    // lights
    const hemi = new THREE.HemisphereLight(config.sky.top, config.groundColor, config.sky.hemi);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(config.sky.sun, config.sunIntensity ?? 2.0);
    const sp = config.sunPos ?? [45, 70, 25];
    sun.position.set(sp[0], sp[1], sp[2]);
    if (cb.quality === 'high') {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
      sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
      sun.shadow.camera.far = 220;
    }
    this.scene.add(sun);
    if (config.sky.ambient) this.scene.add(new THREE.AmbientLight(0xffffff, config.sky.ambient));

    // ground
    const groundGeo = new THREE.CircleGeometry(size, 48);
    const groundMat = new THREE.MeshStandardMaterial({ color: config.groundColor, roughness: 0.95 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = cb.quality === 'high';
    this.scene.add(ground);

    // ---------- world content ----------
    const api: WorldAPI = this.makeAPI();
    if (config.build) config.build(api);
    this.buildFromConfig(api);

    // ---------- characters ----------
    this.player = new GameCharacter('Sishna', opts.playerUrl);
    this.player.root.position.set(config.spawn.x, this.ground(config.spawn.x, config.spawn.z), config.spawn.z);
    this.scene.add(this.player.root);
    this.applyHeldItem();

    if (opts.aswinCompanion) {
      this.aswin = new GameCharacter('Aswin', 'human:aswin');
      this.aswin.root.position.set(config.spawn.x - 1.6, this.ground(config.spawn.x - 1.6, config.spawn.z + 1.2), config.spawn.z + 1.2);
      this.scene.add(this.aswin.root);
    }

    this.bindInput();
    this.resize();
    window.addEventListener('resize', this.resize);
    this.loop();
  }

  // ================= world API for builders =================
  private makeAPI(): WorldAPI {
    const self = this;
    const q = this.cb.quality;
    const mkMat = (color: number, rough = 0.8, metal = 0.0) =>
      new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const place = (m: THREE.Object3D, x: number, z: number) => {
      m.position.x = x; m.position.z = z;
      if (m.position.y === 0) m.position.y = self.ground(x, z);
      self.scene.add(m);
    };
    return {
      add: (o) => self.scene.add(o),
      ground: (x, z) => self.ground(x, z),
      box: (x, z, w, h, d, color, o = {}) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mkMat(color, o.rough ?? 0.85, o.metal ?? 0));
        m.position.set(x, self.ground(x, z) + h / 2 + (o.lift ?? 0), z);
        if (o.rotY) m.rotation.y = o.rotY;
        if (o.collide !== false) self.colliders.push({ x, z, r: Math.max(w, d) * 0.55 });
        if (o.cast !== false && q === 'high') { m.castShadow = true; }
        self.scene.add(m);
        return m;
      },
      cyl: (x, z, rTop, rBottom, h, color, o = {}) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, o.seg ?? 14), mkMat(color, o.rough ?? 0.8, o.metal ?? 0));
        m.position.set(x, self.ground(x, z) + h / 2 + (o.lift ?? 0), z);
        if (o.collide !== false) self.colliders.push({ x, z, r: rBottom });
        if (q === 'high' && o.cast !== false) m.castShadow = true;
        self.scene.add(m);
        return m;
      },
      sph: (x, y, z, r, color, o = {}) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg ?? 12, 10), mkMat(color, o.rough ?? 0.75, o.metal ?? 0));
        m.position.set(x, y, z);
        if (q === 'high') m.castShadow = true;
        self.scene.add(m);
        return m;
      },
      tree: (x, z, s = 1, tint = 0x2f8f4f) => {
        const gy = self.ground(x, z);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.6 * s, 7), mkMat(0x6a4a32, 0.9));
        trunk.position.set(x, gy + 0.8 * s, z);
        if (q === 'high') trunk.castShadow = true;
        self.scene.add(trunk);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 10, 8), mkMat(tint, 0.9));
        leaf.position.set(x, gy + 1.9 * s, z);
        leaf.scale.y = 1.15;
        if (q === 'high') leaf.castShadow = true;
        self.scene.add(leaf);
        self.colliders.push({ x, z, r: 0.5 * s });
      },
      lamp: (x, z, lightColor = 0xffd9a0) => {
        const gy = self.ground(x, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 8), mkMat(0x2a2a34, 0.6, 0.6));
        pole.position.set(x, gy + 1.7, z);
        self.scene.add(pole);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: lightColor, emissive: lightColor, emissiveIntensity: 1.6 }));
        bulb.position.set(x, gy + 3.5, z);
        self.scene.add(bulb);
        const light = new THREE.PointLight(lightColor, 0.55, 9);
        light.position.set(x, gy + 3.4, z);
        self.scene.add(light);
        self.colliders.push({ x, z, r: 0.25 });
      },
      bench: (x, z, rotY = 0, id?, label?) => {
        const gy = self.ground(x, z);
        const g = new THREE.Group();
        const wood = mkMat(0x7a5a3a, 0.85);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.5), wood);
        seat.position.y = 0.45; g.add(seat);
        for (const s of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.45, 0.42), wood);
          leg.position.set(s * 0.72, 0.22, 0); g.add(leg);
        }
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.08), wood);
        back.position.set(0, 0.72, -0.22); g.add(back);
        g.position.set(x, gy, z);
        g.rotation.y = rotY;
        if (q === 'high') seat.castShadow = true;
        self.scene.add(g);
        self.colliders.push({ x, z, r: 0.8 });
        if (id) self.interactables.push({ id, label: label || 'Sit', x, z, r: 1.6, kind: 'chair', seat: { x, z, rot: rotY } });
      },
      table: (x, z, w = 1.2, d = 0.8, color = 0x8a6a4a) => {
        const gy = self.ground(x, z);
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), mkMat(color, 0.7));
        top.position.set(x, gy + 0.72, z);
        if (q === 'high') top.castShadow = true;
        self.scene.add(top);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, 0.07), mkMat(0x4a3a2a, 0.8));
          leg.position.set(x + sx * (w / 2 - 0.08), gy + 0.35, z + sz * (d / 2 - 0.08));
          self.scene.add(leg);
        }
        self.colliders.push({ x, z, r: Math.max(w, d) * 0.5 });
      },
      chairSeat: (x, z, rotY, id, label = 'Sit') => {
        const gy = self.ground(x, z);
        const wood = mkMat(0x7a5a3a, 0.85);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), wood);
        seat.position.set(x, gy + 0.45, z);
        self.scene.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.06), wood);
        back.position.set(x + Math.sin(rotY) * -0.2, gy + 0.72, z + Math.cos(rotY) * -0.2);
        back.rotation.y = rotY;
        self.scene.add(back);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), wood);
          leg.position.set(x + sx * 0.17, gy + 0.22, z + sz * 0.17);
          self.scene.add(leg);
        }
        if (id) self.interactables.push({ id, label, x, z, r: 1.3, kind: 'chair', seat: { x, z, rot: rotY } });
      },
      building: (x, z, w, h, d, color, o = {}) => {
        const gy = self.ground(x, z);
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mkMat(color, 0.9));
        body.position.set(x, gy + h / 2, z);
        if (q === 'high') { body.castShadow = true; body.receiveShadow = true; }
        self.scene.add(body);
        // roof
        const roofColor = shadeHex(color, 0.6);
        if (o.flatRoof) {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, 0.18, d * 1.06), mkMat(roofColor, 0.9));
          slab.position.set(x, gy + h + 0.09, z);
          self.scene.add(slab);
        } else {
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, Math.min(w, d) * 0.5, 4), mkMat(roofColor, 0.9));
          roof.position.set(x, gy + h + Math.min(w, d) * 0.24, z);
          roof.rotation.y = Math.PI / 4;
          self.scene.add(roof);
        }
        // door
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.1), mkMat(0x3a2a1e, 0.8));
        const dz = z + d / 2 + 0.06;
        door.position.set(x, gy + 0.95, dz);
        self.scene.add(door);
        // windows
        const winMat = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, emissive: 0x86b8d8, emissiveIntensity: 0.35, roughness: 0.2 });
        for (let i = -1; i <= 1; i += 2) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.06), winMat);
          win.position.set(x + i * w * 0.28, gy + h * 0.62, z + d / 2 + 0.04);
          self.scene.add(win);
        }
        self.colliders.push({ x, z, r: Math.max(w, d) * 0.58 });
        if (o.doorId) {
          self.interactables.push({
            id: o.doorId, label: o.doorLabel || 'Enter', x, z: z + d / 2 + 0.9, r: 2.0,
            kind: 'door', to: o.to, lines: o.doorLines
          });
        }
        if (o.sign) {
          const sp = labelSprite(o.sign);
          sp.position.set(x, gy + h + 1.1, z + d / 2 + 0.2);
          self.scene.add(sp);
        }
      },
      water: (x, z, r, color = 0x3a8ac0) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, 26), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.1 }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, self.ground(x, z) + 0.06, z);
        self.scene.add(m);
      },
      path: (x1, z1, x2, z2, w = 1.6, color = 0xb8a888) => {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mkMat(color, 0.95));
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.atan2(x2 - x1, z2 - z1);
        m.position.set((x1 + x2) / 2, self.ground((x1 + x2) / 2, (z1 + z2) / 2) + 0.02, (z1 + z2) / 2);
        self.scene.add(m);
      },
      label: (x, y, z, text) => {
        const sp = labelSprite(text);
        sp.position.set(x, y, z);
        self.scene.add(sp);
      },
      collider: (x, z, r) => self.colliders.push({ x, z, r }),
      zone: (name, x, z, r) => self.config.zones.push({ name, x, z, r }),
      npc: (def) => self.config.npcs.push(def),
      interact: (def) => self.interactables.push(def),
      pickup: (id, kind, x, z, value) => {
        if (!self.config.pickups) self.config.pickups = [];
        self.config.pickups.push({ id, kind, x, z, value });
      }
    };
  }

  private buildFromConfig(_api: WorldAPI) {
    // NPCs
    for (const def of this.config.npcs) {
      const glb = NPC_GLB_URLS[def.charId];
      const url = glb ?? `human:${def.charId}`;
      const char = new GameCharacter(charById(def.charId)?.name || def.charId, url,
        undefined, glb ? { glbUrl: glb } : undefined);
      const place = this.npcPlace(def);
      char.root.position.set(place.x, this.ground(place.x, place.z), place.z);
      if (def.rot !== undefined) char.root.rotation.y = def.rot;
      this.scene.add(char.root);
      this.npcs.push({ def, char, target: new THREE.Vector2(place.x, place.z), waitTimer: 1 + Math.random() * 3, talking: false });
    }
    // Pickups
    for (const p of this.config.pickups || []) {
      if (this.pickupIds.has(p.id)) continue;
      const group = new THREE.Group();
      const color = p.kind === 'coin' ? 0xffc93c : 0xff6bb5;
      const emissive = p.kind === 'coin' ? 0xd9a300 : 0xd23a8a;
      const mesh = new THREE.Mesh(
        p.kind === 'coin' ? new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16) : new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 })
      );
      if (p.kind === 'coin') mesh.rotation.x = Math.PI / 2;
      group.add(mesh);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.15, depthWrite: false }));
      group.add(glow);
      group.position.set(p.x, this.ground(p.x, p.z) + 0.8, p.z);
      this.scene.add(group);
      this.pickups.push({ id: p.id, kind: p.kind, value: p.value, group, taken: false });
    }
  }

  private npcPlace(def: WorldNPCDef): { x: number; z: number } {
    const sch = def.schedule && this.mode ? def.schedule[this.mode] : undefined;
    if (sch) return { x: sch.x, z: sch.z };
    return { x: def.x, z: def.z };
  }

  // ================= helpers =================
  private ground(x: number, z: number): number {
    return this.config.heightAt ? this.config.heightAt(x, z) : 0;
  }

  private applyHeldItem() {
    if (!this.heldItem || this.heldItem !== 'cup') return;
    if (this.heldMesh) return;
    const hand = (this.player as unknown as { human?: { handR?: THREE.Group } }).human?.handR;
    if (!hand) return;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.026, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d5, roughness: 0.4 })
    );
    cup.position.set(0, -0.09, 0.02);
    hand.add(cup);
    this.heldMesh = cup;
  }

  // ================= input =================
  private bindInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = KEYMAP[e.code];
    if (k) { this.keys[k] = true; if (k === 'jump') this.jump(); }
    if (e.code === 'KeyE') this.interact();
  };
  private onKeyUp = (e: KeyboardEvent) => {
    const k = KEYMAP[e.code];
    if (k) this.keys[k] = false;
  };
  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastPointer = { x: e.clientX, y: e.clientY };
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.camYaw -= dx * 0.005 * this.cb.sensitivity;
    this.camPitch = Math.max(-0.1, Math.min(1.2, this.camPitch + dy * 0.004 * this.cb.sensitivity));
  };
  private onPointerUp = () => { this.dragging = false; };
  private onWheel = (e: WheelEvent) => {
    this.camDist = Math.max(2.4, Math.min(11, this.camDist + Math.sign(e.deltaY) * 0.55));
  };

  resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  };

  // ================= public controls =================
  setJoystick(x: number, y: number, active: boolean) {
    this.joystick.x = x; this.joystick.y = y; this.joystick.active = active;
  }
  setSprintMobile(on: boolean) { this.sprintMobile = on; }
  setPaused(p: boolean) { this.paused = p; }
  jump() {
    if (this.grounded && !this.paused) {
      this.velY = 5.2;
      this.grounded = false;
      audio.jump();
    }
  }
  teleport(x: number, z: number) {
    this.player.root.position.set(x, this.ground(x, z), z);
    this.velY = 0;
  }
  setMode(mode: WorldMode) {
    this.mode = mode;
    for (const n of this.npcs) {
      const place = this.npcPlace(n.def);
      n.target.set(place.x, place.z);
      n.char.root.position.set(place.x, this.ground(place.x, place.z), place.z);
      const sch = n.def.schedule?.[mode];
      if (sch?.anim) n.char.play(sch.anim as never);
    }
    this.cb.onModeChanged?.(mode);
  }
  getMode() { return this.mode; }

  interact() {
    if (this.paused) return;
    // sitting → stand
    if (this.sitting) {
      const seat = this.sitting.seat!;
      this.player.setSitting(false);
      this.player.root.position.set(seat.x + Math.sin(seat.rot) * 0.8, this.ground(seat.x, seat.z), seat.z + Math.cos(seat.rot) * 0.8);
      this.player.play('Idle');
      this.sitting = null;
      this.cb.onPrompt(null);
      return;
    }
    // nearest NPC
    let bestNpc: NpcState | null = null;
    let bestNd = 1.9;
    for (const n of this.npcs) {
      const d = n.char.root.position.distanceTo(this.player.root.position);
      if (d < bestNd) { bestNd = d; bestNpc = n; }
    }
    if (bestNpc) {
      const lines = (bestNpc.def.schedule && this.mode ? bestNpc.def.schedule[this.mode]?.lines : undefined) || bestNpc.def.lines;
      this.talkedTo.add(`npc_${bestNpc.def.charId}`);
      bestNpc.char.lookAtSmooth(this.player.root.position.x, this.player.root.position.z, 1, 8);
      this.cb.onDialog(bestNpc.def.charId, charById(bestNpc.def.charId)?.name || bestNpc.def.charId, lines);
      return;
    }
    // nearest interactable
    const it = this.nearestInteractable();
    if (it) this.runInteractable(it);
  }

  private nearestInteractable(): WorldInteractable | null {
    let best: WorldInteractable | null = null;
    let bd = Infinity;
    const px = this.player.root.position.x, pz = this.player.root.position.z;
    for (const it of this.interactables) {
      const d = Math.hypot(it.x - px, it.z - pz);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  private runInteractable(it: WorldInteractable) {
    switch (it.kind) {
      case 'door':
        if (it.to) {
          this.teleport(it.to.x, it.to.z);
          if (it.to.zone) { this.currentZone = it.to.zone; this.cb.onZone(it.to.zone); }
          audio.pickup();
        }
        break;
      case 'chair':
        if (it.seat) {
          this.sitting = it;
          this.player.setSitting(true);
          this.player.root.position.set(it.seat.x, this.ground(it.seat.x, it.seat.z), it.seat.z);
          this.player.root.rotation.y = it.seat.rot + Math.PI;
          this.cb.onPrompt('Stand up');
        }
        break;
      default:
        if (it.lines && it.lines.length) {
          this.cb.onDialog(it.id, it.label, it.lines);
        }
        if (it.action) this.cb.onAction?.(it.action);
        audio.click();
        break;
    }
  }

  celebrate() {
    for (let i = 0; i < 5; i++) setTimeout(() => this.launchFirework([0xff7788, 0xffd166, 0x6bd5ff, 0x9dff6b][i % 4]), i * 500);
  }

  launchFirework(colors: number[] | number = 0xffd166) {
    const list = Array.isArray(colors) ? colors : [colors];
    const color = list[Math.floor(Math.random() * list.length)];
    const count = 130;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const cx = this.player.root.position.x + (Math.random() - 0.5) * 8;
    const cy = this.ground(cx, this.player.root.position.z) + 7 + Math.random() * 3;
    const cz = this.player.root.position.z + (Math.random() - 0.5) * 8;
    for (let i = 0; i < count; i++) {
      pos.set([cx, cy, cz], i * 3);
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const sp = 3 + Math.random() * 3.5;
      vel.set([Math.cos(a) * Math.cos(b) * sp, Math.sin(b) * sp, Math.sin(a) * Math.cos(b) * sp], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.14, transparent: true, opacity: 1, depthWrite: false }));
    this.scene.add(pts);
    this.fireworks.push({ pts, vel, life: 1.6 });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry) m.geometry.dispose();
    });
    this.player.dispose();
    if (this.aswin) this.aswin.dispose();
    for (const n of this.npcs) n.char.dispose();
    this.renderer.dispose();
  }

  // ================= main loop =================
  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number) {
    const p = this.player.root.position;

    // ----- movement -----
    let mx = 0, mz = 0;
    if (this.keys.f) mz -= 1;
    if (this.keys.b) mz += 1;
    if (this.keys.l) mx -= 1;
    if (this.keys.r) mx += 1;
    if (this.joystick.active) { mx += this.joystick.x; mz += this.joystick.y; }
    const mlen = Math.hypot(mx, mz);
    const sprint = this.keys.sprint || this.sprintMobile;
    const speed = this.sitting ? 0 : sprint ? 7.4 : 4.4;
    if (mlen > 0.05 && !this.paused) {
      mx /= mlen; mz /= mlen;
      // move relative to camera yaw
      const sy = Math.sin(this.camYaw), cy = Math.cos(this.camYaw);
      const wx = mx * cy - mz * sy;
      const wz = mx * sy + mz * cy;
      const nx = p.x + wx * speed * dt;
      const nz = p.z + wz * speed * dt;
      if (!this.sitting) {
        p.x = nx; p.z = nz;
        // face movement direction
        const targetYaw = Math.atan2(wx, wz);
        let diff = targetYaw - this.player.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.root.rotation.y += diff * Math.min(1, 12 * dt);
      }
    }
    const moving = mlen > 0.05 && !this.sitting;

    // ----- collisions (circle push-out) -----
    for (const c of this.colliders) {
      const dx = p.x - c.x, dz = p.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + 0.34;
      if (d < min && d > 0.0001) {
        p.x = c.x + (dx / d) * min;
        p.z = c.z + (dz / d) * min;
      }
    }
    // world bounds
    const half = (this.config.groundSize ?? 180) / 2 - 2;
    p.x = Math.max(-half, Math.min(half, p.x));
    p.z = Math.max(-half, Math.min(half, p.z));

    // ----- gravity -----
    const gy = this.ground(p.x, p.z);
    this.velY -= 13.5 * dt;
    p.y += this.velY * dt;
    if (p.y <= gy) { p.y = gy; this.velY = 0; this.grounded = true; }
    else this.grounded = false;

    // ----- animation state -----
    if (!this.sitting) {
      if (!this.grounded) this.player.play(this.velY > 0 ? 'Jump' : 'Fall');
      else if (moving) {
        if (speed >= 6.5) this.player.play('Run');
        else if (speed >= 5.5) this.player.play('Jog');
        else this.player.play('Walk');
      } else this.player.play('Idle');
    }
    this.player.update(dt);

    // ----- Aswin companion -----
    if (this.aswin) {
      const a = this.aswin.root.position;
      const dx = p.x - 1.4 - a.x, dz = p.z + 1.0 - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.7) {
        const sp = Math.min(6.2, d * 2.2);
        a.x += (dx / d) * sp * dt;
        a.z += (dz / d) * sp * dt;
        a.y = this.ground(a.x, a.z);
        this.aswin.lookAtSmooth(p.x, p.z, dt, 6);
        this.aswin.play(d > 3.4 ? 'Run' : d > 1.9 ? 'Walk' : 'Idle');
      } else {
        this.aswin.play('Idle');
        this.aswin.lookAtSmooth(p.x, p.z, dt, 5);
      }
      this.aswin.update(dt);
    }

    // ----- NPCs -----
    for (const n of this.npcs) {
      const c = n.char.root.position;
      if (n.talking) { n.char.update(dt); continue; }
      n.waitTimer -= dt;
      const dToTarget = Math.hypot(n.target.x - c.x, n.target.y - c.z);
      if (dToTarget > 0.35) {
        const spd = 1.7;
        const dx = (n.target.x - c.x) / dToTarget, dz = (n.target.y - c.z) / dToTarget;
        c.x += dx * spd * dt; c.z += dz * spd * dt;
        c.y = this.ground(c.x, c.z);
        n.char.lookAtSmooth(n.target.x, this.targetZ(n), dt, 8);
        n.char.play('Walk');
      } else {
        n.char.play('Idle');
        if (n.waitTimer <= 0) {
          const sch = n.def.schedule && this.mode ? n.def.schedule[this.mode] : undefined;
          const wander = sch ? Math.min(n.def.wander * 0.4, 1.6) : n.def.wander;
          n.target.set(
            (sch ? sch.x : n.def.x) + (Math.random() - 0.5) * 2 * wander,
            (sch ? sch.z : n.def.z) + (Math.random() - 0.5) * 2 * wander
          );
          n.waitTimer = 2 + Math.random() * 5;
        }
      }
      // face player when close
      const pd = c.distanceTo(p);
      if (pd < 2.6) n.char.lookAtSmooth(p.x, p.z, dt, 6);
      n.char.update(dt);
    }

    // ----- pickups -----
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      pk.group.rotation.y += dt * 2.4;
      pk.group.position.y = this.ground(pk.group.position.x, pk.group.position.z) + 0.75 + Math.sin(this.clock.elapsedTime * 2.5) * 0.08;
      if (pk.group.position.distanceTo(p) < 1.15) {
        pk.taken = true;
        pk.group.visible = false;
        this.pickupIds.add(pk.id);
        audio.pickup();
        this.cb.onPickup(pk.kind, pk.id, pk.value);
      }
    }

    // ----- zone detection -----
    if (!this.currentZone) this.currentZone = this.config.name;
    for (const z of this.config.zones) {
      const d = Math.hypot(z.x - p.x, z.z - p.z);
      if (d < z.r && this.currentZone !== z.name) {
        this.currentZone = z.name;
        this.cb.onZone(z.name);
        break;
      }
    }

    // ----- prompt -----
    const nearIt = this.nearestInteractable();
    let prompt: string | null = null;
    if (this.sitting) prompt = 'Stand up';
    else if (nearIt) prompt = nearIt.label;
    else {
      for (const n of this.npcs) {
        if (n.char.root.position.distanceTo(p) < 1.9) {
          prompt = `Talk to ${charById(n.def.charId)?.name || n.def.charId}`;
          break;
        }
      }
    }
    this.cb.onPrompt(prompt);

    // ----- minimap -----
    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 0.12;
      this.cb.onMinimap(p.x, p.z, this.player.root.rotation.y);
    }

    // ----- fireworks -----
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const f = this.fireworks[i];
      f.life -= dt;
      const posAttr = f.pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < posAttr.count; j++) {
        f.vel[j * 3 + 1] -= 4.5 * dt;
        posAttr.setXYZ(j,
          posAttr.getX(j) + f.vel[j * 3] * dt,
          posAttr.getY(j) + f.vel[j * 3 + 1] * dt,
          posAttr.getZ(j) + f.vel[j * 3 + 2] * dt
        );
      }
      posAttr.needsUpdate = true;
      (f.pts.material as THREE.PointsMaterial).opacity = Math.max(0, f.life / 1.6);
      if (f.life <= 0) {
        this.scene.remove(f.pts);
        f.pts.geometry.dispose();
        this.fireworks.splice(i, 1);
      }
    }

    // ----- camera -----
    const camTarget = new THREE.Vector3(p.x, p.y + 1.35, p.z);
    const horiz = this.camDist * Math.cos(this.camPitch);
    const desired = new THREE.Vector3(
      camTarget.x + Math.sin(this.camYaw) * horiz,
      camTarget.y + this.camDist * Math.sin(this.camPitch) + 0.4,
      camTarget.z + Math.cos(this.camYaw) * horiz
    );
    desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + 0.5);
    this.camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(camTarget);
  }

  private targetZ(n: NpcState): number { return n.target.y; }
}

function shadeHex(color: number, f: number): number {
  const r = Math.max(0, Math.min(255, ((color >> 16) & 255) * f));
  const g = Math.max(0, Math.min(255, ((color >> 8) & 255) * f));
  const b = Math.max(0, Math.min(255, (color & 255) * f));
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

// ---------- WorldAPI (used by world builders in worlds9.ts) ----------
export interface WorldAPI {
  add: (o: THREE.Object3D) => void;
  ground: (x: number, z: number) => number;
  box: (x: number, z: number, w: number, h: number, d: number, color: number,
    o?: { collide?: boolean; rotY?: number; rough?: number; metal?: number; lift?: number; cast?: boolean }) => THREE.Mesh;
  cyl: (x: number, z: number, rTop: number, rBottom: number, h: number, color: number,
    o?: { collide?: boolean; seg?: number; rough?: number; metal?: number; lift?: number; cast?: boolean }) => THREE.Mesh;
  sph: (x: number, y: number, z: number, r: number, color: number,
    o?: { seg?: number; rough?: number; metal?: number }) => THREE.Mesh;
  tree: (x: number, z: number, s?: number, tint?: number) => void;
  lamp: (x: number, z: number, lightColor?: number) => void;
  bench: (x: number, z: number, rotY?: number, id?: string, label?: string) => void;
  table: (x: number, z: number, w?: number, d?: number, color?: number) => void;
  chairSeat: (x: number, z: number, rotY: number, id: string, label?: string) => void;
  building: (x: number, z: number, w: number, h: number, d: number, color: number, o?: {
    flatRoof?: boolean; doorId?: string; doorLabel?: string; doorLines?: string[];
    to?: { x: number; z: number; zone?: string }; sign?: string;
  }) => void;
  water: (x: number, z: number, r: number, color?: number) => void;
  path: (x1: number, z1: number, x2: number, z2: number, w?: number, color?: number) => void;
  label: (x: number, y: number, z: number, text: string) => void;
  collider: (x: number, z: number, r: number) => void;
  zone: (name: string, x: number, z: number, r: number) => void;
  npc: (def: WorldNPCDef) => void;
  interact: (def: WorldInteractable) => void;
  pickup: (id: string, kind: 'coin' | 'gem', x: number, z: number, value: number) => void;
}

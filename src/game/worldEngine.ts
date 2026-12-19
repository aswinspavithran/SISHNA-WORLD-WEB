// SISHNA WORLD — shared third-person world engine for the nine worlds
// Adapted from the Paradise Island engine: real geometry, collision, NPCs with
// schedules, sitting, door transitions, held objects (cups), interaction prompts.
import * as THREE from 'three';
import { GameCharacter } from './character';
import { audio } from './audio';
import { CharDef, charById, modelUrl, SISHNA } from './data/characters';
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
  // door teleport target
  to?: { x: number; z: number; zone?: string };
  // free-form action id (handled by the world builder / screen)
  action?: string;
  // chair seat pose
  seat?: { x: number; z: number; rot: number };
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
  aswinCompanion?: boolean;
  // player appearance (applied to the Sishna_V2 garment materials)
  playerTint?: { kurta?: number; trousers?: number; hair?: number; skin?: number };
  playerHeight?: number;
  build?: (api: WorldAPI) => void;
  onInteractAction?: (api: WorldAPI, it: WorldInteractable) => void;
  // world-provided custom sitting result (e.g. drinking tea). null = default.
  onChairSit?: (api: WorldAPI, it: WorldInteractable) => string[] | null;
}

export interface WorldAPI {
  scene: THREE.Scene;
  add(o: THREE.Object3D): void;
  obstacleRect(x: number, z: number, hw: number, hd: number): void;
  obstacleCircle(x: number, z: number, r: number): void;
  interactable(def: WorldInteractable): void;
  ground(x: number, z: number): number;
  box(x: number, z: number, w: number, h: number, d: number, color: number, opts?: { rot?: number; y?: number; collide?: boolean; rough?: number; metal?: number; emissive?: number; opacity?: number }): THREE.Mesh;
  cyl(x: number, z: number, rTop: number, rBot: number, h: number, color: number, opts?: { y?: number; collide?: boolean; seg?: number; emissive?: number; rough?: number }): THREE.Mesh;
  building(x: number, z: number, w: number, d: number, h: number, wall: number, roof: number, opts?: { rot?: number; door?: 'front' | 'none'; sign?: string; doorTo?: { x: number; z: number; zone?: string }; doorLabel?: string; flat?: boolean; winEmissive?: number }): THREE.Group;
  roomBox(x: number, z: number, w: number, d: number, h: number, wall: number, floor: number, opts?: { doorSides?: Array<'n' | 's' | 'e' | 'w'>; doorW?: number; rot?: number; ceiling?: boolean }): THREE.Group;
  chair(x: number, z: number, rot: number, color?: number, label?: string): THREE.Group;
  desk(x: number, z: number, rot: number, w?: number): THREE.Group;
  tree(x: number, z: number, kind?: 'palm' | 'green' | 'pine', scale?: number): void;
  lampPost(x: number, z: number, color?: number): void;
  label3D(x: number, z: number, y: number, text: string, color?: string): THREE.Sprite;
  setSun(x: number, y: number, z: number, intensity: number, color?: number): void;
  holdCup(color?: number): void;
  releaseHeld(): void;
  setMode(m: WorldMode): void;
  player(): GameCharacter;
  npcs(): { def: WorldNPCDef; char: GameCharacter }[];
  toast(text: string): void;
  mode: WorldMode | null;
}

interface ObRect { x: number; z: number; hw: number; hd: number }
interface ObCircle { x: number; z: number; r: number }
interface NPCView { def: WorldNPCDef; char: GameCharacter; target: THREE.Vector3; waitTimer: number }
interface InteractView { def: WorldInteractable; mesh: THREE.Object3D | null }
interface PickupView { id: string; kind: string; value: number; mesh: THREE.Object3D; taken: boolean }

export interface WorldCallbacks {
  onPrompt: (label: string | null) => void;
  onDialog: (id: string, name: string, lines: string[]) => void;
  onPickup: (kind: string, id: string, value: number) => void;
  onZone: (name: string) => void;
  onToast: (text: string) => void;
  talkedTo: Set<string>;
  quality: 'low' | 'medium' | 'high';
  sensitivity: number;
  aswinCompanion: boolean;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class WorldEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private cb: WorldCallbacks;
  private cfg: WorldConfig;
  private canvas: HTMLCanvasElement;

  private player!: GameCharacter;
  private aswin: GameCharacter | null = null;
  private npcViews: NPCView[] = [];
  private held: THREE.Mesh | null = null;

  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0, active: false };
  private sprint = false;
  private velY = 0;
  private grounded = true;
  private seated: WorldInteractable | null = null;
  private camYaw = Math.PI;
  private camPitch = 0.32;
  private camDist = 7.5;
  private camPos = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private paused = false;

  private obRects: ObRect[] = [];
  private obCircles: ObCircle[] = [];
  private interactViews: InteractView[] = [];
  private pickupViews: PickupView[] = [];
  private currentZone = '';
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private ambient!: THREE.AmbientLight;
  private mode: WorldMode | null = null;
  private groundSize: number;
  private promptTarget: string | null = null;

  constructor(canvas: HTMLCanvasElement, cfg: WorldConfig, cb: WorldCallbacks) {
    this.canvas = canvas;
    this.cfg = cfg;
    this.cb = cb;
    (window as unknown as Record<string, unknown>).__world = this;
    this.groundSize = cfg.groundSize ?? 220;
    this.initRenderer();
    this.buildScene();
    this.buildGround();
    const api = this.makeAPI();
    cfg.build?.(api);
    this.buildCharacters(api);
    for (const it of cfg.interactables) this.interactViews.push({ def: it, mesh: null });
    if (cfg.pickups) this.buildPickups(cfg.pickups);
    this.bindInput();
    this.loop();
  }

  // ============ setup ============
  private initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.cb.quality !== 'low', powerPreference: 'high-performance' });
    const dpr = this.cb.quality === 'high' ? Math.min(window.devicePixelRatio, 2)
      : this.cb.quality === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : 1;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.cb.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  private buildScene() {
    this.scene = new THREE.Scene();
    const s = this.cfg.sky;
    this.scene.fog = new THREE.Fog(s.fog, 60, 220);
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
    this.camera.position.set(0, 6, 12);

    this.hemi = new THREE.HemisphereLight(s.mid, s.fog, s.hemi);
    this.scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0xffffff, s.ambient ?? 0.25);
    this.scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight(s.sun, this.cfg.sunIntensity ?? 2.0);
    const sp = this.cfg.sunPos ?? [40, 60, 20];
    this.sun.position.set(sp[0], sp[1], sp[2]);
    if (this.cb.quality !== 'low') {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.camera.left = -60; this.sun.shadow.camera.right = 60;
      this.sun.shadow.camera.top = 60; this.sun.shadow.camera.bottom = -60;
      this.sun.shadow.camera.far = 180;
      this.sun.shadow.bias = -0.0006;
    }
    this.scene.add(this.sun);

    // sky dome
    const skyGeo = new THREE.SphereGeometry(300, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(s.top) }, mid: { value: new THREE.Color(s.mid) }, bot: { value: new THREE.Color(s.bot) } },
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
        void main(){ float h=normalize(vP).y; vec3 c = h>0.0 ? mix(mid, top, pow(h,0.7)) : mix(mid, bot, pow(-h,0.5));
        gl_FragColor=vec4(c,1.0); }`
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  private buildGround() {
    const size = this.groundSize;
    const geo = new THREE.PlaneGeometry(size, size, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: this.cfg.groundColor, roughness: 0.95 });
    const g = new THREE.Mesh(geo, mat);
    g.receiveShadow = true;
    this.scene.add(g);
  }

  private ground(x: number, z: number): number {
    return this.cfg.heightAt ? this.cfg.heightAt(x, z) : 0;
  }

  // ============ builder kit / API ============
  private makeAPI(): WorldAPI {
    const self = this;
    const api: WorldAPI = {
      scene: this.scene,
      add: (o) => { this.scene.add(o); },
      obstacleRect: (x, z, hw, hd) => this.obRects.push({ x, z, hw, hd }),
      obstacleCircle: (x, z, r) => this.obCircles.push({ x, z, r }),
      interactable: (def) => this.interactViews.push({ def, mesh: null }),
      ground: (x, z) => self.ground(x, z),
      mode: null,
      box: (x, z, w, h, d, color, opts = {}) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({
            color, roughness: opts.rough ?? 0.85, metalness: opts.metal ?? 0,
            emissive: opts.emissive ?? 0x000000,
            transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1
          })
        );
        m.position.set(x, (opts.y ?? 0) + h / 2, z);
        if (opts.rot) m.rotation.y = opts.rot;
        m.castShadow = true; m.receiveShadow = true;
        this.scene.add(m);
        if (opts.collide !== false) {
          if (opts.rot) {
            const r = Math.abs(Math.sin(opts.rot));
            const c = Math.abs(Math.cos(opts.rot));
            this.obRects.push({ x, z, hw: (w * c + d * r) / 2, hd: (w * r + d * c) / 2 });
          } else this.obRects.push({ x, z, hw: w / 2, hd: d / 2 });
        }
        return m;
      },
      cyl: (x, z, rT, rB, h, color, opts = {}) => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(rT, rB, h, opts.seg ?? 12),
          new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.85, emissive: opts.emissive ?? 0x000000 })
        );
        m.position.set(x, (opts.y ?? 0) + h / 2, z);
        m.castShadow = true; m.receiveShadow = true;
        this.scene.add(m);
        if (opts.collide !== false) this.obCircles.push({ x, z, r: Math.max(rT, rB) });
        return m;
      },
      building: (x, z, w, d, h, wall, roof, opts = {}) => {
        const g = new THREE.Group();
        const wallMat = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.85 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        body.position.y = h / 2;
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);
        if (!opts.flat) {
          const roofMat = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.75 });
          const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.55, 4), roofMat);
          rf.position.y = h + h * 0.28;
          rf.rotation.y = Math.PI / 4;
          rf.castShadow = true;
          g.add(rf);
        }
        const winMat = new THREE.MeshStandardMaterial({
          color: 0xffe9a8, emissive: opts.winEmissive ?? 0xffca55, emissiveIntensity: 0.35, roughness: 0.3
        });
        const doorMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.8 });
        if (opts.door !== 'none') {
          const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 0.16), doorMat);
          door.position.set(0, 1.0, d / 2 + 0.05);
          g.add(door);
        }
        for (const wx of [-w * 0.28, w * 0.28]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.14), winMat);
          win.position.set(wx, h * 0.55, d / 2 + 0.05);
          g.add(win);
        }
        g.position.set(x, self.ground(x, z), z);
        if (opts.rot) g.rotation.y = opts.rot;
        this.scene.add(g);
        this.obRects.push({ x, z, hw: w / 2, hd: d / 2 });
        if (opts.doorTo) {
          const fz = z + d / 2 + 1.4;
          this.interactViews.push({
            def: { id: `door_${x}_${z}`, label: opts.doorLabel ?? 'Enter', x, z: fz, r: 2.2, kind: 'door', to: opts.doorTo },
            mesh: null
          });
        }
        if (opts.sign) api.label3D(x, z + d / 2 + 0.6, h + (opts.flat ? 0.6 : h * 0.55), opts.sign, '#ffe9a8');
        return g;
      },
      roomBox: (x, z, w, d, h, wall, floor, opts = {}) => {
        const g = new THREE.Group();
        const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), new THREE.MeshStandardMaterial({ color: floor, roughness: 0.8 }));
        fl.position.y = 0.05;
        fl.receiveShadow = true;
        g.add(fl);
        const wallMat = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.9 });
        const doorW = opts.doorW ?? 1.6;
        const sides: Record<string, [number, number, number, number, number]> = {
          n: [x, z - d / 2, w, 0.16, 0], s: [x, z + d / 2, w, 0.16, 0],
          e: [x + w / 2, z, 0.16, d, 0], w: [x - w / 2, z, 0.16, d, 0]
        };
        for (const [side, [wx, wz, ww, wd]] of Object.entries(sides)) {
          const hasDoor = (opts.doorSides ?? []).includes(side as 'n' | 's' | 'e' | 'w');
          if (!hasDoor) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), wallMat);
            seg.position.set(wx, h / 2, wz);
            seg.castShadow = true; seg.receiveShadow = true;
            g.add(seg);
            api.obstacleRect(wx, wz, ww / 2, wd / 2);
          } else {
            // two segments leaving a door gap in the middle
            const along = ww > wd ? ww : wd;
            const segLen = (along - doorW) / 2;
            const isX = ww > wd;
            for (const sgn of [-1, 1]) {
              const cx = isX ? wx + sgn * (doorW / 2 + segLen / 2) : wx;
              const cz = isX ? wz : wz + sgn * (doorW / 2 + segLen / 2);
              const seg = new THREE.Mesh(
                new THREE.BoxGeometry(isX ? segLen : 0.16, h, isX ? 0.16 : segLen),
                wallMat
              );
              seg.position.set(cx, h / 2, cz);
              seg.castShadow = true; seg.receiveShadow = true;
              g.add(seg);
              api.obstacleRect(cx, cz, (isX ? segLen : 0.16) / 2, (isX ? 0.16 : segLen) / 2);
            }
          }
        }
        if (opts.ceiling) {
          const ce = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), wallMat);
          ce.position.y = h;
          g.add(ce);
        }
        this.scene.add(g);
        return g;
      },
      chair: (x, z, rot, color = 0x8a5a3a, label = 'Sit') => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), mat);
        seat.position.y = 0.45;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.06), mat);
        back.position.set(0, 0.72, -0.22);
        for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), mat);
          leg.position.set(lx, 0.22, lz);
          g.add(leg);
        }
        g.add(seat, back);
        g.position.set(x, self.ground(x, z), z);
        g.rotation.y = rot;
        this.scene.add(g);
        this.interactViews.push({
          def: { id: `seat_${x}_${z}`, label, x, z, r: 1.5, kind: 'chair', seat: { x, z, rot } },
          mesh: g
        });
        return g;
      },
      desk: (x, z, rot, w = 1.6) => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xa8845a, roughness: 0.8 });
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.8), mat);
        top.position.y = 0.75;
        top.castShadow = true;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, 0.05), mat);
        panel.position.set(0, 0.37, -0.35);
        g.add(top, panel);
        g.position.set(x, self.ground(x, z), z);
        g.rotation.y = rot;
        this.scene.add(g);
        this.obRects.push({ x, z, hw: w / 2 + 0.05, hd: 0.45 });
        return g;
      },
      tree: (x, z, kind = 'green', scale = 1) => {
        const y = self.ground(x, z);
        if (kind === 'palm') {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 5.6, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 }));
          trunk.position.set(x, y + 2.8, z);
          trunk.castShadow = true;
          this.scene.add(trunk);
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.8, side: THREE.DoubleSide });
          const crown = new THREE.Group();
          for (let l = 0; l < 6; l++) {
            const leaf = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2, 4, 1), leafMat);
            leaf.geometry.translate(2.1, 0, 0);
            leaf.rotation.y = (l / 6) * Math.PI * 2;
            leaf.rotation.z = -0.42;
            leaf.position.y = 5.5;
            leaf.castShadow = true;
            crown.add(leaf);
          }
          crown.position.set(x, y, z);
          this.scene.add(crown);
        } else {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.2 * scale, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.95 }));
          trunk.position.set(x, y + 1.1 * scale, z);
          trunk.castShadow = true;
          const crown = new THREE.Mesh(
            new THREE.SphereGeometry(1.7 * scale, 8, 7),
            new THREE.MeshStandardMaterial({ color: kind === 'pine' ? 0x2a6a3a : 0x4a9a3a, roughness: 0.9 })
          );
          crown.position.set(x, y + (2.6 + 0.7 * scale), z);
          crown.castShadow = true;
          this.scene.add(trunk, crown);
        }
        this.obCircles.push({ x, z, r: 0.55 });
      },
      lampPost: (x, z, color = 0xffdf8a) => {
        const y = self.ground(x, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: 0.8 }));
        pole.position.set(x, y + 1.6, z);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9 }));
        lamp.position.set(x, y + 3.3, z);
        this.scene.add(pole, lamp);
        this.obCircles.push({ x, z, r: 0.3 });
      },
      label3D: (x, z, y, text, color = '#ffe9a8') => {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 128;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = 'rgba(10,16,36,0.72)';
        ctx.roundRect?.(8, 24, 496, 80, 18);
        ctx.fill();
        ctx.font = 'bold 44px system-ui, sans-serif';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 66);
        const tex = new THREE.CanvasTexture(c);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        sp.scale.set(6, 1.5, 1);
        sp.position.set(x, self.ground(x, z) + y, z);
        this.scene.add(sp);
        return sp;
      },
      setSun: (x, y, z, intensity, color) => {
        this.sun.position.set(x, y, z);
        this.sun.intensity = intensity;
        if (color) this.sun.color.set(color);
      },
      holdCup: (color = 0xf5e9d0) => {
        self.releaseHeldMesh();
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.038, 0.11, 12),
          new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
        );
        const hand = self.player.findBone('RightHand');
        if (hand) {
          cup.position.set(0, 0.14, 0.02);
          hand.add(cup);
          self.held = cup;
        }
      },
      releaseHeld: () => self.releaseHeldMesh(),
      setMode: (m) => {
        api.mode = m;
        self.applyMode(m);
      },
      player: () => self.player,
      npcs: () => self.npcViews.map(n => ({ def: n.def, char: n.char })),
      toast: (text) => this.cb.onToast(text)
    };
    return api;
  }

  // ============ characters ============
  private buildCharacters(api: WorldAPI) {
    const outfitTint = 0xffffff; // player model carries its own reference outfit
    this.player = new GameCharacter('Sishna', modelUrl(SISHNA), () => {
      const sp = this.cfg.spawn;
      this.player.root.position.set(sp.x, this.ground(sp.x, sp.z), sp.z);
      const t = this.cfg.playerTint;
      if (t) {
        this.player.root.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const nm = mesh.name.toLowerCase();
          for (const m of mats) {
            const std = m as THREE.MeshStandardMaterial;
            if (!std.color) continue;
            if (nm.includes('kurta') && t.kurta) std.color = new THREE.Color(t.kurta);
            else if (nm.includes('trouser') && t.trousers) std.color = new THREE.Color(t.trousers);
            else if (nm.includes('hair') && t.hair) std.color = new THREE.Color(t.hair);
            else if (nm === 'ch03' && t.skin) std.color = new THREE.Color(t.skin);
          }
        });
      }
      if (this.cfg.playerHeight && this.cfg.playerHeight !== 1) {
        this.player.root.scale.setScalar(this.cfg.playerHeight);
      }
    });
    this.player.root.position.set(this.cfg.spawn.x, this.ground(this.cfg.spawn.x, this.cfg.spawn.z), this.cfg.spawn.z);
    this.scene.add(this.player.root);

    if (this.cb.aswinCompanion) {
      this.aswin = new GameCharacter('Aswin', '/assets/characters/Aswin.glb?v=3', () => {
        if (!this.aswin) return;
        this.aswin.root.position.set(
          this.player.root.position.x - 1.6,
          this.ground(this.player.root.position.x - 1.6, this.player.root.position.z + 1.2),
          this.player.root.position.z + 1.2
        );
      });
      this.aswin.root.visible = true;
      this.scene.add(this.aswin.root);
    }

    for (const def of this.cfg.npcs) {
      const cd = charById(def.charId);
      if (!cd) continue;
      const npc = new GameCharacter(cd.name, modelUrl(cd), () => {
        if (cd.look.scale && cd.look.scale !== 1) npc.root.scale.setScalar(cd.look.scale);
        this.tintNPC(npc, cd);
      });
      const spot = this.mode && def.schedule?.[this.mode] ? def.schedule[this.mode]! : null;
      const px = spot?.x ?? def.x, pz = spot?.z ?? def.z;
      npc.root.position.set(px, this.ground(px, pz), pz);
      if (def.rot) npc.root.rotation.y = def.rot;
      this.scene.add(npc.root);
      this.npcViews.push({ def, char: npc, target: new THREE.Vector3(px, 0, pz), waitTimer: rand(1, 4) });
    }
  }

  private tintNPC(npc: GameCharacter, cd: CharDef) {
    const look = cd.look;
    npc.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (!std.color) continue;
        const nm = mesh.name.toLowerCase();
        if (nm.includes('top')) std.color = new THREE.Color(look.top ?? std.color.getHex());
        else if (nm.includes('bottom') || nm.includes('trouser')) std.color = new THREE.Color(look.bottom ?? std.color.getHex());
        else if (nm.includes('hair') || nm.includes('beard')) std.color = new THREE.Color(look.hair ?? std.color.getHex());
        else if (nm.includes('footwear') || nm.includes('shoe')) std.color = new THREE.Color(look.footwear ?? std.color.getHex());
        else if (!std.map && cd.model !== 'aswin') {
          std.color.lerp(new THREE.Color(0xffffff), 0.25);
        }
      }
    });
  }

  private buildPickups(pickups: NonNullable<WorldConfig['pickups']>) {
    const coinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.09, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xd9a300, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.3 });
    const gemGeo = new THREE.OctahedronGeometry(0.4, 0);
    const gemMat = new THREE.MeshStandardMaterial({ color: 0xff6bb5, emissive: 0xd23a8a, emissiveIntensity: 0.7, metalness: 0.4, roughness: 0.15 });
    for (const p of pickups) {
      const g = new THREE.Group();
      g.add(p.kind === 'coin' ? new THREE.Mesh(coinGeo, coinMat) : new THREE.Mesh(gemGeo, gemMat));
      g.position.set(p.x, this.ground(p.x, p.z) + 1.2, p.z);
      this.scene.add(g);
      this.pickupViews.push({ id: p.id, kind: p.kind, value: p.value, mesh: g, taken: false });
    }
  }

  // ============ schedules ============
  releaseHeldMesh() {
    if (this.held) {
      this.held.parent?.remove(this.held);
      this.held = null;
    }
  }

  /** public schedule control */
  setMode(m: WorldMode) {
    this.applyMode(m);
  }

  applyMode(m: WorldMode) {
    this.mode = m;
    for (const n of this.npcViews) {
      const spot = n.def.schedule?.[m];
      const px = spot?.x ?? n.def.x;
      const pz = spot?.z ?? n.def.z;
      n.target.set(px, 0, pz);
      n.waitTimer = 0;
      if (spot?.lines) n.def = { ...n.def, lines: spot.lines };
    }
    this.cb.onToast('World updated for the new time of day');
  }

  // ============ collision ============
  private blocked(nx: number, nz: number, radius = 0.5): boolean {
    for (const o of this.obRects) {
      const dx = Math.max(Math.abs(nx - o.x) - o.hw, 0);
      const dz = Math.max(Math.abs(nz - o.z) - o.hd, 0);
      if (Math.sqrt(dx * dx + dz * dz) < radius) return true;
    }
    for (const o of this.obCircles) {
      if (Math.hypot(nx - o.x, nz - o.z) < o.r + radius) return true;
    }
    return false;
  }

  // ============ input ============
  private bindInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
  }
  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused) return;
    this.keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); this.doJump(); }
    if (e.code === 'KeyE') this.doInteract();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.sprint = true;
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.sprint = false;
  };
  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastPointer = { x: e.clientX, y: e.clientY };
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.paused) return;
    const dx = e.clientX - this.lastPointer.x, dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.camYaw -= dx * 0.005 * this.cb.sensitivity;
    this.camPitch = Math.max(-0.1, Math.min(1.15, this.camPitch + dy * 0.004 * this.cb.sensitivity));
  };
  private onPointerUp = () => { this.dragging = false; };
  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = Math.max(3.5, Math.min(15, this.camDist + e.deltaY * 0.01));
  };
  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  setJoystick(x: number, y: number, active: boolean) { this.joystick = { x, y, active }; }
  setSprintMobile(v: boolean) { this.sprint = v; }
  jump() { this.doJump(); }
  interact() { this.doInteract(); }
  setPaused(p: boolean) { this.paused = p; }

  private moveInput(): { x: number, z: number, mag: number } {
    let x = 0, z = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.joystick.active) { x += this.joystick.x; z += this.joystick.y; }
    const mag = Math.min(1, Math.sqrt(x * x + z * z));
    if (mag > 0.001) { const inv = 1 / Math.sqrt(x * x + z * z); x *= inv; z *= inv; }
    return { x, z, mag };
  }

  private doJump() {
    if (this.grounded && !this.paused && !this.seated) {
      this.velY = 7.2;
      this.grounded = false;
      audio.jump();
    }
  }

  private nearestInteractable(): InteractView | null {
    let best: InteractView | null = null, bestD = Infinity;
    const px = this.player.root.position.x, pz = this.player.root.position.z;
    for (const it of this.interactViews) {
      const d = Math.hypot(px - it.def.x, pz - it.def.z);
      if (d < it.def.r + 1.4 && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }
  private nearestNPC(): NPCView | null {
    let best: NPCView | null = null, bestD = Infinity;
    const px = this.player.root.position.x, pz = this.player.root.position.z;
    for (const n of this.npcViews) {
      if (!n.char.loaded) continue;
      const d = Math.hypot(px - n.char.root.position.x, pz - n.char.root.position.z);
      if (d < 3.2 && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  private doInteract() {
    if (this.paused) return;
    if (this.seated) { this.standUp(); return; }
    const npc = this.nearestNPC();
    if (npc) {
      this.cb.onDialog(npc.def.charId, this.npcName(npc), npc.def.lines);
      this.cb.talkedTo.add(npc.def.charId);
      npc.char.play('Wave', 0.1);
      setTimeout(() => npc.char.play('Idle', 0.3), 1800);
      return;
    }
    const it = this.nearestInteractable();
    if (!it) return;
    const def = it.def;
    if (def.kind === 'door' && def.to) {
      this.player.root.position.set(def.to.x, this.ground(def.to.x, def.to.z), def.to.z);
      audio.reward();
      this.cb.onZone(def.to.zone ?? this.cfg.name);
      return;
    }
    if (def.kind === 'chair' && def.seat) {
      this.seated = def;
      const p = this.player.root;
      p.position.set(def.seat.x, this.ground(def.seat.x, def.seat.z) + 0.45, def.seat.z);
      p.rotation.y = def.seat.rot + Math.PI;
      this.player.play('Idle', 0.25);
      audio.pop();
      const custom = this.cfg.onChairSit?.(this.makeAPI(), def);
      this.cb.onDialog(def.id, def.label, custom ?? ['You sit down and take a moment.', 'Press E or move to stand up.']);
      return;
    }
    if (this.cfg.onInteractAction) {
      this.cfg.onInteractAction(this.makeAPI(), def);
      return;
    }
    if (def.lines) this.cb.onDialog(def.id, def.label, def.lines);
  }

  private standUp() {
    if (!this.seated) return;
    const s = this.seated.seat!;
    this.player.root.position.set(s.x + Math.sin(s.rot + Math.PI) * 0.8, this.ground(s.x, s.z), s.z + Math.cos(s.rot + Math.PI) * 0.8);
    this.seated = null;
    this.player.play('Idle', 0.2);
  }

  private npcNames = new Map<string, string>();
  private npcName(n: NPCView): string {
    if (!this.npcNames.has(n.def.charId)) {
      const cd = charById(n.def.charId);
      this.npcNames.set(n.def.charId, cd?.name ?? n.def.charId);
    }
    return this.npcNames.get(n.def.charId)!;
  }

  // ============ loop ============
  private tmpV = new THREE.Vector3();
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.paused) { this.renderer.render(this.scene, this.camera); return; }
    const t = this.clock.elapsedTime;

    const input = this.moveInput();
    const p = this.player.root;
    let speed = 0;
    if (this.seated) {
      if (input.mag > 0.15) this.standUp();
    } else if (input.mag > 0.05) {
      const movingBack = input.z > 0.5 && input.x === 0;
      const runSpeed = this.sprint && input.mag > 0.9 ? 5.2 : input.mag > 0.9 ? 3.8 : 2.2 * input.mag;
      const camF = new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
      const camR = new THREE.Vector3(camF.z, 0, -camF.x);
      this.tmpV.set(0, 0, 0).addScaledVector(camF, -input.z).addScaledVector(camR, input.x);
      this.tmpV.normalize();
      speed = movingBack ? 1.5 : runSpeed;
      const nx = p.position.x + this.tmpV.x * speed * dt;
      const nz = p.position.z + this.tmpV.z * speed * dt;
      const lim = this.groundSize / 2 - 4;
      if (!this.blocked(nx, nz) && Math.abs(nx) < lim && Math.abs(nz) < lim) {
        p.position.x = nx; p.position.z = nz;
      }
      const targetYaw = Math.atan2(this.tmpV.x, this.tmpV.z);
      let diff = targetYaw - p.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.rotation.y += diff * Math.min(1, 12 * dt);
    }

    // gravity
    const floor = this.ground(p.position.x, p.position.z);
    if (!this.grounded) {
      this.velY -= 19 * dt;
      p.position.y += this.velY * dt;
      if (p.position.y <= floor) { p.position.y = floor; this.grounded = true; this.velY = 0; }
    } else if (!this.seated) {
      p.position.y += (floor - p.position.y) * Math.min(1, 14 * dt);
    }

    if (!this.grounded) this.player.play(this.velY > 0 ? 'Jump' : 'Fall', 0.14);
    else if (input.mag > 0.05) {
      if (speed >= 4.8) this.player.play('Run');
      else if (speed >= 3.1) this.player.play('Jog');
      else this.player.play('Walk');
    } else this.player.play('Idle');
    this.player.update(dt);

    // companion
    if (this.aswin && this.aswin.root.visible && this.aswin.loaded) {
      const a = this.aswin.root;
      const behind = new THREE.Vector3(Math.sin(p.rotation.y + Math.PI * 0.85), 0, Math.cos(p.rotation.y + Math.PI * 0.85)).multiplyScalar(1.9);
      const target = this.tmpV.set(p.position.x + behind.x, 0, p.position.z + behind.z);
      const d = Math.hypot(target.x - a.position.x, target.z - a.position.z);
      if (d > 16) a.position.set(target.x, this.ground(target.x, target.z), target.z);
      else if (d > 1.4) {
        const spd = d > 7 ? 5.2 : d > 3 ? 3.2 : 2.2;
        const dx = (target.x - a.position.x) / d, dz = (target.z - a.position.z) / d;
        const nx = a.position.x + dx * spd * dt, nz = a.position.z + dz * spd * dt;
        if (!this.blocked(nx, nz, 0.45)) { a.position.x = nx; a.position.z = nz; }
        a.position.y += (this.ground(nx, nz) - a.position.y) * Math.min(1, 14 * dt);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - a.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.rotation.y += diff * Math.min(1, 10 * dt);
        this.aswin.play(spd > 4.8 ? 'Run' : spd > 3 ? 'Jog' : 'Walk');
      } else {
        this.aswin.play('Idle');
        this.aswin.lookAtSmooth(p.position.x, p.position.z, dt, 6);
      }
      this.aswin.update(dt);
    }

    // NPCs (schedule aware)
    for (const n of this.npcViews) {
      const c = n.char;
      if (!c.loaded) continue;
      n.waitTimer -= dt;
      const spot = this.mode && n.def.schedule?.[this.mode] ? n.def.schedule[this.mode]! : null;
      const homeX = spot?.x ?? n.def.x, homeZ = spot?.z ?? n.def.z;
      const wanderR = spot ? 0.4 : n.def.wander;
      const pos = c.root.position;
      const distHome = Math.hypot(pos.x - homeX, pos.z - homeZ);
      if (n.waitTimer <= 0) {
        const a = rand(0, Math.PI * 2), r = rand(0.5, wanderR);
        n.target.set(homeX + Math.cos(a) * r, 0, homeZ + Math.sin(a) * r);
        n.waitTimer = rand(4, 9);
      }
      const d = Math.hypot(n.target.x - pos.x, n.target.z - pos.z);
      if (d > 0.5 && distHome < wanderR + 6) {
        const spd = 1.4;
        const dx = (n.target.x - pos.x) / d, dz = (n.target.z - pos.z) / d;
        const nx = pos.x + dx * spd * dt, nz = pos.z + dz * spd * dt;
        if (!this.blocked(nx, nz, 0.4)) { pos.x = nx; pos.z = nz; }
        pos.y = this.ground(pos.x, pos.z);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - c.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.root.rotation.y += diff * Math.min(1, 8 * dt);
        c.play(spot ? 'Idle' : 'Walk');
      } else {
        c.play(spot?.anim === 'talk' ? 'Talk' : 'Idle');
        c.lookAtSmooth(p.position.x, p.position.z, dt, 2.4);
      }
      c.update(dt);
    }

    // pickups
    for (const pk of this.pickupViews) {
      if (pk.taken) continue;
      pk.mesh.rotation.y += dt * 2.4;
      const d = Math.hypot(p.position.x - pk.mesh.position.x, p.position.z - pk.mesh.position.z);
      if (d < 1.4) {
        pk.taken = true;
        this.scene.remove(pk.mesh);
        audio.pickup();
        this.cb.onPickup(pk.kind, pk.id, pk.value);
      }
    }

    // prompt
    const near = this.nearestInteractable();
    const npc = this.nearestNPC();
    const label = this.seated ? 'Stand up' : npc ? `Talk to ${this.npcName(npc)}` : near ? near.def.label : null;
    if (label !== this.promptTarget) {
      this.promptTarget = label;
      this.cb.onPrompt(label);
    }

    // zone
    let zoneName = this.cfg.name;
    for (const z of this.cfg.zones) {
      if (Math.hypot(p.position.x - z.x, p.position.z - z.z) < z.r) { zoneName = z.name; break; }
    }
    if (zoneName !== this.currentZone) {
      this.currentZone = zoneName;
      this.cb.onZone(zoneName);
    }

    // camera
    const camTarget = this.tmpV.set(p.position.x, p.position.y + 1.9, p.position.z);
    const cx = camTarget.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cz = camTarget.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cy = camTarget.y + Math.sin(this.camPitch) * this.camDist + 0.5;
    this.camPos.set(cx, Math.max(cy, this.ground(cx, cz) + 0.5), cz);
    this.camera.position.lerp(this.camPos, Math.min(1, 7 * dt));
    this.lookTarget.lerp(camTarget, Math.min(1, 12 * dt));
    this.camera.lookAt(this.lookTarget);

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  }
}

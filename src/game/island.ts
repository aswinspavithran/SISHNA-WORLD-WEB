// SISHNA WORLD — Paradise Island 3D engine
// Real 3D geometry explorable world (no fake background pretending).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameCharacter } from './character';
import { ZONES, NPCS, BIRTHDAY_STARS, PICKUPS, INTERACTABLES } from './data/world';
import { audio } from './audio';

export interface IslandCallbacks {
  onPrompt: (label: string | null) => void;
  onDialog: (npcId: string, name: string, lines: string[]) => void;
  onPickup: (kind: string, id: string, value: number) => void;
  onZone: (name: string) => void;
  onMinimap: (x: number, z: number, yaw: number) => void;
  collected: Set<string>;
  talkedTo: Set<string>;
  birthdayMode: boolean;
  aswinCompanion: boolean;
  quality: 'low' | 'medium' | 'high';
  sensitivity: number;
}

interface Obstacle { x: number; z: number; r: number }
interface PickupView { id: string; kind: string; value: number; mesh: THREE.Object3D; taken: boolean }
interface NPCView { def: (typeof NPCS)[number]; char: GameCharacter; target: THREE.Vector3; waitTimer: number }
interface InteractView { def: (typeof INTERACTABLES)[number]; mesh: THREE.Object3D }

const ISLAND_R = 95;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class IslandEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private cb: IslandCallbacks;
  private canvas: HTMLCanvasElement;

  // terrain
  private terrain!: THREE.Mesh;
  private water!: THREE.Mesh;
  private waterBase!: Float32Array;

  // player + characters
  private player!: GameCharacter;
  private playerUrl: string | undefined;
  private aswinCompanion = false;
  private aswin: GameCharacter | null = null;
  private npcs: NPCView[] = [];

  // movement state
  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0, active: false };
  private sprint = false;
  private velY = 0;
  private grounded = true;
  private camYaw = Math.PI;
  private camPitch = 0.35;
  private camDist = 8;
  private camPos = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private paused = false;

  // world objects
  private pickups: PickupView[] = [];
  private interactables: InteractView[] = [];
  private obstacles: Obstacle[] = [];
  private currentZone = '';
  private waterMats: THREE.Material[] = [];
  private fireflies!: THREE.Points;
  private fireflySeeds: number[] = [];
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private lighthouseBeam!: THREE.Mesh;
  private portalSwirl!: THREE.Points;
  private balloons: THREE.Group[] = [];
  private confetti: THREE.Points | null = null;
  private fireworks: { pts: THREE.Points; vel: Float32Array; life: number }[] = [];
  private timeOfDay = 0.35; // 0..1 day cycle

  constructor(canvas: HTMLCanvasElement, cb: IslandCallbacks, opts?: { playerUrl?: string; aswinCompanion?: boolean }) {
    this.canvas = canvas;
    this.cb = cb;
    this.playerUrl = opts?.playerUrl;
    this.aswinCompanion = opts?.aswinCompanion ?? cb.aswinCompanion;
    (window as unknown as Record<string, unknown>).__island = this;
    this.initRenderer();
    this.buildScene();
    this.buildTerrain();
    this.buildWater();
    this.buildSky();
    this.decorate();
    this.buildVillage();
    this.buildLandmarks();
    this.buildCharacters();
    this.buildPickups();
    this.buildInteractables();
    this.bindInput();
    this.loop();
  }

  // ================= SETUP =================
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
    this.scene.fog = new THREE.Fog(0x9ed8f0, 90, 240);
    // Soft PBR environment for realistic skin / eye response
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.32;
      pmrem.dispose();
    } catch { /* optional polish */ }
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.set(0, 6, 12);

    this.hemi = new THREE.HemisphereLight(0xbfe8ff, 0x3d6b35, 0.9);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
    this.sun.position.set(40, 60, 20);
    if (this.cb.quality !== 'low') {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.camera.left = -70; this.sun.shadow.camera.right = 70;
      this.sun.shadow.camera.top = 70; this.sun.shadow.camera.bottom = -70;
      this.sun.shadow.camera.far = 160;
      this.sun.shadow.bias = -0.0006;
    }
    this.scene.add(this.sun);
  }

  private islandHeight(x: number, z: number): number {
    const d = Math.sqrt(x * x + z * z);
    const falloff = Math.max(0, 1 - Math.pow(d / ISLAND_R, 2.2));
    const base = falloff * 6;
    // mountain at Crystal Peak
    const pd = Math.sqrt((x - 8) ** 2 + (z + 56) ** 2);
    let h = base + falloff * 3 * Math.sin(x * 0.06) * Math.cos(z * 0.05);
    h += Math.max(0, 1 - pd / 34) * 26; // peak mountain ~26 high
    // village gentle plateau
    const vd = Math.sqrt((x + 34) ** 2 + (z - 26) ** 2);
    h += Math.max(0, 1 - vd / 22) * 1.2;
    // beach dip near golden beach
    const bd = Math.sqrt((x - 34) ** 2 + (z - 40) ** 2);
    h -= Math.max(0, 1 - bd / 24) * 1.5;
    // valley dip
    const wd = Math.sqrt((x + 18) ** 2 + (z + 30) ** 2);
    h -= Math.max(0, 1 - wd / 18) * 2.2;
    return Math.max(0.4, h) * (d > ISLAND_R ? Math.max(0, 1 - (d - ISLAND_R) / 30) : 1);
  }

  private buildTerrain() {
    const size = 300, segs = this.cb.quality === 'low' ? 80 : 120;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cSand = new THREE.Color(0xeed9a4);
    const cGrass = new THREE.Color(0x59a843);
    const cGrass2 = new THREE.Color(0x3f8a38);
    const cRock = new THREE.Color(0x8a8f96);
    const cSnow = new THREE.Color(0xe8ecf2);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = this.islandHeight(x, z);
      pos.setY(i, h);
      const g = tmp.copy(cGrass).lerp(cGrass2, (Math.sin(x * 0.11) * Math.cos(z * 0.13) + 1) / 2);
      if (h < 1.6) tmp.copy(cSand).lerp(g, Math.min(1, Math.max(0, (h - 0.9) / 0.9)));
      else if (h < 14) tmp.copy(g);
      else if (h < 21) tmp.copy(g).lerp(cRock, (h - 14) / 7);
      else tmp.copy(cRock).lerp(cSnow, Math.min(1, (h - 21) / 6));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    this.terrain = new THREE.Mesh(geo, mat);
    this.terrain.receiveShadow = true;
    this.scene.add(this.terrain);
  }

  private buildWater() {
    const geo = new THREE.PlaneGeometry(700, 700, this.cb.quality === 'low' ? 40 : 70, this.cb.quality === 'low' ? 40 : 70);
    geo.rotateX(-Math.PI / 2);
    this.waterBase = new Float32Array((geo.attributes.position as THREE.BufferAttribute).array);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1ca3c4, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.1
    });
    this.water = new THREE.Mesh(geo, mat);
    this.water.position.y = 0.55;
    this.scene.add(this.water);
    this.waterMats.push(mat);
  }

  private buildSky() {
    // gradient sky dome
    const skyGeo = new THREE.SphereGeometry(380, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(0x2e8fd8) }, mid: { value: new THREE.Color(0x9ed8f0) }, bot: { value: new THREE.Color(0xffe9c4) } },
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
        void main(){ float h=normalize(vP).y; vec3 c = h>0.0 ? mix(mid, top, pow(h,0.7)) : mix(mid, bot, pow(-h,0.5));
        gl_FragColor=vec4(c,1.0); }`
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // clouds (canvas sprite texture)
    const cloudTex = this.makeCloudTexture();
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.85, depthWrite: false });
      const s = new THREE.Sprite(mat);
      const a = rand(0, Math.PI * 2), r = rand(60, 220);
      s.position.set(Math.cos(a) * r, rand(55, 110), Math.sin(a) * r);
      const sc = rand(28, 60);
      s.scale.set(sc, sc * 0.45, 1);
      this.scene.add(s);
    }
  }

  private makeCloudTexture(): THREE.Texture {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 26; i++) {
      const x = rand(30, 226), y = rand(45, 85), r = rand(14, 34);
      const grad = g.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    return t;
  }

  // ================= DECORATION =================
  private decorate() {
    // palms around beaches + village
    const palmTrunk = new THREE.CylinderGeometry(0.22, 0.34, 6, 6);
    palmTrunk.translate(0, 3, 0);
    const palmMat = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 });
    const leafGeo = new THREE.PlaneGeometry(4.6, 1.3, 4, 1);
    leafGeo.translate(2.3, 0, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.8, side: THREE.DoubleSide });

    const positions: [number, number][] = [];
    for (let i = 0; i < 90; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(40, 88);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.islandHeight(x, z) < 1.1 || this.islandHeight(x, z) > 9) continue;
      positions.push([x, z]);
    }
    for (const [x, z] of positions) {
      const y = this.islandHeight(x, z);
      const trunk = new THREE.Mesh(palmTrunk, palmMat);
      trunk.position.set(x, y - 0.2, z);
      trunk.castShadow = true;
      this.scene.add(trunk);
      const crown = new THREE.Group();
      const nLeaves = 6 + Math.floor(rand(0, 3));
      for (let l = 0; l < nLeaves; l++) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.rotation.y = (l / nLeaves) * Math.PI * 2 + rand(-0.2, 0.2);
        leaf.rotation.z = rand(-0.55, -0.3);
        leaf.castShadow = true;
        crown.add(leaf);
      }
      crown.position.set(x, y + 5.6, z);
      this.scene.add(crown);
      this.obstacles.push({ x, z, r: 0.7 });
    }

    // flowers (instanced)
    const flowerGeo = new THREE.SphereGeometry(0.12, 6, 5);
    const fMat = new THREE.MeshStandardMaterial({ color: 0xff8ab5, emissive: 0x551133, roughness: 0.6 });
    const fMat2 = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0x442200, roughness: 0.6 });
    const N = this.cb.quality === 'low' ? 120 : 260;
    const inst = new THREE.InstancedMesh(flowerGeo, fMat, N / 2);
    const inst2 = new THREE.InstancedMesh(flowerGeo, fMat2, N / 2);
    const m = new THREE.Matrix4();
    let ci = 0, ci2 = 0;
    for (let i = 0; i < N * 3 && (ci < N / 2 || ci2 < N / 2); i++) {
      const a = rand(0, Math.PI * 2), r = rand(15, 80);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = this.islandHeight(x, z);
      if (h < 2 || h > 12) continue;
      m.makeTranslation(x, h + 0.12, z);
      if (ci < N / 2) inst.setMatrixAt(ci++, m); else inst2.setMatrixAt(ci2++, m);
    }
    inst.count = ci; inst2.count = ci2;
    this.scene.add(inst, inst2);

    // rocks
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d8288, roughness: 1 });
    for (let i = 0; i < 26; i++) {
      const a = rand(0, Math.PI * 2), r = rand(20, 86);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = this.islandHeight(x, z);
      if (h < 0.8) continue;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(x, h + 0.2, z);
      rock.scale.set(rand(0.5, 2.4), rand(0.5, 1.6), rand(0.5, 2.4));
      rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      rock.castShadow = true;
      this.scene.add(rock);
      if (rock.scale.x > 1.4) this.obstacles.push({ x, z, r: rock.scale.x });
    }

    // mystic forest: glowing mushrooms + fireflies
    const mushStem = new THREE.CylinderGeometry(0.22, 0.3, 1.4, 6);
    const mushCap = new THREE.SphereGeometry(0.9, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xa64ce0, emissive: 0x8b2fd0, emissiveIntensity: 0.9, roughness: 0.5 });
    for (let i = 0; i < 40; i++) {
      const a = rand(0, Math.PI * 2), r = rand(0, 16);
      const x = -52 + Math.cos(a) * r, z = -14 + Math.sin(a) * r;
      const h = this.islandHeight(x, z);
      const g = new THREE.Group();
      const stem = new THREE.Mesh(mushStem, stemMat);
      stem.position.y = 0.7;
      const cap = new THREE.Mesh(mushCap, capMat);
      cap.position.y = 1.4;
      const s = rand(0.5, 1.6);
      g.scale.setScalar(s);
      g.add(stem, cap);
      g.position.set(x, h, z);
      this.scene.add(g);
    }
    // fireflies
    const Nf = 160;
    const ffGeo = new THREE.BufferGeometry();
    const ffPos = new Float32Array(Nf * 3);
    for (let i = 0; i < Nf; i++) {
      const a = rand(0, Math.PI * 2), r = rand(0, 20);
      const x = -52 + Math.cos(a) * r, z = -14 + Math.sin(a) * r;
      ffPos[i * 3] = x; ffPos[i * 3 + 1] = this.islandHeight(x, z) + rand(0.6, 3.4); ffPos[i * 3 + 2] = z;
      this.fireflySeeds.push(rand(0, Math.PI * 2));
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xbaf7ff, size: 0.22, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    this.fireflies = new THREE.Points(ffGeo, ffMat);
    this.scene.add(this.fireflies);
  }

  private makeHouse(x: number, z: number, w = 5, d = 4, h = 3, rot = 0): THREE.Group {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5e9d0, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc4553a, roughness: 0.7 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffca55, emissiveIntensity: 0.35, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h / 2;
    body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.8, 4), roofMat);
    roof.position.y = h + h * 0.4;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.16), doorMat);
    door.position.set(0, 0.95, d / 2 + 0.05);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.14), winMat);
    win.position.set(w * 0.28, h * 0.55, d / 2 + 0.05);
    g.add(body, roof, door, win);
    g.position.set(x, this.islandHeight(x, z), z);
    g.rotation.y = rot;
    this.scene.add(g);
    this.obstacles.push({ x, z, r: Math.max(w, d) * 0.62 });
    return g;
  }

  private buildVillage() {
    this.makeHouse(-34, 24, 6, 5, 3.4, 0.3);
    this.makeHouse(-38, 29, 5, 4.5, 3.1, -0.4);
    this.makeHouse(-29, 30, 5.5, 4.5, 3.2, 1.1);
    this.makeHouse(-42, 20, 6.5, 5, 3.6, 0.9); // cafe
    this.makeHouse(-24, 36, 5, 4, 3, -0.8);
    // lantern posts
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 3, 6);
    const lampGeo = new THREE.SphereGeometry(0.26, 8, 8);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffdf8a, emissive: 0xffb840, emissiveIntensity: 0.9 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 });
    for (const [lx, lz] of [[-32, 20], [-36, 32], [-27, 26], [30, 42], [-12, 32]] as [number, number][]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      const h0 = this.islandHeight(lx, lz);
      pole.position.set(lx, h0 + 1.5, lz);
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(lx, h0 + 3.1, lz);
      this.scene.add(pole, lamp);
      this.obstacles.push({ x: lx, z: lz, r: 0.3 });
    }
  }

  private buildLandmarks() {
    // --- Lighthouse Point ---
    const lh = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.7 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd94f3d, roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.5 - i * 0.22, 1.7 - i * 0.22, 4.2, 14), i % 2 ? stripeMat : towerMat);
      seg.position.y = 2.1 + i * 4.2;
      seg.castShadow = true;
      lh.add(seg);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 14), towerMat);
    cap.position.y = 17.2;
    const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.5 }));
    lampRoom.position.y = 18.3;
    const lampLight = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe066, emissiveIntensity: 2.4 }));
    lampLight.position.y = 18.3;
    const roofL = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.2, 10), stripeMat);
    roofL.position.y = 19.6;
    this.lighthouseBeam = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 26, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    this.lighthouseBeam.rotation.z = Math.PI / 2;
    this.lighthouseBeam.position.set(13, 18.3, 0);
    lh.add(cap, lampRoom, lampLight, roofL, this.lighthouseBeam);
    const lx = 62, lz = 28;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(6, 7.5, 12, 12), new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 1 }));
    plinth.position.set(lx, this.islandHeight(lx, lz) + 2, lz);
    plinth.castShadow = true;
    lh.position.set(lx, this.islandHeight(lx, lz) + 12, lz);
    this.scene.add(plinth, lh);
    this.obstacles.push({ x: lx, z: lz, r: 3.2 });

    // --- Crystal Peak crystals ---
    const crysMat = new THREE.MeshStandardMaterial({ color: 0x66ccff, emissive: 0x2b9fd8, emissiveIntensity: 1.2, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.92 });
    const px = 8, pz = -56;
    const ph = this.islandHeight(px, pz);
    for (let i = 0; i < 7; i++) {
      const h = rand(2.4, 6.5);
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(rand(0.8, 1.5), 0), crysMat);
      c.scale.y = h / 2;
      c.position.set(px + rand(-7, 7), ph + h / 2, pz + rand(-7, 7));
      c.rotation.set(rand(0, 0.4), rand(0, 3), rand(-0.4, 0.4));
      c.castShadow = true;
      this.scene.add(c);
    }

    // --- Waterfall Valley: falls + bridge ---
    const wx = -18, wz = -30;
    const cliffA = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 6), new THREE.MeshStandardMaterial({ color: 0x6d7a70, roughness: 1 }));
    cliffA.position.set(wx - 6, this.islandHeight(wx, wz) + 5, wz - 4);
    const cliffB = cliffA.clone();
    cliffB.position.x = wx + 6;
    this.scene.add(cliffA, cliffB);
    const fallsMat = new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(6, 13, 1, 12), fallsMat);
    falls.position.set(wx, this.islandHeight(wx, wz) + 6.5, wz + 0.5);
    this.scene.add(falls);
    this.waterMats.push(fallsMat);
    const mist = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3).map(() => wx + rand(-3, 3)), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, transparent: true, opacity: 0.4, depthWrite: false }));
    for (let i = 0; i < 120; i++) {
      mist.geometry.attributes.position.setXYZ(i, wx + rand(-3.5, 3.5), this.islandHeight(wx, wz) + rand(0.2, 2.5), wz + rand(-2.5, 3));
    }
    this.scene.add(mist);
    // wooden bridge
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.1), plankMat);
      p.position.set(wx + rand(-0.15, 0.15), this.islandHeight(wx, wz) + 4.2, wz - 6 + i * 1.15);
      p.rotation.y = rand(-0.06, 0.06);
      p.castShadow = true;
      this.scene.add(p);
    }
    for (const side of [-1.5, 1.5]) {
      for (let i = 0; i < 9; i += 3) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 6), plankMat);
        post.position.set(wx + side, this.islandHeight(wx, wz) + 4.7, wz - 6 + i * 1.15);
        this.scene.add(post);
      }
    }

    // --- Ancient Ruins ---
    const rx = 22, rz = 6;
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 1 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cx = rx + Math.cos(a) * 8, cz = rz + Math.sin(a) * 8;
      const ph = rand(3, 6);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, ph, 10), pillarMat);
      pil.position.set(cx, this.islandHeight(cx, cz) + ph / 2, cz);
      pil.rotation.z = rand(-0.05, 0.05);
      pil.castShadow = true;
      this.scene.add(pil);
      this.obstacles.push({ x: cx, z: cz, r: 0.9 });
      if (i % 2 === 0) {
        const top = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), pillarMat);
        top.position.set(cx, this.islandHeight(cx, cz) + ph + 0.25, cz);
        this.scene.add(top);
      }
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.5, 8, 20, Math.PI), pillarMat);
    arch.position.set(rx, this.islandHeight(rx, rz) + 0.4, rz + 9);
    arch.castShadow = true;
    this.scene.add(arch);
    const runeMat = new THREE.MeshStandardMaterial({ color: 0x7fffd4, emissive: 0x2fa88a, emissiveIntensity: 1.4 });
    for (let i = 0; i < 5; i++) {
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.12), runeMat);
      rune.position.set(rx - 2 + i, this.islandHeight(rx, rz) + 1.2, rz + 9.5);
      this.scene.add(rune);
    }

    // --- Sky Islands (reachable via portal) ---
    const skyGroup = new THREE.Group();
    const isleGeo = new THREE.CylinderGeometry(10, 6, 3, 10);
    const isleTopMat = new THREE.MeshStandardMaterial({ color: 0x63b64e, roughness: 0.9 });
    const isleBotMat = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 1 });
    const isles: [number, number, number][] = [[0, 0, 0], [16, 2.5, 8], [-14, 5, 10]];
    for (const [ox, oy, oz] of isles) {
      const top = new THREE.Mesh(isleGeo, isleTopMat);
      top.position.set(ox, oy, oz);
      top.receiveShadow = true;
      const bot = new THREE.Mesh(new THREE.ConeGeometry(6, 9, 10), isleBotMat);
      bot.position.set(ox, oy - 5.8, oz);
      bot.rotation.x = Math.PI;
      skyGroup.add(top, bot);
    }
    // little palm on first isle
    const miniPalm = new THREE.Group();
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a42 }));
    t2.position.y = 1.7;
    miniPalm.add(t2);
    for (let l = 0; l < 5; l++) {
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7, 3, 1), leafMatFix());
      leaf.geometry.translate(1.2, 0, 0);
      leaf.rotation.y = (l / 5) * Math.PI * 2;
      leaf.rotation.z = -0.45;
      leaf.position.y = 3.5;
      miniPalm.add(leaf);
    }
    miniPalm.position.set(1.5, 1.5, 0.5);
    skyGroup.add(miniPalm);
    skyGroup.position.set(56, 38, -34);
    this.scene.add(skyGroup);

    // portal ring at base
    const portal = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.3, 10, 40), new THREE.MeshStandardMaterial({ color: 0xa56ae0, emissive: 0x7a3fd0, emissiveIntensity: 1.5, roughness: 0.3 }));
    ring.position.y = 3;
    const Np = 140;
    const swGeo = new THREE.BufferGeometry();
    const swPos = new Float32Array(Np * 3);
    for (let i = 0; i < Np; i++) {
      const a = rand(0, Math.PI * 2), r = rand(0.4, 2.4);
      swPos[i * 3] = Math.cos(a) * r; swPos[i * 3 + 1] = rand(0.4, 5.6); swPos[i * 3 + 2] = Math.sin(a) * r;
    }
    swGeo.setAttribute('position', new THREE.BufferAttribute(swPos, 3));
    this.portalSwirl = new THREE.Points(swGeo, new THREE.PointsMaterial({ color: 0xd8b0ff, size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    portal.add(ring, this.portalSwirl);
    const ppx = 52, ppz = -30;
    portal.position.set(ppx, this.islandHeight(ppx, ppz), ppz);
    this.scene.add(portal);

    // balloons (festive ambient)
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Group();
      const bmat = new THREE.MeshStandardMaterial({ color: [0xff6b8a, 0xffd166, 0x6bd5ff, 0x9dff6b][i % 4], roughness: 0.35 });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), bmat);
      ball.scale.y = 1.2;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 4), new THREE.MeshBasicMaterial({ color: 0xdddddd }));
      str.position.y = -1.3;
      b.add(ball, str);
      const a = rand(0, Math.PI * 2), r = rand(8, 40);
      b.position.set(Math.cos(a) * r, this.islandHeight(0, 0) + rand(4, 8), Math.sin(a) * r);
      this.scene.add(b);
      this.balloons.push(b);
    }
  }

  private buildCharacters() {
    // Player: Sishna — customised look from the Character Creator when present
    this.player = new GameCharacter('Sishna', this.playerUrl || '/assets/characters/Sishna.glb?v=3', () => {
      const start = new THREE.Vector3(-10, this.islandHeight(-10, 36), 36);
      this.player.root.position.copy(start);
    });
    this.player.root.position.set(-10, this.islandHeight(-10, 36), 36);
    this.scene.add(this.player.root);

    // Aswin companion
    this.aswin = new GameCharacter('Aswin', '/assets/characters/Aswin.glb?v=3', () => {
      this.aswin!.root.position.set(
        this.player.root.position.x - 1.6,
        this.islandHeight(this.player.root.position.x - 1.6, this.player.root.position.z + 1.2),
        this.player.root.position.z + 1.2
      );
    });
    this.aswin.root.visible = this.aswinCompanion;
    this.scene.add(this.aswin.root);

    // NPCs
    for (const def of NPCS) {
      const url = def.model === 'female' ? '/assets/characters/Sishna.glb?v=3'
        : def.model === 'gentleman' ? '/assets/characters/NPC_Gentleman.glb?v=3'
        : '/assets/characters/NPC_Male.glb?v=3';
      const npc = new GameCharacter(def.name, url, () => {
        if (def.tint) this.tintCharacter(npc, def.tint);
      });
      npc.root.position.set(def.x, this.islandHeight(def.x, def.z), def.z);
      if (def.tint) this.tintCharacter(npc, def.tint);
      this.scene.add(npc.root);
      this.npcs.push({ def, char: npc, target: new THREE.Vector3(def.x, 0, def.z), waitTimer: rand(1, 4) });
    }
  }

  private tintCharacter(char: GameCharacter, color: number) {
    if (char.parametric) return; // parametric humans own their materials (shared cache)
    char.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.color && !std.map) {
            std.color = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55);
          }
        }
      }
    });
  }

  private buildPickups() {
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xd9a300, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.3 });
    const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
    const gemMat = new THREE.MeshStandardMaterial({ color: 0xff6bb5, emissive: 0xd23a8a, emissiveIntensity: 0.7, metalness: 0.4, roughness: 0.15 });
    const heartGeo = new THREE.SphereGeometry(0.36, 10, 10);
    const heartMat = new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: 0xc22, emissiveIntensity: 0.5 });
    const starGeo = new THREE.OctahedronGeometry(0.6, 0);
    const starMat = new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb700, emissiveIntensity: 1.4, roughness: 0.2 });
    const glowGeo = new THREE.SphereGeometry(1.1, 10, 10);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd76b, transparent: true, opacity: 0.18, depthWrite: false });

    const all = [...PICKUPS, ...(this.cb.birthdayMode ? BIRTHDAY_STARS : [])];
    for (const p of all) {
      if (this.cb.collected.has(p.id)) continue;
      const group = new THREE.Group();
      const base = this.islandHeight(p.x, p.z);
      if (p.kind === 'coin') group.add(new THREE.Mesh(coinGeo, coinMat));
      else if (p.kind === 'gem') group.add(new THREE.Mesh(gemGeo, gemMat));
      else if (p.kind === 'heart') group.add(new THREE.Mesh(heartGeo, heartMat));
      else {
        group.add(new THREE.Mesh(starGeo, starMat));
        group.add(new THREE.Mesh(glowGeo, glowMat));
      }
      group.position.set(p.x, base + 1.3, p.z);
      this.scene.add(group);
      this.pickups.push({ id: p.id, kind: p.kind, value: p.value, mesh: group, taken: false });
    }
  }

  private buildInteractables() {
    for (const def of INTERACTABLES) {
      const g = new THREE.Group();
      const base = this.islandHeight(def.x, def.z);
      const postMat = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 });
      const signMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: 0.85 });
      if (def.kind === 'sign' || def.kind === 'cafe' || def.kind === 'bench' || def.kind === 'telescope') {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 6), postMat);
        post.position.y = 0.8;
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.12), signMat);
        board.position.y = 1.9;
        g.add(post, board);
      } else if (def.kind === 'chest') {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 }));
        box.position.y = 0.45;
        const lid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.9), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 }));
        lid.position.y = 1.05;
        const lock = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 0.8, roughness: 0.3, emissive: 0x664400 }));
        lock.position.set(0, 0.85, 0.47);
        g.add(box, lid, lock);
        this.obstacles.push({ x: def.x, z: def.z, r: 0.9 });
      } else if (def.kind === 'portal') {
        // visual ring is created in landmarks; add marker
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 8, 24), new THREE.MeshStandardMaterial({ color: 0xa56ae0, emissive: 0x7a3fd0, emissiveIntensity: 1.2 }));
        ring.position.y = 2.2;
        g.add(ring);
      }
      g.position.set(def.x, base, def.z);
      this.scene.add(g);
      this.interactables.push({ def, mesh: g });
    }
  }

  // ================= INPUT =================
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
    this.camDist = Math.max(4, Math.min(16, this.camDist + e.deltaY * 0.01));
  };
  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  // public input API (mobile)
  setJoystick(x: number, y: number, active: boolean) { this.joystick = { x, y, active }; }
  setSprintMobile(v: boolean) { this.sprint = v; }
  jump() { this.doJump(); }
  interact() { this.doInteract(); }
  setPaused(p: boolean) { this.paused = p; }
  setAswinVisible(v: boolean) { if (this.aswin) this.aswin.root.visible = v; }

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
    if (this.grounded && !this.paused) {
      this.velY = 7.4;
      this.grounded = false;
      audio.jump();
    }
  }

  private nearestInteractable(): InteractView | null {
    let best: InteractView | null = null, bestD = Infinity;
    const px = this.player.root.position.x, pz = this.player.root.position.z;
    for (const it of this.interactables) {
      const d = Math.hypot(px - it.def.x, pz - it.def.z);
      if (d < it.def.r + 1.6 && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  private nearestNPC(): NPCView | null {
    let best: NPCView | null = null, bestD = Infinity;
    const px = this.player.root.position.x, pz = this.player.root.position.z;
    for (const n of this.npcs) {
      const d = Math.hypot(px - n.char.root.position.x, pz - n.char.root.position.z);
      if (d < 3.4 && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  private promptTarget: string | null = null;
  private doInteract() {
    if (this.paused) return;
    const it = this.nearestInteractable();
    const npc = this.nearestNPC();
    if (npc) {
      this.cb.onDialog(npc.def.id, npc.def.name, npc.def.lines);
      this.cb.talkedTo.add(npc.def.id);
      npc.char.play('Wave', 0.1);
      setTimeout(() => npc.char.play('Idle', 0.3), 1800);
      return;
    }
    if (it) {
      if (it.def.kind === 'portal') { this.teleportSky(); return; }
      this.cb.onDialog(it.def.id, it.def.label, it.def.lines);
    }
  }

  private onSky = false;
  private teleportSky() {
    const px = 56, pz = -34;
    if (!this.onSky) {
      this.player.root.position.set(px + 2, 38 + 1.6 + 1.5, pz);
      this.velY = 0;
      this.onSky = true;
      audio.reward();
      this.cb.onDialog('portal_sky', 'Sky Islands', ['Wow! You are floating among the clouds!', 'Careful near the edges — enjoy the view!', 'Use the portal again to go back down.']);
    } else {
      this.player.root.position.set(52, this.islandHeight(52, -30) + 1.5, -30);
      this.onSky = false;
      audio.reward();
    }
  }

  private skyHeight(x: number, z: number): number {
    // stand on sky island tops while teleported up
    if (!this.onSky) return -Infinity;
    const isles: [number, number, number][] = [[0, 0, 0], [16, 2.5, 8], [-14, 5, 10]];
    for (const [ox, oy, oz] of isles) {
      const dx = x - (56 + ox), dz = z - (-34 + oz);
      if (Math.sqrt(dx * dx + dz * dz) < 9.6) return 38 + oy + 1.5;
    }
    return -Infinity;
  }

  // ================= LOOP =================
  private tmpV = new THREE.Vector3();
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.paused) { this.renderer.render(this.scene, this.camera); return; }
    const t = this.clock.elapsedTime;

    // ---- player movement ----
    const input = this.moveInput();
    const p = this.player.root;
    let speed = 0;
    if (input.mag > 0.05) {
      const movingBack = input.z > 0.5 && input.x === 0;
      const runSpeed = this.sprint && input.mag > 0.9 ? 5.4 : input.mag > 0.9 ? 4.0 : 2.3 * input.mag;
      const camF = new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
      const camR = new THREE.Vector3(camF.z, 0, -camF.x);
      this.tmpV.set(0, 0, 0).addScaledVector(camF, -input.z).addScaledVector(camR, input.x);
      this.tmpV.normalize();
      speed = movingBack ? 1.6 : runSpeed;
      const nx = p.position.x + this.tmpV.x * speed * dt;
      const nz = p.position.z + this.tmpV.z * speed * dt;
      // collision vs obstacles
      let ok = true;
      for (const o of this.obstacles) {
        const d = Math.hypot(nx - o.x, nz - o.z);
        if (d < o.r + 0.55) { ok = false; break; }
      }
      const groundH = this.islandHeight(nx, nz);
      const skyH = this.skyHeight(nx, nz);
      const floor = Math.max(groundH, skyH === -Infinity ? -Infinity : skyH);
      const d = Math.hypot(nx, nz);
      if (ok && floor > 0.4 && d < ISLAND_R + 40) {
        p.position.x = nx; p.position.z = nz;
      }
      // face movement direction
      const targetYaw = Math.atan2(this.tmpV.x, this.tmpV.z);
      let diff = targetYaw - p.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.rotation.y += diff * Math.min(1, 12 * dt);
    }

    // ---- gravity / ground ----
    const groundH = this.islandHeight(p.position.x, p.position.z);
    const skyH = this.skyHeight(p.position.x, p.position.z);
    const floor = Math.max(groundH, skyH === -Infinity ? -Infinity : skyH);
    if (!this.grounded) {
      this.velY -= 19 * dt;
      p.position.y += this.velY * dt;
      if (p.position.y <= floor) { p.position.y = floor; this.grounded = true; this.velY = 0; }
    } else {
      p.position.y += (floor - p.position.y) * Math.min(1, 14 * dt);
      if (floor === -Infinity) { this.grounded = false; this.velY = 0; }
    }

    // ---- player animation ----
    if (!this.grounded) this.player.play(this.velY > 0 ? 'Jump' : 'Fall', 0.14);
    else if (input.mag > 0.05) {
      if (speed >= 5) this.player.play('Run');
      else if (speed >= 3.2) this.player.play('Jog');
      else this.player.play('Walk');
    } else this.player.play('Idle');
    this.player.update(dt);

    // ---- Aswin companion ----
    if (this.aswin && this.aswin.root.visible && this.aswin.loaded) {
      const a = this.aswin.root;
      const behind = new THREE.Vector3(Math.sin(p.rotation.y + Math.PI * 0.85), 0, Math.cos(p.rotation.y + Math.PI * 0.85)).multiplyScalar(1.9);
      const target = this.tmpV.set(p.position.x + behind.x, 0, p.position.z + behind.z);
      const d = Math.hypot(target.x - a.position.x, target.z - a.position.z);
      const aFloor = this.islandHeight(a.position.x, a.position.z);
      if (d > 16) { // stuck-safe recovery
        a.position.set(target.x, this.islandHeight(target.x, target.z), target.z);
      } else if (d > 1.4) {
        const spd = d > 7 ? 5.6 : d > 3 ? 3.4 : 2.4;
        const dx = (target.x - a.position.x) / d, dz = (target.z - a.position.z) / d;
        const nx = a.position.x + dx * spd * dt, nz = a.position.z + dz * spd * dt;
        a.position.x = nx; a.position.z = nz;
        a.position.y += (this.islandHeight(nx, nz) - a.position.y) * Math.min(1, 14 * dt);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - a.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.rotation.y += diff * Math.min(1, 10 * dt);
        this.aswin.play(spd > 5 ? 'Run' : spd > 3 ? 'Jog' : 'Walk');
      } else {
        this.aswin.play('Idle');
        this.aswin.lookAtSmooth(p.position.x, p.position.z, dt, 6);
      }
      this.aswin.update(dt);
    }

    // ---- NPCs ----
    for (const n of this.npcs) {
      const c = n.char;
      if (!c.loaded) continue;
      n.waitTimer -= dt;
      const pos = c.root.position;
      const distHome = Math.hypot(pos.x - n.def.x, pos.z - n.def.z);
      if (n.waitTimer <= 0) {
        const a = rand(0, Math.PI * 2);
        const r = rand(1, n.def.wander);
        n.target.set(n.def.x + Math.cos(a) * r, 0, n.def.z + Math.sin(a) * r);
        n.waitTimer = rand(4, 9);
      }
      const d = Math.hypot(n.target.x - pos.x, n.target.z - pos.z);
      if (d > 0.5 && distHome < n.def.wander + 4) {
        const spd = 1.5;
        const dx = (n.target.x - pos.x) / d, dz = (n.target.z - pos.z) / d;
        pos.x += dx * spd * dt; pos.z += dz * spd * dt;
        pos.y = this.islandHeight(pos.x, pos.z);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - c.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.root.rotation.y += diff * Math.min(1, 8 * dt);
        c.play('Walk');
      } else {
        c.play('Idle');
        c.lookAtSmooth(p.position.x, p.position.z, dt, 2.4);
      }
      c.update(dt);
    }

    // ---- pickups ----
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      pk.mesh.rotation.y += dt * 2.4;
      pk.mesh.position.y += Math.sin(t * 2.5 + pk.mesh.position.x) * dt * 0.3;
      const d = Math.hypot(p.position.x - pk.mesh.position.x, p.position.z - pk.mesh.position.z);
      if (d < 1.5) {
        pk.taken = true;
        this.scene.remove(pk.mesh);
        audio.pickup();
        this.cb.onPickup(pk.kind, pk.id, pk.value);
      }
    }

    // ---- interact prompt ----
    const near = this.nearestInteractable();
    const npc = this.nearestNPC();
    const label = npc ? `Talk to ${npc.def.name}` : near ? near.def.label : null;
    if (label !== this.promptTarget) {
      this.promptTarget = label;
      this.cb.onPrompt(label);
    }

    // ---- zone detection ----
    let zoneName = 'Paradise Island';
    for (const z of ZONES) {
      if (Math.hypot(p.position.x - z.x, p.position.z - z.z) < z.radius) { zoneName = z.name; break; }
    }
    if (zoneName !== this.currentZone) {
      this.currentZone = zoneName;
      this.cb.onZone(zoneName);
    }

    // ---- ambience animation ----
    if (this.fireflies) {
      const posAttr = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const seed = this.fireflySeeds[i];
        posAttr.setY(i, posAttr.getY(i) + Math.sin(t * 1.4 + seed) * dt * 0.25);
        posAttr.setX(i, posAttr.getX(i) + Math.cos(t * 0.7 + seed) * dt * 0.2);
        posAttr.setZ(i, posAttr.getZ(i) + Math.sin(t * 0.9 + seed * 1.7) * dt * 0.2);
      }
      posAttr.needsUpdate = true;
    }
    if (this.lighthouseBeam) this.lighthouseBeam.rotation.y = t * 0.6;
    if (this.portalSwirl) this.portalSwirl.rotation.y = t * 1.4;
    for (const b of this.balloons) {
      b.position.y += Math.sin(t * 0.8 + b.position.x) * dt * 0.35;
      b.rotation.y += dt * 0.4;
    }
    // water waves
    const wPos = this.water.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wPos.count; i++) {
      const bx = this.waterBase[i * 3], bz = this.waterBase[i * 3 + 2];
      wPos.setZ(i, Math.sin(bx * 0.05 + t * 1.2) * 0.35 + Math.cos(bz * 0.04 + t * 0.9) * 0.3);
    }
    wPos.needsUpdate = true;

    // fireworks update
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life -= dt;
      const pos = fw.pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < pos.count; j++) {
        fw.vel[j * 3 + 1] -= 4.5 * dt;
        pos.setXYZ(j, pos.getX(j) + fw.vel[j * 3] * dt, pos.getY(j) + fw.vel[j * 3 + 1] * dt, pos.getZ(j) + fw.vel[j * 3 + 2] * dt);
      }
      pos.needsUpdate = true;
      (fw.pts.material as THREE.PointsMaterial).opacity = Math.max(0, fw.life / 1.6);
      if (fw.life <= 0) { this.scene.remove(fw.pts); this.fireworks.splice(i, 1); }
    }

    // ---- camera ----
    const camTarget = this.tmpV.set(p.position.x, p.position.y + 2.1, p.position.z);
    const cx = camTarget.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cz = camTarget.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cy = camTarget.y + Math.sin(this.camPitch) * this.camDist + 0.6;
    const camGround = this.islandHeight(cx, cz) + 0.6;
    this.camPos.set(cx, Math.max(cy, camGround), cz);
    this.camera.position.lerp(this.camPos, Math.min(1, 7 * dt));
    this.lookTarget.lerp(camTarget, Math.min(1, 12 * dt));
    this.camera.lookAt(this.lookTarget);

    // ---- day/night tint ----
    this.timeOfDay = (this.timeOfDay + dt * 0.004) % 1;
    const dayAmt = Math.sin(this.timeOfDay * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
    this.sun.intensity = 0.6 + dayAmt * 1.9;
    this.hemi.intensity = 0.45 + dayAmt * 0.5;
    this.sun.color.setHSL(0.09 + dayAmt * 0.04, 0.65 - dayAmt * 0.35, 0.55 + dayAmt * 0.12);

    // ---- minimap callback (throttled) ----
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) {
      this.cb.onMinimap(p.position.x, p.position.z, p.rotation.y);
    }

    this.renderer.render(this.scene, this.camera);
  };

  /** Launch a firework burst above the island. */
  launchFirework(color = 0xff7788) {
    const cx = this.player.root.position.x + rand(-30, 30);
    const cz = this.player.root.position.z + rand(-30, 30);
    const cy = 46 + rand(0, 14);
    const N = 220;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    const vel = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos.set([cx, cy, cz], i * 3);
      const theta = rand(0, Math.PI * 2), phi = Math.acos(rand(-1, 1));
      const s = rand(4, 11);
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * s;
      vel[i * 3 + 1] = Math.cos(phi) * s;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.4, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.fireworks.push({ pts, vel, life: 1.6 });
    audio.firework();
  }

  /** Celebrate: character dance + confetti burst */
  celebrate() {
    this.player.play('Samba', 0.3);
    if (this.aswin) this.aswin.play('Dance', 0.3);
    setTimeout(() => { this.player.play('Idle', 0.4); if (this.aswin) this.aswin.play('Idle', 0.4); }, 6000);
  }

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

function leafMatFix(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.8, side: THREE.DoubleSide });
}

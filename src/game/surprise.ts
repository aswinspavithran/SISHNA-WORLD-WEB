// SISHNA WORLD — Aswin's Special Surprise: Secret Garden + Birthday Room 3D scene
import * as THREE from 'three';
import { GameCharacter } from './character';
import { audio } from './audio';

export type SurprisePhase =
  | 'invitation' | 'garden' | 'birthdayroom' | 'wish' | 'candles' | 'cakecut' | 'message' | 'bonus';

export interface SurpriseCallbacks {
  onPrompt: (label: string | null) => void;
  onDiscovery: (id: string, message: string) => void;
  onMessageShown?: () => void;
}

interface StarView { id: string; mesh: THREE.Group; taken: boolean; pos: THREE.Vector3 }
interface Butterfly { sprite: THREE.Mesh; seed: number; radius: number; height: number; center: THREE.Vector2 }

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class SurpriseEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private cb: SurpriseCallbacks;
  private canvas: HTMLCanvasElement;

  private player!: GameCharacter;
  private aswin!: GameCharacter;
  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0, active: false };
  private velY = 0;
  private grounded = true;
  private camYaw = Math.PI * 0.8;
  private camPitch = 0.3;
  private camDist = 7;
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private paused = false;

  private phase: SurprisePhase = 'invitation';
  private stars: StarView[] = [];
  private butterflies: Butterfly[] = [];
  private fireflies!: THREE.Points;
  private fireflySeeds: number[] = [];
  private candleFlames: THREE.Sprite[] = [];
  private candlesExtinguished = 0;
  private blowProgress = 0;
  private cakeGroup: THREE.Group | null = null;
  private cakeSlices: THREE.Group[] = [];
  private sliceCut = false;
  private chest!: THREE.Group;
  private portal!: THREE.Mesh;
  private balloonGroup!: THREE.Group;
  private confettiPts: THREE.Points | null = null;
  private discovered = new Set<string>();
  private micAnalyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private micActive = false;
  private wishReady = false;

  constructor(canvas: HTMLCanvasElement, cb: SurpriseCallbacks) {
    this.canvas = canvas;
    this.cb = cb;
    this.init();
    this.buildGarden();
    this.buildCharacters();
    this.bindInput();
    this.loop();
  }

  private init() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a1226, 0.02);
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);

    const moon = new THREE.DirectionalLight(0x8fb0ff, 0.7);
    moon.position.set(-30, 40, -20);
    this.scene.add(moon);
    const warm = new THREE.PointLight(0xffb060, 2.2, 46);
    warm.position.set(0, 6, 8);
    this.scene.add(warm);
    this.scene.add(new THREE.HemisphereLight(0x44518a, 0x16203a, 1.15));
  }

  // ================= GARDEN =================
  private buildGarden() {
    // star sky
    const N = 700;
    const skyGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const theta = rand(0, Math.PI * 2), phi = Math.acos(rand(0.15, 1));
      const r = 160;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    skyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(skyGeo, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.7, sizeAttenuation: false, transparent: true, opacity: 0.9 })));

    // ground
    const groundGeo = new THREE.PlaneGeometry(160, 160, 40, 40);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < gPos.count; i++) {
      const x = gPos.getX(i), z = gPos.getZ(i);
      gPos.setY(i, Math.sin(x * 0.08) * 0.6 + Math.cos(z * 0.07) * 0.5);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x14322a, roughness: 1 }));
    ground.receiveShadow = true;
    this.scene.add(ground);

    // stone path
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a5a6e, roughness: 0.9 });
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(rand(0.7, 1.0), rand(0.7, 1.0), 0.18, 7), stoneMat);
      s.position.set(Math.sin(i * 0.6) * 1.6, 0.12, 8 - i * 1.4);
      s.receiveShadow = true;
      this.scene.add(s);
    }

    // glowing flowers
    const colors = [0xff6bb5, 0x8a6ae0, 0x5fd8e0, 0xffd166];
    for (let i = 0; i < 90; i++) {
      const x = rand(-50, 50), z = rand(-45, 45);
      if (Math.abs(x) < 3 && z < 14 && z > -30) continue; // keep path clear
      const c = colors[i % colors.length];
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, rand(0.6, 1.4), 5), new THREE.MeshStandardMaterial({ color: 0x1d4a34, roughness: 0.9 }));
      const h = stem.geometry.parameters.height;
      stem.position.set(x, h / 2, z);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(rand(0.18, 0.34), 8, 8), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.4 }));
      bloom.position.set(x, h + 0.15, z);
      this.scene.add(stem, bloom);
    }

    // glowing trees silhouettes
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x0d2418, roughness: 1 });
    for (let i = 0; i < 40; i++) {
      const x = rand(-60, 60), z = rand(-60, 60);
      if (Math.hypot(x, z) < 12) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, rand(4, 8), 6), treeMat);
      trunk.position.set(x, 2.5, z);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(rand(2, 3.4), 8, 8), treeMat);
      crown.position.set(x, rand(5, 8), z);
      this.scene.add(trunk, crown);
    }

    // waterfall backdrop
    const fallsMat = new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(12, 22, 1, 16), fallsMat);
    falls.position.set(-30, 8, -40);
    this.scene.add(falls);

    // fireflies
    const Nf = 260;
    const ffGeo = new THREE.BufferGeometry();
    const ffPos = new Float32Array(Nf * 3);
    for (let i = 0; i < Nf; i++) {
      ffPos[i * 3] = rand(-50, 50); ffPos[i * 3 + 1] = rand(0.6, 5); ffPos[i * 3 + 2] = rand(-45, 45);
      this.fireflySeeds.push(rand(0, Math.PI * 2));
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xd0ffe8, size: 0.28, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.scene.add(this.fireflies);

    // butterflies (glowing, follow curves)
    const bflyTex = this.makeButterflyTexture();
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.8, 0.6),
        new THREE.MeshBasicMaterial({ map: bflyTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      this.scene.add(m);
      this.butterflies.push({
        sprite: m, seed: rand(0, Math.PI * 2), radius: rand(4, 14), height: rand(1.5, 4),
        center: new THREE.Vector2(rand(-25, 25), rand(-20, 20))
      });
    }

    // three magical stars to find (garden task)
    const starIds = ['sg_star1', 'sg_star2', 'sg_star3'];
    const starPos: [number, number, number][] = [[-34, 2.2, -20], [26, 2.4, -26], [10, 2.0, -36]];
    starIds.forEach((id, i) => {
      const g = new THREE.Group();
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb700, emissiveIntensity: 1.8 }));
      const glow = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffd76b, transparent: true, opacity: 0.2, depthWrite: false }));
      g.add(star, glow);
      g.position.set(...starPos[i]);
      this.scene.add(g);
      this.stars.push({ id, mesh: g, taken: false, pos: new THREE.Vector3(...starPos[i]) });
    });

    // treasure chest with golden key
    this.chest = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.1), new THREE.MeshStandardMaterial({ color: 0x6e4a2a, roughness: 0.8 }));
    box.position.y = 0.5;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.1), new THREE.MeshStandardMaterial({ color: 0x503318, roughness: 0.8 }));
    lid.position.set(0, 1.15, -0.2);
    lid.rotation.x = -0.5;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd76b, transparent: true, opacity: 0.25, depthWrite: false }));
    glow.position.y = 1.4;
    this.chest.add(box, lid, glow);
    this.chest.position.set(-8, 0, -34);
    this.scene.add(this.chest);

    // portal to birthday room
    this.portal = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.3, 12, 40),
      new THREE.MeshStandardMaterial({ color: 0xff8ab5, emissive: 0xd04a80, emissiveIntensity: 1.6, roughness: 0.3 })
    );
    this.portal.position.set(0, 2.6, 18);
    this.portal.visible = false;
    this.scene.add(this.portal);
  }

  private makeButterflyTexture(): THREE.Texture {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#bfe8ff';
    g.beginPath(); g.ellipse(22, 32, 14, 20, 0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(42, 32, 14, 20, -0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.fillRect(30, 22, 4, 24);
    return new THREE.CanvasTexture(c);
  }

  // ================= BIRTHDAY ROOM =================
  private buildBirthdayRoom() {
    this.gardenGroup().visible = false;

    const room = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 40), new THREE.MeshStandardMaterial({ color: 0x5a3a5e, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    room.add(floor);

    // warm glow ceiling
    const ceiling = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1436, side: THREE.BackSide }));
    room.add(ceiling);

    // fairy lights strings
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffd76b });
    for (let s = 0; s < 5; s++) {
      const a0 = (s / 5) * Math.PI * 2;
      for (let i = 0; i < 16; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), lightMat);
        const a = a0 + (i / 16) * (Math.PI * 2 / 5);
        b.position.set(Math.cos(a) * 14, 6.5 + Math.sin(i * 1.3) * 0.5, Math.sin(a) * 14);
        room.add(b);
      }
    }

    // cake
    this.cakeGroup = new THREE.Group();
    const tierMats = [0xf7d9e0, 0xf2e2c8, 0xe8c8e0];
    for (let i = 0; i < 3; i++) {
      const r = 2.6 - i * 0.7;
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 1.02, 0.8, 28),
        new THREE.MeshStandardMaterial({ color: tierMats[i], roughness: 0.55 })
      );
      tier.position.y = 0.45 + i * 0.82;
      tier.castShadow = true;
      this.cakeGroup.add(tier);
      const cream = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.09, 8, 26), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
      cream.rotation.x = Math.PI / 2;
      cream.position.y = 0.86 + i * 0.82;
      this.cakeGroup.add(cream);
    }
    // candles + flames
    const flameTex = this.makeFlameTexture();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const x = Math.cos(a) * 1.4, z = Math.sin(a) * 1.4;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), new THREE.MeshStandardMaterial({ color: [0xff8ab5, 0x8ad0ff, 0xffd166][i % 3] }));
      candle.position.set(x, 2.7, z);
      this.cakeGroup.add(candle);
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffc040, blending: THREE.AdditiveBlending, depthWrite: false }));
      flame.position.set(x, 3.25, z);
      flame.scale.set(0.42, 0.62, 1);
      this.cakeGroup.add(flame);
      this.candleFlames.push(flame);
    }
    this.cakeGroup.position.set(0, 0, -6);
    room.add(this.cakeGroup);

    // table under cake
    const table = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.25, 24), new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.7 }));
    table.position.set(0, 1.0, -6);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.0, 12), table.material as THREE.Material);
    tableLeg.position.set(0, 0.5, -6);
    room.add(table, tableLeg);
    this.cakeGroup.position.y = 1.15;

    // balloons
    this.balloonGroup = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const b = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: [0xff6b8a, 0xffd166, 0x6bd5ff, 0x9dff6b, 0xc08aff][i % 5], roughness: 0.3 });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(rand(0.4, 0.7), 12, 12), mat);
      ball.scale.y = 1.25;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2, 4), new THREE.MeshBasicMaterial({ color: 0xcccccc }));
      str.position.y = -1.4;
      b.add(ball, str);
      const a = rand(0, Math.PI * 2), r = rand(5, 15);
      b.position.set(Math.cos(a) * r, rand(2.5, 6.5), Math.sin(a) * r);
      this.balloonGroup.add(b);
    }
    room.add(this.balloonGroup);

    // gift boxes around
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const g = new THREE.Mesh(new THREE.BoxGeometry(rand(0.7, 1.2), rand(0.6, 1), rand(0.7, 1.2)), new THREE.MeshStandardMaterial({ color: [0x9a5ab0, 0x5a8ab0, 0xb05a6a][i % 3], roughness: 0.6 }));
      g.position.set(Math.cos(a) * rand(8, 12), 0.45, Math.sin(a) * rand(8, 12));
      g.castShadow = true;
      room.add(g);
    }

    // golden dust particles
    const Ng = 300;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(Ng * 3);
    for (let i = 0; i < Ng; i++) {
      dustPos[i * 3] = rand(-16, 16); dustPos[i * 3 + 1] = rand(0.4, 9); dustPos[i * 3 + 2] = rand(-16, 16);
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.confettiPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffd76b, size: 0.14, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    room.add(this.confettiPts);

    this.scene.add(room);
    this.roomGroup = room;
  }
  private gardenGrp: THREE.Group | null = null;
  private roomGroup: THREE.Group | null = null;
  private gardenGroup(): THREE.Group {
    if (!this.gardenGrp) {
      this.gardenGrp = new THREE.Group();
      // collect garden objects into one group lazily by tagging scene children
    }
    return this.gardenGrp;
  }

  private makeFlameTexture(): THREE.Texture {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 36, 2, 32, 36, 28);
    grad.addColorStop(0, 'rgba(255,240,180,1)');
    grad.addColorStop(0.4, 'rgba(255,180,60,0.9)');
    grad.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(32, 36, 14, 22, 0, 0, Math.PI * 2); g.fill();
    return new THREE.CanvasTexture(c);
  }

  // ================= CHARACTERS =================
  private buildCharacters() {
    this.player = new GameCharacter('Sishna', '/assets/characters/Sishna.glb?v=3', () => {
      this.player.root.position.set(0, 0, 6);
    });
    this.player.root.position.set(0, 0, 6);
    this.scene.add(this.player.root);

    this.aswin = new GameCharacter('Aswin', '/assets/characters/Aswin.glb?v=3', () => {
      this.aswin.root.position.set(1.8, 0, 7.4);
      this.aswin.play('Wave', 0.1);
    });
    this.aswin.root.position.set(1.8, 0, 7.4);
    this.scene.add(this.aswin.root);
  }

  // ================= INPUT =================
  private bindInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
  }
  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
  };
  private onKeyUp = (e: KeyboardEvent) => { this.keys[e.code] = false; };
  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastPointer = { x: e.clientX, y: e.clientY };
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.paused) return;
    const dx = e.clientX - this.lastPointer.x, dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.camYaw -= dx * 0.005;
    this.camPitch = Math.max(-0.05, Math.min(1.1, this.camPitch + dy * 0.004));
  };
  private onPointerUp = () => { this.dragging = false; };
  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  setJoystick(x: number, y: number, active: boolean) { this.joystick = { x, y, active }; }
  setPaused(p: boolean) { this.paused = p; }

  // ================= PHASES =================
  setPhase(phase: SurprisePhase) {
    this.phase = phase;
    if (phase === 'garden') {
      if (!this.roomGroup) this.gardenVisible(true);
    } else if (phase === 'birthdayroom' || phase === 'wish' || phase === 'candles' || phase === 'cakecut' || phase === 'message' || phase === 'bonus') {
      if (!this.roomGroup) this.buildBirthdayRoom();
      this.gardenVisible(false);
      this.roomGroup!.visible = true;
      // relocate characters into the room
      this.player.root.position.set(0, 0, 3);
      this.aswin.root.position.set(2, 0, 4.4);
      if (phase === 'birthdayroom') {
        this.aswin.play('Cheer', 0.3);
        audio.reward();
      }
    }
    if (phase === 'cakecut' && this.cakeGroup) {
      // animate Aswin talking
      this.aswin.play('Talk', 0.3);
    }
    if (phase === 'message') {
      this.aswin.play('Talk', 0.3);
      this.player.play('Idle', 0.4);
    }
    if (phase === 'bonus') {
      this.launchConfetti();
    }
  }

  private gardenVisible(v: boolean) {
    this.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) {
        if (!this.roomGroup || !this.isDescendant(o, this.roomGroup)) {
          o.visible = v;
        }
      }
    });
    this.player.root.visible = true;
    this.aswin.root.visible = true;
    if (v && this.portal) this.portal.visible = this.stars.every(s => s.taken) || this.discovered.has('sg_chest');
  }

  private isDescendant(o: THREE.Object3D, ancestor: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = o;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parent;
    }
    return false;
  }

  /** Blow detection: mic analyser tick returns extinguished count. */
  async enableMicBlow(): Promise<boolean> {
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = this.renderer.getContext() ? new AudioContext() : null;
      if (!ctx) return false;
      const src = ctx.createMediaStreamSource(this.micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      this.micAnalyser = analyser;
      this.micActive = true;
      return true;
    } catch {
      return false;
    }
  }

  disableMic() {
    this.micActive = false;
    this.micStream?.getTracks().forEach(t => t.stop());
    this.micStream = null;
    this.micAnalyser = null;
  }

  /** Touch blow method: adds progress. */
  touchBlow(dt = 0.016) {
    if (this.phase !== 'candles') return;
    this.blowProgress += dt * 0.55;
    this.updateCandles();
  }

  getBlowProgress(): number { return this.blowProgress; }

  private micLevel(): number {
    if (!this.micAnalyser) return 0;
    const arr = new Uint8Array(this.micAnalyser.frequencyBinCount);
    this.micAnalyser.getByteFrequencyData(arr);
    let sum = 0;
    for (let i = 2; i < 60; i++) sum += arr[i];
    return sum / (58 * 255);
  }

  private updateCandles() {
    const target = Math.min(this.candleFlames.length, Math.floor(this.blowProgress * this.candleFlames.length) + (this.blowProgress > 0.05 ? 1 : 0));
    while (this.candlesExtinguished < target && this.candleFlames.length > 0) {
      const f = this.candleFlames[this.candlesExtinguished];
      f.visible = false;
      this.candlesExtinguished++;
      audio.blow();
    }
    if (this.candlesExtinguished >= this.candleFlames.length && this.candleFlames.length > 0) {
      this.candleFlames = []; // all out
      audio.reward();
      this.launchConfetti();
    }
  }

  candlesOut(): boolean { return this.candleFlames.length === 0 && this.candlesExtinguished > 0; }

  /** Cut the cake: separates slices. */
  cutCake() {
    if (!this.cakeGroup || this.sliceCut) return;
    this.sliceCut = true;
    audio.reward();
    // create 6 visible slice wedges that separate
    const slices = 6;
    for (let i = 0; i < slices; i++) {
      const a0 = (i / slices) * Math.PI * 2;
      const a1 = ((i + 1) / slices) * Math.PI * 2;
      const geo = new THREE.CylinderGeometry(2.0, 2.02, 1.0, 6, 1, false, a0, (a1 - a0));
      const wedge = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf2b8c8 : 0xe8c8e0, roughness: 0.55 }));
      wedge.position.y = 0.6;
      const g = new THREE.Group();
      g.add(wedge);
      g.userData.dir = new THREE.Vector3(Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2));
      this.cakeSlices.push(g);
      this.cakeGroup.add(g);
    }
    // hide original tiers
    this.cakeGroup.children.forEach((c, i) => {
      if (i < 6 && (c as THREE.Mesh).isMesh) (c as THREE.Mesh).visible = false;
    });
    setTimeout(() => this.launchConfetti(), 600);
  }

  cakeCutDone(): boolean { return this.sliceCut; }

  launchConfetti() {
    const N = 400;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pos[i * 3] = rand(-8, 8); pos[i * 3 + 1] = rand(6, 12); pos[i * 3 + 2] = rand(-10, 4);
      c.setHSL(rand(0, 1), 0.8, 0.6);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
    this.scene.add(pts);
    // animate falling via userData timer
    let life = 5;
    const fall = () => {
      life -= 0.016;
      const p = pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < N; i++) {
        let y = p.getY(i) - 0.035;
        if (y < 0.05) y = rand(7, 12);
        p.setY(i, y);
      }
      p.needsUpdate = true;
      if (life > 0) requestAnimationFrame(fall);
      else this.scene.remove(pts);
    };
    fall();
  }

  discover(id: string, message: string) {
    if (this.discovered.has(id)) return;
    this.discovered.add(id);
    audio.reward();
    this.cb.onDiscovery(id, message);
    if (this.stars.every(s => s.taken) && this.portal) {
      this.portal.visible = true;
    }
  }

  // ================= LOOP =================
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.paused) { this.renderer.render(this.scene, this.camera); return; }
    const t = this.clock.elapsedTime;
    const inRoom = !!this.roomGroup && this.roomGroup.visible;
    const floorH = (x: number, z: number) => inRoom ? 0 : (Math.sin(x * 0.08) * 0.6 + Math.cos(z * 0.07) * 0.5);

    // movement
    let x = 0, z = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.joystick.active) { x += this.joystick.x; z += this.joystick.y; }
    const mag = Math.min(1, Math.sqrt(x * x + z * z));
    const p = this.player.root;
    if (mag > 0.05) {
      const inv = 1 / Math.sqrt(x * x + z * z);
      x *= inv; z *= inv;
      const camF = new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
      const camR = new THREE.Vector3(camF.z, 0, -camF.x);
      const mv = new THREE.Vector3().addScaledVector(camF, -z).addScaledVector(camR, x).normalize();
      const spd = 3.2;
      const nx = p.position.x + mv.x * spd * dt;
      const nz = p.position.z + mv.z * spd * dt;
      const lim = inRoom ? 15 : 55;
      if (Math.hypot(nx, nz) < lim) {
        p.position.x = nx; p.position.z = nz;
        const targetYaw = Math.atan2(mv.x, mv.z);
        let diff = targetYaw - p.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.rotation.y += diff * Math.min(1, 12 * dt);
      }
      this.player.play(inRoom ? 'Walk' : 'Walk');
    } else {
      this.player.play(inRoom && (this.phase === 'candles' || this.phase === 'message') ? 'Idle' : 'Idle');
    }
    p.position.y = floorH(p.position.x, p.position.z);
    this.player.update(dt);

    // Aswin always beside her
    const a = this.aswin.root;
    if (this.aswin.loaded) {
      const target = new THREE.Vector3(p.position.x + Math.sin(p.rotation.y + 2.2) * 1.7, 0, p.position.z + Math.cos(p.rotation.y + 2.2) * 1.7);
      const d = Math.hypot(target.x - a.position.x, target.z - a.position.z);
      if (d > 1.6) {
        const dx = (target.x - a.position.x) / d, dz = (target.z - a.position.z) / d;
        const spd = d > 6 ? 5.2 : 2.6;
        a.position.x += dx * spd * dt;
        a.position.z += dz * spd * dt;
        const ty = Math.atan2(dx, dz);
        let diff = ty - a.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.rotation.y += diff * Math.min(1, 10 * dt);
        this.aswin.play(spd > 4 ? 'Run' : 'Walk');
      } else if (this.phase !== 'message' && this.phase !== 'cakecut') {
        this.aswin.play('Idle');
        this.aswin.lookAtSmooth(p.position.x, p.position.z, dt, 5);
      }
      a.position.y = floorH(a.position.x, a.position.z);
      this.aswin.update(dt);
    }

    // garden activities
    if (!inRoom) {
      for (const s of this.stars) {
        if (s.taken) continue;
        s.mesh.rotation.y += dt * 2;
        s.mesh.position.y = s.pos.y + Math.sin(t * 2) * 0.25;
        if (Math.hypot(p.position.x - s.pos.x, p.position.z - s.pos.z) < 1.8) {
          s.taken = true;
          s.mesh.visible = false;
          this.discover(s.id, ['A magical garden star!', 'Two more to find...', 'The garden glows brighter!'][Math.min(2, this.stars.filter(x => x.taken).length - 1)]);
        }
      }
      // chest discovery
      if (!this.discovered.has('sg_chest') && Math.hypot(p.position.x - this.chest.position.x, p.position.z - this.chest.position.z) < 2.2) {
        this.discover('sg_chest', 'You found the treasure chest and the golden key! The hidden birthday room is unlocked.');
        this.portal.visible = true;
      }
      // portal
      if (this.portal.visible && Math.hypot(p.position.x - this.portal.position.x, p.position.z - this.portal.position.z) < 2.6) {
        this.setPhase('birthdayroom');
      }
      // butterflies
      for (const b of this.butterflies) {
        const a2 = t * 0.5 + b.seed;
        b.sprite.position.set(
          b.center.x + Math.cos(a2) * b.radius,
          b.height + Math.sin(t * 1.3 + b.seed) * 0.6,
          b.center.y + Math.sin(a2 * 1.3) * b.radius * 0.7
        );
        b.sprite.quaternion.copy(this.camera.quaternion);
      }
      // fireflies
      const fp = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fp.count; i++) {
        const seed = this.fireflySeeds[i];
        fp.setY(i, fp.getY(i) + Math.sin(t * 1.2 + seed) * dt * 0.3);
        fp.setX(i, fp.getX(i) + Math.cos(t * 0.6 + seed) * dt * 0.22);
        fp.setZ(i, fp.getZ(i) + Math.sin(t * 0.8 + seed * 1.3) * dt * 0.22);
      }
      fp.needsUpdate = true;
    } else {
      // room ambience
      if (this.balloonGroup) {
        this.balloonGroup.children.forEach((b, i) => {
          b.position.y += Math.sin(t * 0.9 + i) * dt * 0.3;
          b.rotation.y += dt * 0.5;
        });
      }
      // candle flames flicker + mic blow
      if (this.phase === 'candles' && this.candleFlames.length > 0) {
        for (const f of this.candleFlames) {
          const s = 0.4 + Math.sin(t * 12 + f.position.x * 7) * 0.06;
          f.scale.set(s, s * 1.5, 1);
        }
        if (this.micActive) {
          const lvl = this.micLevel();
          if (lvl > 0.12) this.blowProgress += dt * (0.6 + lvl * 2.2);
          this.updateCandles();
        }
      }
      // slices spread apart slowly
      if (this.sliceCut && this.cakeGroup) {
        for (const s of this.cakeSlices) {
          const dir = s.userData.dir as THREE.Vector3;
          s.position.addScaledVector(dir, dt * 0.35);
          if (s.position.length() > 2.2) s.position.multiplyScalar(2.2 / s.position.length());
        }
      }
      if (this.confettiPts) {
        const cp = this.confettiPts.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < cp.count; i++) {
          cp.setY(i, cp.getY(i) + Math.sin(t * 0.7 + i) * dt * 0.15);
        }
        cp.needsUpdate = true;
      }
    }

    // camera
    const camTarget = new THREE.Vector3(p.position.x, p.position.y + 1.9, p.position.z);
    const cx = camTarget.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cz = camTarget.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const cy = camTarget.y + Math.sin(this.camPitch) * this.camDist + 0.4;
    this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, 7 * dt));
    this.camera.lookAt(camTarget);

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.disableMic();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
  }
}

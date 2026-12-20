// SISHNA WORLD — parametric semi-realistic human builder
// Builds a detailed 3D human from a HumanLook spec:
//   • modeled facial geometry (skull, jawline, chin, cheekbones, brow ridge,
//     nose with bridge/tip/wings/nostrils, lips with cupid's bow, philtrum,
//     ears, natural asymmetry)
//   • living eyes (eyeball + iris texture + corneal gloss + eyelids that blink
//     + eyelashes)
//   • canvas skin with pores/tone variation, cloth & hair strand textures
//   • seven hair styles, outfit kinds with fabric materials, hands with fingers
//   • procedural animation (Idle/Walk/Jog/Run/Jump/Fall/Dance/Talk/Cheer/
//     Samba/Wave/Sit) + facial expressions + auto-blink + talking
import * as THREE from 'three';
import {
  HumanLook, MakeupLook, AccessoryLook,
  PatternKind, FringeStyle, HairAcc, TopStyle, BotStyle, BlouseStyle, SareeDrape, FootwearKind,
  FaceShape, EyeShape, LidStyle, BrowShape, NoseShape, LipShape, ChinShape
} from './data/characters';

export type HumanAnim =
  | 'Idle' | 'Walk' | 'WalkBack' | 'Jog' | 'Run' | 'Jump' | 'Fall'
  | 'Dance' | 'Talk' | 'Cheer' | 'Samba' | 'Wave' | 'Sit';

export type ExpressionName =
  | 'neutral' | 'smile' | 'bigsmile' | 'laugh' | 'surprise'
  | 'curious' | 'confusion' | 'sad' | 'angry';

interface FaceTargets {
  browY: number; browArc: number; lidOpen: number; squint: number;
  mouthOpen: number; mouthCurve: number; cheek: number;
}

const EXPR: Record<ExpressionName, FaceTargets> = {
  neutral:  { browY: 0,    browArc: 0,    lidOpen: 1,    squint: 0,   mouthOpen: 0.02, mouthCurve: 0.04, cheek: 0 },
  smile:    { browY: 0.1,  browArc: 0.2,  lidOpen: 0.96, squint: 0.1, mouthOpen: 0.03, mouthCurve: 0.5,  cheek: 0.25 },
  bigsmile: { browY: 0.25, browArc: 0.4,  lidOpen: 0.9,  squint: 0.3, mouthOpen: 0.16, mouthCurve: 0.9,  cheek: 0.5 },
  laugh:    { browY: 0.3,  browArc: 0.5,  lidOpen: 0.62, squint: 0.55,mouthOpen: 0.55, mouthCurve: 0.9,  cheek: 0.6 },
  surprise: { browY: 0.8,  browArc: 0.7,  lidOpen: 1.25, squint: -0.2,mouthOpen: 0.6,  mouthCurve: 0.0,  cheek: 0 },
  curious:  { browY: 0.45, browArc: 0.45, lidOpen: 1.08, squint: 0,   mouthOpen: 0.06, mouthCurve: 0.15, cheek: 0.1 },
  confusion:{ browY: 0.3,  browArc: -0.4, lidOpen: 1.05, squint: 0,   mouthOpen: 0.05, mouthCurve: -0.3, cheek: 0 },
  sad:      { browY: -0.25,browArc: -0.55,lidOpen: 0.8,  squint: 0.15,mouthOpen: 0.05, mouthCurve: -0.7, cheek: 0 },
  angry:    { browY: -0.5, browArc: -0.7, lidOpen: 0.85, squint: 0.35,mouthOpen: 0.1,  mouthCurve: -0.8, cheek: 0.1 }
};

// ---------- shared texture / material caches ----------
const texCache = new Map<string, THREE.Texture>();
const matCache = new Map<string, THREE.Material>();

function canvasTex(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.Texture {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

function hex(n: number): string { return '#' + n.toString(16).padStart(6, '0'); }
function shade(n: number, f: number): number {
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * f));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * f));
  const b = Math.max(0, Math.min(255, (n & 255) * f));
  return (r << 16) | (g << 8) | b;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function skinTex(tone: number): THREE.Texture {
  return canvasTex(`skin${tone}`, 256, (g, s) => {
    g.fillStyle = hex(tone); g.fillRect(0, 0, s, s);
    // soft mottling
    for (let i = 0; i < 220; i++) {
      g.fillStyle = hex(shade(tone, rnd(0.93, 1.06)));
      g.globalAlpha = 0.05;
      const r = rnd(6, 26);
      g.beginPath(); g.arc(rnd(0, s), rnd(0, s), r, 0, 7); g.fill();
    }
    // pores
    g.globalAlpha = 0.09;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = hex(shade(tone, rnd(0.8, 0.9)));
      g.fillRect(rnd(0, s), rnd(0, s), 1.2, 1.2);
    }
    g.globalAlpha = 1;
  });
}

function skinBumpTex(tone: number): THREE.Texture {
  return canvasTex(`skinbump${tone}`, 256, (g, s) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    // pore-scale bumps
    for (let i = 0; i < 1300; i++) {
      const v = Math.floor(rnd(60, 200));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.globalAlpha = rnd(0.08, 0.2);
      g.beginPath(); g.arc(rnd(0, s), rnd(0, s), rnd(0.5, 1.6), 0, 7); g.fill();
    }
    // faint macro relief
    for (let i = 0; i < 80; i++) {
      const v = Math.floor(rnd(90, 175));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.globalAlpha = rnd(0.05, 0.12);
      g.beginPath(); g.arc(rnd(0, s), rnd(0, s), rnd(8, 26), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  });
}

function clothTex(color: number): THREE.Texture {
  return canvasTex(`cloth${color}`, 128, (g, s) => {
    g.fillStyle = hex(color); g.fillRect(0, 0, s, s);
    g.globalAlpha = 0.10;
    for (let i = -s; i < s * 2; i += 4) {
      g.strokeStyle = hex(shade(color, 0.86));
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
      g.strokeStyle = hex(shade(color, 1.12));
      g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + 2 + s, s); g.stroke();
    }
    g.globalAlpha = 0.07;
    for (let i = 0; i < 300; i++) { g.fillStyle = hex(shade(color, rnd(0.85, 1.1))); g.fillRect(rnd(0, s), rnd(0, s), 2, 2); }
    g.globalAlpha = 1;
  });
}

function hairTex(color: number): THREE.Texture {
  return canvasTex(`hair${color}`, 256, (g, s) => {
    g.fillStyle = hex(shade(color, 0.7)); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i++) {
      const x = rnd(0, s);
      g.strokeStyle = hex(shade(color, rnd(0.55, 1.35)));
      g.globalAlpha = rnd(0.25, 0.6);
      g.lineWidth = rnd(0.6, 1.8);
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + rnd(-8, 8), s * 0.33, x + rnd(-8, 8), s * 0.66, x + rnd(-14, 14), s);
      g.stroke();
    }
    // sheen band
    g.globalAlpha = 0.14;
    g.fillStyle = hex(shade(color, 1.9));
    g.beginPath(); g.ellipse(s * 0.5, s * 0.3, s * 0.45, s * 0.12, -0.3, 0, 7); g.fill();
    g.globalAlpha = 1;
  });
}

function irisTex(color: number): THREE.Texture {
  return canvasTex(`iris${color}`, 128, (g, s) => {
    const cx = s / 2;
    g.fillStyle = '#f4f0ee'; g.fillRect(0, 0, s, s);           // sclera
    // subtle sclera shading near corners
    g.globalAlpha = 0.12; g.fillStyle = '#d9c9c2';
    g.beginPath(); g.arc(s * 0.1, s * 0.5, s * 0.14, 0, 7); g.fill();
    g.beginPath(); g.arc(s * 0.9, s * 0.5, s * 0.14, 0, 7); g.fill();
    g.globalAlpha = 1;
    // iris
    const ir = s * 0.30;
    const grad = g.createRadialGradient(cx, cx, ir * 0.2, cx, cx, ir);
    grad.addColorStop(0, hex(shade(color, 0.55)));
    grad.addColorStop(0.55, hex(color));
    grad.addColorStop(0.85, hex(shade(color, 0.7)));
    grad.addColorStop(1, hex(shade(color, 0.35)));
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cx, ir, 0, 7); g.fill();
    // limbal ring
    g.lineWidth = ir * 0.16; g.strokeStyle = hex(shade(color, 0.3));
    g.beginPath(); g.arc(cx, cx, ir * 0.92, 0, 7); g.stroke();
    // radial fibers
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      g.strokeStyle = hex(shade(color, rnd(0.5, 1.3))); g.globalAlpha = 0.3; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * ir * 0.4, cx + Math.sin(a) * ir * 0.4);
      g.lineTo(cx + Math.cos(a) * ir * 0.85, cx + Math.sin(a) * ir * 0.85); g.stroke();
    }
    g.globalAlpha = 1;
    // pupil
    g.fillStyle = '#0a0a0c';
    g.beginPath(); g.arc(cx, cx, ir * 0.42, 0, 7); g.fill();
  });
}

// grayscale dot cluster used as alphaMap for beard stubble (green channel)
function stubbleTex(): THREE.Texture {
  const key = 'stubbleTex';
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 2800; i++) {
    const v = Math.floor(rnd(120, 255));
    g.globalAlpha = rnd(0.3, 0.8);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(rnd(0, 256), rnd(0, 256), 1.5, 1.5);
  }
  g.globalAlpha = 1;
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  texCache.set(key, t);
  return t;
}

function stdMat(key: string, make: () => THREE.Material): THREE.Material {
  let m = matCache.get(key);
  if (!m) { m = make(); matCache.set(key, m); }
  return m;
}

function skinMat(tone: number): THREE.MeshPhysicalMaterial {
  return stdMat(`skinm${tone}`, () => new THREE.MeshPhysicalMaterial({
    map: skinTex(tone), roughness: 0.52, metalness: 0.02,
    bumpMap: skinBumpTex(tone), bumpScale: 1.2,
    sheen: 0.42, sheenRoughness: 0.55, sheenColor: new THREE.Color(shade(tone, 1.12)),
    clearcoat: 0.05, clearcoatRoughness: 0.7,
    envMapIntensity: 0.55
  })) as THREE.MeshPhysicalMaterial;
}
function clothMat(color: number, rough = 0.8): THREE.MeshStandardMaterial {
  return stdMat(`clothm${color}_${rough}`, () => new THREE.MeshStandardMaterial({
    map: clothTex(color), roughness: rough, metalness: 0.0
  })) as THREE.MeshStandardMaterial;
}
function hairMat(color: number): THREE.MeshPhysicalMaterial {
  return stdMat(`hairm${color}`, () => new THREE.MeshPhysicalMaterial({
    map: hairTex(color), roughness: 0.5, metalness: 0.04,
    sheen: 0.45, sheenColor: new THREE.Color(shade(color, 2.4)), sheenRoughness: 0.4,
    clearcoat: 0.08, clearcoatRoughness: 0.6,
    envMapIntensity: 0.7
  })) as THREE.MeshPhysicalMaterial;
}
function eyeMat(color: number): THREE.MeshPhysicalMaterial {
  return stdMat(`eyem${color}`, () => new THREE.MeshPhysicalMaterial({
    map: irisTex(color), roughness: 0.25, metalness: 0.0,
    clearcoat: 0.7, clearcoatRoughness: 0.15,
    envMapIntensity: 1.0
  })) as THREE.MeshPhysicalMaterial;
}
function plainMat(color: number, rough = 0.6): THREE.MeshStandardMaterial {
  return stdMat(`plain${color}_${rough}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough })) as THREE.MeshStandardMaterial;
}

const SKIN_SH = { dark: 0x201410 };
const lipMat = () => stdMat('lipm', () => new THREE.MeshPhysicalMaterial({
  color: 0x8a4a42, roughness: 0.36, metalness: 0.0,
  clearcoat: 0.35, clearcoatRoughness: 0.35,
  sheen: 0.3, sheenColor: new THREE.Color(0xd98a7a), sheenRoughness: 0.4
})) as THREE.MeshPhysicalMaterial;
const toothMat = () => plainMat(0xf5f2ea, 0.3);
const corneaMat = () => stdMat('cornea', () => new THREE.MeshStandardMaterial({
  color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false
})) as THREE.MeshStandardMaterial;
const nailMat = () => plainMat(0xe8c9b0, 0.4);

// ---------- v2 customisation material helpers ----------
function clothTexEx(color: number, pattern: PatternKind, pc: number): THREE.Texture {
  const key = `clothex${color}_${pattern}_${pc}`;
  return canvasTex(key, 128, (g, s) => {
    g.fillStyle = hex(color);
    g.fillRect(0, 0, s, s);
    g.fillStyle = hex(pc);
    if (pattern === 'stripes') {
      for (let i = 0; i < 8; i++) g.fillRect(i * s / 8, 0, s / 24, s);
    } else if (pattern === 'checks') {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) g.fillRect(i * s / 8, j * s / 8, s / 8, s / 8);
    } else if (pattern === 'dots') {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc((i + 0.5) * s / 6, (j + 0.5) * s / 6, s / 26, 0, Math.PI * 2); g.fill(); }
    } else if (pattern === 'floral') {
      for (let i = 0; i < 7; i++) {
        const x = (i * 53 + 11) % s, y = (i * 37 + 23) % s;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          g.beginPath();
          g.ellipse(x + Math.cos(a) * s / 24, y + Math.sin(a) * s / 24, s / 28, s / 42, a, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = hex(shade(pc, 0.55));
        g.beginPath(); g.arc(x, y, s / 32, 0, Math.PI * 2); g.fill();
        g.fillStyle = hex(pc);
      }
    } else if (pattern === 'block') {
      g.globalAlpha = 0.5;
      for (let i = 0; i < 5; i++) g.fillRect((i * 47) % (s - s / 5), (i * 31) % (s - s / 5), s / 5, s / 5);
      g.globalAlpha = 1;
    }
  });
}

function clothMatEx(color: number, pattern: PatternKind, pc: number, rough = 0.8, sheen = 0): THREE.MeshPhysicalMaterial {
  const key = `clothexm${color}_${pattern}_${pc}_${rough}_${sheen}`;
  return stdMat(key, () => new THREE.MeshPhysicalMaterial({
    map: pattern === 'none' ? clothTex(color) : clothTexEx(color, pattern, pc),
    roughness: Math.max(0.24, rough - sheen * 0.5),
    metalness: sheen * 0.16,
    clearcoat: sheen * 0.55, clearcoatRoughness: 0.45,
    envMapIntensity: 0.6 + sheen * 0.4
  })) as THREE.MeshPhysicalMaterial;
}

function lipMatEx(color: number, gloss: number): THREE.MeshPhysicalMaterial {
  return stdMat(`lipmx${color}_${gloss}`, () => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.34 - gloss * 0.24, metalness: 0.0,
    clearcoat: 0.3 + gloss * 0.7, clearcoatRoughness: 0.18,
    sheen: 0.25, sheenColor: new THREE.Color(shade(color, 1.4)), sheenRoughness: 0.4
  })) as THREE.MeshPhysicalMaterial;
}

function skinMatEx(tone: number, finish: MakeupLook['finish']): THREE.MeshPhysicalMaterial {
  if (!finish || finish === 'none' || finish === 'natural') return skinMat(tone);
  const matte = finish === 'matte';
  return stdMat(`skinmx${tone}_${finish}`, () => new THREE.MeshPhysicalMaterial({
    map: skinTex(tone), roughness: matte ? 0.9 : 0.34, metalness: 0.02,
    bumpMap: skinBumpTex(tone), bumpScale: 1.2,
    sheen: matte ? 0.1 : 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(shade(tone, 1.12)),
    clearcoat: matte ? 0.0 : 0.42, clearcoatRoughness: 0.5,
    envMapIntensity: matte ? 0.4 : 0.75
  })) as THREE.MeshPhysicalMaterial;
}

function goldMat(color: number, rough = 0.28): THREE.MeshStandardMaterial {
  return stdMat(`goldm${color}_${rough}`, () => new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: 0.85, envMapIntensity: 1.0
  })) as THREE.MeshStandardMaterial;
}

// ---------- geometry helpers ----------
function capsule(r: number, len: number, seg = 6): THREE.CapsuleGeometry {
  return new THREE.CapsuleGeometry(r, len, seg, seg * 2);
}
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = false;
  return m;
}

// ---------- the Human ----------
export class Human {
  root = new THREE.Group();
  height: number;
  look: HumanLook;

  // rig groups
  hips!: THREE.Group; spine!: THREE.Group; chest!: THREE.Group;
  neck!: THREE.Group; head!: THREE.Group;
  upperArmL!: THREE.Group; foreArmL!: THREE.Group; handL!: THREE.Group;
  upperArmR!: THREE.Group; foreArmR!: THREE.Group; handR!: THREE.Group;
  thighL!: THREE.Group; shinL!: THREE.Group; footL!: THREE.Group;
  thighR!: THREE.Group; shinR!: THREE.Group; footR!: THREE.Group;

  // face rig
  private browL!: THREE.Group; private browR!: THREE.Group;
  private lidUL!: THREE.Group; private lidUR!: THREE.Group;
  private lidLL!: THREE.Group; private lidLR!: THREE.Group;
  private eyeL!: THREE.Group; private eyeR!: THREE.Group;
  private mouthUpper!: THREE.Group; private mouthLower!: THREE.Group;
  private mouthLine!: THREE.Mesh; private headCore!: THREE.Mesh;
  private eyesFront!: THREE.Group;
  // anchors shared with the accessory builder
  private headScale = 0.1;   // skull radius (head-local units)
  private eyeScaleF = 1;     // eye width factor (glasses fit)
  private eyeSpaceAbs = 0.06;
  private build = 1;         // body breadth used for accessory sizing

  private state: HumanAnim = 'Idle';
  private prevState: HumanAnim = 'Idle';
  private phase = 0;
  private t = 0;
  private blinkTimer = rnd(1.5, 4);
  private blinkT = 0;          // 0 open, 1 closed
  private talking = false;
  private talkT = 0;
  private expr: ExpressionName = 'neutral';
  private cur: FaceTargets = { ...EXPR.neutral };
  private tgt: FaceTargets = { ...EXPR.neutral };
  private disposed = false;
  private updateable: THREE.Object3D[] = [];

  constructor(look: HumanLook) {
    this.look = look;
    this.height = look.height;
    this.buildBody();
    // Normalize: whatever the limb-stack constants produce, scale uniformly so
    // the character stands exactly `look.height` tall (feet on y=0).
    const bbox = new THREE.Box3().setFromObject(this.root);
    const built = bbox.max.y - bbox.min.y;
    if (built > 0.01) this.root.scale.setScalar(look.height / built);
  }

  // ================= construction =================
  private buildBody() {
    const L = this.look;
    const h = L.height;
    const child = L.age === 'child';
    const senior = L.age === 'senior' || L.age === 'middle';
    const HR = h * (child ? 0.148 : 0.128) / 2 * 1.0;          // skull radius
    const legLenF = 1 + ((L.legLen ?? 0.5) - 0.5) * 0.12;      // body slider: leg proportion
    const legLen = h * (child ? 0.45 : 0.47) * legLenF;
    const hipY = legLen;
    const torsoLen = h * 0.30 - HR * 0.6;
    const shoulderY = hipY + torsoLen;
    const neckY = shoulderY + 0.02;
    const headY = neckY + HR * 1.05;
    const B = L.build;
    this.build = B;
    const waistF = 1 + ((L.waist ?? 0.5) - 0.5) * 0.22;
    const hipF = 1 + ((L.hipW ?? 0.5) - 0.5) * 0.28;
    const shoulderF = 1 + ((L.shoulderW ?? 0.5) - 0.5) * 0.24;
    const armF = 1 + ((L.armSize ?? 0.5) - 0.5) * 0.34;

    const mk = L.mk || {};
    const skin = skinMatEx(L.skin, mk.finish);
    const hairM = hairMat(L.hairColor);
    const topM = clothMat(L.top);
    const botM = clothMat(L.bottom);
    const shoeM = plainMat(L.footwear ?? 0x5a4632, 0.55);

    // ----- garment plan (v2 modular system) -----
    const kind = L.outfit;
    const isSaree = kind === 'saree';
    const isDress = kind === 'frock' || kind === 'dressParty' || kind === 'dressMaxi'
      || kind === 'anarkali' || kind === 'salwar' || kind === 'churidar';
    const isSkirt = kind.startsWith('skirt');
    const topStyle: TopStyle | undefined = L.topStyle;
    const blouseColor = L.blouseColor ?? L.top;
    const blouseM = clothMat(blouseColor);
    const pattern = L.pattern ?? 'none';
    const pc = L.patternColor ?? shade(L.bottom, 1.6);
    const sheen = L.sareeSheen ?? 0;
    const sareeM = clothMatEx(L.bottom, pattern, pc, 0.85, sheen);

    // which arm/upper-body material per part
    const defaultSleeve: TopStyle = isSaree ? (L.blouseStyle === 'full' ? 'full' : L.blouseStyle === 'half' ? 'half' : L.blouseStyle === 'cap' ? 'short' : 'sleeveless')
      : kind === 'tshirt' || kind === 'cropTop' || kind === 'tank' ? 'short'
      : kind === 'blouse' ? 'short'
      : 'full';
    const sleeve: TopStyle = topStyle ?? defaultSleeve;
    const cropBare = kind === 'cropTop' || (topStyle === 'crop');
    const upperM = isSaree ? blouseM : topM;

    // ----- hips / spine / chest -----
    this.hips = new THREE.Group(); this.hips.position.y = hipY;
    this.root.add(this.hips);
    const hipGeo = capsule(0.105 * B * hipF, 0.06, 5);
    const hipMat = isSaree ? clothMat(shade(L.bottom, 0.92)) : botM;
    const hipMesh = mesh(hipGeo, hipMat); hipMesh.position.y = 0; this.hips.add(hipMesh);

    this.spine = new THREE.Group(); this.hips.add(this.spine);
    const abdomenM = isSaree ? skin : (cropBare ? skin : upperM);
    const abdomen = mesh(capsule(0.093 * B * waistF, torsoLen * 0.35, 6), abdomenM);
    abdomen.position.y = torsoLen * 0.30; this.spine.add(abdomen);
    abdomen.scale.set(1, 1, 0.85);

    this.chest = new THREE.Group(); this.spine.add(this.chest);
    const chestMesh = mesh(capsule(0.100 * B, torsoLen * 0.42, 6), upperM);
    chestMesh.position.y = torsoLen * 0.68; this.chest.add(chestMesh);
    chestMesh.scale.set(1.06, 1, 0.88);
    // shoulders bar
    const shoulderBar = mesh(capsule(0.052 * B, 0.20 * B * shoulderF, 5), upperM);
    shoulderBar.rotation.z = Math.PI / 2;
    shoulderBar.position.y = torsoLen * 0.92;
    this.chest.add(shoulderBar);
    if (child) chestMesh.scale.set(0.92, 1, 0.92);

    // neck
    this.neck = new THREE.Group(); this.neck.position.y = torsoLen * 0.98 + 0.02;
    this.chest.add(this.neck);
    const neckMesh = mesh(capsule(0.036 * B, 0.05, 5), skin);
    neckMesh.position.y = 0.03; this.neck.add(neckMesh);

    // collar / hood per outfit
    if (kind === 'kurta' || kind === 'kurti' || kind === 'shirt' || kind === 'salwar' || kind === 'churidar' || kind === 'anarkali') {
      const collar = mesh(new THREE.TorusGeometry(0.048 * B, 0.012, 5, 14), upperM);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.075; this.neck.add(collar);
    }
    if (kind === 'hoodie') {
      const hood = mesh(new THREE.SphereGeometry(HR * 0.72, 10, 8, Math.PI * 0.75, Math.PI * 1.5, 0, Math.PI * 0.55), clothMat(L.top, 0.9));
      hood.position.set(0, 0.05, -0.06); hood.rotation.x = 0.5; this.neck.add(hood);
    }
    // blazer lapels
    if (kind === 'blazer') {
      for (const s of [1, -1]) {
        const lap = mesh(new THREE.BoxGeometry(0.032, torsoLen * 0.3, 0.012), clothMat(shade(L.top, 0.82)));
        lap.position.set(s * 0.042, torsoLen * 0.55, 0.075);
        lap.rotation.z = s * 0.14;
        this.chest.add(lap);
      }
    }
    // shirt button placket
    if (kind === 'shirt' || topStyle === 'shirt') {
      for (let i = 0; i < 4; i++) {
        const btn = mesh(new THREE.SphereGeometry(0.008, 6, 5), plainMat(0xf2f2ee, 0.35));
        btn.position.set(0, torsoLen * (0.78 - i * 0.13), 0.086);
        this.chest.add(btn);
      }
    }
    // tank straps
    if (kind === 'tank' || sleeve === 'sleeveless') {
      for (const s of [1, -1]) {
        const strap = mesh(capsule(0.011, 0.07, 4), upperM);
        strap.position.set(s * 0.052 * shoulderF, torsoLen * 0.9, 0.052);
        strap.rotation.z = s * 0.22;
        this.chest.add(strap);
      }
    }

    // ----- head -----
    this.head = new THREE.Group(); this.head.position.y = 0.075;
    this.neck.add(this.head);
    this.buildHead(HR, child);

    // ----- arms -----
    const armR = 0.036 * B * armF;
    const makeArm = (side: 1 | -1) => {
      const upper = new THREE.Group();
      upper.position.set(side * 0.115 * B * shoulderF, torsoLen * 0.88, 0);
      this.chest.add(upper);
      const upperCovered = sleeve !== 'sleeveless';
      const upperMesh = mesh(capsule(armR, torsoLen * 0.42, 5), upperCovered ? upperM : skin);
      upperMesh.position.y = -(torsoLen * 0.42) / 2 - armR * 0.4;
      upper.add(upperMesh);
      // deltoid roundness at the shoulder
      const delt = mesh(new THREE.SphereGeometry(0.044 * B * armF, 8, 6), upperCovered ? upperM : skin);
      delt.position.y = -armR * 0.35;
      upper.add(delt);
      if (sleeve === 'short') { // short sleeve
        const sl = mesh(capsule(armR * 1.28, 0.05, 5), upperM);
        sl.position.y = -0.04; upper.add(sl);
      } else if (sleeve === 'half') { // half sleeve to below the elbow
        const sl = mesh(capsule(armR * 1.22, torsoLen * 0.24, 5), upperM);
        sl.position.y = -(torsoLen * 0.42) * 0.38; upper.add(sl);
      }
      const fore = new THREE.Group();
      fore.position.y = -(torsoLen * 0.42) - armR * 0.6;
      upper.add(fore);
      const foreCovered = sleeve === 'full' || sleeve === 'shirt' || sleeve === 'blouse';
      const foreMesh = mesh(capsule(armR * 0.86, torsoLen * 0.36, 5), foreCovered ? upperM : skin);
      foreMesh.position.y = -(torsoLen * 0.36) / 2 - armR * 0.3;
      fore.add(foreMesh);
      const hand = new THREE.Group();
      hand.position.y = -(torsoLen * 0.36) - armR * 0.5;
      fore.add(hand);
      this.buildHand(hand, skin, side);
      return { upper, fore, hand };
    };
    const aR = makeArm(1), aL = makeArm(-1);
    this.upperArmR = aR.upper; this.foreArmR = aR.fore; this.handR = aR.hand;
    this.upperArmL = aL.upper; this.foreArmL = aL.fore; this.handL = aL.hand;

    // kurta / kurti skirt over hips (bottom style may override)
    const bot: BotStyle = L.botStyle ?? (kind === 'kurta' || kind === 'kurti' || isSaree || isDress || isSkirt ? 'none' : 'pants');
    if (kind === 'kurta' || kind === 'kurti') {
      if (bot === 'none' || bot === 'pants') {
        const skirtLen = kind === 'kurta' ? legLen * 0.55 : legLen * 0.42;
        const skirt = mesh(new THREE.CylinderGeometry(0.105 * B, 0.15 * B, skirtLen, 12, 1, true), clothMat(L.top, 0.85));
        skirt.position.y = -skirtLen / 2 + 0.05;
        (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        this.hips.add(skirt);
      }
    }

    // ----- saree drape v2: blouse + petticoat + patterned drape skirt with
    // woven border + pallu (nivi / gujarati / bengali styles) -----
    if (isSaree) {
      const border = L.sareeBorder ?? 0xc9a227;
      const borderW = 0.06 + (L.sareeBorderW ?? 0.4) * 0.1;   // fraction of skirt height
      const sareeLen = legLen * 0.98;
      // border-textured canvas: body colour with a contrasting band at the hem
      const palluC = L.sareePallu ?? border;
      const drapeTex = canvasTex(`saree${L.bottom}_${border}_${borderW}_${pattern}_${pc}_${sheen}`, 256, (g, s) => {
        g.fillStyle = hex(L.bottom);
        g.fillRect(0, 0, s, s);
        if (pattern !== 'none') {
          const t = clothTexEx(L.bottom, pattern, pc);
          g.drawImage(t.image as CanvasImageSource, 0, 0, s, s * 0.82);
        }
        // woven zari border at the hem
        g.fillStyle = hex(border);
        g.fillRect(0, s * (1 - borderW), s, s * borderW);
        g.fillStyle = hex(shade(border, 1.35));
        g.fillRect(0, s * (1 - borderW), s, s * 0.012);
        g.fillRect(0, s - s * 0.012, s, s * 0.012);
      });
      const drapeM = stdMat(`sareem${L.bottom}_${border}_${borderW}_${pattern}_${pc}_${sheen}`, () => new THREE.MeshPhysicalMaterial({
        map: drapeTex, roughness: Math.max(0.26, 0.85 - sheen * 0.5), metalness: sheen * 0.16,
        clearcoat: sheen * 0.5, clearcoatRoughness: 0.5, side: THREE.DoubleSide
      })) as THREE.MeshPhysicalMaterial;
      // pleats fan at the front (nivi drape)
      if ((L.sareeDrape ?? 'nivi') !== 'gujarati') {
        const fan = mesh(new THREE.CylinderGeometry(0.115 * B * hipF, 0.145 * B * hipF, sareeLen * 0.92, 10, 1, true, Math.PI * 1.62, Math.PI * 0.36), drapeM);
        fan.position.set(0.03, -sareeLen / 2 + 0.02, 0.05);
        this.hips.add(fan);
      }
      const drape = mesh(new THREE.CylinderGeometry(0.128 * B * hipF, 0.16 * B * hipF, sareeLen, 14, 1, true), drapeM);
      drape.position.y = -sareeLen / 2 + 0.02;
      this.hips.add(drape);
      // petticoat peek at the ankle
      const petti = mesh(new THREE.CylinderGeometry(0.1 * B, 0.115 * B, 0.08, 10, 1, true), plainMat(shade(L.bottom, 0.6), 0.9));
      petti.position.y = -sareeLen + 0.05;
      this.hips.add(petti);
      // pallu — diagonal band over the shoulder, colour + border edge
      const palluM = clothMatEx(palluC, pattern, pc, 0.85, sheen);
      const drape2 = L.sareeDrape ?? 'nivi';
      if (drape2 !== 'bengali') {
        const pallu = mesh(new THREE.BoxGeometry(0.075, torsoLen * 0.95, 0.014), palluM);
        const sx = drape2 === 'gujarati' ? 1 : -1;
        pallu.position.set(sx * 0.07 * B, -torsoLen * 0.16, 0.062 * B);
        pallu.rotation.z = sx * 0.2;
        this.chest.add(pallu);
        // pallu over the shoulder edge
        const over = mesh(new THREE.BoxGeometry(0.075, 0.14, 0.014), palluM);
        over.position.set(sx * 0.105 * B, torsoLen * 0.78, -0.01);
        over.rotation.z = sx * 0.9;
        this.chest.add(over);
      } else {
        for (const sx of [1, -1] as const) {
          const pallu = mesh(new THREE.BoxGeometry(0.07, torsoLen * 0.9, 0.013), palluM);
          pallu.position.set(sx * 0.072 * B, -torsoLen * 0.14, 0.06 * B);
          pallu.rotation.z = sx * 0.18;
          this.chest.add(pallu);
        }
      }
      // waist knot (tuck point)
      const knot = mesh(new THREE.SphereGeometry(0.026 * B, 8, 6), drapeM);
      knot.position.set(drape2 === 'gujarati' ? 0.08 : -0.08, -0.01, 0.09);
      this.hips.add(knot);
    }

    // ----- skirt-kind garments (skirtMini … skirtALine) + skirt botStyle -----
    const skirtSpec = (() => {
      switch (kind) {
        case 'skirtMini': return { len: legLen * 0.28, flare: 0.22, pleats: 0 };
        case 'skirtKnee': return { len: legLen * 0.55, flare: 0.3, pleats: 0 };
        case 'skirtLong': return { len: legLen * 0.88, flare: 0.34, pleats: 0 };
        case 'skirtMaxi': return { len: legLen * 0.99, flare: 0.38, pleats: 0 };
        case 'skirtPleated': return { len: legLen * 0.52, flare: 0.44, pleats: 1 };
        case 'skirtALine': return { len: legLen * 0.6, flare: 0.52, pleats: 0 };
        default: return null;
      }
    })();
    if (isSkirt && skirtSpec) {
      const sl = skirtSpec.len * (0.8 + (L.skirtLen ?? 0.5) * 0.4);
      const fl = skirtSpec.flare * (0.7 + (L.skirtFlare ?? 0.5) * 0.6);
      const radTop = 0.105 * B * hipF;
      const radBot = radTop * (1 + fl);
      const skirt = mesh(new THREE.CylinderGeometry(radTop, radBot, sl, 20, 1, true), clothMatEx(L.bottom, pattern, pc, 0.85, 0));
      skirt.position.y = -sl / 2 + 0.03;
      (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      if (skirtSpec.pleats > 0 || (L.skirtPleats ?? 0) > 0.4) {
        // pleats: pinch alternate radial segments inward at the hem
        const p = skirt.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const t = (0.5 - y / sl);      // 0 top → 1 hem
          if (t < 0.25) continue;
          const v = new THREE.Vector3(p.getX(i), y, p.getZ(i));
          const a = Math.atan2(v.z, v.x);
          const pinch = 1 - 0.13 * t * (0.5 + 0.5 * Math.sin(a * 12));
          p.setXYZ(i, v.x * pinch, y, v.z * pinch);
        }
        skirt.geometry.computeVertexNormals();
      }
      this.hips.add(skirt);
    }

    // ----- dress kinds: fitted top + attached flare skirt + legs per kind -----
    if (isDress) {
      const dressM = clothMatEx(L.top, pattern, pc, 0.85, 0);
      const flare = 0.3 + (L.dressFlare ?? 0.5) * 0.5;
      let dLen = legLen * 0.6, fTop = 0.105 * B * hipF, topAt = -dLen * 0.35;
      if (kind === 'frock') { dLen = legLen * 0.58; }
      if (kind === 'dressParty') { dLen = legLen * 0.5; fTop = 0.098 * B * hipF; }
      if (kind === 'dressMaxi') { dLen = legLen * 0.98; }
      if (kind === 'anarkali') { dLen = legLen * 0.96; topAt = -dLen * 0.18; }
      if (kind === 'salwar' || kind === 'churidar') { dLen = legLen * 0.62; }
      const skirt = mesh(new THREE.CylinderGeometry(fTop, fTop * (1 + flare * 0.8), dLen, 16, 1, true), dressM);
      skirt.position.y = topAt - dLen / 2 + 0.02;
      (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      this.hips.add(skirt);
      // anarkali: flare starts under the bust — add a bodice seam
      if (kind === 'anarkali') {
        const seam = mesh(new THREE.TorusGeometry(0.104 * B, 0.008, 5, 16), dressM);
        seam.rotation.x = Math.PI / 2;
        seam.position.y = -dLen * 0.1;
        this.hips.add(seam);
      }
      // dupatta band for salwar/anarkali
      if (kind === 'salwar' || kind === 'anarkali') {
        const dup = mesh(new THREE.BoxGeometry(0.05, torsoLen * 0.9, 0.012), clothMatEx(L.bottom, 'none', pc, 0.9, 0));
        dup.position.set(-0.075 * B, -torsoLen * 0.12, 0.065 * B);
        dup.rotation.z = 0.16;
        this.chest.add(dup);
      }
    }

    // ----- legs -----
    const legR = 0.055 * B * (0.94 + hipF * 0.06);
    const makeLeg = (side: 1 | -1) => {
      const thigh = new THREE.Group();
      thigh.position.set(side * 0.062 * B * hipF, -0.02, 0);
      this.hips.add(thigh);
      const thighM = (() => {
        if (isSaree) return skin;                                   // saree exposes the legs above the petticoat line
        if (isDress) return kind === 'salwar' ? clothMat(L.bottom) : (kind === 'churidar' ? clothMat(L.bottom, 0.6) : skin);
        if (isSkirt) return skin;
        if (bot === 'shorts' || bot === 'skirt' || bot === 'palazzo') return skin;
        return botM;
      })();
      const thighMesh = mesh(capsule(legR, legLen * 0.42, 6), thighM);
      thighMesh.position.y = -(legLen * 0.42) / 2 - legR * 0.3;
      thigh.add(thighMesh);
      const shin = new THREE.Group();
      shin.position.y = -(legLen * 0.42) - legR * 0.4;
      thigh.add(shin);
      const shinM = (() => {
        if (isSaree) return skin;
        if (isDress) return kind === 'frock' || kind === 'dressParty' || kind === 'dressMaxi' ? skin : clothMat(L.bottom, 0.6);
        if (isSkirt) return skin;
        if (bot === 'shorts' || bot === 'skirt' || bot === 'palazzo') return skin;
        return botM;
      })();
      const shinMesh = mesh(capsule(legR * 0.82, legLen * 0.4, 6), shinM);
      shinMesh.position.y = -(legLen * 0.4) / 2 - legR * 0.25;
      shin.add(shinMesh);
      // calf bulge (upper back of the shin)
      const calf = mesh(new THREE.SphereGeometry(legR * 0.7, 8, 6), shinM);
      calf.position.set(0, -(legLen * 0.4) * 0.2, -legR * 0.5);
      shin.add(calf);
      const foot = new THREE.Group();
      foot.position.y = -(legLen * 0.4) - legR * 0.35;
      shin.add(foot);
      this.buildFootwear(foot, legR, shoeM, skin);
      return { thigh, shin, foot };
    };
    const lR = makeLeg(1), lL = makeLeg(-1);
    this.thighR = lR.thigh; this.shinR = lR.shin; this.footR = lR.foot;
    this.thighL = lL.thigh; this.shinL = lL.shin; this.footL = lL.foot;

    // senior posture: slight forward stoop
    if (senior && L.age === 'senior') this.spine.rotation.x = 0.06;

    // ----- accessories (attach after the rig exists) -----
    this.buildAccessories();
  }

  // ================= footwear v2 =================
  private buildFootwear(foot: THREE.Group, legR: number, shoeM: THREE.Material, skinM: THREE.Material) {
    const L = this.look;
    const kind: FootwearKind = L.footwearKind ?? 'shoes';
    const c = L.footwear ?? 0x5a4632;
    if (kind === 'sandals' || kind === 'flats') {
      const sole = mesh(new THREE.BoxGeometry(legR * 1.6, kind === 'flats' ? 0.022 : 0.014, 0.19), plainMat(c, 0.6));
      sole.position.set(0, kind === 'flats' ? -0.03 : -0.033, 0.05);
      foot.add(sole);
      if (kind === 'sandals') {
        for (const s of [1, -1]) {
          const strap = mesh(new THREE.BoxGeometry(legR * 0.5, 0.012, 0.03), plainMat(shade(c, 1.3), 0.6));
          strap.position.set(s * legR * 0.34, -0.014, 0.06);
          strap.rotation.z = s * 0.4;
          foot.add(strap);
        }
        const toe = mesh(new THREE.BoxGeometry(legR * 1.3, 0.012, 0.026), plainMat(shade(c, 1.3), 0.6));
        toe.position.set(0, -0.014, 0.13);
        foot.add(toe);
      }
      return;
    }
    if (kind === 'heels') {
      const hh = 0.03 + (L.heelH ?? 0.5) * 0.05;
      const sole = mesh(new THREE.BoxGeometry(legR * 1.5, 0.02, 0.185), plainMat(c, 0.35));
      sole.position.set(0, -0.026 + hh * 0.5, 0.058);
      foot.add(sole);
      const heel = mesh(new THREE.CylinderGeometry(0.008, 0.012, hh, 6), plainMat(shade(c, 0.8), 0.3));
      heel.position.set(0, -0.026, -0.015);
      foot.add(heel);
      const strap = mesh(new THREE.BoxGeometry(legR * 1.3, 0.012, 0.024), plainMat(shade(c, 1.2), 0.5));
      strap.position.set(0, 0.012 + hh * 0.35, 0.06);
      foot.add(strap);
      return;
    }
    if (kind === 'sneakers') {
      const shoe = mesh(capsule(legR * 0.85, 0.085, 5), plainMat(c, 0.75));
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.008, 0.05);
      foot.add(shoe);
      const sole = mesh(new THREE.BoxGeometry(legR * 1.8, 0.032, 0.21), plainMat(0xf2f2f2, 0.85));
      sole.position.set(0, -0.036, 0.055);
      foot.add(sole);
      const swoosh = mesh(new THREE.BoxGeometry(0.012, 0.014, 0.1), plainMat(shade(c, 2.2), 0.5));
      swoosh.position.set(legR * 0.5, -0.01, 0.05);
      swoosh.rotation.y = 0.3;
      foot.add(swoosh);
      return;
    }
    if (kind === 'juttis') { // traditional pointed Punjabi juttis
      const shoe = mesh(capsule(legR * 0.75, 0.085, 5), plainMat(c, 0.5));
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.012, 0.04);
      foot.add(shoe);
      const tip = mesh(new THREE.ConeGeometry(legR * 0.34, 0.05, 6), plainMat(shade(c, 1.25), 0.45));
      tip.rotation.x = Math.PI / 2 - 0.35;
      tip.position.set(0, -0.016, 0.115);
      foot.add(tip);
      const trim = mesh(new THREE.TorusGeometry(legR * 0.62, 0.008, 5, 12), goldMat(0xc9a227));
      trim.rotation.x = Math.PI / 2;
      trim.position.set(0, -0.004, 0.005);
      foot.add(trim);
      return;
    }
    if (kind === 'boots') {
      const shoe = mesh(capsule(legR * 0.8, 0.085, 5), plainMat(c, 0.6));
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.01, 0.048);
      foot.add(shoe);
      const shaft = mesh(capsule(legR * 0.92, legR * 2.4, 5), plainMat(c, 0.7));
      shaft.position.y = legR * 1.1;
      foot.add(shaft);
      return;
    }
    // default: closed shoes
    const shoe = mesh(capsule(legR * 0.75, 0.085, 5), shoeM);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.012, 0.046);
    foot.add(shoe);
    const sole = mesh(new THREE.BoxGeometry(legR * 1.7, 0.02, 0.2), plainMat(shade(c, 0.5), 0.7));
    sole.position.set(0, -0.035, 0.05);
    foot.add(sole);
    // toe cap definition
    const toeCap = mesh(new THREE.SphereGeometry(legR * 0.62, 8, 6), shoeM);
    toeCap.scale.set(1, 0.62, 1.15);
    toeCap.position.set(0, -0.014, 0.105);
    foot.add(toeCap);
    void skinM;
  }

  private buildHand(hand: THREE.Group, skin: THREE.Material, side: 1 | -1) {
    const palm = mesh(new THREE.BoxGeometry(0.052, 0.062, 0.024), skin);
    palm.position.y = -0.031; hand.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = mesh(capsule(0.0072, 0.038, 4), skin);
      f.position.set(-0.019 + i * 0.0128, -0.078, 0);
      f.rotation.x = 0.24; // gentle natural curl
      hand.add(f);
    }
    const thumb = mesh(capsule(0.008, 0.028, 4), skin);
    thumb.position.set(side * 0.028, -0.045, 0.008);
    thumb.rotation.z = side * 0.7;
    hand.add(thumb);
  }

  // ================= head & face =================
  private buildHead(HR: number, child: boolean) {
    const L = this.look;
    const skin = skinMatEx(L.skin, L.mk?.finish);
    const hairM = hairMat(L.hairColor);
    const browM = plainMat(L.browColor ?? L.hairColor, 0.6);
    const jaw = L.jaw ?? 0.4, cheeks = L.cheeks ?? 0.5, browR = L.browRidge ?? 0.3;
    const faceShape: FaceShape = L.faceShape ?? 'oval';

    // skull with modeled features
    const geo = new THREE.SphereGeometry(HR, 48, 36);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const n = new THREE.Vector3();
    // per-face-shape sculpting factors (subtle — identity stays intact)
    const fx = faceShape === 'round' ? 1.045 : faceShape === 'square' ? 1.03 : faceShape === 'diamond' ? 0.99 : faceShape === 'heart' ? 1.0 : 1.0;
    const fz = faceShape === 'long' ? 1.035 : 1.0;
    const taperJaw = faceShape === 'square' ? 0.45 : faceShape === 'round' ? 0.6 : faceShape === 'heart' ? 1.3 : faceShape === 'diamond' ? 1.15 : 1.0;
    const taperCheek = faceShape === 'diamond' ? 1.35 : faceShape === 'square' ? 0.8 : 1.0;
    for (let i = 0; i < pos.count; i++) {
      n.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      let m = 1;
      // cranium taller (kept subtle so the head does not read as a dome)
      if (n.y > 0) m *= 1 + 0.10 * Math.pow(n.y, 1.4);
      // forehead prominence (upper front)
      const foreDir = [0.0, 0.52, 0.85];
      const dotF = n.x * foreDir[0] + n.y * foreDir[1] + n.z * foreDir[2];
      if (dotF > 0.97) m += (L.forehead ?? 0.4) * 0.035 * Math.pow((dotF - 0.97) / 0.03, 1.3);
      // jaw taper (narrow lower sides)
      if (n.y < 0) {
        m *= 1 - jaw * 0.16 * taperJaw * (-n.y) * Math.pow(Math.abs(n.x), 1.5);
        // chin bump (bottom-front)
        const chinS = (L.chinSize ?? 0.5);
        const chinShape: ChinShape = L.chinShape ?? 'round';
        const chinW = chinShape === 'square' ? 1.5 : chinShape === 'pointed' ? 0.55 : 1.0;
        const chinP = chinShape === 'pointed' ? 1.6 : 1.0;
        if (n.z > 0) m += 0.05 * chinS * 1.6 * chinP * Math.pow(-n.y, 2) * Math.pow(n.z, 2) * (0.6 + jaw);
        // jawline corner
        m += jaw * 0.02 * chinW * Math.pow(Math.abs(n.x), 3) * (-n.y);
      }
      // cheekbones
      const cheekDir = [0.62, -0.04, 0.78];
      const dotC = (n.x * cheekDir[0] + n.y * cheekDir[1] + n.z * cheekDir[2]) / 1.0;
      if (dotC > 0.965) m += cheeks * taperCheek * 0.06 * Math.pow((dotC - 0.965) / 0.035, 1.5);
      // lower-cheek fullness (soft roundness below the cheekbone)
      const fullDir = [0.5, -0.42, 0.76];
      const dotFu = n.x * fullDir[0] + n.y * fullDir[1] + n.z * fullDir[2];
      if (dotFu > 0.968) m += (L.cheekFull ?? 0.4) * 0.05 * Math.pow((dotFu - 0.968) / 0.032, 1.4);
      // brow ridge
      const browDir = [0.24, 0.30, 0.92];
      const dotB = (n.x * browDir[0] + n.y * browDir[1] + n.z * browDir[2]) / 1.0;
      if (dotB > 0.975) m += browR * 0.028 * Math.pow((dotB - 0.975) / 0.025, 1.2);
      // eye sockets (gentle inward)
      const socketDir = [0.34, 0.16, 0.93];
      const dotS = (n.x * socketDir[0] + n.y * socketDir[1] + n.z * socketDir[2]) / 1.0;
      if (dotS > 0.985) m -= 0.024;
      // temple flattening
      if (Math.abs(n.x) > 0.85 && n.y > 0.1) m *= 0.985;
      // occipital flattening (back of skull)
      if (n.z < -0.55 && Math.abs(n.y) < 0.6) m *= 1 - 0.025 * Math.min(1, (-n.z - 0.55) / 0.45);
      // natural asymmetry
      m *= 1 + 0.006 * Math.sin(n.y * 9 + 1.3);
      const wF = 1 + ((L.headWidth ?? 0.5) - 0.5) * 0.14;
      const hF = 1 + ((L.headHeight ?? 0.5) - 0.5) * 0.12;
      pos.setXYZ(i, n.x * HR * m * fx * wF, n.y * HR * m * 1.06 * hF, n.z * HR * m * 1.04 * fz);
    }
    geo.computeVertexNormals();
    this.headCore = mesh(geo, skin);
    this.head.add(this.headCore);

    const faceZ = HR * 1.0;
    // share face anchors with the accessory builder (glasses / earrings)
    this.headScale = HR;
    const eyeY = HR * 0.02;
    const eyeSize = 0.5 + (L.eyeSize ?? 0.55) * 0.6;          // 0.5..1.1
    const eyeSpace = 0.30 + (L.eyeSpace ?? 0.5) * 0.16;       // fraction of HR
    const eyeSpaceF = 1 + ((L.browSpacing ?? 0.5) - 0.5) * 0.12;
    const eyeTilt = L.eyeTilt ?? 0;
    const eyeShape: EyeShape = L.eyeShape ?? 'almond';
    const eyeW = (0.86 + (L.eyeWidth ?? 0.5) * 0.28) * (eyeShape === 'round' ? 0.94 : eyeShape === 'upturned' ? 0.9 : 1);
    const eyeH = (0.86 + (L.eyeHeight ?? 0.5) * 0.28) * (eyeShape === 'round' ? 1.16 : eyeShape === 'monolid' ? 0.82 : eyeShape === 'hooded' ? 0.88 : eyeShape === 'downturned' ? 0.92 : 1);
    const shapeTilt = eyeShape === 'upturned' ? 0.085 : eyeShape === 'downturned' ? -0.07 : 0;
    const noseW = 0.6 + (L.noseW ?? 0.5) * 0.8;
    const noseL = 0.7 + (L.noseL ?? 0.5) * 0.7;
    const lipsFull = 0.5 + (L.lipsFull ?? 0.5) * 0.9;
    const lashes = 0.4 + (L.lashes ?? 0.5) + (L.mk?.mascara ?? 0) * 0.7;

    this.eyesFront = new THREE.Group();
    this.head.add(this.eyesFront);

    // ----- eyes (shape-driven lids + makeup layers) -----
    const mk = L.mk || {};
    const shadowM = mk.eyeshadow ? new THREE.MeshStandardMaterial({
      color: mk.eyeshadow, transparent: true, opacity: 0.22 + (mk.eyeshadowI ?? 0.5) * 0.5,
      roughness: 0.8, depthWrite: false
    }) : null;
    const linerCol = 0x140b08;
    const linerW = mk.eyeliner === 'bold' ? 2.1 : mk.eyeliner === 'winged' ? 1.7 : mk.eyeliner === 'thin' ? 1.3 : 1.0;

    const makeEye = (side: 1 | -1) => {
      const g = new THREE.Group();
      g.position.set(side * eyeSpace * HR * eyeSpaceF, eyeY, faceZ * 0.98);
      g.rotation.z = side * (eyeTilt * 0.18 + shapeTilt);
      this.eyesFront.add(g);
      // eyeball (clearcoat gives the natural corneal gloss — no overlay shell)
      const ball = mesh(new THREE.SphereGeometry(HR * 0.132 * eyeSize, 18, 14), eyeMat(L.eyeColor ?? 0x4a2c14));
      ball.castShadow = false;
      ball.scale.set(eyeW, eyeH, 1);
      ball.rotation.y = -Math.PI / 2 - side * 0.12;  // iris (u=0.5) faces +Z with slight convergence
      ball.position.z = -HR * 0.012;
      g.add(ball);
      // upper lid
      const lidU = new THREE.Group();
      const lidPhi = eyeShape === 'monolid' || eyeShape === 'hooded' ? Math.PI * 0.42 : Math.PI * 0.34;
      const lidUMesh = mesh(new THREE.SphereGeometry(HR * 0.15 * eyeSize, 14, 10, Math.PI * 0.25, Math.PI * 0.5, 0, lidPhi), skin);
      lidUMesh.castShadow = false;
      lidUMesh.scale.set(eyeW, eyeH, 1);
      lidU.add(lidUMesh);
      // eyeshadow hugs the moving lid so it stays put while blinking
      if (shadowM) {
        const sh = mesh(new THREE.SphereGeometry(HR * 0.165 * eyeSize, 14, 8, Math.PI * 0.28, Math.PI * 0.44, 0, Math.PI * 0.30), shadowM);
        sh.castShadow = false;
        sh.scale.set(eyeW, eyeH, 0.9);
        sh.position.z = -HR * 0.004;
        lidU.add(sh);
      }
      // lash line defines the eye opening (hugs the eyeball's upper rim)
      const lashLine = mesh(new THREE.TorusGeometry(HR * 0.14 * eyeSize, HR * 0.0075 * (0.5 + lashes) * linerW, 4, 14, Math.PI * 1.0), plainMat(linerCol, 0.5));
      lashLine.castShadow = false;
      lashLine.position.set(0, 0, HR * 0.01 * eyeSize);
      lashLine.rotation.x = 0.35;
      lashLine.scale.set(eyeW, eyeH, 1);
      lidU.add(lashLine);
      // winged eyeliner flick at the outer corner
      if (mk.eyeliner === 'winged' || mk.eyeliner === 'bold') {
        const wing = mesh(new THREE.ConeGeometry(HR * 0.011 * linerW, HR * 0.05 * linerW, 4), plainMat(linerCol, 0.5));
        wing.castShadow = false;
        wing.position.set(-side * HR * 0.128 * eyeSize * eyeW, HR * 0.035 * eyeSize * eyeH, HR * 0.02);
        wing.rotation.z = side * 1.9;
        wing.rotation.x = 0.3;
        lidU.add(wing);
      }
      g.add(lidU);
      // lower lid
      const lidL = new THREE.Group();
      const lidLMesh = mesh(new THREE.SphereGeometry(HR * 0.148 * eyeSize, 14, 8, Math.PI * 0.3, Math.PI * 0.4, Math.PI * 0.78, Math.PI * 0.16), skin);
      lidLMesh.castShadow = false;
      lidLMesh.scale.set(eyeW, eyeH, 1);
      lidL.add(lidLMesh);
      g.add(lidL);
      // kajal — soft dark waterline under the lower lid
      if ((mk.kajal ?? 0) > 0.05) {
        const kajal = mesh(new THREE.TorusGeometry(HR * 0.128 * eyeSize, HR * 0.006, 4, 12, Math.PI * 0.9), new THREE.MeshBasicMaterial({
          color: 0x100a08, transparent: true, opacity: 0.25 + mk.kajal! * 0.65, depthWrite: false
        }));
        kajal.castShadow = false;
        kajal.position.set(0, -HR * 0.012 * eyeSize, HR * 0.012);
        kajal.rotation.x = Math.PI - 0.5;
        kajal.rotation.z = Math.PI;
        kajal.scale.set(eyeW, eyeH, 1);
        g.add(kajal);
      }
      // hooded lid fold (crease line above the lid)
      if (L.lidStyle === 'double' || L.lidStyle === 'hooded' || eyeShape === 'hooded') {
        const crease = mesh(new THREE.TorusGeometry(HR * 0.155 * eyeSize, HR * 0.004, 4, 12, Math.PI * 0.8), skin);
        crease.castShadow = false;
        crease.position.y = HR * 0.045 * eyeSize;
        crease.rotation.x = 0.35;
        crease.rotation.z = Math.PI * 0.1;
        crease.scale.set(eyeW, eyeH, 1);
        lidU.add(crease);
      }
      // eyelashes (tiny cones along upper lid edge)
      const lashCount = (mk.mascara ?? 0) > 0.4 ? 9 : 7;
      for (let i = 0; i < lashCount; i++) {
        const lash = mesh(new THREE.ConeGeometry(HR * 0.006, HR * 0.05 * lashes, 4), plainMat(SKIN_SH.dark, 0.5));
        lash.castShadow = false;
        const a = Math.PI * (0.30 + i * 0.055);
        lash.position.set(Math.cos(a) * HR * 0.15 * eyeSize * eyeW * -side, Math.sin(a) * HR * 0.15 * eyeSize * eyeH, HR * 0.05);
        lash.rotation.z = side * 1.35;
        lash.rotation.x = 0.5;
        lidU.add(lash);
      }
      return { g, lidU, lidL };
    };
    const eR = makeEye(1), eL = makeEye(-1);
    this.eyeR = eR.g; this.lidUR = eR.lidU; this.lidLR = eR.lidL;
    this.eyeL = eL.g; this.lidUL = eL.lidU; this.lidLL = eL.lidL;
    this.eyeScaleF = eyeW;
    this.eyeSpaceAbs = eyeSpace * HR * eyeSpaceF;

    // ----- eyebrows (shape library + thickness/length/spacing) -----
    const browShape: BrowShape = L.browShape ?? 'natural';
    const browTh = (L.browThickness ?? 0.4);
    const browLenF = (0.85 + (L.browLength ?? 0.5) * 0.5) * (browShape === 'straight' ? 1.15 : browShape === 'thin' ? 0.95 : 1);
    const tube = HR * 0.011 * (0.55 + browTh * (browShape === 'thick' ? 1.7 : browShape === 'thin' ? 0.7 : browShape === 'defined' ? 1.35 : browShape === 'soft' ? 1.0 : 1.1));
    const arcLen = browShape === 'straight' ? Math.PI * 0.4 : browShape === 'arched' ? Math.PI * 0.62 : browShape === 'rounded' ? Math.PI * 0.7 : Math.PI * 0.55;
    const arcSquash = browShape === 'straight' ? 0.24 : browShape === 'arched' ? 0.72 : browShape === 'rounded' ? 0.8 : browShape === 'soft' ? 0.5 : browShape === 'defined' ? 0.6 : 0.55;
    const arcRot = browShape === 'straight' ? Math.PI * 0.30 : browShape === 'arched' ? Math.PI * 0.19 : Math.PI * 0.225;
    const makeBrow = (side: 1 | -1) => {
      const g = new THREE.Group();
      g.position.set(side * eyeSpace * HR * 1.06 * eyeSpaceF, eyeY + HR * (0.20 + (L.browsUp ?? 0.5) * 0.05), faceZ * 0.99);
      this.eyesFront.add(g);
      const arc = mesh(new THREE.TorusGeometry(HR * 0.13 * browLenF, tube, 5, 14, arcLen), browM);
      arc.castShadow = false;
      arc.rotation.z = arcRot;   // center the arc crest at the TOP of the circle
      arc.rotation.y = side * -0.3;
      arc.scale.set(1.35, arcSquash, 0.6);
      g.add(arc);
      return g;
    };
    this.browR = makeBrow(1); this.browL = makeBrow(-1);
    if ((mk.browMakeup ?? 0) > 0.1) {
      for (const b of [this.browL, this.browR]) b.scale.y = 1 + mk.browMakeup! * 0.35;
    }

    // ----- nose (shape library + bridge/tip/nostril sliders) -----
    const noseShape: NoseShape = L.noseShape ?? 'straight';
    const noseWx = noseW * (noseShape === 'wide' ? 1.22 : noseShape === 'narrow' ? 0.8 : 1);
    const noseLx = noseL * (noseShape === 'button' ? 0.82 : noseShape === 'aquiline' ? 1.08 : 1);
    const nose = new THREE.Group();
    nose.position.set(0, eyeY - HR * 0.16, faceZ);
    this.head.add(nose);
    const bridgeR = HR * 0.045 * noseWx * (0.8 + (L.noseBridge ?? 0.5) * 0.5);
    const bridge = mesh(capsule(bridgeR, HR * 0.22 * noseLx, 5), skin);
    bridge.rotation.x = 0.28;
    bridge.position.set(0, HR * 0.075 * noseLx, HR * 0.02);
    nose.add(bridge);
    if (noseShape === 'aquiline') { // aquiline hump on the bridge
      const hump = mesh(new THREE.SphereGeometry(bridgeR * 1.15, 8, 6), skin);
      hump.position.set(0, HR * 0.10 * noseLx, HR * 0.045 * noseLx);
      nose.add(hump);
    }
    const tipS = (0.9 + (L.noseTip ?? 0.5) * 0.35) * (noseShape === 'button' ? 1.2 : 1);
    const tip = mesh(new THREE.SphereGeometry(HR * 0.055 * noseWx * tipS, 10, 8), skin);
    tip.position.set(0, -HR * 0.045 * noseLx, HR * 0.032 * noseLx * (0.9 + (L.noseTip ?? 0.5) * 0.3));
    nose.add(tip);
    const nostrilF = 0.8 + (L.nostrilW ?? 0.5) * 0.5;
    for (const s of [1, -1]) {
      const wing = mesh(new THREE.SphereGeometry(HR * 0.032 * noseWx * nostrilF, 8, 6), skin);
      wing.position.set(s * HR * 0.055 * noseWx * nostrilF, -HR * 0.055 * noseLx, HR * 0.008);
      nose.add(wing);
      const nostril = mesh(new THREE.SphereGeometry(HR * 0.014, 6, 5), plainMat(0x3a221a, 0.8));
      nostril.position.set(s * HR * 0.042 * noseWx * nostrilF, -HR * 0.062 * noseLx, HR * 0.022);
      nostril.scale.set(1, 0.6, 0.8);
      nose.add(nostril);
    }

    // ----- mouth (lip shapes + lipstick/gloss) -----
    const mouthY = eyeY - HR * 0.40;
    const mouthZ = faceZ * 0.98;
    const lipShape: LipShape = L.lipShape ?? 'heart';
    const lipW = (0.9 + (L.lipWidth ?? 0.5) * 0.3) * (lipShape === 'wide' ? 1.22 : lipShape === 'thin' ? 0.9 : 1);
    const upF = (0.6 + (L.lipUpper ?? 0.5) * 0.6) * (lipShape === 'full' ? 1.12 : lipShape === 'thin' ? 0.78 : lipShape === 'bow' ? 1.1 : 1);
    const loF = (0.6 + (L.lipLower ?? 0.5) * 0.6) * (lipShape === 'full' ? 1.2 : lipShape === 'heart' ? 1.05 : lipShape === 'thin' ? 0.72 : 1);
    const lipC = mk.lipColor ?? (L.lipColorV ?? 0x8a4a42);
    const lipM = mk.lipColor || mk.lipGloss || L.lipColorV ? lipMatEx(lipC, mk.lipGloss ?? 0) : lipMat();
    this.mouthUpper = new THREE.Group();
    this.mouthUpper.position.set(0, mouthY + HR * 0.02, mouthZ);
    this.head.add(this.mouthUpper);
    const upLip = mesh(new THREE.SphereGeometry(HR * 0.085 * (0.7 + lipsFull * 0.4), 12, 8), lipM);
    upLip.scale.set(lipW, 0.34 * (0.6 + lipsFull * 0.5) * upF, 0.55);
    upLip.position.z = HR * 0.012;
    this.mouthUpper.add(upLip);
    // cupid's bow
    const bowS = lipShape === 'bow' || lipShape === 'heart' ? 1.2 : 1.0;
    for (const s of [1, -1]) {
      const bow = mesh(new THREE.SphereGeometry(HR * 0.022 * bowS, 8, 6), lipM);
      bow.scale.set(1.2, 0.8, 0.7);
      bow.position.set(s * HR * 0.045 * lipW, HR * 0.02, HR * 0.03);
      this.mouthUpper.add(bow);
    }
    this.mouthLower = new THREE.Group();
    this.mouthLower.position.set(0, mouthY - HR * 0.035, mouthZ);
    this.head.add(this.mouthLower);
    const loLip = mesh(new THREE.SphereGeometry(HR * 0.08 * (0.7 + lipsFull * 0.5), 12, 8), lipM);
    loLip.scale.set(lipW, 0.42 * (0.6 + lipsFull * 0.6) * loF, 0.6);
    loLip.position.z = HR * 0.012;
    this.mouthLower.add(loLip);
    // mouth line
    this.mouthLine = mesh(new THREE.BoxGeometry(HR * 0.24, HR * 0.008, HR * 0.02), plainMat(0x5a2a24, 0.6));
    this.mouthLine.castShadow = false;
    this.mouthLine.position.set(0, mouthY - HR * 0.008, mouthZ + HR * 0.02);
    this.head.add(this.mouthLine);
    // philtrum
    const philtrum = mesh(capsule(HR * 0.008, HR * 0.05, 4), skin);
    philtrum.position.set(0, mouthY + HR * 0.075, mouthZ + HR * 0.008);
    philtrum.castShadow = false;
    this.head.add(philtrum);
    // mouth interior (visible when open/laugh)
    const mouthIn = mesh(new THREE.SphereGeometry(HR * 0.07, 8, 6), plainMat(0x2a1414, 0.9));
    mouthIn.scale.set(1.3, 0.5, 0.4);
    mouthIn.position.set(0, mouthY - HR * 0.01, mouthZ - HR * 0.02);
    mouthIn.castShadow = false;
    mouthIn.visible = false;
    this.head.add(mouthIn);
    (this as unknown as { mouthIn: THREE.Mesh }).mouthIn = mouthIn;

    // ----- beard / mustache / stubble -----
    this.buildBeard(HR, mouthY, faceZ);

    // ----- ears (size / position controls) -----
    const earF = 0.7 + (L.earSize ?? 0.4) * 0.7;
    const earOff = (L.earPos ?? 0) * HR * 0.08;
    for (const s of [1, -1]) {
      const ear = mesh(new THREE.SphereGeometry(HR * 0.19 * earF, 10, 8), skin);
      ear.scale.set(0.45, 1, 0.75);
      ear.position.set(s * HR * 1.0, eyeY - HR * 0.02 + earOff, -HR * 0.02);
      ear.rotation.y = s * 0.15;
      this.head.add(ear);
      const helix = mesh(new THREE.TorusGeometry(HR * 0.12 * earF, HR * 0.02 * earF, 5, 10), skin);
      helix.position.set(s * HR * 1.02, eyeY - HR * 0.02 + earOff, -HR * 0.02);
      helix.rotation.y = Math.PI / 2 + s * 0.12;
      helix.scale.set(1, 0.9, 0.7);
      this.head.add(helix);
    }

    // ----- beauty spot (mole) -----
    if (L.mole) {
      const mole = mesh(new THREE.SphereGeometry(HR * 0.012, 6, 5), plainMat(0x2e1c14, 0.7));
      mole.castShadow = false;
      mole.position.set(HR * 0.38, mouthY + HR * 0.10, faceZ * 1.0);
      this.head.add(mole);
    }

    // ----- makeup layer (blush / highlighter / bindi — eyes & lips above) -----
    this.buildMakeup(HR, eyeY, mouthY, faceZ);

    // ----- hair -----
    this.buildHair(HR, hairM, child);
  }

  // ================= makeup (blush, highlighter, bindi) =================
  private buildMakeup(HR: number, eyeY: number, mouthY: number, faceZ: number) {
    const L = this.look;
    const mk = L.mk || {};
    // blush — soft translucent discs on the cheeks
    if ((mk.blushI ?? 0) > 0.05 && mk.blush) {
      const m = new THREE.MeshBasicMaterial({ color: mk.blush, transparent: true, opacity: 0.10 + mk.blushI * 0.3, depthWrite: false });
      for (const s of [1, -1]) {
        const disc = mesh(new THREE.SphereGeometry(HR * 0.16, 10, 8), m);
        disc.castShadow = false;
        disc.scale.set(1.25, 0.85, 0.35);
        disc.position.set(s * HR * 0.6, mouthY + HR * 0.26, faceZ * 0.9);
        disc.rotation.y = s * 0.5;
        disc.rotation.z = s * -0.15;
        this.head.add(disc);
      }
    }
    // highlighter — subtle light strips on the cheekbone tops + nose bridge
    if ((mk.highlight ?? 0) > 0.1) {
      const m = new THREE.MeshBasicMaterial({ color: 0xfff2e0, transparent: true, opacity: 0.1 + mk.highlight * 0.22, depthWrite: false });
      for (const s of [1, -1]) {
        const strip = mesh(new THREE.SphereGeometry(HR * 0.055, 8, 6), m);
        strip.castShadow = false;
        strip.scale.set(1.6, 0.5, 0.3);
        strip.position.set(s * HR * 0.52, mouthY + HR * 0.33, faceZ * 0.92);
        strip.rotation.z = s * -0.3;
        this.head.add(strip);
      }
      const nose = mesh(new THREE.SphereGeometry(HR * 0.018, 6, 5), m);
      nose.castShadow = false;
      nose.scale.set(0.6, 3.2, 0.4);
      nose.position.set(0, mouthY + HR * 0.45, faceZ * 1.02);
      this.head.add(nose);
    }
    // bindi
    if (mk.bindi && mk.bindi !== 'none') {
      const r = mk.bindi === 'small' ? 0.012 : mk.bindi === 'traditional' ? 0.026 : 0.018;
      const bindi = mesh(new THREE.CylinderGeometry(HR * r, HR * r, HR * 0.004, 10), plainMat(mk.bindiColor ?? 0xa4243a, 0.4));
      bindi.castShadow = false;
      bindi.rotation.x = Math.PI / 2 - 0.12;
      bindi.position.set(0, eyeY + HR * 0.40, faceZ * 1.0);
      this.head.add(bindi);
      if (mk.bindi === 'traditional') { // little dot accent above
        const dot = mesh(new THREE.SphereGeometry(HR * 0.006, 6, 5), plainMat(mk.bindiColor ?? 0xa4243a, 0.4));
        dot.castShadow = false;
        dot.position.set(0, eyeY + HR * 0.455, faceZ * 0.995);
        this.head.add(dot);
      }
    }
  }

  // ================= accessories (jewellery, glasses, bag) =================
  private buildAccessories() {
    const L = this.look;
    const A = L.acc || {};
    if (A.earrings && A.earrings !== 'none') {
      const c = A.earringColor ?? 0xc9a227;
      const m = goldMat(c);
      const earF = 0.7 + (L.earSize ?? 0.4) * 0.7;
      const earOff = (L.earPos ?? 0) * this.headScale * 0.08;
      const makeEarring = (side: 1 | -1) => {
        const g = new THREE.Group();
        g.position.set(side * this.headScale * 1.0, this.headScale * -0.02 + earOff, -this.headScale * 0.02);
        this.head.add(g);
        const lobY = -this.headScale * 0.16 * earF;
        if (A.earrings === 'studs') {
          const s = mesh(new THREE.SphereGeometry(this.headScale * 0.022, 6, 5), m);
          s.position.y = lobY; g.add(s);
        } else if (A.earrings === 'hoops') {
          const h = mesh(new THREE.TorusGeometry(this.headScale * 0.05, this.headScale * 0.008, 5, 12), m);
          h.position.y = lobY - this.headScale * 0.05;
          g.add(h);
        } else if (A.earrings === 'jhumka') { // traditional bell dome + fringe
          const dome = mesh(new THREE.SphereGeometry(this.headScale * 0.038, 8, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), m);
          dome.position.y = lobY - this.headScale * 0.055;
          g.add(dome);
          const link = mesh(new THREE.TorusGeometry(this.headScale * 0.014, this.headScale * 0.004, 4, 8), m);
          link.position.y = lobY - this.headScale * 0.012;
          g.add(link);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const bead = mesh(new THREE.SphereGeometry(this.headScale * 0.007, 4, 4), m);
            bead.position.set(Math.cos(a) * this.headScale * 0.036, lobY - this.headScale * 0.095, Math.sin(a) * this.headScale * 0.036);
            g.add(bead);
          }
        } else if (A.earrings === 'drops') {
          const link = mesh(new THREE.TorusGeometry(this.headScale * 0.012, this.headScale * 0.003, 4, 8), m);
          link.position.y = lobY - this.headScale * 0.014;
          g.add(link);
          const drop = mesh(new THREE.SphereGeometry(this.headScale * 0.02, 8, 6), m);
          drop.scale.set(1, 1.35, 1);
          drop.position.y = lobY - this.headScale * 0.045;
          g.add(drop);
        } else if (A.earrings === 'chandbali') { // crescent moon
          const cres = mesh(new THREE.TorusGeometry(this.headScale * 0.055, this.headScale * 0.011, 5, 14, Math.PI * 1.15), m);
          cres.position.y = lobY - this.headScale * 0.07;
          cres.rotation.z = Math.PI * -0.075;
          g.add(cres);
          const stud = mesh(new THREE.SphereGeometry(this.headScale * 0.018, 6, 5), m);
          stud.position.y = lobY;
          g.add(stud);
        }
        return g;
      };
      makeEarring(1); makeEarring(-1);
    }
    if (A.necklace && A.necklace !== 'none') {
      const c = A.necklaceColor ?? 0xc9a227;
      const m = goldMat(c);
      const R = 0.052 * this.build;
      if (A.necklace === 'choker') {
        const ch = mesh(new THREE.TorusGeometry(R * 0.9, 0.008, 6, 18), m);
        ch.rotation.x = Math.PI / 2 - 0.25;
        ch.position.y = 0.058;
        this.neck.add(ch);
      } else {
        const chain = mesh(new THREE.TorusGeometry(R, 0.005, 5, 18, Math.PI * 1.2), m);
        chain.rotation.x = Math.PI / 2 + 0.35;
        chain.rotation.z = Math.PI / 2;
        chain.position.set(0, -0.05, 0.02);
        this.chest.add(chain);
        if (A.necklace === 'pendant' || A.necklace === 'temple') {
          const p = mesh(new THREE.SphereGeometry(0.016, 8, 6), m);
          p.scale.set(1, 1.2, 0.55);
          p.position.set(0, -0.115, 0.062);
          this.chest.add(p);
          if (A.necklace === 'temple') {
            const g2 = mesh(new THREE.TorusGeometry(0.024, 0.005, 5, 12), m);
            g2.position.set(0, -0.09, 0.055);
            g2.rotation.x = Math.PI / 2;
            this.chest.add(g2);
          }
        } else if (A.necklace === 'beads') {
          for (let i = 0; i < 7; i++) {
            const a = Math.PI * (0.4 + i * 0.36 / 6 * 2);
            const b = mesh(new THREE.SphereGeometry(0.009, 6, 5), m);
            b.position.set(Math.cos(a) * R * 0.92, -0.05 - Math.sin(a) * R * 0.9, 0.03);
            this.chest.add(b);
          }
        } else if (A.necklace === 'layered') {
          for (const [ry, rr] of [[-0.045, R], [-0.075, R * 1.12], [-0.1, R * 1.2]]) {
            const lay = mesh(new THREE.TorusGeometry(rr, 0.004, 5, 18, Math.PI * 1.15), m);
            lay.rotation.x = Math.PI / 2 + 0.4;
            lay.rotation.z = Math.PI / 2;
            lay.position.set(0, ry, 0.025);
            this.chest.add(lay);
          }
        }
      }
    }
    if (A.bangles && A.bangles !== 'none') {
      const c = A.bangleColor ?? 0xc9a227;
      const m = goldMat(c);
      const armR = 0.036 * this.build * (1 + ((L.armSize ?? 0.5) - 0.5) * 0.34);
      const addBangles = (fore: THREE.Group, count: number, wide: boolean) => {
        for (let i = 0; i < count; i++) {
          const b = mesh(new THREE.TorusGeometry(armR * (wide ? 1.15 : 1.05), wide ? 0.012 : 0.006, 5, 14), m);
          b.rotation.x = Math.PI / 2;
          b.position.y = -armR * (0.5 + i * 0.16);
          fore.add(b);
        }
      };
      if (A.bangles === 'single') addBangles(this.foreArmR, 1, false);
      else if (A.bangles === 'pair') { addBangles(this.foreArmR, 1, false); addBangles(this.foreArmL, 1, false); }
      else if (A.bangles === 'stack') { addBangles(this.foreArmL, 4, false); addBangles(this.foreArmR, 2, false); }
      else if (A.bangles === 'kada') { addBangles(this.foreArmL, 1, true); addBangles(this.foreArmR, 1, true); }
    }
    if (A.bracelet && A.bracelet !== 'none') {
      const armR = 0.036 * this.build * (1 + ((L.armSize ?? 0.5) - 0.5) * 0.34);
      const c = A.bracelet === 'thread' ? 0xc94a5a : A.bracelet === 'cuff' ? 0xc0c4cc : 0xc9a227;
      const m = A.bracelet === 'cuff' ? goldMat(c, 0.4) : goldMat(c);
      const b = mesh(new THREE.TorusGeometry(armR * 1.05, A.bracelet === 'cuff' ? 0.011 : 0.005, 5, 14), m);
      b.rotation.x = Math.PI / 2;
      b.position.y = -armR * 0.4;
      this.foreArmR.add(b);
      if (A.bracelet === 'charm') {
        const ch = mesh(new THREE.SphereGeometry(0.007, 5, 4), m);
        ch.position.set(0.012, -armR * 0.47, 0.006);
        this.foreArmR.add(ch);
      }
    }
    if (A.watch && A.watch !== 'none') {
      const armR = 0.036 * this.build * (1 + ((L.armSize ?? 0.5) - 0.5) * 0.34);
      const c = A.watch === 'sport' ? 0x2a2a2e : 0xc9a227;
      const band = mesh(new THREE.TorusGeometry(armR * 1.1, 0.007, 5, 14), plainMat(c, 0.5));
      band.rotation.x = Math.PI / 2;
      band.position.y = -armR * 0.35;
      this.foreArmL.add(band);
      const face = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), plainMat(A.watch === 'sport' ? 0x1a1a1a : 0xd8d4c8, 0.3));
      face.rotation.z = Math.PI / 2;
      face.position.set(0, -armR * 0.35, -armR * 1.02);
      this.foreArmL.add(face);
    }
    if (A.ring && A.ring !== 'none') {
      const m = goldMat(A.ring === 'diamond' ? 0xd8d8e0 : 0xc9a227);
      for (const hand of [this.handL, this.handR]) {
        const r = mesh(new THREE.TorusGeometry(0.009, 0.003, 4, 10), m);
        r.rotation.x = Math.PI / 2;
        r.position.set(0.006, -0.052, 0);
        hand.add(r);
        if (A.ring !== 'gold') {
          const gem = mesh(new THREE.SphereGeometry(0.005, 6, 5), m);
          gem.position.set(0.006, -0.052, 0.01);
          hand.add(gem);
        }
      }
    }
    if (A.glasses && A.glasses !== 'none') {
      const m = plainMat(0x22262c, 0.35);
      const HRs = this.headScale;
      const rimR = HRs * (A.glasses === 'square' ? 0.115 : 0.105) * this.eyeScaleF;
      const makeRim = (side: 1 | -1) => {
        const g = new THREE.Group();
        g.position.set(side * this.eyeSpaceAbs * 1.02, this.headScale * 0.02, this.headScale * 0.96);
        this.head.add(g);
        if (A.glasses === 'square') {
          const rim = mesh(new THREE.BoxGeometry(rimR * 1.8, rimR * 1.4, HRs * 0.02), m);
          rim.position.z = HRs * 0.02;
          g.add(rim);
        } else if (A.glasses === 'aviator') {
          const rim = mesh(new THREE.SphereGeometry(rimR, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), m);
          rim.position.z = HRs * 0.02;
          g.add(rim);
        } else {
          const rim = mesh(new THREE.TorusGeometry(rimR, HRs * 0.009, 5, 16), m);
          rim.position.z = HRs * 0.02;
          g.add(rim);
        }
        const lens = mesh(new THREE.CircleGeometry(rimR * 0.94, 16), corneaMat());
        lens.position.z = HRs * 0.018;
        g.add(lens);
        return g;
      };
      makeRim(1); makeRim(-1);
      const bridge = mesh(new THREE.BoxGeometry(this.eyeSpaceAbs * 0.7, HRs * 0.012, HRs * 0.014), m);
      bridge.position.set(0, this.headScale * 0.02, this.headScale * 0.99);
      this.head.add(bridge);
    }
    if (A.bag && A.bag !== 'none') {
      const c = A.bag === 'tote' ? 0x8a5a3a : 0x2a2a30;
      const bag = mesh(new THREE.BoxGeometry(A.bag === 'tote' ? 0.075 : 0.055, A.bag === 'tote' ? 0.09 : 0.07, 0.03), plainMat(c, 0.7));
      bag.position.set(-0.105 * this.build - 0.02, -0.05, 0.02);
      this.hips.add(bag);
      const flap = mesh(new THREE.BoxGeometry(A.bag === 'tote' ? 0.077 : 0.057, 0.035, 0.032), plainMat(shade(c, 0.8), 0.7));
      flap.position.set(bag.position.x, bag.position.y + (A.bag === 'tote' ? 0.045 : 0.032), 0.02);
      this.hips.add(flap);
    }
  }

  private buildHair(HR: number, hairM: THREE.Material, _child: boolean) {
    const L = this.look;
    // The skull mesh is vertex-displaced (cranium reaches ~1.21xHR at the top),
    // so the hair shells must envelope it or they end up buried inside the head.
    const vol = 0.9 + (L.hairVolume ?? 0.5) * 0.3;             // volume multiplier
    const lenF = 0.62 + (L.hairLength ?? 0.5) * 0.76;          // length multiplier
    // Crown cap: stops above the brow line (0.40π) so the face stays visible.
    const capGeo = new THREE.SphereGeometry(HR * 1.15 * vol, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.34);
    {
      // outward-only jitter for an organic hairline silhouette
      const p = capGeo.attributes.position as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.set(p.getX(i), p.getY(i), p.getZ(i));
        const jit = 1 + 0.02 * (0.5 + 0.5 * Math.sin(v.x * 21.7 + v.y * 13.1) * Math.sin(v.z * 17.3 + v.y * 9.7));
        v.multiplyScalar(jit);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      capGeo.computeVertexNormals();
    }
    const cap = mesh(capGeo, hairM);
    cap.position.y = HR * 0.02;
    cap.scale.set(1.0, 1.04, 1.0);
    this.head.add(cap);
    // hairline fill at the back of the cap
    const back = mesh(new THREE.SphereGeometry(HR * 1.13 * vol, 18, 14, Math.PI * 0.75, Math.PI * 1.5, 0, Math.PI * 0.9), hairM);
    back.position.y = HR * 0.01;
    back.scale.set(1.0, 1.04, 1.0);
    this.head.add(back);

    const addFall = (length: number, topR: number, botR: number, wavy = false) => {
      const fall = mesh(new THREE.CylinderGeometry(HR * topR * vol, HR * botR * vol, HR * length, 12, wavy ? 6 : 1, false, Math.PI * 0.42, Math.PI * 1.16), hairM);
      (fall.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      if (wavy) {
        const p = fall.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const t = 0.5 - y / (HR * length);
          const a = Math.atan2(p.getZ(i), p.getX(i));
          const r = Math.sqrt(p.getX(i) ** 2 + p.getZ(i) ** 2);
          const wob = 1 + 0.09 * t * Math.sin(a * 5 + t * 9);
          p.setXYZ(i, Math.cos(a) * r * wob, y, Math.sin(a) * r * wob);
        }
        fall.geometry.computeVertexNormals();
      }
      fall.position.set(0, -HR * (length / 2) + HR * 0.15, -HR * 0.35);
      fall.rotation.x = -0.09;
      this.head.add(fall);
      return fall;
    };
    const addSideFall = (length: number, r: number) => {
      for (const s of [1, -1]) {
        const side = mesh(new THREE.CapsuleGeometry(HR * r * vol, HR * length, 4, 8), hairM);
        side.position.set(s * HR * 0.92 * vol, -HR * (0.75 + length * 0.28), HR * 0.05);
        side.rotation.z = s * 0.05;
        this.head.add(side);
      }
    };
    const braidChain = (x: number, z0: number, segs: number, r0: number, dirX = 0, sag = 0.06) => {
      let y = -HR * 0.35, r = HR * r0;
      for (let i = 0; i < segs; i++) {
        const seg = mesh(new THREE.SphereGeometry(r, 8, 6), hairM);
        seg.position.set(x + dirX * i * HR * 0.06, y - sag * i * HR, z0 - i * HR * 0.06);
        seg.scale.set(1, 1.15, 1);
        this.head.add(seg);
        y -= r * 1.75; r *= 0.88;
      }
      const tip = mesh(new THREE.ConeGeometry(HR * r0 * 0.35, HR * 0.28, 6), hairM);
      tip.position.set(x + dirX * segs * HR * 0.06, y - HR * 0.05, z0 - segs * HR * 0.06);
      tip.rotation.x = Math.PI;
      this.head.add(tip);
    };
    const addCurls = (cols: number, rows: number, r: number, spread: number, z0: number) => {
      for (let c = 0; c < cols; c++) {
        const t = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1;
        for (let ro = 0; ro < rows; ro++) {
          const curl = mesh(new THREE.SphereGeometry(HR * r * vol, 7, 6), hairM);
          curl.position.set(t * HR * spread, -HR * (0.28 + ro * r * 2.1), z0 - Math.abs(t) * HR * 0.15);
          curl.scale.set(1, 1.05, 1);
          this.head.add(curl);
        }
      }
    };
    const addPonytail = (anchorY: number, tailLen: number, tailR: number) => {
      const tie = mesh(new THREE.TorusGeometry(HR * 0.11 * vol, HR * 0.026, 5, 10), plainMat(0x3a2a3a, 0.7));
      tie.position.set(0, anchorY, -HR * (0.95 - Math.max(0, anchorY) * 0.25));
      tie.rotation.x = anchorY > HR * 0.3 ? 0.35 : 0.9;
      this.head.add(tie);
      const tail = mesh(new THREE.CapsuleGeometry(HR * tailR * vol, HR * tailLen, 5, 8), hairM);
      tail.position.set(0, anchorY - HR * tailLen * 0.55 - HR * 0.1, -HR * (anchorY > HR * 0.3 ? 1.0 : 1.25));
      tail.rotation.x = anchorY > HR * 0.3 ? 0.15 : 0.3;
      this.head.add(tail);
      const tip = mesh(new THREE.ConeGeometry(HR * tailR * 0.8 * vol, HR * 0.3, 6), hairM);
      tip.rotation.x = Math.PI;
      tip.position.set(0, tail.position.y - HR * tailLen * 0.55, tail.position.z + HR * 0.05);
      this.head.add(tip);
    };
    const addBun = (px: number, py: number, pz: number, r: number, messy = false) => {
      if (messy) {
        for (let i = 0; i < 7; i++) {
          const b = mesh(new THREE.SphereGeometry(HR * r * (0.55 + (i % 3) * 0.14) * vol, 7, 6), hairM);
          const a = (i / 7) * Math.PI * 2;
          b.position.set(px * HR + Math.cos(a) * HR * r * 0.7, py * HR + Math.sin(a * 3) * HR * r * 0.5, pz * HR + Math.sin(a) * HR * r * 0.7);
          this.head.add(b);
        }
      } else {
        const bun = mesh(new THREE.SphereGeometry(HR * r * vol, 10, 8), hairM);
        bun.position.set(px * HR, py * HR, pz * HR);
        bun.scale.set(1, 0.9, 1);
        this.head.add(bun);
      }
    };

    switch (L.hairStyle) {
      case 'long': {
        addFall(3.6 * lenF, 0.52, 0.30);
        for (let i = 0; i < 3; i++) {
          const strand = mesh(new THREE.CapsuleGeometry(HR * 0.09 * vol, HR * 2.9 * lenF, 4, 6), hairM);
          strand.position.set((i - 1) * HR * 0.42, -HR * 1.7 * lenF, -HR * (0.3 + i * 0.05));
          strand.rotation.z = (i - 1) * 0.08;
          strand.rotation.x = -0.05;
          this.head.add(strand);
        }
        addSideFall(1.7 * lenF, 0.105);
        break;
      }
      case 'longWavy': {
        addFall(3.5 * lenF, 0.55, 0.32, true);
        addCurls(3, 3, 0.14, 0.5, -HR * 0.3);
        addSideFall(1.5 * lenF, 0.11);
        break;
      }
      case 'longCurly': {
        addFall(3.2 * lenF, 0.56, 0.34);
        addCurls(5, 5, 0.17, 0.95, -HR * 0.25);
        addCurls(2, 2, 0.14, 1.15, HR * 0.35);
        break;
      }
      case 'shoulder': {
        addFall(1.6 * lenF, 0.56, 0.44);
        addSideFall(0.9 * lenF, 0.115);
        break;
      }
      case 'bob': {
        const wrap = mesh(new THREE.SphereGeometry(HR * 1.20 * vol, 18, 14, Math.PI * 0.75, Math.PI * 1.5, Math.PI * 0.32, Math.PI * 0.42), hairM);
        (wrap.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        wrap.position.y = -HR * 0.18;
        this.head.add(wrap);
        break;
      }
      case 'bobCurly': {
        const wrap = mesh(new THREE.SphereGeometry(HR * 1.20 * vol, 18, 14, Math.PI * 0.75, Math.PI * 1.5, Math.PI * 0.32, Math.PI * 0.42), hairM);
        (wrap.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        wrap.position.y = -HR * 0.18;
        this.head.add(wrap);
        for (let i = 0; i < 10; i++) {
          const a = Math.PI * 0.8 + (i / 9) * Math.PI * 1.4;
          const curl = mesh(new THREE.SphereGeometry(HR * 0.13 * vol, 7, 6), hairM);
          curl.position.set(Math.cos(a) * HR * 1.12 * vol, -HR * 0.3 - (i % 2) * HR * 0.12, Math.sin(a) * HR * 1.05);
          this.head.add(curl);
        }
        break;
      }
      case 'pixie': {
        const low = mesh(new THREE.SphereGeometry(HR * 1.14 * vol, 16, 10, Math.PI * 1.0, Math.PI * 2.2, 0, Math.PI * 0.46), hairM);
        low.position.y = -HR * 0.05;
        this.head.add(low);
        const swoop = mesh(new THREE.CapsuleGeometry(HR * 0.09 * vol, HR * 0.5, 4, 6), hairM);
        swoop.position.set(-HR * 0.28, HR * 0.72, HR * 0.55);
        swoop.rotation.z = 0.9;
        swoop.rotation.x = 0.3;
        this.head.add(swoop);
        break;
      }
      case 'spiky': {
        const low = mesh(new THREE.SphereGeometry(HR * 1.12 * vol, 16, 10, Math.PI * 1.0, Math.PI * 2.2, 0, Math.PI * 0.44), hairM);
        low.position.y = -HR * 0.04;
        this.head.add(low);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const spike = mesh(new THREE.ConeGeometry(HR * 0.075, HR * 0.3, 5), hairM);
          const rr = HR * 0.85;
          spike.position.set(Math.cos(a) * rr, HR * (1.05 + (i % 2) * 0.12), Math.sin(a) * rr * 0.9);
          spike.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
          this.head.add(spike);
        }
        break;
      }
      case 'buzz': {
        cap.scale.set(1.005, 1.005, 1.005);
        break;
      }
      case 'short': {
        const low = mesh(new THREE.SphereGeometry(HR * 1.16 * vol, 16, 10, Math.PI * 1.0, Math.PI * 2.2, 0, Math.PI * 0.5), hairM);
        low.position.y = -HR * 0.05;
        this.head.add(low);
        break;
      }
      case 'ponytail': addPonytail(HR * 0.55, 1.9 * lenF, 0.16); break;
      case 'highPonytail': addPonytail(HR * 0.85, 2.3 * lenF, 0.15); break;
      case 'lowPonytail': addPonytail(HR * 0.15, 1.7 * lenF, 0.15); break;
      case 'bun': addBun(0, 0.62, -0.9, 0.34); break;
      case 'sideBun': addBun(0.72, 0.42, -0.72, 0.3); break;
      case 'messyBun': addBun(0, 0.6, -0.9, 0.3, true); break;
      case 'juda': { // traditional low bun at the nape
        addBun(0, -0.1, -1.0, 0.32);
        break;
      }
      case 'braid': braidChain(0, -HR * 0.6, 6 + Math.round(lenF * 3), 0.17); break;
      case 'doubleBraid': {
        braidChain(HR * 0.55, -HR * 0.5, 5 + Math.round(lenF * 2), 0.12);
        braidChain(-HR * 0.55, -HR * 0.5, 5 + Math.round(lenF * 2), 0.12);
        break;
      }
      case 'frenchBraid': { // braid following the skull curve down the back
        let y = HR * 0.75, z = -HR * 0.98, r = HR * 0.11;
        for (let i = 0; i < 8; i++) {
          const seg = mesh(new THREE.SphereGeometry(r * vol, 8, 6), hairM);
          seg.position.set(0, y, z);
          seg.scale.set(1, 1.12, 1);
          this.head.add(seg);
          y -= HR * 0.28; z -= i < 5 ? HR * 0.02 : HR * 0.14; r *= 0.93;
        }
        const tip = mesh(new THREE.ConeGeometry(HR * 0.06, HR * 0.3, 6), hairM);
        tip.rotation.x = Math.PI - 0.25;
        tip.position.set(0, y - HR * 0.1, z - HR * 0.12);
        this.head.add(tip);
        break;
      }
      case 'crownBraid': { // braid ring around the crown
        const ring = mesh(new THREE.TorusGeometry(HR * 1.02 * vol, HR * 0.075 * vol, 6, 18), hairM);
        ring.rotation.x = Math.PI / 2 - 0.18;
        ring.position.y = HR * 0.42;
        this.head.add(ring);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const seg = mesh(new THREE.SphereGeometry(HR * 0.085 * vol, 7, 6), hairM);
          seg.position.set(Math.cos(a) * HR * 1.02 * vol, HR * 0.42, Math.sin(a) * HR * 1.02 * vol);
          this.head.add(seg);
        }
        break;
      }
      case 'halfUp': {
        addFall(2.0 * lenF, 0.5, 0.36);
        addPonytail(HR * 0.75, 0.9 * lenF, 0.12);
        break;
      }
    }

    // ----- fringe options -----
    const fringe: FringeStyle = L.fringe ?? 'none';
    if (fringe !== 'none' && L.hairStyle !== 'buzz') {
      if (fringe === 'straight') {
        const band = mesh(new THREE.SphereGeometry(HR * 1.16 * vol, 18, 8, Math.PI * 0.35, Math.PI * 1.3, Math.PI * 0.30, Math.PI * 0.14), hairM);
        band.position.y = HR * 0.06;
        this.head.add(band);
      } else if (fringe === 'side') {
        const swoop = mesh(new THREE.CapsuleGeometry(HR * 0.105 * vol, HR * 0.72, 4, 7), hairM);
        swoop.position.set(-HR * 0.34, HR * 0.5, HR * 0.78);
        swoop.rotation.z = 1.25;
        swoop.rotation.y = -0.2;
        this.head.add(swoop);
      } else { // curtain — two soft panels parting at the centre
        for (const s of [1, -1]) {
          const panel = mesh(new THREE.CapsuleGeometry(HR * 0.1 * vol, HR * 0.9, 4, 7), hairM);
          panel.position.set(s * HR * 0.44, HR * 0.28, HR * 0.88);
          panel.rotation.z = s * 0.14;
          panel.rotation.x = -0.22;
          this.head.add(panel);
        }
      }
    }

    // ----- hair accessories -----
    const acc: HairAcc = L.hairAcc ?? 'none';
    if (acc !== 'none') {
      const px = acc === 'flowers' || acc === 'gajra' ? 0.85 : 0.7;
      if (acc === 'flowers') {
        for (let i = 0; i < 3; i++) {
          const f = mesh(new THREE.SphereGeometry(HR * 0.05, 7, 6), plainMat(0xf6ecd8, 0.5));
          f.position.set(HR * (px - i * 0.22), HR * (0.5 + (i % 2) * 0.14), -HR * 0.62);
          this.head.add(f);
          const c = mesh(new THREE.SphereGeometry(HR * 0.02, 6, 5), plainMat(0xe8b84a, 0.4));
          c.position.set(HR * (px - i * 0.22), HR * (0.5 + (i % 2) * 0.14) + HR * 0.02, -HR * 0.60);
          this.head.add(c);
        }
      } else if (acc === 'gajra') { // ring of jasmine buds
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const bud = mesh(new THREE.SphereGeometry(HR * 0.026, 6, 5), plainMat(0xf6f0e2, 0.55));
          bud.position.set(Math.cos(a) * HR * 0.32, HR * 0.58 + Math.sin(a) * HR * 0.06, -HR * 0.88);
          this.head.add(bud);
        }
      } else if (acc === 'clip') {
        const clip = mesh(new THREE.BoxGeometry(HR * 0.16, HR * 0.05, HR * 0.03), plainMat(0xe86a8a, 0.35));
        clip.position.set(HR * 0.72, HR * 0.34, HR * 0.55);
        clip.rotation.z = 0.5;
        this.head.add(clip);
      } else if (acc === 'band') {
        const band = mesh(new THREE.TorusGeometry(HR * 1.05 * vol, HR * 0.032, 6, 18), plainMat(0xd86a9a, 0.5));
        band.rotation.x = Math.PI / 2 - 0.24;
        band.position.y = HR * 0.5;
        this.head.add(band);
      } else if (acc === 'bow') {
        for (const s of [1, -1]) {
          const w = mesh(new THREE.SphereGeometry(HR * 0.07, 7, 6), plainMat(0xe8557a, 0.45));
          w.scale.set(1.3, 0.7, 0.5);
          w.position.set(HR * 0.62 + s * HR * 0.07, HR * 0.62, HR * 0.62);
          w.rotation.z = s * 0.5;
          this.head.add(w);
        }
        const knot = mesh(new THREE.SphereGeometry(HR * 0.035, 6, 5), plainMat(0xc23a62, 0.45));
        knot.position.set(HR * 0.62, HR * 0.62, HR * 0.62);
        this.head.add(knot);
      } else if (acc === 'pin') {
        const pin = mesh(new THREE.SphereGeometry(HR * 0.035, 8, 6), goldMat(0xd8b84a));
        pin.position.set(HR * 0.6, HR * 0.62, HR * 0.6);
        this.head.add(pin);
        const stick = mesh(new THREE.CylinderGeometry(HR * 0.008, HR * 0.005, HR * 0.3, 5), goldMat(0xd8b84a));
        stick.position.set(HR * 0.48, HR * 0.52, HR * 0.5);
        stick.rotation.z = 1.1;
        this.head.add(stick);
      } else if (acc === 'butterfly') {
        for (const s of [1, -1]) {
          const wing = mesh(new THREE.SphereGeometry(HR * 0.06, 7, 6), plainMat(0x8ac0e8, 0.4));
          wing.scale.set(1.25, 0.9, 0.3);
          wing.position.set(HR * 0.66 + s * HR * 0.05, HR * 0.66, HR * 0.6);
          wing.rotation.z = s * 0.6;
          this.head.add(wing);
        }
      }
    }
  }

  // ================= beard / facial hair =================
  private buildBeard(HR: number, mouthY: number, faceZ: number) {
    const L = this.look;
    const style = L.beard;
    if (!style || style === 'none') return;
    const c = L.browColor ?? L.hairColor;
    const beardCol = shade(c, 0.9);
    const stubM = stdMat(`stubblem${c}`, () => new THREE.MeshStandardMaterial({
      color: beardCol, roughness: 0.85, metalness: 0.0,
      alphaMap: stubbleTex(), transparent: true, opacity: 0.55, depthWrite: false
    })) as THREE.MeshStandardMaterial;
    const fullM = stdMat(`fullbeardm${c}`, () => new THREE.MeshStandardMaterial({
      color: beardCol, roughness: 0.8, metalness: 0.0,
      alphaMap: stubbleTex(), transparent: true, opacity: 0.95, depthWrite: false
    })) as THREE.MeshStandardMaterial;
    // front-facing band hugging the lower face (phi centered on +Z)
    const frontBand = (mat: THREE.Material, r: number, thetaStart: number, thetaLen: number) => {
      const band = mesh(new THREE.SphereGeometry(r, 24, 12, Math.PI * 0.5 - 1.25, 2.5, thetaStart, thetaLen), mat);
      band.castShadow = false;
      band.position.y = -HR * 0.02;
      this.head.add(band);
    };
    if (style === 'stubble') {
      frontBand(stubM, HR * 1.03, Math.PI * 0.56, Math.PI * 0.30);
    } else if (style === 'full') {
      frontBand(fullM, HR * 1.03, Math.PI * 0.52, Math.PI * 0.36);
      frontBand(fullM, HR * 1.09, Math.PI * 0.56, Math.PI * 0.30);
    } else if (style === 'goatee') {
      const chin = mesh(new THREE.SphereGeometry(HR * 0.13, 10, 8), fullM);
      chin.scale.set(1.15, 0.9, 0.8);
      chin.position.set(0, mouthY - HR * 0.30, faceZ * 0.88);
      this.head.add(chin);
    }
    if (style === 'mustache' || style === 'full' || style === 'goatee') {
      const mo = mesh(capsule(HR * 0.018, HR * 0.10, 4), fullM);
      mo.rotation.z = Math.PI / 2;
      mo.position.set(0, mouthY + HR * 0.055, faceZ * 0.965);
      this.head.add(mo);
      const moL = mesh(capsule(HR * 0.012, HR * 0.05, 4), fullM);
      moL.position.set(-HR * 0.055, mouthY + HR * 0.035, faceZ * 0.94);
      moL.rotation.z = -0.5;
      this.head.add(moL);
      const moR = mesh(capsule(HR * 0.012, HR * 0.05, 4), fullM);
      moR.position.set(HR * 0.055, mouthY + HR * 0.035, faceZ * 0.94);
      moR.rotation.z = 0.5;
      this.head.add(moR);
    }
  }

  // ================= animation =================

  play(name: HumanAnim, _fade = 0.2) {
    if (this.state !== name) { this.prevState = this.state; this.state = name; }
    this.talking = name === 'Talk';
  }

  setExpression(name: ExpressionName) {
    this.expr = EXPR[name] ? name : 'neutral';
    this.tgt = { ...EXPR[this.expr] };
  }

  setTalking(on: boolean) {
    this.talking = on;
  }

  /** World-space head position (for dialog bubbles / look-at). */
  headWorldPos(out = new THREE.Vector3()): THREE.Vector3 {
    this.head.getWorldPosition(out);
    return out;
  }

  private lerpPose(dt: number) {
    const k = 1 - Math.exp(-9 * dt);
    for (const key of Object.keys(this.tgt) as (keyof FaceTargets)[]) {
      this.cur[key] += (this.tgt[key] - this.cur[key]) * k;
    }
  }

  update(dt: number) {
    if (this.disposed) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.lerpPose(dt);

    // ---- auto blink ----
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) { this.blinkT = 1; this.blinkTimer = rnd(2.2, 5.5); }
    if (this.blinkT > 0) {
      this.blinkT = Math.max(0, this.blinkT - dt * 7);
      if (this.blinkT > 0.5 && this.blinkT - dt * 7 <= 0.5) { /* reopening */ }
    }
    const blink = this.blinkT > 0 ? Math.sin(Math.min(1, this.blinkT) * Math.PI) : 0;

    // ---- talking mouth ----
    this.talkT += dt * (this.talking ? 11 : 4);
    const talkOpen = this.talking ? 0.22 + 0.18 * Math.abs(Math.sin(this.talkT)) : 0;

    // ---- face application ----
    const c = this.cur;
    const openAmt = Math.max(c.mouthOpen, talkOpen);
    const lidClose = Math.max(blink, Math.max(0, 1 - c.lidOpen));
    const squintAmt = Math.max(c.squint, blink > 0.3 ? 0.3 : 0);

    this.browL.position.y = (this.browL.userData.baseY ??= this.browL.position.y) + c.browY * 0.012;
    this.browR.position.y = (this.browR.userData.baseY ??= this.browR.position.y) + c.browY * 0.012;
    this.browL.rotation.z = 0.0 + c.browArc * 0.1;
    this.browR.rotation.z = 0.0 - c.browArc * 0.1;

    const lidBase = 0.0;
    this.lidUL.rotation.x = lidBase + lidClose * 0.9 + squintAmt * 0.25;
    this.lidUR.rotation.x = lidBase + lidClose * 0.9 + squintAmt * 0.25;
    this.lidLL.rotation.x = -lidClose * 0.25 - squintAmt * 0.1;

    const mi = (this as unknown as { mouthIn?: THREE.Mesh }).mouthIn;
    if (mi) mi.visible = openAmt > 0.12;
    this.mouthLower.position.y = (this.mouthLower.userData.baseY ??= this.mouthLower.position.y) - openAmt * 0.028;
    this.mouthUpper.rotation.x = -openAmt * 0.15;
    this.mouthLine.rotation.z = -c.mouthCurve * 0.12;
    this.mouthLine.position.y = (this.mouthLine.userData.baseY ??= this.mouthLine.position.y) + c.mouthCurve * 0.006;

    // ---- body animation ----
    const s = this.state;
    const freqWalk = 7.2, freqRun = 10.5;
    const walking = s === 'Walk' || s === 'WalkBack' || s === 'Jog' || s === 'Run';
    const speedAmp = s === 'Run' ? 0.95 : s === 'Jog' ? 0.72 : 0.5;
    if (walking) {
      const dir = s === 'WalkBack' ? -1 : 1;
      this.phase += dt * (s === 'Run' ? freqRun : s === 'Jog' ? freqWalk + 1.2 : freqWalk);
      const p = this.phase * dir;
      const sw = Math.sin(p), sw2 = Math.sin(p + Math.PI);
      this.thighL.rotation.x = sw * 0.62 * speedAmp;
      this.thighR.rotation.x = sw2 * 0.62 * speedAmp;
      this.shinL.rotation.x = Math.max(0, -Math.sin(p - 0.6)) * 0.9 * speedAmp;
      this.shinR.rotation.x = Math.max(0, -Math.sin(p + Math.PI - 0.6)) * 0.9 * speedAmp;
      this.footL.rotation.x = 0.12 * Math.sin(p + 1.1);
      this.footR.rotation.x = 0.12 * Math.sin(p + Math.PI + 1.1);
      this.upperArmL.rotation.x = sw2 * 0.5 * speedAmp;
      this.upperArmR.rotation.x = sw * 0.5 * speedAmp;
      this.foreArmL.rotation.x = -0.35 - Math.max(0, sw2) * 0.5;
      this.foreArmR.rotation.x = -0.35 - Math.max(0, sw) * 0.5;
      this.hips.position.y = (this.hips.userData.baseY ??= this.hips.position.y) + Math.abs(Math.cos(p)) * 0.022;
      this.hips.rotation.y = Math.sin(p) * 0.08;
      this.chest.rotation.y = -Math.sin(p) * 0.10;
      this.chest.rotation.x = s === 'Run' ? 0.14 : s === 'Jog' ? 0.08 : 0.02;
      this.head.rotation.x = -this.chest.rotation.x * 0.7 + Math.sin(p * 2) * 0.02;
    } else if (s === 'Idle') {
      this.phase += dt * 1.6;
      const breathe = Math.sin(this.t * 1.9);
      const idleSway = Math.sin(this.t * 0.7);
      this.thighL.rotation.x += (0.02 - this.thighL.rotation.x) * 0.12;
      this.thighR.rotation.x += (-0.02 - this.thighR.rotation.x) * 0.12;
      this.shinL.rotation.x += (-0.03 - this.shinL.rotation.x) * 0.12;
      this.shinR.rotation.x += (-0.03 - this.shinR.rotation.x) * 0.12;
      this.footL.rotation.x += (0.04 - this.footL.rotation.x) * 0.12;
      this.footR.rotation.x += (0.04 - this.footR.rotation.x) * 0.12;
      this.upperArmL.rotation.x += (0.06 + breathe * 0.015 - this.upperArmL.rotation.x) * 0.12;
      this.upperArmR.rotation.x += (0.06 + breathe * 0.015 - this.upperArmR.rotation.x) * 0.12;
      this.upperArmL.rotation.z += (0.09 - this.upperArmL.rotation.z) * 0.12;
      this.upperArmR.rotation.z += (-0.09 - this.upperArmR.rotation.z) * 0.12;
      this.foreArmL.rotation.x += (-0.22 - this.foreArmL.rotation.x) * 0.12;
      this.foreArmR.rotation.x += (-0.22 - this.foreArmR.rotation.x) * 0.12;
      this.hips.position.y = (this.hips.userData.baseY ??= this.hips.position.y) + breathe * 0.006;
      this.chest.rotation.x += (breathe * 0.014 - this.chest.rotation.x) * 0.12;
      this.chest.rotation.y += (idleSway * 0.05 - this.chest.rotation.y) * 0.08;
      this.head.rotation.x += (Math.sin(this.t * 0.5) * 0.03 - this.head.rotation.x) * 0.06;
      this.head.rotation.y += (Math.sin(this.t * 0.33) * 0.14 - this.head.rotation.y) * 0.05;
      this.hips.rotation.z += (Math.sin(this.t * 0.4) * 0.015 - this.hips.rotation.z) * 0.06;
    } else if (s === 'Wave') {
      this.phase += dt * 9;
      const w = Math.sin(this.phase);
      this.upperArmR.rotation.x += (-0.25 - this.upperArmR.rotation.x) * 0.15;
      this.upperArmR.rotation.z += (-2.35 - this.upperArmR.rotation.z) * 0.15;
      this.foreArmR.rotation.z += (w * 0.45 - this.foreArmR.rotation.z) * 0.2;
      this.foreArmR.rotation.x += (-0.25 - this.foreArmR.rotation.x) * 0.15;
      this.upperArmL.rotation.x += (0.08 - this.upperArmL.rotation.x) * 0.12;
      this.foreArmL.rotation.x += (-0.2 - this.foreArmL.rotation.x) * 0.12;
      this.thighL.rotation.x += (0.02 - this.thighL.rotation.x) * 0.12;
      this.thighR.rotation.x += (-0.02 - this.thighR.rotation.x) * 0.12;
      this.shinL.rotation.x += (-0.04 - this.shinL.rotation.x) * 0.12;
      this.shinR.rotation.x += (-0.04 - this.shinR.rotation.x) * 0.12;
      this.head.rotation.z += (Math.sin(this.t * 1.5) * 0.05 - this.head.rotation.z) * 0.1;
      if (this.expr === 'neutral') this.setExpression('smile');
    } else if (s === 'Talk') {
      const g = Math.sin(this.t * 3.1);
      this.upperArmR.rotation.x += (-0.35 + g * 0.1 - this.upperArmR.rotation.x) * 0.1;
      this.upperArmR.rotation.z += (-0.5 - this.upperArmR.rotation.z) * 0.1;
      this.foreArmR.rotation.x += (-1.15 + g * 0.18 - this.foreArmR.rotation.x) * 0.12;
      this.foreArmR.rotation.y += (Math.sin(this.t * 2.3) * 0.25 - this.foreArmR.rotation.y) * 0.1;
      this.upperArmL.rotation.x += (0.06 - this.upperArmL.rotation.x) * 0.12;
      this.foreArmL.rotation.x += (-0.3 - this.foreArmL.rotation.x) * 0.12;
      this.head.rotation.y += (Math.sin(this.t * 0.9) * 0.12 - this.head.rotation.y) * 0.06;
      this.head.rotation.x += (Math.sin(this.t * 1.3) * 0.04 - this.head.rotation.x) * 0.06;
      this.thighL.rotation.x += (0.02 - this.thighL.rotation.x) * 0.12;
      this.thighR.rotation.x += (-0.02 - this.thighR.rotation.x) * 0.12;
      this.shinL.rotation.x += (-0.03 - this.shinL.rotation.x) * 0.12;
      this.shinR.rotation.x += (-0.03 - this.shinR.rotation.x) * 0.12;
    } else if (s === 'Dance' || s === 'Samba') {
      const fast = s === 'Samba' ? 2.1 : 1.4;
      this.phase += dt * 6.2 * fast;
      const p = this.phase;
      this.hips.rotation.y = Math.sin(p) * 0.28;
      this.hips.rotation.z = Math.sin(p * 0.5) * 0.10;
      this.hips.position.y = (this.hips.userData.baseY ??= this.hips.position.y) + Math.abs(Math.sin(p)) * 0.035;
      this.chest.rotation.y = -Math.sin(p) * 0.22;
      this.upperArmL.rotation.z = 0.7 + Math.sin(p) * 0.55;
      this.upperArmR.rotation.z = -0.7 - Math.sin(p + Math.PI) * 0.55;
      this.foreArmL.rotation.x = -0.7 - Math.abs(Math.sin(p)) * 0.4;
      this.foreArmR.rotation.x = -0.7 - Math.abs(Math.sin(p + Math.PI)) * 0.4;
      this.thighL.rotation.x = Math.sin(p) * 0.3;
      this.thighR.rotation.x = Math.sin(p + Math.PI) * 0.3;
      this.shinL.rotation.x = Math.max(0, Math.sin(p - 0.5)) * 0.5;
      this.shinR.rotation.x = Math.max(0, Math.sin(p + Math.PI - 0.5)) * 0.5;
      this.head.rotation.z = Math.sin(p) * 0.08;
      if (this.expr === 'neutral') this.setExpression('bigsmile');
    } else if (s === 'Cheer') {
      this.phase += dt * 5.4;
      const b = Math.abs(Math.sin(this.phase));
      this.upperArmL.rotation.z += (1.9 - this.upperArmL.rotation.z) * 0.15;
      this.upperArmR.rotation.z += (-1.9 - this.upperArmR.rotation.z) * 0.15;
      this.foreArmL.rotation.x += (-0.25 - this.foreArmL.rotation.x) * 0.15;
      this.foreArmR.rotation.x += (-0.25 - this.foreArmR.rotation.x) * 0.15;
      this.hips.position.y = (this.hips.userData.baseY ??= this.hips.position.y) + b * 0.06;
      this.head.rotation.x += (-0.08 - this.head.rotation.x) * 0.1;
      if (this.expr === 'neutral') this.setExpression('bigsmile');
    } else if (s === 'Jump') {
      this.thighL.rotation.x += (0.5 - this.thighL.rotation.x) * 0.2;
      this.thighR.rotation.x += (0.5 - this.thighR.rotation.x) * 0.2;
      this.shinL.rotation.x += (0.9 - this.shinL.rotation.x) * 0.2;
      this.shinR.rotation.x += (0.9 - this.shinR.rotation.x) * 0.2;
      this.upperArmL.rotation.z += (0.9 - this.upperArmL.rotation.z) * 0.2;
      this.upperArmR.rotation.z += (-0.9 - this.upperArmR.rotation.z) * 0.2;
      this.head.rotation.x += (0.05 - this.head.rotation.x) * 0.2;
    } else if (s === 'Fall') {
      this.upperArmL.rotation.z += (1.4 - this.upperArmL.rotation.z) * 0.12;
      this.upperArmR.rotation.z += (-1.4 - this.upperArmR.rotation.z) * 0.12;
      this.thighL.rotation.x += (-0.2 - this.thighL.rotation.x) * 0.12;
      this.thighR.rotation.x += (0.1 - this.thighR.rotation.x) * 0.12;
      this.head.rotation.x += (0.12 - this.head.rotation.x) * 0.1;
    } else if (s === 'Sit') {
      this.thighL.rotation.x += (1.35 - this.thighL.rotation.x) * 0.15;
      this.thighR.rotation.x += (1.35 - this.thighR.rotation.x) * 0.15;
      this.shinL.rotation.x += (-1.35 - this.shinL.rotation.x) * 0.15;
      this.shinR.rotation.x += (-1.35 - this.shinR.rotation.x) * 0.15;
      this.upperArmL.rotation.x += (0.15 - this.upperArmL.rotation.x) * 0.15;
      this.upperArmR.rotation.x += (0.15 - this.upperArmR.rotation.x) * 0.15;
      this.foreArmL.rotation.x += (-0.3 - this.foreArmL.rotation.x) * 0.15;
      this.foreArmR.rotation.x += (-0.3 - this.foreArmR.rotation.x) * 0.15;
    }
  }

  dispose() {
    this.disposed = true;
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry) m.geometry.dispose();
    });
  }
}

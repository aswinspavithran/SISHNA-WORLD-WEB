// SISHNA WORLD — complete character library (20 named characters)
// Original fictional game appearances. Where no approved reference exists the
// look is an original fictionalised design (no real-person likeness claims).
//
// v2.1: every character carries full appearance parameters consumed by the
// parametric human builder (src/game/human.ts) — distinct faces, hair, outfits.

export type CharModel = 'sishna' | 'aswin' | 'gentleman' | 'male' | 'female';

export interface CharLook {
  top?: number;
  bottom?: number;
  hair?: number;
  footwear?: number;
  scale?: number;
}

export type HairStyle = 'long' | 'braid' | 'bob' | 'ponytail' | 'bun' | 'short' | 'buzz'
  | 'longWavy' | 'longCurly' | 'shoulder' | 'pixie' | 'spiky'
  | 'highPonytail' | 'lowPonytail' | 'sideBun' | 'juda' | 'messyBun'
  | 'doubleBraid' | 'frenchBraid' | 'crownBraid' | 'halfUp' | 'bobCurly';
export type BeardStyle = 'none' | 'stubble' | 'mustache' | 'full' | 'goatee';
export type OutfitKind = 'kurta' | 'kurti' | 'saree' | 'shirt' | 'tshirt' | 'blazer' | 'hoodie'
  | 'blouse' | 'cropTop' | 'tank'
  | 'skirtMini' | 'skirtKnee' | 'skirtLong' | 'skirtMaxi' | 'skirtPleated' | 'skirtALine'
  | 'frock' | 'dressParty' | 'dressMaxi' | 'anarkali' | 'salwar' | 'churidar';
export type AgeGroup = 'child' | 'teen' | 'adult' | 'middle' | 'senior';

// ---------- v2 customisation detail types ----------
export type FringeStyle = 'none' | 'straight' | 'side' | 'curtain';
export type HairAcc = 'none' | 'flowers' | 'gajra' | 'clip' | 'band' | 'bow' | 'pin' | 'butterfly';
export type FaceShape = 'oval' | 'round' | 'heart' | 'square' | 'long' | 'diamond';
export type EyeShape = 'almond' | 'round' | 'monolid' | 'hooded' | 'upturned' | 'downturned';
export type LidStyle = 'normal' | 'double' | 'hooded';
export type BrowShape = 'natural' | 'straight' | 'arched' | 'rounded' | 'thin' | 'thick' | 'soft' | 'defined';
export type NoseShape = 'straight' | 'button' | 'aquiline' | 'wide' | 'narrow';
export type LipShape = 'heart' | 'full' | 'wide' | 'thin' | 'bow';
export type ChinShape = 'round' | 'pointed' | 'square';

export interface MakeupLook {
  finish?: 'none' | 'natural' | 'matte' | 'dewy';
  blush?: number;          // colour
  blushI?: number;         // intensity 0..1
  lipColor?: number;       // lipstick colour (overrides default lip tone)
  lipGloss?: number;       // 0..1
  eyeshadow?: number;      // colour
  eyeshadowI?: number;     // 0..1
  eyeliner?: 'none' | 'thin' | 'winged' | 'bold';
  kajal?: number;          // 0..1 waterline darkness
  mascara?: number;        // 0..1
  highlight?: number;      // 0..1
  bindi?: 'none' | 'dot' | 'small' | 'traditional';
  bindiColor?: number;
  browMakeup?: number;     // 0..1 darkening/definition
}

export interface AccessoryLook {
  earrings?: 'none' | 'studs' | 'hoops' | 'jhumka' | 'drops' | 'chandbali';
  earringColor?: number;
  necklace?: 'none' | 'chain' | 'pendant' | 'beads' | 'choker' | 'temple' | 'layered';
  necklaceColor?: number;
  bangles?: 'none' | 'single' | 'pair' | 'stack' | 'kada';
  bangleColor?: number;
  bracelet?: 'none' | 'charm' | 'thread' | 'cuff';
  watch?: 'none' | 'classic' | 'sport';
  glasses?: 'none' | 'round' | 'square' | 'aviator';
  ring?: 'none' | 'gold' | 'diamond' | 'stone';
  bag?: 'none' | 'tote' | 'sling';
}

export type TopStyle = 'short' | 'sleeveless' | 'half' | 'full' | 'crop' | 'shirt' | 'blouse';
export type BotStyle = 'none' | 'pants' | 'wide' | 'leggings' | 'shorts' | 'skirt' | 'palazzo';
export type PatternKind = 'none' | 'floral' | 'stripes' | 'checks' | 'dots' | 'block';
export type SareeDrape = 'nivi' | 'gujarati' | 'bengali';
export type BlouseStyle = 'sleeveless' | 'cap' | 'half' | 'full';
export type FootwearKind = 'shoes' | 'sandals' | 'flats' | 'sneakers' | 'heels' | 'juttis' | 'boots';

// Appearance consumed by the parametric human builder.
export interface HumanLook {
  skin: number;            // base skin tone
  hairStyle: HairStyle;
  hairColor: number;
  outfit: OutfitKind;
  top: number;
  bottom: number;
  footwear?: number;
  height: number;          // meters (head-to-floor)
  build: number;           // body breadth 0.8..1.25
  age: AgeGroup;
  beard?: BeardStyle;
  // facial identity (0..1 sliders, -1..1 for tilt)
  jaw?: number;            // jaw width / definition
  cheeks?: number;         // cheekbone prominence
  browRidge?: number;      // brow ridge depth
  lipsFull?: number;       // lip fullness
  noseW?: number;          // nose width
  noseL?: number;          // nose length/projection
  eyeSize?: number;        // eye scale
  eyeSpace?: number;       // eye spacing
  eyeTilt?: number;        // canthal tilt
  browsUp?: number;        // eyebrow height
  lashes?: number;         // eyelash prominence
  mole?: boolean;          // beauty spot
  browColor?: number;
  eyeColor?: number;       // iris color (defaults to deep brown)
  // ----- v2: hair detail -----
  hairLength?: number;     // 0..1 style-relative length
  hairVolume?: number;     // 0..1
  fringe?: FringeStyle;
  hairAcc?: HairAcc;
  // ----- v2: face detail -----
  faceShape?: FaceShape;
  forehead?: number;       // 0..1
  headWidth?: number;      // 0..1 → skull x-scale 0.92..1.08
  headHeight?: number;     // 0..1 → skull y-scale
  cheekFull?: number;      // lower-cheek fullness 0..1
  chinSize?: number;       // 0..1
  chinShape?: ChinShape;
  earSize?: number;        // 0..1 → 0.7..1.3
  earPos?: number;         // -1..1 vertical offset
  eyeShape?: EyeShape;
  eyeWidth?: number;       // 0..1
  eyeHeight?: number;      // 0..1
  lidStyle?: LidStyle;
  browShape?: BrowShape;
  browThickness?: number;  // 0..1
  browLength?: number;     // 0..1
  browSpacing?: number;    // 0..1
  noseShape?: NoseShape;
  noseBridge?: number;     // 0..1
  noseTip?: number;        // 0..1
  nostrilW?: number;       // 0..1
  lipShape?: LipShape;
  lipUpper?: number;       // 0..1
  lipLower?: number;       // 0..1
  lipWidth?: number;       // 0..1
  lipColorV?: number;      // natural lip tone tint (before makeup)
  // ----- v2: body detail -----
  shoulderW?: number;      // 0..1
  waist?: number;          // 0..1 (slim → full)
  hipW?: number;           // 0..1
  armSize?: number;        // 0..1
  legLen?: number;         // 0..1 (0 → shorter legs, 1 → longer)
  // ----- v2: garments -----
  topStyle?: TopStyle;
  botStyle?: BotStyle;
  pattern?: PatternKind;
  patternColor?: number;
  sareeBorder?: number;    // border colour
  sareeBorderW?: number;   // 0..1 border width
  sareePallu?: number;     // pallu colour (defaults to border)
  sareeDrape?: SareeDrape;
  sareeSheen?: number;     // 0..1 silkiness
  blouseStyle?: BlouseStyle;
  blouseColor?: number;
  skirtLen?: number;       // 0..1
  skirtFlare?: number;     // 0..1
  skirtPleats?: number;    // 0..1
  dressFlare?: number;     // 0..1
  footwearKind?: FootwearKind;
  heelH?: number;          // 0..1
  // ----- v2: makeup & accessories -----
  mk?: MakeupLook;
  acc?: AccessoryLook;
}

export interface CharDef {
  id: string;
  name: string;
  model: CharModel;
  look: CharLook;
  role: string;
}

// Player character (not an NPC)
export const SISHNA: CharDef = {
  id: 'sishna', name: 'Sishna', model: 'sishna', look: {}, role: 'You'
};

export const CHARACTERS: CharDef[] = [
  { id: 'aswin', name: 'Aswin', model: 'aswin', look: {}, role: 'Close friend · built this world' },
  { id: 'mohanan', name: 'Mohanan', model: 'gentleman', look: { top: 0x8a6a42, bottom: 0x5a4632, hair: 0x9a9a9a }, role: 'Father' },
  { id: 'swapna', name: 'Swapna', model: 'female', look: { top: 0x8a2f3f, bottom: 0x6a4a5a, hair: 0x3a3230 }, role: 'Mother' },
  { id: 'sahishna', name: 'Sahishna', model: 'female', look: { top: 0x6a9ad0, bottom: 0x2a3a5a, hair: 0x1a1414, scale: 0.84 }, role: 'Younger sister' },
  { id: 'anusree', name: 'Anusree', model: 'female', look: { top: 0xc05a7a, bottom: 0x3a5a6a, hair: 0x141414 }, role: 'Friend' },
  { id: 'mubi', name: 'Mubi', model: 'male', look: { top: 0x5a7a4a, bottom: 0x2a3a4a, hair: 0x1a1a1a }, role: 'Friend' },
  { id: 'aravind', name: 'Aravind', model: 'male', look: { top: 0x4a6a8a, bottom: 0x3a3a3a, hair: 0x1a1a1a }, role: 'Friend' },
  { id: 'farah', name: 'Farah', model: 'female', look: { top: 0x8a5a7a, bottom: 0x4a3a5a, hair: 0x201818 }, role: 'Friend' },
  { id: 'amal', name: 'Amal', model: 'male', look: { top: 0x6a5a3a, bottom: 0x33383f, hair: 0x141414 }, role: 'Friend' },
  { id: 'abhay', name: 'Abhay', model: 'male', look: { top: 0x3a5a4a, bottom: 0x2a2a3a, hair: 0x141414 }, role: 'Classmate' },
  { id: 'aiswarya', name: 'Aiswarya', model: 'female', look: { top: 0xd07a5a, bottom: 0x5a3a4a, hair: 0x1a1414 }, role: 'Classmate' },
  { id: 'anagha', name: 'Anagha', model: 'female', look: { top: 0x7a9ac0, bottom: 0x3a4a6a, hair: 0x201818 }, role: 'Classmate' },
  { id: 'aysel', name: 'Aysel', model: 'female', look: { top: 0xc0a05a, bottom: 0x5a4a2a, hair: 0x141414 }, role: 'Classmate' },
  { id: 'firoz', name: 'Firoz', model: 'male', look: { top: 0x4a4a6a, bottom: 0x2a2a2a, hair: 0x101010 }, role: 'Classmate' },
  { id: 'gouri', name: 'Gouri', model: 'female', look: { top: 0xa05a6a, bottom: 0x5a2a3a, hair: 0x1a1414 }, role: 'Classmate' },
  { id: 'joe', name: 'Joe', model: 'male', look: { top: 0x5a6a5a, bottom: 0x33383f, hair: 0x181414 }, role: 'Classmate' },
  { id: 'kiran', name: 'Kiran', model: 'male', look: { top: 0x6a4a5a, bottom: 0x2a3a4a, hair: 0x141414 }, role: 'Classmate' },
  { id: 'mariya', name: 'Mariya', model: 'female', look: { top: 0x8aa0c0, bottom: 0x4a5a7a, hair: 0x141414 }, role: 'Classmate' },
  { id: 'soorya', name: 'Soorya', model: 'male', look: { top: 0x8a7a3a, bottom: 0x3a332a, hair: 0x101010 }, role: 'Classmate' }
];

export function charById(id: string): CharDef | undefined {
  return id === 'sishna' ? SISHNA : CHARACTERS.find(c => c.id === id);
}

export function charByName(name: string): CharDef | undefined {
  const n = (name || '').trim().toLowerCase();
  return n === 'sishna' ? SISHNA : CHARACTERS.find(c => c.name.toLowerCase() === n);
}

// Legacy GLB path (kept for fallback / asset bible references)
export function modelUrl(id: string): string {
  switch (id) {
    case 'sishna': return '/assets/characters/Sishna.glb';
    case 'aswin': return '/assets/characters/Aswin.glb';
    case 'gentleman': return '/assets/characters/NPC_Gentleman.glb';
    case 'male': return '/assets/characters/NPC_Male.glb';
    default: return `/assets/characters/npc/${id}.glb`;
  }
}

// ---------- parametric looks (facial identity is the priority) ----------

export const HUMAN_LOOKS: Record<string, HumanLook> = {
  sishna: {
    skin: 0xd9a678, hairStyle: 'long', hairColor: 0x18120e,
    outfit: 'kurti', top: 0x2fa8a0, bottom: 0x2a3a5a, footwear: 0x8a5a3a,
    height: 1.62, build: 0.94, age: 'teen',
    jaw: 0.34, cheeks: 0.62, browRidge: 0.24, lipsFull: 0.72,
    noseW: 0.44, noseL: 0.5, eyeSize: 0.66, eyeSpace: 0.52, eyeTilt: 0.22,
    browsUp: 0.5, lashes: 0.85, mole: true, browColor: 0x181210, eyeColor: 0x3a2314
  },
  aswin: {
    skin: 0xc99268, hairStyle: 'short', hairColor: 0x141210,
    outfit: 'hoodie', top: 0x35577a, bottom: 0x2e3340, footwear: 0x33383f,
    height: 1.72, build: 1.0, age: 'teen', beard: 'stubble',
    jaw: 0.6, cheeks: 0.4, browRidge: 0.4, lipsFull: 0.4,
    noseW: 0.5, noseL: 0.55, eyeSize: 0.52, eyeSpace: 0.5, eyeTilt: 0.05,
    browsUp: 0.35, lashes: 0.4, browColor: 0x141210
  },
  mohanan: {
    skin: 0xb98a5e, hairStyle: 'short', hairColor: 0x6a6a6a,
    outfit: 'shirt', top: 0x8a9ab0, bottom: 0x5a6a7a, footwear: 0x5a4632,
    height: 1.7, build: 1.12, age: 'middle', beard: 'mustache',
    jaw: 0.72, cheeks: 0.35, browRidge: 0.5, lipsFull: 0.38,
    noseW: 0.56, noseL: 0.6, eyeSize: 0.5, eyeSpace: 0.55, eyeTilt: -0.05,
    browsUp: 0.28, lashes: 0.3, browColor: 0x555555
  },
  swapna: {
    skin: 0xd9ad82, hairStyle: 'bun', hairColor: 0x241c18,
    outfit: 'saree', top: 0x8a2f3f, bottom: 0x6a4a5a, footwear: 0x6a4a3a,
    height: 1.58, build: 1.02, age: 'middle',
    jaw: 0.42, cheeks: 0.58, browRidge: 0.22, lipsFull: 0.62,
    noseW: 0.46, noseL: 0.5, eyeSize: 0.58, eyeSpace: 0.52, eyeTilt: 0.15,
    browsUp: 0.4, lashes: 0.6, browColor: 0x241c18
  },
  sahishna: {
    skin: 0xddb48a, hairStyle: 'braid', hairColor: 0x14100c,
    outfit: 'kurti', top: 0x6a9ad0, bottom: 0x2a3a5a, footwear: 0x8a5a3a,
    height: 1.34, build: 0.84, age: 'child',
    jaw: 0.3, cheeks: 0.7, browRidge: 0.15, lipsFull: 0.55,
    noseW: 0.38, noseL: 0.4, eyeSize: 0.72, eyeSpace: 0.55, eyeTilt: 0.1,
    browsUp: 0.55, lashes: 0.6, browColor: 0x14100c
  },
  anusree: {
    skin: 0xe0b58c, hairStyle: 'long', hairColor: 0x121212,
    outfit: 'kurti', top: 0xc05a7a, bottom: 0x3a5a6a, footwear: 0x6a4a3a,
    height: 1.6, build: 0.92, age: 'teen',
    jaw: 0.3, cheeks: 0.6, browRidge: 0.2, lipsFull: 0.66,
    noseW: 0.4, noseL: 0.46, eyeSize: 0.62, eyeSpace: 0.5, eyeTilt: 0.18,
    browsUp: 0.52, lashes: 0.75, browColor: 0x121212
  },
  mubi: {
    skin: 0xb07f54, hairStyle: 'buzz', hairColor: 0x0f0f0f,
    outfit: 'tshirt', top: 0x5a7a4a, bottom: 0x2a3a4a, footwear: 0x33383f,
    height: 1.68, build: 1.08, age: 'teen', beard: 'stubble',
    jaw: 0.68, cheeks: 0.45, browRidge: 0.45, lipsFull: 0.4,
    noseW: 0.52, noseL: 0.52, eyeSize: 0.5, eyeSpace: 0.52, eyeTilt: 0.0,
    browsUp: 0.3, lashes: 0.3, browColor: 0x0f0f0f
  },
  aravind: {
    skin: 0xcf9c6c, hairStyle: 'short', hairColor: 0x161210,
    outfit: 'shirt', top: 0x4a6a8a, bottom: 0x3a3a3a, footwear: 0x33383f,
    height: 1.74, build: 1.02, age: 'teen',
    jaw: 0.55, cheeks: 0.42, browRidge: 0.35, lipsFull: 0.42,
    noseW: 0.48, noseL: 0.58, eyeSize: 0.52, eyeSpace: 0.48, eyeTilt: 0.08,
    browsUp: 0.34, lashes: 0.35, browColor: 0x161210
  },
  farah: {
    skin: 0x8a5a3a, hairStyle: 'braid', hairColor: 0x0f0c0a,
    outfit: 'kurta', top: 0x8a5a7a, bottom: 0x4a3a5a, footwear: 0x5a3a2a,
    height: 1.64, build: 0.96, age: 'teen',
    jaw: 0.38, cheeks: 0.58, browRidge: 0.25, lipsFull: 0.68,
    noseW: 0.5, noseL: 0.55, eyeSize: 0.6, eyeSpace: 0.54, eyeTilt: 0.12,
    browsUp: 0.45, lashes: 0.7, browColor: 0x0f0c0a
  },
  amal: {
    skin: 0xc49266, hairStyle: 'short', hairColor: 0x121010,
    outfit: 'tshirt', top: 0x6a5a3a, bottom: 0x33383f, footwear: 0x2a2a2a,
    height: 1.7, build: 1.05, age: 'teen', beard: 'goatee',
    jaw: 0.6, cheeks: 0.44, browRidge: 0.4, lipsFull: 0.42,
    noseW: 0.5, noseL: 0.55, eyeSize: 0.5, eyeSpace: 0.5, eyeTilt: 0.02,
    browsUp: 0.32, lashes: 0.3, browColor: 0x121010
  },
  abhay: {
    skin: 0xa87850, hairStyle: 'short', hairColor: 0x101010,
    outfit: 'shirt', top: 0x3a5a4a, bottom: 0x2a2a3a, footwear: 0x2a2a2a,
    height: 1.76, build: 1.15, age: 'teen', beard: 'stubble',
    jaw: 0.75, cheeks: 0.4, browRidge: 0.5, lipsFull: 0.36,
    noseW: 0.54, noseL: 0.6, eyeSize: 0.48, eyeSpace: 0.5, eyeTilt: -0.08,
    browsUp: 0.26, lashes: 0.28, browColor: 0x101010
  },
  aiswarya: {
    skin: 0xe3bb92, hairStyle: 'ponytail', hairColor: 0x1a1410,
    outfit: 'kurti', top: 0xd07a5a, bottom: 0x5a3a4a, footwear: 0x6a4a3a,
    height: 1.58, build: 0.9, age: 'teen',
    jaw: 0.28, cheeks: 0.62, browRidge: 0.18, lipsFull: 0.6,
    noseW: 0.4, noseL: 0.44, eyeSize: 0.64, eyeSpace: 0.5, eyeTilt: 0.2,
    browsUp: 0.5, lashes: 0.8, browColor: 0x1a1410
  },
  anagha: {
    skin: 0xd4a276, hairStyle: 'bob', hairColor: 0x1c1612,
    outfit: 'kurti', top: 0x7a9ac0, bottom: 0x3a4a6a, footwear: 0x6a4a3a,
    height: 1.61, build: 0.94, age: 'teen',
    jaw: 0.32, cheeks: 0.55, browRidge: 0.2, lipsFull: 0.58,
    noseW: 0.42, noseL: 0.48, eyeSize: 0.6, eyeSpace: 0.52, eyeTilt: 0.16,
    browsUp: 0.48, lashes: 0.7, browColor: 0x1c1612
  },
  aysel: {
    skin: 0xe8c8a4, hairStyle: 'long', hairColor: 0x2e2018,
    outfit: 'kurti', top: 0xc0a05a, bottom: 0x5a4a2a, footwear: 0x7a5a3a,
    height: 1.63, build: 0.9, age: 'teen',
    jaw: 0.3, cheeks: 0.58, browRidge: 0.18, lipsFull: 0.62,
    noseW: 0.4, noseL: 0.45, eyeSize: 0.64, eyeSpace: 0.5, eyeTilt: 0.18,
    browsUp: 0.5, lashes: 0.8, browColor: 0x2e2018
  },
  firoz: {
    skin: 0x9a6a44, hairStyle: 'buzz', hairColor: 0x0c0c0c,
    outfit: 'hoodie', top: 0x4a4a6a, bottom: 0x2a2a2a, footwear: 0x2a2a2a,
    height: 1.72, build: 1.1, age: 'teen', beard: 'stubble',
    jaw: 0.7, cheeks: 0.42, browRidge: 0.45, lipsFull: 0.4,
    noseW: 0.52, noseL: 0.58, eyeSize: 0.5, eyeSpace: 0.52, eyeTilt: 0.0,
    browsUp: 0.3, lashes: 0.3, browColor: 0x0c0c0c
  },
  gouri: {
    skin: 0xd9a878, hairStyle: 'braid', hairColor: 0x161210,
    outfit: 'saree', top: 0xa05a6a, bottom: 0x5a2a3a, footwear: 0x6a4a3a,
    height: 1.57, build: 0.95, age: 'teen',
    jaw: 0.34, cheeks: 0.6, browRidge: 0.22, lipsFull: 0.64,
    noseW: 0.44, noseL: 0.48, eyeSize: 0.6, eyeSpace: 0.52, eyeTilt: 0.14,
    browsUp: 0.46, lashes: 0.72, browColor: 0x161210
  },
  joe: {
    skin: 0xcb9a6e, hairStyle: 'short', hairColor: 0x181414,
    outfit: 'tshirt', top: 0x5a6a5a, bottom: 0x33383f, footwear: 0x2e2e2e,
    height: 1.73, build: 1.06, age: 'teen',
    jaw: 0.58, cheeks: 0.46, browRidge: 0.38, lipsFull: 0.44,
    noseW: 0.5, noseL: 0.54, eyeSize: 0.52, eyeSpace: 0.5, eyeTilt: 0.05,
    browsUp: 0.34, lashes: 0.32, browColor: 0x181414
  },
  kiran: {
    skin: 0xbf8c60, hairStyle: 'short', hairColor: 0x121010,
    outfit: 'shirt', top: 0x6a4a5a, bottom: 0x2a3a4a, footwear: 0x2a2a2a,
    height: 1.69, build: 1.0, age: 'teen', beard: 'stubble',
    jaw: 0.56, cheeks: 0.44, browRidge: 0.36, lipsFull: 0.42,
    noseW: 0.48, noseL: 0.55, eyeSize: 0.52, eyeSpace: 0.5, eyeTilt: 0.04,
    browsUp: 0.32, lashes: 0.3, browColor: 0x121010
  },
  mariya: {
    skin: 0xe0b088, hairStyle: 'bob', hairColor: 0x121212,
    outfit: 'kurti', top: 0x8aa0c0, bottom: 0x4a5a7a, footwear: 0x6a4a3a,
    height: 1.59, build: 0.91, age: 'teen',
    jaw: 0.3, cheeks: 0.58, browRidge: 0.18, lipsFull: 0.6,
    noseW: 0.4, noseL: 0.46, eyeSize: 0.62, eyeSpace: 0.52, eyeTilt: 0.18,
    browsUp: 0.5, lashes: 0.76, browColor: 0x121212
  },
  soorya: {
    skin: 0x9d6c40, hairStyle: 'short', hairColor: 0x0c0c0c,
    outfit: 'tshirt', top: 0x8a7a3a, bottom: 0x3a332a, footwear: 0x2a2a2a,
    height: 1.71, build: 1.08, age: 'teen', beard: 'stubble',
    jaw: 0.64, cheeks: 0.44, browRidge: 0.42, lipsFull: 0.4,
    noseW: 0.52, noseL: 0.56, eyeSize: 0.5, eyeSpace: 0.52, eyeTilt: 0.0,
    browsUp: 0.28, lashes: 0.3, browColor: 0x0c0c0c
  }
};

export function humanLookFor(charId: string): HumanLook {
  return HUMAN_LOOKS[charId] || HUMAN_LOOKS.aravind;
}

// ---------- avatar studio library ----------

export interface SkinTone { id: string; name: string; color: number }
export const SKIN_TONES: SkinTone[] = [
  { id: 'fair', name: 'Fair', color: 0xf2d3b8 },
  { id: 'light', name: 'Light', color: 0xe3bb92 },
  { id: 'warm', name: 'Warm', color: 0xd9a678 },
  { id: 'tan', name: 'Tan', color: 0xc99268 },
  { id: 'bronze', name: 'Bronze', color: 0xb07f54 },
  { id: 'deep', name: 'Deep', color: 0x8a5a3a }
];

export interface HairColorDef { id: string; name: string; color: number }
export const HAIR_COLORS: HairColorDef[] = [
  { id: 'black', name: 'Black', color: 0x141210 },
  { id: 'darkbrown', name: 'Dark Brown', color: 0x2e1f18 },
  { id: 'brown', name: 'Brown', color: 0x4a3320 },
  { id: 'auburn', name: 'Auburn', color: 0x5a3a22 },
  { id: 'gray', name: 'Silver', color: 0x9a9a9a }
];

export interface OutfitDef {
  id: string; name: string; kind: OutfitKind;
  top: number; bottom: number; footwear?: number;
}
export const OUTFIT_LIB: OutfitDef[] = [
  { id: 'classic', name: 'Classic Teal', kind: 'kurti', top: 0x2fa8a0, bottom: 0x2a3a5a, footwear: 0x8a5a3a },
  { id: 'rose', name: 'Rose Day', kind: 'kurti', top: 0xc05a7a, bottom: 0x5a3a5a, footwear: 0x6a4a3a },
  { id: 'college', name: 'College Casual', kind: 'tshirt', top: 0x4a6a8a, bottom: 0x3a3a3a, footwear: 0x33383f },
  { id: 'festive', name: 'Festive Gold', kind: 'saree', top: 0xa05a2a, bottom: 0x8a6a2a, footwear: 0x8a5a3a },
  { id: 'evening', name: 'Evening Blue', kind: 'kurti', top: 0x3a5a8a, bottom: 0x2a2a4a, footwear: 0x2a2a2a },
  { id: 'summer', name: 'Summer Sun', kind: 'kurti', top: 0xe8c85a, bottom: 0xdadada, footwear: 0xcfcfcf },
  { id: 'rain', name: 'Monsoon Hoodie', kind: 'hoodie', top: 0x356a5a, bottom: 0x2e3340, footwear: 0x33383f }
];

export function outfitById(id: string): OutfitDef {
  return OUTFIT_LIB.find(o => o.id === id) || OUTFIT_LIB[0];
}

// Build the player's HumanLook from their saved appearance.
export function playerLook(appearance: { outfit: string; skin: number; hair: number; height: number }): HumanLook {
  const base = HUMAN_LOOKS.sishna;
  const o = outfitById(appearance.outfit);
  return {
    ...base,
    skin: appearance.skin || base.skin,
    hairColor: appearance.hair || base.hairColor,
    outfit: o.kind, top: o.top, bottom: o.bottom, footwear: o.footwear,
    height: 1.62 * Math.max(0.9, Math.min(1.1, appearance.height || 1))
  };
}

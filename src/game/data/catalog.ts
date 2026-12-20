// SISHNA WORLD — character customisation catalog
// Categories → subcategories → individual items. Every item carries a real
// parameter patch applied to the parametric human (src/game/human.ts), so
// each selection visibly changes the 3D character. Thumbnails are drawn from
// the same swatches, so no duplicated placeholder art.
import type {
  HumanLook, HairStyle, FringeStyle, HairAcc, FringeStyle as _F, MakeupLook, AccessoryLook,
  TopStyle, BotStyle, FaceShape, EyeShape, LidStyle, BrowShape, NoseShape, LipShape, ChinShape,
  BlouseStyle, SareeDrape, FootwearKind
} from './characters';

export type CatId =
  | 'hair' | 'eyes' | 'brows' | 'face' | 'sarees' | 'tops' | 'skirts' | 'bottoms'
  | 'dresses' | 'outfits' | 'makeup' | 'body' | 'footwear' | 'accessories';

export interface ItemDef {
  id: string;
  name: string;
  patch: Partial<HumanLook>;
  sw: number;      // primary thumbnail swatch
  sw2?: number;    // secondary swatch (border / pattern / trim)
}

export interface SliderDef {
  key: string;             // HumanLook numeric field (or mk./acc. path)
  name: string;
  min: number; max: number; step: number;
  isHeight?: boolean;      // height slider maps a 0..1 factor onto meters
}

export interface SubCat {
  id: string;
  name: string;
  items?: ItemDef[];
  sliders?: SliderDef[];
  swatches?: { id: string; name: string; color: number; key: string }[]; // colour chips
}

export interface Category {
  id: CatId;
  name: string;
  icon: string;
  subs: SubCat[];
}

// ---------- palette ----------
const GOLD = 0xc9a227;
const ROSEGOLD = 0xd8907a;
const SILVER = 0xc8ccd4;
const CREAM = 0xf2ead8;
const RED = 0xa4243a;
const MAROON = 0x6a1a2a;
const NAVY = 0x24365e;
const EMERALD = 0x1a6a48;
const TEAL = 0x2fa8a0;
const MAGENTA = 0xa83a6a;
const MUSTARD = 0xc9922a;
const RUST = 0xa85a2a;
const LAVENDER = 0x9a86c0;
const SKYBLUE = 0x6a9ad0;
const PINK = 0xd87898;
const CORAL = 0xe0705a;
const OLIVE = 0x6a7a3a;
const CHARCOAL = 0x2e3238;
const DENIM = 0x3e5a80;
const DENIM_LIGHT = 0x5a7aa4;
const IVORY = 0xe8e0cc;
const WHITE = 0xf2f2f0;
const BLACK = 0x1c1c20;

let uid = 0;
function it(name: string, sw: number, patch: Partial<HumanLook>, sw2?: number): ItemDef {
  return { id: `i${++uid}`, name, sw, patch, sw2 };
}

// ---------- hair item helper ----------
function hs(name: string, style: HairStyle, len: number, vol: number, fringe: FringeStyle = 'none', acc: HairAcc = 'none', sw = 0x18120e, sw2 = 0x3a3230): ItemDef {
  return it(name, sw, { hairStyle: style, hairLength: len, hairVolume: vol, fringe, hairAcc: acc }, sw2);
}

// ---------- saree helper ----------
function saree(name: string, body: number, border: number, opts: Partial<HumanLook> = {}, blouse = MAROON, sw2?: number): ItemDef {
  return it(name, body, {
    outfit: 'saree',
    bottom: body,
    top: blouse,
    blouseColor: blouse,
    sareeBorder: border,
    ...opts
  }, sw2 ?? border);
}

// ---------- top helper ----------
function top(name: string, kind: 'tshirt' | 'cropTop' | 'tank' | 'shirt' | 'blouse' | 'kurti' | 'kurta', color: number, style: TopStyle, opts: Partial<HumanLook> = {}, sw2?: number): ItemDef {
  return it(name, color, { outfit: kind, top: color, topStyle: style, botStyle: 'pants', ...opts }, sw2);
}

// ---------- skirt helper ----------
function skirt(name: string, kind: 'skirtMini' | 'skirtKnee' | 'skirtLong' | 'skirtMaxi' | 'skirtPleated' | 'skirtALine', color: number, topC: number, opts: Partial<HumanLook> = {}, sw2?: number): ItemDef {
  return it(name, color, { outfit: kind, top: topC, bottom: color, ...opts }, sw2);
}

// ---------- bottom helper (paired with a clean tank top) ----------
function bottom(name: string, color: number, style: BotStyle, topC = WHITE, opts: Partial<HumanLook> = {}, sw2?: number): ItemDef {
  return it(name, color, { outfit: 'tank', top: topC, bottom: color, botStyle: style, ...opts }, sw2);
}

// ---------- dress helper ----------
function dress(name: string, kind: 'frock' | 'dressParty' | 'dressMaxi' | 'anarkali' | 'salwar' | 'churidar' | 'kurta' | 'kurti', topC: number, bottomC: number, opts: Partial<HumanLook> = {}, sw2?: number): ItemDef {
  return it(name, topC, { outfit: kind, top: topC, bottom: bottomC, ...opts }, sw2);
}

// ---------- footwear helper ----------
function shoe(name: string, kind: FootwearKind, color: number, opts: Partial<HumanLook> = {}, sw2?: number): ItemDef {
  return it(name, color, { footwearKind: kind, footwear: color, ...opts }, sw2);
}

// ============================================================
// HAIR
// ============================================================
const HAIR: Category = {
  id: 'hair', name: 'Hair', icon: '💇‍♀️',
  subs: [
    { id: 'long', name: 'Long Hair', items: [
      hs('Classic Long', 'long', 0.55, 0.5),
      hs('Silky Waist-Length', 'long', 0.75, 0.4),
      hs('Long Curtain', 'long', 0.6, 0.5, 'curtain'),
      hs('Long Side Part', 'long', 0.62, 0.45, 'side'),
      hs('Long Blunt Fringe', 'long', 0.6, 0.55, 'straight'),
      hs('Long Full Volume', 'long', 0.66, 0.85),
      hs('Floor Sweep', 'long', 0.95, 0.5),
      hs('Long Soft Layers', 'long', 0.68, 0.6, 'none'),
      hs('Long Jasmine', 'long', 0.6, 0.5, 'none', 'gajra')
    ]},
    { id: 'medium', name: 'Medium Hair', items: [
      hs('Shoulder Classic', 'shoulder', 0.5, 0.5),
      hs('Shoulder Bouncy', 'shoulder', 0.55, 0.75),
      hs('Collarbone Cut', 'shoulder', 0.68, 0.5),
      hs('Medium Curtain', 'shoulder', 0.55, 0.55, 'curtain'),
      hs('Medium Side Sweep', 'shoulder', 0.5, 0.5, 'side'),
      hs('Medium Straight Fringe', 'shoulder', 0.55, 0.55, 'straight'),
      hs('Soft Lob', 'bob', 0.6, 0.55),
      hs('Blunt Bob', 'bob', 0.45, 0.5),
      hs('Chin Bob Curtain', 'bob', 0.5, 0.5, 'curtain')
    ]},
    { id: 'short', name: 'Short Hair', items: [
      hs('Pixie Classic', 'pixie', 0.3, 0.5),
      hs('Pixie Tidy', 'pixie', 0.25, 0.4),
      hs('Short Crop', 'short', 0.3, 0.45),
      hs('Short Feathered', 'short', 0.35, 0.55),
      hs('Spiky Edge', 'spiky', 0.3, 0.5),
      hs('Buzz Cut', 'buzz', 0.2, 0.3),
      hs('Curly Bob', 'bobCurly', 0.5, 0.6),
      hs('Short Curtain', 'short', 0.32, 0.5, 'curtain'),
      hs('Short Pixie Bow', 'pixie', 0.3, 0.5, 'none', 'bow')
    ]},
    { id: 'straight', name: 'Straight Hair', items: [
      hs('Sleek Long', 'long', 0.6, 0.3),
      hs('Glass Hair', 'long', 0.7, 0.25),
      hs('Sleek Shoulder', 'shoulder', 0.5, 0.3),
      hs('Straight Blunt', 'long', 0.55, 0.35, 'straight'),
      hs('Straight Centre Part', 'long', 0.62, 0.3, 'curtain'),
      hs('Sleek Low Tail', 'lowPonytail', 0.55, 0.3),
      hs('Straight Mid', 'shoulder', 0.55, 0.32, 'side'),
      hs('Boardroom Sleek', 'bun', 0.4, 0.35)
    ]},
    { id: 'wavy', name: 'Wavy Hair', items: [
      hs('Beach Waves', 'longWavy', 0.6, 0.6),
      hs('Deep Waves', 'longWavy', 0.7, 0.7),
      hs('Soft Shoulder Waves', 'shoulder', 0.55, 0.65),
      hs('Wavy Curtain', 'longWavy', 0.62, 0.6, 'curtain'),
      hs('Wavy Side Sweep', 'longWavy', 0.58, 0.6, 'side'),
      hs('Mermaid Waves', 'longWavy', 0.85, 0.65),
      hs('Undone Waves', 'halfUp', 0.6, 0.65),
      hs('Vintage Waves', 'longWavy', 0.66, 0.75)
    ]},
    { id: 'curly', name: 'Curly Hair', items: [
      hs('Spring Curls', 'longCurly', 0.55, 0.6),
      hs('Curl Cascade', 'longCurly', 0.75, 0.7),
      hs('Curly Bob', 'bobCurly', 0.5, 0.6),
      hs('Shoulder Curls', 'longCurly', 0.45, 0.6),
      hs('Curly Side Part', 'longCurly', 0.6, 0.65, 'side'),
      hs('Bounce & Volume', 'longCurly', 0.65, 0.9),
      hs('Curly Half-Up', 'halfUp', 0.55, 0.65),
      hs('Curly Fringe', 'longCurly', 0.6, 0.65, 'curtain')
    ]},
    { id: 'pony', name: 'Ponytails', items: [
      hs('Classic Ponytail', 'ponytail', 0.5, 0.5),
      hs('High Ponytail', 'highPonytail', 0.55, 0.5),
      hs('Low Ponytail', 'lowPonytail', 0.5, 0.45),
      hs('Sleek High Tail', 'highPonytail', 0.6, 0.3),
      hs('Sporty Tail', 'highPonytail', 0.45, 0.4),
      hs('Campus Tail', 'ponytail', 0.5, 0.5, 'side'),
      hs('Pony + Curtain', 'highPonytail', 0.5, 0.5, 'curtain'),
      hs('Long Pony', 'ponytail', 0.75, 0.5),
      hs('Half-Up Tail', 'halfUp', 0.55, 0.55)
    ]},
    { id: 'buns', name: 'Buns', items: [
      hs('Top Knot', 'bun', 0.4, 0.5),
      hs('Classic Bun', 'bun', 0.35, 0.45),
      hs('Side Bun', 'sideBun', 0.4, 0.5),
      hs('Messy Bun', 'messyBun', 0.4, 0.6),
      hs('Ballerina Bun', 'bun', 0.3, 0.4),
      hs('Soft Messy', 'messyBun', 0.45, 0.7),
      hs('Bun + Tendrils', 'bun', 0.4, 0.5, 'curtain'),
      hs('Sleek Centre Bun', 'bun', 0.35, 0.35),
      hs('High Knot', 'bun', 0.35, 0.5)
    ]},
    { id: 'braids', name: 'Braids', items: [
      hs('Classic Braid', 'braid', 0.5, 0.5),
      hs('Long Braid', 'braid', 0.8, 0.5),
      hs('Double Braids', 'doubleBraid', 0.5, 0.5),
      hs('French Braid', 'frenchBraid', 0.55, 0.5),
      hs('Crown Braid', 'crownBraid', 0.4, 0.5),
      hs('School Braids', 'doubleBraid', 0.6, 0.55),
      hs('Braid + Curtain', 'braid', 0.6, 0.5, 'curtain'),
      hs('Slim Braid', 'braid', 0.6, 0.35),
      hs('Braid & Waves', 'braid', 0.55, 0.7)
    ]},
    { id: 'traditional', name: 'Traditional Indian', items: [
      hs('Kerala Juda', 'juda', 0.4, 0.5, 'none', 'gajra'),
      hs('Juda & Jasmine', 'juda', 0.45, 0.55, 'none', 'flowers'),
      hs('Temple Braid', 'braid', 0.75, 0.55, 'none', 'flowers'),
      hs('Mopparuthal', 'juda', 0.35, 0.4),
      hs('Festive Gajra Braid', 'braid', 0.65, 0.5, 'none', 'gajra'),
      hs('Crown Mela', 'crownBraid', 0.4, 0.55, 'none', 'pin'),
      hs('Onam Knot', 'bun', 0.4, 0.5, 'none', 'flowers'),
      hs('Wedding Chignon', 'sideBun', 0.4, 0.5, 'none', 'pin'),
      hs('Classical Dance Braid', 'braid', 0.9, 0.6, 'none', 'gajra')
    ]},
    { id: 'party', name: 'Party Hairstyles', items: [
      hs('Glam High Tail', 'highPonytail', 0.65, 0.6, 'none', 'pin'),
      hs('Hollywood Waves', 'longWavy', 0.7, 0.7, 'side', 'clip'),
      hs('Sparkle Knot', 'bun', 0.4, 0.5, 'none', 'pin'),
      hs('Party Curls', 'longCurly', 0.65, 0.75),
      hs('Crown & Waves', 'crownBraid', 0.4, 0.5, 'none', 'clip'),
      hs('Half-Up Glam', 'halfUp', 0.6, 0.6, 'none', 'bow'),
      hs('Sleek Side Bun', 'sideBun', 0.4, 0.45),
      hs('Butterfly Twirl', 'shoulder', 0.55, 0.6, 'curtain', 'butterfly')
    ]},
    { id: 'casualhair', name: 'Casual Hairstyles', items: [
      hs('Everyday Pony', 'ponytail', 0.5, 0.5),
      hs('Quick Messy Bun', 'messyBun', 0.4, 0.55),
      hs('Lazy Waves', 'shoulder', 0.55, 0.6),
      hs('Coffee-Run Crop', 'pixie', 0.3, 0.5),
      hs('College Tail', 'ponytail', 0.55, 0.5, 'side'),
      hs('Sunday Half-Up', 'halfUp', 0.5, 0.55),
      hs('Errand Bob', 'bob', 0.5, 0.5),
      hs('Cycle Clip Look', 'shoulder', 0.5, 0.5, 'none', 'clip')
    ]},
    { id: 'hairacc', name: 'Hair Accessories', items: [
      it('No Accessory', 0x18120e, { hairAcc: 'none' }),
      it('Flower Cluster', 0xf6ecd8, { hairAcc: 'flowers' }, 0xe8b84a),
      it('Jasmine Gajra', 0xf6f0e2, { hairAcc: 'gajra' }),
      it('Side Clip', 0xe86a8a, { hairAcc: 'clip' }),
      it('Head Band', 0xd86a9a, { hairAcc: 'band' }),
      it('Ribbon Bow', 0xe8557a, { hairAcc: 'bow' }),
      it('Gold Pin', 0xd8b84a, { hairAcc: 'pin' }),
      it('Butterfly', 0x8ac0e8, { hairAcc: 'butterfly' })
    ]}
  ]
};

// ============================================================
// EYES
// ============================================================
const EYES: Category = {
  id: 'eyes', name: 'Eyes', icon: '👁️',
  subs: [
    { id: 'eshape', name: 'Eye Shape', items: [
      it('Almond', 0x3a2314, { eyeShape: 'almond', eyeTilt: 0.18 }),
      it('Round Doll', 0x3a2314, { eyeShape: 'round', eyeTilt: 0.1 }),
      it('Monolid', 0x3a2314, { eyeShape: 'monolid', eyeTilt: 0.08 }),
      it('Hooded', 0x3a2314, { eyeShape: 'hooded', eyeTilt: 0.12 }),
      it('Upturned', 0x3a2314, { eyeShape: 'upturned', eyeTilt: 0.2 }),
      it('Downturned', 0x3a2314, { eyeShape: 'downturned', eyeTilt: 0.1 }),
      it('Wide Almond', 0x3a2314, { eyeShape: 'almond', eyeWidth: 0.85, eyeTilt: 0.15 })
    ]},
    { id: 'esize', name: 'Eye Size', items: [
      it('Petite', 0x3a2314, { eyeSize: 0.32 }),
      it('Medium', 0x3a2314, { eyeSize: 0.5 }),
      it('Bright', 0x3a2314, { eyeSize: 0.66 }),
      it('Large', 0x3a2314, { eyeSize: 0.8 }),
      it('Doll Eyes', 0x3a2314, { eyeSize: 0.95 })
    ]},
    { id: 'ewidth', name: 'Eye Width', items: [
      it('Narrow', 0x3a2314, { eyeWidth: 0.15 }),
      it('Slim', 0x3a2314, { eyeWidth: 0.35 }),
      it('Balanced', 0x3a2314, { eyeWidth: 0.55 }),
      it('Wide', 0x3a2314, { eyeWidth: 0.8 }),
      it('Doe', 0x3a2314, { eyeWidth: 0.95 })
    ]},
    { id: 'eheight', name: 'Eye Height', items: [
      it('Slender', 0x3a2314, { eyeHeight: 0.12 }),
      it('Subtle', 0x3a2314, { eyeHeight: 0.35 }),
      it('Open', 0x3a2314, { eyeHeight: 0.58 }),
      it('Round Open', 0x3a2314, { eyeHeight: 0.85 })
    ]},
    { id: 'espace', name: 'Eye Spacing', items: [
      it('Close Set', 0x3a2314, { eyeSpace: 0.3 }),
      it('Slightly Close', 0x3a2314, { eyeSpace: 0.42 }),
      it('Balanced', 0x3a2314, { eyeSpace: 0.52 }),
      it('Slightly Wide', 0x3a2314, { eyeSpace: 0.64 }),
      it('Wide Set', 0x3a2314, { eyeSpace: 0.78 })
    ]},
    { id: 'ecolour', name: 'Eye Colour', items: [
      it('Deep Brown', 0x3a2314, { eyeColor: 0x3a2314 }),
      it('Espresso', 0x2a1a10, { eyeColor: 0x2a1a10 }),
      it('Honey', 0x7a4a20, { eyeColor: 0x7a4a20 }),
      it('Amber', 0x9a6a2a, { eyeColor: 0x9a6a2a }),
      it('Hazel', 0x6a7a3a, { eyeColor: 0x6a7a3a }),
      it('Forest Green', 0x3a7a4a, { eyeColor: 0x3a7a4a }),
      it('Storm Grey', 0x6a7a8a, { eyeColor: 0x6a7a8a }),
      it('Steel Blue', 0x4a6a9a, { eyeColor: 0x4a6a9a }),
      it('Ocean Blue', 0x2a5a9a, { eyeColor: 0x2a5a9a }),
      it('Teal Mist', 0x2a8a8a, { eyeColor: 0x2a8a8a }),
      it('Twilight Violet', 0x5a4a8a, { eyeColor: 0x5a4a8a })
    ]},
    { id: 'elid', name: 'Eyelid Style', items: [
      it('Natural', 0xd9a678, { lidStyle: 'normal' }),
      it('Double Lid', 0xd9a678, { lidStyle: 'double' }),
      it('Hooded', 0xd9a678, { lidStyle: 'hooded' }),
      it('Heavy Lid', 0xd9a678, { lidStyle: 'hooded', eyeHeight: 0.4 })
    ]},
    { id: 'elash', name: 'Eyelashes', items: [
      it('Bare', 0x120c08, { lashes: 0.05, mk: { mascara: 0 } }),
      it('Subtle', 0x120c08, { lashes: 0.25 }),
      it('Natural', 0x120c08, { lashes: 0.5 }),
      it('Long', 0x120c08, { lashes: 0.75 }),
      it('Dramatic', 0x120c08, { lashes: 1, mk: { mascara: 0.5 } })
    ]}
  ]
};

// ============================================================
// EYEBROWS
// ============================================================
const BROWS: Category = {
  id: 'brows', name: 'Eyebrows', icon: '✏️',
  subs: [
    { id: 'bshape', name: 'Shape', items: [
      it('Natural', 0x181210, { browShape: 'natural' as BrowShape }),
      it('Straight', 0x181210, { browShape: 'straight' as BrowShape }),
      it('Arched', 0x181210, { browShape: 'arched' as BrowShape }),
      it('Rounded', 0x181210, { browShape: 'rounded' as BrowShape }),
      it('Thin', 0x181210, { browShape: 'thin' as BrowShape }),
      it('Thick', 0x181210, { browShape: 'thick' as BrowShape }),
      it('Soft', 0x181210, { browShape: 'soft' as BrowShape }),
      it('Defined', 0x181210, { browShape: 'defined' as BrowShape })
    ]},
    { id: 'bthick', name: 'Thickness', items: [
      it('Feather', 0x181210, { browThickness: 0.1 }),
      it('Slim', 0x181210, { browThickness: 0.28 }),
      it('Medium', 0x181210, { browThickness: 0.45 }),
      it('Full', 0x181210, { browThickness: 0.65 }),
      it('Bold', 0x181210, { browThickness: 0.85 })
    ]},
    { id: 'blen', name: 'Length', items: [
      it('Short', 0x181210, { browLength: 0.15 }),
      it('Regular', 0x181210, { browLength: 0.45 }),
      it('Long', 0x181210, { browLength: 0.7 }),
      it('Extended', 0x181210, { browLength: 0.95 })
    ]},
    { id: 'bheight', name: 'Height', items: [
      it('Low', 0x181210, { browsUp: 0.2 }),
      it('Neutral', 0x181210, { browsUp: 0.42 }),
      it('Lifted', 0x181210, { browsUp: 0.62 }),
      it('Arched High', 0x181210, { browsUp: 0.85 })
    ]},
    { id: 'bspace', name: 'Spacing', items: [
      it('Close', 0x181210, { browSpacing: 0.25 }),
      it('Neutral', 0x181210, { browSpacing: 0.5 }),
      it('Wide', 0x181210, { browSpacing: 0.7 }),
      it('Very Wide', 0x181210, { browSpacing: 0.88 })
    ]},
    { id: 'bcolour', name: 'Colour', items: [
      it('Black', 0x141210, { browColor: 0x141210 }),
      it('Dark Brown', 0x2e1f18, { browColor: 0x2e1f18 }),
      it('Brown', 0x4a3320, { browColor: 0x4a3320 }),
      it('Soft Brown', 0x6a4a34, { browColor: 0x6a4a34 }),
      it('Auburn', 0x5a3a22, { browColor: 0x5a3a22 }),
      it('Ash', 0x7a6a5a, { browColor: 0x7a6a5a }),
      it('Silver', 0x8a8a8a, { browColor: 0x8a8a8a }),
      it('Midnight', 0x1a1a24, { browColor: 0x1a1a24 })
    ]}
  ]
};

// ============================================================
// FACE
// ============================================================
const FACE: Category = {
  id: 'face', name: 'Face', icon: '🌸',
  subs: [
    { id: 'fshape', name: 'Face Shape', items: [
      it('Oval', 0xd9a678, { faceShape: 'oval' as FaceShape }),
      it('Round', 0xd9a678, { faceShape: 'round' as FaceShape }),
      it('Heart', 0xd9a678, { faceShape: 'heart' as FaceShape }),
      it('Square', 0xd9a678, { faceShape: 'square' as FaceShape }),
      it('Long', 0xd9a678, { faceShape: 'long' as FaceShape }),
      it('Diamond', 0xd9a678, { faceShape: 'diamond' as FaceShape })
    ]},
    { id: 'fhead', name: 'Forehead', items: [
      it('Petite', 0xd9a678, { forehead: 0.15 }),
      it('Balanced', 0xd9a678, { forehead: 0.4 }),
      it('Broad', 0xd9a678, { forehead: 0.65 }),
      it('High', 0xd9a678, { forehead: 0.9 })
    ]},
    { id: 'fcheek', name: 'Cheeks', items: [
      it('Hollow', 0xd9a678, { cheekFull: 0.12 }),
      it('Soft', 0xd9a678, { cheekFull: 0.4 }),
      it('Full', 0xd9a678, { cheekFull: 0.65 }),
      it('Apple', 0xd9a678, { cheekFull: 0.9 })
    ]},
    { id: 'fcheekbone', name: 'Cheekbones', items: [
      it('Gentle', 0xd9a678, { cheeks: 0.25 }),
      it('Soft', 0xd9a678, { cheeks: 0.45 }),
      it('Sculpted', 0xd9a678, { cheeks: 0.62 }),
      it('High & Sharp', 0xd9a678, { cheeks: 0.85 })
    ]},
    { id: 'fjaw', name: 'Jawline', items: [
      it('Delicate', 0xd9a678, { jaw: 0.12 }),
      it('Soft', 0xd9a678, { jaw: 0.3 }),
      it('Defined', 0xd9a678, { jaw: 0.5 }),
      it('Strong', 0xd9a678, { jaw: 0.7 }),
      it('Chiselled', 0xd9a678, { jaw: 0.88 })
    ]},
    { id: 'fchin', name: 'Chin', items: [
      it('Small Round', 0xd9a678, { chinSize: 0.2, chinShape: 'round' as ChinShape }),
      it('Round', 0xd9a678, { chinSize: 0.45, chinShape: 'round' as ChinShape }),
      it('Pointed', 0xd9a678, { chinSize: 0.55, chinShape: 'pointed' as ChinShape }),
      it('Strong Pointed', 0xd9a678, { chinSize: 0.75, chinShape: 'pointed' as ChinShape }),
      it('Square', 0xd9a678, { chinSize: 0.6, chinShape: 'square' as ChinShape })
    ]},
    { id: 'fnose', name: 'Nose Shape', items: [
      it('Straight', 0xd9a678, { noseShape: 'straight' as NoseShape }),
      it('Button', 0xd9a678, { noseShape: 'button' as NoseShape }),
      it('Aquiline', 0xd9a678, { noseShape: 'aquiline' as NoseShape }),
      it('Wide', 0xd9a678, { noseShape: 'wide' as NoseShape }),
      it('Narrow', 0xd9a678, { noseShape: 'narrow' as NoseShape }),
      it('Petite Button', 0xd9a678, { noseShape: 'button' as NoseShape, noseW: 0.3, noseL: 0.35 })
    ]},
    { id: 'fnose2', name: 'Nose Size', items: [
      it('Petite', 0xd9a678, { noseW: 0.25, noseL: 0.3 }),
      it('Small', 0xd9a678, { noseW: 0.4, noseL: 0.42 }),
      it('Balanced', 0xd9a678, { noseW: 0.52, noseL: 0.52 }),
      it('Prominent', 0xd9a678, { noseW: 0.68, noseL: 0.68 }),
      it('Bold', 0xd9a678, { noseW: 0.85, noseL: 0.82 })
    ]},
    { id: 'fnosedetail', name: 'Nose Detail', sliders: [
      { key: 'noseBridge', name: 'Bridge', min: 0, max: 1, step: 0.05 },
      { key: 'noseTip', name: 'Tip', min: 0, max: 1, step: 0.05 },
      { key: 'nostrilW', name: 'Nostrils', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'flips', name: 'Lips', items: [
      it('Heart', 0x8a4a42, { lipShape: 'heart' as LipShape }),
      it('Full', 0x8a4a42, { lipShape: 'full' as LipShape }),
      it('Wide', 0x8a4a42, { lipShape: 'wide' as LipShape }),
      it('Thin', 0x8a4a42, { lipShape: 'thin' as LipShape }),
      it('Cupid Bow', 0x8a4a42, { lipShape: 'bow' as LipShape }),
      it('Full & Wide', 0x8a4a42, { lipShape: 'full' as LipShape, lipWidth: 0.75 })
    ]},
    { id: 'flipsdetail', name: 'Lip Detail', sliders: [
      { key: 'lipUpper', name: 'Upper lip', min: 0, max: 1, step: 0.05 },
      { key: 'lipLower', name: 'Lower lip', min: 0, max: 1, step: 0.05 },
      { key: 'lipWidth', name: 'Width', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'fears', name: 'Ears', items: [
      it('Petite', 0xd9a678, { earSize: 0.1 }),
      it('Small', 0xd9a678, { earSize: 0.28 }),
      it('Balanced', 0xd9a678, { earSize: 0.42 }),
      it('Prominent', 0xd9a678, { earSize: 0.72 })
    ], sliders: [
      { key: 'earPos', name: 'Position', min: -1, max: 1, step: 0.1 }
    ]}
  ]
};

// ============================================================
// SAREES — 15 collections + styling controls
// ============================================================
const SAREES: Category = {
  id: 'sarees', name: 'Sarees', icon: '🥻',
  subs: [
    { id: 'kasavu', name: 'Kerala Kasavu', items: [
      saree('Classic Kasavu', CREAM, GOLD, { sareeSheen: 0.12, blouseColor: MAROON, top: MAROON }),
      saree('Kasavu Gold Wide', CREAM, GOLD, { sareeSheen: 0.12, sareeBorderW: 0.9, blouseColor: EMERALD, top: EMERALD }),
      saree('Kasavu Green Kara', CREAM, EMERALD, { sareeSheen: 0.1, blouseColor: EMERALD, top: EMERALD }),
      saree('Kasavu Purple Kara', CREAM, 0x6a3a7a, { sareeSheen: 0.1, blouseColor: 0x6a3a7a, top: 0x6a3a7a }),
      saree('Kasavu Maroon Kara', CREAM, MAROON, { sareeSheen: 0.1, blouseColor: MAROON, top: MAROON }),
      saree('Onam Special', CREAM, GOLD, { sareeSheen: 0.2, sareeBorderW: 0.6, blouseColor: MUSTARD, top: MUSTARD, pattern: 'dots', patternColor: GOLD })
    ]},
    { id: 'kerala', name: 'Kerala Traditional', items: [
      saree('Temple Border', IVORY, RED, { sareeSheen: 0.15, sareeBorderW: 0.7, blouseColor: RED, top: RED }),
      saree('Set Saree Green', IVORY, EMERALD, { sareeSheen: 0.12, blouseColor: EMERALD, top: EMERALD }),
      saree('Mundu Style', CREAM, 0x8a6a2a, { sareeSheen: 0.1, blouseColor: MUSTARD, top: MUSTARD }),
      saree('Kerala Wedding', IVORY, GOLD, { sareeSheen: 0.3, sareeBorderW: 0.8, blouseColor: RED, top: RED, pattern: 'dots', patternColor: GOLD }),
      saree('Chuttu Konchu', CREAM, MAROON, { sareeSheen: 0.18, sareeDrape: 'gujarati', blouseColor: MAROON, top: MAROON }),
      saree('Thevam', IVORY, 0x2a5a3a, { sareeSheen: 0.14, blouseColor: 0x2a5a3a, top: 0x2a5a3a })
    ]},
    { id: 'cotton', name: 'Cotton Sarees', items: [
      saree('Sky Cotton', SKYBLUE, WHITE, { sareeSheen: 0, blouseColor: WHITE, top: WHITE }),
      saree('Mustard Cotton', MUSTARD, MAROON, { sareeSheen: 0, blouseColor: MAROON, top: MAROON }),
      saree('Olive Cotton', OLIVE, CREAM, { sareeSheen: 0, blouseColor: CREAM, top: CREAM }),
      saree('Indigo Cotton', 0x32406a, WHITE, { sareeSheen: 0, blouseColor: WHITE, top: WHITE, pattern: 'stripes', patternColor: WHITE }),
      saree('Terra Cotton', RUST, CREAM, { sareeSheen: 0, blouseColor: CREAM, top: CREAM }),
      saree('Check Cotton', 0x4a6a5a, CREAM, { sareeSheen: 0, blouseColor: CREAM, top: CREAM, pattern: 'checks', patternColor: CREAM })
    ]},
    { id: 'silk', name: 'Silk Sarees', items: [
      saree('Royal Magenta Silk', MAGENTA, GOLD, { sareeSheen: 0.8, blouseColor: NAVY, top: NAVY }),
      saree('Emerald Silk', EMERALD, GOLD, { sareeSheen: 0.8, blouseColor: GOLD, top: GOLD }),
      saree('Peacock Silk', 0x1a5a7a, GOLD, { sareeSheen: 0.8, blouseColor: MAGENTA, top: MAGENTA }),
      saree('Ruby Silk', 0x8a1a2e, GOLD, { sareeSheen: 0.8, blouseColor: GOLD, top: GOLD }),
      saree('Ivory Silk', CREAM, GOLD, { sareeSheen: 0.7, blouseColor: MAROON, top: MAROON }),
      saree('Violet Silk', 0x5a3a8a, GOLD, { sareeSheen: 0.8, blouseColor: GOLD, top: GOLD })
    ]},
    { id: 'kanchi', name: 'Kanchipuram Silk', items: [
      saree('Kanchi Bridal Red', RED, GOLD, { sareeSheen: 0.9, sareeBorderW: 0.85, blouseColor: GOLD, top: GOLD, pattern: 'dots', patternColor: GOLD }),
      saree('Kanchi Emerald', EMERALD, 0x8a2a3a, { sareeSheen: 0.9, sareeBorderW: 0.7, blouseColor: RED, top: RED }),
      saree('Kanchi Royal Blue', 0x1a2a6a, GOLD, { sareeSheen: 0.9, blouseColor: GOLD, top: GOLD, pattern: 'block', patternColor: GOLD }),
      saree('Kanchi Purple', 0x4a1a5a, MUSTARD, { sareeSheen: 0.9, blouseColor: MUSTARD, top: MUSTARD }),
      saree('Kanchi Arakku', 0x5a1a2a, CREAM, { sareeSheen: 0.85, blouseColor: CREAM, top: CREAM }),
      saree('Kanchi Yellow', 0xd8a83a, MAROON, { sareeSheen: 0.9, blouseColor: MAROON, top: MAROON })
    ]},
    { id: 'banarasi', name: 'Banarasi Silk', items: [
      saree('Banarasi Zari', MAROON, GOLD, { sareeSheen: 0.9, pattern: 'floral', patternColor: GOLD, blouseColor: GOLD, top: GOLD }),
      saree('Banarasi Royal', NAVY, GOLD, { sareeSheen: 0.9, pattern: 'block', patternColor: GOLD, blouseColor: RED, top: RED }),
      saree('Banarasi Deep Purple', 0x3a1a4a, GOLD, { sareeSheen: 0.9, pattern: 'floral', patternColor: 0xd8c0e8, blouseColor: GOLD, top: GOLD }),
      saree('Banarasi Forest', 0x1a3a2a, GOLD, { sareeSheen: 0.9, pattern: 'dots', patternColor: GOLD, blouseColor: RED, top: RED }),
      saree('Banarasi Wine', 0x5a1a3a, SILVER, { sareeSheen: 0.85, pattern: 'floral', patternColor: SILVER, blouseColor: SILVER, top: SILVER }),
      saree('Banarasi Tanchoi', 0x2a2a4a, 0xc0a0d0, { sareeSheen: 0.9, pattern: 'block', patternColor: 0xc0a0d0, blouseColor: 0xc0a0d0, top: 0xc0a0d0 })
    ]},
    { id: 'designer', name: 'Designer Sarees', items: [
      saree('Rosewood Designer', 0x9a5a6a, ROSEGOLD, { sareeSheen: 0.6, blouseColor: BLACK, top: BLACK, pattern: 'dots', patternColor: ROSEGOLD }),
      saree('Midnight sequin', NAVY, SILVER, { sareeSheen: 0.7, pattern: 'dots', patternColor: SILVER, blouseColor: SILVER, top: SILVER }),
      saree('Pastel Ombre', 0xc0b0d8, 0x8a7ab0, { sareeSheen: 0.5, blouseColor: 0x8a7ab0, top: 0x8a7ab0 }),
      saree('Ruffle Chic', PINK, WHITE, { sareeSheen: 0.4, blouseColor: WHITE, top: WHITE }),
      saree('Concept Coral', CORAL, TEAL, { sareeSheen: 0.5, blouseColor: TEAL, top: TEAL }),
      saree('Geometric Muse', 0x2a3a4a, 0xd8a83a, { sareeSheen: 0.55, pattern: 'checks', patternColor: 0xd8a83a, blouseColor: 0xd8a83a, top: 0xd8a83a })
    ]},
    { id: 'wedding', name: 'Wedding Sarees', items: [
      saree('Bridal Classic', RED, GOLD, { sareeSheen: 1, sareeBorderW: 0.9, pattern: 'dots', patternColor: GOLD, blouseColor: GOLD, top: GOLD, acc: { necklace: 'temple', bangles: 'stack' }, mk: { bindi: 'traditional', bindiColor: RED } }),
      saree('Bridal Kanchi', RED, GOLD, { sareeSheen: 1, sareeBorderW: 1, pattern: 'block', patternColor: GOLD, blouseColor: MAROON, top: MAROON, acc: { necklace: 'temple', bangles: 'kada', earrings: 'jhumka' }, mk: { bindi: 'traditional' } }),
      saree('Ivory Wedding', IVORY, GOLD, { sareeSheen: 0.9, pattern: 'floral', patternColor: GOLD, blouseColor: GOLD, top: GOLD, acc: { necklace: 'layered', earrings: 'chandbali' } }),
      saree('Royal Maroon', MAROON, GOLD, { sareeSheen: 1, pattern: 'floral', patternColor: GOLD, blouseColor: GOLD, top: GOLD }),
      saree('Twin Pallu', RED, GOLD, { sareeSheen: 0.9, sareeDrape: 'bengali', pattern: 'dots', patternColor: GOLD, blouseColor: GOLD, top: GOLD }),
      saree('Gujari Wedding', RED, GOLD, { sareeSheen: 0.95, sareeDrape: 'gujarati', blouseColor: EMERALD, top: EMERALD, acc: { necklace: 'layered' } })
    ]},
    { id: 'festival', name: 'Festival Sarees', items: [
      saree('Onam Gold', CREAM, GOLD, { sareeSheen: 0.4, blouseColor: MUSTARD, top: MUSTARD, acc: { bangles: 'stack' }, hairAcc: 'gajra' as never }),
      saree('Vishu Bright', MUSTARD, MAROON, { sareeSheen: 0.5, blouseColor: MAROON, top: MAROON }),
      saree('Diwali Glow', 0xb86a1a, GOLD, { sareeSheen: 0.7, pattern: 'dots', patternColor: GOLD, blouseColor: RED, top: RED }),
      saree('Navratri Pink', PINK, GOLD, { sareeSheen: 0.6, pattern: 'dots', patternColor: GOLD, blouseColor: MAGENTA, top: MAGENTA }),
      saree('Deepavali Purple', 0x5a2a7a, GOLD, { sareeSheen: 0.65, blouseColor: GOLD, top: GOLD }),
      saree('Harvest Green', OLIVE, CREAM, { sareeSheen: 0.3, blouseColor: CREAM, top: CREAM })
    ]},
    { id: 'party', name: 'Party Wear Sarees', items: [
      saree('Cocktail Teal', TEAL, SILVER, { sareeSheen: 0.6, blouseColor: SILVER, top: SILVER }),
      saree('Neon Night', 0xe84a8a, NAVY, { sareeSheen: 0.55, blouseColor: NAVY, top: NAVY }),
      saree('Champagne', 0xd8c0a0, GOLD, { sareeSheen: 0.65, pattern: 'dots', patternColor: GOLD, blouseColor: GOLD, top: GOLD }),
      saree('Sapphire Soiree', 0x2a3a8a, SILVER, { sareeSheen: 0.7, blouseColor: SILVER, top: SILVER }),
      saree('Black Tie', BLACK, GOLD, { sareeSheen: 0.7, pattern: 'dots', patternColor: GOLD, blouseColor: GOLD, top: GOLD }),
      saree('Blush Evening', 0xe0a8b0, ROSEGOLD, { sareeSheen: 0.6, blouseColor: ROSEGOLD, top: ROSEGOLD })
    ]},
    { id: 'printed', name: 'Printed Sarees', items: [
      saree('Kalamkari', IVORY, MAROON, { pattern: 'floral', patternColor: 0x8a4a2a, sareeSheen: 0.1, blouseColor: MAROON, top: MAROON }),
      saree('Block Print', 0xd8e0d0, NAVY, { pattern: 'block', patternColor: NAVY, sareeSheen: 0, blouseColor: NAVY, top: NAVY }),
      saree('Polka Pop', WHITE, RED, { pattern: 'dots', patternColor: RED, sareeSheen: 0.1, blouseColor: RED, top: RED }),
      saree('Stripe Story', SKYBLUE, WHITE, { pattern: 'stripes', patternColor: WHITE, sareeSheen: 0.1, blouseColor: WHITE, top: WHITE }),
      saree('Ikat Tie', 0x6a5a8a, 0x3a3a6a, { pattern: 'checks', patternColor: 0x3a3a6a, sareeSheen: 0.1, blouseColor: 0x3a3a6a, top: 0x3a3a6a }),
      saree('Batic Bloom', 0xe0c8a8, 0xa85a2a, { pattern: 'floral', patternColor: 0xa85a2a, sareeSheen: 0.1, blouseColor: 0xa85a2a, top: 0xa85a2a })
    ]},
    { id: 'floral', name: 'Floral Sarees', items: [
      saree('Rose Garden', 0xe8c8d0, 0xa83a5a, { pattern: 'floral', patternColor: 0xa83a5a, sareeSheen: 0.3, blouseColor: 0xa83a5a, top: 0xa83a5a }),
      saree('Jasmine Field', CREAM, 0x6a8a4a, { pattern: 'floral', patternColor: 0x6a8a4a, sareeSheen: 0.2, blouseColor: 0x6a8a4a, top: 0x6a8a4a }),
      saree('Blue Blossom', 0xc0d0e8, 0x3a5a8a, { pattern: 'floral', patternColor: 0x3a5a8a, sareeSheen: 0.3, blouseColor: 0x3a5a8a, top: 0x3a5a8a }),
      saree('Marigold Meadow', 0xf0d8a0, 0xc97a1a, { pattern: 'floral', patternColor: 0xc97a1a, sareeSheen: 0.3, blouseColor: 0xc97a1a, top: 0xc97a1a }),
      saree('Lotus Lake', 0xe0b8c8, MAGENTA, { pattern: 'floral', patternColor: MAGENTA, sareeSheen: 0.35, blouseColor: MAGENTA, top: MAGENTA }),
      saree('Night Blooms', NAVY, 0xc0a0d8, { pattern: 'floral', patternColor: 0xc0a0d8, sareeSheen: 0.4, blouseColor: 0xc0a0d8, top: 0xc0a0d8 })
    ]},
    { id: 'embroidered', name: 'Embroidered Sarees', items: [
      saree('Zari Work', 0x8a2a3a, GOLD, { pattern: 'dots', patternColor: GOLD, sareeSheen: 0.7, blouseColor: GOLD, top: GOLD }),
      saree('Resham Threads', EMERALD, 0xd8b84a, { pattern: 'floral', patternColor: 0xd8b84a, sareeSheen: 0.5, blouseColor: 0xd8b84a, top: 0xd8b84a }),
      saree('Mirror Work', 0x2a4a6a, SILVER, { pattern: 'dots', patternColor: SILVER, sareeSheen: 0.6, blouseColor: SILVER, top: SILVER }),
      saree('Kundan Embroidery', 0x6a1a4a, 0xe8c84a, { pattern: 'dots', patternColor: 0xe8c84a, sareeSheen: 0.7, blouseColor: 0xe8c84a, top: 0xe8c84a }),
      saree('Pearl Border', 0x8a8ab0, WHITE, { pattern: 'dots', patternColor: WHITE, sareeSheen: 0.5, blouseColor: WHITE, top: WHITE }),
      saree('Gota Patti', 0xe0a83a, RED, { pattern: 'dots', patternColor: RED, sareeSheen: 0.6, blouseColor: RED, top: RED })
    ]},
    { id: 'modern', name: 'Modern Sarees', items: [
      saree('Minimal Grey', 0x9aa0a8, CHARCOAL, { sareeSheen: 0.2, blouseColor: CHARCOAL, top: CHARCOAL }),
      saree('Monochrome', WHITE, BLACK, { sareeSheen: 0.3, blouseColor: BLACK, top: BLACK }),
      saree('Pastel Mint', 0xb8d8c8, EMERALD, { sareeSheen: 0.25, blouseColor: EMERALD, top: EMERALD }),
      saree('Sunset Drape', 0xe8a87a, 0xa83a6a, { sareeSheen: 0.35, blouseColor: 0xa83a6a, top: 0xa83a6a }),
      saree('Urban Teal', TEAL, CHARCOAL, { sareeSheen: 0.3, blouseColor: CHARCOAL, top: CHARCOAL }),
      saree('Pantone Coral', CORAL, WHITE, { sareeSheen: 0.3, blouseColor: WHITE, top: WHITE })
    ]},
    { id: 'casualsaree', name: 'Casual Sarees', items: [
      saree('Daily Comfort', 0x8aa0b0, WHITE, { sareeSheen: 0, blouseColor: WHITE, top: WHITE }),
      saree('Home Cotton', 0xc0b0a0, MAROON, { sareeSheen: 0, blouseColor: MAROON, top: MAROON }),
      saree('Market Morning', 0xa8c0a0, 0x5a7a4a, { sareeSheen: 0, blouseColor: 0x5a7a4a, top: 0x5a7a4a }),
      saree('College Cotton', SKYBLUE, NAVY, { sareeSheen: 0, blouseColor: NAVY, top: NAVY }),
      saree('Terracotta Day', RUST, CREAM, { sareeSheen: 0, blouseColor: CREAM, top: CREAM }),
      saree('Lavender Lite', LAVENDER, WHITE, { sareeSheen: 0.1, blouseColor: WHITE, top: WHITE })
    ]},
    { id: 'sareestyle', name: 'Saree Styling', items: [
      it('Nivi Drape', GOLD, { sareeDrape: 'nivi' as SareeDrape, outfit: 'saree' }),
      it('Gujarati Drape', GOLD, { sareeDrape: 'gujarati' as SareeDrape, outfit: 'saree' }),
      it('Bengali Drape', GOLD, { sareeDrape: 'bengali' as SareeDrape, outfit: 'saree' }),
      it('Blouse Sleeveless', MAROON, { blouseStyle: 'sleeveless' as BlouseStyle, outfit: 'saree' }),
      it('Blouse Cap Sleeve', MAROON, { blouseStyle: 'cap' as BlouseStyle, outfit: 'saree' }),
      it('Blouse Half Sleeve', MAROON, { blouseStyle: 'half' as BlouseStyle, outfit: 'saree' }),
      it('Blouse Full Sleeve', MAROON, { blouseStyle: 'full' as BlouseStyle, outfit: 'saree' })
    ], swatches: [
      { id: 'sc1', name: 'Saree colour', color: RED, key: 'bottom' },
      { id: 'sc2', name: 'Border colour', color: GOLD, key: 'sareeBorder' },
      { id: 'sc3', name: 'Pallu colour', color: GOLD, key: 'sareePallu' },
      { id: 'sc4', name: 'Blouse colour', color: MAROON, key: 'blouseColor' },
      { id: 'sc5', name: 'Pattern colour', color: GOLD, key: 'patternColor' }
    ], sliders: [
      { key: 'sareeSheen', name: 'Fabric sheen', min: 0, max: 1, step: 0.05 },
      { key: 'sareeBorderW', name: 'Border width', min: 0, max: 1, step: 0.05 }
    ]}
  ]
};

// ============================================================
// TOPS
// ============================================================
const TOPS: Category = {
  id: 'tops', name: 'Tops', icon: '👚',
  subs: [
    { id: 'tshirts', name: 'T-Shirts', items: [
      top('White Tee', 'tshirt', WHITE, 'short'),
      top('Teal Campus Tee', 'tshirt', TEAL, 'short'),
      top('Coral Tee', 'tshirt', CORAL, 'short'),
      top('Navy Tee', 'tshirt', NAVY, 'short'),
      top('Striped Tee', 'tshirt', WHITE, 'short', { pattern: 'stripes', patternColor: NAVY }, NAVY)
    ]},
    { id: 'casualtops', name: 'Casual Tops', items: [
      top('Sky Casual', 'tshirt', SKYBLUE, 'short'),
      top('Mint Casual', 'tshirt', 0xb8d8c8, 'short'),
      top('Lav Casual', 'tshirt', LAVENDER, 'short'),
      top('Olive Casual', 'tank', OLIVE, 'sleeveless'),
      top('Peach Casual', 'tshirt', 0xe8b8a0, 'half')
    ]},
    { id: 'crops', name: 'Crop Tops', items: [
      top('Classic Crop', 'cropTop', BLACK, 'crop'),
      top('Denim Crop', 'cropTop', DENIM, 'crop'),
      top('Rose Crop', 'cropTop', PINK, 'crop'),
      top('Sporty Crop', 'cropTop', TEAL, 'crop'),
      top('Sleeveless Crop', 'cropTop', WHITE, 'crop')
    ]},
    { id: 'shirts', name: 'Shirts', items: [
      top('White Shirt', 'shirt', WHITE, 'full', { topStyle: 'shirt' }),
      top('Blue Oxford', 'shirt', SKYBLUE, 'full', { topStyle: 'shirt' }),
      top('Pastel Shirt', 'shirt', 0xe8e4d8, 'full', { topStyle: 'shirt' }),
      top('Checked Shirt', 'shirt', 0x6a8a6a, 'full', { topStyle: 'shirt', pattern: 'checks', patternColor: WHITE }, WHITE),
      top('Linen Shirt', 'shirt', 0xd8d0b8, 'half', { topStyle: 'shirt' })
    ]},
    { id: 'blouses', name: 'Blouses', items: [
      top('Silk Blouse', 'blouse', IVORY, 'short'),
      top('Bow Blouse', 'blouse', 0xe8b8c8, 'short'),
      top('Office Blouse', 'blouse', 0x8a9ab0, 'short'),
      top('Lace Look', 'blouse', WHITE, 'sleeveless'),
      top('Emerald Blouse', 'blouse', EMERALD, 'short')
    ]},
    { id: 'fullsleeve', name: 'Full-Sleeve Tops', items: [
      top('Charcoal Full', 'tshirt', CHARCOAL, 'full'),
      top('Wine Full', 'tshirt', 0x6a2a3a, 'full'),
      top('Forest Full', 'tshirt', 0x2a4a3a, 'full'),
      top('Rust Full', 'tshirt', RUST, 'full'),
      top('Navy Full', 'tshirt', NAVY, 'full')
    ]},
    { id: 'halfsleeve', name: 'Half-Sleeve Tops', items: [
      top('Half-Sleeve Cream', 'tshirt', CREAM, 'half'),
      top('Half-Sleeve Teal', 'tshirt', TEAL, 'half'),
      top('Half-Sleeve Coral', 'tshirt', CORAL, 'half'),
      top('Half-Sleeve Denim', 'tshirt', DENIM_LIGHT, 'half'),
      top('Half-Sleeve Plum', 'tshirt', 0x6a3a5a, 'half')
    ]},
    { id: 'sleeveless', name: 'Sleeveless Tops', items: [
      top('Summer Tank', 'tank', WHITE, 'sleeveless'),
      top('Sunshine Tank', 'tank', 0xe8c85a, 'sleeveless'),
      top('Ocean Tank', 'tank', 0x4a8ac0, 'sleeveless'),
      top('Bloom Tank', 'tank', PINK, 'sleeveless', { pattern: 'floral', patternColor: WHITE }, WHITE),
      top('Noir Tank', 'tank', BLACK, 'sleeveless')
    ]},
    { id: 'traditionaltops', name: 'Traditional Tops', items: [
      top('Kurti Classic', 'kurti', TEAL, 'full'),
      top('Kurti Rose', 'kurti', 0xc05a7a, 'full'),
      top('Kurti Mustard', 'kurti', MUSTARD, 'full'),
      top('Kurta Ivory', 'kurta', IVORY, 'full'),
      top('Kurti Printed', 'kurti', 0x6a9ad0, 'full', { pattern: 'block', patternColor: WHITE }, WHITE)
    ]},
    { id: 'designertops', name: 'Designer Tops', items: [
      top('Satin Blouse', 'blouse', 0xc0a0d8, 'short'),
      top('Silk Camisole', 'tank', 0xd8c0a0, 'sleeveless'),
      top('Structured Top', 'shirt', 0x2a3a4a, 'full', { topStyle: 'shirt' }),
      top('Sequin Night', 'tank', NAVY, 'sleeveless', { pattern: 'dots', patternColor: SILVER }, SILVER),
      top('Sculpted White', 'blouse', WHITE, 'sleeveless')
    ]},
    { id: 'partytops', name: 'Party Wear Tops', items: [
      top('Glitz Gold', 'tank', GOLD, 'sleeveless'),
      top('Berry Night', 'tank', 0x6a1a3a, 'sleeveless'),
      top('Sparkle Silver', 'tank', SILVER, 'sleeveless'),
      top('Velvet Plum', 'blouse', 0x4a1a4a, 'short'),
      top('Neon Pop', 'cropTop', 0xe84a8a, 'crop')
    ]}
  ]
};

// ============================================================
// SKIRTS
// ============================================================
const SKIRTS: Category = {
  id: 'skirts', name: 'Skirts', icon: '👗',
  subs: [
    { id: 'miniskirt', name: 'Mini Skirts', items: [
      skirt('Denim Mini', 'skirtMini', DENIM, WHITE),
      skirt('Black Mini', 'skirtMini', BLACK, PINK),
      skirt('Red Mini', 'skirtMini', RED, WHITE),
      skirt('Pleated Mini', 'skirtMini', NAVY, WHITE, { skirtPleats: 0.7 }),
      skirt('Plaid Mini', 'skirtMini', 0x8a3a3a, WHITE, { pattern: 'checks', patternColor: CREAM }, CREAM)
    ]},
    { id: 'knee', name: 'Knee-Length Skirts', items: [
      skirt('Office Knee', 'skirtKnee', CHARCOAL, WHITE),
      skirt('Teal Knee', 'skirtKnee', TEAL, WHITE),
      skirt('Burgundy Knee', 'skirtKnee', 0x6a2a3a, CREAM),
      skirt('A-Line Knee', 'skirtKnee', MUSTARD, WHITE, { skirtFlare: 0.6 }),
      skirt('Floral Knee', 'skirtKnee', 0xe8c8d0, WHITE, { pattern: 'floral', patternColor: 0xa83a5a }, 0xa83a5a)
    ]},
    { id: 'longskirt', name: 'Long Skirts', items: [
      skirt('Boho Long', 'skirtLong', 0x8a5a6a, IVORY, { skirtFlare: 0.5 }),
      skirt('Denim Long', 'skirtLong', DENIM, WHITE),
      skirt('Emerald Long', 'skirtLong', EMERALD, CREAM),
      skirt('Summer Long', 'skirtLong', 0xe8c85a, WHITE, { pattern: 'floral', patternColor: WHITE }, WHITE),
      skirt('Wine Long', 'skirtLong', 0x5a1a2e, CREAM)
    ]},
    { id: 'maxi', name: 'Maxi Skirts', items: [
      skirt('Flowy Maxi', 'skirtMaxi', LAVENDER, WHITE, { skirtFlare: 0.6 }),
      skirt('Sunset Maxi', 'skirtMaxi', CORAL, WHITE, { skirtFlare: 0.55 }),
      skirt('Forest Maxi', 'skirtMaxi', 0x2a4a3a, CREAM, { skirtFlare: 0.6 }),
      skirt('Print Maxi', 'skirtMaxi', 0x4a6a8a, WHITE, { skirtFlare: 0.6, pattern: 'floral', patternColor: WHITE }, WHITE),
      skirt('Navy Maxi', 'skirtMaxi', NAVY, WHITE, { skirtFlare: 0.5 })
    ]},
    { id: 'pleated', name: 'Pleated Skirts', items: [
      skirt('Tennis Pleats', 'skirtPleated', WHITE, TEAL, { skirtPleats: 1 }),
      skirt('Navy Pleats', 'skirtPleated', NAVY, WHITE, { skirtPleats: 1 }),
      skirt('Metallic Pleats', 'skirtPleated', SILVER, BLACK, { skirtPleats: 1 }),
      skirt('Rose Pleats', 'skirtPleated', PINK, WHITE, { skirtPleats: 0.9 }),
      skirt('Emerald Pleats', 'skirtPleated', EMERALD, CREAM, { skirtPleats: 1 })
    ]},
    { id: 'aline', name: 'A-Line Skirts', items: [
      skirt('Classic A-Line', 'skirtALine', RED, WHITE, { skirtFlare: 0.6 }),
      skirt('Mustard A-Line', 'skirtALine', MUSTARD, WHITE, { skirtFlare: 0.55 }),
      skirt('Sky A-Line', 'skirtALine', SKYBLUE, WHITE, { skirtFlare: 0.6 }),
      skirt('Cocoa A-Line', 'skirtALine', 0x6a4a3a, CREAM, { skirtFlare: 0.5 }),
      skirt('Polka A-Line', 'skirtALine', NAVY, WHITE, { skirtFlare: 0.6, pattern: 'dots', patternColor: WHITE }, WHITE)
    ]},
    { id: 'floralskirt', name: 'Floral Skirts', items: [
      skirt('Rose Print', 'skirtKnee', 0xe8b8c8, WHITE, { pattern: 'floral', patternColor: 0xa83a5a }, 0xa83a5a),
      skirt('Meadow Long', 'skirtLong', 0xc8d8b0, WHITE, { pattern: 'floral', patternColor: 0x5a7a4a }, 0x5a7a4a),
      skirt('Sunflower Maxi', 'skirtMaxi', 0xe8d898, WHITE, { pattern: 'floral', patternColor: 0xc97a1a }, 0xc97a1a),
      skirt('Blue Bloom', 'skirtKnee', 0xb0c8e0, WHITE, { pattern: 'floral', patternColor: 0x3a5a8a }, 0x3a5a8a),
      skirt('Poppy Mini', 'skirtMini', 0xe0a8a8, WHITE, { pattern: 'floral', patternColor: RED }, RED)
    ]},
    { id: 'tradskirt', name: 'Traditional Skirts', items: [
      skirt('Langa Maroon', 'skirtLong', MAROON, MUSTARD, { skirtFlare: 0.7, pattern: 'dots', patternColor: GOLD }, GOLD),
      skirt('Pattu Emerald', 'skirtLong', EMERALD, GOLD, { skirtFlare: 0.7, sareeBorderW: 0, pattern: 'dots', patternColor: GOLD }, GOLD),
      skirt('Ghagra Royal', 'skirtMaxi', 0x4a1a6a, GOLD, { skirtFlare: 0.8, pattern: 'block', patternColor: GOLD }, GOLD),
      skirt('Kerala Set Mundu', 'skirtLong', CREAM, GOLD, { pattern: 'dots', patternColor: GOLD }, GOLD),
      skirt('Festive Pink Ghagra', 'skirtMaxi', PINK, GOLD, { skirtFlare: 0.75, pattern: 'dots', patternColor: GOLD }, GOLD)
    ]},
    { id: 'designerskirt', name: 'Designer Skirts', items: [
      skirt('Sculpt White', 'skirtALine', WHITE, BLACK, { skirtFlare: 0.65 }),
      skirt('Satin Plum', 'skirtKnee', 0x4a2a5a, WHITE, { skirtFlare: 0.4 }),
      skirt('Asymmetric Teal', 'skirtKnee', TEAL, BLACK, { skirtFlare: 0.5, skirtPleats: 0.5 }),
      skirt('Gold Evening', 'skirtLong', GOLD, BLACK, { skirtFlare: 0.55 }),
      skirt('Ombre Maxi', 'skirtMaxi', 0x8a7ab0, WHITE, { skirtFlare: 0.6, pattern: 'block', patternColor: 0xd0c8e8 }, 0xd0c8e8)
    ]},
    { id: 'partyskirt', name: 'Party Wear Skirts', items: [
      skirt('Sequin Mini', 'skirtMini', SILVER, BLACK, { skirtPleats: 0.4 }),
      skirt('Glitter Knee', 'skirtKnee', GOLD, BLACK, { skirtFlare: 0.45 }),
      skirt('Neon Night', 'skirtPleated', 0xe84a8a, BLACK, { skirtPleats: 1 }),
      skirt('Satin Rouge', 'skirtALine', RED, BLACK, { skirtFlare: 0.55 }),
      skirt('Disco Long', 'skirtLong', 0x6a4a8a, BLACK, { skirtFlare: 0.5, pattern: 'dots', patternColor: SILVER }, SILVER)
    ]}
  ]
};

// ============================================================
// BOTTOMS
// ============================================================
const BOTTOMS: Category = {
  id: 'bottoms', name: 'Bottoms', icon: '👖',
  subs: [
    { id: 'jeans', name: 'Jeans', items: [
      bottom('Classic Blue Jeans', DENIM, 'pants', WHITE),
      bottom('Dark Wash Jeans', 0x2a3a55, 'pants', WHITE),
      bottom('Stone Wash Jeans', DENIM_LIGHT, 'pants', WHITE),
      bottom('Black Jeans', 0x22262c, 'pants', WHITE),
      bottom('Sunday Jeans', 0x4a5a75, 'pants', TEAL)
    ]},
    { id: 'skinny', name: 'Skinny Jeans', items: [
      bottom('Midnight Skinny', 0x1e2a3d, 'leggings', WHITE),
      bottom('Classic Skinny', DENIM, 'leggings', WHITE),
      bottom('Grey Skinny', 0x5a5f66, 'leggings', WHITE),
      bottom('Black Skinny', 0x1a1c20, 'leggings', PINK),
      bottom('Wine Skinny', 0x5a2a3a, 'leggings', WHITE)
    ]},
    { id: 'straightjeans', name: 'Straight Jeans', items: [
      bottom('Straight Indigo', 0x34506e, 'pants', WHITE),
      bottom('Straight Fade', 0x5878a0, 'pants', WHITE),
      bottom('Straight Charcoal', 0x3a3f46, 'pants', TEAL),
      bottom('Straight Ivory', IVORY, 'pants', EMERALD),
      bottom('Straight Olive', OLIVE, 'pants', WHITE)
    ]},
    { id: 'wideleg', name: 'Wide-Leg Jeans', items: [
      bottom('Wide-Light Wash', DENIM_LIGHT, 'wide', WHITE),
      bottom('Wide Classic', DENIM, 'wide', WHITE),
      bottom('Wide Ecru', 0xd8d0c0, 'wide', EMERALD),
      bottom('Wide Black', 0x22262c, 'wide', WHITE),
      bottom('Wide Sky', SKYBLUE, 'wide', WHITE)
    ]},
    { id: 'trousers', name: 'Trousers', items: [
      bottom('Office Charcoal', CHARCOAL, 'pants', WHITE),
      bottom('Office Navy', NAVY, 'pants', WHITE),
      bottom('Camel Trousers', 0xa87a4a, 'pants', WHITE),
      bottom('Grey Pinstripe', 0x5a5f66, 'pants', WHITE, { pattern: 'stripes', patternColor: 0x2a2e34 }, 0x2a2e34),
      bottom('Ivory Trousers', IVORY, 'pants', TEAL)
    ]},
    { id: 'leggings', name: 'Leggings', items: [
      bottom('Active Black', 0x1c1e22, 'leggings', TEAL),
      bottom('Active Navy', NAVY, 'leggings', WHITE),
      bottom('Active Maroon', 0x6a2a3a, 'leggings', WHITE),
      bottom('Active Grey', 0x4a4f56, 'leggings', PINK),
      bottom('Active Forest', 0x2a4a3a, 'leggings', WHITE)
    ]},
    { id: 'palazzos', name: 'Palazzos', items: [
      bottom('Ivory Palazzo', IVORY, 'palazzo', MUSTARD),
      bottom('Teal Palazzo', TEAL, 'palazzo', WHITE),
      bottom('Coral Palazzo', CORAL, 'palazzo', WHITE),
      bottom('Printed Palazzo', 0x8a5a7a, 'palazzo', CREAM, { pattern: 'floral', patternColor: CREAM }, CREAM),
      bottom('Emerald Palazzo', EMERALD, 'palazzo', GOLD)
    ]},
    { id: 'casualpants', name: 'Casual Pants', items: [
      bottom('Beige Chinos', 0xc8b898, 'pants', WHITE),
      bottom('Olive Cargo', OLIVE, 'pants', WHITE),
      bottom('Grey Joggers', 0x6a6f76, 'pants', TEAL),
      bottom('Coral Pants', CORAL, 'pants', WHITE),
      bottom('Lav Pants', LAVENDER, 'pants', WHITE)
    ]},
    { id: 'traditionalbottoms', name: 'Traditional Bottoms', items: [
      bottom('Salwar Ivory', IVORY, 'wide', 0x8a2f3f),
      bottom('Churidar Teal', TEAL, 'leggings', GOLD),
      bottom('Churidar Maroon', MAROON, 'leggings', GOLD),
      bottom('Pattiala Rose', PINK, 'wide', EMERALD),
      bottom('Mundu Cream', CREAM, 'wide', GOLD)
    ]},
    { id: 'shorts', name: 'Shorts', items: [
      bottom('Denim Shorts', DENIM_LIGHT, 'shorts', WHITE),
      bottom('White Shorts', WHITE, 'shorts', TEAL),
      bottom('Coral Shorts', CORAL, 'shorts', WHITE),
      bottom('Navy Shorts', NAVY, 'shorts', WHITE),
      bottom('Olive Shorts', OLIVE, 'shorts', WHITE)
    ]}
  ]
};

// ============================================================
// DRESSES
// ============================================================
const DRESSES: Category = {
  id: 'dresses', name: 'Dresses', icon: '🧵',
  subs: [
    { id: 'casualdress', name: 'Casual Dresses', items: [
      dress('Sundress Yellow', 'frock', 0xe8c85a, 0xe8c85a, { pattern: 'dots', patternColor: WHITE }, WHITE),
      dress('Denim Day Dress', 'frock', DENIM_LIGHT, DENIM_LIGHT),
      dress('Mint Casual', 'frock', 0xb8d8c8, 0xb8d8c8),
      dress('Coral Casual', 'frock', CORAL, CORAL),
      dress('Stripe Casual', 'frock', WHITE, WHITE, { pattern: 'stripes', patternColor: NAVY }, NAVY)
    ]},
    { id: 'partydress', name: 'Party Dresses', items: [
      dress('Little Black', 'dressParty', BLACK, BLACK, { dressFlare: 0.4 }),
      dress('Berry Cocktail', 'dressParty', 0x6a1a3a, 0x6a1a3a, { dressFlare: 0.45 }),
      dress('Gold Shimmer', 'dressParty', GOLD, GOLD, { dressFlare: 0.4, pattern: 'dots', patternColor: 0xf2d98a }, 0xf2d98a),
      dress('Silver Sparkle', 'dressParty', SILVER, SILVER, { dressFlare: 0.4 }),
      dress('Neon Night', 'dressParty', 0xe84a8a, 0xe84a8a, { dressFlare: 0.45 })
    ]},
    { id: 'longdress', name: 'Long Dresses', items: [
      dress('Evening Rose', 'dressMaxi', 0xc05a7a, 0xc05a7a, { dressFlare: 0.5 }),
      dress('Emerald Evening', 'dressMaxi', EMERALD, EMERALD, { dressFlare: 0.55 }),
      dress('Navy Flow', 'dressMaxi', NAVY, NAVY, { dressFlare: 0.5 }),
      dress('Blush Flow', 'dressMaxi', 0xe0a8b0, 0xe0a8b0, { dressFlare: 0.55 }),
      dress('Plum Flow', 'dressMaxi', 0x5a2a5a, 0x5a2a5a, { dressFlare: 0.5 })
    ]},
    { id: 'shortdress', name: 'Short Dresses', items: [
      dress('Sunshine Short', 'dressParty', 0xe8c85a, 0xe8c85a, { dressFlare: 0.5 }),
      dress('Cherry Short', 'dressParty', RED, RED, { dressFlare: 0.5 }),
      dress('Sky Short', 'dressParty', SKYBLUE, SKYBLUE, { dressFlare: 0.5 }),
      dress('Polka Short', 'dressParty', WHITE, WHITE, { dressFlare: 0.5, pattern: 'dots', patternColor: RED }, RED),
      dress('Lav Short', 'dressParty', LAVENDER, LAVENDER, { dressFlare: 0.5 })
    ]},
    { id: 'maxidress', name: 'Maxi Dresses', items: [
      dress('Boho Maxi', 'dressMaxi', 0x8a5a6a, 0x8a5a6a, { dressFlare: 0.65, pattern: 'floral', patternColor: CREAM }, CREAM),
      dress('Beach Maxi', 'dressMaxi', WHITE, WHITE, { dressFlare: 0.65, pattern: 'floral', patternColor: SKYBLUE }, SKYBLUE),
      dress('Terracotta Maxi', 'dressMaxi', RUST, RUST, { dressFlare: 0.6 }),
      dress('Olive Maxi', 'dressMaxi', OLIVE, OLIVE, { dressFlare: 0.6 }),
      dress('Twilight Maxi', 'dressMaxi', 0x3a3a6a, 0x3a3a6a, { dressFlare: 0.65 })
    ]},
    { id: 'floraldress', name: 'Floral Dresses', items: [
      dress('Rose Garden Dress', 'frock', 0xe8c8d0, 0xe8c8d0, { pattern: 'floral', patternColor: 0xa83a5a }, 0xa83a5a),
      dress('Meadow Dress', 'dressMaxi', 0xd8e0c0, 0xd8e0c0, { dressFlare: 0.6, pattern: 'floral', patternColor: 0x5a7a4a }, 0x5a7a4a),
      dress('Poppy Dress', 'frock', WHITE, WHITE, { pattern: 'floral', patternColor: RED }, RED),
      dress('Blue Bloom Dress', 'dressMaxi', 0xc0d0e8, 0xc0d0e8, { dressFlare: 0.6, pattern: 'floral', patternColor: 0x3a5a8a }, 0x3a5a8a),
      dress('Marigold Dress', 'frock', 0xf0d8a0, 0xf0d8a0, { pattern: 'floral', patternColor: 0xc97a1a }, 0xc97a1a)
    ]},
    { id: 'traddress', name: 'Traditional Dresses', items: [
      dress('Kerala Kasavu Frock', 'frock', CREAM, CREAM, { dressFlare: 0.5, pattern: 'dots', patternColor: GOLD }, GOLD),
      dress('Chettinad Cotton', 'frock', RUST, RUST, { pattern: 'checks', patternColor: CREAM }, CREAM),
      dress('Handloom Green', 'frock', EMERALD, EMERALD, { dressFlare: 0.5, pattern: 'stripes', patternColor: GOLD }, GOLD),
      dress('Set Saree Frock', 'frock', IVORY, IVORY, { dressFlare: 0.5, pattern: 'dots', patternColor: MAROON }, MAROON),
      dress('Festive Frock', 'frock', PINK, PINK, { dressFlare: 0.55, pattern: 'dots', patternColor: GOLD }, GOLD)
    ]},
    { id: 'anarkali', name: 'Anarkali', items: [
      dress('Classic Anarkali', 'anarkali', MAGENTA, GOLD, { dressFlare: 0.8, pattern: 'dots', patternColor: GOLD }, GOLD),
      dress('Royal Blue Anarkali', 'anarkali', NAVY, GOLD, { dressFlare: 0.8 }),
      dress('Emerald Anarkali', 'anarkali', EMERALD, GOLD, { dressFlare: 0.75 }),
      dress('Ivory Anarkali', 'anarkali', IVORY, MAROON, { dressFlare: 0.8 }),
      dress('Wine Anarkali', 'anarkali', 0x5a1a2e, GOLD, { dressFlare: 0.85 })
    ]},
    { id: 'salwar', name: 'Salwar Suits', items: [
      dress('Punjabi Salwar', 'salwar', 0x8a2f3f, IVORY, { dressFlare: 0.4 }),
      dress('Teal Salwar', 'salwar', TEAL, TEAL, { dressFlare: 0.4 }),
      dress('Mustard Salwar', 'salwar', MUSTARD, IVORY, { dressFlare: 0.45 }),
      dress('Printed Salwar', 'salwar', SKYBLUE, WHITE, { dressFlare: 0.4, pattern: 'block', patternColor: WHITE }, WHITE),
      dress('Patiala Pink', 'salwar', PINK, WHITE, { dressFlare: 0.5 })
    ]},
    { id: 'churidar', name: 'Churidars', items: [
      dress('Classic Churidar', 'churidar', TEAL, WHITE),
      dress('Maroon Churidar', 'churidar', MAROON, CREAM),
      dress('Emerald Churidar', 'churidar', EMERALD, GOLD),
      dress('Ivory Churidar', 'churidar', IVORY, GOLD),
      dress('Navy Churidar', 'churidar', NAVY, SILVER)
    ]},
    { id: 'kurtas', name: 'Kurtas', items: [
      dress('Classic Teal Kurta', 'kurta', TEAL, NAVY),
      dress('Ivory Kurta', 'kurta', IVORY, WHITE),
      dress('Mustard Kurta', 'kurta', MUSTARD, WHITE),
      dress('Printed Kurta', 'kurta', 0x6a9ad0, WHITE, { pattern: 'block', patternColor: WHITE }, WHITE),
      dress('Festive Kurta', 'kurta', 0xc05a7a, GOLD)
    ]},
    { id: 'festivedress', name: 'Festive Dresses', items: [
      dress('Onam Frock', 'frock', CREAM, CREAM, { dressFlare: 0.55, pattern: 'dots', patternColor: GOLD }, GOLD),
      dress('Diwali Anarkali', 'anarkali', 0xb86a1a, GOLD, { dressFlare: 0.8 }),
      dress('Navratri Ghagra', 'anarkali', PINK, GOLD, { dressFlare: 0.85 }),
      dress('Christmas Red', 'frock', RED, RED, { dressFlare: 0.5, pattern: 'dots', patternColor: WHITE }, WHITE),
      dress('Eid Emerald', 'anarkali', EMERALD, GOLD, { dressFlare: 0.8 })
    ]},
    { id: 'weddingdress', name: 'Wedding Dresses', items: [
      dress('Bridal Anarkali', 'anarkali', RED, GOLD, { dressFlare: 0.9, pattern: 'dots', patternColor: GOLD }, GOLD, ),
      dress('Ivory Wedding Maxi', 'dressMaxi', IVORY, IVORY, { dressFlare: 0.7, pattern: 'floral', patternColor: GOLD }, GOLD),
      dress('Rose Wedding', 'dressMaxi', 0xd88a9a, 0xd88a9a, { dressFlare: 0.7 }),
      dress('Reception Gown', 'dressMaxi', NAVY, NAVY, { dressFlare: 0.75 }),
      dress('Golden Bridal', 'anarkali', GOLD, RED, { dressFlare: 0.9 })
    ]}
  ]
};

// ============================================================
// COMPLETE OUTFITS
// ============================================================
const OUTFITS: Category = {
  id: 'outfits', name: 'Outfits', icon: '✨',
  subs: [
    { id: 'everyday', name: 'Everyday Wear', items: [
      it('Comfy Classic', TEAL, { outfit: 'kurti', top: TEAL, bottom: NAVY, footwearKind: 'flats' as FootwearKind, footwear: 0x8a5a3a }),
      it('Soft Sunday', PINK, { outfit: 'tshirt', top: PINK, bottom: WHITE, botStyle: 'pants', footwearKind: 'sneakers' as FootwearKind, footwear: WHITE }),
      it('Errand Set', SKYBLUE, { outfit: 'tshirt', top: SKYBLUE, bottom: DENIM, botStyle: 'pants', footwearKind: 'flats' as FootwearKind, footwear: 0x6a4a3a }),
      it('Home Comfort', LAVENDER, { outfit: 'kurti', top: LAVENDER, bottom: WHITE, footwearKind: 'sandals' as FootwearKind, footwear: 0x8a5a3a })
    ]},
    { id: 'college', name: 'College Wear', items: [
      it('Campus Casual', NAVY, { outfit: 'tshirt', top: NAVY, bottom: DENIM, botStyle: 'pants', footwearKind: 'sneakers' as FootwearKind, footwear: WHITE }),
      it('College Kurta', TEAL, { outfit: 'kurta', top: TEAL, bottom: WHITE, botStyle: 'pants', footwearKind: 'juttis' as FootwearKind, footwear: 0x8a5a3a }),
      it('Denim & Tee', WHITE, { outfit: 'tshirt', top: WHITE, bottom: DENIM_LIGHT, botStyle: 'pants', footwearKind: 'sneakers' as FootwearKind, footwear: 0x33383f }),
      it('Library Layers', 0x6a9ad0, { outfit: 'kurti', top: 0x6a9ad0, bottom: CHARCOAL, footwearKind: 'flats' as FootwearKind, footwear: BLACK })
    ]},
    { id: 'casualoutfit', name: 'Casual Wear', items: [
      it('Park Stroll', OLIVE, { outfit: 'tshirt', top: OLIVE, bottom: 0xc8b898, botStyle: 'pants', footwearKind: 'sneakers' as FootwearKind, footwear: WHITE }),
      it('Cafe Meet', CORAL, { outfit: 'skirtKnee', top: WHITE, bottom: CORAL, footwearKind: 'flats' as FootwearKind, footwear: 0x8a5a3a }),
      it('Beach Day', SKYBLUE, { outfit: 'tank', top: SKYBLUE, bottom: WHITE, botStyle: 'shorts', footwearKind: 'sandals' as FootwearKind, footwear: 0x8a5a3a }),
      it('Movie Night', CHARCOAL, { outfit: 'tshirt', top: CHARCOAL, bottom: 0x1a1c20, botStyle: 'leggings', footwearKind: 'sneakers' as FootwearKind, footwear: WHITE })
    ]},
    { id: 'keralatraditional', name: 'Traditional Kerala Wear', items: [
      it('Onam Kasavu', CREAM, { outfit: 'saree', top: MUSTARD, bottom: CREAM, sareeBorder: GOLD, sareeSheen: 0.2, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, hairAcc: 'gajra' as never, acc: { bangles: 'stack' } }),
      it('Temple Visit', IVORY, { outfit: 'saree', top: RED, bottom: IVORY, sareeBorder: RED, footwearKind: 'sandals' as FootwearKind, footwear: GOLD, mk: { bindi: 'traditional' } }),
      it('Set Mundu Style', CREAM, { outfit: 'kurti', top: CREAM, bottom: GOLD, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, hairAcc: 'flowers' as never }),
      it('Festive Kerala', CREAM, { outfit: 'saree', top: EMERALD, bottom: CREAM, sareeBorder: EMERALD, sareeSheen: 0.3, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, acc: { earrings: 'jhumka' } })
    ]},
    { id: 'ethnic', name: 'Indian Ethnic Wear', items: [
      it('Banarasi Evening', MAROON, { outfit: 'saree', top: GOLD, bottom: MAROON, sareeBorder: GOLD, sareeSheen: 0.9, pattern: 'floral', patternColor: GOLD, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { necklace: 'layered', earrings: 'chandbali' } }),
      it('Anarkali Grace', MAGENTA, { outfit: 'anarkali', top: MAGENTA, bottom: GOLD, dressFlare: 0.8, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, acc: { earrings: 'jhumka' } }),
      it('Salwar Simplicity', EMERALD, { outfit: 'salwar', top: EMERALD, bottom: IVORY, footwearKind: 'juttis' as FootwearKind, footwear: 0x8a5a3a }),
      it('Churidar Classic', TEAL, { outfit: 'churidar', top: TEAL, bottom: WHITE, footwearKind: 'juttis' as FootwearKind, footwear: 0x8a5a3a })
    ]},
    { id: 'festivaloutfit', name: 'Festival Wear', items: [
      it('Diwali Lights', 0xb86a1a, { outfit: 'saree', top: RED, bottom: 0xb86a1a, sareeBorder: GOLD, sareeSheen: 0.7, pattern: 'dots', patternColor: GOLD, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { necklace: 'temple', bangles: 'stack' }, mk: { bindi: 'traditional' } }),
      it('Vishu Gold', MUSTARD, { outfit: 'kurti', top: MUSTARD, bottom: MAROON, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, hairAcc: 'flowers' as never }),
      it('Dance Night', PINK, { outfit: 'anarkali', top: PINK, bottom: GOLD, dressFlare: 0.85, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { earrings: 'jhumka', bangles: 'stack' } }),
      it('Onam Celebrate', CREAM, { outfit: 'saree', top: GOLD, bottom: CREAM, sareeBorder: GOLD, sareeSheen: 0.4, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, hairAcc: 'gajra' as never })
    ]},
    { id: 'partyoutfit', name: 'Party Wear', items: [
      it('Little Black Dress', BLACK, { outfit: 'dressParty', top: BLACK, bottom: BLACK, dressFlare: 0.4, footwearKind: 'heels' as FootwearKind, footwear: BLACK, heelH: 0.8, acc: { earrings: 'drops', necklace: 'chain' } }),
      it('Sequin Soiree', NAVY, { outfit: 'dressParty', top: NAVY, bottom: NAVY, dressFlare: 0.45, pattern: 'dots', patternColor: SILVER, footwearKind: 'heels' as FootwearKind, footwear: SILVER, heelH: 0.9 }),
      it('Cocktail Saree', TEAL, { outfit: 'saree', top: SILVER, bottom: TEAL, sareeBorder: SILVER, sareeSheen: 0.6, footwearKind: 'heels' as FootwearKind, footwear: SILVER, acc: { earrings: 'drops' } }),
      it('Rooftop Glam', 0xe84a8a, { outfit: 'skirtPleated', top: BLACK, bottom: 0xe84a8a, skirtPleats: 1, footwearKind: 'heels' as FootwearKind, footwear: BLACK })
    ]},
    { id: 'weddingoutfit', name: 'Wedding Wear', items: [
      it('Bridal Red', RED, { outfit: 'saree', top: GOLD, bottom: RED, sareeBorder: GOLD, sareeSheen: 1, sareeBorderW: 0.9, pattern: 'dots', patternColor: GOLD, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { necklace: 'temple', earrings: 'jhumka', bangles: 'kada' }, mk: { bindi: 'traditional', lipColor: RED }, hairAcc: 'gajra' as never }),
      it('Ivory Bride', IVORY, { outfit: 'saree', top: GOLD, bottom: IVORY, sareeBorder: GOLD, sareeSheen: 0.9, pattern: 'floral', patternColor: GOLD, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { necklace: 'layered', earrings: 'chandbali' } }),
      it('Reception Shine', MAROON, { outfit: 'anarkali', top: MAROON, bottom: GOLD, dressFlare: 0.9, footwearKind: 'heels' as FootwearKind, footwear: GOLD, acc: { necklace: 'layered', earrings: 'drops' } }),
      it('Mehendi Green', EMERALD, { outfit: 'anarkali', top: EMERALD, bottom: GOLD, dressFlare: 0.85, footwearKind: 'juttis' as FootwearKind, footwear: GOLD, hairAcc: 'flowers' as never })
    ]},
    { id: 'summer', name: 'Summer Wear', items: [
      it('Beach Breeze', WHITE, { outfit: 'tank', top: WHITE, bottom: 0xe8c85a, botStyle: 'skirt', footwearKind: 'sandals' as FootwearKind, footwear: 0xc9a875 }),
      it('Citrus Sundress', 0xe8c85a, { outfit: 'frock', top: 0xe8c85a, bottom: 0xe8c85a, pattern: 'floral', patternColor: WHITE, footwearKind: 'sandals' as FootwearKind, footwear: 0xc9a875 }),
      it('Coral Summer', CORAL, { outfit: 'skirtKnee', top: WHITE, bottom: CORAL, footwearKind: 'flats' as FootwearKind, footwear: 0xc9a875 }),
      it('Sky Summer', SKYBLUE, { outfit: 'frock', top: SKYBLUE, bottom: SKYBLUE, footwearKind: 'sandals' as FootwearKind, footwear: WHITE })
    ]},
    { id: 'winter', name: 'Winter Wear', items: [
      it('Cosy Layers', 0x356a5a, { outfit: 'hoodie', top: 0x356a5a, bottom: 0x2e3340, botStyle: 'pants', footwearKind: 'boots' as FootwearKind, footwear: 0x3a2e28 }),
      it('Cocoa Evening', 0x6a4a3a, { outfit: 'dressMaxi', top: 0x6a4a3a, bottom: 0x6a4a3a, dressFlare: 0.5, footwearKind: 'boots' as FootwearKind, footwear: 0x3a2e28 }),
      it('Evergreen Walk', 0x2a4a3a, { outfit: 'kurta', top: 0x2a4a3a, bottom: CHARCOAL, footwearKind: 'boots' as FootwearKind, footwear: 0x2a2620 }),
      it('Plum Winter', 0x5a2a5a, { outfit: 'tshirt', top: 0x5a2a5a, bottom: 0x1a1c20, botStyle: 'leggings', footwearKind: 'boots' as FootwearKind, footwear: BLACK })
    ]}
  ]
};

// ============================================================
// MAKEUP
// ============================================================
const MAKEUP: Category = {
  id: 'makeup', name: 'Makeup', icon: '💄',
  subs: [
    { id: 'foundation', name: 'Foundation & Finish', items: [
      it('Bare Skin', 0xd9a678, { mk: { finish: 'none' } }),
      it('Natural', 0xd9a678, { mk: { finish: 'natural' } }),
      it('Matte Portrait', 0xd9a678, { mk: { finish: 'matte' } }),
      it('Dewy Glow', 0xd9a678, { mk: { finish: 'dewy' } })
    ]},
    { id: 'blush', name: 'Blush', items: [
      it('Soft Rose', 0xe89aa8, { mk: { blush: 0xe89aa8, blushI: 0.35 } }),
      it('Peach Pop', 0xe8a878, { mk: { blush: 0xe8a878, blushI: 0.4 } }),
      it('Coral Cheeks', 0xe87a68, { mk: { blush: 0xe87a68, blushI: 0.45 } }),
      it('Berry Blush', 0xa85a7a, { mk: { blush: 0xa85a7a, blushI: 0.4 } }),
      it('Party Glow', 0xe87a8a, { mk: { blush: 0xe87a8a, blushI: 0.75 } }),
      it('No Blush', 0xd9a678, { mk: { blushI: 0 } })
    ]},
    { id: 'lipstick', name: 'Lipstick', items: [
      it('Classic Red', RED, { mk: { lipColor: RED, lipGloss: 0.3 } }),
      it('Cherry Gloss', 0xc23a4a, { mk: { lipColor: 0xc23a4a, lipGloss: 0.7 } }),
      it('Rose Nude', 0xc07a6a, { mk: { lipColor: 0xc07a6a, lipGloss: 0.4 } }),
      it('Berry Wine', 0x8a2a4a, { mk: { lipColor: 0x8a2a4a, lipGloss: 0.3 } }),
      it('Coral Pink', 0xe0705a, { mk: { lipColor: 0xe0705a, lipGloss: 0.5 } }),
      it('Maroon Matte', MAROON, { mk: { lipColor: MAROON, lipGloss: 0.05 } }),
      it('Peach Nude', 0xd89a7a, { mk: { lipColor: 0xd89a7a, lipGloss: 0.5 } }),
      it('Brick Red', 0xa8422a, { mk: { lipColor: 0xa8422a, lipGloss: 0.2 } }),
      it('Plum', 0x6a2a4a, { mk: { lipColor: 0x6a2a4a, lipGloss: 0.3 } }),
      it('Bare Lips', 0x8a4a42, { mk: { lipColor: undefined as never, lipGloss: 0 } })
    ]},
    { id: 'lipgloss', name: 'Lip Gloss', items: [
      it('Clear Shine', 0xe8b0a8, { mk: { lipGloss: 0.9 } }),
      it('Pearl Gloss', 0xe8c0b8, { mk: { lipGloss: 0.7 } }),
      it('Soft Gloss', 0xe0a8a0, { mk: { lipGloss: 0.45 } }),
      it('Matte Lips', 0xc08078, { mk: { lipGloss: 0 } })
    ]},
    { id: 'eyeliner', name: 'Eyeliner', items: [
      it('No Liner', 0x120c08, { mk: { eyeliner: 'none' } }),
      it('Thin Line', 0x120c08, { mk: { eyeliner: 'thin' } }),
      it('Winged', 0x120c08, { mk: { eyeliner: 'winged' } }),
      it('Bold Drama', 0x120c08, { mk: { eyeliner: 'bold' } })
    ]},
    { id: 'kajal', name: 'Kajal', items: [
      it('None', 0x100a08, { mk: { kajal: 0 } }),
      it('Light Touch', 0x100a08, { mk: { kajal: 0.3 } }),
      it('Defined', 0x100a08, { mk: { kajal: 0.6 } }),
      it('Smoky', 0x100a08, { mk: { kajal: 0.9, eyeliner: 'thin' } })
    ]},
    { id: 'eyeshadow', name: 'Eyeshadow', items: [
      it('Champagne', 0xd8c0a0, { mk: { eyeshadow: 0xd8c0a0, eyeshadowI: 0.4 } }),
      it('Rose Dust', 0xe0a8a8, { mk: { eyeshadow: 0xe0a8a8, eyeshadowI: 0.45 } }),
      it('Bronze', 0xa87848, { mk: { eyeshadow: 0xa87848, eyeshadowI: 0.5 } }),
      it('Emerald Smoke', 0x3a6a5a, { mk: { eyeshadow: 0x3a6a5a, eyeshadowI: 0.55 } }),
      it('Sapphire Night', 0x3a4a8a, { mk: { eyeshadow: 0x3a4a8a, eyeshadowI: 0.6 } }),
      it('Plum Smoke', 0x5a3a6a, { mk: { eyeshadow: 0x5a3a6a, eyeshadowI: 0.6 } }),
      it('Gold Festive', GOLD, { mk: { eyeshadow: GOLD, eyeshadowI: 0.6 } }),
      it('No Shadow', 0xd9a678, { mk: { eyeshadow: undefined as never, eyeshadowI: 0 } })
    ]},
    { id: 'mascara', name: 'Mascara', items: [
      it('None', 0x120c08, { mk: { mascara: 0 } }),
      it('Light Coat', 0x120c08, { mk: { mascara: 0.25 } }),
      it('Volume', 0x120c08, { mk: { mascara: 0.55 } }),
      it('Drama', 0x120c08, { mk: { mascara: 0.9 } })
    ]},
    { id: 'browmakeup', name: 'Eyebrow Makeup', items: [
      it('Natural Brows', 0x181210, { mk: { browMakeup: 0 } }),
      it('Filled', 0x181210, { mk: { browMakeup: 0.4 } }),
      it('Bold Brows', 0x181210, { mk: { browMakeup: 0.8 } })
    ]},
    { id: 'highlighter', name: 'Highlighter', items: [
      it('None', 0xfff2e0, { mk: { highlight: 0 } }),
      it('Subtle Glow', 0xfff2e0, { mk: { highlight: 0.3 } }),
      it('Lit From Within', 0xfff2e0, { mk: { highlight: 0.6 } }),
      it('Festive Shine', 0xffe8c8, { mk: { highlight: 0.9 } })
    ]},
    { id: 'bindi', name: 'Bindi', items: [
      it('No Bindi', RED, { mk: { bindi: 'none' } }),
      it('Red Dot', RED, { mk: { bindi: 'dot', bindiColor: RED } }),
      it('Small Maroon', MAROON, { mk: { bindi: 'small', bindiColor: MAROON } }),
      it('Traditional', RED, { mk: { bindi: 'traditional', bindiColor: RED } }),
      it('Gold Festive', GOLD, { mk: { bindi: 'dot', bindiColor: GOLD } })
    ]},
    { id: 'presets', name: 'Makeup Presets', items: [
      it('No Makeup', 0xd9a678, { mk: { finish: 'none', blushI: 0, lipColor: undefined as never, eyeshadow: undefined as never, eyeliner: 'none', kajal: 0, mascara: 0, highlight: 0, bindi: 'none' } }),
      it('Natural Day', 0xe89aa8, { mk: { finish: 'natural', blush: 0xe89aa8, blushI: 0.3, lipColor: 0xc07a6a, lipGloss: 0.4, eyeliner: 'thin', kajal: 0.2, mascara: 0.2, highlight: 0.25, bindi: 'none', eyeshadow: undefined as never } }),
      it('Everyday Fresh', 0xe8a878, { mk: { finish: 'dewy', blush: 0xe8a878, blushI: 0.4, lipColor: 0xe0705a, lipGloss: 0.5, eyeliner: 'winged', kajal: 0.4, mascara: 0.5, highlight: 0.4, bindi: 'none' } }),
      it('Traditional Kerala', RED, { mk: { finish: 'natural', blush: 0xe87a68, blushI: 0.45, lipColor: RED, lipGloss: 0.3, eyeliner: 'bold', kajal: 0.7, mascara: 0.5, bindi: 'traditional', bindiColor: RED, highlight: 0.3, eyeshadow: GOLD, eyeshadowI: 0.4 } }),
      it('Festive Glam', GOLD, { mk: { finish: 'dewy', blush: 0xe87a8a, blushI: 0.55, lipColor: 0xc23a4a, lipGloss: 0.6, eyeliner: 'winged', kajal: 0.6, mascara: 0.8, highlight: 0.7, eyeshadow: GOLD, eyeshadowI: 0.6, bindi: 'dot', bindiColor: RED } }),
      it('Party Night', 0x5a3a6a, { mk: { finish: 'matte', blush: 0xa85a7a, blushI: 0.5, lipColor: 0x8a2a4a, lipGloss: 0.2, eyeliner: 'bold', kajal: 0.9, mascara: 0.9, highlight: 0.5, eyeshadow: 0x5a3a6a, eyeshadowI: 0.7, bindi: 'none' } })
    ]}
  ]
};

// ============================================================
// BODY
// ============================================================
const BODY: Category = {
  id: 'body', name: 'Body', icon: '🧍‍♀️',
  subs: [
    { id: 'bheight', name: 'Height', sliders: [
      { key: 'height', name: 'Height', min: 1.5, max: 1.74, step: 0.01, isHeight: true }
    ]},
    { id: 'boverall', name: 'Overall Size', sliders: [
      { key: 'build', name: 'Overall build', min: 0.86, max: 1.12, step: 0.02 }
    ]},
    { id: 'bshoulder', name: 'Shoulder Width', sliders: [
      { key: 'shoulderW', name: 'Shoulders', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'bwaist', name: 'Waist', sliders: [
      { key: 'waist', name: 'Waist', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'bhips', name: 'Hip Size', sliders: [
      { key: 'hipW', name: 'Hips', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'barms', name: 'Arm Size', sliders: [
      { key: 'armSize', name: 'Arms', min: 0, max: 1, step: 0.05 }
    ]},
    { id: 'blegs', name: 'Leg Length', sliders: [
      { key: 'legLen', name: 'Legs', min: 0, max: 1, step: 0.05 }
    ]}
  ]
};

// ============================================================
// FOOTWEAR
// ============================================================
const FOOTWEAR: Category = {
  id: 'footwear', name: 'Footwear', icon: '👡',
  subs: [
    { id: 'sandals', name: 'Sandals', items: [
      shoe('Tan Sandals', 'sandals', 0x8a5a3a),
      shoe('Gold Straps', 'sandals', GOLD),
      shoe('Black Sandals', 'sandals', BLACK),
      shoe('Coral Sandals', 'sandals', CORAL),
      shoe('Ivory Sandals', 'sandals', IVORY)
    ]},
    { id: 'flats', name: 'Flats', items: [
      shoe('Ballet Flats', 'flats', PINK),
      shoe('Black Flats', 'flats', BLACK),
      shoe('Nude Flats', 'flats', 0xc09070),
      shoe('Teal Flats', 'flats', TEAL),
      shoe('Silver Flats', 'flats', SILVER)
    ]},
    { id: 'sneakers', name: 'Sneakers', items: [
      shoe('Classic White', 'sneakers', WHITE, {}, 0xd8d8d8),
      shoe('Campus Navy', 'sneakers', NAVY, {}, WHITE),
      shoe('Runner Coral', 'sneakers', CORAL, {}, WHITE),
      shoe('Black Street', 'sneakers', 0x22262c, {}, WHITE),
      shoe('Mint Kicks', 'sneakers', 0x9ad8b8, {}, WHITE)
    ]},
    { id: 'heels', name: 'Heels', items: [
      shoe('Classic Black Heels', 'heels', BLACK, { heelH: 0.6 }),
      shoe('Red Stilettos', 'heels', RED, { heelH: 0.9 }),
      shoe('Nude Heels', 'heels', 0xc09070, { heelH: 0.5 }),
      shoe('Gold Party Heels', 'heels', GOLD, { heelH: 0.8 }),
      shoe('Silver Evening', 'heels', SILVER, { heelH: 0.7 })
    ]},
    { id: 'boots', name: 'Boots', items: [
      shoe('Brown Boots', 'boots', 0x5a3a2a),
      shoe('Black Boots', 'boots', 0x1e2024),
      shoe('Tan Boots', 'boots', 0xa87a4a),
      shoe('Grey Boots', 'boots', 0x5a5f66),
      shoe('Burgundy Boots', 'boots', 0x5a2a3a)
    ]},
    { id: 'traditional', name: 'Traditional Footwear', items: [
      shoe('Golden Juttis', 'juttis', GOLD, {}, RED),
      shoe('Maroon Juttis', 'juttis', MAROON, {}, GOLD),
      shoe('Ivory Juttis', 'juttis', IVORY, {}, GOLD),
      shoe('Temple Sandals', 'sandals', GOLD),
      shoe('Festive Kolhapuri', 'sandals', 0x6a3a1a)
    ]},
    { id: 'partyshoes', name: 'Party Footwear', items: [
      shoe('Glitter Heels', 'heels', 0xd8b0e0, { heelH: 0.85 }, GOLD),
      shoe('Midnight Heels', 'heels', NAVY, { heelH: 0.75 }),
      shoe('Rose Gold Heels', 'heels', ROSEGOLD, { heelH: 0.8 }),
      shoe('Emerald Heels', 'heels', EMERALD, { heelH: 0.7 }),
      shoe('Disco Flats', 'flats', SILVER)
    ]}
  ]
};

// ============================================================
// ACCESSORIES
// ============================================================
const ACCESSORIES: Category = {
  id: 'accessories', name: 'Accessories', icon: '💍',
  subs: [
    { id: 'earrings', name: 'Earrings', items: [
      it('None', GOLD, { acc: { earrings: 'none' } }),
      it('Gold Studs', GOLD, { acc: { earrings: 'studs', earringColor: GOLD } }),
      it('Pearl Studs', 0xf0ece2, { acc: { earrings: 'studs', earringColor: 0xf0ece2 } }),
      it('Gold Hoops', GOLD, { acc: { earrings: 'hoops', earringColor: GOLD } }),
      it('Jhumkas', GOLD, { acc: { earrings: 'jhumka', earringColor: GOLD } }, RED),
      it('Drop Earrings', 0xe8c84a, { acc: { earrings: 'drops', earringColor: 0xe8c84a } }),
      it('Chandbalis', GOLD, { acc: { earrings: 'chandbali', earringColor: GOLD } }, EMERALD),
      it('Silver Studs', SILVER, { acc: { earrings: 'studs', earringColor: SILVER } })
    ]},
    { id: 'necklaces', name: 'Necklaces', items: [
      it('None', GOLD, { acc: { necklace: 'none' } }),
      it('Gold Chain', GOLD, { acc: { necklace: 'chain', necklaceColor: GOLD } }),
      it('Pendant', GOLD, { acc: { necklace: 'pendant', necklaceColor: GOLD } }, RED),
      it('Beads String', RED, { acc: { necklace: 'beads', necklaceColor: RED } }),
      it('Choker', GOLD, { acc: { necklace: 'choker', necklaceColor: GOLD } }),
      it('Temple Necklace', GOLD, { acc: { necklace: 'temple', necklaceColor: GOLD } }, MAROON),
      it('Layered Rani Haar', GOLD, { acc: { necklace: 'layered', necklaceColor: GOLD } }, EMERALD)
    ]},
    { id: 'bangles', name: 'Bangles', items: [
      it('None', GOLD, { acc: { bangles: 'none' } }),
      it('Single Gold', GOLD, { acc: { bangles: 'single', bangleColor: GOLD } }),
      it('Pair', GOLD, { acc: { bangles: 'pair', bangleColor: GOLD } }),
      it('Glass Stack', RED, { acc: { bangles: 'stack', bangleColor: RED } }),
      it('Gold Kada', GOLD, { acc: { bangles: 'kada', bangleColor: GOLD } })
    ]},
    { id: 'bracelets', name: 'Bracelets', items: [
      it('None', GOLD, { acc: { bracelet: 'none' } }),
      it('Gold Chain Bracelet', GOLD, { acc: { bracelet: 'charm' } }),
      it('Red Thread', 0xc94a5a, { acc: { bracelet: 'thread' } }),
      it('Silver Cuff', SILVER, { acc: { bracelet: 'cuff' } })
    ]},
    { id: 'rings', name: 'Rings', items: [
      it('None', GOLD, { acc: { ring: 'none' } }),
      it('Gold Ring', GOLD, { acc: { ring: 'gold' } }),
      it('Diamond Solitaire', 0xd8d8e0, { acc: { ring: 'diamond' } }),
      it('Ruby Stone', RED, { acc: { ring: 'stone' } })
    ]},
    { id: 'watches', name: 'Watches', items: [
      it('None', GOLD, { acc: { watch: 'none' } }),
      it('Classic Gold Watch', GOLD, { acc: { watch: 'classic' } }),
      it('Sport Watch', 0x2a2a2e, { acc: { watch: 'sport' } })
    ]},
    { id: 'glasses', name: 'Glasses', items: [
      it('None', 0x22262c, { acc: { glasses: 'none' } }),
      it('Round Frames', 0x22262c, { acc: { glasses: 'round' } }),
      it('Square Frames', 0x3a2a1a, { acc: { glasses: 'square' } }),
      it('Aviators', GOLD, { acc: { glasses: 'aviator' } })
    ]},
    { id: 'bags', name: 'Bags', items: [
      it('None', 0x8a5a3a, { acc: { bag: 'none' } }),
      it('Tan Tote', 0x8a5a3a, { acc: { bag: 'tote' } }),
      it('Black Sling', 0x2a2a30, { acc: { bag: 'sling' } }),
      it('College Sling', 0x4a6a8a, { acc: { bag: 'sling' } })
    ]},
    { id: 'traditionaljewel', name: 'Traditional Jewellery', items: [
      it('Temple Set', GOLD, { acc: { earrings: 'jhumka', necklace: 'temple', bangles: 'kada', earringColor: GOLD, necklaceColor: GOLD, bangleColor: GOLD } }, RED),
      it('Bridal Full Set', GOLD, { acc: { earrings: 'chandbali', necklace: 'layered', bangles: 'stack', ring: 'stone', earringColor: GOLD, necklaceColor: GOLD, bangleColor: RED } }, EMERALD),
      it('Kasavu Simple', GOLD, { acc: { earrings: 'studs', necklace: 'chain', bangles: 'pair', earringColor: GOLD, necklaceColor: GOLD, bangleColor: GOLD } }),
      it('Festive Jhumka Set', GOLD, { acc: { earrings: 'jhumka', necklace: 'beads', bangles: 'stack', earringColor: GOLD, necklaceColor: RED, bangleColor: EMERALD } })
    ]},
    { id: 'modernjewel', name: 'Modern Jewellery', items: [
      it('Minimal Silver', SILVER, { acc: { earrings: 'studs', necklace: 'chain', bracelet: 'cuff', earringColor: SILVER, necklaceColor: SILVER } }),
      it('Rose Gold Set', ROSEGOLD, { acc: { earrings: 'drops', necklace: 'pendant', bracelet: 'charm', earringColor: ROSEGOLD, necklaceColor: ROSEGOLD } }),
      it('Statement Gold', GOLD, { acc: { earrings: 'hoops', necklace: 'layered', ring: 'diamond', earringColor: GOLD, necklaceColor: GOLD } }),
      it('Office Minimal', SILVER, { acc: { earrings: 'studs', watch: 'classic', earringColor: SILVER } })
    ]}
  ]
};

export const CATALOG: Category[] = [
  HAIR, EYES, BROWS, FACE, SAREES, TOPS, SKIRTS, BOTTOMS, DRESSES, OUTFITS, MAKEUP, BODY, FOOTWEAR, ACCESSORIES
];

export function categoryById(id: CatId): Category | undefined {
  return CATALOG.find(c => c.id === id);
}

// Random palettes for the randomiser
export const RANDOM_HAIR_COLORS = [0x18120e, 0x2e1f18, 0x4a3320, 0x14100c, 0x1a1410];
export const RANDOM_COLORS = [TEAL, RED, NAVY, EMERALD, MAGENTA, MUSTARD, RUST, LAVENDER, SKYBLUE, PINK, CORAL, OLIVE, MAROON, CREAM];
export const RANDOM_GOLD_BORDER = [GOLD, 0xd8b84a, 0xc09040];

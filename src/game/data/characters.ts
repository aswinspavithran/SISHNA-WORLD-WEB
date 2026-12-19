// SISHNA WORLD — complete character library (20 named characters)
// Original fictional game appearances. Where no approved reference exists the
// look is an original fictionalised design (no real-person likeness claims).

export type CharModel = 'sishna' | 'aswin' | 'gentleman' | 'male' | 'female';

export interface CharLook {
  top?: number;      // outfit top tint
  bottom?: number;   // outfit bottom tint
  hair?: number;     // hair tint
  footwear?: number;
  scale?: number;    // body scale (Sahishna younger/shorter)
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
  { id: 'amal', name: 'Amal', model: 'male', look: { top: 0x6a5a3a, bottom: 0x333a2a, hair: 0x181818 }, role: 'Friend' },
  { id: 'firoz', name: 'Firoz', model: 'male', look: { top: 0x5a3a5a, bottom: 0x2a2a3a, hair: 0x141414 }, role: 'Friend' },
  { id: 'kiran', name: 'Kiran', model: 'male', look: { top: 0x3a4a6a, bottom: 0x2a2a2a, hair: 0x1a1a1a }, role: 'Friend' },
  { id: 'soorya', name: 'Soorya', model: 'female', look: { top: 0xd09a4a, bottom: 0x6a4a3a, hair: 0x181212 }, role: 'Friend' },
  { id: 'aysel', name: 'Aysel', model: 'female', look: { top: 0x4a8a8a, bottom: 0x2a4a4a, hair: 0x141414 }, role: 'Friend' },
  { id: 'mariya', name: 'Mariya', model: 'female', look: { top: 0xa04a6a, bottom: 0x4a3a4a, hair: 0x181414 }, role: 'Friend' },
  { id: 'joe', name: 'Joe', model: 'male', look: { top: 0x3a6a5a, bottom: 0x2a3a3a, hair: 0x201810 }, role: 'Friend' },
  { id: 'gouri', name: 'Gouri', model: 'female', look: { top: 0x3a7a6a, bottom: 0x2a4a4a, hair: 0x141414 }, role: 'Friend' },
  { id: 'anagha', name: 'Anagha', model: 'female', look: { top: 0x7a6ad0, bottom: 0x3a3a5a, hair: 0x101010 }, role: 'Friend' },
  { id: 'aiswarya', name: 'Aiswarya', model: 'female', look: { top: 0xc07a5a, bottom: 0x5a3a2a, hair: 0x181414 }, role: 'Friend' },
  { id: 'abhay', name: 'Abhay', model: 'male', look: { top: 0x4a4a6a, bottom: 0x26262e, hair: 0x141414 }, role: 'Friend' }
];

export const charById = (id: string): CharDef | undefined =>
  (id === 'sishna' ? SISHNA : CHARACTERS.find(c => c.id === id));

/** GLB url for a character (variant files baked by scripts/bake_npc_library.mjs) */
export function modelUrl(c: CharDef): string {
  if (c.model === 'sishna') return '/assets/characters/Sishna_V2.glb?v=3';
  if (c.model === 'aswin') return '/assets/characters/Aswin.glb?v=3';
  if (c.model === 'gentleman') return `/assets/characters/npc/${c.id}.glb?v=1`;
  if (c.model === 'male') return `/assets/characters/npc/${c.id}.glb?v=1`;
  return `/assets/characters/npc/${c.id}.glb?v=1`;
}

// generic background crowd for colleges / public spaces
export const CROWD_NAMES = ['Student', 'Visitor', 'Staffer', 'Passerby'];

// ---------- wardrobe (real material tints on the Sishna_V2 garment meshes) ----------
export interface OutfitDef { id: string; name: string; kurta: number; trousers: number; cost: number; desc: string }
export const OUTFIT_LIB: OutfitDef[] = [
  { id: 'classic', name: 'Classic Teal', kurta: 0x0f7a76, trousers: 0xe4dcc8, cost: 0, desc: 'The signature teal kurta look' },
  { id: 'teal2', name: 'Ocean Teal', kurta: 0x1f8a80, trousers: 0xe4dcc8, cost: 0, desc: 'Fresh like Golden Beach waves' },
  { id: 'royal', name: 'Royal Purple', kurta: 0x6a3a8a, trousers: 0xd8ccb8, cost: 60, desc: 'Fit for the mansion' },
  { id: 'sunset', name: 'Sunset Coral', kurta: 0xd06a4a, trousers: 0xe4dcc8, cost: 60, desc: 'Warm as Lighthouse Point' },
  { id: 'kasavu', name: 'Kasavu Ivory', kurta: 0xf0e8d0, trousers: 0xe8dcb0, cost: 90, desc: 'Kerala classic with golden borders' },
  { id: 'saree', name: 'Saree Maroon', kurta: 0x8a2f3f, trousers: 0x6a4a5a, cost: 90, desc: 'Deep maroon festive drape' },
  { id: 'school', name: 'School Blue', kurta: 0x6a9ad0, trousers: 0x2a3a5a, cost: 40, desc: 'Campus uniform blues' },
  { id: 'midnight', name: 'Midnight Rose', kurta: 0x2a2a4a, trousers: 0x3a3a4a, cost: 120, desc: 'For plaza nights' },
  { id: 'meadow', name: 'Meadow Green', kurta: 0x3a8a4a, trousers: 0xdcccb0, cost: 60, desc: 'Glow of the Nature Retreat' },
  { id: 'gold', name: 'Champagne Gold', kurta: 0xc8a850, trousers: 0xe4dcc8, cost: 150, desc: 'Birthday celebration shine' }
];
export const SKIN_TONES = [
  { id: 'tone1', name: 'Warm Ivory', tint: 0xffffff },
  { id: 'tone2', name: 'Golden', tint: 0xf5ddb8 },
  { id: 'tone3', name: 'Warm Brown', tint: 0xd9a878 },
  { id: 'tone4', name: 'Deep Bronze', tint: 0xb08054 },
  { id: 'tone5', name: 'Rich Copper', tint: 0x8a5c38 }
];
export const HAIR_COLORS = [
  { id: 'h1', name: 'Jet Black', tint: 0x14100e },
  { id: 'h2', name: 'Dark Brown', tint: 0x241812 },
  { id: 'h3', name: 'Chestnut', tint: 0x3a2416 },
  { id: 'h4', name: 'Auburn', tint: 0x542a1a },
  { id: 'h5', name: 'Midnight Blue', tint: 0x1a1a30 }
];
export const outfitById = (id: string): OutfitDef => OUTFIT_LIB.find(o => o.id === id) ?? OUTFIT_LIB[0];

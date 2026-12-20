// SISHNA WORLD — the nine explorable worlds + Paradise Island bonus
export type WorldId =
  | 'jyothi' | 'gec' | 'huggamug' | 'rapidtech' | 'mansion'
  | 'keralatown' | 'nature' | 'plaza' | 'dreammansion';

export type WorldMode = 'class' | 'interval' | 'lunch' | 'evening';

export interface WorldNPCSpot {
  charId: string;
  x: number; z: number;
  wander: number;
  lines: string[];
  // per college-mode schedule (worlds with modes)
  schedule?: Partial<Record<WorldMode, { x: number; z: number; anim?: string; lines?: string[] }>>;
}

export interface WorldDef {
  id: WorldId | 'paradise';
  name: string;
  subtitle: string;
  description: string;
  gradient: [string, string, string]; // card art
  art?: string;                       // AI card artwork
  emblem: string;                     // glyph drawn on the card
  mood: string;                       // audio mood id
  modes?: WorldMode[];                // college schedule modes
  modeNames?: Record<WorldMode, string>;
}

export const WORLDS: WorldDef[] = [
  {
    id: 'jyothi', name: 'Jyothi Engineering College',
    subtitle: 'Where the story began',
    description: 'The campus where Sishna and Aswin first met. Departments, a bridge-linked block, library, gardens and friends between lectures. Life follows the college clock.',
    gradient: ['#1e3a5f', '#2f6f8f', '#d9b26a'],
    art: '/assets/art/card_jyothi.png', emblem: 'college',
    mood: 'college',
    modes: ['class', 'interval', 'lunch', 'evening'],
    modeNames: { class: 'Class time', interval: 'Interval', lunch: 'Lunch break', evening: 'Evening' }
  },
  {
    id: 'gec', name: 'Government Engineering College Thrissur',
    subtitle: 'Campus of seven departments',
    description: 'A sprawling GEC Thrissur-inspired campus with academic blocks, a big playground, classrooms and corridors full of friends between lectures.',
    gradient: ['#3a5f1e', '#6f8f2f', '#d9d06a'],
    art: '/assets/art/card_gec.png', emblem: 'college',
    mood: 'college',
    modes: ['class', 'interval', 'lunch', 'evening'],
    modeNames: { class: 'Class time', interval: 'Interval', lunch: 'Lunch break', evening: 'Evening' }
  },
  {
    id: 'huggamug', name: 'Huggamug Cafe',
    subtitle: 'Lemon tea & warm talks',
    description: 'The cozy cafe with the famous lemon tea counter, window seats, board games and friends dropping by all day.',
    gradient: ['#5f3a1e', '#8f6f2f', '#ffd9a0'],
    art: '/assets/art/card_cafe.png', emblem: 'cafe',
    mood: 'cafe'
  },
  {
    id: 'rapidtech', name: 'Rapid Tech Project Centre',
    subtitle: 'Build. Demo. Ship.',
    description: 'The buzzing project centre full of computers, circuit benches, whiteboards of ideas and a demo stage.',
    gradient: ['#1e3a4f', '#2f6f8f', '#6ad9c4'],
    art: '/assets/art/card_rapidtech.png', emblem: 'tech',
    mood: 'tech'
  },
  {
    id: 'mansion', name: 'Family Mansion',
    subtitle: 'Home & garden',
    description: 'The family home with the courtyard garden, kitchen smells, evening terrace talks and your own decorated room.',
    gradient: ['#4f1e3a', '#8f2f6f', '#d9a0c4'],
    art: '/assets/art/card_mansion.png', emblem: 'home',
    mood: 'home'
  },
  {
    id: 'keralatown', name: 'Kerala Town',
    subtitle: 'Streets of home',
    description: 'A little town with a tea stall, bakery, textile shop, bus stop, temple pond and evening street lights.',
    gradient: ['#1e4f3a', '#2f8f6f', '#a0d9c4'],
    art: '/assets/art/card_town.png', emblem: 'town',
    mood: 'town'
  },
  {
    id: 'nature', name: 'Nature Retreat',
    subtitle: 'Hills, streams & stars',
    description: 'A quiet valley of tea slopes, a stream with a wooden bridge, firefly meadows and a star-watching hilltop.',
    gradient: ['#1e4f2f', '#2f8f5f', '#c4e9d9'],
    art: '/assets/art/card_island.png', emblem: 'nature',
    mood: 'nature'
  },
  {
    id: 'plaza', name: 'Celebration Plaza',
    subtitle: 'Festivals & lights',
    description: 'The town square with a big fountain, festive lights, a stage for performances and stalls selling snacks.',
    gradient: ['#4f2f1e', '#8f5f2f', '#ffe9a0'],
    art: '/assets/art/card_plaza.png', emblem: 'plaza',
    mood: 'plaza'
  },
  {
    id: 'dreammansion', name: 'Dream Mansion',
    subtitle: 'The wish house',
    description: 'A dreamlike mansion where every room glows softly — a place built from wishes, music and starlight.',
    gradient: ['#2f1e4f', '#6f2f8f', '#c4a0ff'],
    art: '/assets/art/card_dream.png', emblem: 'dream',
    mood: 'night'
  },
  {
    id: 'paradise', name: 'Paradise Island',
    subtitle: 'The original adventure',
    description: 'The island where it all began — eight zones, seven birthday stars, fireworks and a special surprise from Aswin.',
    gradient: ['#1e5f8f', '#2f9fd8', '#ffe9c4'],
    art: '/assets/art/card_island.png', emblem: 'island',
    mood: 'island'
  }
];

export function worldById(id: string): WorldDef | undefined {
  return WORLDS.find(w => w.id === id);
}

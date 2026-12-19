// SISHNA WORLD — the nine worlds + Paradise Island bonus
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
  emblem: string;                     // simple SVG path glyph key
  mood: string;                       // audio mood id
  modes?: WorldMode[];                // college schedule modes
  modeNames?: Record<WorldMode, string>;
}

export const WORLDS: WorldDef[] = [
  {
    id: 'jyothi', name: 'Jyothi Engineering College',
    subtitle: 'Where the story began',
    description: 'The campus where Sishna and Aswin first met. Seven departments, a bridge-linked block, library, data centre, hostels, amphitheatre and gardens. Life follows the college clock.',
    gradient: ['#1e3a5f', '#2f6f8f', '#d9b26a'], emblem: 'college',
    mood: 'college',
    modes: ['class', 'interval', 'lunch', 'evening'],
    modeNames: { class: 'Class time', interval: 'Interval', lunch: 'Lunch break', evening: 'Evening' }
  },
  {
    id: 'gec', name: 'Government Engineering College Thrissur',
    subtitle: 'Campus of seven departments',
    description: 'A sprawling campus-inspired world with academic blocks, a big playground, classrooms and corridors full of friends between lectures.',
    gradient: ['#3a5f1e', '#6f8f2f', '#d9d06a'], emblem: 'college',
    mood: 'college'
  },
  {
    id: 'huggamug', name: 'Huggamug Cafe',
    subtitle: 'Lemon tea & warm talks',
    description: 'A cosy corner cafe. Walk in, order at the counter, wait for your cup, take it to a table and sip slowly. The full lemon-tea ritual, animated.',
    gradient: ['#5f3a1e', '#8f6f2f', '#d9c8a8'], emblem: 'cafe',
    mood: 'cafe'
  },
  {
    id: 'rapidtech', name: 'Rapid Tech Project Centre',
    subtitle: 'Robots & embedded systems',
    description: 'Robotics workstations, electronics benches, live demos and blinking embedded boards. A working centre where ideas become machines.',
    gradient: ['#1e1e3f', '#4a3a6f', '#6ad9c8'], emblem: 'robot',
    mood: 'tech'
  },
  {
    id: 'mansion', name: 'Family Mansion',
    subtitle: 'Home with Mohanan, Swapna & Sahishna',
    description: 'The family home — living room, bedrooms, kitchen, dining, balcony and garden. Family conversations, home cooking and quiet evenings.',
    gradient: ['#5f2a2a', '#8f4a3a', '#e8cfa0'], emblem: 'home',
    mood: 'home'
  },
  {
    id: 'keralatown', name: 'Kerala Town',
    subtitle: 'Streets, shops & bus stop',
    description: 'An Indian town street with shops, small restaurants, a bus stop and public spaces to wander on foot.',
    gradient: ['#2a4a2a', '#4a7a3a', '#e8d0a0'], emblem: 'town',
    mood: 'town'
  },
  {
    id: 'nature', name: 'Nature Retreat',
    subtitle: 'Green paths & viewpoints',
    description: 'Rolling green landscapes, a lotus pond, wooden walkways and scenic viewpoints made for slow walks and quiet thoughts.',
    gradient: ['#1e4a2a', '#3a8f4a', '#a8e8c0'], emblem: 'leaf',
    mood: 'nature'
  },
  {
    id: 'plaza', name: 'Entertainment & Social Plaza',
    subtitle: 'Indoor arcade & social spaces',
    description: 'A bright indoor plaza with arcade machines, photo spots, shops and lounges — the social heart of Sishna World.',
    gradient: ['#3a1e5f', '#6f3a8f', '#e8a0d0'], emblem: 'star',
    mood: 'plaza'
  },
  {
    id: 'dreammansion', name: 'Dream Mansion & Garden',
    subtitle: 'Your premium estate',
    description: 'A grand mansion with a swimming pool, wide garden and rooms you can decorate with everything you buy. Your dream estate.',
    gradient: ['#2a2a5f', '#4a4a8f', '#e8e0a0'], emblem: 'mansion',
    mood: 'home'
  }
];

export const worldById = (id: string): WorldDef | undefined =>
  WORLDS.find(w => w.id === id);

// The eight zones of Paradise Island + region meta data
export interface Zone {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  card: string;          // generated thumbnail
  x: number; z: number;  // world position on island
  radius: number;
}

export const ZONES: Zone[] = [
  {
    id: 'village', name: 'Island Village', subtitle: 'Meet & Greet',
    description: 'A cozy little village where friends gather. Visit the cafe, talk to everyone and enjoy island life.',
    card: '/assets/worlds/world_village.webp',
    x: -34, z: 26, radius: 16
  },
  {
    id: 'forest', name: 'Mystic Forest', subtitle: 'Puzzles',
    description: 'An enchanted forest of glowing mushrooms and soft fireflies. Look carefully — secrets hide here.',
    card: '/assets/worlds/world_forest.webp',
    x: -52, z: -14, radius: 18
  },
  {
    id: 'beach', name: 'Golden Beach', subtitle: 'Fun Activities',
    description: 'Golden sand, turquoise waves and sunny umbrellas. The perfect place to relax and play.',
    card: '/assets/worlds/world_beach.webp',
    x: 34, z: 40, radius: 20
  },
  {
    id: 'peak', name: 'Crystal Peak', subtitle: 'Challenge Zone',
    description: 'The highest point of the island, crowned with glowing crystals. Climb up and uncover secrets.',
    card: '/assets/worlds/world_peak.webp',
    x: 8, z: -56, radius: 15
  },
  {
    id: 'waterfall', name: 'Waterfall Valley', subtitle: 'Adventure',
    description: 'Misty waterfalls tumble beneath a wooden bridge. Adventure flows through this valley.',
    card: '/assets/worlds/world_waterfall.webp',
    x: -18, z: -30, radius: 16
  },
  {
    id: 'ruins', name: 'Ancient Ruins', subtitle: 'Secrets',
    description: 'Old stones remember old stories. Magical runes glow softly between the arches.',
    card: '/assets/worlds/world_ruins.webp',
    x: 22, z: 6, radius: 14
  },
  {
    id: 'sky', name: 'Sky Islands', subtitle: 'Platforming',
    description: 'Floating islands drift high above the sea. Step through the magic portal to visit them.',
    card: '/assets/worlds/world_sky.webp',
    x: 56, z: -34, radius: 14
  },
  {
    id: 'lighthouse', name: 'Lighthouse Point', subtitle: 'View Point',
    description: 'The lighthouse keeps watch over the sea. The sunset here is the best on the whole island.',
    card: '/assets/worlds/world_lighthouse.webp',
    x: 62, z: 28, radius: 14
  }
];

export interface CollectibleDef {
  id: string;
  kind: 'coin' | 'gem' | 'birthdayStar' | 'heart';
  x: number; z: number; y?: number;
  value: number;
}

// Birthday adventure: seven magical stars hidden across the world
export const BIRTHDAY_STARS: CollectibleDef[] = [
  { id: 'bs_village', kind: 'birthdayStar', x: -32, z: 18, value: 100 },
  { id: 'bs_beach', kind: 'birthdayStar', x: 30, z: 42, value: 100 },
  { id: 'bs_forest', kind: 'birthdayStar', x: -48, z: -18, value: 100 },
  { id: 'bs_waterfall', kind: 'birthdayStar', x: -16, z: -32, value: 100 },
  { id: 'bs_ruins', kind: 'birthdayStar', x: 20, z: 2, value: 100 },
  { id: 'bs_lighthouse', kind: 'birthdayStar', x: 60, z: 24, value: 100 },
  { id: 'bs_peak', kind: 'birthdayStar', x: 8, z: -52, value: 100 }
];

// Scattered coins & gems for exploration rewards
export const PICKUPS: CollectibleDef[] = [
  { id: 'c1', kind: 'coin', x: -30, z: 30, value: 5 },
  { id: 'c2', kind: 'coin', x: -38, z: 22, value: 5 },
  { id: 'c3', kind: 'coin', x: -26, z: 14, value: 5 },
  { id: 'c4', kind: 'coin', x: 28, z: 36, value: 5 },
  { id: 'c5', kind: 'coin', x: 36, z: 44, value: 5 },
  { id: 'c6', kind: 'coin', x: 40, z: 34, value: 5 },
  { id: 'c7', kind: 'coin', x: -44, z: -10, value: 5 },
  { id: 'c8', kind: 'coin', x: -50, z: -20, value: 5 },
  { id: 'c9', kind: 'coin', x: -12, z: -26, value: 5 },
  { id: 'c10', kind: 'coin', x: -22, z: -36, value: 5 },
  { id: 'c11', kind: 'coin', x: 18, z: 10, value: 5 },
  { id: 'c12', kind: 'coin', x: 26, z: 2, value: 5 },
  { id: 'c13', kind: 'coin', x: 54, z: 26, value: 5 },
  { id: 'c14', kind: 'coin', x: 64, z: 32, value: 5 },
  { id: 'c15', kind: 'coin', x: 10, z: -48, value: 5 },
  { id: 'c16', kind: 'coin', x: 4, z: -60, value: 5 },
  { id: 'g1', kind: 'gem', x: -48, z: -26, value: 25 },
  { id: 'g2', kind: 'gem', x: 24, z: -4, value: 25 },
  { id: 'g3', kind: 'gem', x: 44, z: 46, value: 25 },
  { id: 'g4', kind: 'gem', x: -14, z: -40, value: 25 },
  { id: 'g5', kind: 'gem', x: 58, z: -30, value: 25 },
  { id: 'h1', kind: 'heart', x: -34, z: 34, value: 0 },
  { id: 'h2', kind: 'heart', x: 46, z: 8, value: 0 }
];

export interface NPCDef {
  id: string;
  name: string;
  model: 'male' | 'female' | 'gentleman';
  tint?: number;
  x: number; z: number;
  wander: number;
  lines: string[];
}

export const NPCS: NPCDef[] = [
  {
    id: 'npc_anusree', name: 'Anusree', model: 'female', tint: 0xd16a7a,
    x: -30, z: 22, wander: 6,
    lines: ['Hi Sishna! Welcome to the village!', 'The cafe here makes lovely lemon tea.', 'Have you found any birthday stars yet?']
  },
  {
    id: 'npc_aravind', name: 'Aravind', model: 'male', tint: 0x4a6a8a,
    x: -36, z: 28, wander: 7,
    lines: ['Hey! The beach is great this time of day.', 'I heard there is a secret at the ancient ruins.', 'Race you to the lighthouse!']
  },
  {
    id: 'npc_mubi', name: 'Mubi', model: 'male', tint: 0x5a7a4a,
    x: -28, z: 30, wander: 5,
    lines: ['Mystic Forest glows at night. Beautiful!', 'Collect coins as you explore — they add up!', 'The arcade has so many games. Try them all!']
  },
  {
    id: 'npc_farah', name: 'Farah', model: 'female', tint: 0x8a5a7a,
    x: 32, z: 42, wander: 8,
    lines: ['Golden Beach is my favourite place.', 'Look for shells in the sand!', 'The sunset from the lighthouse is magic.']
  },
  {
    id: 'npc_amal', name: 'Amal', model: 'male', tint: 0x6a5a3a,
    x: 36, z: 36, wander: 7,
    lines: ['Crystal Peak is a tough climb but worth it.', 'Jump with Space! Or the jump button.', 'Aswin built all this? Incredible.']
  },
  {
    id: 'npc_gouri', name: 'Gouri', model: 'female', tint: 0x3a7a6a,
    x: -48, z: -12, wander: 6,
    lines: ['The forest whispers little secrets.', 'Follow the fireflies when it gets dark.', 'I found a gem here yesterday!']
  },
  {
    id: 'npc_kiran', name: 'Kiran', model: 'male', tint: 0x3a4a6a,
    x: 22, z: 4, wander: 6,
    lines: ['These ruins are thousands of years old... probably.', 'The runes spell something. Can you read them?', 'Treasure hunters love this place.']
  },
  {
    id: 'npc_sneha', name: 'Sneha', model: 'female', tint: 0x7a4a3a,
    x: 58, z: 30, wander: 6,
    lines: ['The lighthouse beam reaches so far at night!', 'Waves + rocks = my favourite sound.', 'Say hi to Aswin for me!']
  },
  {
    id: 'npc_firoz', name: 'Firoz', model: 'male', tint: 0x5a3a5a,
    x: 10, z: -50, wander: 5,
    lines: ['Almost at the peak! Keep going!', 'The crystals hum when you stand close.', 'Best view on the island is up here.']
  },
  {
    id: 'npc_mayor', name: 'Professor Devan', model: 'gentleman',
    x: -24, z: 34, wander: 3,
    lines: ['Welcome, welcome to Paradise Island, dear Sishna!', 'This whole world was made with care by Aswin.', 'Every corner hides a little adventure. Explore!']
  }
];

export interface InteractableDef {
  id: string;
  label: string;
  x: number; z: number;
  r: number;
  kind: 'sign' | 'chest' | 'arcade' | 'portal' | 'bench' | 'cafe' | 'telescope';
  lines: string[];
}

export const INTERACTABLES: InteractableDef[] = [
  { id: 'sign_welcome', label: 'Welcome Sign', x: -8, z: 30, r: 3, kind: 'sign', lines: ['Welcome to Paradise Island!', 'Explore • Discover • Enjoy', 'Tip: press E (or tap INTERACT) near people and objects.'] },
  { id: 'cafe_village', label: 'Village Cafe', x: -40, z: 24, r: 4, kind: 'cafe', lines: ['You order a warm lemon tea. Cosy!', 'The waiter says: "On the house, birthday girl!"', 'You feel happy and refreshed.'] },
  { id: 'bench_beach', label: 'Beach Bench', x: 30, z: 46, r: 3, kind: 'bench', lines: ['You sit for a while and watch the waves.', 'The ocean breeze feels wonderful.', 'Sometimes the best adventure is a little rest.'] },
  { id: 'telescope_lighthouse', label: 'Telescope', x: 64, z: 24, r: 3, kind: 'telescope', lines: ['You look far out into the sea...', 'A little ship sails toward the horizon.', 'You imagine the next adventure already.'] },
  { id: 'chest_ruins', label: 'Ancient Chest', x: 24, z: 8, r: 3, kind: 'chest', lines: ['The old chest creaks open...', 'Inside you find 50 coins and a shiny gem!', 'The runes flash happily.'] },
  { id: 'portal_sky', label: 'Sky Portal', x: 52, z: -30, r: 4, kind: 'portal', lines: ['The magic portal shimmers...', 'It will carry you up to the floating sky islands!', 'Step closer and press E.'] }
];

export const ARCADE_GAMES = [
  { id: 'memory', name: 'Memory Match', icon: '🃏', desc: 'Find all matching pairs', coins: 30 },
  { id: 'mole', name: 'Whack-a-Mole', icon: '🔨', desc: 'Bop the moles fast!', coins: 30 },
  { id: 'reaction', name: 'Reaction Test', icon: '⚡', desc: 'How fast are your reflexes?', coins: 25 },
  { id: 'numbers', name: 'Number Puzzle', icon: '🔢', desc: 'Slide tiles into order', coins: 40 },
  { id: 'word', name: 'Word Guess', icon: '🔤', desc: 'Guess the island words', coins: 30 },
  { id: 'maze', name: 'Maze Escape', icon: '🌀', desc: 'Find the way out', coins: 40 },
  { id: 'bubble', name: 'Bubble Pop', icon: '🫧', desc: 'Pop bubbles before time ends', coins: 25 },
  { id: 'flappy', name: 'Flappy Flying', icon: '🕊️', desc: 'Fly through the rings', coins: 35 },
  { id: 'match3', name: 'Match Three', icon: '💎', desc: 'Swap and match gems', coins: 40 },
  { id: 'treasure', name: 'Treasure Hunt', icon: '🗺️', desc: 'Dig for hidden treasure', coins: 30 },
  { id: 'runner', name: 'Endless Runner', icon: '🏃', desc: 'Run and dodge obstacles', coins: 35 },
  { id: 'rhythm', name: 'Rhythm Tap', icon: '🎵', desc: 'Tap to the beat', coins: 35 },
  { id: 'bowling', name: 'Island Bowling', icon: '🎳', desc: 'Strike it big', coins: 35 },
  { id: 'penalty', name: 'Penalty Shootout', icon: '⚽', desc: 'Beat the keeper', coins: 30 }
] as const;

export const ACHIEVEMENTS = [
  { id: 'first_steps', name: 'First Steps', desc: 'Start exploring Paradise Island', icon: '👣' },
  { id: 'star_1', name: 'Lucky Star', desc: 'Find your first birthday star', icon: '⭐' },
  { id: 'star_7', name: 'Star Collector', desc: 'Find all seven birthday stars', icon: '🌟' },
  { id: 'coins_100', name: 'Treasure Hunter', desc: 'Collect 100 coins', icon: '🪙' },
  { id: 'gem_1', name: 'Gem Finder', desc: 'Find your first gem', icon: '💎' },
  { id: 'social', name: 'Village Friend', desc: 'Talk to 5 different friends', icon: '🤝' },
  { id: 'arcade_1', name: 'Arcade Rookie', desc: 'Play your first arcade game', icon: '🕹️' },
  { id: 'arcade_5', name: 'Arcade Star', desc: 'Play 5 different arcade games', icon: '🎮' },
  { id: 'arcade_win', name: 'High Scorer', desc: 'Score over 100 in any arcade game', icon: '🏆' },
  { id: 'pet_parent', name: 'Pet Parent', desc: 'Adopt your pet', icon: '🐾' },
  { id: 'mansion', name: 'Home Sweet Home', desc: 'Decorate your mansion', icon: '🏡' },
  { id: 'surprise_done', name: 'The Special One', desc: 'Complete Aswin\'s Special Surprise', icon: '🎁' },
  { id: 'lemon_tea', name: 'Lemon Tea Ritual', desc: 'Order, wait, sip and finish a Huggamug lemon tea', icon: '🍵' },
  { id: 'nine_worlds', name: 'World Wanderer', desc: 'Visit all nine worlds', icon: '🌍' }
] as const;

export const MANSION_ITEMS = [
  { id: 'sofa_gold', name: 'Golden Sofa', cost: 80, icon: '🛋️' },
  { id: 'plant_palm', name: 'Palm Plant', cost: 30, icon: '🪴' },
  { id: 'tv_big', name: 'Cinema TV', cost: 120, icon: '📺' },
  { id: 'lamp_crystal', name: 'Crystal Lamp', cost: 60, icon: '💡' },
  { id: 'rug_red', name: 'Royal Rug', cost: 50, icon: '🟥' },
  { id: 'aquarium', name: 'Aquarium', cost: 100, icon: '🐠' },
  { id: 'piano', name: 'Grand Piano', cost: 150, icon: '🎹' },
  { id: 'trophy_case', name: 'Trophy Case', cost: 90, icon: '🏆' },
  { id: 'bookshelf', name: 'Bookshelf', cost: 40, icon: '📚' },
  { id: 'balloon_pack', name: 'Party Balloons', cost: 25, icon: '🎈' }
] as const;

export const SURPRISE_PET_NAMES = ['Mochi', 'Puff', 'Coco', 'Lulu', 'Berry', 'Snowy'];

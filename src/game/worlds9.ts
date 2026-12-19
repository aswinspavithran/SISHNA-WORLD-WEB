// SISHNA WORLD — the nine explorable worlds (real 3D builders on the shared engine)
import * as THREE from 'three';
import { WorldConfig, WorldAPI } from './worldEngine';
import { WorldId, WorldMode } from './data/worlds';

type Opts = {
  aswinCompanion?: boolean;
  mansionItems?: string[];
  onAction?: (action: string) => void;
  playerTint?: { kurta?: number; trousers?: number; hair?: number; skin?: number };
  playerHeight?: number;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function scatterFlowers(api: WorldAPI, cx: number, cz: number, r: number, n: number, colors: number[]) {
  const geo = new THREE.SphereGeometry(0.1, 6, 5);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * r;
    const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    const mat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.6, emissive: colors[i % colors.length], emissiveIntensity: 0.15 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, api.ground(x, z) + 0.12, z);
    api.add(m);
  }
}

function waterDisc(api: WorldAPI, x: number, z: number, r: number, color: number): THREE.Mesh {
  const m = api.cyl(x, z, r, r + 0.6, 0.25, color, { collide: false, seg: 22, rough: 0.18 });
  const mat = m.material as THREE.MeshStandardMaterial;
  mat.transparent = true;
  mat.opacity = 0.85;
  return m;
}

// ================= 1. JYOTHI ENGINEERING COLLEGE =================
function jyothi(opts: Opts): WorldConfig {
  return {
    id: 'jyothi',
    name: 'Jyothi Engineering College',
    mood: 'college',
    groundColor: 0x6a9a54,
    groundSize: 240,
    sky: { top: 0x2e8fd8, mid: 0x9ed8f0, bot: 0xffe9c4, fog: 0x9ed8f0, sun: 0xfff2d0, hemi: 0.85 },
    sunPos: [40, 70, 20],
    spawn: { x: 0, z: 40 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Main Entrance', x: 0, z: 40, r: 10 },
      { name: 'Academic Block', x: 0, z: -14, r: 16 },
      { name: 'Department Row', x: 28, z: -8, r: 18 },
      { name: 'Library', x: -26, z: -16, r: 10 },
      { name: 'Canteen', x: 14, z: 10, r: 9 },
      { name: 'Amphitheatre', x: 18, z: -28, r: 10 },
      { name: 'Hostels', x: -30, z: 24, r: 14 },
      { name: 'Data Centre', x: -34, z: -2, r: 8 }
    ],
    npcs: [
      {
        charId: 'aswin', x: 6, z: 26, wander: 5,
        lines: ['Hey Sishna! Welcome to Jyothi Engineering College.', 'This is where we first met, remember?', 'The canteen lemon tea is legendary. Almost Huggamug levels!'],
        schedule: {
          class: { x: 2, z: -25.5, anim: 'idle', lines: ['Class is on. ECE lecture in the pavilion.', 'Shh... the professor is explaining filters.'] },
          interval: { x: 10, z: -6, anim: 'talk', lines: ['Interval time! Ten minutes of freedom.', 'Juice at the canteen is fresh.'] },
          lunch: { x: 14, z: 8, anim: 'talk', lines: ['Lunch break! Canteen is packed.', 'Meals only forty rupees. Steal.'] },
          evening: { x: 18, z: -26, anim: 'talk', lines: ['Evening campus hits different.', 'Sunset from the amphitheatre?'] }
        }
      },
      {
        charId: 'anusree', x: -12, z: 18, wander: 6,
        lines: ['Hi Sishna! First time on campus?', 'The bridge between blocks is the shortcut.', 'Library has AC. Secret tip.'],
        schedule: {
          class: { x: -1, z: -25.5, anim: 'idle', lines: ['In class. Notes mode on.'] },
          interval: { x: -10, z: -6, anim: 'talk', lines: ['Fresh air at last.'] },
          lunch: { x: 16, z: 10, anim: 'talk', lines: ['Canteen queue is long but worth it.'] },
          evening: { x: -16, z: -30, anim: 'talk', lines: ['Evening walk to the gate?'] }
        }
      },
      {
        charId: 'aravind', x: 14, z: 20, wander: 7,
        lines: ['Yo! The mechanical block has real machines.', 'Watch the data centre blink at night.', 'Cricket on the grounds after class?'],
        schedule: {
          class: { x: -4, z: -25.5, anim: 'idle', lines: ['Listening. Mostly.'] },
          interval: { x: 12, z: -4, anim: 'talk', lines: ['Chai break. Come.'] },
          lunch: { x: 14, z: 8, anim: 'talk', lines: ['Parotta day. Best day.'] },
          evening: { x: 20, z: -22, anim: 'talk', lines: ['Cricket at the grounds!'] }
        }
      },
      {
        charId: 'gouri', x: -18, z: -8, wander: 6,
        lines: ['The library is my second home.', 'Amphitheatre evenings are calm.', 'Garden flowers bloom after rain.'],
        schedule: {
          class: { x: 5, z: -25.5, anim: 'idle', lines: ['Studying. Always studying.'] },
          interval: { x: -14, z: -4, anim: 'talk', lines: ['Ten minutes of peace.'] },
          lunch: { x: -16, z: 10, anim: 'talk', lines: ['Lunch with the gang.'] },
          evening: { x: -20, z: -28, anim: 'talk', lines: ['The garden glows at dusk.'] }
        }
      },
      { charId: 'mubi', x: 26, z: -14, wander: 8, lines: ['Robotics lab demo tomorrow!', 'The AI department computers are fast.', 'Hostel mess food is... an experience.'] },
      { charId: 'farah', x: -26, z: 22, wander: 6, lines: ['Civil block sketching session now.', 'The amphitheatre has great acoustics.', 'Evening light here is perfect for photos.'] },
      { charId: 'joe', x: 30, z: 14, wander: 7, lines: ['EEE lab safety first!', 'Bridge view at sunset is top tier.', 'You play arcade? The plaza world has more.'] },
      { charId: 'kiran', x: -30, z: -20, wander: 6, lines: ['Library silence... shhh.', 'Second floor seats are the best.', 'Bring a jacket, it is cold inside.'] },
      { charId: 'mariya', x: 10, z: 34, wander: 6, lines: ['Welcome to the entrance plaza!', 'Parking is behind the main block.', 'College days go fast. Enjoy them.'] },
      { charId: 'abhay', x: -34, z: -4, wander: 3, lines: ['The data centre hums day and night.', 'Millions of calculations per second.', 'Do not touch anything in there.'] }
    ],
    interactables: [
      { id: 'sign_jyothi', label: 'College Board', x: 3, z: 36, r: 2.5, kind: 'sign', lines: ['JYOTHI ENGINEERING COLLEGE', 'Where Sishna and Aswin first met.', 'Seven departments. One bridge. Many stories.'] },
      { id: 'library_desk', label: 'Library Issue Desk', x: -26, z: -12, r: 2.2, kind: 'book', lines: ['The librarian stamps your book.', 'Return in two weeks. No late fine if you smile.'] },
      { id: 'datacentre', label: 'Data Centre Door', x: -34, z: 2.4, r: 2.4, kind: 'display', lines: ['Rows of blinking servers hum inside.', 'You feel the cool air and the raw computing power.'] },
      { id: 'amphi_stage', label: 'Amphitheatre Stage', x: 18, z: -32, r: 3, kind: 'display', lines: ['You step onto the stage.', 'The stone seats curve around you like an embrace.'] },
      { id: 'jyothi_mode_board', label: 'Campus Clock', x: -3, z: 36, r: 2.4, kind: 'custom', action: 'mode', lines: ['The campus clock sets the mood.', 'Use the MODE button (top right) to switch time of day.'] }
    ],
    pickups: [
      { id: 'j_c1', kind: 'coin', x: 8, z: 34, value: 5 }, { id: 'j_c2', kind: 'coin', x: -14, z: 6, value: 5 },
      { id: 'j_c3', kind: 'coin', x: 22, z: -2, value: 5 }, { id: 'j_g1', kind: 'gem', x: 18, z: -30, value: 25 }
    ],
    build: (api) => {
      // entrance arch + main road
      api.box(-6.6, 40, 1.2, 6, 1.2, 0xb08a5a); api.box(6.6, 40, 1.2, 6, 1.2, 0xb08a5a);
      api.box(0, 40, 15, 0.8, 1.2, 0xb08a5a, { y: 6, collide: false });
      api.label3D(0, 38, 7, 'JYOTHI ENGINEERING COLLEGE', '#ffe9a8');
      api.box(0, 28, 6, 0.06, 26, 0x8a8a80, { collide: false, rough: 1 });
      // main academic block + bridge + annexe
      api.building(0, -14, 22, 12, 9, 0xd8cfc0, 0x8a5a3a, { door: 'front', sign: 'MAIN BLOCK' });
      api.box(0, -4.6, 3.4, 0.7, 8, 0xcfc8b8, { y: 6.2, collide: false });
      api.building(-14, -14, 12, 9, 7, 0x4a5a6a, 0x3a5a7a, { sign: 'ECE ANNEXE' });
      api.box(-8.6, -14, 3.4, 0.5, 7, 0xcfc8b8, { y: 6, collide: false });
      // classroom pavilions (walkable, roofed)
      for (const [px, pz] of [[-4, -24], [6, -24]] as [number, number][]) {
        api.roomBox(px, pz, 8, 6, 3.2, 0xe8e2d4, 0xcabfa8, { doorSides: ['s'] });
        api.box(px, pz - 1.6, 6.5, 0.15, 4.4, 0xb8c8d8, { y: 3.0, collide: false });
        for (let i = 0; i < 3; i++) {
          api.desk(px - 2.4 + i * 2.4, pz - 1.4, 0, 1.8);
          api.chair(px - 2.4 + i * 2.4, pz - 0.3, 0, 0x8a5a3a, 'Take a seat in class');
        }
        api.box(px, pz + 2.2, 0.5, 1.7, 0.5, 0x4a5a2a, { y: 0, collide: false });
      }
      api.label3D(-4, -20.4, 4.6, 'CLASSROOM PAVILION', '#ffe9a8');
      // department row
      const depts = ['EEE', 'CSE', 'MECH', 'MECHATRONICS', 'ECE', 'AI & DS', 'CIVIL'];
      depts.forEach((dname, i) => {
        const bx = 20 + (i % 4) * 12, bz = -16 + Math.floor(i / 4) * 14;
        api.building(bx, bz, 9, 7, 5.5, 0xd8d2c4, 0x7a5a3a, { sign: dname, door: 'front' });
      });
      // library reading hall
      api.roomBox(-26, -16, 12, 10, 4, 0xe2d8c4, 0xc8b898, { doorSides: ['s', 'e'] });
      for (let i = 0; i < 3; i++) api.box(-30 + i * 4, -16, 1.8, 2.2, 5, 0x8a6a4a);
      api.label3D(-26, -10.4, 5, 'LIBRARY', '#ffe9a8');
      // data centre
      api.building(-34, -2, 10, 8, 5, 0x9aa4a8, 0x5a6a72, { flat: true, door: 'none', sign: 'DATA CENTRE' });
      for (let i = 0; i < 5; i++) api.box(-38 + i * 2, -4, 0.8, 2.4, 0.8, 0x2a3a44, { emissive: 0x1a4a5a });
      // canteen
      api.building(14, 8, 12, 8, 4.5, 0xe8d8b8, 0xb05a3a, { sign: 'CANTEEN', door: 'front' });
      api.chair(12, 12.8, Math.PI, 0x8a5a3a, 'Sit at the canteen table');
      api.chair(16, 12.8, Math.PI, 0x8a5a3a, 'Sit at the canteen table');
      // hostels
      api.building(-30, 24, 14, 9, 8, 0xd0c8b4, 0x6a4a3a, { sign: 'HOSTEL A', door: 'front' });
      api.building(-44, 24, 14, 9, 8, 0xd0c8b4, 0x6a4a3a, { sign: 'HOSTEL B', door: 'front' });
      // amphitheatre
      for (let i = 0; i < 4; i++) {
        api.cyl(18, -28, 7 - i * 1.4, 7.6 - i * 1.4, 0.5 + i * 0.4, 0xcabfa8, { collide: false, seg: 20 });
      }
      api.label3D(18, -22.4, 3, 'AMPHITHEATRE', '#ffe9a8');
      // gardens, parking, lamps
      for (let i = 0; i < 14; i++) api.tree(-20 + (i % 7) * 6, 30 - Math.floor(i / 7) * 8, 'green', 0.8 + Math.random() * 0.5);
      scatterFlowers(api, -6, 20, 6, 26, [0xff8ab5, 0xffd54f, 0x9dff6b]);
      api.box(34, 30, 12, 0.05, 8, 0x8a8a80, { collide: false, rough: 1 });
      api.box(31, 28, 2.2, 1.1, 4.4, 0x4a7ab0); api.box(37, 28, 2.2, 1.1, 4.4, 0xb04a4a);
      api.label3D(34, 25.4, 2.5, 'PARKING', '#cfd8ff');
      for (const [lx, lz] of [[6, 20], [-6, 20], [8, -8], [-8, -8], [20, 4], [-20, 4]] as [number, number][]) api.lampPost(lx, lz);
    }
  };
}

// ================= 2. GEC THRISSUR =================
function gec(opts: Opts): WorldConfig {
  return {
    id: 'gec',
    name: 'Government Engineering College Thrissur',
    mood: 'college',
    groundColor: 0x5f9a48,
    groundSize: 240,
    sky: { top: 0x3a86c8, mid: 0xa8d8f0, bot: 0xf2e8c8, fog: 0xa8d8f0, sun: 0xfff0d0, hemi: 0.85 },
    sunPos: [-30, 70, 20],
    spawn: { x: 0, z: 42 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Main Gate', x: 0, z: 42, r: 10 },
      { name: 'Academic Block', x: 0, z: -10, r: 14 },
      { name: 'Playground', x: 34, z: 6, r: 16 },
      { name: 'Department Row', x: -26, z: -6, r: 18 },
      { name: 'Common Area', x: -4, z: 16, r: 10 }
    ],
    npcs: [
      { charId: 'amal', x: 6, z: 14, wander: 6, lines: ['GEC Thrissur! Biggest campus around.', 'The playground hosts epic matches.', 'Production dept workshop is loud but cool.'] },
      { charId: 'farah', x: -10, z: 8, wander: 6, lines: ['The chemical block smells like experiments.', 'Common area samosas are dangerous.', 'Final year project demos soon!'] },
      { charId: 'firoz', x: 14, z: -6, wander: 7, lines: ['ECE here! Circuits all day.', 'The main block corridor is a runway.', 'Come to the playground evening session.'] },
      { charId: 'aysel', x: -18, z: 4, wander: 6, lines: ['Library first, canteen later.', 'Dept row colors make navigation easy.', 'The corridor bench debates are famous.'] },
      { charId: 'abhay', x: 28, z: 10, wander: 8, lines: ['Football at four, every day.', 'You good with WASD? Come play!', 'Ground turf got redone this year.'] },
      { charId: 'mubi', x: -30, z: -14, wander: 7, lines: ['CS lab machines upgraded recently.', 'Chemical dept safety goggles required.', 'Corridor chats are the real syllabus.'] },
      { charId: 'anusree', x: 8, z: -14, wander: 5, lines: ['Classrooms are in the pavilion.', 'Sit anywhere — no roll call here.', 'Interval break is sacred.'] },
      { charId: 'aravind', x: -8, z: 20, wander: 6, lines: ['Welcome to GEC!', 'Bus stop is near the gate.', 'Staff blocks are out of bounds, mostly.'] }
    ],
    interactables: [
      { id: 'gec_board', label: 'College Board', x: 3, z: 38, r: 2.5, kind: 'sign', lines: ['GOVERNMENT ENGINEERING COLLEGE, THRISSUR', 'Seven departments. Endless corridors.', 'An original campus-inspired world.'] },
      { id: 'gec_ground', label: 'Playground Equipment', x: 38, z: 2, r: 2.6, kind: 'display', lines: ['Goal posts, turf and evening matches.', 'You stretch a little and feel sporty.'] }
    ],
    pickups: [
      { id: 'g_c1', kind: 'coin', x: 12, z: 30, value: 5 }, { id: 'g_c2', kind: 'coin', x: -20, z: 10, value: 5 },
      { id: 'g_c3', kind: 'coin', x: 30, z: -4, value: 5 }, { id: 'g_g1', kind: 'gem', x: -30, z: -22, value: 25 }
    ],
    build: (api) => {
      api.box(-6.4, 42, 1.2, 6.5, 1.2, 0xb09a6a); api.box(6.4, 42, 1.2, 6.5, 1.2, 0xb09a6a);
      api.label3D(0, 39.6, 7, 'GEC THRISSUR', '#ffe9a8');
      api.box(0, 26, 6, 0.06, 30, 0x8a8a80, { collide: false, rough: 1 });
      api.building(0, -10, 24, 12, 8.5, 0xdcd4c4, 0x8a5a3a, { sign: 'MAIN BLOCK', door: 'front' });
      api.roomBox(4, -24, 10, 7, 3.2, 0xe8e2d4, 0xcabfa8, { doorSides: ['s'] });
      api.box(4, -25.6, 9, 0.15, 5.4, 0xb8c8d8, { y: 3.0, collide: false });
      for (let i = 0; i < 3; i++) {
        api.desk(1.6 + i * 2.6, -25.6, 0, 1.8);
        api.chair(1.6 + i * 2.6, -24.5, 0, 0x8a5a3a, 'Sit in class');
      }
      const depts = ['ECE', 'CSE', 'PRODUCTION', 'CHEMICAL', 'EEE', 'MECHANICAL', 'CIVIL'];
      depts.forEach((dname, i) => {
        const bx = -40 + (i % 4) * 11, bz = -18 + Math.floor(i / 4) * 14;
        api.building(bx, bz, 9, 7, 5.5, 0xd4d0c0, 0x6a5a3a, { sign: dname, door: 'front' });
      });
      api.box(34, 6, 26, 0.06, 16, 0x4a8a3a, { collide: false, rough: 1 });
      for (const gx of [22, 46]) {
        api.cyl(gx, 0, 0.09, 0.09, 2.6, 0xe8e8e8, { collide: false });
        api.cyl(gx, 6, 0.09, 0.09, 2.6, 0xe8e8e8, { collide: false });
        api.box(gx, 3, 0.14, 0.14, 6.4, 0xe8e8e8, { y: 2.4, collide: false });
      }
      api.label3D(34, -3.4, 2.5, 'PLAYGROUND', '#e8ffd0');
      api.building(-4, 16, 10, 8, 4.5, 0xe8d8b8, 0xb05a3a, { sign: 'COMMON AREA', door: 'front' });
      api.chair(-7, 20.5, Math.PI); api.chair(-1, 20.5, Math.PI);
      for (let i = 0; i < 8; i++) api.tree(-44 + (i % 4) * 8, 14 + Math.floor(i / 4) * 10, 'green');
      for (const [lx, lz] of [[5, 22], [-5, 22], [10, -2], [-10, -2]] as [number, number][]) api.lampPost(lx, lz);
    }
  };
}

// ================= 3. HUGGAMUG CAFE =================
function huggamug(opts: Opts): WorldConfig {
  type TeaState = 'none' | 'ordered' | 'ready' | 'holding' | 'done';
  let tea: TeaState = 'none';
  let cupMesh: THREE.Mesh | null = null;
  let rewardPaid = false;

  return {
    id: 'huggamug',
    name: 'Huggamug Cafe',
    mood: 'cafe',
    groundColor: 0x8a7a5c,
    groundSize: 120,
    sky: { top: 0x4a8ac8, mid: 0xa8d0e8, bot: 0xf2e2c0, fog: 0xc8d8e0, sun: 0xffe8c0, hemi: 0.9 },
    sunPos: [30, 60, 10],
    spawn: { x: 0, z: 14 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Cafe Street', x: 0, z: 12, r: 12 },
      { name: 'Inside Huggamug', x: 0, z: -4, r: 9 },
      { name: 'Patio', x: 8, z: 2, r: 6 }
    ],
    npcs: [
      { charId: 'soorya', x: 3.4, z: -4.6, wander: 0, rot: Math.PI, lines: ['Welcome to Huggamug! What can I get you?', 'Lemon tea is the house special.', 'Sit anywhere you like.'] },
      { charId: 'mariya', x: -3.2, z: -1.4, wander: 0.4, lines: ['The window seats are the best.', 'I come here between classes.', 'Try the lemon tea, trust me.'] },
      { charId: 'joe', x: 8, z: 4, wander: 2, lines: ['Patio vibes!', 'Lemon tea and people-watching.', 'This place has soul.'] }
    ],
    interactables: [
      { id: 'cafe_sign', label: 'Huggamug Signboard', x: 0, z: 11, r: 2.4, kind: 'sign', lines: ['HUGGAMUG CAFE', 'Lemon tea · chats · calm corners', 'Step to the counter inside to order.'] },
      { id: 'counter', label: 'Service Counter', x: 3.4, z: -3.0, r: 2.2, kind: 'counter', action: 'tea' },
      { id: 'menu_board', label: 'Menu Board', x: -2.6, z: -6.4, r: 2.0, kind: 'display', lines: ['HUGGAMUG MENU', 'Lemon tea — ₹30 (house special)', 'Samosa — ₹20 · Sandwich — ₹45', 'Ask at the counter.'] }
    ],
    pickups: [{ id: 'h_c1', kind: 'coin', x: 6, z: 8, value: 5 }],
    build: (api) => {
      api.box(0, 14, 20, 0.06, 8, 0x6a6a62, { collide: false, rough: 1 });
      api.label3D(0, 10.6, 4.4, 'HUGGAMUG CAFE', '#ffe9a8');
      api.building(0, 0, 14, 9, 4.6, 0xe8d0a8, 0x8a5a3a, { sign: 'HUGGAMUG', door: 'front', doorTo: { x: 0, z: -2, zone: 'Inside Huggamug' }, doorLabel: 'Enter the cafe' });
      api.building(12, 2, 8, 7, 4, 0xd8c8a0, 0x7a4a2a, { sign: 'BOOK NOOK' });
      api.building(-13, 2, 8, 7, 4, 0xc8d0b8, 0x5a7a4a, { sign: 'FLOWER SHOP' });
      api.tree(8, 9, 'palm', 0.9); api.tree(-8, 9, 'palm', 0.9);
      api.lampPost(5, 11); api.lampPost(-5, 11);
      // patio
      api.roomBox(8, 2, 6, 5, 3, 0xe8d8b8, 0xc8a878, { doorSides: ['w'] });
      api.box(8, 2, 5.6, 0.12, 4.6, 0x8a5a3a, { y: 3.0, collide: false });
      api.chair(9.4, 2.4, -Math.PI / 2, 0x8a5a3a, 'Sit on the patio');
      // interior
      api.roomBox(0, -4, 13, 10, 3.6, 0xe6d6b8, 0x9a7648, { doorSides: ['n'], ceiling: true });
      api.box(3.4, -3.0, 4.2, 1.0, 0.9, 0x8a5a3a, { y: 0 });
      api.box(3.4, -3.55, 4.2, 0.06, 0.5, 0xf0e8d0, { y: 1.0, collide: false });
      api.box(-2.6, -6.55, 2.6, 1.6, 0.1, 0x2a2a2a, { y: 1.4, collide: false });
      const seats: [number, number][] = [[-3.5, -1.0], [0.5, -1.0], [-3.5, 2.2], [0.5, 2.2]];
      for (const [tx, tz] of seats) {
        api.cyl(tx, tz, 0.5, 0.5, 0.72, 0x9a7648, { seg: 10 });
        api.cyl(tx, tz, 0.06, 0.06, 0.72, 0x6a4a2a, { collide: false, seg: 6 });
        api.chair(tx - 1.1, tz, Math.PI / 2, 0x8a5a3a, 'Take a seat');
        api.chair(tx + 1.1, tz, -Math.PI / 2, 0x8a5a3a, 'Take a seat');
      }
      api.chair(-4.8, 3.4, 0, 0x8a5a3a, 'Window seat');
      api.box(-5.6, -2.0, 0.5, 2.0, 3.0, 0x6a4a2a);
      for (const [px, pz] of [[-5.2, 1.4], [5.6, 1.8]] as [number, number][]) api.cyl(px, pz, 0.22, 0.3, 0.4, 0x8a4a3a, { seg: 8 });
      api.box(3.4, -3.0, 0.5, 0.2, 0.5, 0xffd070, { y: 2.6, collide: false, emissive: 0xffa030 });
    },
    onChairSit: (_api) => {
      if (tea === 'holding') {
        tea = 'none';
        rewardPaid = true;
        opts.onAction?.('lemon_tea_done');
        return ['You settle by the window and take the first sip.', 'Warm lemon, gentle sweetness. Perfect.', 'You feel happy and refreshed.'];
      }
      return null;
    },
    onInteractAction: (api, it) => {
      if (it.action !== 'tea') return;
      if (tea === 'none' || tea === 'done') {
        tea = 'ordered';
        api.toast('Lemon tea ordered — the barista is on it!');
        setTimeout(() => {
          tea = 'ready';
          cupMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.038, 0.11, 12),
            new THREE.MeshStandardMaterial({ color: 0xf5e9d0, roughness: 0.35 })
          );
          cupMesh.position.set(3.4, 1.1, -3.0);
          api.add(cupMesh);
          api.toast('Your lemon tea is ready at the counter!');
        }, 6000);
      } else if (tea === 'ordered') {
        api.toast('Still brewing... give it a moment.');
      } else if (tea === 'ready') {
        if (cupMesh) api.scene.remove(cupMesh);
        cupMesh = null;
        api.holdCup(0xf5e9d0);
        tea = 'holding';
        api.toast('Cup in hand. Find a table and sit!');
      } else if (tea === 'holding') {
        api.toast('Take it to a table and sit down!');
      }
    }
  };
}

// tea ritual: order at counter -> wait -> pick up -> sit to drink (+coins via onAction)

// ================= 4. RAPID TECH =================
function rapidtech(opts: Opts): WorldConfig {
  return {
    id: 'rapidtech',
    name: 'Rapid Tech Project Centre',
    mood: 'tech',
    groundColor: 0x7a7e84,
    groundSize: 160,
    sky: { top: 0x1a2a4a, mid: 0x4a6a8a, bot: 0x8ab0c8, fog: 0x6a8aa2, sun: 0xe8f0ff, hemi: 0.8, ambient: 0.35 },
    sunPos: [-20, 60, 30],
    spawn: { x: 0, z: 20 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Reception', x: 0, z: 18, r: 8 },
      { name: 'Robotics Lab', x: 12, z: -6, r: 10 },
      { name: 'Embedded Lab', x: -14, z: -6, r: 10 },
      { name: 'Demo Area', x: 0, z: -18, r: 9 }
    ],
    npcs: [
      { charId: 'aswin', x: 2, z: -6, wander: 4, lines: ['This is where we built the line-follower robot!', 'The 3D printer runs almost all day.', 'Careful — the rover is filming you.'] },
      { charId: 'kiran', x: 12, z: 2, wander: 5, lines: ['Robotics bench 3 is free.', 'The arm can pick and place. Watch this.', 'Solder smoke means progress.'] },
      { charId: 'aysel', x: -14, z: 2, wander: 5, lines: ['Embedded systems: small chips, big ideas.', 'The ESP32 boards just arrived.', 'Blinking LED = heartbeat of the project.'] },
      { charId: 'abhay', x: 0, z: -16, wander: 5, lines: ['Demo area! Friday presentations here.', 'The rover avoids obstacles on its own.', 'Investors visited last week. Real ones.'] },
      { charId: 'joe', x: -6, z: 10, wander: 4, lines: ['Reception has project brochures.', 'The centre runs intern programs.', 'Ask before touching the drone.'] }
    ],
    interactables: [
      { id: 'rt_reception', label: 'Reception Desk', x: 0, z: 14, r: 2.4, kind: 'computer', lines: ['RAPID TECH PROJECT CENTRE', 'Robotics · Embedded systems · Product design', 'Visitor badge: SISHNA — welcome!'] },
      { id: 'rt_printer', label: '3D Printer', x: 6, z: -10, r: 2.0, kind: 'display', lines: ['The printer lays down layer after layer.', 'A robot gripper jaw is taking shape inside.'] },
      { id: 'rt_rover', label: 'Demo Rover', x: 0, z: -18, r: 2.4, kind: 'display', lines: ['The rover scans the room with its little lidar.', 'It politely navigates around your feet.'] }
    ],
    pickups: [{ id: 'r_c1', kind: 'coin', x: 8, z: 14, value: 5 }, { id: 'r_g1', kind: 'gem', x: 14, z: -14, value: 25 }],
    build: (api) => {
      api.building(0, 22, 18, 8, 5, 0x8a92a0, 0x3a4a5a, { flat: true, sign: 'RAPID TECH', door: 'front', doorTo: { x: 0, z: 8, zone: 'Reception' }, doorLabel: 'Enter Rapid Tech' });
      api.roomBox(0, 0, 30, 24, 4.5, 0x9aa2b0, 0x5a6068, { doorSides: ['n'], ceiling: true });
      api.box(0, 14, 5, 1.1, 1.2, 0x3a4a5a, { y: 0 });
      api.box(-1.4, 13.6, 0.8, 0.5, 0.5, 0x101418, { y: 1.1, emissive: 0x2a6aff });
      for (const [bx, bz] of [[10, -4], [14, -4], [10, -9]] as [number, number][]) {
        api.desk(bx, bz, 0, 2.6);
        api.cyl(bx + 0.6, bz, 0.16, 0.2, 0.3, 0x2a3a4a, { y: 0.75, seg: 10, collide: false });
        api.box(bx + 0.6, bz, 0.14, 0.9, 0.14, 0x4a6a8a, { y: 1.05, rot: 0.6, collide: false });
        api.box(bx + 0.75, bz + 0.25, 0.1, 0.5, 0.1, 0x6a8aaa, { y: 1.6, rot: 1.1, collide: false, emissive: 0x1a3a5a });
      }
      api.label3D(12, 0.4, 4.6, 'ROBOTICS LAB', '#a8d8ff');
      for (const [bx, bz] of [[-16, -4], [-12, -4], [-16, -9]] as [number, number][]) {
        api.desk(bx, bz, 0, 2.4);
        api.box(bx, bz - 0.1, 0.5, 0.1, 0.35, 0x1a6a4a, { y: 0.81, collide: false });
        for (let i = 0; i < 4; i++) {
          api.box(bx - 0.15 + i * 0.1, bz - 0.1, 0.04, 0.04, 0.04, 0x101010, { y: 0.87, collide: false, emissive: i % 2 ? 0x30ff90 : 0xff4040 });
        }
      }
      api.label3D(-14, 0.4, 4.6, 'EMBEDDED LAB', '#a8ffd0');
      api.box(6, -10, 1.2, 1.6, 1.2, 0x2a323a);
      api.box(6, -10, 0.8, 0.8, 0.8, 0x101418, { y: 1.6, collide: false, emissive: 0x203a4a });
      api.box(0, -18, 1.0, 0.35, 1.4, 0x2a3a4a, { y: 0.15 });
      api.cyl(-0.5, -18.5, 0.18, 0.18, 0.3, 0x101418, { y: 0, seg: 8, collide: false });
      api.cyl(0.5, -18.5, 0.18, 0.18, 0.3, 0x101418, { y: 0, seg: 8, collide: false });
      api.cyl(0, -17.4, 0.1, 0.1, 0.4, 0x8aa0b0, { y: 0.45, seg: 8, collide: false });
      for (let i = 0; i < 4; i++) {
        api.desk(-13 + i * 2.2, 8, 0, 1.8);
        api.box(-13 + i * 2.2, 7.9, 0.7, 0.5, 0.06, 0x101418, { y: 1.0, collide: false, emissive: 0x1a3a6a });
      }
      for (const [lx, lz] of [[-8, 18], [8, 18], [-8, -12], [8, -12]] as [number, number][]) api.lampPost(lx, lz, 0xbfe8ff);
    }
  };
}

// ================= 5. FAMILY MANSION =================
function mansion(opts: Opts): WorldConfig {
  return {
    id: 'mansion',
    name: 'Family Mansion',
    mood: 'home',
    groundColor: 0x5a8a44,
    groundSize: 150,
    sky: { top: 0x2a6ab0, mid: 0x88c8e8, bot: 0xf2e0c0, fog: 0xa8d0e0, sun: 0xfff0d0, hemi: 0.9 },
    sunPos: [30, 60, -20],
    spawn: { x: 0, z: 16 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Front Yard', x: 0, z: 14, r: 9 },
      { name: 'Living Room', x: 0, z: 0, r: 8 },
      { name: 'Kitchen & Dining', x: 9, z: -4, r: 7 },
      { name: 'Bedrooms', x: -9, z: -4, r: 7 },
      { name: 'Garden', x: -14, z: 14, r: 10 }
    ],
    npcs: [
      { charId: 'mohanan', x: -1.6, z: 1.6, wander: 0.6, rot: 0.5, lines: ['Ah, Sishna is home!', 'How was college today?', 'Your mother made banana fritters.'] },
      { charId: 'swapna', x: 9.4, z: -5.4, wander: 0.6, rot: Math.PI, lines: ['Come to the kitchen, I just made tea.', 'Eat something before you go out.', 'The garden jasmine bloomed today.'] },
      { charId: 'sahishna', x: -14, z: 12, wander: 3, lines: ['Didi! You are home!', 'I watered all the plants today.', 'Can we play an arcade game later?'] }
    ],
    interactables: [
      { id: 'home_sign', label: 'Family Home', x: 0, z: 12, r: 2.4, kind: 'sign', lines: ['The family mansion.', 'Where every day ends softly.'] },
      { id: 'tv_unit', label: 'Television', x: 0, z: -6.4, r: 2.0, kind: 'display', lines: ['The TV plays an old serial at low volume.', 'Nobody is really watching it. It is just home noise.'] },
      { id: 'dining', label: 'Dining Table', x: 9, z: -2, r: 2.2, kind: 'bench', lines: ['Plates are set for three.', 'Steam still rises from the rice bowls.'] }
    ],
    pickups: [{ id: 'm_c1', kind: 'coin', x: 10, z: 12, value: 5 }, { id: 'm_g1', kind: 'gem', x: -16, z: 8, value: 25 }],
    build: (api) => {
      api.box(0, 8, 2.2, 0.06, 12, 0xb8a888, { collide: false, rough: 1 });
      api.building(0, -2, 24, 16, 5.5, 0xe8d8b8, 0x9a4a3a, { door: 'front', doorTo: { x: 0, z: 6, zone: 'Living Room' }, doorLabel: 'Enter home', flat: true });
      api.label3D(0, 6.6, 6.4, 'FAMILY MANSION', '#ffe9a8');
      api.box(12, 8, 5, 0.3, 4, 0xc8a878, { y: 5.5 });
      api.box(14.4, 8, 0.15, 1.0, 4, 0x8a6a4a, { y: 5.9, collide: false });
      api.interactable({ id: 'balcony', label: 'Balcony Rail', x: 13, z: 8, r: 2.0, kind: 'display', lines: ['Evening breeze over the neighbourhood.', 'From here the whole lane glows at dusk.'] });
      // living room
      api.roomBox(0, 0, 12, 12, 3.4, 0xf0e4cc, 0xb89868, { doorSides: ['n', 'e', 'w'] });
      api.box(0, 3.2, 3.4, 0.8, 1.0, 0x7a4a3a, { y: 0 });
      api.box(0, 3.8, 3.4, 1.1, 0.4, 0x7a4a3a, { y: 0.8, collide: false });
      api.box(-2.2, 2.4, 1.0, 0.8, 2.2, 0x7a4a3a, { y: 0 });
      api.chair(2.2, 2.4, -Math.PI / 2, 0x7a4a3a, 'Sit in the armchair');
      api.box(0, -5.4, 3.0, 0.6, 0.5, 0x5a3a2a, { y: 0 });
      api.box(0, -5.6, 2.6, 1.5, 0.1, 0x101418, { y: 0.9, collide: false, emissive: 0x2a3a5a });
      // kitchen + dining
      api.roomBox(9, -4, 8, 9, 3.4, 0xf0e4cc, 0xc8b088, { doorSides: ['w', 'n'] });
      api.box(12.4, -7.4, 3.6, 0.95, 0.9, 0xd8c8a8, { y: 0 });
      api.cyl(9, -2, 0.5, 0.5, 0.72, 0x9a7648, { seg: 12 });
      api.chair(8.0, -2, Math.PI / 2, 0x8a5a3a, 'Sit for dinner');
      api.chair(10.0, -2, -Math.PI / 2, 0x8a5a3a, 'Sit for dinner');
      // bedrooms
      api.roomBox(-9, -4, 8, 9, 3.4, 0xf0e4cc, 0xc8b098, { doorSides: ['e', 'n'] });
      api.box(-11, -6, 2.2, 0.6, 3.0, 0x8a6a5a, { y: 0 });
      api.box(-11, -6, 2.0, 0.5, 2.8, 0xf0e8d8, { y: 0.6, collide: false });
      api.desk(-7.4, -2.4, Math.PI / 2, 1.6);
      api.chair(-6.4, -2.4, -Math.PI / 2, 0x8a5a3a, 'Sit at the study desk');
      // garden
      for (let i = 0; i < 8; i++) api.tree(-20 + (i % 4) * 5, 8 + Math.floor(i / 4) * 7, 'green', 0.9);
      scatterFlowers(api, -14, 14, 5, 22, [0xff8ab5, 0xffd54f]);
      for (const [lx, lz] of [[3, 12], [-3, 12]] as [number, number][]) api.lampPost(lx, lz, 0xffd8a0);
    }
  };
}

// ================= 6. KERALA TOWN =================
function keralatown(opts: Opts): WorldConfig {
  return {
    id: 'keralatown',
    name: 'Kerala Town',
    mood: 'town',
    groundColor: 0x8a8272,
    groundSize: 200,
    sky: { top: 0x3a8ac0, mid: 0x9ad0e0, bot: 0xf2e4c4, fog: 0xa8d0d8, sun: 0xfff0d0, hemi: 0.9 },
    sunPos: [40, 65, -10],
    spawn: { x: 0, z: 26 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Bus Stop', x: -14, z: 20, r: 7 },
      { name: 'Main Street', x: 0, z: 6, r: 14 },
      { name: 'Shop Row', x: 22, z: 4, r: 12 },
      { name: 'Junction', x: 0, z: -10, r: 8 }
    ],
    npcs: [
      { charId: 'amal', x: 6, z: 2, wander: 6, lines: ['Evenings the town street fills up!', 'Try the tea shop near the junction.', 'The bus to Thrissur comes at six.'] },
      { charId: 'anagha', x: -8, z: 14, wander: 5, lines: ['Waiting for the bus takes longer than the ride.', 'The tailor aunty knows everyone here.', 'Books shop has new arrivals!'] },
      { charId: 'aiswarya', x: 18, z: 0, wander: 6, lines: ['Sweets shop fresh batch just came out!', 'Kerala town evenings smell of tea and rain.', 'Window shopping counts as cardio.'] },
      { charId: 'firoz', x: 2, z: -12, wander: 6, lines: ['Junction is the heart of the town.', 'Auto rides cost twenty rupees anywhere.', 'The restaurant meals are huge.'] },
      { charId: 'gouri', x: -4, z: -6, wander: 5, lines: ['I buy jasmine flowers here every morning.', 'Street lights come alive at dusk.', 'The bus stop bench is my thinking spot.'] }
    ],
    interactables: [
      { id: 'bus_stop', label: 'Bus Stop', x: -14, z: 20, r: 2.4, kind: 'bench', lines: ['The 6:15 town bus rumbles in.', 'You watch the town go by from the bench.'] },
      { id: 'tea_shop', label: 'Tea Shop Counter', x: 4, z: -8.4, r: 2.2, kind: 'counter', lines: ['"Chaya!" — a steaming glass lands in front of you.', 'Strong, sweet, perfect.'] },
      { id: 'restaurant', label: 'Restaurant Board', x: -20, z: 6.2, r: 2.4, kind: 'sign', lines: ['ANANDA BHAVAN — MEALS · PAROTTA', 'The waiter waves you in.'] },
      { id: 'sweets', label: 'Sweets Display', x: 24, z: 4.8, r: 2.2, kind: 'shop', lines: ['Kerala sweets in neat rows.', 'You buy a small box of halwa.'] }
    ],
    pickups: [{ id: 'k_c1', kind: 'coin', x: 10, z: 18, value: 5 }, { id: 'k_c2', kind: 'coin', x: -8, z: -2, value: 5 }, { id: 'k_g1', kind: 'gem', x: 26, z: -6, value: 25 }],
    build: (api) => {
      api.box(0, 4, 10, 0.06, 60, 0x6a6a60, { collide: false, rough: 1 });
      api.box(0, -34, 8, 0.06, 30, 0x6a6a60, { collide: false, rough: 1 });
      const shops: [number, number, number, string][] = [
        [16, 8, 0x6a9a5a, 'SUPER MARKET'], [22, 8, 0x9a6a4a, 'BOOKS & STATIONERY'], [28, 8, 0x4a7a9a, 'PHARMACY'],
        [16, -2, 0xb08a4a, 'SWEETS'], [22, -2, 0x8a5a6a, 'TAILOR'], [28, -2, 0x5a8a8a, 'MOBILE SHOP']
      ];
      for (const [sx, sz, c, nm] of shops) api.building(sx, sz, 5.4, 6, 3.6, c, 0x8a4a2a, { sign: nm });
      api.building(4, -12, 7, 6, 3.4, 0xd8c8a0, 0x7a4a2a, { sign: 'TEA SHOP' });
      api.building(-20, 2, 8, 7, 4, 0xc8b090, 0x8a3a2a, { sign: 'ANANDA BHAVAN' });
      api.building(-26, -8, 7, 6, 3.4, 0xb8c0a8, 0x5a6a4a, { sign: 'BUSINESS HOUSE' });
      api.box(-14, 20, 5, 0.15, 3, 0x4a6a8a, { y: 2.6, collide: false });
      api.box(-16.2, 20, 0.15, 2.6, 3, 0x4a6a8a); api.box(-11.8, 20, 0.15, 2.6, 3, 0x4a6a8a);
      api.box(-14, 21.2, 4.6, 0.5, 0.5, 0x8a6a4a, { y: 0.45, collide: false });
      api.chair(-14, 20.4, Math.PI, 0x8a5a3a, 'Wait on the bus bench');
      api.label3D(-14, 17.4, 3.4, 'BUS STOP', '#d0e8ff');
      for (const [lx, lz] of [[6, 12], [-6, 12], [6, -2], [-6, -2], [12, 12], [-12, 0]] as [number, number][]) api.lampPost(lx, lz);
      for (let i = 0; i < 6; i++) api.tree(-10 + i * 6, 24 + (i % 2) * 4, 'green', 0.8);
      for (const [ax, az, c] of [[10, -6, 0xd8b830], [-10, -8, 0x3a6ad0]] as [number, number, number][]) {
        api.box(ax, az, 1.4, 1.3, 2.0, c);
        api.box(ax, az - 1.2, 1.2, 0.8, 0.6, c, { y: 1.0, collide: false });
      }
    }
  };
}

// ================= 7. NATURE RETREAT =================
function nature(opts: Opts): WorldConfig {
  const heightAt = (x: number, z: number) =>
    Math.sin(x * 0.05) * 1.2 + Math.cos(z * 0.04) * 1.0 + Math.sin((x + z) * 0.02) * 1.5 + 1.2;
  return {
    id: 'nature',
    name: 'Nature Retreat',
    mood: 'nature',
    groundColor: 0x4a9a48,
    groundSize: 220,
    heightAt,
    sky: { top: 0x2a7ab8, mid: 0x88d0d8, bot: 0xe8f4d0, fog: 0xa8dcd8, sun: 0xfff4d8, hemi: 0.95 },
    sunPos: [50, 70, -20],
    spawn: { x: 0, z: 30 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Trailhead', x: 0, z: 30, r: 8 },
      { name: 'Lotus Pond', x: -16, z: 8, r: 10 },
      { name: 'Wooden Walkway', x: 0, z: 0, r: 12 },
      { name: 'Sunset Viewpoint', x: 22, z: -16, r: 10 },
      { name: 'Meadow Rest', x: -22, z: -12, r: 9 }
    ],
    npcs: [
      { charId: 'aysel', x: -14, z: 10, wander: 4, lines: ['The lotus flowers open with the morning sun.', 'I sketch here sometimes.', 'Listen... water, wind, nothing else.'] },
      { charId: 'joe', x: 20, z: -14, wander: 4, lines: ['Best sunset spot in the whole game.', 'The valley glows gold around six.', 'Take the walkway — it keeps the meadow safe.'] },
      { charId: 'mariya', x: -20, z: -10, wander: 4, lines: ['Meadow naps are underrated.', 'The breeze here smells of grass.', 'Slow walks fix fast days.'] }
    ],
    interactables: [
      { id: 'pond_edge', label: 'Lotus Pond', x: -16, z: 8, r: 3.0, kind: 'display', lines: ['Pink lotus buds float between broad pads.', 'A dragonfly checks you out and approves.'] },
      { id: 'view_scope', label: 'Viewpoint Scope', x: 22, z: -16, r: 2.4, kind: 'display', lines: ['From here the whole retreat rolls out in green.', 'Far hills stack like sleeping giants.'] },
      { id: 'nature_sign', label: 'Retreat Board', x: 2, z: 28, r: 2.4, kind: 'sign', lines: ['NATURE RETREAT', 'Walk slowly. Breathe deeply.', 'Stay on the wooden paths where you can.'] }
    ],
    pickups: [{ id: 'n_c1', kind: 'coin', x: 8, z: 16, value: 5 }, { id: 'n_c2', kind: 'coin', x: -10, z: -4, value: 5 }, { id: 'n_g1', kind: 'gem', x: 24, z: -18, value: 25 }],
    build: (api) => {
      const path: [number, number][] = [[0, 28], [0, 20], [-4, 12], [-10, 8], [-16, 8], [-8, 2], [0, 0], [8, -4], [16, -10], [22, -16]];
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i], [bx, bz] = path[i + 1];
        for (let s = 0; s < 4; s++) {
          const px = ax + (bx - ax) * s / 4, pz = az + (bz - az) * s / 4;
          const ang = Math.atan2(bx - ax, bz - az);
          api.box(px, pz, 1.8, 0.14, 1.0, 0x9a7a52, { rot: ang, y: heightAt(px, pz) + 0.35, collide: false });
        }
      }
      waterDisc(api, -16, 8, 6, 0x2a7a9a);
      for (let i = 0; i < 9; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(1, 4.5);
        api.cyl(-16 + Math.cos(a) * r, 8 + Math.sin(a) * r, 0.4, 0.4, 0.05, 0x3a9a5a, { y: 0.24, collide: false, seg: 8 });
      }
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(1.5, 4);
        const l = api.cyl(-16 + Math.cos(a) * r, 8 + Math.sin(a) * r, 0.16, 0.16, 0.22, 0xff9ab8, { y: 0.22, collide: false, seg: 8 });
        l.scale.y = 0.5;
      }
      api.box(22, -16, 4.4, 0.3, 4.4, 0x9a7a52, { y: heightAt(22, -16) + 0.6 });
      api.box(24.1, -16, 0.15, 1.0, 4.4, 0x8a6a42, { y: heightAt(22, -16) + 0.9, collide: false });
      api.chair(-20, -12, 0.8, 0x8a5a3a, 'Rest in the meadow');
      api.chair(6, 18, 2.4, 0x8a5a3a, 'Rest by the trail');
      for (let i = 0; i < 40; i++) {
        const x = rand(-60, 60), z = rand(-40, 50);
        if (Math.hypot(x, z) < 8) continue;
        api.tree(x, z, i % 5 === 0 ? 'pine' : 'green', 0.7 + Math.random() * 0.8);
      }
      scatterFlowers(api, -22, -12, 6, 30, [0xffd54f, 0xff8ab5, 0x9dff6b]);
      scatterFlowers(api, 6, 24, 5, 20, [0xffd54f, 0x9dff6b]);
      api.label3D(0, 26.4, 4, 'NATURE RETREAT', '#d8ffd0');
    }
  };
}

// ================= 8. ENTERTAINMENT & SOCIAL PLAZA =================
function plaza(opts: Opts): WorldConfig {
  const machines: [string, number][] = [
    ['memory', -10], ['mole', -10], ['reaction', -10], ['numbers', -10],
    ['word', 10], ['maze', 10], ['bubble', 10], ['flappy', 10]
  ];
  return {
    id: 'plaza',
    name: 'Entertainment & Social Plaza',
    mood: 'plaza',
    groundColor: 0x8a8aa0,
    groundSize: 150,
    sky: { top: 0x2a1a4a, mid: 0x5a3a8a, bot: 0xc88ad0, fog: 0x8a6aa8, sun: 0xffd0f0, hemi: 0.85, ambient: 0.4 },
    sunPos: [-30, 50, 20],
    spawn: { x: 0, z: 16 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Plaza Entrance', x: 0, z: 16, r: 7 },
      { name: 'Arcade West', x: -10, z: -2, r: 10 },
      { name: 'Arcade East', x: 10, z: -2, r: 10 },
      { name: 'Photo Spot', x: 0, z: -12, r: 6 },
      { name: 'Lounge', x: 0, z: 4, r: 7 }
    ],
    npcs: [
      { charId: 'anagha', x: 0, z: 6, wander: 4, lines: ['The plaza glows at night!', 'Photo spot wall is new.', 'Beat my Memory Match score?'] },
      { charId: 'mubi', x: -8, z: 0, wander: 5, lines: ['Arcade machines link to the real games!', 'Whack-a-Mole is rigged... I say skill.', 'High scores live on your profile.'] },
      { charId: 'abhay', x: 8, z: 0, wander: 5, lines: ['Endless Runner is my jam.', 'The lounge sofa is prime people-watching.', 'Neon everything. Love it.'] },
      { charId: 'kiran', x: 2, z: -12, wander: 3, lines: ['Photo spot! Stand on the star.', 'Flash effect included, free of cost.', 'Say cheese, Sishna!'] }
    ],
    interactables: [
      { id: 'plaza_sign', label: 'Plaza Board', x: 3, z: 14, r: 2.4, kind: 'sign', lines: ['ENTERTAINMENT & SOCIAL PLAZA', 'Arcade machines here connect to the real arcade games.', 'Interact with a glowing cabinet to play!'] },
      { id: 'photo_wall', label: 'Photo Wall', x: 0, z: -13, r: 2.6, kind: 'photo', action: 'photo' }
    ],
    pickups: [{ id: 'p_c1', kind: 'coin', x: 6, z: 10, value: 5 }, { id: 'p_g1', kind: 'gem', x: -6, z: -8, value: 25 }],
    build: (api) => {
      api.building(0, 20, 22, 6, 5, 0x6a5a9a, 0x2a1a4a, { flat: true, sign: 'SISHNA PLAZA', door: 'front', doorTo: { x: 0, z: 10, zone: 'Plaza Entrance' }, doorLabel: 'Enter the plaza' });
      api.roomBox(0, -2, 34, 26, 6, 0x8a7ab8, 0x5a5070, { doorSides: ['n'], ceiling: true });
      machines.forEach(([gid, mx], i) => {
        const mz = -6 + (i % 4) * 4;
        api.box(mx, mz, 1.2, 1.9, 0.9, 0x2a2440, { rot: mx < 0 ? -Math.PI / 2 : Math.PI / 2 });
        api.box(mx + (mx < 0 ? -0.2 : 0.2), mz, 0.7, 0.5, 0.08, 0x101020, { y: 1.2, rot: mx < 0 ? -Math.PI / 2 : Math.PI / 2, collide: false, emissive: 0x6a3aff });
        api.interactable({ id: `arc_${gid}`, label: `Play ${gid.toUpperCase()} machine`, x: mx + (mx < 0 ? -1.3 : 1.3), z: mz, r: 1.8, kind: 'arcade', action: `arcade:${gid}` });
      });
      api.label3D(-10, 1.4, 6.2, 'ARCADE WEST', '#d8b8ff');
      api.label3D(10, 1.4, 6.2, 'ARCADE EAST', '#d8b8ff');
      api.box(0, -13, 6, 3.2, 0.4, 0x3a2a5a, { collide: false });
      for (let i = 0; i < 5; i++) api.box(-2.4 + i * 1.2, -12.7, 0.9, 0.7, 0.06, 0x1a1428, { y: 0.6, rot: 0, collide: false, emissive: 0x4a2a7a });
      api.box(0, 4, 3.6, 0.8, 1.1, 0x7a3a6a, { y: 0 });
      api.chair(-2.4, 4, -Math.PI / 2, 0x7a3a6a, 'Lounge seat');
      api.chair(2.4, 4, Math.PI / 2, 0x7a3a6a, 'Lounge seat');
      api.cyl(0, 4, 0.4, 0.4, 0.5, 0xd0b0e0, { seg: 10, collide: false });
      api.building(-16, 12, 6, 5, 3.4, 0x5a4a8a, 0x2a1a4a, { sign: 'GIFT SHOP' });
      api.building(16, 12, 6, 5, 3.4, 0x4a6a8a, 0x1a2a4a, { sign: 'SNACK BAR' });
      for (const [lx, lz] of [[-6, 12], [6, 12], [-6, -10], [6, -10]] as [number, number][]) api.lampPost(lx, lz, 0xd8b0ff);
    }
  };
}

// ================= 9. DREAM MANSION & GARDEN =================
function dreammansion(opts: Opts): WorldConfig {
  return {
    id: 'dreammansion',
    name: 'Dream Mansion & Garden',
    mood: 'home',
    groundColor: 0x4a8a40,
    groundSize: 180,
    sky: { top: 0x2a5ab8, mid: 0x88b8e8, bot: 0xf2ead0, fog: 0xa8c0e0, sun: 0xfff0d8, hemi: 0.9 },
    sunPos: [40, 65, 20],
    spawn: { x: 0, z: 26 },
    aswinCompanion: opts.aswinCompanion,
    playerTint: opts.playerTint,
    playerHeight: opts.playerHeight,
    zones: [
      { name: 'Estate Gate', x: 0, z: 26, r: 8 },
      { name: 'Mansion Halls', x: 0, z: 0, r: 12 },
      { name: 'Pool Deck', x: 14, z: 6, r: 8 },
      { name: 'Grand Garden', x: -16, z: 8, r: 12 }
    ],
    npcs: [
      { charId: 'sahishna', x: -14, z: 8, wander: 4, lines: ['This estate is HUGE!', 'Pool! Pool! Pool!', 'I claim the biggest bedroom.'] },
      { charId: 'aswin', x: 4, z: 4, wander: 5, lines: ['Every item you buy in My Mansion appears here.', 'Decorate it — the estate listens.', 'Poolside evenings, hmm?'] },
      { charId: 'mohanan', x: 14, z: 4, wander: 3, lines: ['A fine estate. Keep it tidy.', 'The pool needs a lifeguard. That is me.', 'Garden roses were your mother\'s idea.'] },
      { charId: 'swapna', x: -4, z: -6, wander: 3, lines: ['The halls echo beautifully.', 'I hung curtains in every room.', 'Dinner on the terrace tonight?'] }
    ],
    interactables: [
      { id: 'dm_gate', label: 'Estate Gate', x: 0, z: 24, r: 2.6, kind: 'sign', lines: ['DREAM MANSION ESTATE', 'Owned by: Sishna', 'Decorate from the My Mansion menu.'] },
      { id: 'dm_pool', label: 'Swimming Pool', x: 14, z: 6, r: 3.2, kind: 'pool', lines: ['You dip your feet in the cool water.', 'The garden birds approve of the ripples.'] }
    ],
    pickups: [{ id: 'd_c1', kind: 'coin', x: 8, z: 20, value: 5 }, { id: 'd_g1', kind: 'gem', x: -18, z: 12, value: 25 }],
    build: (api) => {
      api.box(-5.6, 26, 1.0, 5, 1.0, 0xb8a070); api.box(5.6, 26, 1.0, 5, 1.0, 0xb8a070);
      api.label3D(0, 23.4, 6.4, 'DREAM MANSION', '#ffe9a8');
      api.box(0, 14, 4, 0.06, 20, 0xcabfa0, { collide: false, rough: 1 });
      api.building(0, -2, 28, 18, 9, 0xe8dcc0, 0x7a4a2a, { door: 'front', doorTo: { x: 0, z: 6, zone: 'Mansion Halls' }, doorLabel: 'Enter the halls' });
      api.roomBox(0, 0, 22, 14, 5, 0xf0e8d4, 0xc8b088, { doorSides: ['s'] });
      api.chair(0, -4, Math.PI, 0xb08a5a, 'The grand chair');
      api.cyl(0, 0, 0.7, 0.7, 0.6, 0xd8c8a0, { seg: 14, collide: false });
      for (let i = 0; i < 2; i++) {
        api.box(-6 - i * 3.2, -5.5, 0.4, 2.6, 2.8, 0x8a6a4a, { collide: false });
        api.box(6 + i * 3.2, -5.5, 0.4, 2.6, 2.8, 0x8a6a4a, { collide: false });
      }
      // pool deck
      api.box(14, 6, 12, 0.15, 10, 0xcabfa0, { collide: false, rough: 1 });
      waterDisc(api, 14, 6, 3.6, 0x2a8ab8);
      api.chair(11.4, 6, -Math.PI / 2, 0xd8c8a0, 'Poolside lounger');
      api.chair(11.4, 8.4, -Math.PI / 2, 0xd8c8a0, 'Poolside lounger');
      // grand garden
      for (let i = 0; i < 16; i++) api.tree(-30 + (i % 6) * 6, 0 + Math.floor(i / 6) * 8, i % 4 === 0 ? 'pine' : 'green', 0.8);
      scatterFlowers(api, -16, 8, 7, 40, [0xff8ab5, 0xffd54f, 0x9dff6b, 0xff6b6b]);
      api.box(-16, 8, 3, 0.1, 14, 0x8a8a80, { rot: 0.4, collide: false, rough: 1 });
      // purchased mansion items appear as real furniture
      const spot: Record<string, [number, number, number, number]> = {
        sofa_gold: [0, 2.2, 0xd8b040, 0], plant_palm: [7.4, 4.4, 0x3a8a3a, 0], tv_big: [0, -6.4, 0x1a1a24, 0],
        lamp_crystal: [-7.4, 4.4, 0xd0e8ff, 0], rug_red: [0, -1.4, 0x8a2a2a, 1], aquarium: [-11, 1.4, 0x2a6a8a, 0],
        piano: [9, -4.4, 0x1a1a1a, 0], trophy_case: [11, 1.4, 0x8a6a3a, 0], bookshelf: [-11, -4.4, 0x6a4a2a, 0],
        balloon_pack: [4.4, 8.4, 0xff6b8a, 0]
      };
      for (const item of opts.mansionItems ?? []) {
        const s = spot[item];
        if (!s) continue;
        const [ix, iz, ic, flat] = s;
        api.box(ix, iz, flat ? 4.4 : 1.6, flat ? 0.05 : 1.2, flat ? 3 : 1.2, ic, { emissive: ic, collide: flat !== 1 });
      }
      for (const [lx, lz] of [[6, 18], [-6, 18], [10, 0], [-10, 0]] as [number, number][]) api.lampPost(lx, lz, 0xffe0b0);
    }
  };
}

// ================= registry =================
const BUILDERS: Record<string, (opts: Opts) => WorldConfig> = {
  jyothi, gec, huggamug, rapidtech, mansion, keralatown, nature, plaza, dreammansion
};

export function buildWorldConfig(id: WorldId, opts: Opts = {}): WorldConfig {
  const b = BUILDERS[id];
  if (!b) throw new Error(`unknown world: ${id}`);
  return b(opts);
}

export type { WorldMode };

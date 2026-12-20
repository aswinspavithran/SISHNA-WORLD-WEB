// SISHNA WORLD — the nine explorable worlds (real 3D builders on the shared engine)
import * as THREE from 'three';
import { WorldConfig, WorldAPI, WorldNPCDef, WorldInteractable } from './worldEngine';
import { WorldId, WorldMode } from './data/worlds';

type ModeSpot = { x: number; z: number; anim?: string; lines?: string[] };

function npc(
  charId: string, x: number, z: number, wander: number, lines: string[],
  schedule?: Partial<Record<WorldMode, ModeSpot>>, rot?: number
): WorldNPCDef {
  return { charId, x, z, wander, lines, schedule, rot };
}

function coin(api: WorldAPI, id: string, x: number, z: number, v = 5) { api.pickup(id, 'coin', x, z, v); }
function gem(api: WorldAPI, id: string, x: number, z: number) { api.pickup(id, 'gem', x, z, 1); }

function interact(api: WorldAPI, def: Partial<WorldInteractable> & { id: string; label: string; x: number; z: number; r: number; kind: WorldInteractable['kind'] }) {
  api.interact(def as WorldInteractable);
}

// ================= 1. JYOTHI ENGINEERING COLLEGE =================
function jyothi(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // main academic block (two wings + bridge)
    api.building(-16, -14, 10, 6, 8, 0xc9d6e8, { doorId: 'jy_main_a', doorLabel: 'Main Block A', sign: 'Main Block A', to: { x: -16, z: -9, zone: 'Corridor A' } });
    api.building(16, -14, 10, 6, 8, 0xc9d6e8, { doorId: 'jy_main_b', doorLabel: 'Main Block B', sign: 'Main Block B', to: { x: 16, z: -9, zone: 'Corridor B' } });
    // sky bridge between wings
    api.box(0, -14, 12, 1.2, 2.4, 0x9fb3cc, { lift: 4.2, collide: false });
    // library
    api.building(0, -34, 14, 5.5, 9, 0xd8cdb8, { doorId: 'jy_lib', doorLabel: 'Enter Library', sign: 'Library', to: { x: 0, z: -29, zone: 'Library' } });
    // amphitheatre
    for (let i = 0; i < 4; i++) {
      api.cyl(26, 30 + i * 2.2, 7 - i * 1.5, 7 - i * 1.5, 0.5, 0xb8a888, { collide: false, seg: 18 });
    }
    api.zone('Amphitheatre', 26, 32, 9);
    // garden with pond
    api.water(-28, 26, 4, 0x4aa8c8);
    for (const [tx, tz] of [[-20, 20], [-34, 16], [-14, 32], [22, 14], [30, -2], [-4, 22], [8, 34]]) api.tree(tx, tz, 1.0 + Math.random() * 0.4);
    api.zone('College Garden', -28, 26, 12);
    api.zone('Main Block', -16, -10, 14);
    api.zone('Library', 0, -30, 12);
    api.path(-16, -8, 0, -26, 2.2);
    api.path(16, -8, 0, -26, 2.2);
    api.path(0, -26, 0, 30, 2.6);
    // benches & seats
    api.bench(-8, 4, 0.4, 'jy_b1'); api.bench(8, 6, -0.6, 'jy_b2');
    api.chairSeat(3.2, -8.4, 0.4, 'jy_c1', 'Sit in class');
    api.chairSeat(-3.2, -8.4, -0.4, 'jy_c2', 'Sit in class');
    // sports ground
    api.zone('Sports Ground', 34, -30, 12);
    const goal1 = api.box(34, -38, 4, 2.2, 0.2, 0xdddddd, { collide: false });
    goal1.castShadow = false;
    interact(api, { id: 'jy_sign', label: 'Read the notice board', x: 0, z: -6, r: 1.6, kind: 'sign', lines: ['“Jyothi Engineering College — Kindling engineers since 2002.”', '“Tech fest next month! All departments welcome.”'] });
    coin(api, 'jy_coin1', -6, 12); coin(api, 'jy_coin2', 12, 2); coin(api, 'jy_coin3', -26, 30);
    coin(api, 'jy_coin4', 24, 28); coin(api, 'jy_coin5', 30, -26); gem(api, 'jy_gem1', 0, -40);
    // lamps
    api.lamp(-6, 18); api.lamp(6, 18); api.lamp(0, -20);
  };
}

function jyothiNPCs(): WorldNPCDef[] {
  return [
    npc('aswin', -6, 8, 5, [
      'Hey Sishna! This is where we first met, remember?',
      'The library has the best corner seats.',
      'Let\'s grab lemon tea at Huggamug after class.'
    ], {
      class: { x: 3.2, z: -7.4, anim: 'Sit' },
      interval: { x: -4, z: 2 },
      lunch: { x: 8, z: 14 },
      evening: { x: 26, z: 30 }
    }),
    npc('anusree', 8, 10, 6, [
      'Interval already? The canteen samosa disappears fast!',
      'I love the garden pond — so calm.',
      'Library corner seats are the best study spot.'
    ], {
      class: { x: -3.2, z: -7.4, anim: 'Sit' },
      interval: { x: 4, z: 4 },
      lunch: { x: 6, z: 16 },
      evening: { x: -24, z: 24 }
    }),
    npc('aravind', 22, 4, 8, [
      'Cricket at the sports ground after hours?',
      'I fixed the projector in Block B, finally.',
      'The bridge between blocks is the shortcut.'
    ], {
      class: { x: 4.4, z: -7.8, anim: 'Sit' },
      interval: { x: 10, z: 0 },
      lunch: { x: 10, z: 14 },
      evening: { x: 32, z: -28 }
    }),
    npc('farah', -14, 12, 6, [
      'The amphitheatre practice is going well!',
      'Did you see the new notice board?',
      'Evening campus walks are the best.'
    ], {
      class: { x: -4.4, z: -7.8, anim: 'Sit' },
      interval: { x: -10, z: 2 },
      lunch: { x: -8, z: 14 },
      evening: { x: 26, z: 32 }
    }),
    npc('mubi', -26, 18, 7, [
      'I am guarding this pond. The fish know me.',
      'College garden in the evening = peaceful.',
      'Race you to the library!'
    ], {
      class: { x: 5.6, z: -7.4, anim: 'Sit' },
      interval: { x: -6, z: 6 },
      lunch: { x: 4, z: 16 },
      evening: { x: -28, z: 26 }
    })
  ];
}

// ================= 2. GEC THRISSUR =================
function gec(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // seven department blocks in an arc
    const depts = ['Civil', 'Mechanical', 'Electrical', 'Electronics', 'Computer Science', 'Architecture', 'Chemical'];
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.25 + (i / 6) * 1.5);
      const x = Math.cos(a) * 34, z = Math.sin(a) * 34 - 6;
      api.building(x, z, 8, 5, 7, 0xd6cfc0, { flatRoof: true, doorId: `gec_dept_${i}`, doorLabel: `${depts[i]} Dept`, sign: depts[i], to: { x: x * 0.55, z: z * 0.55, zone: `${depts[i]} Department` } });
      api.path(0, -6, x * 0.5, z * 0.5, 1.8);
    }
    // big playground
    api.zone('Playground', 0, 30, 16);
    api.box(0, 44, 10, 0.15, 5, 0x3a7a4a, { collide: false, rough: 0.4 }); // pitch strip
    api.cyl(-14, 34, 3.2, 3.2, 0.9, 0x8a9ab0, { collide: true, seg: 16 }); // pavilion base
    // canteen
    api.building(-30, -20, 12, 5, 8, 0xc8b8a0, { doorId: 'gec_canteen', doorLabel: 'Canteen', sign: 'Canteen', to: { x: -30, z: -13, zone: 'Canteen' } });
    // main gate
    api.box(-6, -52, 1.2, 4.5, 1.2, 0x9a8a6a); api.box(6, -52, 1.2, 4.5, 1.2, 0x9a8a6a);
    api.box(0, -52, 13.4, 1.0, 1.0, 0x9a8a6a, { lift: 4.5, collide: false });
    api.label(0, 6.2, -51, 'GEC THRISSUR');
    api.zone('Main Gate', 0, -48, 10);
    for (const [tx, tz] of [[-18, 6], [18, 8], [-36, 2], [36, 4], [-10, -30], [12, -32]]) api.tree(tx, tz, 1.2);
    api.bench(6, 20, 0.2, 'gec_b1'); api.bench(-6, 22, -0.2, 'gec_b2');
    api.lamp(-12, 12); api.lamp(12, 12); api.lamp(0, -18);
    interact(api, { id: 'gec_board', label: 'Read the department board', x: 0, z: -40, r: 1.8, kind: 'sign', lines: ['Government Engineering College Thrissur.', 'Seven departments, endless projects, one big family.'] });
    coin(api, 'gec_coin1', -10, 8); coin(api, 'gec_coin2', 14, 24); coin(api, 'gec_coin3', -26, 26);
    coin(api, 'gec_coin4', 20, -12); coin(api, 'gec_coin5', 0, 38); gem(api, 'gec_gem1', -36, -26);
  };
}

function gecNPCs(): WorldNPCDef[] {
  const campus: Record<WorldMode, ModeSpot> = {
    class: { x: -2, z: -30, anim: 'Sit' },
    interval: { x: 0, z: -12 },
    lunch: { x: -28, z: -14 },
    evening: { x: 0, z: 28 }
  };
  const spread = (i: number): Partial<Record<WorldMode, ModeSpot>> => ({
    class: { x: campus.class.x + (i - 4) * 1.3, z: campus.class.z, anim: 'Sit' },
    interval: { x: campus.interval.x + (i - 4) * 2.2, z: campus.interval.z },
    lunch: { x: campus.lunch.x + (i % 3) * 1.8, z: campus.lunch.z + Math.floor(i / 3) * 1.6 },
    evening: { x: campus.evening.x + (i - 4) * 2.6, z: campus.evening.z }
  });
  return [
    npc('abhay', 8, -6, 6, ['Playground cricket tonight?', 'The CS lab computers are finally upgraded.', 'GEC campus is huge — good for evening walks.'], spread(1)),
    npc('aiswarya', -10, -4, 6, ['Architecture studio submissions never end!', 'The canteen meals are the best part of GEC.', 'Have you visited all seven departments?'], spread(2)),
    npc('anagha', 12, 6, 7, ['Interval snacks run out so fast here.', 'Let\'s study at the pavilion.', 'The playground is perfect at sunset.'], spread(3)),
    npc('firoz', -16, 10, 7, ['Electrical lab is my second home.', 'Careful with the chemical dept corridor — smells funny.', 'Bus from main gate at 4:30, don\'t miss it.'], spread(4)),
    npc('gouri', 20, -16, 6, ['The department arc looks amazing from above.', 'Fest preparations are on! Join the team.', 'Library seats go quick during exams.'], spread(5)),
    npc('joe', -22, 0, 8, ['Mechanical workshop = metal and noise. Love it.', 'Come, I\'ll show you the robotics corner.', 'Evening matches at the big ground!'], spread(6)),
    npc('kiran', 26, 2, 7, ['New project ideas brewing at Rapid Tech.', 'The main gate clock tower view is great.', 'Chai break?'], spread(7)),
    npc('mariya', -8, 26, 6, ['The playground grass is perfect for naps.', 'Chemical dept fests are legendary.', 'Walk to the temple pond later?'], spread(8)),
    npc('soorya', 14, 30, 7, ['Golden hour at GEC is unbeatable.', 'I am the official photographer of our class.', 'Say cheese!'], spread(9))
  ];
}

// ================= 3. HUGGAMUG CAFE =================
function huggamug(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // cafe building interior feel: floor + counter + windows
    api.box(0, 0, 26, 0.14, 18, 0x9a7a5a, { collide: false, rough: 0.5 }); // wooden floor
    const counter = api.box(0, -6, 9, 1.05, 1.4, 0x6a4a32, { rough: 0.5 });
    counter.castShadow = false;
    api.box(0, -6.9, 8.6, 0.9, 0.5, 0xd8d2c8, { lift: 1.05, collide: false }); // counter top
    // coffee machine & cakes display
    api.box(-2.4, -6.6, 0.7, 0.9, 0.6, 0x2a2a30, { lift: 1.55, collide: false, metal: 0.4 });
    api.box(2.2, -6.7, 1.6, 0.8, 0.5, 0xe8d8c0, { lift: 1.55, collide: false });
    // tables + chairs
    const tables: [number, number][] = [[-6, 2], [6, 2], [-8, -2], [8, -2], [0, 6], [-4, 10], [4, 10]];
    let ci = 0;
    for (const [tx, tz] of tables) {
      api.table(tx, tz, 1.3, 0.9, 0x8a6a4a);
      api.chairSeat(tx - 0.95, tz, 0.5, `hg_c${++ci}`, 'Take a seat');
      api.chairSeat(tx + 0.95, tz, Math.PI - 0.5, `hg_c${++ci}`, 'Take a seat');
    }
    // window nook
    api.zone('Window Nook', 0, 12, 6);
    api.zone('Cafe Floor', 0, 0, 10);
    // board games shelf
    api.box(11.6, 4, 0.5, 2.2, 2.4, 0x7a5a3a);
    interact(api, { id: 'hg_games', label: 'Browse board games', x: 10.9, z: 4, r: 1.6, kind: 'book', lines: ['Ludo, Snakes & Ladders, Scrabble…', 'Winner gets the last cookie. House rules!'] });
    // menu board
    api.label(0, 3.4, -7.6, 'HUGGAMUG CAFE');
    interact(api, { id: 'hg_counter', label: 'Order lemon tea', x: 0, z: -4.6, r: 2.0, kind: 'counter', action: 'lemon_tea', lines: ['One famous lemon tea, coming up! ☕', 'Sip it slowly. Made it extra warm for you.'] });
    // fairy lights
    for (let i = -5; i <= 5; i++) {
      const bulb = api.sph(i * 2.2, 3.6, 14.4, 0.07, 0xffd9a0, { seg: 6 });
      bulb.castShadow = false;
      bulb.userData.glow = true;
    }
    coin(api, 'hg_coin1', -7, 6); coin(api, 'hg_coin2', 7, 8); coin(api, 'hg_coin3', 0, 12); gem(api, 'hg_gem1', -10, 0);
    api.lamp(-12, 10, 0xffd9a0); api.lamp(12, 10, 0xffd9a0);
  };
}

function huggamugNPCs(): WorldNPCDef[] {
  return [
    npc('aswin', 0, -4.2, 0.6, [
      'Welcome to Huggamug! The lemon tea here is famous.',
      'I barely leave the counter when I visit.',
      'Try the window nook at sunset.'
    ], undefined, Math.PI),
    npc('anusree', -6, 4, 2, ['Table by the window is the best people-watching spot.', 'Board games later?', 'Their chocolate cake sells out by evening.']),
    npc('joe', 6, 4, 2, ['I ordered the biggest thing on the menu.', 'Tea + rain outside = perfect day.', 'Sishna! Join us, we saved you a seat.'])
  ];
}

// ================= 4. RAPID TECH PROJECT CENTRE =================
function rapidtech(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    api.building(-18, -10, 12, 5.5, 9, 0x9fb8c8, { flatRoof: true, doorId: 'rt_lab', doorLabel: 'Electronics Lab', sign: 'Electronics Lab', to: { x: -18, z: -4, zone: 'Electronics Lab' } });
    api.building(18, -10, 12, 5.5, 9, 0x8fb8a8, { flatRoof: true, doorId: 'rt_code', doorLabel: 'Developer Bay', sign: 'Developer Bay', to: { x: 18, z: -4, zone: 'Developer Bay' } });
    // demo stage
    api.box(0, 22, 8, 0.8, 6, 0x6a7a8a, { rough: 0.4 });
    api.label(0, 3.4, 22, 'DEMO STAGE');
    api.zone('Demo Stage', 0, 22, 10);
    // computer desks
    for (const [dx, dz] of [[-6, 6], [-2, 6], [2, 6], [6, 6]]) {
      api.table(dx, dz, 1.4, 0.8, 0x4a5a6a);
      api.box(dx, dz - 0.15, 0.5, 0.42, 0.1, 0x1a1a20, { lift: 0.78, collide: false, metal: 0.3 });
      api.box(dx, dz - 0.15, 0.05, 0.34, 0.22, 0x86c8e8, { lift: 1.05, collide: false });
      api.chairSeat(dx, dz + 0.85, Math.PI, `rt_c${dx}`, 'Work here');
    }
    // circuit benches outside
    api.table(-10, 14, 1.6, 0.9, 0x5a6a5a);
    api.table(10, 14, 1.6, 0.9, 0x5a6a5a);
    interact(api, { id: 'rt_whiteboard', label: 'Read the whiteboard', x: 4, z: 10, r: 1.8, kind: 'display', lines: ['Roadmap: ✔ circuit ✔ chassis ⬜ firmware ⬜ demo', '“Ship it before the deadline!” — lead'] });
    // 3D printer
    api.box(8, 10, 0.8, 0.9, 0.8, 0x2a2a34, { metal: 0.4 });
    interact(api, { id: 'rt_printer', label: 'Watch the 3D printer', x: 8, z: 10.9, r: 1.5, kind: 'computer', lines: ['The printer hums along, layer by layer.', 'It is making a tiny mascot for the demo.'] });
    api.lamp(-14, 4); api.lamp(14, 4); api.lamp(0, 16);
    coin(api, 'rt_coin1', -8, 12); coin(api, 'rt_coin2', 8, 16); coin(api, 'rt_coin3', 0, 26); gem(api, 'rt_gem1', -20, 6);
    for (const [tx, tz] of [[-24, 6], [24, 6], [-12, 20], [12, 20]]) api.tree(tx, tz, 0.9);
  };
}

function rapidtechNPCs(): WorldNPCDef[] {
  return [
    npc('aravind', -16, 2, 4, ['Solder smoke means progress.', 'The line follower bot almost works!', 'Check the new PCB — I designed it.']),
    npc('firoz', 16, 2, 4, ['Deploys go green on Fridays. Usually.', 'The firmware bug was a race condition. Classic.', 'Need a hand with your project?']),
    npc('kiran', 0, 16, 5, ['Demo day is coming — stage fright is real.', 'The 3D printer is our office pet.', 'Ideas welcome, coffee mandatory.'])
  ];
}

// ================= 5. FAMILY MANSION =================
function mansion(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // house
    api.building(0, -14, 16, 7, 10, 0xe8d8b8, { doorId: 'mn_door', doorLabel: 'Enter home', sign: 'Home Sweet Home', to: { x: 0, z: -6, zone: 'Living Room' } });
    // courtyard garden
    api.water(0, 12, 2.6, 0x4aa8c8);
    for (const [tx, tz] of [[-12, 8], [12, 8], [-14, -2], [14, -2], [-8, 18], [8, 18]]) api.tree(tx, tz, 0.85, 0x3a9a5a);
    api.zone('Courtyard Garden', 0, 12, 10);
    api.zone('Living Room', 0, -8, 8);
    // swing
    api.box(-10, 14, 0.3, 2.6, 0.3, 0x7a5a3a, { lift: 2.4, collide: false });
    api.box(-10, 15.4, 2.4, 0.16, 2.2, 0x7a5a3a, { collide: false });
    api.bench(-10, 14.6, 0, 'mn_swing', 'Sit on the swing');
    // terrace chairs
    api.chairSeat(6, -2, -0.4, 'mn_t1', 'Evening seat');
    api.chairSeat(7.6, -1, -0.4, 'mn_t2', 'Evening seat');
    // flower beds
    for (let i = 0; i < 10; i++) {
      api.sph(-4 + Math.random() * 8, 0.15, 8 + Math.random() * 3, 0.1, [0xff7a8a, 0xffd166, 0x9dff6b][i % 3], { seg: 6 });
    }
    api.lamp(-6, 0, 0xffe2b0); api.lamp(6, 0, 0xffe2b0);
    interact(api, { id: 'mn_sofa', label: 'Relax on the sofa', x: 0, z: -7.2, r: 1.8, kind: 'bench', lines: ['The sofa still has your favorite cushion.', 'Evening TV + family = perfect.'] });
    interact(api, { id: 'mn_kitchen', label: 'Peek into the kitchen', x: -4, z: -6.5, r: 1.6, kind: 'counter', lines: ['Something smells amazing.', 'Appam batter is resting for tomorrow.'] });
    coin(api, 'mn_coin1', -8, 6); coin(api, 'mn_coin2', 8, 6); coin(api, 'mn_coin3', 0, 18); gem(api, 'mn_gem1', -14, 14);
  };
}

function mansionNPCs(): WorldNPCDef[] {
  return [
    npc('mohanan', -6, -4, 3, ['The garden roses came up nicely this year.', 'Evening tea on the terrace?', 'How was college today?'], undefined, 0.4),
    npc('swapna', 6, -4, 3, ['I kept some snacks for you in the kitchen.', 'Sahishna finished her homework already — show-off.', 'Dinner is at eight, don\'t be late.'], undefined, -0.4),
    npc('sahishna', 0, 6, 4, ['Akka! I found a ladybug in the garden!', 'Come play Ludo tonight, I\'ll beat you.', 'The swing is MY seat after six o\'clock.'])
  ];
}

// ================= 6. KERALA TOWN =================
function keralatown(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // main street
    api.path(-40, 0, 40, 0, 5, 0xa89880);
    // tea stall
    api.building(-24, -8, 8, 4.2, 6, 0xd0b890, { doorId: 'kt_tea', doorLabel: 'Tea stall', sign: 'Chaya Kada', to: { x: -24, z: -4.6, zone: 'Tea Stall' } });
    // bakery
    api.building(-8, -8, 9, 4.6, 6, 0xe0c8a8, { doorId: 'kt_bakery', doorLabel: 'Bakery', sign: 'Bakery', to: { x: -8, z: -4.6, zone: 'Bakery' } });
    // textile shop
    api.building(10, -8, 10, 4.8, 6, 0xc8b0d0, { doorId: 'kt_textile', doorLabel: 'Textile shop', sign: 'Textiles', to: { x: 10, z: -4.6, zone: 'Textile Shop' } });
    // bus stop
    api.box(24, -2, 4.5, 0.2, 2.6, 0x8a9ab0, { lift: 2.6, collide: false });
    api.bench(24, -2.4, 0, 'kt_bus', 'Wait for the bus');
    api.label(24, 4.2, -2, 'BUS STOP');
    api.zone('Bus Stop', 24, -2, 7);
    // temple pond
    api.water(32, 14, 5, 0x4a98b8);
    api.zone('Temple Pond', 32, 14, 9);
    // coconut trees
    for (const [tx, tz] of [[-34, 8], [-16, 10], [4, 12], [20, 12], [38, 6], [-40, -4], [40, -6]]) api.tree(tx, tz, 1.3, 0x2f9a5f);
    // street lamps
    for (const lx of [-28, -14, 0, 14, 28]) api.lamp(lx, 3.4, 0xffd9a0);
    interact(api, { id: 'kt_tea_counter', label: 'Order strong chaya', x: -24, z: -4, r: 1.8, kind: 'counter', lines: ['“One strong chaya!” — coming right up.', 'Best with banana fritters.'] });
    interact(api, { id: 'kt_bakery_counter', label: 'Buy snacks', x: -8, z: -4, r: 1.8, kind: 'shop', lines: ['Fresh puffs just out of the oven.', 'Take some plum cake for the road.'] });
    interact(api, { id: 'kt_textile_counter', label: 'Browse fabrics', x: 10, z: -4, r: 1.8, kind: 'shop', lines: ['New Kasavu sarees this week.', 'Colors for every festival.'] });
    coin(api, 'kt_coin1', -30, 4); coin(api, 'kt_coin2', -12, 6); coin(api, 'kt_coin3', 6, 4);
    coin(api, 'kt_coin4', 18, 6); coin(api, 'kt_coin5', 30, 10); gem(api, 'kt_gem1', 34, 18);
  };
}

function keralatownNPCs(): WorldNPCDef[] {
  return [
    npc('mohanan', -20, 2, 4, ['Evening newspaper + chaya = routine.', 'The bakery owner knows everyone here.', 'Bus is on time today, rare!']),
    npc('swapna', 4, 2, 4, ['I need to pick a saree for the festival.', 'The temple pond is so peaceful in the evening.', 'Fresh tomatoes from the market behind.']),
    npc('gouri', -10, 4, 5, ['Plum cake here is the best in town.', 'Are you going to the temple later?', 'Evening street lights are so pretty.']),
    npc('joe', 16, 2, 5, ['Waiting for the 5:15 bus.', 'Football near the pond after this.', 'The tea stall uncle gives extra Boost!'])
  ];
}

// ================= 7. NATURE RETREAT =================
function nature(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // tea slopes (rows of bushes)
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 10; i++) {
        api.sph(-40 + i * 8 + (row % 2) * 4, 0.4, -30 + row * 9, 0.75, 0x2f7a4a, { seg: 8 });
      }
    }
    api.zone('Tea Slopes', -8, -18, 18);
    // stream + bridge
    api.water(0, 20, 3.2, 0x3aa8c8);
    api.box(-3.2, 19, 6.4, 0.3, 1.6, 0x8a6a4a, { lift: 0.8, collide: false });
    api.box(3.2, 19, 6.4, 0.3, 1.6, 0x8a6a4a, { lift: 0.8, collide: false });
    api.zone('Streamside', 0, 20, 10);
    // star hill
    api.zone('Star Hill', 30, -34, 12);
    api.sph(30, 1.2, -36, 3.2, 0x8aa06a, { seg: 10 });
    // fireflies
    const ffGeo = new THREE.BufferGeometry();
    const ffCount = 60;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) ffPos.set([-30 + Math.random() * 60, 1 + Math.random() * 2.4, -10 + Math.random() * 40], i * 3);
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xd8ff9a, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    fireflies.userData.fireflies = true;
    api.add(fireflies);
    // trees + flowers
    for (const [tx, tz] of [[-24, 10], [24, 8], [-30, -8], [34, 0], [18, -24], [-36, 22]]) api.tree(tx, tz, 1.15, 0x2f9a5f);
    for (let i = 0; i < 12; i++) api.sph(-20 + Math.random() * 40, 0.12, 26 + Math.random() * 6, 0.09, [0xff9ab0, 0xffe29a, 0x9ad8ff][i % 3], { seg: 5 });
    api.bench(30, -30, 0.6, 'nt_bench', 'Stargazing seat');
    interact(api, { id: 'nt_stream', label: 'Dip your feet in the stream', x: 0, z: 16.6, r: 1.8, kind: 'pool', lines: ['Ice-cold and perfect.', 'Tiny fish tickle your toes!'] });
    coin(api, 'nt_coin1', -20, -14); coin(api, 'nt_coin2', 12, 24); coin(api, 'nt_coin3', 28, -30);
    coin(api, 'nt_coin4', -32, 20); gem(api, 'nt_gem1', 30, -36);
    api.lamp(-4, 22, 0xd8ffb0); api.lamp(4, 22, 0xd8ffb0);
  };
}

function natureNPCs(): WorldNPCDef[] {
  return [
    npc('aswin', 0, 14, 5, [
      'This is my favorite spot in all of Sishna World.',
      'Look — fireflies! They come out at dusk.',
      'From Star Hill you can see the whole valley.'
    ]),
    npc('sahishna', 22, 6, 4, ['I counted twelve butterflies!', 'The stream is SO cold akka.', 'Can we stargaze tonight? Please?'])
  ];
}

// ================= 8. CELEBRATION PLAZA =================
function plaza(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // big fountain
    api.cyl(0, 0, 4.4, 4.8, 0.7, 0xc8c2b0, { seg: 22 });
    api.water(0, 0, 4.0, 0x4ab0d0);
    api.sph(0, 1.6, 0, 0.5, 0xe8e2d0, { seg: 10 });
    api.zone('Fountain Square', 0, 0, 10);
    // stage
    api.box(0, -22, 9, 0.9, 7, 0x7a4a6a, { rough: 0.5 });
    api.label(0, 3.6, -22, 'FESTIVAL STAGE');
    api.zone('Festival Stage', 0, -22, 9);
    interact(api, { id: 'pl_stage', label: 'Perform on stage', x: 0, z: -17.6, r: 2.0, kind: 'photo', action: 'dance_on_stage', lines: ['The spotlight finds you. Dance!', 'The little crowd cheers and claps along.'] });
    // stalls ring
    const stallColors = [0xd08a5a, 0x5a8ad0, 0x8ad05a, 0xd0d05a];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 16, z = Math.sin(a) * 16;
      api.box(x, z, 2.2, 2.2, 2.0, stallColors[i]);
      api.box(x, z, 2.6, 0.2, 2.6, stallColors[(i + 1) % 4], { lift: 2.3, collide: false });
      interact(api, { id: `pl_stall_${i}`, label: ['Snack stall', 'Bangle stall', 'Balloon stall', 'Sweet stall'][i], x, z: z + 1.3, r: 1.7, kind: 'shop', lines: [
        'Hot banana fritters and peanuts!',
        'Glass bangles that chime in the evening breeze.',
        'A balloon for every color you can name.',
        'Payasam served warm in little cups.'
      ] });
    }
    // festive lights
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      api.sph(Math.cos(a) * 10, 2.6 + (i % 2) * 0.5, Math.sin(a) * 10, 0.09, [0xffd166, 0xff7788, 0x6bd5ff][i % 3], { seg: 6 });
    }
    for (const [tx, tz] of [[-22, 12], [22, 12], [-22, -12], [22, -12]]) api.tree(tx, tz, 1.0);
    api.bench(8, 8, -0.8, 'pl_b1'); api.bench(-8, 8, 0.8, 'pl_b2');
    api.lamp(-12, 0, 0xffc890); api.lamp(12, 0, 0xffc890);
    coin(api, 'pl_coin1', -8, 2); coin(api, 'pl_coin2', 8, 2); coin(api, 'pl_coin3', 0, 12);
    coin(api, 'pl_coin4', -14, -8); gem(api, 'pl_gem1', 0, -26);
  };
}

function plazaNPCs(): WorldNPCDef[] {
  return [
    npc('anusree', 6, 6, 5, ['The evening lights just came on — look!', 'Dance on the stage, everyone will cheer!', 'Sweet stall payasam is worth the queue.']),
    npc('aiswarya', -6, 6, 5, ['I got glass bangles — hear them chime!', 'The fountain view from the bench is lovely.', 'Festival week is the best week.']),
    npc('soorya', 0, 10, 6, ['Perfect lighting for photos tonight.', 'Smile — capturing this moment for the album!', 'The stage performance starts at seven.'])
  ];
}

// ================= 9. DREAM MANSION =================
function dreammansion(): WorldConfig["build"] {
  return (api: WorldAPI) => {
    // dreamlike colors + glow
    api.building(0, -16, 14, 8, 10, 0xb8a8e8, { doorId: 'dm_door', doorLabel: 'Enter the dream', sign: 'Dream Mansion', to: { x: 0, z: -8, zone: 'Starlight Hall' } });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      api.sph(Math.cos(a) * 12, 2.2 + Math.sin(i * 2.2) * 1.2, Math.sin(a) * 12, 0.11, [0xc4a0ff, 0xa0c8ff, 0xffb0e0][i % 3], { seg: 6 });
    }
    api.zone('Starlight Hall', 0, -10, 10);
    api.zone('Wish Garden', 0, 12, 12);
    // wish box
    api.box(0, 12, 0.9, 1.0, 0.9, 0x8a6ad0, { metal: 0.3 });
    interact(api, { id: 'dm_wish', label: 'Leave a wish', x: 0, z: 13.1, r: 1.8, kind: 'custom', action: 'make_a_wish', lines: ['A tiny star floats up as you make your wish.', 'The garden glows a little brighter.'] });
    // music room
    api.building(18, 8, 7, 5, 7, 0xd0b8e8, { doorId: 'dm_music', doorLabel: 'Music Room', sign: 'Music Room', to: { x: 18, z: 12, zone: 'Music Room' } });
    // floating lights path
    api.path(0, -6, 0, 12, 1.8, 0x9a8ac8);
    for (const [tx, tz] of [[-10, 4], [10, 4], [-12, 16], [12, 16]]) api.tree(tx, tz, 1.0, 0x6a5a9a);
    api.bench(-6, 10, 0.5, 'dm_b1', 'Dreamy seat');
    api.bench(6, 10, -0.5, 'dm_b2', 'Dreamy seat');
    coin(api, 'dm_coin1', -6, 6); coin(api, 'dm_coin2', 6, 6); coin(api, 'dm_coin3', 0, 16); gem(api, 'dm_gem1', 18, 14);
    api.lamp(-8, 0, 0xc0a8ff); api.lamp(8, 0, 0xc0a8ff);
  };
}

function dreammansionNPCs(): WorldNPCDef[] {
  return [
    npc('aswin', 0, 6, 4, [
      'Every light here is a wish someone made.',
      'This mansion built itself from good memories.',
      'Make a wish at the wish box — it always listens.'
    ]),
    npc('swapna', 8, 12, 3, ['The music room hums even when nobody plays.', 'Dreams need rest too, dear.', 'The garden smells like jasmine tonight.']),
    npc('sahishna', -8, 12, 4, ['I saw a shooting star just now!', 'The glowing lights look like jellyfish.', 'Wish for something silly too — those come true fastest.'])
  ];
}

// ================= registry =================
type Builder = { build: WorldConfig['build']; npcs: () => WorldNPCDef[] };

const BUILDERS: Record<WorldId, Builder> = {
  jyothi: { build: jyothi(), npcs: jyothiNPCs },
  gec: { build: gec(), npcs: gecNPCs },
  huggamug: { build: huggamug(), npcs: huggamugNPCs },
  rapidtech: { build: rapidtech(), npcs: rapidtechNPCs },
  mansion: { build: mansion(), npcs: mansionNPCs },
  keralatown: { build: keralatown(), npcs: keralatownNPCs },
  nature: { build: nature(), npcs: natureNPCs },
  plaza: { build: plaza(), npcs: plazaNPCs },
  dreammansion: { build: dreammansion(), npcs: dreammansionNPCs }
};

export function buildWorldConfig(id: WorldId): WorldConfig {
  const b = BUILDERS[id];
  const base: Record<WorldId, Omit<WorldConfig, 'build' | 'npcs' | 'interactables' | 'zones'>> = {
    jyothi: {
      id: 'jyothi', name: 'Jyothi Engineering College', mood: 'college',
      groundColor: 0x6a9a54, groundSize: 200,
      sky: { top: 0x2e8fd8, mid: 0x9ed8f0, bot: 0xffe9c4, fog: 0x9ed8f0, sun: 0xfff2d0, hemi: 0.85 },
      sunPos: [40, 70, 20], spawn: { x: 0, z: 30 }
    },
    gec: {
      id: 'gec', name: 'GEC Thrissur', mood: 'college',
      groundColor: 0x7aa25a, groundSize: 220,
      sky: { top: 0x2e9fd8, mid: 0xaee0f0, bot: 0xfff0d0, fog: 0xaee0f0, sun: 0xfff2d0, hemi: 0.85 },
      sunPos: [50, 75, 30], spawn: { x: 0, z: -40 }
    },
    huggamug: {
      id: 'huggamug', name: 'Huggamug Cafe', mood: 'cafe',
      groundColor: 0xa89878, groundSize: 120,
      sky: { top: 0x8a5fd0, mid: 0xe8a878, bot: 0xffd9a0, fog: 0xe8b890, sun: 0xffd8a8, hemi: 0.7, ambient: 0.22 },
      sunPos: [-30, 50, 40], sunIntensity: 1.6, spawn: { x: 0, z: 14 }, heldItem: 'cup'
    },
    rapidtech: {
      id: 'rapidtech', name: 'Rapid Tech Project Centre', mood: 'tech',
      groundColor: 0x8a9a8a, groundSize: 160,
      sky: { top: 0x3a6fd8, mid: 0x8fd0f0, bot: 0xd8f0ff, fog: 0x8fd0f0, sun: 0xeaf2ff, hemi: 0.8 },
      sunPos: [40, 60, -20], spawn: { x: 0, z: 30 }
    },
    mansion: {
      id: 'mansion', name: 'Family Mansion', mood: 'home',
      groundColor: 0x6a9a5a, groundSize: 140,
      sky: { top: 0xd88a5a, mid: 0xf0c088, bot: 0xffe9c4, fog: 0xf0c8a0, sun: 0xffd0a0, hemi: 0.75, ambient: 0.2 },
      sunPos: [-50, 40, 30], sunIntensity: 1.7, spawn: { x: 0, z: 24 }
    },
    keralatown: {
      id: 'keralatown', name: 'Kerala Town', mood: 'town',
      groundColor: 0x8aa26a, groundSize: 220,
      sky: { top: 0x4a9fd8, mid: 0xaee8f0, bot: 0xfff0d0, fog: 0xaee8f0, sun: 0xfff2d0, hemi: 0.85 },
      sunPos: [60, 70, 20], spawn: { x: -30, z: 10 }
    },
    nature: {
      id: 'nature', name: 'Nature Retreat', mood: 'nature',
      groundColor: 0x5a9a5a, groundSize: 200,
      heightAt: (x, z) => Math.max(0, (Math.sin(x * 0.06) + Math.cos(z * 0.05) - 0.6) * 1.6) * (z < 0 ? 1 : 0.3),
      sky: { top: 0x2e9fd8, mid: 0xaee8e0, bot: 0xfff4d8, fog: 0xaee8e0, sun: 0xfff8e0, hemi: 0.9 },
      sunPos: [-40, 80, -30], spawn: { x: 0, z: 32 }
    },
    plaza: {
      id: 'plaza', name: 'Celebration Plaza', mood: 'plaza',
      groundColor: 0x9a8a6a, groundSize: 160,
      sky: { top: 0x2a4a9a, mid: 0xe88a5a, bot: 0xffd9a0, fog: 0xe8a080, sun: 0xffc890, hemi: 0.7, ambient: 0.24 },
      sunPos: [-60, 35, 20], sunIntensity: 1.5, spawn: { x: 0, z: 14 }
    },
    dreammansion: {
      id: 'dreammansion', name: 'Dream Mansion', mood: 'night',
      groundColor: 0x5a5a8a, groundSize: 150,
      sky: { top: 0x1a1a4a, mid: 0x4a3a8a, bot: 0x8a6ac8, fog: 0x4a3a8a, sun: 0xc0b0ff, hemi: 0.5, ambient: 0.3 },
      sunPos: [30, 60, -30], sunIntensity: 1.0, spawn: { x: 0, z: 20 }
    }
  };
  const cfg: WorldConfig = {
    ...base[id],
    zones: [],
    npcs: b.npcs(),
    interactables: [],
    build: b.build
  };
  return cfg;
}

// Village map (1975–2000 countryside): layout, villagers, their daily activities, collisions.
// Pure data + maths so it runs in tests and in every client. World units are metres; x east, z south.
import { KITES, WHEELS, MOORED, afloat } from './drift.js';
export const RADIUS = 86;            // how far you can walk
export const LAND = 104;             // the island itself: the bamboo ring grows on the strip nobody walks, so the camera behind you never stands in it
export const SPAWN = { x: 0, z: 46, face: Math.PI }; // just inside the gate, looking down the main road
export const TALK_RANGE = 4;
export const SPEED = 4.2; // a chibi's jog: the run clip at 2.1x keeps the feet planted
export const SPRINT = 6.4; // holding Shift, or Chạy pressed on a phone
export const JUMP = { up: 5.4, fall: 14 }; // m/s off the ground, m/s2 back down: a metre high, 3 m far at a jog, 5 m at a run
export const BODY = 0.7;             // radius of a person
export const RIVER = { x0: 38, x1: 44, bridge: 2.2 }; // river band, bridge at z in [-bridge, bridge]

// Roads as straight segments [x1, z1, x2, z2, width].
export const ROADS = [
  [0, 58, 0, -17.5, 3.5], [0, 0, 38, 0, 3], [44, 0, 82, 0, 3.5], [0, 53, -50, 48, 3], [0, 53, 20, 51, 3], [20, 51, 42, 68, 3], [-31.3, 0, 0, 0, 2.5], // up to the bank of the paddies
  [-7.5, -15.5, -10.8, -22, 2], [-10.8, -22, -10.8, -37, 2], // past the side of the đình to the houses behind it
];
// Bare ground where people gather, joined to the roads: discs [x, z, radius, paved in the middle] and the ways that lead to them.
// Only looks: you walk on them as on any earth, and no grass grows there.
export const GROUNDS = [[27.5, 17, 9, 6.4], [55, 17, 4.4, 3.2], [51, -8.4, 4.2], [66, -7.6, 2.9], [66, 7.6, 2.9], [77, -7.6, 2.9], [77, 7.6, 2.9], [83, 0, 3.6, 2.2], [-6.5, 8.5, 2.6, 2.1], [-56, 56, 4]];
export const LANES = [[27.5, 0, 27.5, 10, 2.4], [55, 0, 55, 14, 2.2], [51, 0, 51, -6, 2.2], [66, 0, 66, -7, 1.6], [66, 0, 66, 7, 1.6], [77, 0, 77, -7, 1.6], [77, 0, 77, 7, 1.6], [0, 8.5, -5, 8.5, 1.5], [-56, 56, -47.5, 48.3, 1.8]];
// Lines of little flags from pole to pole: the middle [x, z], which way it runs, how long, how high.
export const GARLANDS = [[0, 31.3, 0, 9.4, 3.9], [27.5, 12.6, 0.35, 15, 3.9], [27.5, 21.4, -0.35, 15, 3.9], [49.3, 16.5, 1.57, 8.4, 3.7]]; // beside who watches the stage, never before it
export const LOA = { x: -6, z: -18 };

// A house stands on its own plot, 12.4 m wide: a brick yard in front, a hibiscus hedge round the back, bananas and areca
// palms behind the house. You walk up to it from the front only; past the hedge there is always room for the camera.
export const PLOT = { hw: 6.2, back: -5.1, side: 2.7, front: 7 };
const E = Math.PI / 2, S = Math.PI;
const house = ([x, z, rot, roof, more]) => ({ kind: 'house', x, z, rot, roof, r: 3.4, ...more });

// Everything that stands in the village. r = collision radius (0 = walk over it).
// Box obstacles use w/d instead of r. The renderer builds each kind; collisions read the same list.
export const PROPS = [
  { kind: 'gate', x: 0, z: 58, r: 0 },
  { kind: 'dinh', x: 0, z: -26, r: 6.5 },
  { kind: 'yard', x: 0, z: -10, r: 0, size: 11 },
  { kind: 'caro-table', x: -3, z: -6.5, r: 0.9 }, // beside the road: who walks in from the gate meets the first game
  { kind: 'bench', x: 9, z: -6, r: 1.1, rot: -0.6 },
  { kind: 'banyan', x: 24, z: -14, r: 1.7 },
  { kind: 'banyan', x: -13.5, z: 59.5, r: 1.7 }, // cây đa đầu làng, beside the gate
  { kind: 'oaq-board', x: 24, z: -10.5, r: 0.8 },
  { kind: 'loa', x: LOA.x, z: LOA.z, r: 0.5 },
  { kind: 'well', x: -6.5, z: 8.5, r: 1.4 },
  { kind: 'stove', x: -7, z: 12.6, r: 0.8 },
  { kind: 'school', x: -30, z: 34, r: 5.5, rot: 0.5 },
  { kind: 'flag', x: -21, z: 41, r: 0.4 },
  { kind: 'chua', x: 22, z: -40, r: 5.8, rot: 1.07 }, // One Pillar Pagoda, stairs toward the village
  { kind: 'terrace', x: -74, z: 6, r: 8.5, rot: 0.2 }, // rice terraces on the west hill
  { kind: 'pond', x: 4, z: -44, r: 0, water: 5.5 },
  { kind: 'river', x: 41, z: 0, r: 0 },
  { kind: 'bridge', x: 41, z: 0, r: 0 },
  { kind: 'field', x: -44, z: -6, r: 0, w: 22, d: 52 },
  ...[[23, 17, 0], [27.5, 22, 1.6], [32, 17, 3.1], [27.5, 12, 4.7]].map(([x, z, rot]) => ({ kind: 'stall', x, z, rot, r: 1.6 })),
  // along the main road, then the lane west of the yard, the market, the north and across the river
  ...[[-11, 38, E, 'thatch'], [-11, 22.3, E, 'tile', { rent: true }], [11, 39.5, -E, 'tile'], [11, 20, -E, 'thatch'], [-20, 8.6, S, 'tile'], [-18.4, -8.4, 0, 'thatch'],
    [28, 36, S, 'tile'], [15, -57, 0, 'thatch'], [-14, -46, 0, 'tile'], [56, -25, 0, 'tile'],
    // Làng Bên to the south-west round its little square, Xóm Chài by the water
    [-61, 27, 0, 'tile'], [-65, 42, E, 'thatch'], [-42, 61.5, S, 'tile'], [22, 66, E, 'thatch']].map(house),
  ...[[-21, 48], [12.5, 56.5], [-41, 38], [35, 4], [15, 30], [-8.5, -34], [31, -24]].map(([x, z]) => ({ kind: 'haystack', x, z, r: 1.3 })),
  ...[[48, -34], [52, 27], [60, 23], [68, -28], [48, 36], [-28, -42], [-38, 27], [72, 25], [76, -22]].map(([x, z]) => ({ kind: 'fruit-tree', x, z, r: 0.9 })),
  // Đường làng nghề across the bridge: try a craft at each station
  { kind: 'sign', x: 47, z: -3.5, r: 0.4, text: 'ĐƯỜNG LÀNG NGHỀ' },
  { kind: 'kiln', x: 51.6, z: -11, r: 2.2 }, { kind: 'pots', x: 50, z: -5.5, r: 1.2 },
  { kind: 'stage', x: 55, z: 10, r: 3.2 },
  { kind: 'build-plot', x: -28.1, z: -18.5, r: 3.4 },                         // land to build your own house
  { kind: 'calligraphy', x: 66, z: -8, r: 1.6 },
  { kind: 'code-stall', x: 66, z: 8, r: 1.6 },
  { kind: 'hat-rack', x: 77, z: -8, r: 1.4 },
  { kind: 'painting-stall', x: 77, z: 8, r: 1.6 },
  { kind: 'sign', x: -44, z: 45.5, r: 0.4, text: 'LÀNG BÊN' },
  { kind: 'mieu', x: -56, z: 56, r: 2.6 },
  { kind: 'sign', x: 38, z: 60, r: 0.4, text: 'XÓM CHÀI' },
  ...[[42.6, 63, 0.1], [41, -9, -0.15], [40.8, 73, -0.4]].map(([x, z, rot]) => ({ kind: 'boat', x, z, rot, r: 2 })),
  // things to use: a swing, the pagoda's bell, bamboo beds to sit on, a bamboo fence round the vegetable garden
  { kind: 'swing', x: -14, z: -23, rot: 0.3, r: 0 },
  { kind: 'bell', x: 31, z: -33, rot: 1.07, r: 1.4 },
  ...[[-10, 56, 0.2], [20.5, -12, -0.5], [5.2, 29.6, 0]].map(([x, z, rot]) => ({ kind: 'chong', x, z, rot, r: 0 })),
  { kind: 'fence', x: -22.75, z: 19.25, w: 6.5, d: 6.5, gap: 'n', r: 0 },
];
export const HOUSES = PROPS.filter((p) => p.kind === 'house' && !p.rent).map((p, i) => ({ id: `house-${i}`, x: p.x, z: p.z, rot: p.rot || 0 })); // the village's own, on a paper round
// What makes each of them somebody's home, beside the bed, the altar and the chest that all have: [thing, x, height over the
// floor, z, turn] in the house's own frame. The things: render/furniture3d.js; what stands on the floor is in your way (FOOT):
// 0.7 m clear of the bed or the chest, and either right by the front wall or as far from it, so nobody gets stuck between.
const LEFT = Math.PI / 2, RIGHT = -LEFT; // hung on that wall, facing the room
const HAS = [
  [['gom', -2.3, 0, 1.3, LEFT], ['binh-hoa', 2.5, 0, 1.65, 0]],                                    // the potter
  [['non', -2.7, 0, 0.95, LEFT], ['ro', 2.45, 0, 1.65, 0]],                                       // who sews hats
  [['cau-doi', -2.72, 0, 1.1, LEFT], ['ban-viet', -2.35, 0, 1.25, LEFT]],                         // the scholar
  [['can-cau', -2.35, 0, 0.6, 0], ['ro', -2.45, 0, 1.65, 0], ['ro', 2.45, 0, 1.65, 1]],             // who fishes
  [['binh-hoa', -2.45, 0, 0.85, 0], ['binh-hoa', -1.95, 0, 0.85, 1], ['binh-hoa', 2.5, 0, 1.65, 2], ['tranh-dong-ho', -2.72, 1.7, 0.7, LEFT]], // flowers
  [['dieu', -2.68, 1.8, 0.8, LEFT], ['dieu', 2.68, 1.8, 1.1, RIGHT], ['chong-chong', -1.95, 0, 0.84, 0]], // children
  [['trong', -2.25, 0, 1.45, 0.5], ['co-hoi', 2.45, 0, 1.5, 0]],                                   // the drummer
  [['lua', -2.4, 0, 0.85, 0], ['lua', -1.85, 0, 0.85, 1], ['lua', -2.4, 0, 1.6, 2], ['lua', -1.85, 0, 1.6, 3], ['ro', 2.45, 0, 1.65, 0]], // rice just in
  [['ban-caro', -2.15, 0, 1.25, LEFT]],                                                         // who plays caro
  [['o-rom', -1.9, 0, 0.9, 0], ['vit', -2, 0.14, 0.85, 0.6], ['vit', -1.2, 0, 1.35, 2.2], ['vit', 2.2, 0, 1.4, -2]], // ducks
  [['o-quan', -2.25, 0, 1.2, LEFT], ['tranh-dong-ho', -2.72, 1.7, 0.95, LEFT]],                // who plays ô ăn quan
  [['vai', -2.35, 0, 1.25, LEFT], ['ro', 2.45, 0, 1.65, 0]],                                       // the weaver
  [['chong-tre', -2.05, 0, 0.85, LEFT], ['den-dau', -2.05, 0.57, 0.3, 0]],                      // room for a guest
];
HOUSES.forEach((h, i) => { PROPS.find((p) => p.x === h.x && p.z === h.z).has = HAS[i].map(([item, x, y, z, turn]) => ({ item, x, y, z, turn })); });

// Places to do things. kind: plot (garden), fish (riverbank / pond edge).
export const SPOTS = [
  ...[[-24, 18], [-21.5, 18], [-24, 20.5], [-21.5, 20.5]].map(([x, z], i) => ({ id: `plot-${i}`, kind: 'plot', x, z })),
  { id: 'fish-river', kind: 'fish', x: 36.6, z: 24, rot: Math.PI / 2 }, { id: 'fish-pond', kind: 'fish', x: 4, z: -37.8, rot: Math.PI },
  // pebble piles (5 sỏi each, grow back) and two big stones (1 đá quan each, once)
  ...[[29, -5], [35.5, -13], [36.5, 9], [36.5, -24], [18, -20], [13.5, -16]].map(([x, z], i) => ({ id: `pile-${i}`, kind: 'pile', x, z })),
  ...[[28.5, -18], [36.5, 27.5]].map(([x, z], i) => ({ id: `big-${i}`, kind: 'big', x, z })),
  // jobs and pastimes (see jobs.js)
  { id: 'plough', kind: 'plough', x: -36, z: 8.6, rot: -Math.PI / 2, post: [1.6, -1.6] }, { id: 'transplant', kind: 'transplant', x: -48, z: 15, rot: -Math.PI / 2, post: [-2.5, -1.4] },
  { id: 'buffalo', kind: 'ride', x: -31, z: 24.5 }, { id: 'paper', kind: 'paper', x: -4, z: 56 },
  { id: 'dance', kind: 'dance', x: 55, z: 10.9, rot: 0, post: [4.7, 2.4] }, { id: 'catch', kind: 'catch', x: -2.6, z: -44 },
  { id: 'rent', kind: 'rent', x: -6.2, z: 22.3 }, { id: 'build', kind: 'build', x: -28.1, z: -14.1 },
];
export const SPOT_NAME = {
  plot: 'Vườn rau', fish: 'Câu cá', pile: 'Đống sỏi', big: 'Đá quan', plough: 'Cày ruộng', transplant: 'Cấy lúa', ride: 'Cưỡi trâu',
  paper: 'Nhận báo đi giao', dance: 'Múa trên sân khấu', catch: 'Bắt cá bằng tay', rent: 'Nhà cho thuê', build: 'Đất xây nhà',
};
export const SPOT_RANGE = 1.8;
// Where in front of the đình each game is played: clear ground, with something of the village behind it.
export const GREEN = { 'nem-con': [3, -13], 'nhay-day': [3, -14], 'keo-co': [3, -13], 'o-an-quan': [12, -14], 'co-ganh': [12, -14] };

// Buildings you can walk into: wall size (outside), door width in the front wall (+z before turning).
// Their walls collide as a row of thin posts, so the door stays open; the roof hides while you are inside.
export const WALLED = { house: { w: 6.0, d: 4.4, door: 1.6 }, school: { w: 12.0, d: 5.0, door: 1.8 }, dinh: { w: 11.0, d: 7.0, door: 3.2 } };
WALLED.home = WALLED.house; // the house you build yourself: no hedge round it (settle, below)
export const PORCH = { house: [-3.2, -1, 1, 3.2], home: [-3.2, -1, 1, 3.2], school: [-5.9, -2.9, 0, 2.9, 5.9] }; // the porch's posts, 1.1 m before the front wall
export const POST = 0.18;   // radius of one wall post
export const WALL_GAP = 0.4; // how close a body comes to a wall post (the slim chibi, not the hat brim)
const local = (p, x, z) => { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), dx = x - p.x, dz = z - p.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; };
const world = (p, lx, lz) => { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c }; };
// posts every 0.4 m along a wall from (ax, az) to (bx, bz) in the building's own frame
function postsAlong(p, ax, az, bx, bz, out) {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.4));
  for (let i = 0; i <= n; i++) {
    const w = world(p, ax + (bx - ax) * i / n, az + (bz - az) * i / n);
    if (!out.some((o) => Math.hypot(o.x - w.x, o.z - w.z) < 0.05)) out.push({ kind: 'wall', x: w.x, z: w.z, r: POST, thin: true }); // corners once
  }
}
export function wallPosts(p) {
  const out = [];
  if (p.kind === 'fence') { // four sides of a w x d square, with a gate gap on one side
    const hw = p.w / 2, hd = p.d / 2;
    postsAlong(p, -hw, -hd, hw, -hd, out); postsAlong(p, -hw, -hd, -hw, hd, out); postsAlong(p, hw, -hd, hw, hd, out);
    postsAlong(p, -hw, hd, -0.9, hd, out); postsAlong(p, 0.9, hd, hw, hd, out); return out;
  }
  if (p.kind === 'bridge') { for (const k of [-1, 1]) postsAlong(p, -4.4, k * 2.1, 4.4, k * 2.1, out); return out.map((o) => ({ ...o, kind: 'rail' })); } // a rail on both sides
  if (p.kind === 'stage') { // up by the steps in front, and nowhere else over the edge
    postsAlong(p, -3.4, -2.4, 3.4, -2.4, out); for (const k of [-1, 1]) { postsAlong(p, k * 3.4, -2.4, k * 3.4, 2.4, out); postsAlong(p, k * 3.4, 2.4, k * 1.5, 2.4, out); }
    return out;
  }
  const W = WALLED[p.kind]; if (!W) return out;
  if (p.kind === 'house') { // the hedge: back and sides, and in to the front corners of the house
    const { hw, back, side } = PLOT;
    postsAlong(p, -hw, back, hw, back, out); for (const k of [-1, 1]) { postsAlong(p, k * hw, back, k * hw, side, out); postsAlong(p, k * hw, side, k * 3.6, side, out); }
  }
  for (const x of PORCH[p.kind] || []) { const w = world(p, x, W.d / 2 + 1.1); out.push({ kind: 'post', x: w.x, z: w.z, r: 0.1, thin: true }); }
  const hw = W.w / 2 - 0.1, hd = W.d / 2 - 0.1, door = W.door / 2 + 0.05;
  postsAlong(p, -hw, -hd, hw, -hd, out);                                  // back
  postsAlong(p, -hw, -hd, -hw, hd, out); postsAlong(p, hw, -hd, hw, hd, out); // sides
  postsAlong(p, -hw, hd, -door, hd, out); postsAlong(p, door, hd, hw, hd, out); // front, either side of the door
  return out;
}
// Furniture stands in your way like a wall: rows of posts, in its own frame, w and d its
// half sizes. What the buildings come with (lang-ta-godot/tools/village_kit.py; what stands by a wall reaches to it), and
// what you can buy (life.js SLOT_AT says where it goes).
const row = (w, d) => { const r = Math.min(0.3, w, d), spread = (half, gap) => { const n = Math.ceil(2 * half / gap); return Array.from({ length: n + 1 }, (_, i) => (n ? half * (2 * i / n - 1) : 0)); }; return spread(d - r, 0.8).flatMap((z) => spread(w - r, 0.25).map((x) => [x, z, r])); };
export const FOOT = { gom: row(0.8, 0.5), 'ban-viet': row(0.6, 0.35), 'ban-caro': row(0.7, 0.55), 'o-quan': row(0.65, 0.4), trong: row(0.5, 0.45), vai: row(0.6, 0.35), lua: row(0.3, 0.3), ro: row(0.3, 0.3), 'chong-chong': row(0.35, 0.35),
   'ban-ghe': row(1.6, 0.55), 'chong-tre': row(1.1, 0.65), 'ban-tho': row(0.95, 0.4), 'binh-hoa': row(0.25, 0.25) };
const FURNISHED = { house: [[row(1.25, 0.9), -1.75, -1.15], [row(1.2, 0.3), 1.75, -1.75], [row(0.6, 0.25), 2.3, 0.2]], dinh: [[row(1.8, 0.7), 0, -2.75], [row(0.55, 0.5), 3.9, -2]],
  school: [-3, 0, 3].flatMap((x) => [0.4, -0.8].map((z) => [row(0.65, 0.44), x, z + 0.19])),
  boat: [[MOORED, 0, 0]], chong: [[row(1, 0.5), 0, 0]], bench: [[row(1, 0.5), 0, 0]], swing: [-1.2, 1.2].map((x) => [[-0.6, -0.3, 0, 0.3, 0.6].map((z) => [0, z, 0.12]), x, 0]) }; // and what stands outdoors on legs of its own
const feet = (list) => list.map(({ item, x, z, turn }) => [FOOT[item] || [], x, z, turn]);
const things = (p, list) => list.flatMap(([foot, x, z, turn = 0]) => foot.map(([a, b, r]) => ({ kind: WALLED[p.kind] ? 'thing' : p.kind, ...world(p, x + a * Math.cos(turn) + b * Math.sin(turn), z - a * Math.sin(turn) + b * Math.cos(turn)), r, thin: true, of: PROPS.indexOf(p) })));
// Everything you can stand on, once, in its own frame: [x from, to, z from, to, height]. With two more, a slope: the height
// at the far edge, and along which side it runs. You, the villagers and the ring at your feet all read it through groundY.
export const FLOORS = {
  house: [[-3.5, 3.5, -3.4, 3.4, 0.35], [-1.1, 1.1, 3.4, 3.9, 0.35, 0, 'z']], dinh: [[-6, 6, -4.7, 4.7, 0.73], [-2, 2, 4.7, 5.6, 0.73, 0, 'z']], school: [[-6.5, 6.5, -3.7, 3.7, 0.5]],
  bridge: [[-4.5, 4.5, -2.2, 2.2, 0.475], [4.5, 5.6, -2.2, 2.2, 0.475, 0, 'x'], [-5.6, -4.5, -2.2, 2.2, 0, 0.475, 'x']], stage: [[-3.5, 3.5, -2.5, 2.5, 1], [-1.2, 1.2, 2.5, 3.75, 1, 0, 'z']],
  fish: [[-0.6, 0.6, -0.2, 1.4, 0.175]], boat: [[-0.7, 0.7, -1.8, 1.8, 0.12]], // piers, and the bottom of a boat
};
FLOORS.home = FLOORS.house;
const stands = [...PROPS, ...SPOTS].filter((p) => FLOORS[p.kind]);
// The floor over the ground at a point: { kind, y }, or null
function floorAt(x, z) {
  for (const p of stands) {
    if (Math.abs(x - p.x) > 9 || Math.abs(z - p.z) > 9) continue; const q = local(p, x, z);
    for (const [x0, x1, z0, z1, y, to, along] of FLOORS[p.kind]) if (q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1) return { kind: p.kind, y: along ? y + (to - y) * (along === 'x' ? (q.x - x0) / (x1 - x0) : (q.z - z0) / (z1 - z0)) : y };
  }
  return null;
}
// Which side of its front yard a house has its vegetable bed on; the other side has a flowering bush, or its FOR RENT sign.
export const bedSide = (P) => (PROPS.filter((q) => q.kind === 'house').indexOf(P) % 2 ? 1 : -1);

// What the ground is, once. All that is not plain earth is a patch here: the renderer draws it from this list, you walk, wade,
// swim and trample by it, it sounds by it, and the Godot build reads it from village.json. So there is no water you can walk on.
// y: how far your feet are from the ground's level there; pace: how fast you get on; soft: what grows there goes flat under you.
export const SOIL = {
  plank: { y: 0.31 }, bank: { y: 0.26 }, // earth banks between the paddies and along the water
  deep: { y: -0.45, pace: 0.55, water: true }, shallow: { y: -0.1, pace: 0.55, water: true }, // over your head: swim; up to the knees: wade
  bed: { y: 0.13, pace: 0.6, soft: true }, rice: { y: 0, pace: 0.65, soft: true }, mud: { y: 0, pace: 0.65 },
};
// Upright rectangles (hw, hd: half sizes, rot) and discs (r); the first one that holds a point has it. c: its colour, when it is a plain block.
const FIELD = PROPS.find((p) => p.kind === 'field'), TEAM = { x: -50, from: -29, to: 13, hw: 0.9 }; // Ông Bảy's own furrow: his buffalo goes straight through the banks
const field = (() => { // paddies between earth banks (bờ ruộng), ripe gold to the north, young green to the south, a canal on the west
  const { x, z, w, d } = FIELD, rows = Math.round(d / 6.5), step = d / rows, cx = x - w / 2 - 1.8, at = (i) => z - d / 2 + i * step, out = [], c = 0xa98555;
  const work = (i, right) => SPOTS.find((s) => (s.kind === 'plough' || s.kind === 'transplant') && s.x > x === right && Math.floor((s.z - at(0)) / step) === i)?.kind;
  out.push({ kind: 'plank', x: cx, z, hw: 1.4, hd: 0.7, c: 0xa36f3c });
  for (let i = 0; i <= rows; i++) for (const [a, b] of at(i) > TEAM.from && at(i) < TEAM.to ? [[x - w / 2, TEAM.x - TEAM.hw], [TEAM.x + TEAM.hw, x + w / 2]] : [[x - w / 2, x + w / 2]]) out.push({ kind: 'bank', x: (a + b) / 2, z: at(i), hw: (b - a) / 2, hd: 0.25, c });
  for (const k of [-1, 0, 1]) out.push({ kind: 'bank', x: x + k * w / 2, z, hw: k ? 0.3 : 0.225, hd: d / 2, y: 0.28, c });
  for (const k of [-1, 1]) out.push({ kind: 'bank', x: cx + k * 1.15, z, hw: 0.25, hd: d / 2 + 1, y: 0.15, c: 0xc9ab72 });
  out.push({ kind: 'shallow', x: cx, z, hw: 0.9, hd: d / 2 + 1 });
  for (let i = 0; i < rows; i++) for (const right of [false, true]) { const job = work(i, right); out.push({ kind: job ? 'mud' : 'rice', x: x + (right ? 1 : -1) * w / 4, z: at(i + 0.5), hw: w / 4, hd: step / 2, ripe: i < rows / 2, ...(job && { job }) }); }
  return out;
})();
export const PATCHES = [
  ...field, ...[-1, 1].map((k) => ({ kind: 'bank', x: (RIVER.x0 + RIVER.x1) / 2 + k * 3.4, z: 0, hw: 0.45, hd: LAND, y: 0.11, c: 0xf3dfae })),
  { kind: 'deep', x: (RIVER.x0 + RIVER.x1) / 2, z: 0, hw: (RIVER.x1 - RIVER.x0) / 2, hd: LAND },
  ...PROPS.filter((p) => p.water).map((p) => ({ kind: 'shallow', x: p.x, z: p.z, r: p.water, rim: 0.8 })), ...PROPS.filter((p) => p.kind === 'chua').map((p) => ({ kind: 'shallow', x: p.x, z: p.z, r: 4.6, rim: 0.9 })),
  ...PROPS.filter((p) => p.kind === 'house').map((p) => ({ kind: 'bed', ...world(p, bedSide(p) * 4.8, 4.9), hw: 1.15, hd: 1.6, rot: p.rot, c: 0x8f6242, of: PROPS.indexOf(p) })),
  ...SPOTS.filter((s) => s.kind === 'plot').map((s) => ({ kind: 'bed', x: s.x, z: s.z, hw: 1, hd: 1, y: 0.24, plot: s.id })),
];
// What grows on them, plant by plant: [model, x, y, z, turn, size]
export const PLANTED = PATCHES.flatMap((p) => {
  if (p.kind === 'bed' && !p.plot) return Array.from({ length: 15 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5, q = world(p, (r - 1) * 0.75, (c - 2) * 0.65); return [r === 1 ? 'rau-2' : 'rau-1', q.x, 0.1, q.z, c * 1.3 + r, 1.05]; });
  if (p.kind !== 'rice' && p.job !== 'transplant') return []; const out = [], job = SPOTS.find((s) => s.kind === p.job); // where you transplant, half of it is still bare
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const x = p.x - p.hw + 0.8 + i, z = p.z - 2.2 + j * 1.1; if (Math.abs(x - FIELD.x) < 0.5 || Math.abs(x - FIELD.x) > FIELD.w / 2 - 0.4 || (Math.abs(x - TEAM.x) < TEAM.hw && z < TEAM.to) || (job && x < job.x + 0.4)) continue; out.push([p.ripe ? 'lua-chin' : 'lua-non', x, 0, z, x * 7 + z, 1.05]); }
  return out;
});
const patchAt = (x, z) => PATCHES.find((p) => { if (p.r) return Math.hypot(x - p.x, z - p.z) < p.r; const m = p.hw + p.hd; if (Math.abs(x - p.x) > m || Math.abs(z - p.z) > m) return false; const q = p.rot ? local(p, x, z) : { x: x - p.x, z: z - p.z }; return Math.abs(q.x) < p.hw && Math.abs(q.z) < p.hd; }) || null;
// swim: you are in the water already, so what stands over it does not carry you: you go under the bridge, not up on it
export const soilAt = (x, z, swim = false) => (swim || !floorAt(x, z) ? patchAt(x, z) : null); // the patch your feet are on, if any: not when a floor carries you over it
const level = (p) => (p ? p.y ?? SOIL[p.kind].y : 0);
export const groundY = (x, z, swim = false) => { const f = floorAt(x, z); return f && !swim ? f.y : level(patchAt(x, z)) - (f ? 0.75 : 0); }; // how high your feet are, everywhere; lower down when you dive under a floor
// How the ground lies under a ring 1.4 m wide: its middle height and how steeply it rises along x and z, so on a flight of
// steps the ring lies on them and does not cut into them. A slope is half way up at half the way; the edge of a floor is not, and there it stays level.
export function groundLie(x, z) {
  const R = 0.7, y = groundY(x, z), to = (a, b) => { const far = groundY(x + a * R, z + b * R); return Math.abs(groundY(x + a * R / 2, z + b * R / 2) - (y + far) / 2) < 0.12 ? far : y; }, [e, w, s, n] = [to(1, 0), to(-1, 0), to(0, 1), to(0, -1)], dx = (e - w) / (2 * R), dz = (s - n) / (2 * R);
  return { y: Math.max(y, (e + w) / 2, (s + n) / 2) + 0.2 * Math.hypot(dx, dz), dx, dz };
}
// the walled building the point is inside, if any (a little inside the walls)
export function insideOf(x, z) {
  return PROPS.find((p) => { const W = WALLED[p.kind]; if (!W) return false; const q = local(p, x, z); return Math.abs(q.x) < W.w / 2 - 0.25 && Math.abs(q.z) < W.d / 2 - 0.25; }) || null;
}

// Villagers. activity: busy seconds, free seconds; they only chat when free. game: opens that game's modes.
export const NPCS = [
  { id: 'ti-lem', name: 'Tí Lém', look: { outfit: 'ba-lo', shirt: 0x3fae4f, hat: 'none', hairStyle: 'dinh', mouth: 'ha' }, move: { type: 'still', x: -3, z: -8.5 }, game: 'caro',
    lines: ['Ê, làm ván caro không? Chơi bàn giấy hay ra sân đối kháng đều được!'] },
  { id: 'ba-nam', name: 'Bà Năm', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x8e5aa8, hair: 0xc9c5bd, old: true, hairStyle: 'bui', hat: 'khan', scarf: 0x5b3a6e }, move: { type: 'still', x: 24, z: -9 }, game: 'o-an-quan',
    lines: ['Ngồi xuống gốc đa chơi ô ăn quan với bà nghen cháu!'] },
  { id: 'be-sen', name: 'Bé Sen', look: { outfit: 'ao-dai', shirt: 0xff8fb1, hat: 'none', body: 'nu', hairStyle: 'bim', mouth: 'ha' }, move: { type: 'still', x: 7.6, z: 52 }, jump: true, game: 'nhay-day',
    activity: { name: 'nhảy dây', busy: 14, free: 9 }, wait: 'Đợi tụi em nhảy xong lượt này đã nha!',
    lines: ['Nhảy dây với tụi em hông? Tới số mười là thắng!'] },
  { id: 'ong-tu', name: 'Ông Tư', look: { outfit: 'ba-ba', shirt: 0xf2f2f2, pants: 0x3a3a3a, hat: 'none', hair: 0xcccccc, beard: 0xeeeeee, old: true, brows: 'rau', hairStyle: 'ngan' }, move: { type: 'still', x: 8.59, z: -6.28, face: 2.54 }, paper: true,
    activity: { name: 'đọc báo', busy: 12, free: 10, offset: 5 }, wait: 'Ông đọc hết trang này đã nghen.', game: 'co-ganh',
    lines: ['Đọc báo xong rồi, làm ván cờ gánh với ông không?'] },
  { id: 'ba-ba', name: 'Bà Ba', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x4f8f5a, hat: 'khan', hairStyle: 'bui', scarf: 0x3f3a40 }, move: { type: 'still', x: -7, z: 14, face: Math.PI }, cooking: true,
    activity: { name: 'nấu cơm', busy: 16, free: 10, offset: 3 }, wait: 'Nồi cơm sắp chín rồi, đợi bà chút xíu.',
    lines: ['Cơm chín rồi nè, ở lại ăn với bà không con?'] },
  { id: 'ong-bay', name: 'Ông Bảy', look: { outfit: 'ba-ba', shirt: 0x6d5a3d, pants: 0x2b2b2b, hat: 'la', beard: 0x9a9a9a, old: true, hair: 0x6e6a66 }, move: { type: 'line', ax: -50, az: -24, bx: -50, bz: 8.2, speed: 1 }, buffalo: true,
    activity: { name: 'cày ruộng', busy: 30, free: 12 }, wait: 'Cày xong luống này đã con.',
    lines: ['Trâu ơi ta bảo trâu này, trâu ra ngoài ruộng trâu cày với ta.', 'Mùa này lúa trổ đều lắm con.'] },
  { id: 'cu-teo', name: 'Cu Tèo', look: { outfit: 'ba-lo', shirt: 0xffd54a, hat: 'none', mouth: 'ha' }, move: { type: 'still', x: -26, z: -36 }, kite: true, game: 'nem-con',
    lines: ['Diều em bay cao chưa nè! Gió chiều nay mát rượi.'] },
  { id: 'be-na', name: 'Bé Na', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x4cc3e8, hat: 'la', hairStyle: 'bim' }, move: { type: 'still', x: 35.8, z: 14, face: Math.PI / 2 }, fishing: true,
    activity: { name: 'câu cá', busy: 15, free: 8, offset: 7 }, wait: 'Suỵt, cá sắp cắn câu rồi, đợi chút.',
    lines: ['Câu được con cá rô to chưa nè!'] },
  { id: 'co-hai', name: 'Cô Hai', look: { body: 'nu', outfit: 'ba-ba', shirt: 0xf2f2f2, pants: 0x222222, hat: 'la', hairStyle: 'bui' }, move: { type: 'line', ax: 1.6, az: 44, bx: 1.6, bz: 8, speed: 1.2 }, carryPole: true,
    activity: { name: 'gánh hàng', busy: 25, free: 8 }, wait: 'Cô đang gánh nặng, đợi cô để gánh xuống đã.',
    lines: ['Ai mua bánh bò, bánh da lợn hông? Ngọt lắm nè!'] },
  { id: 'chu-tu', name: 'Chú Tư', look: { outfit: 'ba-ba', shirt: 0x2f6f9e, hat: 'coi' }, move: { type: 'line', ax: 4, az: 0, bx: 36, bz: 0, speed: 4 }, bicycle: true,
    activity: { name: 'giao báo', busy: 40, free: 8 }, wait: 'Chú đang giao báo, chạy xong vòng này nha!',
    lines: ['Báo đây báo đây! Kính coong!'] },
  { id: 'tun', name: 'Tũn', look: { outfit: 'ba-lo', shirt: 0xeb4b3d, hat: 'none', scale: 0.85, hairStyle: 'dinh', mouth: 'ha', brows: 'rau' }, move: { type: 'loop', cx: 8, cz: 5.6, r: 2.6, speed: 2.6 }, dogChase: true, game: 'keo-co',
    lines: ['Đuổi bắt nè! Chạy lẹ lên!'] },
  // craft villages
  { id: 'bac-gom', name: 'Bác Gốm', look: { outfit: 'ba-ba', shirt: 0xb5652e, hat: 'khan', beard: 0x5a4030, scarf: 0x7a4a2a, brows: 'rau' }, move: { type: 'still', x: 51.5, z: -6.5 }, craft: 'pottery',
    activity: { name: 'nặn gốm', busy: 14, free: 10 }, wait: 'Bàn xoay đang chạy, đợi bác nặn xong cái bình đã.',
    lines: ['Đất sét sông Hồng dẻo lắm. Lại đây bác chỉ cách nặn bình nè!'] },
  { id: 'lien-anh', name: 'Liền anh', look: { body: 'nam', outfit: 'ao-dai', shirt: 0x2b2b3a, hat: 'khan', scarf: 0x1f1d26, pants: 0xf5f0e4 }, move: { type: 'still', x: 53.7, z: 9.6 }, singing: true,
    activity: { name: 'hát quan họ', busy: 16, free: 9, offset: 4 }, wait: 'Đang hát dở câu, nghe hết bài rồi mình nói chuyện nha.',
    lines: ['Quan họ là hát đối đáp: liền anh hát một câu, liền chị đáp một câu.'] },
  { id: 'lien-chi', name: 'Liền chị', look: { outfit: 'tu-than', hat: 'quai-thao', hairStyle: 'dai', eyes: 'dai', shirt: 0x9a4a2f }, move: { type: 'still', x: 56.3, z: 9.6 }, singing: true,
    activity: { name: 'hát quan họ', busy: 16, free: 9, offset: 4 }, wait: 'Chị đang đáp câu hát, đợi chị chút nghen.',
    lines: ['Người ơi người ở đừng về… à, câu này để lần sau chị dạy em hát nha!'] },
  { id: 'ong-do', name: 'Ông Đồ', look: { body: 'nam', outfit: 'ao-dai', shirt: 0x6d4c8a, hat: 'khan', hair: 0xc9c5bd, beard: 0xf2f2f2, old: true, scarf: 0x1f1d26 }, move: { type: 'still', x: 66, z: -5.5 }, craft: 'calligraphy',
    activity: { name: 'viết thư pháp', busy: 12, free: 10, offset: 2 }, wait: 'Nét chữ phải liền một hơi, đợi ông viết xong chữ này.',
    lines: ['Cháu muốn xin chữ gì? Chữ Phúc, chữ Lộc hay chữ Nhẫn?'] },
  { id: 'anh-code', name: 'Anh Tèo Code', look: { outfit: 'ba-lo', shirt: 0x2f80ed, hat: 'none', hairStyle: 'ngan', eyes: 'dai' }, move: { type: 'still', x: 66, z: 5.5 }, craft: 'code',
    activity: { name: 'gõ code', busy: 10, free: 10, offset: 6 }, wait: 'Đang chạy test, xanh hết rồi anh nói chuyện!',
    lines: ['Làng code truyền thống: viết bằng bút lông, chạy bằng cơm nắm, lỗi thì sửa bằng nước chè!', 'Ha ha, code nào cũng phải có test nha em.'] },
  { id: 'co-non', name: 'Cô Nón', look: { body: 'nu', outfit: 'ba-ba', shirt: 0xf3d27a, hat: 'la', hairStyle: 'bui' }, move: { type: 'still', x: 77, z: -5.5 }, craft: 'hat',
    activity: { name: 'chằm nón', busy: 12, free: 10, offset: 3 }, wait: 'Cô đang khâu vành nón, đợi cô xíu.',
    lines: ['Một chiếc nón lá phải qua mười mấy công đoạn đó con.'] },
  { id: 'chu-tranh', name: 'Chú Tranh', look: { outfit: 'ba-ba', shirt: 0xe8432f, hat: 'none', brows: 'rau' }, move: { type: 'still', x: 77, z: 5.5 }, craft: 'painting',
    activity: { name: 'in tranh', busy: 12, free: 10, offset: 8 }, wait: 'Đợi chú ép xong tờ tranh này đã.',
    lines: ['Tranh dân gian in bằng ván gỗ, màu từ lá, từ sỏi, từ vỏ sò đó.'] },
  { id: 'bac-chai', name: 'Bác Chài', look: { outfit: 'ba-ba', shirt: 0x4f6f8f, hat: 'la', beard: 0x6b6b6b, old: true }, move: { type: 'still', x: 46.5, z: 70 },
    activity: { name: 'vá lưới', busy: 14, free: 10 }, wait: 'Bác vá xong mắt lưới này đã nha.',
    lines: ['Sáng mai bác ra khơi, con muốn theo bác đi đánh cá hông?'] },
  { id: 'ba-sau', name: 'Bà Sáu', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x8a5a2b, hat: 'khan', hair: 0xc9c5bd, old: true, hairStyle: 'bui', scarf: 0x6b4a2a }, move: { type: 'still', x: -53, z: 45 },
    lines: ['Làng Bên chào cháu! Miếu làng này có từ hồi bà còn nhỏ xíu.'] },
  { id: 'co-lan', name: 'Cô Lan', look: { outfit: 'ao-dai', shirt: 0xffffff, hat: 'la', hairStyle: 'dai' }, move: { type: 'still', x: 27.5, z: 17 }, shop: true,
    lines: ['Chợ quê có đủ thứ nè! Bán cá, bán rau, mua hạt giống thì lại đây.'] },
];

export const ANNOUNCEMENTS = [
  'A lô a lô! Chiều nay bà con ra sân đình xem đấu caro nghen!',
  'Loa xã thông báo: tối nay có chiếu phim ngoài sân kho.',
  'Bà con nhớ tưới rau, phơi lúa cho kịp nắng nghen!',
  'Chợ phiên sáng mai có kẹo kéo, bánh ít, bà con nhớ ghé!',
];

// Whoever is on their way stops for you when you stand in front of them, and goes on when the way is free: their day stands
// still meanwhile. late: by how many seconds, waits: who waits just now.
const late = new Map(), waits = new Set(), dayOf = (n, t) => Math.max(0, t - (late.get(n.id) || 0));
const inFront = (n) => BODY * 2 + 0.5 + (n.buffalo ? 3.9 : n.bicycle ? 0.9 : 0); // how far ahead they look: the buffalo and the front wheel go before them
export function makeWay(p, t, dt) { // returns who is waiting
  const out = [];
  for (const n of NPCS) {
    if (n.move.type === 'still' || !activity(n, t).busy && n.activity) { waits.delete(n.id); continue; }
    const q = npcPos(n, t), dx = p.x - q.x, dz = p.z - q.z, s = Math.sin(q.face), c = Math.cos(q.face), ahead = dx * s + dz * c, aside = Math.abs(dx * c - dz * s);
    if (!(ahead > 0 && ahead < inFront(n) && aside < BODY * 2)) { waits.delete(n.id); continue; }
    out.push(n.id); waits.add(n.id); late.set(n.id, (late.get(n.id) || 0) + dt);
  }
  return out;
}

// Busy/free cycle. Returns { busy, left } where left is seconds until free.
export function activity(npc, t) {
  const a = npc.activity;
  if (!a) return { busy: false, left: 0 };
  const c = (dayOf(npc, t) + (a.offset || 0)) % (a.busy + a.free);
  return c < a.busy ? { busy: true, left: a.busy - c } : { busy: false, left: 0 };
}

// Moving villagers only move while busy; on their break they stop where they are.
function workTime(npc, t) {
  const a = npc.activity;
  t = dayOf(npc, t); if (!a) return t;
  const cyc = a.busy + a.free, k = t + (a.offset || 0), n = Math.floor(k / cyc);
  return n * a.busy + Math.min(k - n * cyc, a.busy);
}

export function npcPos(npc, t) {
  const m = npc.move;
  if (m.type === 'still') return { x: m.x, z: m.z, face: m.face || 0 };
  const w = workTime(npc, t);
  if (m.type === 'loop') {
    const a = (w * m.speed) / m.r;
    return { x: m.cx + Math.cos(a) * m.r, z: m.cz + Math.sin(a) * m.r, face: Math.atan2(-Math.sin(a), Math.cos(a)) };
  }
  const len = Math.hypot(m.bx - m.ax, m.bz - m.az), d = (w * m.speed) % (2 * len), k = d < len ? d / len : 2 - d / len;
  const dir = d < len ? 1 : -1;
  return { x: m.ax + (m.bx - m.ax) * k, z: m.az + (m.bz - m.az) * k, face: Math.atan2((m.bx - m.ax) * dir, (m.bz - m.az) * dir) };
}

export const isMoving = (npc, t) => !waits.has(npc.id) && npc.move.type !== 'still' && (!npc.activity || activity(npc, t).busy);

const HAT = 1.0, SWIM = 0.62; // SWIM: from your middle to your head as you swim (the clip in chibi.glb)
const ROPE = 2.6; // radius of the turning rope around the jumper
function pushOut(p, x, z, min) {
  const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
  if (d >= min) return false;
  const k = d > 1e-6 ? min / d : 1;
  p.x = x + (d > 1e-6 ? dx * k : min); p.z = z + (d > 1e-6 ? dz * k : 0);
  return true;
}

// Move the player one step: walls, props, people, river, the island's edge, and the jump rope.
// p: { x, z, face, kx?, kz? } (kx/kz = knock-back velocity). Returns the new p and an event, if any.
// Trees, bamboo, bushes and rocks scattered off roads and buildings. Data here so the
// renderer draws exactly what the player collides with.
export const distSeg = (px, pz, x1, z1, x2, z2) => {
  const dx = x2 - x1, dz = z2 - z1, k = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - x1 - dx * k, pz - z1 - dz * k);
};
const inPlot = (x, z, m) => PROPS.some((p) => { if (p.kind !== 'house') return false; const q = local(p, x, z); return Math.abs(q.x) < PLOT.hw + m && q.z > PLOT.back - m && q.z < PLOT.front + m; });
export const isFree = (x, z) => !PROPS.some((p) => p.kind !== 'house' && (p.r || p.water) && Math.hypot(p.x - x, p.z - z) < (p.r || p.water) + 3) && !inPlot(x, z, 2.6)
  && !SPOTS.some((p) => Math.hypot(p.x - x, p.z + (p.post ? p.post[1] : 0) - z) < 4)
  && !ROADS.some(([x1, z1, x2, z2, w]) => distSeg(x, z, x1, z1, x2, z2) < w / 2 + 1.8)
  && !PROPS.some((p) => p.size && Math.hypot(p.x - x, p.z - z) < p.size + 1)
  && !(x > RIVER.x0 - 2 && x < RIVER.x1 + 2)
  && !(x < -31 && x > -60 && z > -33 && z < 21) // the rice field and its canal
  && !(x < -18 && x > -27 && z > 14 && z < 24); // the vegetable garden
const NATURE_R = { dua: 0.4, tron: 0.45, bui: 0.75, mon: 0, da: 0.75, tre: 0.45 }; // trunk / base radius at scale 1
// near a villager's daily walk (nothing may grow there)
const onPath = (x, z) => NPCS.some(({ move: m }) => m.type === 'line' ? distSeg(x, z, m.ax, m.az, m.bx, m.bz) < 2.5
  : m.type === 'loop' ? Math.abs(Math.hypot(x - m.cx, z - m.cz) - m.r) < 2.5 : Math.hypot(x - m.x, z - m.z) < 2.5);
const awayFrom = (x, z, d) => ROADS.every(([a, b, c, e, w]) => distSeg(x, z, a, b, c, e) > d + w / 2) && !inPlot(x, z, 3.5);
// Every way on the ground, [x1, z1, x2, z2, width, how its edge wanders]: the roads, a footpath from each yard to the nearest road, the lanes, the way to the school.
export const PATHS = [...ROADS.map((r, i) => [...r, i]),
  ...PROPS.filter((p) => p.kind === 'house').flatMap((P, i) => {
    const f = world(P, 0, PLOT.front - 0.4), [best] = ROADS.map(([x1, z1, x2, z2]) => { const dx = x2 - x1, dz = z2 - z1, k = Math.max(0, Math.min(1, ((f.x - x1) * dx + (f.z - z1) * dz) / (dx * dx + dz * dz))), x = x1 + dx * k, z = z1 + dz * k; return { x, z, d: Math.hypot(x - f.x, z - f.z) }; }).sort((a, b) => a.d - b.d);
    return best.d < 26 ? [[f.x, f.z, best.x, best.z, 1.5, i + 9]] : [];
  }),
  ...LANES.map((l, i) => [...l, i + 40]), ...PROPS.filter((p) => p.kind === 'school').map((P) => { const q = world(P, 0, 10.5); return [q.x, q.z, -24.5, 50.4, 2, 60]; })];
export const YARDS = { house: [3.3, 3.5, 7], school: [6.2, 3.4, 11] }; // before the door: half as wide, from, to
// Beaten earth or brick, or nearer to it than m: nothing grows there.
export const paved = (x, z, m = 0) => PATHS.some(([a, b, c, d, w]) => distSeg(x, z, a, b, c, d) < w / 2 + 0.3 + m) || GROUNDS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.22 + m)
  || PROPS.some((p) => { if (p.kind === 'yard') return Math.hypot(p.x - x, p.z - z) < p.size + m; const Y = YARDS[p.kind]; if (!Y) return false; const q = local(p, x, z); return Math.abs(q.x) < Y[0] + 0.2 + m && q.z > Y[1] - m && q.z < Y[2] + 0.2 + m; });
export const NATURE = (() => {
  const out = []; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const put = (kind, x, z, scale) => out.push({ kind, x, z, rot: rnd() * 6.28, scale, r: NATURE_R[kind] * scale, ...(kind === 'dua' && { look: `dua-${1 + out.length % 2}` }) });
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + Math.sqrt(rnd()) * (RADIUS - 10), x = Math.cos(a) * r, z = Math.sin(a) * r, k = rnd();
    // Palms carry their leaves above the camera, so they may stand near a road; round trees keep well away from roads and yards.
    const kind = k < 0.16 ? 'dua' : k < 0.34 ? 'tron' : k < 0.66 ? 'bui' : k < 0.88 ? 'mon' : 'da';
    if (!isFree(x, z) || onPath(x, z) || (kind === 'tron' && !awayFrom(x, z, 7)) || out.some((n) => Math.hypot(n.x - x, n.z - z) < (kind === 'dua' || kind === 'tron' ? (n.kind === 'dua' || n.kind === 'tron' ? 8 : 3) : 3.2))) continue;
    put(kind, x, z, (0.85 + rnd() * 0.35) * (kind === 'tron' ? 1.3 : 1)); // a round tree is big enough to climb
  }
  // lũy tre: the bamboo hedge ringing the island beyond where you can walk, open where the road and the river leave
  for (const [rr, step, off] of [[RADIUS + 9.5, 4, 0], [RADIUS + 13.5, 6, 0.5]]) {
    const n = Math.floor((2 * Math.PI * rr) / step);
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * Math.PI * 2 + (rnd() - 0.5) * 0.012, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (x > RIVER.x0 - 3 && x < RIVER.x1 + 3) continue;
      put('tre', x, z, 0.85 + rnd() * 0.35);
    }
  }
  return out.filter((n) => (n.kind === 'tre' || !paved(n.x, n.z, (n.r || 0.6) + 0.2)) && !PROPS.some((p) => !WALLED[p.kind] && FURNISHED[p.kind] && Math.hypot(p.x - n.x, p.z - n.z) < 1.8 + (n.r || 0))); // nothing grows up through a bed or a swing, or where people gather
})();
// Every tree stout enough to climb: where its leaves begin (crown: your hat stays just under them) and where its trunk is on the way, [height, x, z] in its own frame,
// as the models have it (lang-ta-godot/tools/plants_build.py); thick: the trunk's radius there.
const TRUNK = {
  'dua-1': { crown: 6.1, thick: 0.2, lean: [[0, 0, 0], [2, 0.07, 0.11], [4, 0.26, 0.07], [5.5, 0.54, -0.07], [7, 0.77, -0.12]] }, 'dua-2': { crown: 6.1, thick: 0.2, lean: [[0, 0, 0], [2, 0.13, 0.11], [3.5, 0.33, 0.1], [5, 0.61, 0.03], [6.5, 0.95, -0.07]] },
  tron: { crown: 2.5, thick: 0.2, lean: [[0, 0, 0.06], [2.5, 0.07, -0.04]] }, 'fruit-tree': { crown: 3.5, thick: 0.2, lean: [[0, 0, 0.06], [2.5, 0.07, -0.04]] }, banyan: { crown: 4.6, thick: 0.95, lean: [[0, 0, 0], [4, 0.1, 0]] },
};
// Grass and flowers in little groups, more of them beside hedges and roads: only looks, so only the renderer asks for them.
export function meadow() {
  const out = []; let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), KINDS = ['co-1', 'co-1', 'co-2', 'co-1', 'hoa-vang', 'hoa-hong', 'hoa-trang'];
  const clear = (x, z) => !paved(x, z, 0.35) && (isFree(x, z) || (!PROPS.some((p) => Math.hypot(p.x - x, p.z - z) < (p.kind === 'house' ? 9.2 : p.kind === 'field' ? 34 : (p.r || p.water || p.size || 1) + 1.2)) && !(x > RIVER.x0 - 1.2 && x < RIVER.x1 + 1.2)));
  for (let i = 0; i < 900; i++) {
    const t = rnd() * 6.283, r = 6 + Math.sqrt(rnd()) * (RADIUS + 4), x = Math.cos(t) * r, z = Math.sin(t) * r, kind = KINDS[Math.floor(rnd() * 7)], m = 4 + Math.floor(rnd() * 5); if (!clear(x, z)) continue;
    for (let k = 0; k < m; k++) { const w = 0.25 + k * 0.17, a = k * 2.4 + i, gx = x + Math.cos(a) * w, gz = z + Math.sin(a) * w; if (clear(gx, gz)) out.push({ kind: k ? kind : 'co-1', x: gx, z: gz, rot: rnd() * 6.28, scale: 1 + rnd() * 0.6 }); }
  }
  return out;
}
export const TREES = [...PROPS.filter((p) => TRUNK[p.kind]).map((p) => ({ ...p, rot: p.x, scale: 1 })), ...NATURE.filter((n) => TRUNK[n.look || n.kind])].map(({ kind, look, x, z, rot, scale, r }) => { const { crown, ...T } = TRUNK[look || kind]; return { kind, x, z, rot, k: scale, r, ...T, top: crown * scale - 2.2 }; });
export const treeNear = (p) => TREES.find((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r + 1.7) || null;
// The middle of the trunk at a height
export function trunkAt({ x, z, rot, k, lean }, y) {
  let i = 1; while (i < lean.length - 1 && lean[i][0] * k < y) i++; const [a, b] = [lean[i - 1], lean[i]], f = Math.max(0, Math.min(1, (y / k - a[0]) / (b[0] - a[0]))), dx = (a[1] + (b[1] - a[1]) * f) * k, dz = (a[2] + (b[2] - a[2]) * f) * k;
  return world({ x, z, rot }, dx, dz);
}
// Everything solid: props with a radius, the two gate pillars, and nature.
const gate = PROPS.find((p) => p.kind === 'gate');
export const COLLIDERS = [
  ...PROPS.filter((o) => o.r && !(FURNISHED[o.kind] && !WALLED[o.kind]) && !wallPosts(o).length),
  ...PROPS.flatMap((p) => things(p, [...(FURNISHED[p.kind] || []), ...feet(p.has || [])])), ...PROPS.flatMap(wallPosts), // the walls have the last word
  ...(gate ? [-2.6, 2.6].map((dx) => ({ x: gate.x + dx, z: gate.z, r: 0.55 })) : []),
  ...NATURE.filter((n) => n.r && n.kind !== 'tre'),
  ...[...GARLANDS.flatMap(([x, z, turn, long]) => [-1, 1].map((s) => [x + s * Math.cos(turn) * long / 2, z - s * Math.sin(turn) * long / 2])), ...KITES.map((K) => [K.x, K.z]), ...WHEELS].map(([x, z]) => ({ kind: 'post', x, z, r: 0.12, thin: true })),
];

// Only what stands close by is looked at: solid things sorted into 6 m squares, each square also holding its neighbours' edges.
const GRID = 6, grid = new Map();
const mind = (o) => { for (let i = Math.floor((o.x - o.r - 2) / GRID); i <= Math.floor((o.x + o.r + 2) / GRID); i++) for (let j = Math.floor((o.z - o.r - 2) / GRID); j <= Math.floor((o.z + o.r + 2) / GRID); j++) { const k = i * 1000 + j; (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
COLLIDERS.forEach(mind);
export const solidNear = (x, z) => grid.get(Math.floor(x / GRID) * 1000 + Math.floor(z / GRID)) || [];
export const behindHedge = (x, z) => PROPS.some((p) => { if (p.kind !== 'house') return false; const q = local(p, x, z); return Math.abs(q.x) < PLOT.hw && q.z > PLOT.back && q.z < PLOT.side && !(Math.abs(q.x) < 2.6 && q.z > -1.8); }); // shut in by the hedge: nobody can stand there
// Your own house stands: the bare plot becomes a building like the others, with walls, a floor and a door to go in at.
export function settle(P) {
  if (P.kind === 'home') return; for (const l of grid.values()) if (l.includes(P)) l.splice(l.indexOf(P), 1); COLLIDERS.splice(COLLIDERS.indexOf(P), 1);
  P.kind = 'home'; stands.push(P); for (const o of wallPosts(P)) { COLLIDERS.push(o); mind(o); }
}
// Your room holds what you put in it (life.js placed) and nothing else.
export function furnish(P, decor) {
  const id = PROPS.indexOf(P); for (const l of [COLLIDERS, ...grid.values()]) for (let i = l.length; i--;) if (l[i].of === id) l.splice(i, 1);
  for (const o of things(P, feet(decor))) { COLLIDERS.push(o); mind(o); }
}

// How fast you can go now, m/s: slow in water and among crops, quick on the buffalo.
// Somebody at another place, standing (or in the water) there and nothing else
export const placeAt = (p, x, z, swim = false) => { const on = soilAt(x, z, swim)?.kind ?? null; return { ...p, x, z, vx: 0, vz: 0, kx: 0, kz: 0, air: null, up: null, on, swim: on === 'deep', wade: on === 'shallow' }; };
// Where you cannot go for what you do: the buffalo not into the river nor under a roof, a swimmer not into the bank a bridge stands on
const shut = (p, x, z) => (p.ride ? soilAt(x, z)?.kind === 'deep' || ROOFED.has(floorAt(x, z)?.kind) : !!p.swim && floorAt(x, z)?.kind === 'bridge' && soilAt(x, z, true)?.kind !== 'deep');
const ROOFED = new Set([...Object.keys(WALLED), 'stage']);
export const topSpeed = (p) => (p.sprint ? SPRINT : SPEED) * (SOIL[p.on]?.pace ?? 1) * (p.ride ? 1.5 : 1);

// p.hop: jump now. While in the air p.air is how high your feet are and p.up how fast they rise. p.on: the ground under you
// (a SOIL), p.swim and p.wade say it of water; p.hit: what you walked into: { npc } or { kind, x, z }.
export function stepPlayer(p, mx, mz, dt, t = 0) {
  const q = { ...p, hop: false, hit: null };
  let event = null;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  if (len > 0.05) q.face = Math.atan2(mx, mz);
  const speed = topSpeed(p), into = (o) => { if (len > 0.3) q.hit = o; };
  if (p.hop && p.air == null && !p.swim && !p.ride) { q.air = Math.max(0, groundY(p.x, p.z)); q.up = JUMP.up * (p.wade ? 0.75 : 1); }
  q.x += (mx * speed + (q.kx || 0)) * dt; q.z += (mz * speed + (q.kz || 0)) * dt;
  const drag = Math.max(0, 1 - dt * (q.air == null ? 5 : 1)); q.kx = (q.kx || 0) * drag; q.kz = (q.kz || 0) * drag; // feet on the ground stop you, air hardly does
  const d0 = Math.hypot(q.x, q.z);
  if (d0 > RADIUS) { q.x *= RADIUS / d0; q.z *= RADIUS / d0; } // the shore first, so the bamboo ring can still push you off it
  for (const o of solidNear(q.x, q.z)) if (!(p.swim && o.kind === 'rail') && pushOut(q, o.x, o.z, o.r + (o.thin ? WALL_GAP : HAT))) into(o); // hat brim is ~1 wide, keep it clear of trunks; walls with doors only push the body
  for (const n of NPCS) {
    const s = npcPos(n, t);
    if (n.jump && activity(n, t).busy && Math.hypot(q.x - s.x, q.z - s.z) < ROPE) {
      const dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz) || 1;
      pushOut(q, s.x, s.z, ROPE);
      q.kx = (dx / d) * 9; q.kz = (dz / d) * 9;
      event = { type: 'rope', npc: n.id };
      continue;
    }
    if (pushOut(q, s.x, s.z, BODY * 2)) into({ npc: n.id });
  }
  const d = Math.hypot(q.x, q.z);
  if (d > RADIUS) { q.x *= RADIUS / d; q.z *= RADIUS / d; }
  if (p.swim) for (const o of [...solidNear(q.x, q.z), ...afloat(q.x, q.z, t)]) if (o.kind !== 'rail') for (const k of [0, SWIM]) { // you lie in the water, your head ahead of you: what stops it stops all of you
    const h = { x: q.x + Math.sin(q.face) * k, z: q.z + Math.cos(q.face) * k }, { x, z } = h; if (pushOut(h, o.x, o.z, o.r + 0.45)) { q.x += h.x - x; q.z += h.z - z; into(o); }
  }
  if (shut(p, q.x, q.z)) { if (!shut(p, q.x, p.z)) q.z = p.z; else if (!shut(p, p.x, q.z)) q.x = p.x; else { q.x = p.x; q.z = p.z; } } // along it, where that is free
  if (q.air != null) { q.up -= JUMP.fall * dt; q.air += q.up * dt; if (q.up < 0 && q.air <= Math.max(0, groundY(q.x, q.z))) q.air = q.up = null; }
  q.on = q.air == null ? (p.swim && soilAt(q.x, q.z, true)?.kind === 'deep' ? 'deep' : soilAt(q.x, q.z)?.kind ?? null) : null;
  q.swim = q.on === 'deep'; q.wade = q.on === 'shallow';
  return { p: q, event };
}

// One frame of walking, however long the frame took: the pace eases in and out (vx, vz), and a slow frame is walked in
// short steps, so a slow machine covers the same ground as a quick one and never skips through a wall.
export function walk(p, mx, mz, dt, t = 0) {
  const n = Math.max(1, Math.ceil(dt / 0.05)), h = dt / n, k = 1 - Math.exp(-h * (Math.hypot(mx, mz) > 0.05 ? 14 : 18)); // quick to start, quicker to stop
  let event = null, hit = null;
  for (let i = 0; i < n; i++) {
    const vx = (p.vx || 0) + (mx - (p.vx || 0)) * k, vz = (p.vz || 0) + (mz - (p.vz || 0)) * k, r = stepPlayer(p, vx, vz, h, t);
    p = { ...r.p, vx, vz }; event ||= r.event; hit ||= p.hit;
  }
  p.hit = hit; return { p, event };
}

export function nearestNpc(p, t) {
  let best = null, bd = TALK_RANGE;
  for (const n of NPCS) {
    const q = npcPos(n, t), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

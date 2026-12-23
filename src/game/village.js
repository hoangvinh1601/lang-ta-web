import { SPOTS } from './life.js';
// Village map (1975–2000 countryside): layout, villagers, their daily activities, collisions.
// Pure data + maths so it runs in tests and in every client. World units are metres; x east, z south.
export const RADIUS = 92;            // walkable island
export const SPAWN = { x: 0, z: 41, face: Math.PI }; // far enough inside the gate that the camera starts at full distance
export const TALK_RANGE = 4;
export const SPEED = 4.2; // a chibi's jog: the run clip at 2.1x keeps the feet planted
export const SPRINT = 5.8; // holding Shift
export const BODY = 0.7;             // radius of a person
export const RIVER = { x0: 38, x1: 44, bridge: 2.2 }; // river band, bridge at z in [-bridge, bridge]

// Roads as straight segments [x1, z1, x2, z2, width].
export const ROADS = [
  [0, 58, 0, -17.5, 3.5], [0, 0, 38, 0, 3], [44, 0, 88, 0, 3.5], [0, 58, -52, 50, 3], [14, 40, 42, 70, 3], [-36, 0, -10, 0, 2.5],
];
export const LOA = { x: -6, z: -18 };

// Everything that stands in the village. r = collision radius (0 = walk over it).
// Box obstacles use w/d instead of r. The renderer builds each kind; collisions read the same list.
export const PROPS = [
  { kind: 'gate', x: 0, z: 54, r: 0 },
  { kind: 'dinh', x: 0, z: -26, r: 6.5 },
  { kind: 'yard', x: 0, z: -10, r: 0, size: 11 },
  { kind: 'caro-table', x: -4, z: -6.5, r: 0.9 },
  { kind: 'bench', x: 9, z: -6, r: 1.1, rot: -0.6 },
  { kind: 'banyan', x: 24, z: -14, r: 2.4 },
  { kind: 'banyan', x: -13, z: 47, r: 2.4 }, // cây đa đầu làng, just inside the gate
  { kind: 'oaq-board', x: 24, z: -10.5, r: 0.8 },
  { kind: 'loa', x: LOA.x, z: LOA.z, r: 0.5 },
  { kind: 'well', x: -8, z: 10, r: 1.4 },
  { kind: 'stove', x: -8.5, z: 19, r: 0.8 },
  { kind: 'school', x: -30, z: 30, r: 5.5, rot: 0.5 },
  { kind: 'flag', x: -22, z: 38, r: 0.4 },
  { kind: 'chua', x: 22, z: -40, r: 5.8, rot: 1.07 }, // One Pillar Pagoda, stairs toward the village
  { kind: 'terrace', x: -78, z: 14, r: 8.5, rot: 0.2 }, // rice terraces on the west hill
  { kind: 'pond', x: 4, z: -44, r: 0, water: 5.5 }, // shallow: wade in up to the knees
  { kind: 'river', x: 41, z: 0, r: 0 },
  { kind: 'bridge', x: 41, z: 0, r: 0 },
  { kind: 'field', x: -44, z: -6, r: 0, w: 22, d: 52 },
  ...[[22, 16, 0], [26, 22, 1.6], [30, 16, 3.1], [26, 11, 4.7]].map(([x, z, rot]) => ({ kind: 'stall', x, z, rot, r: 1.6 })),
  ...[[-6, 40, 0.2, 'thatch'], [9, 46, -0.3, 'tile'], [-14, 14, 1.4, 'tile'], [14, 7, -1.6, 'thatch'], [-18, -6, 1.2, 'thatch'],
    [30, 34, -0.8, 'tile'], [-30, 6, 1.5, 'tile'], [12, -50, 0.6, 'thatch'], [52, -20, -1.4, 'tile'], [-10, -44, 0.3, 'tile']]
    .map(([x, z, rot, roof]) => ({ kind: 'house', x, z, rot, roof, r: 3.4 })),
  ...[[-20, 44], [18, 52], [-37, 36], [34, 4], [-5, 28], [8, 30], [-6, -34], [30, -24]].map(([x, z]) => ({ kind: 'haystack', x, z, r: 1.3 })),
  ...[[46, -24.5], [52, 26], [60, 22], [54, -32], [48, 34], [-26, -40], [-34, 40], [72, 24], [76, -24]].map(([x, z]) => ({ kind: 'fruit-tree', x, z, r: 0.9 })),
  // Đường làng nghề across the bridge: try a craft at each station
  { kind: 'sign', x: 47, z: -3.5, r: 0.4, text: 'ĐƯỜNG LÀNG NGHỀ' },
  { kind: 'kiln', x: 55, z: -10, r: 2.2 }, { kind: 'pots', x: 50, z: -5.5, r: 1.2 },
  { kind: 'stage', x: 55, z: 10, r: 3.2 },
  { kind: 'house', x: -12, z: 30, rot: 0, roof: 'tile', rent: true, r: 3.4 }, // empty house for rent
  { kind: 'build-plot', x: -30, z: -14, r: 3.4 },                         // land to build your own house
  { kind: 'calligraphy', x: 68, z: -8, r: 1.6 },
  { kind: 'code-stall', x: 68, z: 8, r: 1.6 },
  { kind: 'hat-rack', x: 80, z: -8, r: 1.4 },
  { kind: 'painting-stall', x: 80, z: 8, r: 1.6 },
  // Làng Bên to the south-west and Xóm Chài on the beach
  { kind: 'sign', x: -46, z: 46, r: 0.4, text: 'LÀNG BÊN' },
  ...[[-58, 40, 0.4, 'tile'], [-66, 52, 1.2, 'thatch'], [-50, 62, -0.6, 'tile'], [-62, 66, 0.9, 'thatch'], [-72, 38, 1.6, 'tile']]
    .map(([x, z, rot, roof]) => ({ kind: 'house', x, z, rot, roof, r: 3.4 })),
  { kind: 'mieu', x: -58, z: 52, r: 2.6 },
  { kind: 'sign', x: 40, z: 64, r: 0.4, text: 'XÓM CHÀI' },
  ...[[48, 72, 0.5], [54, 64, 1.1], [42, 78, -0.4]].map(([x, z, rot]) => ({ kind: 'boat', x, z, rot, r: 2 })),
  ...[[31.5, 72, 0.9, 'thatch'], [25, 64, 1.4, 'thatch']].map(([x, z, rot, roof]) => ({ kind: 'house', x, z, rot, roof, r: 3.4 })),
  // things to use: a swing, the pagoda's bell, bamboo beds to sit on, a bamboo fence round the vegetable garden
  { kind: 'swing', x: -13, z: -21, rot: 0.3, r: 0 },
  { kind: 'bell', x: 31, z: -33, rot: 1.07, r: 1.4 },
  ...[[-10.5, 51, 0.2], [20.5, -12, -0.5], [-3, 33, 1.5]].map(([x, z, rot]) => ({ kind: 'chong', x, z, rot, r: 0 })),
  { kind: 'fence', x: -22.75, z: 15.25, w: 6.5, d: 6.5, gap: 'n', r: 0 },
];

// Buildings you can walk into: wall size (outside), door width in the front wall (+z before turning).
// Their walls collide as a row of thin posts, so the door stays open; the roof hides while you are inside.
export const WALLED = { house: { w: 6.0, d: 4.4, door: 1.6 }, school: { w: 12.0, d: 5.0, door: 1.8 }, dinh: { w: 11.0, d: 7.0, door: 3.2 } };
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
  const W = WALLED[p.kind]; if (!W) return out;
  const hw = W.w / 2 - 0.1, hd = W.d / 2 - 0.1, door = W.door / 2 + 0.05;
  postsAlong(p, -hw, -hd, hw, -hd, out);                                  // back
  postsAlong(p, -hw, -hd, -hw, hd, out); postsAlong(p, hw, -hd, hw, hd, out); // sides
  postsAlong(p, -hw, hd, -door, hd, out); postsAlong(p, door, hd, hw, hd, out); // front, either side of the door
  return out;
}
// height of the floor under a point: house plinths and porches, the đình's terrace, the school's (you step up onto them)
export const FLOOR_Y = { house: 0.35, dinh: 0.73, school: 0.5 };
export function groundY(x, z) {
  for (const p of PROPS) { const W = WALLED[p.kind]; if (!W) continue; const q = local(p, x, z); if (Math.abs(q.x) < W.w / 2 + 0.5 && Math.abs(q.z) < W.d / 2 + 1.2) return FLOOR_Y[p.kind]; }
  return 0;
}
// the walled building the point is inside, if any (a little inside the walls)
export function insideOf(x, z) {
  return PROPS.find((p) => { const W = WALLED[p.kind]; if (!W) return false; const q = local(p, x, z); return Math.abs(q.x) < W.w / 2 - 0.25 && Math.abs(q.z) < W.d / 2 - 0.25; }) || null;
}

// Villagers. activity: busy seconds, free seconds; they only chat when free. game: opens that game's modes.
export const NPCS = [
  { id: 'ti-lem', name: 'Tí Lém', look: { outfit: 'ba-lo', shirt: 0x3fae4f, hat: 'none', hairStyle: 'dinh', mouth: 'ha' }, move: { type: 'still', x: -4, z: -8.5 }, game: 'caro',
    lines: ['Ê, làm ván caro không? Chơi bàn giấy hay ra sân đối kháng đều được!'] },
  { id: 'ba-nam', name: 'Bà Năm', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x8e5aa8, hair: 0xdddddd, old: true, hairStyle: 'bui', hat: 'khan', scarf: 0x5b3a6e }, move: { type: 'still', x: 24, z: -9 }, game: 'o-an-quan',
    lines: ['Ngồi xuống gốc đa chơi ô ăn quan với bà nghen cháu!'] },
  { id: 'be-sen', name: 'Bé Sen', look: { outfit: 'ao-dai', shirt: 0xff8fb1, hat: 'none', body: 'nu', hairStyle: 'bim', mouth: 'ha' }, move: { type: 'still', x: -16, z: 44 }, jump: true, game: 'nhay-day',
    activity: { name: 'nhảy dây', busy: 14, free: 9 }, wait: 'Đợi tụi em nhảy xong lượt này đã nha!',
    lines: ['Nhảy dây với tụi em hông? Tới số mười là thắng!'] },
  { id: 'ong-tu', name: 'Ông Tư', look: { outfit: 'ba-ba', shirt: 0xf2f2f2, pants: 0x3a3a3a, hat: 'none', hair: 0xcccccc, beard: 0xeeeeee, old: true, brows: 'rau', hairStyle: 'ngan' }, move: { type: 'still', x: 9, z: -7.3 }, paper: true,
    activity: { name: 'đọc báo', busy: 12, free: 10, offset: 5 }, wait: 'Ông đọc hết trang này đã nghen.', game: 'co-ganh',
    lines: ['Đọc báo xong rồi, làm ván cờ gánh với ông không?'] },
  { id: 'ba-ba', name: 'Bà Ba', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x4f8f5a, hat: 'khan', hairStyle: 'bui', scarf: 0x3f3a40 }, move: { type: 'still', x: -8.5, z: 20.5 }, cooking: true,
    activity: { name: 'nấu cơm', busy: 16, free: 10, offset: 3 }, wait: 'Nồi cơm sắp chín rồi, đợi bà chút xíu.',
    lines: ['Cơm chín rồi nè, ở lại ăn với bà không con?'] },
  { id: 'ong-bay', name: 'Ông Bảy', look: { outfit: 'ba-ba', shirt: 0x6d5a3d, pants: 0x2b2b2b, hat: 'la', beard: 0x9a9a9a, old: true, hair: 0x6e6a66 }, move: { type: 'line', ax: -42, az: -24, bx: -42, bz: 18, speed: 1 }, buffalo: true,
    activity: { name: 'cày ruộng', busy: 30, free: 12 }, wait: 'Cày xong luống này đã con.',
    lines: ['Trâu ơi ta bảo trâu này, trâu ra ngoài ruộng trâu cày với ta.', 'Mùa này lúa trổ đều lắm con.'] },
  { id: 'cu-teo', name: 'Cu Tèo', look: { outfit: 'ba-lo', shirt: 0xffd54a, hat: 'none', mouth: 'ha' }, move: { type: 'still', x: -26, z: -36 }, kite: true, game: 'nem-con',
    lines: ['Diều em bay cao chưa nè! Gió chiều nay mát rượi.'] },
  { id: 'be-na', name: 'Bé Na', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x4cc3e8, hat: 'la', hairStyle: 'bim' }, move: { type: 'still', x: 35.8, z: 12, face: Math.PI / 2 }, fishing: true,
    activity: { name: 'câu cá', busy: 15, free: 8, offset: 7 }, wait: 'Suỵt, cá sắp cắn câu rồi, đợi chút.',
    lines: ['Câu được con cá rô to chưa nè!'] },
  { id: 'co-hai', name: 'Cô Hai', look: { body: 'nu', outfit: 'ba-ba', shirt: 0xf2f2f2, pants: 0x222222, hat: 'la', hairStyle: 'bui' }, move: { type: 'line', ax: 2.5, az: 44, bx: 2.5, bz: 8, speed: 1.2 }, carryPole: true,
    activity: { name: 'gánh hàng', busy: 25, free: 8 }, wait: 'Cô đang gánh nặng, đợi cô để gánh xuống đã.',
    lines: ['Ai mua bánh bò, bánh da lợn hông? Ngọt lắm nè!'] },
  { id: 'chu-tu', name: 'Chú Tư', look: { outfit: 'ba-ba', shirt: 0x2f6f9e, hat: 'coi' }, move: { type: 'line', ax: 3, az: 0, bx: 36, bz: 0, speed: 4 }, bicycle: true,
    activity: { name: 'giao báo', busy: 40, free: 8 }, wait: 'Chú đang giao báo, chạy xong vòng này nha!',
    lines: ['Báo đây báo đây! Kính coong!'] },
  { id: 'tun', name: 'Tũn', look: { outfit: 'ba-lo', shirt: 0xeb4b3d, hat: 'none', scale: 0.85, hairStyle: 'dinh', mouth: 'ha', brows: 'rau' }, move: { type: 'loop', cx: 6, cz: 22, r: 3, speed: 2.6 }, dogChase: true, game: 'keo-co',
    lines: ['Đuổi bắt nè! Chạy lẹ lên!'] },
  // craft villages
  { id: 'bac-gom', name: 'Bác Gốm', look: { outfit: 'ba-ba', shirt: 0xb5652e, hat: 'khan', beard: 0x5a4030, scarf: 0x7a4a2a, brows: 'rau' }, move: { type: 'still', x: 52, z: -10.5, face: Math.PI / 2 }, craft: 'pottery',
    activity: { name: 'nặn gốm', busy: 14, free: 10 }, wait: 'Bàn xoay đang chạy, đợi bác nặn xong cái bình đã.',
    lines: ['Đất sét sông Hồng dẻo lắm. Lại đây bác chỉ cách nặn bình nè!'] },
  { id: 'lien-anh', name: 'Liền anh', look: { body: 'nam', outfit: 'ao-dai', shirt: 0x2b2b3a, hat: 'khan', scarf: 0x1f1d26, pants: 0xf5f0e4 }, move: { type: 'still', x: 53.5, z: 7.5 }, singing: true,
    activity: { name: 'hát quan họ', busy: 16, free: 9, offset: 4 }, wait: 'Đang hát dở câu, nghe hết bài rồi mình nói chuyện nha.',
    lines: ['Quan họ là hát đối đáp: liền anh hát một câu, liền chị đáp một câu.'] },
  { id: 'lien-chi', name: 'Liền chị', look: { outfit: 'tu-than', hat: 'quai-thao', hairStyle: 'dai', eyes: 'dai', shirt: 0x9a4a2f }, move: { type: 'still', x: 56.5, z: 7.5 }, singing: true,
    activity: { name: 'hát quan họ', busy: 16, free: 9, offset: 4 }, wait: 'Chị đang đáp câu hát, đợi chị chút nghen.',
    lines: ['Người ơi người ở đừng về… à, câu này để lần sau chị dạy em hát nha!'] },
  { id: 'ong-do', name: 'Ông Đồ', look: { body: 'nam', outfit: 'ao-dai', shirt: 0x6d4c8a, hat: 'khan', hair: 0xdddddd, beard: 0xf2f2f2, old: true, scarf: 0x1f1d26 }, move: { type: 'still', x: 68, z: -5.5 }, craft: 'calligraphy',
    activity: { name: 'viết thư pháp', busy: 12, free: 10, offset: 2 }, wait: 'Nét chữ phải liền một hơi, đợi ông viết xong chữ này.',
    lines: ['Cháu muốn xin chữ gì? Chữ Phúc, chữ Lộc hay chữ Nhẫn?'] },
  { id: 'anh-code', name: 'Anh Tèo Code', look: { outfit: 'ba-lo', shirt: 0x2f80ed, hat: 'none', hairStyle: 'ngan', eyes: 'dai' }, move: { type: 'still', x: 68, z: 5.5 }, craft: 'code',
    activity: { name: 'gõ code', busy: 10, free: 10, offset: 6 }, wait: 'Đang chạy test, xanh hết rồi anh nói chuyện!',
    lines: ['Làng code truyền thống: viết bằng bút lông, chạy bằng cơm nắm, lỗi thì sửa bằng nước chè!', 'Ha ha, code nào cũng phải có test nha em.'] },
  { id: 'co-non', name: 'Cô Nón', look: { body: 'nu', outfit: 'ba-ba', shirt: 0xf3d27a, hat: 'la', hairStyle: 'bui' }, move: { type: 'still', x: 80, z: -5.5 }, craft: 'hat',
    activity: { name: 'chằm nón', busy: 12, free: 10, offset: 3 }, wait: 'Cô đang khâu vành nón, đợi cô xíu.',
    lines: ['Một chiếc nón lá phải qua mười mấy công đoạn đó con.'] },
  { id: 'chu-tranh', name: 'Chú Tranh', look: { outfit: 'ba-ba', shirt: 0xe8432f, hat: 'none', brows: 'rau' }, move: { type: 'still', x: 80, z: 5.5 }, craft: 'painting',
    activity: { name: 'in tranh', busy: 12, free: 10, offset: 8 }, wait: 'Đợi chú ép xong tờ tranh này đã.',
    lines: ['Tranh dân gian in bằng ván gỗ, màu từ lá, từ sỏi, từ vỏ sò đó.'] },
  { id: 'bac-chai', name: 'Bác Chài', look: { outfit: 'ba-ba', shirt: 0x4f6f8f, hat: 'la', beard: 0x6b6b6b, old: true }, move: { type: 'still', x: 46, z: 68 },
    activity: { name: 'vá lưới', busy: 14, free: 10 }, wait: 'Bác vá xong mắt lưới này đã nha.',
    lines: ['Sáng mai bác ra khơi, con muốn theo bác đi đánh cá hông?'] },
  { id: 'ba-sau', name: 'Bà Sáu', look: { body: 'nu', outfit: 'ba-ba', shirt: 0x8a5a2b, hat: 'khan', hair: 0xdddddd, old: true, hairStyle: 'bui', scarf: 0x6b4a2a }, move: { type: 'still', x: -56, z: 47 },
    lines: ['Làng Bên chào cháu! Miếu làng này có từ hồi bà còn nhỏ xíu.'] },
  { id: 'co-lan', name: 'Cô Lan', look: { outfit: 'ao-dai', shirt: 0xffffff, hat: 'la', hairStyle: 'dai' }, move: { type: 'still', x: 26, z: 18 }, shop: true,
    lines: ['Chợ quê có đủ thứ nè! Bán cá, bán rau, mua hạt giống thì lại đây.'] },
];

export const ANNOUNCEMENTS = [
  'A lô a lô! Chiều nay bà con ra sân đình xem đấu caro nghen!',
  'Loa xã thông báo: tối nay có chiếu phim ngoài sân kho.',
  'Bà con nhớ tưới rau, phơi lúa cho kịp nắng nghen!',
  'Chợ phiên sáng mai có kẹo kéo, bánh ít, bà con nhớ ghé!',
];

// Busy/free cycle. Returns { busy, left } where left is seconds until free.
export function activity(npc, t) {
  const a = npc.activity;
  if (!a) return { busy: false, left: 0 };
  const c = (t + (a.offset || 0)) % (a.busy + a.free);
  return c < a.busy ? { busy: true, left: a.busy - c } : { busy: false, left: 0 };
}

// Moving villagers only move while busy; on their break they stop where they are.
function workTime(npc, t) {
  const a = npc.activity;
  if (!a) return t;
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

export const isMoving = (npc, t) => npc.move.type !== 'still' && (!npc.activity || activity(npc, t).busy);

const HAT = 1.0;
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
export const isFree = (x, z) => !PROPS.some((p) => (p.r || p.water) && Math.hypot(p.x - x, p.z - z) < (p.r || p.water) + 3)
  && !SPOTS.some((p) => Math.hypot(p.x - x, p.z - z) < 4)
  && !ROADS.some(([x1, z1, x2, z2, w]) => distSeg(x, z, x1, z1, x2, z2) < w + 2)
  && !(x > RIVER.x0 - 2 && x < RIVER.x1 + 2)
  && !(x < -33 && x > -60 && z > -33 && z < 21); // the rice field and its canal
const NATURE_R = { palm: 0.35, bamboo: 0.45, bush: 0.75, rock: 0.75 }; // trunk / base radius at scale 1
const CANOPY = { palm: 2.4, bamboo: 1.3, bush: 1.0, rock: 0.9, banyan: 5, 'fruit-tree': 2 }; // how wide it looks, for the camera
// near a villager's daily walk (nothing may grow there)
const onPath = (x, z) => NPCS.some(({ move: m }) => m.type === 'line' ? distSeg(x, z, m.ax, m.az, m.bx, m.bz) < 2.5
  : m.type === 'loop' ? Math.abs(Math.hypot(x - m.cx, z - m.cz) - m.r) < 2.5 : Math.hypot(x - m.x, z - m.z) < 2.5);
export const NATURE = (() => {
  const out = []; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + Math.sqrt(rnd()) * (RADIUS - 22), x = Math.cos(a) * r, z = Math.sin(a) * r; // inside the bamboo ring
    if (!isFree(x, z) || onPath(x, z) || out.some((n) => Math.hypot(n.x - x, n.z - z) < n.r + 3)) continue;
    const k = rnd(), kind = k < 0.35 ? 'palm' : k < 0.85 ? 'bush' : 'rock'; // bamboo grows only in the groves below
    const rot = rnd() * 6, scale = 0.8 + rnd() * 0.5;
    out.push({ kind, x, z, rot, scale, r: NATURE_R[kind] * scale, cam: CANOPY[kind] * scale });
  }
  // lũy tre: two staggered rows of bamboo clumps ringing the island, open where roads and the river leave
  // (clumps 3.4 apart: you can slip between two, but never get squeezed into one)
  for (const [rr, off] of [[RADIUS - 4, 0], [RADIUS - 7.5, 0.5]]) {
    const n = Math.floor((2 * Math.PI * rr) / 3.4);
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (!isFree(x, z) || PROPS.some((p) => (p.r || p.water) && Math.hypot(p.x - x, p.z - z) < (p.r || p.water) + 6) || out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2.9)) continue;
      const scale = 0.9 + rnd() * 0.3;
      out.push({ kind: 'bamboo', x, z, rot: rnd() * 6, scale, r: NATURE_R.bamboo * scale, cam: CANOPY.bamboo * scale, grove: true });
    }
  }
  return out;
})();
// Everything solid: props with a radius, the two gate pillars, and nature.
const gate = PROPS.find((p) => p.kind === 'gate');
export const COLLIDERS = [
  ...PROPS.filter((o) => o.r && !WALLED[o.kind]),
  ...PROPS.flatMap(wallPosts),
  ...(gate ? [-2.6, 2.6].map((dx) => ({ x: gate.x + dx, z: gate.z, r: 0.55 })) : []),
  ...NATURE,
];

// The solid things you could touch from each 6 m square, so a step tries a few dozen of them and not all 1,400.
const SQUARE = 6, squares = new Map();
for (const o of COLLIDERS) {
  const far = o.r + HAT + 2, at = (v) => Math.floor(v / SQUARE);
  for (let i = at(o.x - far); i <= at(o.x + far); i++) for (let j = at(o.z - far); j <= at(o.z + far); j++) { const k = `${i},${j}`; if (!squares.has(k)) squares.set(k, []); squares.get(k).push(o); }
}
const solidsNear = (x, z) => squares.get(`${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`) || [];
const WATERS = PROPS.filter((o) => o.water);

export function stepPlayer(p, mx, mz, dt, t = 0) {
  const q = { ...p };
  let event = null;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  if (len > 0.05) q.face = Math.atan2(mx, mz);
  const speed = (p.sprint ? SPRINT : SPEED) * (p.swim || p.wade ? 0.55 : p.ride ? 1.5 : 1); // swimming and wading are slow, the buffalo is quick
  q.x += (mx * speed + (q.kx || 0)) * dt; q.z += (mz * speed + (q.kz || 0)) * dt;
  q.kx = (q.kx || 0) * Math.max(0, 1 - dt * 5); q.kz = (q.kz || 0) * Math.max(0, 1 - dt * 5);
  const d0 = Math.hypot(q.x, q.z);
  if (d0 > RADIUS) { q.x *= RADIUS / d0; q.z *= RADIUS / d0; } // the shore first, so the bamboo ring can still push you off it
  for (const o of solidsNear(q.x, q.z)) pushOut(q, o.x, o.z, o.r + (o.thin ? WALL_GAP : HAT)); // hat brim is ~1 wide, keep it clear of trunks; walls with doors only push the body
  for (const n of NPCS) {
    const s = npcPos(n, t);
    if (n.jump && activity(n, t).busy && Math.hypot(q.x - s.x, q.z - s.z) < ROPE) {
      const dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz) || 1;
      pushOut(q, s.x, s.z, ROPE);
      q.kx = (dx / d) * 9; q.kz = (dz / d) * 9;
      event = { type: 'rope', npc: n.id };
      continue;
    }
    pushOut(q, s.x, s.z, BODY * 2);
  }
  // river: walk over the bridge, or swim across anywhere else (a buffalo will not go in)
  q.swim = q.x > RIVER.x0 && q.x < RIVER.x1 && Math.abs(q.z) > RIVER.bridge;
  q.wade = WATERS.some((o) => Math.hypot(q.x - o.x, q.z - o.z) < o.water - 0.6);
  if (q.swim && q.ride) { q.x = p.x; q.z = p.z; q.swim = false; }
  const d = Math.hypot(q.x, q.z);
  if (d > RADIUS) { q.x *= RADIUS / d; q.z *= RADIUS / d; }
  return { p: q, event };
}

// One frame of walking, however long the frame took: the pace eases in and out (vx, vz), and a slow frame is walked in
// short steps, so a slow machine covers the same ground as a quick one and never skips through a wall.
export function walk(p, mx, mz, dt, t = 0) {
  const n = Math.max(1, Math.ceil(dt / 0.05)), h = dt / n, k = 1 - Math.exp(-h * (Math.hypot(mx, mz) > 0.05 ? 14 : 18)); // quick to start, quicker to stop
  let event = null;
  for (let i = 0; i < n; i++) {
    const vx = (p.vx || 0) + (mx - (p.vx || 0)) * k, vz = (p.vz || 0) + (mz - (p.vz || 0)) * k, r = stepPlayer(p, vx, vz, h, t);
    p = { ...r.p, vx, vz }; event ||= r.event;
  }
  return { p, event };
}

export function nearestNpc(p, t) {
  let best = null, bd = TALK_RANGE;
  for (const n of NPCS) {
    const q = npcPos(n, t), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

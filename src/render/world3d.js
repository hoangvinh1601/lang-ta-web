// Everything in the village that stands still: ground, roads, houses with their yards, plants, fields, stalls. Built from
// the lists in game/village.js, so what you see is what you bump into, and joined into a few big meshes per square.
import { THREE, part, tpart, waterMat, ripples } from './models.js';
import { ready, model, sizeOf, gather, piece, portion, Batch } from './kit.js';
import { PROPS, ROADS, RIVER, RADIUS, LAND, PLOT, NATURE, WALLED, FLOORS, SOIL, PATCHES, PLANTED, isFree, distSeg, bedSide, SPOTS, GROUNDS, LANES, GARLANDS } from '../game/village.js';
import { signAt } from '../game/camera.js';
import { GRASS, EARTH, BORDER, SAND, WATER } from './palette.js';
import { festival, nation, garland, wheelStand } from './drift3d.js';
import { FLAGS, WHEELS, KITES } from '../game/drift.js';
import { FURNITURE } from './furniture3d.js';
import { YARD } from '../game/camera.js';

const VN = ['nha-ngoi', 'nha-tranh', 'dinh', 'truong', 'cong-lang', 'gieng', 'sap-cho-0', 'sap-cho-1', 'sap-cho-2', 'sap-cho-3', 'san-khau', 'lo-gom', 'mieu', 'cay-rom', 'chong-tre', 'xich-du', 'gac-chuong', 'hang-rao', 'chua', 'ruong-bac-thang'].map((n) => 'vn/' + n);
const KIT = { dinh: 'vn/dinh', school: 'vn/truong', gate: 'vn/cong-lang', well: 'vn/gieng', stage: 'vn/san-khau', kiln: 'vn/lo-gom', mieu: 'vn/mieu', haystack: 'vn/cay-rom', bench: 'vn/chong-tre', chong: 'vn/chong-tre', swing: 'vn/xich-du', bell: 'vn/gac-chuong', terrace: 'vn/ruong-bac-thang' };
const JOB_SIGN = { plough: 'CÀY RUỘNG', transplant: 'CẤY LÚA', ride: 'CƯỠI TRÂU', paper: 'NHẬN BÁO ĐI GIAO', dance: 'SÂN KHẤU MÚA', catch: 'BẮT CÁ' };
const up = new THREE.Vector3(0, 1, 0), one = (k) => new THREE.Vector3(k, k, k);
export const place = (x, y, z, rot = 0, k = 1, kx = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), one(k).setX(k * kx));
export const at = (P, x, z) => { const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0); return [P.x + x * c + z * s, P.z - x * s + z * c]; }; // a place in a prop's own frame

// The room of a building, as a place of its own (game/door.js): everything but the roof, each outer wall by itself, so
// the ones between you and the camera can be left out. Stands where the building stands; shown alone, in the dark.
const WALLS = ['right', 'left', 'front', 'back'];
export function buildRoom(P, decor = null) { // decor: this one is yours, with what you put in it and nothing else
  const M = model(P.kind === 'house' || P.kind === 'home' ? (P.roof === 'thatch' ? 'vn/nha-tranh' : 'vn/nha-ngoi') : KIT[P.kind]), W = WALLED[P.kind], w = W.w / 2 - 0.3, d = W.d / 2 - 0.3, wall = W.d / 2 - 0.251, floor = FLOORS[P.kind][0][4], low = floor + 0.06, g = new THREE.Group();
  // outside: the porch, whose posts and lanterns would hang in the dark
  const which = (x, y, z, roof) => (roof ? 'roof' : z > W.d / 2 + 0.3 || Math.abs(x) > W.w / 2 + 0.3 ? 'outside' : y < low ? 'floor' : z > d || (y < 2.6 && z > d - W.door && Math.abs(x) < W.door / 2 + 0.25) ? 'front' : z < -wall ? 'back' : x > w ? 'right' : x < -w ? 'left' : z < d ? 'things' : 'floor');
  for (const name of ['floor', ...WALLS, ...(decor ? [] : ['things'])]) { const o = piece(portion(M, (...a) => which(...a) === name), false); o.name = name; o.receiveShadow = false; g.add(o); }
  if (decor?.length) { const all = new THREE.Group(); for (const { item, x, y, z, turn } of decor) { const o = FURNITURE[item](); o.position.set(x, floor + y, z); o.rotation.y = turn; all.add(o); } g.add(piece(gather(all), false)); }
  g.applyMatrix4(place(P.x, 0, P.z, P.rot)); g.userData.walls = WALLS.map((n) => g.getObjectByName(n)); return g;
}

// Seen from outside, behind an open door or a window it is simply dark: the room is shown only to who is in it.
const DIM = { house: 2.9, home: 2.9, dinh: 3.85, school: 3.4 };
export const dim = (kind) => { const W = WALLED[kind], h = DIM[kind], y = FLOORS[kind][0][4]; return gather(part(new THREE.BoxGeometry(W.w - 0.75, h - y, W.d - 0.75), 0x4a3021, 0, (h + y) / 2, 0)); };

// Flat shapes on the ground, as a model for the batch: list of [corner points going round, colour]
function flat(list, y) {
  const M = { p: [], n: [], c: [], sway: [], roof: [], i: [] }, col = new THREE.Color();
  for (const [pts, color, lift = 0] of list) {
    const b = M.p.length / 3; col.set(color); let area = 0; pts.forEach(([x, z], k) => { const [a, c] = pts[(k + 1) % pts.length]; area += x * c - a * z; });
    for (const [x, z] of pts) { M.p.push(x, y + lift, z); M.n.push(0, 1, 0); M.c.push(col.r, col.g, col.b); M.sway.push(0); M.roof.push(0); }
    for (let k = 2; k < pts.length; k++) M.i.push(b, ...(area > 0 ? [b + k, b + k - 1] : [b + k - 1, b + k]));
  }
  return M;
}
const disc = (x, z, r, n = 28) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * 6.2832) * r, z + Math.sin(k / n * 6.2832) * r]);
// a path of beaten earth: a clean edge that wanders a little, round ends, a light border
function road(x1, z1, x2, z2, w, out, i) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(len / 0.8)), fx = (x2 - x1) / len, fz = (z2 - z1) / len;
  const edge = (k, s) => w / 2 + 0.07 * Math.sin(k * 0.8 + s * 2 + i) + 0.05 * Math.sin(k * 0.33 + s + i * 3);
  for (const [more, color, lift] of [[0.2, BORDER, 0], [0, EARTH, 0.012]]) {
    for (let k = 0; k < n; k++) { const q = (j, s) => { const e = (edge(j, s) + more) * s; return [x1 + fx * len * j / n - fz * e, z1 + fz * len * j / n + fx * e]; }; out.push([[q(k, -1), q(k + 1, -1), q(k + 1, 1), q(k, 1)], color, lift]); }
    out.push([disc(x1, z1, w / 2 + more), color, lift], [disc(x2, z2, w / 2 + more), color, lift]);
  }
}

// ---- painted boards: every word in the village is on one picture, so all boards are one thing to draw ----
const words = (() => { let cv, c, x = 8, y = 8, mat; const quads = [];
  return {
    start() { mat = null; cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 2048 }); c = cv.getContext('2d'); x = y = 8; quads.length = 0; },
    add(text, w, h, bg, fg, m, list = quads) { // m: where the board's middle is
      const H = Math.round(1000 * h / w), k = Math.min(1, 100 / H), tw = Math.round(1000 * k), th = Math.round(H * k); if (x + tw > 1016) { x = 8; y += 110; } let size = th * 0.62;
      c.fillStyle = bg; c.fillRect(x, y, tw, th); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${size}px Nunito, system-ui, sans-serif`;
      while (c.measureText(text).width > tw * 0.88) { size *= 0.93; c.font = `800 ${size}px Nunito, system-ui, sans-serif`; } c.fillText(text, x + tw / 2, y + th / 2 + th * 0.03);
      const uv = [(x + 2) / 1024, 1 - (y + 2) / 2048, (x + tw - 2) / 1024, 1 - (y + th - 2) / 2048]; x += tw + 10;
      for (const s of [1, -1]) list.push([[-w / 2 * s, h / 2, 0.075 * s, uv[0], uv[1]], [-w / 2 * s, -h / 2, 0.075 * s, uv[0], uv[3]], [w / 2 * s, -h / 2, 0.075 * s, uv[2], uv[3]], [w / 2 * s, h / 2, 0.075 * s, uv[2], uv[1]]].map(([a, b, d, u, v]) => { const p = new THREE.Vector3(a, b, d).applyMatrix4(m); return [p.x, p.y, p.z, u, v]; }));
    },
    mesh(list = quads) {
      if (!mat) { mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }); mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; } const g = new THREE.BufferGeometry(), all = list.flatMap(([a, b, d, e]) => [a, b, d, a, d, e]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((v) => v.slice(0, 3)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(all.flatMap((v) => v.slice(3)), 2)); const m = new THREE.Mesh(g, mat); m.userData.loose = true; return m;
    },
  }; })();
// A painted wooden board facing +z of the group it hangs in; its words go on the shared picture once it is placed.
export function signBoard(text, w, x, y, z, h = w * 0.25, bg = '#fff3c4', fg = '#7a1d16') {
  const b = part(new THREE.BoxGeometry(w + 0.15, h + 0.15, 0.12), 0x8a5a34, x, y, z); b.userData.words = [text, w, h, bg, fg]; return b;
}
const post = (x, h, z) => part(new THREE.CylinderGeometry(0.06, 0.07, h, 7), 0x8a5a34, x, h / 2, z);
export const signPost = (text, w, y) => { const g = new THREE.Group(); g.add(signBoard(text, w, 0, y, 0), post(0, y - w * 0.125, 0)); return g; }; // the board stands on its post: words on both sides, nothing before them
// What hangs or leans at a stall has something to hang on: two posts on feet, and a bar at each height
const rack = (w, z, ...bars) => { const g = new THREE.Group(); for (const x of [-w / 2, w / 2]) g.add(post(x, Math.max(...bars) + 0.08, z), part(new THREE.BoxGeometry(0.1, 0.08, 0.7), 0x7a4b1f, x, 0.04, z)); for (const y of bars) g.add(part(new THREE.BoxGeometry(w, 0.08, 0.08), 0x7a4b1f, 0, y, z)); return g; };

// ---- small things drawn by code ----
export function duck() { // vịt: white body, yellow beak, its water line at 0
  const d = new THREE.Group(); d.position.y = 0.07;
  const body = part(new THREE.SphereGeometry(0.26, 12, 8), 0xffffff, 0, 0, 0); body.scale.set(0.8, 0.6, 1.2); d.add(body);
  d.add(part(new THREE.SphereGeometry(0.14, 10, 8), 0xffffff, 0, 0.22, 0.26));
  d.add(part(new THREE.ConeGeometry(0.06, 0.16, 6), 0xffb02e, 0, 0.2, 0.42)).children;
  d.children[d.children.length - 1].rotation.x = Math.PI / 2;
  return d;
}
const PROP = {
  sign: (P) => signPost(P.text, 3.2, 2.4),
  'caro-table'() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(1.5, 0.12, 1.1), 'planks', '#b7793f', 0, 0.62, 0));
    for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), 0x7a4b1f, x, 0.3, z));
    g.add(part(new THREE.BoxGeometry(1.1, 0.02, 0.8), 0xfff6dc, 0, 0.69, 0));
    for (let i = 0; i < 6; i++) g.add(part(new THREE.SphereGeometry(0.05, 6, 4), i % 2 ? 0x2f80ed : 0xeb4b3d, -0.3 + i * 0.12, 0.72, (i % 3) * 0.1 - 0.1));
    return g;
  },
  'oaq-board'() { const g = new THREE.Group(); g.add(tpart(new THREE.BoxGeometry(1.8, 0.1, 0.7), 'planks', '#b7793f', 0, 0.1, 0)); for (let i = 0; i < 5; i++) for (const z of [-0.15, 0.15]) g.add(part(new THREE.SphereGeometry(0.05, 6, 4), 0x777777, -0.6 + i * 0.3, 0.18, z)); return g; },
  loa() { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.1, 0.12, 6, 8), 0x8a8a8a, 0, 3, 0)); for (const r of [0.6, -0.6]) { const h = part(new THREE.ConeGeometry(0.35, 0.8, 12, 1, true), 0xdddddd, r * 0.5, 5.8, 0), mouth = part(new THREE.CircleGeometry(0.33, 12), 0x5d6066, 0, -0.36, 0); mouth.rotation.x = Math.PI / 2; h.add(mouth); h.rotation.z = r * 2.2; g.add(h); } return g; },
  stove() { const g = new THREE.Group(); for (const x of [-0.3, 0.3]) g.add(tpart(new THREE.BoxGeometry(0.2, 0.4, 0.5), 'stone', '#a89f90', x, 0.2, 0)); return g; },
  bridge() {
    const g = new THREE.Group(), w = RIVER.x1 - RIVER.x0 + 3;
    g.add(tpart(new THREE.BoxGeometry(w, 0.25, RIVER.bridge * 2), 'planks', '#b7793f', 0, 0.35, 0));
    for (const s of [-1, 1]) { const ramp = tpart(new THREE.BoxGeometry(1.2, 0.12, RIVER.bridge * 2), 'planks', '#a96c33', s * (w / 2 + 0.53), 0.17, 0); ramp.rotation.z = -s * 0.407; g.add(ramp); } // up from the bank
    for (const z of [-RIVER.bridge, RIVER.bridge]) { g.add(part(new THREE.BoxGeometry(w, 0.08, 0.08), 0x8cc63f, 0, 1.1, z)); for (let i = 0; i < 5; i++) g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), 0x8cc63f, -w / 2 + i * (w / 4), 0.7, z)); }
    return g;
  },
  'build-plot'(P) { // fenced bare land; scaffolding while building; your house when done (see setHome)
    const g = new THREE.Group();
    const soil = part(new THREE.BoxGeometry(6, 0.1, 5), 0xa77b4f, 0, 0.05, 0); soil.receiveShadow = true; g.add(soil);
    for (const [x, z, w, d] of [[0, -2.6, 6.2, 0.12], [-3.1, 0, 0.12, 5.2], [3.1, 0, 0.12, 5.2]]) g.add(part(new THREE.BoxGeometry(w, 0.5, d), 0x9b6b3d, x, 0.4, z));
    const scaffold = new THREE.Group();
    for (const [x, z] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]]) scaffold.add(part(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), 0xc9a04a, x, 1.8, z));
    for (const y of [1.2, 2.4, 3.4]) scaffold.add(part(new THREE.BoxGeometry(5, 0.08, 0.08), 0xc9a04a, 0, y, 2));
    g.userData.scaffold = scaffold;
    return g;
  },
  pots() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = part(new THREE.SphereGeometry(0.28 + (i % 2) * 0.08, 12, 10), [0xc4703a, 0x2f6f9e, 0xd9c39a][i % 3], (i % 3) * 0.6 - 0.6, 0.3, Math.floor(i / 3) * 0.6); p.scale.y = 1.3; g.add(p); } for (const [r, h, y, c] of [[0.3, 0.08, 0.04, 0x7a4b1f], [0.07, 0.4, 0.25, 0x8a5a34], [0.4, 0.09, 0.47, 0x9b6b3d], [0.15, 0.24, 0.63, 0xc4703a]]) g.add(part(new THREE.CylinderGeometry(r, r, h, 14), c, 1.5, y, 0)); return g; }, // jars, and the wheel on its foot with a pot begun on it,
  calligraphy() {
    const g = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(2.4, 0.04, 1.4), 0xd94b3d, 0, 0.03, 0));
    g.add(tpart(new THREE.BoxGeometry(1.2, 0.3, 0.6), 'planks', '#b7793f', 0, 0.15, 0), rack(3.1, -0.9, 1.84));
    for (let i = 0; i < 3; i++) g.add(signBoard(['Phúc', 'Lộc', 'Nhẫn'][i], 0.7, -1 + i, 1.1, -0.9, 1.3, '#fff3c4', '#1d1d1d'));
    return g;
  },
  'code-stall'() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(1.6, 0.1, 0.9), 'planks', '#8cc63f', 0, 0.75, 0));
    for (const x of [-0.7, 0.7]) g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6), 0x6a9a2a, x, 0.37, 0));
    g.add(part(new THREE.BoxGeometry(0.7, 0.55, 0.5), 0xe8e0c8, 0, 1.12, -0.1));
    g.add(signBoard('> chạy test… OK', 0.6, 0, 1.15, 0.16, 0.42, '#123d1a', '#7dff8a'));
    g.add(signBoard('CODE TRUYỀN THỐNG', 2.6, 0, 2.2, -0.6), post(-1, 1.86, -0.6), post(1, 1.86, -0.6));
    return g;
  },
  'hat-rack'() { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const h = tpart(new THREE.ConeGeometry(0.45, 0.28, 20), 'straw', '#f3d27a', -1 + (i % 3) * 1, 0.62 + Math.floor(i / 3) * 0.7, 0.06); h.rotation.x = 0.95; g.add(h); } g.add(rack(3.1, -0.12, 0.72, 1.42)); return g; },
  'painting-stall'() { const g = new THREE.Group(); const cols = ['#eb4b3d', '#3fae4f', '#ffd54a']; for (let i = 0; i < 3; i++) g.add(signBoard(['Gà', 'Lợn', 'Chuột'][i], 0.8, -1 + i, 1.2, 0, 1.1, cols[i], '#1d1d1d')); g.add(rack(3.2, 0, 1.84)); return g; },
  boat() { const g = new THREE.Group(); const b = tpart(new THREE.SphereGeometry(1.6, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'planks', '#2f6f9e', 0, 0.6, 0); b.scale.set(0.6, 0.5, 1.6); g.add(b);
    const inside = part(new THREE.LatheGeometry([[1.6, 0], [1.44, 0], [1.34, -0.5], [1.02, -0.9], [0, -1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 14, Math.PI / 2), 0x9a6a3c, 0, 0.6, 0); inside.scale.copy(b.scale); g.add(inside); // an empty half ball has no inside when you look into it
    for (const z of [-1.2, 1.1]) g.add(part(new THREE.BoxGeometry(1.36, 0.06, 0.34), 0xb98352, 0, 0.42, z));
    g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), 0x7a4b1f, 0, 1.6, 0)); return g; },
};

export const readyWorld = () => Promise.all([ready(VN), document.fonts?.load('800 20px Nunito', 'Làng')]); // its models, before buildWorld
export function buildWorld(scene) {
  words.start();
  const big = new Batch(), small = new Batch(24), live = { ducks: [], swings: [], bells: [], gates: [], home: null, rent: null, small: [], tall: [] };
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (list) => list[Math.floor(rnd() * list.length)];
  // whatever is tall or bushy is planted three times, square by square: full where you are, light further off, rough far away (kit: name, name~, name~~)
  const near = new Batch(16), far = new Batch(16), rough = new Batch(48), plant = (n, m) => { // the light one also makes the shadow of both; stones are the same at any distance, low leaves only there from near
    if (!model(n + '~~')) { if (n.startsWith('da-')) big.add(model(n), m); else small.add(model(n), m, 0.5); return; }
    near.add(model(n), m); far.add(model(n + '~') || model(n + '~~'), m, 1); rough.add(model(n + '~~'), m); };
  const put = (n, x, z, rot = 0, k = 1) => plant(n, place(x, 0, z, rot, k));
  const loose = (o, m) => { const quads = []; o.updateMatrixWorld(true); o.traverse((b) => { if (b.userData.words) words.add(...b.userData.words, m.clone().multiply(b.matrixWorld), quads); }); return words.mesh(quads); }; // words that change or go away
  const add = (o, m, into = big) => { o.updateMatrixWorld(true); o.traverse((b) => { if (b.userData.words) words.add(...b.userData.words, m.clone().multiply(b.matrixWorld)); }); into.add(gather(o), m); }; // something drawn by code

  // ground: one calm green with soft wide patches, a sandy shore
  const R = LAND, ring = 30, seg = 72, gp = [0, 0, 0], gc = [], gi = [], a = new THREE.Color(), tint = (x, z) => { const k = Math.sin(x * 0.055 + 1) * Math.cos(z * 0.048) + 0.6 * Math.sin((x + z) * 0.021); a.set(GRASS[0]).lerp(new THREE.Color(k > 0 ? GRASS[2] : GRASS[1]), Math.min(1, Math.abs(k) * 0.75)); gc.push(a.r, a.g, a.b); }; tint(0, 0);
  for (let i = 1; i <= ring; i++) for (let k = 0; k < seg; k++) { const r = R * i / ring, t = k / seg * 6.2832, x = Math.cos(t) * r, z = Math.sin(t) * r; gp.push(x, 0, z); tint(x, z); const q = 1 + (i - 1) * seg + k, q1 = 1 + (i - 1) * seg + (k + 1) % seg; if (i === 1) gi.push(0, q1, q); else gi.push(q - seg, q1 - seg, q, q1 - seg, q1, q); }
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); land.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); land.setIndex(gi); land.computeVertexNormals();
  const ground = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; ground.name = 'land';
  const beach = part(new THREE.CylinderGeometry(R + 3, R + 7, 1, 72), SAND, 0, -0.55, 0, { shadow: false }); beach.name = 'land'; ground.renderOrder = beach.renderOrder = 1; scene.add(ground, beach);

  // roads, and a footpath from every yard to the nearest one
  const ways = [], houses = PROPS.filter((p) => p.kind === 'house');
  ROADS.forEach(([x1, z1, x2, z2, w], i) => road(x1, z1, x2, z2, w, ways, i));
  houses.forEach((P, i) => {
    const [fx, fz] = at(P, 0, PLOT.front - 0.4); let best = null;
    for (const [x1, z1, x2, z2] of ROADS) { const dx = x2 - x1, dz = z2 - z1, k = Math.max(0, Math.min(1, ((fx - x1) * dx + (fz - z1) * dz) / (dx * dx + dz * dz))), px = x1 + dx * k, pz = z1 + dz * k, d = Math.hypot(px - fx, pz - fz); if (!best || d < best.d) best = { px, pz, d }; }
    if (best.d < 26) road(fx, fz, best.px, best.pz, 1.5, ways, i + 9);
  });
  LANES.forEach(([x1, z1, x2, z2, w], i) => road(x1, z1, x2, z2, w, ways, i + 40));
  for (const [x, z, r, paved] of GROUNDS) { ways.push([disc(x, z, r + 0.22, 48), BORDER, 0], [disc(x, z, r, 48), EARTH, 0.012]); if (paved) ways.push([disc(x, z, paved, 40), BORDER, 0.016], [disc(x, z, paved - 0.2, 40), 0xe2b985, 0.02]); }
  { const P = PROPS.find((p) => p.kind === 'school'), box = (w, a, b) => [[-w, a], [w, a], [w, b], [-w, b]].map(([x, z]) => at(P, x, z)); ways.push([box(6.42, 3.4, 11.22), BORDER, 0], [box(6.2, 3.4, 11), 0xe2b985, 0.02]); road(...at(P, 0, 10.5), -24.5, 50.4, 2, ways, 60); } // the school yard
  // water, banks, garden beds, paddies and their crops, all from the one list you walk by (village.js PATCHES)
  for (const p of PATCHES) {
    if (p.c != null) { const h = p.y ?? SOIL[p.kind].y, n = Math.ceil(p.hd / 12), d = 2 * p.hd / n; for (let i = 0; i < n; i++) { const [x, z] = at(p, 0, (i + 0.5) * d - p.hd); big.add(gather(part(new THREE.BoxGeometry(p.hw * 2, h, d), p.c, 0, h / 2, 0)), place(x, 0, z, p.rot)); } } // long ones in lengths, so only what is near is drawn
    if (SOIL[p.kind].water) { if (p.r) pond(p, p.r, p.rim); else { const w = new THREE.Mesh(new THREE.PlaneGeometry(p.hw * 2, p.hd * 2), waterMat(1, [0, p.kind === 'deep' ? -0.25 : -0.15])); w.material.map.repeat.set(1, p.hd / (p.hw + 0.5)); w.rotation.x = -Math.PI / 2; w.position.set(p.x, 0.05, p.z); scene.add(w); if (p.kind === 'deep') shore(p); } }
    if (p.ripe !== undefined) { const strip = (x, z, d) => [[x - p.hw, z - d / 2], [x + p.hw, z - d / 2], [x + p.hw, z + d / 2], [x - p.hw, z + d / 2]], ploughed = p.job === 'plough'; // the paddy you plough is bare earth in furrows
      big.add(flat([[strip(0, 0, p.hd * 2), ploughed ? 0x9a7049 : p.ripe ? 0xd9bd55 : 0x8fcf9a], ...(ploughed ? Array.from({ length: 11 }, (_, k) => [strip(0, 0.575 + k * 0.52 - p.hd, 0.25), 0x83603f, 0.012]) : [])], 0.03), place(p.x, 0, p.z)); }
  }
  for (const [n, x, y, z, rot, k] of PLANTED) small.add(model(n), place(x, y, z, rot, k), 0.5);

  // each house on its plot: brick yard, vegetable bed, hedge of hibiscus round the back, bananas and areca palms behind
  const S = sizeOf(model('rao-dam-but')), hedgeLen = S.hi[0] - S.lo[0] - 0.42;
  houses.forEach((P, i) => {
    big.add(model(P.roof === 'thatch' ? 'vn/nha-tranh' : 'vn/nha-ngoi'), place(P.x, 0, P.z, P.rot));
    const M = place(P.x, 0, P.z, P.rot); big.add(dim(P.kind), M); const tiles = [[[[-3.46, 3.5], [3.46, 3.5], [3.46, 7.16], [-3.46, 7.16]], BORDER, -0.006], [[[-3.3, 3.5], [3.3, 3.5], [3.3, 7], [-3.3, 7]], 0xb9754f]];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) { const x = -3.2 + c * 0.64, z = 3.6 + r * 0.67; tiles.push([[[x + 0.03, z], [x + 0.61, z], [x + 0.61, z + 0.62], [x + 0.03, z + 0.62]], [0xd68f66, 0xdd9a70, 0xcf875f][(r * 7 + c * 3 + i) % 3], 0.012]); }
    big.add(flat(tiles, 0.035), M);
    const hedge = i % 3 === 1 ? 'rao-xanh' : 'rao-dam-but', line = (x1, z1, x2, z2) => { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 2.8)), rot = Math.atan2(-(z2 - z1), x2 - x1); for (let k = 0; k < n; k++) { const [x, z] = at(P, x1 + (x2 - x1) * (k + 0.5) / n, z1 + (z2 - z1) * (k + 0.5) / n); plant(hedge, place(x, 0, z, (P.rot || 0) + rot + (k % 2) * Math.PI, 1, Math.hypot(x2 - x1, z2 - z1) / n / hedgeLen)); } };
    const { hw, back, side } = PLOT; line(-hw, back, hw, back); for (const k of [-1, 1]) { line(k * hw, back, k * hw, side); line(k * hw, side, k * 3.7, side); }
    for (const [kind, x, z, k] of YARD) { const [wx, wz] = at(P, x, z); put(kind === 'cau' ? pick(['cau-1', 'cau-2']) : pick(['chuoi-1', 'chuoi-2']), wx, wz, rnd() * 6.28, k); }
    // a flowering bush across the yard from the vegetable bed
    const s = bedSide(P);
    const [bx, bz] = at(P, -s * 5.2, 3.9); put(pick(['bui-2', 'bui-3']), bx, bz, rnd() * 6, 0.95); const [mx, mz] = at(P, -s * 4.6, 6.4); if (!P.rent) small.add(model('mon'), place(mx, 0, mz, rnd() * 6, 0.8), 0.5);
    if (P.rent) { const [x, z] = at(P, -s * 4.8, 7.3), M = place(x, 0, z, P.rot), sign = (text) => signPost(text, 2.6, 1.5); big.add(gather(sign('')), M); live.rent = { free: loose(sign('CHO THUÊ · 20 XU'), M), yours: loose(sign('NHÀ CỦA BẠN'), M) }; scene.add(...Object.values(live.rent)); }
  });
  let stalls = 0;
  for (const P of PROPS) {
    const M = place(P.x, 0, P.z, P.rot);
    if (['house', 'river', 'field'].includes(P.kind)) continue;
    if (P.kind === 'stall') big.add(model(`vn/sap-cho-${stalls++ % 4}`), M);
    else if (KIT[P.kind]) {
      const K = model(KIT[P.kind]); big.add(K, M); if (WALLED[P.kind]) big.add(dim(P.kind), M);
      for (const k of ['seat', 'bell']) if (K.apart[k]) { const o = piece(model(`${KIT[P.kind]}:${k}`)), hold = new THREE.Group(); hold.applyMatrix4(M.clone().multiply(K.apart[k])); hold.add(o); scene.add(hold); live[k === 'seat' ? 'swings' : 'bells'].push({ P, [k]: o, a: 0, v: 0 }); }
      const T = { school: ['TRƯỜNG LÀNG', 3, 0, 3.72, 3.9], gate: ['LÀNG TA', 2.4, 0, 4.6, 0.72], stage: ['QUAN HỌ', 2.4, 0, 4.25, -2.2] }[P.kind]; if (T) add(signBoard(...T), M);
    } else if (P.kind === 'banyan') put('da', P.x, P.z, P.x);
    else if (P.kind === 'fruit-tree') put('xoai', P.x, P.z, P.x);
    else if (P.kind === 'chua') big.add(model('vn/chua'), M);
    else if (P.kind === 'pond') { for (let i = 0; i < 3; i++) { const o = piece(gather(duck()), false); scene.add(o); live.ducks.push({ o, a: { i, x: P.x, z: P.z, face: i } }); } for (const [x, z] of [[1.6, 2.6], [-3.2, -1.8], [3.3, 0.6], [0.2, -3.4]]) big.add(model('sen'), place(P.x + x, 0.05, P.z + z, x, 1.25)); }
    else if (P.kind === 'yard') { const t = [[disc(P.x, P.z, P.size, 48), BORDER], [disc(P.x, P.z, P.size - 0.28, 48), 0xe9d2a4, 0.006], [disc(P.x, P.z, 3.4, 36), 0xd9b988, 0.012], [disc(P.x, P.z, 3.1, 36), 0xf0dcb2, 0.018]]; big.add(flat(t, 0.036), new THREE.Matrix4()); }
    else if (P.kind === 'fence') { // bamboo fence round the garden, its gate opens as you come near
      const hw = P.w / 2, hd = P.d / 2;
      for (const [x, z, rot, len] of [[0, -hd, 0, P.w], [-hw, 0, Math.PI / 2, P.d], [hw, 0, Math.PI / 2, P.d], [-(hw + 0.9) / 2, hd, 0, hw - 0.9], [(hw + 0.9) / 2, hd, 0, hw - 0.9]]) big.add(model('vn/hang-rao'), place(P.x + x, 0, P.z + z, rot, 1, len / 4));
      const hinge = new THREE.Group(), leaf = piece(model('vn/hang-rao')); hinge.position.set(P.x - 0.9, 0, P.z + hd); leaf.scale.x = 0.45; leaf.position.x = 0.9; hinge.add(leaf); scene.add(hinge); live.gates.push({ x: P.x, z: P.z + hd, hinge, a: 0 });
    } else if (P.kind === 'build-plot') { // bare land; scaffolding while building; your house when done
      const g = PROP[P.kind](P), sign = signPost('ĐẤT XÂY NHÀ · 60 XU', 3.2, 2.2), board = new THREE.Group(); add(g, M); sign.position.z = 4.2; board.add(piece(gather(sign)), loose(sign, new THREE.Matrix4()));
      live.home = { building: piece(gather(g.userData.scaffold)), built: new Batch(Infinity).add(model('vn/nha-ngoi'), new THREE.Matrix4()).add(dim('home'), new THREE.Matrix4()).build()[0], none: board }; live.home.built.matrixAutoUpdate = true; for (const k in live.home) { live.home[k].applyMatrix4(M); scene.add(live.home[k]); }
    } else if (P.kind === 'flag') big.add(nation(), M);
    else if (PROP[P.kind]) add(PROP[P.kind](P), M);
  }
  // where the river meets its banks: a pale shallow strip whose edge wanders, with a thin line of foam
  function shore(p) {
    const step = 1.6, wide = (z, s) => 0.5 + 0.16 * Math.sin(z * 0.9 + s) + 0.1 * Math.sin(z * 0.37 + s * 2);
    for (let z = p.z - p.hd; z < p.z + p.hd; z += 16) { const bits = []; for (let k = 0; k < 10; k++) for (const s of [-1, 1]) { const a = z + k * step, b = a + step, band = (from, to) => [[s * (p.hw - from(a)), a - z], [s * (p.hw - to(a)), a - z], [s * (p.hw - to(b)), b - z], [s * (p.hw - from(b)), b - z]];
      bits.push([band(() => 0, (q) => wide(q, s)), WATER.edge], [band((q) => wide(q, s), (q) => wide(q, s) + 0.09), WATER.foam]); }
      big.add(flat(bits, 0.075), place(p.x, 0, z)); }
  }
  const cloth = festival(); FLAGS.forEach(([x, z], i) => big.add(cloth, place(x, 0, z, (z > 0 ? -1 : 1) * Math.PI / 2 + (i - 1.5) * 0.12))); // blown out from the bridge, never over who walks on it
  function pond(P, r, bank) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(r, 40), waterMat(3, [0.01, 0.006])), g = ripples(r); w.rotation.x = -Math.PI / 2; w.position.set(P.x, 0.06, P.z); g.position.set(P.x, 0.01, P.z); scene.add(w, g);
    big.add(flat([[disc(0, 0, r + bank, 40), SAND]], 0.03), place(P.x, 0, P.z));
    const wide = (k, more) => { const t = k / 40 * 6.2832, q = r - more * (0.42 + 0.1 * Math.sin(k * 1.26) + 0.06 * Math.sin(k * 0.63 + 1)); return [Math.cos(t) * q, Math.sin(t) * q]; }, line = (k) => { const [x, z] = wide(k, 1), f = 1 - 0.08 / Math.hypot(x, z); return [x * f, z * f]; }, bits = [];
    for (let k = 0; k < 40; k++) bits.push([[wide(k, 0), wide(k + 1, 0), wide(k + 1, 1), wide(k, 1)], WATER.edge], [[wide(k, 1), wide(k + 1, 1), line(k + 1), line(k)], WATER.foam]);
    big.add(flat(bits, 0.075), place(P.x, 0, P.z));
    for (let i = 0; i < 16; i++) { const t = i * 0.3927 + (i % 2) * 0.1; put(['da-1', 'da-2', 'da-3'][i % 3], P.x + Math.cos(t) * (r + 0.25), P.z + Math.sin(t) * (r + 0.25), i, 0.22 + (i % 3) * 0.07); }
    for (let i = 0; i < 7; i++) { const t = i * 0.9 + 0.4; put('mon', P.x + Math.cos(t) * (r + bank + 0.3), P.z + Math.sin(t) * (r + bank + 0.3), i, 0.9); }
  }

  for (const p of SPOTS) if (JOB_SIGN[p.kind]) { const [x, z] = signAt(p); add(signPost(JOB_SIGN[p.kind], 2.6, 2.1), place(x, 0, z)); }
  // trees, bushes, rocks and the bamboo ring: the same list the player bumps into
  const KIND = { tron: ['cay-tron', 'cay-tron2'], bui: ['bui-1', 'bui-2', 'bui-3', 'bui-1'], mon: ['mon'], da: ['da-1', 'da-2', 'da-3'], tre: ['tre-xa'] };
  for (const n of NATURE) put(n.look || pick(KIND[n.kind]), n.x, n.z, n.rot, n.scale);
  // grass and flowers grow in little groups, more of them beside hedges and roads
  const clear = (x, z) => isFree(x, z) || (ROADS.every(([x1, z1, x2, z2, w]) => distSeg(x, z, x1, z1, x2, z2) > w / 2 + 0.35) && !PROPS.some((p) => Math.hypot(p.x - x, p.z - z) < (p.kind === 'house' ? 9.2 : p.kind === 'field' ? 34 : (p.r || p.water || p.size || 1) + 1.2)) && !(x > RIVER.x0 - 1.2 && x < RIVER.x1 + 1.2));
  const bare = (x, z) => GROUNDS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.5) || LANES.some(([x1, z1, x2, z2, w]) => distSeg(x, z, x1, z1, x2, z2) < w / 2 + 0.35) || Math.hypot(x + 26.6, z - 40.2) < 7.5;
  for (let i = 0; i < 900; i++) {
    const t = rnd() * 6.283, r = 6 + Math.sqrt(rnd()) * (RADIUS + 4), x = Math.cos(t) * r, z = Math.sin(t) * r; if (!clear(x, z)) continue;
    const kind = pick(['co-1', 'co-1', 'co-2', 'co-1', 'hoa-vang', 'hoa-hong', 'hoa-trang']), m = 4 + Math.floor(rnd() * 5);
    for (let k = 0; k < m; k++) { const w = 0.25 + k * 0.17, t2 = k * 2.4 + i, gx = x + Math.cos(t2) * w, gz = z + Math.sin(t2) * w; if (clear(gx, gz) && !bare(gx, gz)) small.add(model(k ? kind : 'co-1'), place(gx, 0, gz, rnd() * 6.28, 1.0 + rnd() * 0.6), 0.5); }
  }
  for (let i = 0; i < 13; i++) { const f = i / 12, M = flat([[disc(0, 0, 0.42 + (i % 2) * 0.08, 9), 0xbdb3a2]], 0.05); big.add(M, place(6 + f * 13 + Math.sin(i * 1.7) * 0.3, 0, -20 - f * 14, i)); } // stepping stones to the pagoda
  for (const [x, z, turn, long, h] of GARLANDS) big.add(garland(long, h, long * 0.05), place(x, 0, z, turn)); // the one over the main road hangs between the first houses: before a yard it would hang into the picture of its game
  const stand = wheelStand(); for (const [x, z, turn] of WHEELS) add(stand, place(x, 0, z, turn)); for (const K of KITES) add(post(0, 1.15, 0), place(K.x, 0, K.z)); // what holds the paper wheels, and the kites' lines
  // soft hills far away, so the view ends in country
  const hills = new THREE.Group(); for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.2832 + (i % 3) * 0.05, r = 132 + (i % 4) * 6, h = part(new THREE.SphereGeometry(1, 14, 8), i % 2 ? 0x9fcb78 : 0x8bbd6c, Math.cos(t) * r, -2, Math.sin(t) * r); h.scale.set(16 + (i % 5) * 5, 8 + (i % 3) * 4, 12); h.rotation.y = -t; hills.add(h); }
  for (const m of new Batch(Infinity).add(gather(hills), new THREE.Matrix4()).build(false)) { m.name = 'hills'; scene.add(m); }
  big.add(flat(ways, 0.02), new THREE.Matrix4().makeTranslation(1e-3, 0, 0));
  for (const m of big.build()) { m.name = 'big'; scene.add(m); }
  live.tall = rough.build(false).map((m) => { m.name = 'rough'; scene.add(m); return { m, cells: [] }; });
  const light = far.build(), home = ([a, b]) => live.tall.find(({ m }) => m.userData.cell[0] === Math.floor(a / 3) && m.userData.cell[1] === Math.floor(b / 3)); near.build(false).forEach((m, i) => { m.name = 'plants'; light[i].name = 'light'; scene.add(m, light[i]); light[i].onBeforeShadow = () => light[i].geometry.setDrawRange(0, Infinity); light[i].onBeforeRender = () => light[i].geometry.setDrawRange(0, m.visible ? 0 : Infinity); home(m.userData.cell).cells.push([m, light[i]]); });
  live.small = small.build(false); for (const m of live.small) { m.name = 'small'; m.receiveShadow = true; scene.add(m); }
  const signs = words.mesh(); signs.name = 'signs'; scene.add(signs);
  return live;
}

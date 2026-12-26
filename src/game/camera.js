// The third-person camera. It stands behind you, and when a roof, a wall, a tree or a sign comes near its view it goes
// and finds another angle by itself: a little to the side, higher, or closer. Nothing around you ever turns see-through.
// How it stays calm: it looks half a second ahead of your steps, moves on soft springs, stays with an angle that works,
// and gives way at once when you turn the view by hand. Your walking direction is not its business (ui/input.js).
// Pure numbers, tested without a screen; the Godot build reads SOLIDS from village.json and does the same sums.
import { PROPS, NATURE, TREES, trunkAt, WALLED, bedSide, SPOTS, GARLANDS } from './village.js';
import { FLAGS } from './drift.js';

export const VIEW = { d: 8.4, tilt: 0.6, eye: 1.3, fov: 50, near: 0.45 }; // metres back, looking down 34°, height of the look-at point, lens, how close to a solid
export const ROOM = { d: 7, tilt: 0.68 };                                 // in a room (game/door.js): from above, over the walls on your side

// ---- what the camera must mind: convex shapes given by planes [nx, ny, nz, c] (inside: n·p <= c) and upright cylinders
const local = (P, ox, oz) => { const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0); return [P.x + ox * c + oz * s, P.z - ox * s + oz * c, c, s]; };
function planes(P, list) { // planes given in the prop's own frame (x along its front, z out of its door)
  const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0);
  return list.map(([x, y, z, d]) => { const n = Math.hypot(x, y, z), nx = (x * c + z * s) / n, nz = (-x * s + z * c) / n; return [nx, y / n, nz, d / n + nx * P.x + nz * P.z]; });
}
const box = (P, hx, hz, y0, y1, ox = 0, oz = 0) => planes(P, [[1, 0, 0, hx + ox], [-1, 0, 0, hx - ox], [0, 0, 1, hz + oz], [0, 0, -1, hz - oz], [0, 1, 0, y1], [0, -1, 0, -y0]]);
// a gable roof: two sloping slabs, the ridge along x at height h, the edges at z = front / -back, height e, and what the
// walls (wx, wz: half their size) close in below them. Under the eaves there is air, so the camera may stand there.
const roof = (P, hx, wy, h, e, front, back, wx, wz) => { const f = (h - e), slab = (k, len) => planes(P, [[1, 0, 0, hx], [-1, 0, 0, hx], [0, 0, k, len], [0, 0, -k, 0], [0, len, k * f, len * h], [0, -len, -k * f, -len * (h - 0.3)]]);
  return [slab(1, front), slab(-1, back), ...(wx ? [planes(P, [[1, 0, 0, wx], [-1, 0, 0, wx], [0, 0, 1, wz], [0, 0, -1, wz], [0, -1, 0, -wy], [0, front, f, front * h], [0, back, -f, back * h]])] : [])]; };
export const BUILT = { // the kit's own measures (lang-ta-godot/tools/village_kit.py)
  house: (P) => [box(P, 3.0, 2.2, 0, 2.95), ...roof(P, 4.1, 2.9, 5.05, 2.95, 3.75, 3.3, 3, 2.2)],
  dinh: (P) => [box(P, 5.5, 3.5, 0, 3.93), ...roof(P, 7.2, 3.9, 6.7, 4.5, 5.1, 5.1, 5.5, 3.5)],
  school: (P) => [box(P, 6, 2.5, 0, 3.5), ...roof(P, 7.3, 3.4, 5.5, 3.6, 3.8, 3.8, 6, 2.5)],
  gate: (P) => [box(P, 0.7, 0.7, 0, 4.5, -2.6), box(P, 0.7, 0.7, 0, 4.5, 2.6), box(P, 3.8, 1.2, 4.3, 6.1)],
  mieu: (P) => [box(P, 1.1, 1.0, 0, 2.4), ...roof(P, 1.6, 2.4, 3.6, 2.6, 1.5, 1.5, 1.1, 1)],
  stage: (P) => [box(P, 3.3, 0.1, 1, 4.2, 0, -2.45), ...roof(P, 4.1, 4.2, 6.3, 4.6, 3.1, 3.1)],
  bell: (P) => [box(P, 0.5, 0.5, 1.9, 3.2), ...roof(P, 1.5, 3.2, 4.4, 3.45, 1.5, 1.5)],
  chua: (P) => [box(P, 0.8, 0.8, 0, 3), box(P, 2.4, 2.4, 2.9, 5.3), box(P, 0.95, 1.75, 0, 2.4, 0, 4.15), planes(P, [[0, -1, 0, -5.1], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [2 * x, 2.9, 2 * z, 2.9 * 7.3])])],
  stall: (P) => [box(P, 1.7, 1.25, 1.9, 2.35)],
  flag: (P) => [box(P, 0.7, 0.1, 4.9, 5.9, 0.72)],
};
BUILT.home = BUILT.house;
for (const k of ['calligraphy', 'code-stall', 'hat-rack', 'painting-stall']) BUILT[k] = BUILT.stall;
// Upright things: [radius, from, to] of trunk and crown, as the models have them. What is lower than 1.2 m never matters.
const UPRIGHT = {
  tron: (s) => [[0.35, 0, 2.5 * s], [2 * s, 2.5 * s, 5.8 * s]], tre: (s) => [[0.8 * s, 0, 3 * s], [2 * s, 3 * s, 8 * s]],
  banyan: () => [[1.25, 0, 5], [5.2, 5, 11.3]], 'fruit-tree': () => [[0.35, 0, 3.5], [2.05, 3.5, 6.7]], chuoi: (s) => [[1.5 * s, 0.4 * s, 3.3 * s]], cau: (s) => [[0.16, 0, 4.1 * s], [1.3 * s, 4.4 * s, 5.9 * s]],
  haystack: () => [[1.3, 0, 2.8]], kiln: () => [[1.9, 0, 3]], terrace: () => [[8, 0, 4.6]], well: () => [[1.2, 0, 2.6]], loa: () => [[0.15, 0, 6]],
};
const upright = (kind, x, z, s = 1) => UPRIGHT[kind](s).map(([r, y0, y1]) => ({ x, z, r, y0, y1 }));
const board = (P, half, y, ox = 0, oz = 0) => { const [x, z] = local(P, ox, oz); return { x, z, r: half, small: true, h: box(P, half, 0.12, y - 0.55, y + 0.55, ox, oz) }; }; // a board on a post
// What grows on a house's plot, in its own frame: [kind, x, z, size]. The renderer plants the same list.
export const YARD = [['chuoi', -4.9, -3.6, 0.95], ['chuoi', 5.0, -1.2, 0.8], ['cau', -4.9, 0.4, 1], ['cau', 3.9, -4.1, 1.06]];
export const signAt = (s) => { const [a, b] = s.post || [1.4, 0]; return [s.x + a, s.z + b]; };
export const JOBS = ['plough', 'transplant', 'ride', 'paper', 'dance', 'catch']; // places with a signpost

const built = (P, id) => (BUILT[P.kind]?.(P) || []).map((h) => ({ x: P.x, z: P.z, r: ['dinh', 'school', 'chua'].includes(P.kind) ? 9 : 5.6, id, h }));
export const SOLIDS = [ // id: its place in PROPS, for buildings
  ...PROPS.flatMap(built),
  ...PROPS.flatMap((P) => (P.kind === 'sign' ? [board(P, 1.7, 2.4)] : P.kind === 'build-plot' ? [board(P, 1.9, 2.2, 0, 4.2)] : P.rent ? [board(P, 1.3, 1.5, -bedSide(P) * 4.8, 7.3)] : [])),
  ...SPOTS.filter((s) => JOBS.includes(s.kind)).map((s) => { const [x, z] = signAt(s); return board({ x, z }, 1.4, 2.1); }),
  ...FLAGS.map((F) => board(F, 0.6, 2.5, 0.6)), // the cloth on its pole (render/drift3d.js festival)
  ...GARLANDS.flatMap(([x, z, rot, long, h]) => [{ ...board({ x, z, rot }, long / 2, h - 0.5), thin: true }, ...[-1, 1].map((s) => { const [px, pz] = local({ x, z, rot }, s * long / 2, 0); return { x: px, z: pz, r: 0.12, y0: 0, y1: h }; })]), // a line of little flags, mostly air, and what it hangs from
  ...PROPS.filter((P) => UPRIGHT[P.kind]).flatMap((P) => upright(P.kind, P.x, P.z)),
  ...PROPS.filter((P) => P.kind === 'house').flatMap((P) => YARD.flatMap(([kind, x, z, s]) => upright(kind, ...local(P, x, z).slice(0, 2), s))),
  ...NATURE.filter((n) => UPRIGHT[n.kind]).flatMap((n) => upright(n.kind, n.x, n.z, n.scale)),
  ...TREES.filter((t) => t.kind === 'dua').flatMap((t) => [[0.3, 0, 2], [0.3, 2, 4], [0.3, 4, 6.1], [2.3, 6.1, 8.6]].map(([r, y0, y1]) => ({ ...trunkAt(t, (y0 + y1) / 2 * t.k), r: y1 > 7 ? r * t.k : r, y0: y0 * t.k, y1: y1 * t.k }))), // a coconut palm leans: length by length
];
// Thin things (porch posts, areca trunks, poles): you stay visible past them, so they are a reason to look elsewhere, never a wall.
const POSTS = { house: [[-3.2, -1, 1, 3.2], 3.3], home: [[-3.2, -1, 1, 3.2], 3.3], dinh: [[-5.8, -3.48, -1.16, 1.16, 3.48, 5.8], 4.4], school: [[-5.9, -2.9, 0, 2.9, 5.9], 3.6], stage: [[-3.3, 3.3], 2.3, 4.2], stall: [[-1.4, 1.4], [-0.9, 0.9], 2.1] };
const posts = (P, id) => { const [xs, z, y1 = 3.2] = POSTS[P.kind] || [[]]; return xs.flatMap((x) => [z].flat().map((oz) => { const [px, pz] = local(P, x, oz); return { x: px, z: pz, r: 0.14, y0: 0, y1, id }; })); }, known = (S) => { S.id ??= -1; S.thin ??= !S.h && S.r < 0.2; };
SOLIDS.push(...PROPS.flatMap(posts)); SOLIDS.forEach(known);
// Your own house stands (village.js settle): the camera minds it like the others, and the board on the bare plot is gone.
export function raise(P) { const id = PROPS.indexOf(P), mine = [...built(P, id), ...posts(P, id)]; mine.forEach(known); for (let i = SOLIDS.length; i--;) if (SOLIDS[i].small && Math.hypot(SOLIDS[i].x - P.x, SOLIDS[i].z - P.z) < 5) SOLIDS.splice(i, 1); SOLIDS.push(...mine); }

// Where the ray from o (unit direction d) enters the solid, Infinity when it misses. The solid is grown by m, but never past o.
export function hit(S, o, d, m) {
  let t0 = 0, t1 = Infinity;
  if (S.h) {
    for (const [nx, ny, nz, c] of S.h) {
      let s = nx * o.x + ny * o.y + nz * o.z - c; s -= Math.min(m, Math.max(0, s - 0.01));
      const v = nx * d.x + ny * d.y + nz * d.z;
      if (Math.abs(v) < 1e-9) { if (s > 0) return Infinity; continue; }
      const t = -s / v; if (v < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 > t1) return Infinity;
    }
    return t0;
  }
  const x = o.x - S.x, z = o.z - S.z, far = Math.hypot(x, z), r = S.r + Math.min(m, Math.max(0, far - S.r - 0.01));
  const a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, q = b * b - a * (x * x + z * z - r * r);
  if (a > 1e-9) { if (q < 0) return Infinity; const k = Math.sqrt(q); t0 = Math.max(t0, (-b - k) / a); t1 = Math.min(t1, (-b + k) / a); } else if (far > r) return Infinity;
  for (let [s, v] of [[o.y - S.y1, d.y], [S.y0 - o.y, -d.y]]) {
    s -= Math.min(m, Math.max(0, s - 0.01));
    if (Math.abs(v) < 1e-9) { if (s > 0) return Infinity; continue; }
    const t = -s / v; if (v < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
  }
  return t0 <= t1 ? t0 : Infinity;
}
const between = (S, a, b, m) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, n = Math.hypot(x, y, z) || 1; return hit(S, a, { x: x / n, y: y / n, z: z / n }, m) < n; };
const inside = (S, c, m) => (S.h ? S.h.every(([x, y, z, k]) => x * c.x + y * c.y + z * c.z - k < m) : Math.hypot(c.x - S.x, c.z - S.z) < S.r + m && c.y > S.y0 - m && c.y < S.y1 + m);
const BODY = [[1.75, 0], [0.95, 0.38], [0.95, -0.38], [0.2, 0]]; // what must be seen of you: [height, to the side] of hat, both arms, feet
const spot = (p, yaw, tilt, d) => ({ x: p.x - Math.sin(yaw) * Math.cos(tilt) * d, y: p.y + VIEW.eye + Math.sin(tilt) * d, z: p.z - Math.cos(yaw) * Math.cos(tilt) * d });
const within = (p) => SOLIDS.filter((S) => (S.x - p.x) ** 2 + (S.z - p.z) ** 2 < (VIEW.d + S.r + 2) ** 2); // near enough to matter
// Of a clump you stand among only its heart is a wall, as far as you are from it: the camera stays on your side of it.
const among = (list, p) => list.map((S) => { if (!S.y1 || S.thin || p.y + 1 < S.y0 || p.y + 1 > S.y1) return S; const n = Math.hypot(S.x - p.x, S.z - p.z); return n < S.r + 0.1 ? { ...S, r: Math.max(0.1, n - 0.3) } : S; });
// A villager who stands there, from the chest to the hat: what hides you when they are right behind you or right before the lens.
const body = (q) => ({ x: q.x, z: q.z, r: 0.6, y0: q.y + 0.9, y1: q.y + 1.95, small: true });
const nearBy = (p, room) => (room ? [] : among(within(p), p)); // in a room there is nothing but the room
// In a doorway you are seen through it, though the camera's simple house has none: it takes you as standing just in front.
const doorway = (p) => { for (const P of PROPS) { const W = WALLED[P.kind]; if (!W || Math.abs(p.x - P.x) > 7 || Math.abs(p.z - P.z) > 7) continue; const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0), dx = p.x - P.x, dz = p.z - P.z, z = dx * s + dz * c, over = W.d / 2 + 0.32 - z; if (over > 0 && over < W.d && Math.abs(dx * c - dz * s) < W.door / 2 + 0.3) return { x: p.x + s * over, y: p.y, z: p.z + c * over }; } return p; };

// The tilt it likes best here: round a house, on any side of it, a lower one, or half the picture is roof; from lower down you see its walls.
const rest = (p) => { for (const P of PROPS) { const W = WALLED[P.kind]; if (!W || Math.abs(p.x - P.x) > 11 || Math.abs(p.z - P.z) > 11) continue; const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0), dx = p.x - P.x, dz = p.z - P.z, off = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - W.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - W.d / 2)); if (off > 0 && off < 6) return VIEW.tilt - 0.36 * Math.min(1, (6 - off) / 4); } return VIEW.tilt; };

// How bad the view from this angle is. 0: the usual place with nothing near; 10 or more: you are hidden or the camera is in something.
const RAYS = []; // across the picture, for "something large hangs in front": [to the side, up] at the edges and corners
for (const x of [-0.45, -0.25, 0, 0.25, 0.45]) for (const y of [-0.49, -0.3, 0, 0.38]) if (x || y) RAYS.push([x, y]);
const through = (yaw, tilt, a, b) => { // the direction in which the camera sees the point (a, b) of the picture, -0.5 to 0.5 from its middle
  const k = 0.932, sy = Math.sin(yaw), cy = Math.cos(yaw), st = Math.sin(tilt), ct = Math.cos(tilt), x = sy * ct - cy * a * k * 1.78 + sy * st * b * k, y = -st + ct * b * k, z = cy * ct + sy * a * k * 1.78 + cy * st * b * k, n = Math.hypot(x, y, z); return { x: x / n, y: y / n, z: z / n }; };
// How much of the picture is taken by solid things right in front of the lens, 0 to 1
export function crowded(c, p, list = nearBy(p, c.room), far = 4, part = 0.7) {
  let n = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const r = through(c.yaw, c.look, i / 6 - 0.5, j / 6 - 0.5); if (list.some((S) => hit(S, c, r, 0) < Math.min(far, c.real * part))) n++; } return n / 49; }
export function cost(list, p, yaw, tilt, d, base, best = rest(p), post = 1) { // post: what a thin trunk before you counts for, less where you only may get to
  const c = spot(p, yaw, tilt, d), side = { x: Math.cos(yaw), z: -Math.sin(yaw) };
  let hidden = 0, crossed = 0;
  for (const [y, w] of BODY) { const o = { x: p.x + side.x * w, y: p.y + y, z: p.z + side.z * w }; let solid = false; for (const S of list) if (!(S.thin ? crossed > 2 : solid) && between(S, o, c, S.thin ? 0.2 : 0.12)) { if (S.thin) crossed++; else solid = true; } if (solid) hidden++; }
  if (list.some((S) => !S.thin && inside(S, c, VIEW.near))) hidden += 3; // the lens itself is in something, or scrapes along it
  if (hidden) return 9 + hidden + Math.abs(yaw - base) * 0.1 + d * 0.03; // nothing is clear: the least bad, rather close
  let full = 0; // how much of the picture is taken by things nearer than you; a sign, a flag or a villager only when right before the lens
  for (const [a, b] of RAYS) { const r = through(yaw, tilt, a, b); const flat = r.x * r.x + r.z * r.z; let t = Infinity; for (const S of list) { const side = r.x * (S.z - c.z) - r.z * (S.x - c.x); if (side * side > S.r * S.r * flat) continue; const h = hit(S, c, r, 0); if (h < (S.small ? 4 : t)) t = Math.min(t, h); if (t < 4) break; } if (t < d - 0.8) full += (b < 0 ? 0.6 : 1) * (t < 4 ? 4 : 1); } // right under the lens is worst
  let trunk = 0; // a trunk right by the lens looks like a wall (it counts by how wide it looks), worst in the middle of the picture
  for (const S of list) if (S.thin && c.y < S.y1) { const x = S.x - c.x, z = S.z - c.z, n = Math.hypot(x, z), mid = (x * Math.sin(yaw) + z * Math.cos(yaw)) / n; if (n < 4.5 && mid > 0.6) trunk += Math.min(2, 2.4 / n - 0.53) * (mid > 0.88 ? 1.3 : 0.6); }
  return trunk + full * 0.4 + crossed * post + Math.abs(yaw - base) * 0.95 + Math.abs(tilt - best) * 0.9 + (1 - d / VIEW.d) * 0.9;
}
// How much of the others who perform with you is missing: behind a roof, behind you, or past the side of the picture.
const TALL = 1.75, HALF = 0.7; // a head, and half a hat with its room
export function missing(list, cast, p, yaw, tilt, d, wide) {
  const c = spot(p, yaw, tilt, d), edge = Math.tan(VIEW.fov * Math.PI / 360) * wide; let n = 0;
  for (const q of cast) {
    const x = q.x - c.x, z = q.z - c.z, deep = x * Math.sin(yaw) + z * Math.cos(yaw), aside = Math.abs(z * Math.sin(yaw) - x * Math.cos(yaw));
    if (aside < HALF || list.some((S) => !S.thin && between(S, { x: q.x, y: q.y + TALL, z: q.z }, c, 0.1))) n += 0.6;
    n += 3 * Math.max(0, (aside + HALF) / Math.max(1, deep) / edge - 1);
  }
  return n; }
const blocked = (list, c, p) => list.some((S) => !S.thin && between(S, { x: p.x, y: p.y + VIEW.eye, z: p.z }, c, 0.2));
const far = ([o, t, d]) => Math.abs(o) * 0.95 + Math.abs(t - VIEW.tilt) * 0.9 + (1 - d / VIEW.d) * 0.9;
const TURNS = [0, 0.3, -0.3, 0.62, -0.62, 1, -1, 1.45, -1.45, 2.1, -2.1, 2.7, -2.7], POSES = [[0, 1], [0.12, 1], [0, 0.72], [0.12, 0.76], [0.1, 0.5], [-0.3, 0.82], [-0.24, 0.55], [-0.44, 0.42], [-0.36, 0.96]];
export const ANGLES = TURNS.flatMap((t) => POSES.map(([a, k]) => [t, VIEW.tilt + a, VIEW.d * k])).sort((a, b) => far(a) - far(b)); // every angle it may choose from, the usual ones first

const nearest = (o, off) => o + 2 * Math.PI * Math.round((off - o) / (2 * Math.PI)); // the same angle, by the short way round from where it is
// a spring without overshoot: v is its speed, kept in s[k + 'V']
function spring(s, k, to, time, top, dt) {
  const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), most = top * time, off = Math.max(-most, Math.min(most, s[k] - to)), v = s[k + 'V'] || 0, q = (v + w * off) * dt;
  s[k + 'V'] = (v - w * q) * e; s[k] = s[k] - off + (off + q) * e;
}

// One step of the camera. c keeps its own state between calls; p: the player's feet {x, y, z}, speed {x, z} and, climbing, y; yaw: the
// direction you chose; held: seconds since you last turned the view by hand. Afterwards c holds the camera's place (x, y, z),
// what it looks at (tx, ty, tz) and its real direction (yaw). room: the building whose room you are in, if any; coming in or
// out it starts afresh, in the dark. people: who stands still about you, cast: who performs with you, where their feet are; wide: the window's width by its height.
export function follow(c, p, yaw, dt, { vel = { x: 0, z: 0 }, held = 9, room = null, people = [], cast = null, wide = 1.78 } = {}) {
  const first = c.d === undefined || c.room !== room; c.room = room;
  if (first) Object.assign(c, { x: undefined, last: undefined, offV: 0, tiltV: 0, dV: 0, rush: 0, look: undefined, off: 0, tilt: VIEW.tilt, d: VIEW.d, real: VIEW.d, aim: [0, room ? ROOM.tilt : rest(doorway(p)), VIEW.d], score: 0, like: rest(doorway(p)), moved: false, since: 0, sweep: 0, best: null, up: p.y, side: 0, sideFor: 9 });
  c.up += (p.y - c.up) * Math.min(1, dt * 8); // a step up onto a floor is not a jump
  const here = { x: p.x, y: c.up, z: p.z }, at = c.at = c.room ? here : doorway(here), all = c.room ? [] : within(at).concat(people.map(body)), list = among(all, at); c.look ??= VIEW.tilt;
  if (c.room) { c.aim = [0, ROOM.tilt, ROOM.d]; c.best = null; c.sweep = 0; c.score = 0; } else {
    // where you will be in 0.6 and 1.2 seconds; standing still, where you would get to by setting off. Not through a wall.
    const go = Math.hypot(vel.x, vel.y || 0, vel.z) > 0.5 ? vel : { x: Math.sin(yaw) * 1.6, z: Math.cos(yaw) * 1.6 }, chest = { x: at.x, y: at.y + 1, z: at.z };
    const soon = [0.6, 1.2].map((t) => doorway({ x: at.x + go.x * t, y: at.y + (vel.y || 0) * t, z: at.z + go.z * t })).filter((q) => !list.some((S) => !S.thin && between(S, chest, { x: q.x, y: at.y + 1, z: q.z }, 0.25))).map((q) => [q, among(all, q)]); c.since += dt; c.sideFor += dt;
    const then = (k) => ({ x: at.x + vel.x * k * 0.8, y: at.y, z: at.z + vel.z * k * 0.8 }); // where you are when that much of a swing is done
    const best = rest(at); if (Math.abs(best - c.like) > 0.1) { c.like = best; c.moved = true; } // beside a house, or away from it again: the angle of before has no claim here
    const judge = ([o, t, d], limit = Infinity) => { // limit: the best so far; what cannot beat it is not worked out. Starting afresh there is no way to go and nothing to pass
      const turn = Math.abs(nearest(o, c.aim[0]) - c.aim[0]), move = first ? 0 : turn * 0.22 + (turn > 0.7 ? 0.2 : 0) + (o * c.side < 0 ? (c.sideFor < 2.5 ? 1 : 0.3) : 0) + Math.abs(t - c.aim[1]) * 0.15, least = move + Math.abs(o) * 0.95 + Math.abs(t - best) * 0.9 + (1 - d / VIEW.d) * 0.9; if (least >= limit) return least;
      const now = cost(list, at, yaw + o, t, d, yaw, best) + (cast ? missing(list, cast, at, yaw + o, t, d, wide) : 0); if (now > 9) return now + 3; if (now + move >= limit) return now + move;
      let next = now; for (const [q, near] of soon) next = Math.max(next, cost(near, q, yaw + o, t, d, yaw, best, 0.4)); if (next > 9) return next; // it would be lost in a moment: time to go before that happens
      const way = first || o === c.aim[0] ? 0 : [0.35, 0.7].reduce((n, k) => n + (blocked(list, spot(then(k), yaw + c.off + (nearest(o, c.off) - c.off) * k, c.tilt + (t - c.tilt) * Math.min(1, k * 1.8), Math.max(2.5, c.d + (d - c.d) * k)), then(k)) ? 0.6 : 0), 0); // on the way there, while you walk on, it would run into something
      const to = spot(at, yaw + o, t, d), ex = to.x - c.x, ez = to.z - c.z, e2 = ex * ex + ez * ez; let brush = 0; // and it does not pass through a trunk to get there
      if (!first && e2 > 0.3) for (const S of list) if (S.thin) { const k = Math.max(0, Math.min(1, ((S.x - c.x) * ex + (S.z - c.z) * ez) / e2)); if (Math.hypot(c.x + ex * k - S.x, c.z + ez * k - S.z) < 0.6) brush = 0.8; }
      return next + way + brush + move; };
    const turn = Math.abs(yaw - (c.last ?? yaw)) > 1e-4, hand = turn || held < (c.score >= 10 ? 0.25 : 0.9); c.last = yaw;
    if (hand) { c.off = nearest(c.off, 0) * Math.exp(-dt * 5); c.aim = [0, c.aim[1], c.aim[2]]; c.best = null; c.sweep = 0; } // your hand on the view: no swinging of its own, only closer or higher
    const n = first ? ANGLES.length : c.score >= 10 ? 26 : 13; // a few angles a frame: the whole round takes an eighth of a second, half that when you are hidden
    if (c.sweep === 0) { c.best = null; c.score = judge(c.aim); }
    for (let i = 0; i < n && c.sweep < ANGLES.length; i++, c.sweep++) {
      const A = ANGLES[c.sweep]; if (hand && A[0]) continue;
      const k = judge(A, c.best?.[0]); if (!c.best || k < c.best[0]) c.best = [k, A];
    }
    if (c.sweep >= ANGLES.length) { // round done: change only for something clearly better, and not twice in a moment unless you are hidden
      if (c.best && (first ? c.best[0] < c.score : c.score >= 10 ? c.best[0] < 9 || (c.best[0] < c.score - 1.5 && c.since > 0.7) : c.best[0] < c.score - (c.moved ? 0.04 : 0.16) && c.since > 0.8)) { c.aim = c.best[1]; c.since = 0; const side = Math.sign(c.aim[0]); if (side && side !== c.side) { c.side = side; c.sideFor = 0; } }
      c.sweep = 0; if (!hand && c.since > 0.8) c.moved = false;
    }
  }
  if (c.score >= 10 || c.close) c.rush = 0.6; else c.rush = Math.max(0, (c.rush || 0) - dt);
  const hurry = c.rush ? 0.26 : 0.55;
  if (first) { c.off = c.aim[0]; c.tilt = c.aim[1]; c.d = c.aim[2]; } else { spring(c, 'off', nearest(c.aim[0], c.off), hurry, c.rush ? 4 : 2.2, dt); spring(c, 'tilt', c.aim[1], hurry * 0.6, c.rush ? 3 : 1.2, dt); spring(c, 'd', c.aim[2], hurry, 9, dt); }
  c.yaw = yaw + c.off;
  // the promise: whatever the springs do, the camera is on your side of everything
  const to = spot(at, c.yaw, c.tilt, 1), o = { x: at.x, y: at.y + VIEW.eye, z: at.z }, dir = { x: to.x - o.x, y: to.y - o.y, z: to.z - o.z };
  let free = Infinity; for (const S of list) if (!S.thin && !S.small) free = Math.min(free, hit(S, o, dir, 0.2));
  const most = Math.max(0.2, Math.min(c.d, free - 0.1)); c.real = most < c.real || first ? most : Math.min(most, c.real + dt * (2 + (most - c.real) * 4));
  Object.assign(c, spot(at, c.yaw, c.tilt, c.real)); c.close = c.real < 1.9; // you turned your back to a wall: no room behind you, so you look out past your own head (it is not drawn) until your hand lets go and a better angle is found
  const ahead = c.room ? 0 : 2.6 * (c.real / VIEW.d); // you stand a little below the middle, with more of the way ahead
  const lx = at.x + Math.sin(c.yaw) * ahead, ly = at.y + VIEW.eye + (c.room ? -0.15 : 0.25), lz = at.z + Math.cos(c.yaw) * ahead; c.look = Math.atan2(c.y - ly, Math.hypot(lx - c.x, lz - c.z)); // look: how far down the picture really points
  c.tx = lx; c.ty = ly; c.tz = lz;
  return c;
}
// Which walls of the room stand between you and the camera, and are left out: [right, left, front with the porch, back]
export function openWalls(c) { const r = c.room.rot || 0, dx = -Math.sin(c.yaw), dz = -Math.cos(c.yaw), x = dx * Math.cos(r) - dz * Math.sin(r), z = dx * Math.sin(r) + dz * Math.cos(r); return [x > 0.3, x < -0.3, z > 0.3, z < -0.3]; }
// Are you in plain view: straight lines from hat, body and feet to the camera, free of everything
export const sees = (c, q) => { const p = c.room ? q : doorway(q), list = nearBy(p, c.room); return BODY.every(([y]) => list.every((S) => S.thin || !between(S, { x: p.x, y: p.y + y, z: p.z }, c, 0))); };

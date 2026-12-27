// The third-person camera. It keeps your angle and never leaves the player hidden: past a roof edge or a tree it
// tilts a little lower or higher; and whatever else stands between you and the
// camera (a building, a tree, a bamboo clump, a rock, a signboard) turns, whole, to a light veil until it is out of the way.
// Nothing is ever cut open: a thing fades from its root to its last leaf, or not at all.
// Pure numbers, tested without a screen; the Godot build reads SOLIDS from village.json and does the same sums.
import { PROPS, NATURE, WALLED, insideOf } from './village.js';
import { SPOTS } from './life.js';

export const VIEW = { d: 9.7, pitch: 0.506, eye: 1.45, near: 0.35 }; // metres back, tilt (29°), height of the look-at point, how close to a solid
const ROOM = { d: 6.2, tilt: 0.99 };                                   // indoors: from above, with the roof lifted off
const TILTS = [0.506, 0.4, 0.29, 0.17, 0.62, 0.74, 0.87, 1.05];
const FEET = 0.3, WAIST = 0.75;                                         // the lowest part of the player that must show past a building; past a bush
const VEIL = 0.75;                                                     // how much of a building in the way disappears: three pixels in every four

// ---- what the camera must mind: convex shapes given by planes [nx, ny, nz, c] (inside: n·p <= c) and upright cylinders
const local = (P, ox, oz) => { const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0); return [P.x + ox * c + oz * s, P.z - ox * s + oz * c, c, s]; };
function planes(P, list) { // planes given in the prop's own frame (x along its front, z out of its door)
  const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0);
  return list.map(([x, y, z, d]) => { const n = Math.hypot(x, y, z), nx = (x * c + z * s) / n, nz = (-x * s + z * c) / n; return [nx, y / n, nz, d / n + nx * P.x + nz * P.z]; });
}
const box = (P, hx, hz, y0, y1, ox = 0, oz = 0) => planes(P, [[1, 0, 0, hx + ox], [-1, 0, 0, hx - ox], [0, 0, 1, hz + oz], [0, 0, -1, hz - oz], [0, 1, 0, y1], [0, -1, 0, -y0]]);
// a gable roof: the ridge runs along x at height h; its edges are at z = front / -back, height e
const roof = (P, hx, y0, h, e, front, back) => planes(P, [[1, 0, 0, hx], [-1, 0, 0, hx], [0, -1, 0, -y0], [0, front, h - e, front * h], [0, back, -(h - e), back * h]]);
export const BUILT = { // the kit's own measures (lang-ta-godot/tools/village_kit.py)
  house: (P) => [box(P, 3.0, 2.2, 0, 2.95), roof(P, 4.1, 2.55, 5.05, 2.95, 3.75, 3.3)],
  dinh: (P) => [box(P, 5.5, 3.5, 0, 3.93), roof(P, 7.2, 3.7, 6.7, 4.5, 5.1, 5.1)],
  school: (P) => [box(P, 6, 2.5, 0, 3.5), roof(P, 7.3, 3.3, 5.5, 3.6, 3.8, 3.8)],
  gate: (P) => [box(P, 0.7, 0.7, 0, 4.5, -2.6), box(P, 0.7, 0.7, 0, 4.5, 2.6), box(P, 3.8, 1.2, 4.3, 6.1)],
  mieu: (P) => [box(P, 1.1, 1.0, 0, 2.4), roof(P, 1.6, 2.3, 3.6, 2.6, 1.5, 1.5)],
  stage: (P) => [box(P, 3.5, 2.5, 0, 1), box(P, 3.3, 0.1, 1, 4.2, 0, -2.45), roof(P, 4.1, 4.2, 6.3, 4.6, 3.1, 3.1)],
  bell: (P) => [roof(P, 1.5, 3.2, 4.4, 3.45, 1.5, 1.5)],
  stall: (P) => [box(P, 1.7, 1.25, 1.9, 2.35)],
};
for (const k of ['calligraphy', 'code-stall', 'hat-rack', 'painting-stall']) BUILT[k] = BUILT.stall;
// Trees, rocks, haystacks…: [radius, from, to] of trunk, crown or whole, as the models have them. Each fades as one thing.
const LEAFY = {
  palm: (s) => [[0.4 * s, 0, 3 * s], [2.2 * s, 3 * s, 6.8 * s]], bush: (s) => [[1.05 * s, 0, 1.8 * s]], bamboo: (s) => [[1.4 * s, 0, 8.4 * s]],
  banyan: () => [[1.2, 0, 5], [4, 5, 11]], 'fruit-tree': () => [[0.6, 0, 2], [2, 2, 5.6]], banana: () => [[0.25, 0, 1.6], [1.5, 1.6, 2.9]],
  rock: (s) => [[1.1 * s, 0, 1.5 * s]], haystack: () => [[1.3, 0, 2.8]], kiln: () => [[1.9, 0, 3]], chua: () => [[1.2, 0, 2.6], [3.4, 2.6, 9.3]], terrace: () => [[8, 0, 4.6]],
};
export const TREES = []; // every one of them and every sign: where it stands
const leafy = (kind, x, z, s = 1) => { const tree = TREES.push({ kind, x, z }) - 1; return LEAFY[kind](s).map(([r, y0, y1]) => ({ x, z, r, id: -1, tree, y0, y1 })); };
const board = (P, half, y, ox = 0, oz = 0) => { // a board on a post
  const [x, z] = local(P, ox, oz), tree = TREES.push({ kind: 'sign', x, z }) - 1;
  return [{ x, z, r: half, id: -1, tree, h: box(P, half, 0.12, y - 0.55, y + 0.55, ox, oz) }, { x, z, r: 0.12, id: -1, tree, y0: 0, y1: y }];
};
const signs = { house: (P) => (P.rent ? board(P, 1.8, 2.2, 0, 5.2) : []), 'build-plot': (P) => board(P, 1.9, 2.2, 0, 4.2), sign: (P) => board(P, 1.7, 2.4) };
export const JOBS = ['plough', 'transplant', 'ride', 'paper', 'dance', 'catch']; // places with a signpost

export const SOLIDS = [ // id = place in PROPS, a building that can turn to a veil; tree = place in TREES
  ...PROPS.flatMap((P, id) => (BUILT[P.kind]?.(P) || []).map((h) => ({ x: P.x, z: P.z, r: P.kind === 'dinh' || P.kind === 'school' ? 9 : 5.6, id, h }))),
  ...PROPS.flatMap((P) => signs[P.kind]?.(P) || []),
  ...SPOTS.filter((s) => JOBS.includes(s.kind)).flatMap((s) => board(s, 1.4, 2.1, 1.4)),
  ...PROPS.filter((P) => LEAFY[P.kind]).flatMap((P) => leafy(P.kind, P.x, P.z)),
  ...PROPS.filter((P) => P.kind === 'house').flatMap((P) => leafy('banana', ...local(P, -4.4, -1.6).slice(0, 2))),
  ...NATURE.flatMap((n) => leafy(n.kind, n.x, n.z, n.scale)),
];
// the ground each building covers, eaves and porch included, for the veil: [half width, front, back, floor];
// w, front, back: where the walls begin, from its middle
export const COVER = { house: [4.2, 3.9, 3.4, 0.36], dinh: [7.4, 5.3, 5.3, 0.74], school: [7.4, 3.9, 3.9, 0.51], gate: [3.9, 1.3, 1.3, 0.02], mieu: [1.7, 1.6, 1.6, 0.02], stage: [4.2, 3.2, 3.2, 1.02], bell: [1.6, 1.6, 1.6, 0.31] };
export const cover = (P) => { const [hx, f, b, y] = COVER[P.kind] || [1.8, 1.4, 1.3, 0.02], m = (f - b) / 2, [x, z, c, s] = local(P, 0, m), W = WALLED[P.kind]; return { x, z, c, s, hx, hz: (f + b) / 2, y, w: W ? W.w / 2 - 0.3 : hx, front: W ? W.d / 2 - 0.3 - m : f - m, back: W ? W.d / 2 - 0.3 + m : b + m }; };

// Where the ray from o (unit direction d) enters the solid, Infinity when it misses.
// The solid is grown by m, but never past o.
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
  for (const [s, v] of [[o.y - S.y1 - m, d.y], [S.y0 - m - o.y, -d.y]]) {
    if (Math.abs(v) < 1e-9) { if (s > 0) return Infinity; continue; }
    const t = -s / v; if (v < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
  }
  return t0 <= t1 ? t0 : Infinity;
}
const near = (o) => SOLIDS.filter((S) => (S.x - o.x) ** 2 + (S.z - o.z) ** 2 < (VIEW.d + S.r + 1) ** 2);
const ray = (yaw, tilt) => ({ x: -Math.sin(yaw) * Math.cos(tilt), y: Math.sin(tilt), z: -Math.cos(yaw) * Math.cos(tilt) });
// only what the camera could meet when it looks from this side
const behind = (list, o, yaw) => { const bx = -Math.sin(yaw), bz = -Math.cos(yaw); return list.filter((S) => { const x = S.x - o.x, z = S.z - o.z; return Math.abs(x * bz - z * bx) < S.r + VIEW.near && x * bx + z * bz > -S.r - VIEW.near; }); };
// is S between the camera (len along d from the head o) and the player: the head, or the body at height low
function blocks(S, o, d, len, m, low) {
  if (hit(S, o, d, m) < len + 0.3) return true;
  const y = VIEW.eye - low, n = Math.hypot(d.x * len, d.y * len + y, d.z * len);
  return hit(S, { x: o.x, y: o.y - y, z: o.z }, { x: d.x * len / n, y: (d.y * len + y) / n, z: d.z * len / n }, m) < n + 0.3;
}
const inside = (S, c, m) => S.h.every(([x, y, z, k]) => x * c.x + y * c.y + z * c.z < k + m); // the camera is in it, or that close: a roof would fill the picture
// How much of a tree or sign should go, seen from c: all of it when the camera is in it; most of it when it hides you,
// or when its crown hangs large in the picture in front of you (was: it has begun to fade; it then stays a little longer).
function thinned(S, c, o, d, was) {
  const dx = c.x - S.x, dz = c.z - S.z, far = Math.hypot(dx, dz);
  if (S.h ? inside(S, c, 0.5) : far < S.r + 0.6 && c.y > S.y0 - 0.6 && c.y < S.y1 + 0.6) return 1;
  if (blocks(S, o, d, c.d, was ? 0.5 : 0.25, WAIST)) return VEIL;
  if (S.h || S.r < 0.9) return 0;
  const y = Math.max(S.y0, Math.min(S.y1, c.y)) - c.y, n = Math.hypot(far, y); // to the nearest point of its axis
  // the nearer, the further to the side it still counts
  return S.r / n > (was ? 0.27 : 0.32) && n < c.d && Math.acos((dx * d.x - y * d.y + dz * d.z) / n) - Math.asin(Math.min(1, S.r / n)) < 0.25 + 0.7 * S.r / n + (was ? 0.1 : 0) ? VEIL : 0;
}

// The best tilt for a player looked at from behind (yaw): the usual one when no building is in the way.
export function choose(list, o, yaw, was = VIEW.pitch) {
  const side = behind(list, o, yaw).filter((S) => S.id >= 0); let best = null;
  for (const tilt of TILTS) {
    const d = ray(yaw, tilt), veiled = side.some((S) => blocks(S, o, d, VIEW.d, VIEW.near, FEET)), off = tilt - VIEW.pitch;
    const cost = (veiled ? 0.5 : 0) + (off < 0 ? -off * 0.75 : off * 0.95) + Math.abs(tilt - was) * 0.2;
    if (!best || cost < best.cost - 1e-6) best = { tilt, cost };
    if (tilt === VIEW.pitch && !veiled) break;
  }
  return best.tilt;
}

const SOLID = { roof: 0, body: 0, right: 0, left: 0, front: 0, back: 0 }; // body: what stands inside; right … back: the walls and what is beyond them (porch)
// One step of the camera. c keeps its own state between calls; p: the player's feet {x, y, z}. Afterwards c holds the
// camera's place (x, y, z), what it looks at (tx, ty, tz), and c.veils: Map(prop -> how far each part
// is gone, 0 solid … 1), parts as in SOLID, and c.thin: Map(place in TREES -> the same for the whole tree or sign).
export function follow(c, p, yaw, dt) {
  const o = { x: p.x, y: p.y + VIEW.eye, z: p.z }, list = near(o), room = insideOf(p.x, p.z), first = c.d === undefined;
  if (first) Object.assign(c, { d: VIEW.d, tilt: VIEW.pitch, aim: VIEW.pitch, room: 0, veils: new Map(), thin: new Map() });
  const ease = (rate) => (first ? 1 : 1 - Math.exp(-dt * rate));
  c.aim = room ? ROOM.tilt : choose(list, o, yaw, c.aim); c.tilt += (c.aim - c.tilt) * ease(5); c.room += ((room ? 1 : 0) - c.room) * ease(6);
  c.d += ((room ? ROOM.d : VIEW.d) - c.d) * ease(room ? 12 : 3);
  const d = ray(yaw, c.tilt);
  c.x = o.x + d.x * c.d; c.y = o.y + d.y * c.d; c.z = o.z + d.z * c.d;
  const ahead = 2.5 * (1 - c.room) * (c.d / VIEW.d);
  c.tx = p.x + Math.sin(yaw) * ahead; c.ty = p.y + 1.2 - 0.3 * c.room; c.tz = p.z + Math.cos(yaw) * ahead;
  const want = new Map();
  if (room) { // the roof lifts off, and the walls on the camera's side turn to a veil
    const r = room.rot || 0, x = d.x * Math.cos(r) - d.z * Math.sin(r), z = d.x * Math.sin(r) + d.z * Math.cos(r), k = 0.35 * Math.hypot(x, z);
    want.set(room, { roof: 1, body: 0, right: x > k ? VEIL : 0, left: x < -k ? VEIL : 0, front: z > k ? VEIL : 0, back: z < -k ? VEIL : 0 });
  }
  for (const S of list) if (S.id >= 0 && PROPS[S.id] !== room && (blocks(S, o, d, c.d, 0.35, FEET) || inside(S, c, c.veils.has(PROPS[S.id]) ? 1.6 : 1.2))) want.set(PROPS[S.id], { roof: VEIL, body: VEIL, right: VEIL, left: VEIL, front: VEIL, back: VEIL });
  for (const P of want.keys()) if (!c.veils.has(P)) c.veils.set(P, { ...SOLID });
  for (const [P, v] of c.veils) {
    const w = want.get(P) || SOLID, k = ease(9);
    for (const i in SOLID) { v[i] += (w[i] - v[i]) * k; if (Math.abs(w[i] - v[i]) < 0.02) v[i] = w[i]; }
    if (!want.has(P) && !v.roof && !v.body) c.veils.delete(P);
  }
  const go = new Map();
  for (const S of list) if (S.tree !== undefined) { const k = thinned(S, c, o, d, c.thin.has(S.tree)); if (k > (go.get(S.tree) || 0)) go.set(S.tree, k); }
  for (const i of go.keys()) if (!c.thin.has(i)) c.thin.set(i, 0);
  for (const [i, was] of c.thin) { const to = go.get(i) || 0, v = was + (to - was) * ease(9); if (!to && v < 0.02) c.thin.delete(i); else c.thin.set(i, Math.abs(to - v) < 0.02 ? to : v); }
  return c;
}
// Is the player in plain view: are the straight lines from head and feet to the camera free of everything still solid?
// (Legs behind a stone or a bush are fine; behind a roof they are not.)
export function sees(c, p) {
  const room = insideOf(p.x, p.z);
  return [VIEW.eye, FEET].every((y) => {
    const o = { x: p.x, y: p.y + y, z: p.z }, len = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z), d = { x: (c.x - o.x) / len, y: (c.y - o.y) / len, z: (c.z - o.z) / len };
    if (room) { // each wall on the way out: passed above it, or it is a veil
      const W = WALLED[room.kind], v = c.veils.get(room) || SOLID, r = room.rot || 0, cs = Math.cos(r), sn = Math.sin(r), x = (o.x - room.x) * cs - (o.z - room.z) * sn, z = (o.x - room.x) * sn + (o.z - room.z) * cs, dx = d.x * cs - d.z * sn, dz = d.x * sn + d.z * cs;
      for (const [q, e, half, side] of [[x, dx, W.w / 2, 'right'], [-x, -dx, W.w / 2, 'left'], [z, dz, W.d / 2, 'front'], [-z, -dz, W.d / 2, 'back']]) if (e > 1e-6 && o.y + d.y * (half - q) / e < 2.95 && v[side] < 0.5) return false;
      if (v.roof < 0.5) return false;
    }
    return SOLIDS.every((S) => (room && PROPS[S.id] === room) || (S.id < 0 && y === FEET) || hit(S, o, d, 0) > len - 0.05 || (c.thin.get(S.tree) || 0) > 0.5 || (S.id >= 0 && (c.veils.get(PROPS[S.id])?.roof || 0) > 0.5));
  });
}

// Đối kháng arena: the board lies on the ground, items are scattered around it.
// Players walk, pick up an item of their colour, stand on a cell and place it.
import { createMatch, placePiece, tickTurn, player } from '../core/match.js';
import { ITEMS } from '../core/modes.js';
import { makeRng } from '../core/rng.js';
import { botInput } from './bots.js';

export const MARGIN = 5;     // grass ring around the board where items spawn
export const SPEED = 4;      // cells per second
export const PICK_RANGE = 0.7;
export const BODY = 0.45;    // a player's radius: players and the other team's items are solid
export const SHOVE = { range: 1.3, push: 7, stun: 0.6, cooldown: 2 }; // team play: shove an opponent, they drop what they hold

export function createArena(config, humans, seed = 1) {
  const match = createMatch(config, humans);
  const n = match.n, rng = makeRng(seed);
  const a = { match, rng, bodies: {}, items: [], nextItem: 1, plan: { 1: -1, 2: -1 }, events: [] };
  const side = { 1: 0, 2: 0 };
  for (const p of match.players) {
    const k = side[p.team]++;
    a.bodies[p.id] = { x: n / 2 + (k - (config.teamSize - 1) / 2) * 1.5, z: p.team === 1 ? n + 2 : -2, carry: null, face: p.team === 1 ? Math.PI : 0 };
  }
  const perTeam = config.teamSize * 2 + 1;
  for (const team of [1, 2]) for (let k = 0; k < perTeam; k++) spawnItem(a, team);
  return a;
}

// What stands round the field, out of the way of players and of the camera behind them: [model of the village, x, z, turn, size].
// Both builds dress the yard from this list; dinh-toi is the dark inside of the đình, seen through its door.
export function around(n) {
  const c = n / 2, r = (c + MARGIN) * Math.SQRT2 + 9, ring = (count, off, far, names, size) => Array.from({ length: count }, (_, i) => { const a = (i + off) / count * Math.PI * 2; return [names[i % names.length], c + Math.cos(a) * (r + far), c + Math.sin(a) * (r + far), a * 5, size - (i % 3) * 0.08]; });
  const back = -MARGIN - 14; // the đình looks at the board over the far side of the field; the camera of who plays from there stands before it
  return [['vn/dinh', c, back, 0, 1], ['dinh-toi', c, back, 0, 1], ['vn/cay-rom', -MARGIN - 4, n + 1, 0, 1], ['vn/cay-rom', n + MARGIN + 4, 2, 0, 0.9],
    ...[...ring(16, 0.5, 0, ['tre-xa', 'dua-1', 'cay-tron', 'dua-2'], 1), ...ring(24, 0, -2.4, ['bui-1', 'mon', 'bui-2', 'da-1'], 1.1)].filter(([, x, z]) => Math.abs(x - c) > 10 || z > 0),
    ...ring(44, 0.3, -6, ['co-1', 'hoa-vang', 'co-2', 'hoa-trang', 'hoa-hong'], 1.2)];
}

export const fieldMin = () => -MARGIN;
export const fieldMax = (a) => a.match.n + MARGIN;

function spawnItem(a, team) {
  const n = a.match.n, lo = -MARGIN + 0.5, span = n + 2 * MARGIN - 1;
  let x, z;
  do { x = lo + a.rng() * span; z = lo + a.rng() * span; } while (x > -1 && x < n + 1 && z > -1 && z < n + 1);
  const kind = ITEMS[Math.floor(a.rng() * ITEMS.length)].id;
  a.items.push({ id: a.nextItem++, team, kind, x, z });
}

// inputs: { [playerId]: { mx, mz, place } } for humans. Bots decide for themselves.
export function stepArena(a, dt, inputs = {}) {
  const m = a.match, lo = fieldMin(), hi = fieldMax(a);
  for (const p of m.players) {
    const b = a.bodies[p.id];
    const inp = p.bot ? botInput(a, p, b) : (inputs[p.id] || {});
    let mx = +inp.mx || 0, mz = +inp.mz || 0;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const speed = SPEED * (p.bot && m.config.level === 1 ? 0.75 : 1);
    b.stun = Math.max(0, (b.stun || 0) - dt); b.cool = Math.max(0, (b.cool || 0) - dt);
    if (b.stun > 0) { mx = mz = 0; }
    if (len > 0.05 && !b.stun) { b.x += mx * speed * dt; b.z += mz * speed * dt; b.face = Math.atan2(mx, mz); }
    b.x += (b.kx || 0) * dt; b.z += (b.kz || 0) * dt; b.kx = (b.kx || 0) * Math.max(0, 1 - dt * 6); b.kz = (b.kz || 0) * Math.max(0, 1 - dt * 6);
    b.x = Math.min(hi, Math.max(lo, b.x)); b.z = Math.min(hi, Math.max(lo, b.z));
    for (const it of a.items) if (it.team !== p.team) pushOut(b, it.x, it.z, BODY + 0.3);
    if (!b.carry) pickUp(a, p, b);
    for (const res of [inp.place && tryPlace(a, p.id), inp.shove && shove(a, p.id)]) if (!p.bot && res?.reason) a.events.push({ type: 'no', player: p.id, why: res.reason }); // a press that does nothing says why
  }
  separate(a);
  const turn = m.turn;
  // time is up: a teammate holding a piece on the board puts it down where they stand
  if (m.config.turnSeconds && !m.over && m.turnTime + dt >= m.config.turnSeconds) {
    for (const p of m.players) if (p.team === m.turn && a.bodies[p.id].carry && tryPlace(a, p.id).ok) { a.events.push({ type: 'auto-place', player: p.id }); break; }
  }
  if (m.turn !== turn) return;
  tickTurn(m, dt);
  if (m.turn !== turn) a.events.push({ type: 'timeout', team: turn });
}

function pushOut(b, x, z, min) {
  const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz);
  if (d >= min || d < 1e-6) return;
  b.x = x + (dx / d) * min; b.z = z + (dz / d) * min;
}

// Players never stand inside each other: push overlapping pairs apart, half each.
function separate(a) {
  const list = Object.values(a.bodies);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const p = list[i], q = list[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1e-3, need = BODY * 2 - d;
    if (need <= 0) continue;
    const ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0;
    p.x -= ux * need / 2; p.z -= uz * need / 2; q.x += ux * need / 2; q.z += uz * need / 2;
  }
}

function pickUp(a, p, b) {
  const i = a.items.findIndex((it) => it.team === p.team && Math.hypot(it.x - b.x, it.z - b.z) < PICK_RANGE);
  if (i < 0) return;
  b.carry = a.items[i].kind;
  a.items.splice(i, 1);
  a.events.push({ type: 'pick', player: p.id });
}

export const cellAt = (a, b) => {
  const n = a.match.n, cx = Math.floor(b.x), cz = Math.floor(b.z);
  return cx >= 0 && cx < n && cz >= 0 && cz < n ? cz * n + cx : -1;
};

// Shove the nearest opponent in front of you: they stagger back and drop the piece they carry
// (it goes back out to the grass). Two seconds before you can shove again.
export function shove(a, playerId) {
  const b = a.bodies[playerId], p = player(a.match, playerId);
  if (!b || b.cool > 0 || b.stun > 0) return { ok: false };
  b.cool = SHOVE.cooldown;
  let best = null, bd = SHOVE.range;
  for (const q of a.match.players) {
    if (q.team === p.team) continue;
    const o = a.bodies[q.id], d = Math.hypot(o.x - b.x, o.z - b.z);
    if (d < bd) { bd = d; best = q; }
  }
  if (!best) return { ok: false, reason: 'no-one' };
  const o = a.bodies[best.id], d = bd || 1, ux = (o.x - b.x) / d, uz = (o.z - b.z) / d;
  o.kx = ux * SHOVE.push; o.kz = uz * SHOVE.push; o.stun = SHOVE.stun;
  const dropped = o.carry;
  if (dropped) { o.carry = null; spawnItem(a, best.team); }
  a.events.push({ type: 'shove', player: playerId, target: best.id, dropped: !!dropped });
  return { ok: true, target: best.id, dropped: !!dropped };
}

export function tryPlace(a, playerId) {
  const b = a.bodies[playerId], p = player(a.match, playerId);
  if (!b || !b.carry) return { ok: false, reason: 'empty-hands' };
  const cell = cellAt(a, b);
  if (cell < 0) return { ok: false, reason: 'off-board' };
  const res = placePiece(a.match, playerId, cell, b.carry);
  if (!res.ok) return res;
  b.carry = null;
  spawnItem(a, p.team);
  a.events.push({ type: 'place', player: playerId, cell, win: res.win });
  return res;
}

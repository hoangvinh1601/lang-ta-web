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
    if (len > 0.05) { b.x += mx * speed * dt; b.z += mz * speed * dt; b.face = Math.atan2(mx, mz); }
    b.x = Math.min(hi, Math.max(lo, b.x)); b.z = Math.min(hi, Math.max(lo, b.z));
    for (const it of a.items) if (it.team !== p.team) pushOut(b, it.x, it.z, BODY + 0.3);
    if (!b.carry) pickUp(a, p, b);
    if (inp.place) tryPlace(a, p.id);
  }
  separate(a);
  const turn = m.turn;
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

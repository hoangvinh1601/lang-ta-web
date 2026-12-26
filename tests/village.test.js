import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS, PROPS, RADIUS, SPAWN, BODY, RIVER, npcPos, stepPlayer, walk, nearestNpc, activity } from '../src/game/village.js';

const walkTo = (p, x, z, t = 0, steps = 1200) => {
  for (let i = 0; i < steps && Math.hypot(x - p.x, z - p.z) > 0.5; i++) p = stepPlayer(p, x - p.x, z - p.z, 0.05, t).p;
  return p;
};

test('villagers stay on the island and have something to say', () => {
  for (const n of NPCS) {
    assert.ok(n.lines.length > 0, n.id);
    for (let t = 0; t < 200; t += 0.5) { const q = npcPos(n, t); assert.ok(Math.hypot(q.x, q.z) <= RADIUS, `${n.id} at ${t}`); }
  }
});

test('Tí Lém can be reached from the gate and opens Caro', () => {
  const ti = NPCS.find((n) => n.game === 'caro'), q = npcPos(ti, 0);
  const p = walkTo({ ...SPAWN }, q.x, q.z + 1.6);
  assert.equal(nearestNpc(p, 0)?.id, 'ti-lem');
});

test('the player never overlaps a villager or a prop', () => {
  for (const n of NPCS.filter((x) => x.move.type === 'still' && !x.jump)) {
    const q = npcPos(n, 0), p = walkTo({ x: q.x, z: q.z + 6, face: 0 }, q.x, q.z, 0, 200);
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= BODY * 2 - 1e-6, n.id);
  }
});

test('houses: walk in through the door, but never through a wall', async () => {
  const { insideOf, WALLED } = await import('../src/game/village.js');
  for (const house of PROPS.filter((o) => WALLED[o.kind])) {
    const W = WALLED[house.kind], c = Math.cos(house.rot || 0), s = Math.sin(house.rot || 0);
    const at = (lx, lz) => ({ x: house.x + lx * c + lz * s, z: house.z - lx * s + lz * c });
    const door = at(0, W.d / 2 + 2.5), mid = at(0, 0);
    let p = { ...door, face: 0 };
    for (let i = 0; i < 200; i++) { const dx = mid.x - p.x, dz = mid.z - p.z, d = Math.hypot(dx, dz); if (d < 0.1) break; p = stepPlayer(p, dx / d, dz / d, 1 / 30, 0).p; }
    assert.equal(insideOf(p.x, p.z), house, `in through the door of ${house.kind} at ${house.x},${house.z}`);
    const side = at(W.w / 2 + 2.5, 0); p = { ...side, face: 0 };
    for (let i = 0; i < 200; i++) { const dx = mid.x - p.x, dz = mid.z - p.z, d = Math.hypot(dx, dz); p = stepPlayer(p, dx / d, dz / d, 1 / 30, 0).p; }
    assert.equal(insideOf(p.x, p.z), null, `not through the side wall of ${house.kind} at ${house.x},${house.z}`);
  }
});

test('walking into the turning rope knocks you back; during the break you can walk in', () => {
  const sen = NPCS.find((n) => n.jump), q = npcPos(sen, 0);
  const busyT = 1, freeT = sen.activity.busy + 1;
  assert.ok(activity(sen, busyT).busy && !activity(sen, freeT).busy);
  let p = { x: q.x, z: q.z + 5, face: 0 }, hit = null;
  for (let i = 0; i < 60 && !hit; i++) { const r = stepPlayer(p, 0, -1, 0.05, busyT); p = r.p; hit = r.event; }
  assert.equal(hit?.type, 'rope');
  assert.ok(p.kz > 0, 'pushed away');
  p = walkTo({ x: q.x, z: q.z + 5, face: 0 }, q.x, q.z, freeT, 200);
  assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 2.6);
});

test('busy villagers only move while working, then rest in place', () => {
  const bay = NPCS.find((n) => n.id === 'ong-bay'), a = bay.activity;
  const rest1 = npcPos(bay, a.busy + 1), rest2 = npcPos(bay, a.busy + a.free - 1);
  assert.deepEqual(rest1, rest2);
  assert.notDeepEqual(npcPos(bay, 1), npcPos(bay, 5));
});

test('the river: walk over the bridge dry, or swim across slowly elsewhere', () => {
  let p = walkTo({ x: 30, z: 0, face: 0 }, 50, 0, 0, 400);
  assert.ok(p.x > RIVER.x1, 'crossed on the bridge');
  let q = { x: 37, z: 20, face: 0 }, swam = false;
  for (let i = 0; i < 300 && q.x < RIVER.x1 + 1; i++) { q = stepPlayer(q, 1, 0, 0.05).p; swam ||= q.swim; }
  assert.ok(swam && q.x > RIVER.x1, 'swam across');
  const r = stepPlayer({ x: RIVER.x0 - 0.05, z: 20, face: 0, ride: true }, 1, 0, 0.1).p;
  assert.ok(r.x < RIVER.x0 && !r.swim, 'no swimming on a buffalo');
});

test('player cannot walk into any solid thing (props, gate, trees, bushes, rocks, furniture)', async () => {
  const { solidNear, COLLIDERS, stepPlayer, behindHedge } = await import('../src/game/village.js'); let tried = 0;
  const inside = (p) => solidNear(p.x, p.z).filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + (c.thin ? 0.35 : 0.95) && !(p.swim && c.kind === 'rail')); // the rail is over a swimmer's head
  for (const o of COLLIDERS) {
    for (let a = 0; a < 8; a++) {
      const dx = Math.cos(a * Math.PI / 4), dz = Math.sin(a * Math.PI / 4);
      let p = { x: o.x + dx * (o.r + 3), z: o.z + dz * (o.r + 3), face: 0 };
      if (behindHedge(p.x, p.z) || inside(p).length) continue; // nobody starts there
      tried++; for (let i = 0; i < 90; i++) p = stepPlayer(p, -dx, -dz, 1 / 30, 0).p;
      assert.equal(inside(p).length, 0, `player inside ${o.kind || 'gate post'} at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
    }
  }
  assert.ok(tried > COLLIDERS.length * 3, `${tried} walks`);
});

test('solid things do not overlap each other', async () => {
  const { COLLIDERS } = await import('../src/game/village.js');
  const bad = [];
  COLLIDERS.forEach((a, i) => COLLIDERS.slice(i + 1).forEach((b) => {
    if (!(a.thin && b.thin) && Math.hypot(a.x - b.x, a.z - b.z) < (a.r + b.r) * 0.9) bad.push(`${a.kind}@${a.x.toFixed(0)},${a.z.toFixed(0)} / ${b.kind}@${b.x.toFixed(0)},${b.z.toFixed(0)}`);
  }));
  assert.deepEqual(bad, []);
});

test('walking villagers never pass through solid things', async () => {
  const { COLLIDERS } = await import('../src/game/village.js');
  const seated = { 'ong-tu': 'bench', 'lien-anh': 'stage', 'lien-chi': 'stage' }; // sit or stand on them on purpose
  const bad = new Set();
  for (const n of NPCS) for (let t = 0; t < 600; t += 0.5) {
    const p = npcPos(n, t);
    for (const c of COLLIDERS) if (c.kind !== seated[n.id] && Math.hypot(c.x - p.x, c.z - p.z) < c.r + 0.4) bad.add(`${n.id} in ${c.kind}`);
  }
  assert.deepEqual([...bad], []);
});

test('nothing solid stands on a road', async () => {
  const { COLLIDERS, ROADS, distSeg } = await import('../src/game/village.js');
  const bad = [];
  for (const c of COLLIDERS) for (const [a, b, x, y, w] of ROADS) if (distSeg(c.x, c.z, a, b, x, y) < c.r + w / 2) bad.push(`${c.kind}@${c.x},${c.z}`);
  assert.deepEqual(bad, []);
});

test('no plant, tuft of grass or flower stands on a road, a lane, a footpath, a yard or bare ground', async () => {
  const { NATURE, PATHS, GROUNDS, PROPS, YARDS, distSeg, meadow } = await import('../src/game/village.js'), grass = meadow(), bad = [];
  assert.ok(grass.length > 2500, `only ${grass.length} tufts`); assert.ok(PATHS.length > 28);
  const inYard = (n) => PROPS.some((p) => { const Y = YARDS[p.kind], c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), dx = n.x - p.x, dz = n.z - p.z; return p.kind === 'yard' ? Math.hypot(dx, dz) < p.size : Y && Math.abs(dx * c - dz * s) < Y[0] && dx * s + dz * c > Y[1] && dx * s + dz * c < Y[2]; });
  for (const n of [...NATURE, ...grass]) if (PATHS.some(([a, b, c, d, w]) => distSeg(n.x, n.z, a, b, c, d) < w / 2 + 0.3) || GROUNDS.some(([x, z, r]) => Math.hypot(n.x - x, n.z - z) < r + 0.2) || inYard(n)) bad.push(`${n.kind}@${n.x.toFixed(1)},${n.z.toFixed(1)}`);
  assert.deepEqual(bad, []);
});

test('a slow machine covers the same ground, and no frame is so long that you pass through a wall', () => {
  const go = (rate) => { let p = { ...SPAWN }; for (let i = 0; i < 3 * rate; i++) p = walk(p, 0, -1, 1 / rate).p; return SPAWN.z - p.z; };
  for (const rate of [4, 5, 10, 30, 144]) assert.ok(Math.abs(go(rate) - go(60)) < 0.35, `${rate} frames a second: ${go(rate).toFixed(2)} m, ${go(60).toFixed(2)} m at 60`);
});

test('the cases the Godot build is held to are up to date (node tools/walk-cases.mjs, see its first lines)', async () => {
  const { cases } = await import('../tools/walk-cases.mjs'), { readFileSync } = await import('node:fs');
  assert.deepEqual(JSON.parse(readFileSync(new URL('walk_cases.json', import.meta.url))), JSON.parse(JSON.stringify(cases)));
});

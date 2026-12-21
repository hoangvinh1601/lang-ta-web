import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS, PROPS, RADIUS, SPAWN, BODY, RIVER, npcPos, stepPlayer, nearestNpc, activity } from '../src/game/village.js';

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
  const ti = NPCS.find((n) => n.action === 'caro'), q = npcPos(ti, 0);
  const p = walkTo({ ...SPAWN }, q.x, q.z + 1.6);
  assert.equal(nearestNpc(p, 0)?.id, 'ti-lem');
});

test('the player never overlaps a villager or a prop', () => {
  for (const n of NPCS.filter((x) => x.move.type === 'still' && !x.jump)) {
    const q = npcPos(n, 0), p = walkTo({ x: q.x, z: q.z + 6, face: 0 }, q.x, q.z, 0, 200);
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= BODY * 2 - 1e-6, n.id);
  }
  const house = PROPS.find((o) => o.kind === 'house');
  const p = walkTo({ x: house.x, z: house.z + 8, face: 0 }, house.x, house.z, 0, 200);
  assert.ok(Math.hypot(p.x - house.x, p.z - house.z) >= house.r);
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

test('the river only lets you cross on the bridge', () => {
  let p = walkTo({ x: 30, z: 20, face: 0 }, 50, 20, 0, 200);
  assert.ok(p.x < RIVER.x0);
  p = walkTo({ x: 30, z: 0, face: 0 }, 50, 0, 0, 400);
  assert.ok(p.x > RIVER.x1, 'crossed on the bridge');
});

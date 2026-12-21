import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS, OBSTACLES, RADIUS, SPAWN, npcPos, stepPlayer, nearestNpc } from '../src/game/village.js';

test('every villager stays on the island and has something to say', () => {
  for (const n of NPCS) {
    assert.ok(n.lines.length > 0, n.id);
    for (let t = 0; t < 120; t += 0.5) assert.ok(Math.hypot(npcPos(n, t).x, npcPos(n, t).z) <= RADIUS, `${n.id} at ${t}`);
  }
});

test('Tí Lém opens Caro and is reachable from the gate', () => {
  const ti = NPCS.find((n) => n.action === 'caro');
  let p = { ...SPAWN };
  for (let i = 0; i < 400 && !nearestNpc(p, 0)?.action; i++) {
    const q = npcPos(ti, 0);
    p = stepPlayer(p, q.x - p.x, q.z - p.z, 0.05);
  }
  assert.equal(nearestNpc(p, 0)?.id, 'ti-lem');
});

test('the player cannot walk through obstacles or off the island', () => {
  const o = OBSTACLES[0];
  let p = { x: o.x, z: o.z + o.r + 3, face: 0 };
  for (let i = 0; i < 100; i++) p = stepPlayer(p, 0, -1, 0.05);
  assert.ok(Math.hypot(p.x - o.x, p.z - o.z) >= o.r);
  p = { x: 0, z: 0, face: 0 };
  for (let i = 0; i < 400; i++) p = stepPlayer(p, 1, 0, 0.05);
  assert.ok(Math.hypot(p.x, p.z) <= RADIUS + 1e-9);
});

test('walking villagers turn around at the end of their path', () => {
  const bay = NPCS.find((n) => n.id === 'ong-bay'), m = bay.move, len = Math.hypot(m.bx - m.ax, m.bz - m.az);
  const end = npcPos(bay, len / m.speed - 0.01), back = npcPos(bay, len / m.speed + 1);
  assert.ok(Math.abs(end.z - m.bz) < 0.1);
  assert.ok(back.z < end.z);
});

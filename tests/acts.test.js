import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, pose, pace, climbed } from '../src/game/acts.js';
import { follow, sees } from '../src/game/camera.js';
import { placed } from '../src/game/life.js';
import { WORK } from '../src/game/jobs.js';
import { PROPS, FLOORS, COLLIDERS, groundY, npcPos, NPCS, stepPlayer, insideOf, settle, furnish, walk, SPOTS, TREES, trunkAt } from '../src/game/village.js';

test('what you stand on holds you: along the whole bridge, on the stage, the piers and the garden beds', () => {
  for (let x = 36.6; x <= 45.4; x += 0.4) for (const z of [-1.5, 0, 1.5]) assert.equal(groundY(x, z), 0.475);
  for (const kind of Object.keys(FLOORS)) for (const p of [...PROPS, ...SPOTS].filter((q) => q.kind === kind && q.kind !== 'river')) assert.ok(groundY(p.x, p.z) > 0.2 || kind === 'fish', kind);
  for (const id of ['lien-anh', 'lien-chi']) { const q = npcPos(NPCS.find((n) => n.id === id), 0); assert.equal(groundY(q.x, q.z), 1, id); }
  let p = { x: 55, z: 17, face: 0 }, last = 0; // up the steps in front of the stage, never more than a step at a time
  for (let i = 0; i < 90; i++) { p = stepPlayer(p, 0, -1, 1 / 60, 0).p; const y = groundY(p.x, p.z); assert.ok(y - last < 0.12, `a jump of ${y - last}`); last = y; } assert.equal(last, 1);
});

test('up any tree the camera sees you, at every kind of tree and from every side, and you hold on to the trunk however it leans', () => {
  let hidden = 0, longest = 0, frames = 0; const some = TREES.filter((t, i) => ['fruit-tree', 'banyan'].includes(t.kind) || i % 3 === 0); assert.ok(TREES.length > 30 && some.some((t) => t.kind === 'dua') && some.some((t) => t.kind === 'tron'));
  for (const t of some) for (let a = 0.2; a < 6.2; a += 1.571) for (const turn of [0, 1.2]) {
    const at = { tree: t, x: t.x, z: t.z, rot: a, off: t.top * t.k / ACTS.climb.rise + 0.5 }, c = {}, start = { x: t.x - Math.sin(a) * (t.r + 1), y: 0, z: t.z - Math.cos(a) * (t.r + 1) }; let gone = 0, me = start, s = 0;
    for (let i = 0; i < 90; i++) follow(c, start, a + turn, 1 / 60, { vel: { x: 0, z: 0 } });
    for (; s < 0.1 || climbed(at, s) > 0; s += 1 / 60) { const q = pose('climb', at, s), d = Math.hypot(q.x - me.x, q.z - me.z), k = Math.min(1, 0.05 / (d || 1)); me = { x: me.x + (q.x - me.x) * k, y: q.up, z: me.z + (q.z - me.z) * k }; follow(c, me, a + turn, 1 / 60, { vel: pace('climb', at, s) }); frames++; if (sees(c, me) && !c.close) gone = 0; else { hidden++; if (++gone > longest) { longest = gone; if (process.env.WHY) console.log(t.kind, t.k, a, turn, s.toFixed(2), gone, c.close, sees(c, me), c.off, c.tilt, c.real, c.score); } } }
    const q = pose('climb', at, at.off), m = trunkAt(t, q.up + 0.8); assert.ok(Math.abs(q.up - t.top * t.k) < 1e-6 && Math.abs(Math.hypot(q.x - m.x, q.z - m.z) - t.thick * t.k - 0.38) < 1e-6);
  }
  if (process.env.WHY) console.log({ hidden, longest, frames }); assert.ok(longest < 24 && hidden < frames * 0.02, `hidden ${hidden} of ${frames}, ${longest} frames in a row`);
});

test('work stays where it belongs: the plough in its own paddy, the dancer on the stage, the angler on dry planks', () => {
  for (const kind of Object.keys(WORK)) { const at = SPOTS.find((s) => s.kind === kind); for (let s = 0; s < WORK[kind].seconds; s += 0.1) { const q = pose(kind, at, s); assert.ok(Math.hypot(q.x - at.x, q.z - at.z) < 7.5); if (kind === 'plough') assert.ok(q.x > -43.6 && q.x < -33.4 && q.z > 7.4 && q.z < 13.2, `${q.x} ${q.z}`); if (kind === 'dance') assert.equal(groundY(q.x, q.z), 1); } }
  for (const at of SPOTS.filter((s) => s.kind === 'fish')) { const q = pose('fish', at, 1); assert.equal(groundY(q.x, q.z), 0.175); assert.equal(stepPlayer({ ...q, face: 0 }, 0, 0, 0.01).p.swim, false); }
});

test('your own house, once built, has a door and walls like the others', () => { // last: it changes the village
  const P = PROPS.find((p) => p.kind === 'build-plot'), before = COLLIDERS.length; settle(P); settle(P);
  assert.ok(COLLIDERS.length > before + 20); assert.equal(insideOf(P.x, P.z), P);
  const go = (x, z, mx, mz) => { let p = { x, z, face: 0 }; for (let i = 0; i < 120; i++) p = walk(p, mx, mz, 1 / 60, 0).p; return p; };
  assert.equal(insideOf(...Object.values(go(P.x, P.z + 6, 0, -1)).slice(0, 2)), P); assert.equal(insideOf(...Object.values(go(P.x + 2.2, P.z + 6, 0, -1)).slice(0, 2)), null);
});

test('furniture stands in your way: you walk round the altar and the bed, never through', () => {
  const go = (P, x, z) => { let p = { x: P.x, z: P.z }, deep = 0; const r = P.rot || 0, c = Math.cos(r), s = Math.sin(r), n = Math.hypot(x, z); for (let i = 0; i < 180; i++) { p = walk(p, (x * c + z * s) / n, (z * c - x * s) / n, 1 / 60, 0).p; const dx = p.x - P.x, dz = p.z - P.z, q = [dx * c - dz * s, dx * s + dz * c]; if (Math.abs(q[0] - x) < 0.4) deep = Math.min(deep, q[1]); } return deep; }; // how far in, in line with (x, z)
  const dinh = PROPS.find((p) => p.kind === 'dinh'), house = PROPS.find((p) => p.rent);
  assert.ok(go(dinh, 0, -2.55) > -1.75); assert.ok(go(house, 1.4, -1.65) > -1.1); assert.ok(go(house, -1.5, -0.9) > -0.2);
  furnish(house, []); assert.ok(go(house, 1.4, -1.65) < -1.4, 'an empty room has nothing in the way');
  furnish(house, [{ item: 'ban-tho', x: 0, z: -1.65, turn: 0 }]); assert.ok(go(house, 0, -1.65) > -0.95);
  // put something down where you stand, and you stand beside it, still in the room
  const all = { giua: 'ban-ghe', 'goc-trai': 'chong-tre', 'goc-phai': 'binh-hoa', 'tuong-sau': 'ban-tho' }, r = house.rot, c = Math.cos(r), s = Math.sin(r);
  for (const slots of [...Object.keys(all).map((k) => [k]), Object.keys(all)]) for (let x = -2.2; x <= 2.2; x += 0.2) for (let z = -1.4; z <= 1.4; z += 0.2) {
    furnish(house, []); let p = walk({ x: house.x + x * c + z * s, z: house.z - x * s + z * c }, 0, 0, 1 / 60, 0).p; furnish(house, placed(Object.fromEntries(slots.map((k) => [k, all[k]]))));
    for (let i = 0; i < 30; i++) p = walk(p, 0, 0, 1 / 60, 0).p; assert.equal(insideOf(p.x, p.z), house, `${slots} from ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

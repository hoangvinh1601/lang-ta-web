import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ANSWERS, THINGS, USES, ANIMALS, KIND_OF, PONDS, PRINT, chat, newReactions, answer, happened, tread, flatness, stepDuck, stepDog } from '../src/game/react.js';
import { NPCS, PROPS, NATURE, PATCHES, PLANTED, SOIL, RIVER, RADIUS, soilAt, groundY, stepPlayer, walk, npcPos, topSpeed } from '../src/game/village.js';
import { pieces } from '../src/game/dress.js';
import { CHEERS } from '../src/game/yard.js';
import * as V from '../src/game/village.js';

const glb = readFileSync(new URL('../assets/models/rig/chibi.glb', import.meta.url)), clips = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))).animations.map((a) => a.name);
const sound = (s) => existsSync(new URL(`../assets/audio/sfx/${s}.mp3`, import.meta.url));

test('nobody walks on water: wherever water is drawn you wade or swim, unless planks or a floor carry you', () => {
  for (const p of PATCHES.filter((q) => SOIL[q.kind].water)) for (let i = 0; i < 200; i++) {
    const a = i * 2.4, k = 0.99 * Math.sqrt(i / 200), x = p.x + (p.r ? Math.cos(a) * p.r * k : ((i * 0.618) % 1 * 1.98 - 0.99) * p.hw), z = p.z + (p.r ? Math.sin(a) * p.r * k : (k * 1.98 - 0.99) * p.hd); if (Math.hypot(x, z) > RADIUS - 1) continue;
    const q = stepPlayer({ x, z, face: 0 }, 0, 0, 0.001).p, y = groundY(q.x, q.z), on = soilAt(q.x, q.z)?.kind; if (Math.hypot(q.x - x, q.z - z) > 0.01) continue; // pushed off something solid
    assert.ok(q.swim || q.wade || y > 0.1, `on the water at ${x.toFixed(1)}, ${z.toFixed(1)}: ${on} ${y}`);
  }
  let p = { x: RIVER.x0 - 1, z: 20, face: 0 }, swum = false; for (let i = 0; i < 600; i++) { p = walk(p, 1, 0, 1 / 30).p; swum ||= p.swim; } assert.ok(swum && p.x > RIVER.x1, 'across the river, swimming');
});

test('a narrow canal is jumped over, a river is not', () => {
  const c = PATCHES.find((p) => p.kind === 'shallow' && !p.r), over = (x, z, hw) => { let p = { x: x - hw - 0.4, z, face: 0, sprint: true, vx: 1, hop: true }, wet = false; for (let i = 0; i < 60; i++) { p = walk(p, 1, 0, 1 / 60).p; wet ||= p.wade || p.swim; } return !wet; };
  assert.ok(over(c.x, c.z + 3, c.hw)); assert.ok(!over((RIVER.x0 + RIVER.x1) / 2, 20, (RIVER.x1 - RIVER.x0) / 2));
});

test('beds and paddies hold you back, take your footprints, and stand up again', () => {
  const grown = PATCHES.filter((p) => SOIL[p.kind].soft); assert.ok(grown.length > 10 && PLANTED.length > 300);
  for (const p of grown) assert.ok(topSpeed({ on: p.kind }) < topSpeed({}) * 0.7, p.kind);
  const bed = grown.find((p) => p.kind === 'bed'), prints = []; for (let i = 0; i < 60; i++) tread(prints, { x: bed.x + i, z: bed.z, on: 'bed' }, i * 0.1);
  assert.equal(prints.length, PRINT.most); assert.ok(!tread(prints, { x: 0, z: 0, on: null }, 6)); assert.ok(flatness(prints, prints.length - 1, 7) === 1);
  assert.ok(flatness(prints, prints.length - 1, 5.9 + PRINT.stay) < 0.01); tread(prints, { x: 0, z: 0, on: null }, 200); assert.equal(prints.length, 0);
});

test('every answer can be given: known moves, sounds, people and things', () => {
  for (const r of ANSWERS) { assert.ok(r.act === 'dodge' || clips.includes(r.act), r.act); assert.ok(r.say.length && r.say.every((s) => s.length < 60)); assert.ok(['kid', 'old', 'any'].includes(r.who) || NPCS.some((n) => n.id === r.who), r.who); }
  const kinds = new Set([...PROPS, ...NATURE].map((p) => p.kind)); for (const [k, v] of Object.entries(THINGS)) { assert.ok(kinds.has(k), k); assert.ok(sound(v.sound), v.sound); }
  for (const v of [...Object.values(USES), ...Object.values(ANIMALS)]) if (v.sound) assert.ok(sound(v.sound), v.sound);
  for (const n of NPCS) assert.ok(KIND_OF[n.id]);
  const has = (on) => ANSWERS.some((r) => r.on === on && r.who === 'any'); for (const on of ['bed', 'rice', 'plot', 'swim', 'wade', 'climb', 'leap', 'race', 'bump', 'near', 'won', 'lost']) assert.ok(has(on), on);
});

test('one voice at a time, and nobody repeats himself at once', () => {
  const R = newReactions(), n = NPCS.find((q) => q.id === 'ti-lem'), p = npcPos(n, 0), a = answer(R, 'bump', p, 0, () => 0, 'ti-lem');
  assert.equal(a[0].id, 'ti-lem'); assert.ok(a[0].say); assert.deepEqual(answer(R, 'bump', p, 1, () => 0, 'ti-lem'), []); assert.ok(answer(R, 'bump', p, 6, () => 0, 'ti-lem')[0].say);
  const crowd = answer(R, 'won', { x: 8, z: 0 }, 20, () => 0); assert.ok(crowd.length > 2 && crowd.filter((c) => c.say).length === 1, 'many cheer, one speaks');
  for (const other of ['near', 'climb', 'swim']) for (const c of answer(R, other, p, 20.5, () => 0)) assert.equal(c.say, '');
  const bed = PATCHES.find((q) => q.kind === 'bed' && q.of >= 0 && NPCS.every((m) => { const s = npcPos(m, 100); return Math.hypot(s.x - q.x, s.z - q.z) > 15; })); if (bed) { const [h] = answer(newReactions(), 'bed', bed, 100, () => 0); assert.ok(h.say && h.house === bed.of, 'called from indoors'); }
});

test('what you do becomes a word, once', () => {
  const R = newReactions(), bed = PATCHES.find((p) => p.kind === 'bed'), all = []; let p = { x: bed.x, z: bed.z - 3, face: 0 }; for (let i = 0; i < 120; i++) { p = walk(p, 0, 1, 1 / 60).p; all.push(...happened(R, p, 0).map((e) => e[0])); }
  assert.equal(all.filter((e) => e === 'bed' || e === 'plot').length, 1);
  p = { x: RIVER.x0 - 2, z: 20, face: 0 }; const wet = []; for (let i = 0; i < 90; i++) { p = walk(p, i < 45 ? 1 : -1, 0, 1 / 30).p; wet.push(...happened(R, p, 0).map((e) => e[0]).filter((e) => e !== 'near')); } assert.deepEqual(wet, ['swim', 'ashore']);
});

test('in the water a man leaves his shirt and hat on the bank and a woman keeps her shirt', () => {
  const man = NPCS.find((n) => n.id === 'chu-tu').look, woman = NPCS.find((n) => n.id === 'be-na').look, wet = (l) => pieces({ ...l, swim: true }), shirt = (l) => pieces(l).filter((x) => !wet(l).includes(x));
  assert.ok(shirt(man).some((x) => /ao|ba-ba|ba-lo/.test(x)), shirt(man).join()); assert.ok(wet(man).some((x) => /quan/.test(x))); assert.ok(!shirt(woman).some((x) => /^ao/.test(x)), shirt(woman).join());
});

test('a duck stays in its pond and off you; the dog runs with you and goes home', () => {
  const pond = PONDS[0], a = { i: 1, x: pond.x + 1, z: pond.z, face: 0 }, me = { x: a.x + 1, z: a.z }; let frights = 0; for (let i = 0; i < 300; i++) { if (stepDuck(a, pond, me, i / 60, 1 / 60)) frights++; assert.ok(Math.hypot(a.x - pond.x, a.z - pond.z) < pond.r); } assert.ok(frights >= 1 && Math.hypot(a.x - me.x, a.z - me.z) > 2);
  const dog = { x: 0, z: 0, face: 0 }, home = { x: 1, z: 0 }; assert.ok(stepDog(dog, home, { x: 2, z: 0, race: true }, 20, 1 / 60)); for (let i = 0; i < 240; i++) stepDog(dog, home, { x: 2 + i * 0.05, z: 0, race: true }, 20 + i / 60, 1 / 60); assert.ok(Math.hypot(dog.x - 14, dog.z) < 3.5);
  for (let i = 0; i < 1200; i++) stepDog(dog, home, { x: 14, z: 0 }, 30 + i / 60, 1 / 60); assert.ok(Math.hypot(dog.x - 1, dog.z) < 0.6);
});

test('you sit on a thing, not in it: its height is the model’s, its legs stand in your way, nothing grows through it, and whoever sits there leaves you room', async () => {
  const { readFileSync } = await import('node:fs'), V = await import('../src/game/village.js'), { USES } = await import('../src/game/react.js');
  const top = (n) => { const g = JSON.parse(readFileSync(new URL(`../assets/models/vn/${n}.gltf`, import.meta.url))); return Math.max(...g.meshes.flatMap((m) => m.primitives.map((p) => g.accessors[p.attributes.POSITION].max[1]))); };
  for (const kind of ['chong', 'bench']) assert.ok(Math.abs(USES[kind].top - top('chong-tre')) < 0.02, `${kind}: ${USES[kind].top}, model ${top('chong-tre')}`);
  for (const P of V.PROPS.filter((p) => USES[p.kind]?.sit && p.kind !== 'boat')) {
    assert.ok(V.COLLIDERS.some((c) => c.kind === P.kind && Math.hypot(c.x - P.x, c.z - P.z) < 1.5), `${P.kind}: you walk through it`);
    for (const n of V.NATURE) assert.ok(Math.hypot(n.x - P.x, n.z - P.z) > 1.3 + (n.r || 0), `${n.kind} grows through the ${P.kind}`);
  }
  const b = V.PROPS.find((p) => p.kind === 'bench'), n = V.NPCS.find((q) => q.paper), q = V.npcPos(n, 0), dx = q.x - b.x, dz = q.z - b.z, along = dx * Math.cos(b.rot) - dz * Math.sin(b.rot), across = dx * Math.sin(b.rot) + dz * Math.cos(b.rot);
  assert.ok(Math.abs(across) < 0.1 && Math.abs(along) < 0.8 && Math.abs(along - USES.bench.side) > 0.9, `the reader sits at ${along}, ${across} of the bench, you at ${USES.bench.side}`);
});

test('who scolds you does not wait for another to finish', () => {
  const R = newReactions(), bed = PATCHES.find((p) => p.kind === 'bed'); R.quiet = 99; assert.ok(answer(R, 'bed', { x: bed.x, z: bed.z, of: bed.of }, 1)[0].say);
  const lem = npcPos(NPCS.find((n) => n.id === 'ti-lem'), 1); assert.equal(answer(R, 'near', lem, 1, Math.random, 'ti-lem')[0].say, '');
});

// ---- round 3 ----
const steps = (p, mx, mz, secs, t = 0) => { for (let i = 0; i < secs * 30; i++) p = walk(p, mx, mz, 1 / 30, t + i / 30).p; return p; };
test('you swim under the bridge and out again, and its rail keeps you on it', () => {
  let p = V.placeAt({ face: 0 }, 41, 5, true); assert.ok(p.swim); for (let i = 0; i < 300; i++) { p = walk(p, 0, -1, 1 / 30, 0).p; assert.ok(p.swim, `out of the water at z ${p.z}`); assert.ok(V.groundY(p.x, p.z, p.swim) < 0); } assert.ok(p.z < -4);
  for (const x of [37.5, 39, 41, 43, 44.5]) for (const k of [-1, 1]) { const q = steps({ x, z: 0, face: 0, sprint: true }, 0, k, 2); assert.ok(!q.swim, `over the rail at ${x}`); }
});
test('the buffalo stays outside: no house, school, đình or stage lets it in', () => {
  for (const P of V.PROPS.filter((q) => V.WALLED[q.kind] || q.kind === 'stage')) { const s = Math.sin(P.rot || 0), c = Math.cos(P.rot || 0); let p = { x: P.x + s * 8, z: P.z + c * 8, face: 0, ride: true }; p = steps(p, -s, -c, 3); assert.ok(V.groundY(p.x, p.z) < 0.3, `${P.kind} ${P.x}`); p = steps(p, s, c, 1); assert.ok(Math.hypot(p.x - P.x, p.z - P.z) > 4.5, 'it can turn back'); }
});
test('whoever is on their way waits for you, never pushes you along, and goes on when you leave', () => {
  for (const n of V.NPCS.filter((q) => q.move.type !== 'still')) {
    const t0 = 3, a = V.npcPos(n, t0), b = V.npcPos(n, t0 + 3 / (n.move.speed || 1)); let p = { x: b.x, z: b.z, face: 0 }; let told = 0, t = t0; if (V.groundY(b.x, b.z) < 0 || Math.hypot(a.x - b.x, a.z - b.z) < 1) continue;
    p = steps(p, 0, 0, 0.1, t); const from = { ...p }; for (let i = 0; i < 600; i++) { t += 1 / 30; told += V.makeWay(p, t, 1 / 30).filter((id) => id === n.id).length; p = walk(p, 0, 0, 1 / 30, t).p; }
    assert.ok(Math.hypot(p.x - from.x, p.z - from.z) < 0.8, `${n.id} pushed you ${Math.hypot(p.x - from.x, p.z - from.z)}`); assert.ok(told <= 2, `${n.id} ${told}`);
    const q = V.npcPos(n, t); V.makeWay({ x: 0, z: 200 }, t, 1 / 30); assert.ok(!V.isMoving(n, t) || Math.hypot(V.npcPos(n, t + 1).x - q.x, V.npcPos(n, t + 1).z - q.z) > 0.2, `${n.id} goes on`);
  }
});
test('a villager alone with you says no line twice in three minutes, and you get a rest', () => {
  for (const n of V.NPCS) { const R = newReactions(), said = []; for (let t = 0; t < 180; t += 6) { const l = chat(R, n, t); if (l) said.push(l); } assert.equal(new Set(said).size, said.length, n.id); assert.ok(said.length >= 5 && said.length <= 14, `${n.id} ${said.length}`); }
});
test("the winners' friends say which side won, never 'our village'", () => { for (const c of CHEERS.filter((q) => q.on === 'won')) for (const l of c.say) assert.match(l, /\{đội\}/); });
test('a long dress stays on in the water, whatever the figure', () => { for (const outfit of ['ao-dai', 'tu-than']) assert.ok(pieces({ body: 'nam', outfit, swim: true }).includes(`${outfit === 'ao-dai' ? 'ao-dai' : 'ao-tu-than'}`)); assert.ok(pieces({ body: 'nam', outfit: 'ba-ba', swim: true }).includes('quan-dui')); });

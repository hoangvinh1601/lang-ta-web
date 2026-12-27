import test from 'node:test';
import assert from 'node:assert/strict';
import { newLife, buy, sell, plant, harvest, plotState, fish, gift, normalizeLife, stoneWait, CROPS } from '../src/game/life.js';
import { SPOTS } from '../src/game/village.js';
import { buildLeft } from '../src/game/jobs.js';
import { makeRng } from '../src/core/rng.js';

test('buy seeds, plant, wait, harvest, sell', () => {
  const l = newLife();
  assert.ok(buy(l, 'hat-bi').ok);
  assert.equal(l.xu, 8);
  assert.ok(plant(l, 'plot-0', 'hat-bi', 100).ok);
  assert.equal(plotState(l, 'plot-0', 120).stage, 'growing');
  assert.equal(harvest(l, 'plot-0', 120).ok, false);
  const h = harvest(l, 'plot-0', 100 + CROPS['hat-bi'].seconds);
  assert.deepEqual([h.ok, h.item, l.bag['bi-do']], [true, 'bi-do', 2]);
  sell(l, 'bi-do'); sell(l, 'bi-do');
  assert.equal(l.xu, 8 + 14);
  assert.equal(sell(l, 'bi-do').ok, false);
});

test('cannot plant without seeds or on a busy plot, or buy without money', () => {
  const l = newLife();
  assert.ok(plant(l, 'plot-1', 'hat-rau', 0).ok);
  assert.equal(plant(l, 'plot-1', 'hat-rau', 1).ok, false);
  assert.equal(plant(l, 'plot-2', 'hat-bi', 1).ok, false);
  l.xu = 0;
  assert.equal(buy(l, 'hat-rau').ok, false);
});

test('fishing sometimes catches, sometimes misses', () => {
  const l = newLife(), rng = makeRng(2);
  let caught = 0;
  for (let i = 0; i < 200; i++) if (fish(l, rng).ok) caught++;
  assert.ok(caught > 100 && caught < 190, `caught ${caught}`);
});

test('every third gift to the same villager gives 5 xu back', () => {
  const l = newLife(); l.bag['banh-bo'] = 3;
  gift(l, 'ba-nam', 'banh-bo'); gift(l, 'ba-nam', 'banh-bo');
  const r = gift(l, 'ba-nam', 'banh-bo');
  assert.ok(r.back);
  assert.equal(l.xu, 15);
});

test('a tampered save is cleaned up', () => {
  const l = normalizeLife({ xu: -5, bag: { 'vang-bac': 9, 'ca-ro': 2 }, plots: { 'plot-0': { seed: 'x', at: 1 } } });
  assert.deepEqual(l, { xu: 10, bag: { 'ca-ro': 2 }, plots: {}, friends: {}, picked: {}, home: null, route: null, played: 0 });
});

test('Ô ăn quan set: pick pebble piles and big stones until you have 50 + 2', async () => {
  const { pickStones, hasOaqSet, stoneWait, sell, gift } = await import('../src/game/life.js');
  const l = newLife(), piles = SPOTS.filter((s) => s.kind === 'pile'), bigs = SPOTS.filter((s) => s.kind === 'big');
  assert.equal(hasOaqSet(l), false);
  let now = 0;
  while ((l.bag.soi || 0) < 50) { for (const p of piles) pickStones(l, p, now); now += 31; }
  for (const b of bigs) assert.equal(pickStones(l, b, now).ok, true);
  assert.equal(pickStones(l, bigs[0], now + 999).ok, false, 'a big stone is picked once');
  assert.ok(stoneWait(l, piles[0], now) >= 0);
  assert.equal(hasOaqSet(l), true);
  assert.equal(sell(l, 'soi').ok, false); assert.equal(gift(l, 'ba-nam', 'da-quan').ok, false);
});

test('every spot can be reached on foot (garden, fishing, pebbles, big stones)', async () => {
  const { stepPlayer, SPOT_RANGE } = await import('../src/game/village.js');
  for (const s of SPOTS) {
    const ok = [0, 1, 2, 3, 4, 5, 6, 7].some((a) => {
      let p = { x: s.x + Math.cos(a * 0.785) * 6, z: s.z + Math.sin(a * 0.785) * 6, face: 0 };
      for (let i = 0; i < 120; i++) { const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1; p = stepPlayer(p, dx / d, dz / d, 1 / 30).p; }
      return Math.hypot(p.x - s.x, p.z - s.z) < SPOT_RANGE;
    });
    assert.ok(ok, `${s.id} cannot be reached`);
  }
});

test('a clock turned back never leaves you waiting: pebbles, crops, mangoes, the house', () => {
  const l = { ...newLife(), picked: { a: 1e6, 'lam-dance': 1e6 }, plots: { p: { seed: 'hat-rau', at: 1e6 } }, home: { kind: 'built', at: 1e6, decor: {} } };
  assert.equal(stoneWait(l, { id: 'a', kind: 'pile' }, 5), 0); assert.equal(stoneWait(l, { id: 'a', kind: 'pile' }, 1e6 + 10), 20); assert.equal(plotState(l, 'p', 5).stage, 'ripe'); assert.equal(buildLeft(l, 5), 0);
});

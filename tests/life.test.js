import test from 'node:test';
import assert from 'node:assert/strict';
import { newLife, buy, sell, plant, harvest, plotState, fish, gift, normalizeLife, CROPS } from '../src/game/life.js';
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
  assert.deepEqual(l, { xu: 10, bag: { 'ca-ro': 2 }, plots: {}, friends: {} });
});

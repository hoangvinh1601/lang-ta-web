import test from 'node:test';
import assert from 'node:assert/strict';
import { newLife, buy } from '../src/game/life.js';
import { SPOTS } from '../src/game/village.js';
import * as J from '../src/game/jobs.js';
import { makeRng } from '../src/core/rng.js';

const spot = (kind) => SPOTS.find((s) => s.kind === kind);

test('timed work pays, then needs a rest', () => {
  const l = newLife();
  for (const k of ['plough', 'transplant', 'dance']) {
    const r = J.finishWork(l, spot(k), 100);
    assert.equal(r.ok, true); assert.equal(J.finishWork(l, spot(k), 101).ok, false);
    assert.equal(J.finishWork(l, spot(k), 100 + J.WORK[k].rest).ok, true);
  }
});

test('climb a fruit tree: two mangoes, then wait for more to ripen', () => {
  const l = newLife(), t = J.FRUIT_TREES[0];
  assert.equal(J.pickFruit(l, t, 0).ok, true); assert.equal(l.bag['trai-xoai'], 2);
  assert.equal(J.pickFruit(l, t, 10).ok, false); assert.equal(J.pickFruit(l, t, 61).ok, true);
});

test('catching fish by hand only works in the middle of the swing', () => {
  const l = newLife();
  assert.equal(J.grabFish(l, 0.1).ok, false); assert.equal(J.grabFish(l, 0.5).item, 'ca-loc'); assert.equal(J.grabFish(l, 0.42).item, 'ca-ro');
});

test('newspaper round: three houses, paid per paper and for finishing', () => {
  const l = newLife(), xu = l.xu, r = J.startRoute(l, makeRng(2));
  assert.equal(r.left.length, 3); assert.equal(l.bag.bao, 3); assert.equal(J.startRoute(l).ok, false);
  assert.equal(J.deliver(l, 'nowhere').ok, false);
  for (const id of r.left) assert.equal(J.deliver(l, id).ok, true);
  assert.equal(l.xu, xu + 3 * 2 + 3); assert.equal(l.route, null); assert.ok(!l.bag.bao);
});

test('quan họ, hát đối and poetry quizzes have one right answer', () => {
  const rng = makeRng(5), l = newLife();
  for (let i = 0; i < 20; i++) {
    const s = J.songQuiz(rng), p = J.poemQuiz(rng);
    assert.equal(s.options.length, 3); assert.ok(J.VERSES.some((v) => v[0] === s.first && v[1] === s.options[s.answer]));
    assert.equal(new Set(p.options).size, 3); assert.ok(p.second.includes('…'));
  }
  const q = J.songQuiz(rng); assert.deepEqual([(q.answer + 1) % 3, q.answer].map((k) => J.answerQuiz(l, q, k).ok), [false, false], 'one answer to a question'); assert.equal(J.answerQuiz(l, { ...q, done: false }, q.answer).ok, true);
});

test('house: rent or build, wait for the builders, then decorate', () => {
  const l = newLife(); l.xu = 100;
  assert.equal(J.buildHouse(l, 0).ok, true); assert.equal(J.rentHouse(l, 0).ok, false);
  assert.deepEqual([J.houseAt(l, 'build', 30), J.houseAt(l, 'build', 61), J.houseAt(l, 'rent', 61)], ['building', 'yours', 'other']);
  assert.equal(J.decorate(l, 'ban-ghe').ok, false, 'buy it first');
  assert.equal(buy(l, 'ban-ghe').ok, true); assert.equal(J.decorate(l, 'ban-ghe').slot, 'giua');
  assert.equal(l.home.decor.giua, 'ban-ghe'); assert.ok(!l.bag['ban-ghe']);
  assert.equal(J.undecorate(l, 'giua').ok, true); assert.equal(l.bag['ban-ghe'], 1);
  const r = newLife(); assert.equal(J.rentHouse(r, 0).ok, false, 'not enough xu'); r.xu = 20; assert.equal(J.rentHouse(r, 0).ok, true);
});

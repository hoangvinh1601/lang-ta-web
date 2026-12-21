import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyGoals, progress } from '../src/game/daily.js';
import { newLife, normalizeLife } from '../src/game/life.js';

test('three daily goals pay 5 xu each and 5 more for all three, once', () => {
  const l = newLife(), day = '2026-12-21', start = l.xu;
  const goals = dailyGoals(l, day);
  assert.equal(goals.length, 3);
  assert.equal(new Set(goals.map((g) => g.kind)).size, 3);
  for (const g of goals) progress(l, g.kind, g.need, day);
  assert.equal(l.xu, start + 20);
  for (const g of goals) progress(l, g.kind, g.need, day);
  assert.equal(l.xu, start + 20);
  const back = normalizeLife(JSON.parse(JSON.stringify(l)));
  assert.equal(back.daily.paid, true);
  assert.deepEqual(dailyGoals(back, '2026-12-22').map((g) => g.have), [0, 0, 0]);
  assert.equal(back.daily.day, '2026-12-22');
});

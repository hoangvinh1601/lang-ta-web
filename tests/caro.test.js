import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyBoard, winLine, aiMove, worth } from '../src/core/caro.js';
import { makeConfig } from '../src/core/modes.js';
import { makeRng } from '../src/core/rng.js';

const N = 15;
const at = (r, c) => r * N + c;

test('five in a row wins in all four directions', () => {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const b = emptyBoard(N);
    for (let k = 0; k < 5; k++) b[at(7 + k * dr, 7 + k * dc)] = 1;
    assert.equal(winLine(b, N, at(7, 7)).length, 5);
  }
});

test('four in a row is not a win and edges do not wrap', () => {
  const b = emptyBoard(N);
  for (let c = 11; c < 15; c++) b[at(3, c)] = 2;
  b[at(4, 0)] = 2;
  assert.equal(winLine(b, N, at(3, 14)), null);
});

test('AI completes its own five and blocks an open four', () => {
  const b = emptyBoard(N);
  for (let c = 3; c < 7; c++) b[at(5, c)] = 2;
  assert.ok([at(5, 2), at(5, 7)].includes(aiMove(b, N, 2, 2, makeRng(1))));
  const d = emptyBoard(N);
  for (let c = 3; c < 7; c++) d[at(5, c)] = 1;
  assert.ok([at(5, 2), at(5, 7)].includes(aiMove(d, N, 2, 2, makeRng(1))));
});

test('AI sees a four with a gap in it: it fills its own and blocks yours', () => {
  for (const t of [2, 1]) {
    const b = emptyBoard(N);
    for (const c of [3, 4, 6, 7]) b[at(5, c)] = t;
    for (let c = 8; c < 11; c++) b[at(9, c)] = 3 - t; // three in a row elsewhere must not draw it away
    assert.equal(aiMove(b, N, 2, 2, makeRng(1)), at(5, 5));
  }
  assert.ok(worth(emptyBoard(N), N, at(7, 7), 1) > worth(emptyBoard(N), N, at(0, 0), 1), 'the middle is worth more than a corner');
});

test('Khó beats Dễ at least four games in five', () => {
  let won = 0;
  for (let g = 0; g < 40; g++) {
    const b = emptyBoard(N), rand = makeRng(g + 1);
    for (let k = 0, t = (g % 2) + 1; k < N * N; k++, t = 3 - t) {
      const m = aiMove(b, N, t, t === 1 ? 2 : 1, rand); b[m] = t;
      if (winLine(b, N, m)) { won += t === 1; break; }
    }
  }
  assert.ok(won >= 32, `won ${won} of 40`);
});

test('config clamps team size per style', () => {
  assert.equal(makeConfig({ style: 'classic', teamSize: 4 }).teamSize, 1);
  assert.equal(makeConfig({ style: 'team', teamSize: 9 }).teamSize, 4);
  assert.equal(makeConfig({ style: 'team', teamSize: 1 }).teamSize, 2);
  assert.throws(() => makeConfig({ style: 'nope' }));
});

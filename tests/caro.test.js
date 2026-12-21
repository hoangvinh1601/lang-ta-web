import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyBoard, winLine, aiMove } from '../src/core/caro.js';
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

test('config clamps team size per style', () => {
  assert.equal(makeConfig({ style: 'classic', teamSize: 4 }).teamSize, 1);
  assert.equal(makeConfig({ style: 'team', teamSize: 9 }).teamSize, 4);
  assert.equal(makeConfig({ style: 'team', teamSize: 1 }).teamSize, 2);
  assert.throws(() => makeConfig({ style: 'nope' }));
});

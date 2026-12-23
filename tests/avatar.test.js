import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAvatar, saveAvatar, loadAvatar, DEFAULT_AVATAR, AVATAR_OPTIONS } from '../src/game/avatar.js';

import { wipe } from '../src/game/store.js';
const memory = {}; globalThis.localStorage = Object.defineProperties(memory, Object.fromEntries(['getItem', 'setItem', 'removeItem'].map((n, i) => [n, { value: [(k) => memory[k] ?? null, (k, v) => { memory[k] = v; }, (k) => { delete memory[k]; }][i] }])));

test('unknown or broken values fall back to the defaults', () => {
  const a = normalizeAvatar({ eyes: 'laser', skin: 'red', outfit: 'ao-dai', name: '   ', blush: false });
  assert.equal(a.eyes, DEFAULT_AVATAR.eyes);
  assert.equal(a.skin, DEFAULT_AVATAR.skin);
  assert.equal(a.outfit, 'ao-dai');
  assert.equal(a.blush, false);
  assert.equal(a.name, DEFAULT_AVATAR.name);
});

test('every option list has at least two choices', () => {
  for (const [k, opts] of Object.entries(AVATAR_OPTIONS)) assert.ok(opts.length >= 2, k);
});

test('avatar survives save and load, wiping forgets it; a corrupt save loads as nothing', () => {
  assert.equal(loadAvatar(), null);
  saveAvatar({ ...DEFAULT_AVATAR, hairStyle: 'bim', name: 'Vinh' });
  assert.deepEqual(loadAvatar(), { ...DEFAULT_AVATAR, hairStyle: 'bim', name: 'Vinh' }); assert.equal(JSON.parse(memory['langta.avatar']).name, 'Vinh');
  wipe(); assert.deepEqual([loadAvatar(), Object.keys(memory)], [null, []]);
  memory['langta.avatar'] = '{oops'; assert.equal(loadAvatar(), null);
});

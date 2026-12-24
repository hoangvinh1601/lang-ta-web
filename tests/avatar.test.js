import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAvatar, saveAvatar, loadAvatar, DEFAULT_AVATAR, AVATAR_OPTIONS } from '../src/game/avatar.js';

import { wipe } from '../src/game/store.js';
const memory = {}; globalThis.localStorage = Object.defineProperties(memory, Object.fromEntries(['getItem', 'setItem', 'removeItem'].map((n, i) => [n, { value: [(k) => memory[k] ?? null, (k, v) => { memory[k] = v; }, (k) => { delete memory[k]; }][i], configurable: true }])));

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

test('two windows: nothing is written over what another window saved since; opened again, the page has it all', async () => {
  memory['langta.life'] = '{"xu":10}'; const window = async (n) => { globalThis.langtaGuard = {}; const s = await import(`../src/game/store.js?${n}`); return { ...s, old: langtaGuard.old }; };
  const a = await window('a'), b = await window('b'); assert.deepEqual([a.read('life').xu, b.read('life').xu, a.old()], [10, 10, false]);
  b.write('life', { xu: 500 }); assert.deepEqual([a.old(), b.old()], [true, false]);
  a.write('life', { xu: 15 }); assert.equal(memory['langta.life'], '{"xu":500}'); assert.equal(a.read('life').xu, 15, 'this page goes on with its own');
  const again = await window('a2'); assert.equal(again.read('life').xu, 500); again.write('life', { xu: 505 }); assert.deepEqual([memory['langta.life'], again.old(), b.old()], ['{"xu":505}', false, true]);
  const c = await window('c'); c.read('life'); again.wipe(); assert.deepEqual([c.old(), again.old()], [true, false], 'wiped in one window: the other does not bring it back'); c.write('life', { xu: 9 }); assert.equal(memory['langta.life'], undefined);
  const full = await window('full'); full.read('life'); const set = memory.setItem; Object.defineProperty(memory, 'setItem', { value: () => { throw new Error('full'); }, configurable: true, writable: true });
  full.write('life', { xu: 7 }); assert.deepEqual([full.read('life').xu, full.old()], [7, false], 'a full disk is not another window'); Object.defineProperty(memory, 'setItem', { value: set }); delete globalThis.langtaGuard;
});

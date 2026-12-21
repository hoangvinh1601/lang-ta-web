import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAvatar, saveAvatar, loadAvatar, DEFAULT_AVATAR, AVATAR_OPTIONS } from '../src/game/avatar.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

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

test('avatar survives save and load; a corrupt save loads as nothing', () => {
  const s = memory();
  assert.equal(loadAvatar(s), null);
  saveAvatar({ ...DEFAULT_AVATAR, hairStyle: 'bim', name: 'Vinh' }, s);
  assert.deepEqual(loadAvatar(s), { ...DEFAULT_AVATAR, hairStyle: 'bim', name: 'Vinh' });
  s.setItem('langta.avatar', '{oops');
  assert.equal(loadAvatar(s), null);
});

// src/keys.js: what a Vietnamese typing tool sends, and the keys the game gets from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function page() {
  const on = {}, down = new Set(), timers = []; let blocked = false;
  const target = { tagName: 'CANVAS', dispatchEvent: (e) => { e.type === 'keydown' ? down.add(e.code) : down.delete(e.code); } };
  vm.runInNewContext(readFileSync(new URL('../src/keys.js', import.meta.url), 'utf8'), { addEventListener: (k, f) => { on[k] = f; }, KeyboardEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } }, setTimeout: (f) => timers.push(f), clearTimeout: (n) => { if (n) timers[n - 1] = null; } });
  const send = (type, key, code = '', tag = target) => { blocked = false; on[type]({ isTrusted: true, key, code, target: tag, preventDefault() {}, stopImmediatePropagation() { blocked = true; } }); if (!blocked && code) type === 'keydown' ? down.add(code) : down.delete(code); return blocked; };
  return { send, keys: () => [...down].join(), wait: () => timers.splice(0).forEach((f) => f?.()) };
}

test('Telex: W held down arrives as ư again and again, and counts as W until it is let go', () => {
  const p = page(); for (let i = 0; i < 5; i++) { p.send('keydown', 'ư'); p.send('keyup', 'ư'); assert.equal(p.keys(), 'KeyW'); }
  p.send('keyup', 'w', 'KeyW'); assert.equal(p.keys(), ''); p.wait(); assert.equal(p.keys(), '');
  p.send('keydown', 'Ư'); assert.equal(p.keys(), 'KeyW', 'with Shift or Caps Lock too'); p.wait(); assert.equal(p.keys(), '', 'and it never sticks');
});

test('every walking key gets through, whatever was typed before it', () => {
  for (const [before, letter, key] of [['', 'á', 'KeyS'], ['ư', 'ứ', 'KeyS'], ['á', 'ắ', 'KeyW'], ['', 'ă', 'KeyW'], ['', 'đ', 'KeyD'], ['', 'â', 'KeyA'], ['ư', 'w', 'KeyW']]) { const p = page(); if (before) p.send('keydown', before); p.send('keydown', letter); assert.equal(p.keys(), key, `${before} then ${letter}`); }
});

test('a browser that names the letter only in the keypress works too', () => { const p = page(); assert.ok(p.send('keydown', 'Unidentified')); p.send('keypress', 'ư'); assert.equal(p.keys(), 'KeyW'); });

test('ordinary keys and text fields are left alone', () => {
  const p = page(); assert.equal(p.send('keydown', 'w', 'KeyW'), false); assert.equal(p.keys(), 'KeyW'); assert.equal(p.send('keydown', 'Backspace'), false); assert.equal(p.send('keydown', 'ư', '', { tagName: 'INPUT' }), false);
});

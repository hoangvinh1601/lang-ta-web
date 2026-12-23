// src/guard.js run against a pretend browser whose screen and speed the test decides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/guard.js', import.meta.url), 'utf8');
function browser(store = {}) {
  let queue = [], now = 1000; const on = {}, body = [], el = () => ({ style: {}, appendChild() {} });
  const w = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, performance: { now: () => now }, location: { reloads: 0, reload() { this.reloads++; } }, Math, JSON, Map, Array, setTimeout,
    requestAnimationFrame: (f) => { queue.push(f); }, addEventListener: (k, f) => { on[k] = f; }, document: { body: { appendChild: (c) => body.push(c) }, createElement: el } };
  w.window = w; vm.runInNewContext(code, w);
  let drawn = 0; const loop = () => { drawn++; w.requestAnimationFrame(loop); }; w.requestAnimationFrame(loop);
  const run = (secs, gap) => { const was = drawn, end = now + secs * 1000; for (let i = 0; now < end; i++) { now += typeof gap === 'function' ? gap(i) : gap; const q = queue; queue = []; q.forEach((f) => f(now)); } return drawn - was; };
  return { w, on, body, store, run, G: w.langtaGuard };
}
const KEY = 'langta.guard', lose = (b, target = {}) => b.on.webglcontextlost({ target, preventDefault() {}, stopImmediatePropagation() {} });

test('starts light, climbs one level at a time while frames stay smooth, and starts there next time', () => {
  const b = browser(); assert.equal(b.G.level, 1);
  b.run(11, 16.7); assert.equal(b.G.level, 1); b.run(4, 16.7); assert.equal(b.G.level, 2); b.run(12, 16.7); assert.equal(b.G.level, 3);
  assert.equal(browser(b.store).G.level, 3);
});

test('steps down within seconds when one frame in six is dropped, and does not go back up in this visit', () => {
  const b = browser({ 'langta.guard': '{"level":3}' }); b.run(7, (i) => (i % 6 ? 16.7 : 33.4)); assert.equal(b.G.level, 2);
  b.run(60, 16.7); assert.equal(b.G.level, 2);
  b.G.reset(); b.run(12, 16.7); assert.equal(b.G.level, 3, 'unless the player asks for full graphics');
});

test('one hitch, or a while in another tab, changes nothing', () => {
  const b = browser({ 'langta.guard': '{"level":2}' }); b.run(5, 16.7); b.run(0.1, 400); b.run(1, 5000); b.run(3, 16.7); assert.equal(b.G.level, 2);
});

test('lost graphics stop the game with a message; it never reloads by itself, and opens light next time', () => {
  const b = browser({ 'langta.guard': '{"level":3}' }); b.run(3, 16.7); lose(b); b.run(0.1, 16.7);
  assert.ok(b.run(5, 16.7) <= 1); assert.equal(b.w.location.reloads, 0); assert.equal(b.body.length, 1); assert.equal(browser(b.store).G.level, 0);
  const own = browser(); lose(own, { langtaDone: true }); assert.ok(own.run(2, 16.7) > 100, 'a scene we closed ourselves is no fault');
});

test('whatever an older build or a broken save left behind, the level is a level and still moves', () => {
  for (const [old, level] of [[undefined, 1], ['{"open":true,"day":"Wed Dec 23 2026"}', 1], ['{"open":true,"level":3,"bad":2}', 3], ['{"level":', 1], ['null', 1], ['7', 1], ['{"level":9}', 1], ['{"level":-1}', 1], ['{"level":1.5}', 1], ['{"level":"2"}', 1], ['{"light":true}', 0], ['{"light":true,"level":2}', 0]]) {
    const b = browser(old === undefined ? {} : { [KEY]: old }); assert.equal(b.G.level, level, `${old}`);
    b.run(60, 16.7); assert.equal(b.G.level, level ? 3 : 0, `${old}: climbs`); b.run(20, 50); assert.equal(b.G.level, 0, `${old}: and comes down`);
  }
});

test('after lost graphics the lightest level stays, however smooth, until the player asks for full graphics', () => {
  const b = browser({ [KEY]: '{"level":2}' }); b.run(3, 16.7); lose(b);
  const again = browser(b.store); again.run(60, 16.7); assert.equal(again.G.level, 0);
  const third = browser(again.store); third.run(60, 16.7); assert.equal(third.G.level, 0);
  third.G.reset(); assert.equal(browser(third.store).G.level, 0); third.run(40, 16.7); assert.equal(third.G.level, 3); assert.equal(browser(third.store).G.level, 3);
});

test('a fast screen gets about 60 to 80 even frames a second, not 144; a slower one gets all it can show', () => {
  for (const [hz, want] of [[60, 60], [75, 75], [100, 100], [120, 60], [144, 72], [165, 82.5], [240, 60]]) { const b = browser(); b.run(3, 1000 / hz); const n = b.run(4, 1000 / hz) / 4; assert.ok(Math.abs(n - want) < 1.5, `${hz} Hz: ${n}`); }
  const busy = browser(); busy.run(3, 1000 / 144); assert.ok(busy.run(4, (i) => 9 + (i * 7 % 5)) / 4 > 80, 'a frame that already took longer than a refresh is never followed by a skipped one');
});

// The safe start: src/guard.js run against a pretend browser whose screen and speed the test decides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/guard.js', import.meta.url), 'utf8');
function browser(store = {}) {
  let queue = [], now = 1000; const on = {}, body = [];
  const el = () => ({ style: {}, appendChild(c) { (this.kids ||= []).push(c); }, remove() { body.splice(body.indexOf(this), 1); } });
  const w = {
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, performance: { now: () => now }, Event: class { constructor(type) { this.type = type; } },
    requestAnimationFrame: (f) => { queue.push(f); }, addEventListener: (k, f) => (on[k] ||= []).push(f), dispatchEvent: (e) => (on[e.type] || []).forEach((f) => f(e)),
    document: { hidden: false, body: { appendChild: (c) => body.push(c) }, createElement: el, addEventListener: (k, f) => (on[k] ||= []).push(f) }, navigator: {}, location: { reloads: 0, reload() { this.reloads++; } }, setTimeout, Math, JSON, Date, Map, Array, Proxy,
  };
  w.window = w; vm.runInNewContext(code, w);
  let drawn = 0; const loop = () => { drawn++; w.requestAnimationFrame(loop); }; w.requestAnimationFrame(loop);
  // run for `secs` on a screen of `hz`, each drawn frame taking `cost` ms of the machine
  const run = (secs, hz, cost = 1) => { const was = drawn, end = now + secs * 1000; while (now < end) { const before = drawn; now += 1000 / hz; const q = queue; queue = []; q.forEach((f) => f(now)); if (drawn > before && cost > 1000 / hz) now += Math.ceil(cost / (1000 / hz) - 1) * (1000 / hz); } return (drawn - was) / secs; };
  return { w, on, body, store, run, G: w.langtaGuard, state: () => JSON.parse(store['langta.guard']) };
}

test('a first visit starts light and climbs one level at a time while frames stay smooth', () => {
  const b = browser(); assert.equal(b.G.level, 1);
  b.run(9, 60); assert.equal(b.G.level, 1); b.run(5, 60); assert.equal(b.G.level, 2); b.run(12, 60); assert.equal(b.G.level, 3);
  assert.equal(browser(b.store).G.level, 3, 'the next visit starts where this one ran well');
  const cut = browser(); cut.run(5, 60); assert.equal(browser(cut.store).G.level, 0, 'a visit cut short by a crash: the next start is the lightest');
});

test('drawing never runs past about 60 frames a second, and stays evenly spaced', () => {
  for (const [hz, want] of [[60, 60], [75, 75], [120, 60], [144, 72], [165, 55], [240, 60]]) { const b = browser(); b.run(3, hz); assert.ok(Math.abs(b.run(4, hz) - want) < 2, `${hz} Hz`); }
});

test('late frames step the level down, and a level that failed is not tried again that day', () => {
  const b = browser(); b.run(26, 60); assert.equal(b.G.level, 3);
  b.run(8, 60, 30); assert.ok(b.G.level < 3); const at = b.G.max; b.run(60, 60); assert.equal(b.G.level, at);
  b.on.pagehide.forEach((f) => f()); assert.ok(browser(b.store).G.max <= at);
});

test('a lost graphics context stops the game and never reloads by itself', () => {
  const b = browser(); b.run(3, 60); const e = { target: {}, preventDefault() {}, stopImmediatePropagation() {} };
  b.on.webglcontextlost[0](e); assert.equal(b.run(5, 60), 0); assert.equal(b.w.location.reloads, 0); assert.equal(b.body.length, 1);
  const again = browser(b.store); assert.equal(again.G.level, 0); again.run(40, 60); assert.equal(again.G.level, 0, 'stays light until the player asks for more');
  const own = browser(); own.on.webglcontextlost[0]({ ...e, target: { langtaDone: true } }); assert.ok(own.run(2, 60) > 50, 'a scene we closed ourselves is no fault');
});

test('a hidden tab draws nothing', () => {
  const b = browser(); b.run(3, 60); b.w.document.hidden = true; b.on.visibilitychange[0](); assert.equal(b.run(5, 60), 0);
  b.w.document.hidden = false; b.on.visibilitychange[0](); assert.ok(b.run(5, 60) > 50);
});

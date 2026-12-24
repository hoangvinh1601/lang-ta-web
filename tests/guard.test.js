// src/guard.js run against a pretend browser whose screen and speed the test decides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/guard.js', import.meta.url), 'utf8');
const world = () => ({ all: [], held: 0 }); // windows of one browser: they share what is stored, and a lock lives as long as a window that holds it
function browser(store = {}, { of = world(), hidden = false, day = new Date(2026, 11, 24) } = {}) {
  let queue = [], now = 1000; const lists = {}, body = [], el = () => { const e = { style: {}, appendChild() {}, remove() { body.splice(body.indexOf(e), 1); } }; return e; }, listen = (k, f) => { (lists[k] ||= []).push(f); };
  const on = new Proxy({}, { get: (_, k) => (e = {}) => (lists[k] || []).forEach((f) => f(e)) }), D = { hidden, body: { appendChild: (c) => body.push(c) }, createElement: el, addEventListener: listen };
  const locks = { request: async (name, how, f) => { if (how.ifAvailable) return f(of.held ? null : {}); of.held++; b.holds = true; } };
  const w = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { const was = store[k]; store[k] = v; if (was !== v) for (const o of of.all) if (o !== b) o.on.storage({ key: k, newValue: v }); } }, performance: { now: () => now }, location: { reloads: 0, reload() { this.reloads++; } }, Math, JSON, Map, Array, setTimeout, Date: class extends Date { constructor() { super(day); } }, Event: class { constructor(type) { this.type = type; } }, dispatchEvent: (e) => on[e.type](e), navigator: { locks }, langtaOpen: true,
    requestAnimationFrame: (f) => { queue.push(f); }, addEventListener: listen, document: D };
  const b = { w, on, body, store, D, die() { if (b.holds) of.held--; of.all.splice(of.all.indexOf(b), 1); }, close() { on.pagehide(); b.die(); } }; of.all.push(b);
  w.window = w; vm.runInNewContext(code, w);
  let drawn = 0; const loop = () => { drawn++; w.requestAnimationFrame(loop); }; w.requestAnimationFrame(loop);
  const run = (secs, gap) => { const was = drawn, end = now + secs * 1000; for (let i = 0; now < end; i++) { now += typeof gap === 'function' ? gap(i) : gap; const q = queue; queue = []; q.forEach((f) => f(now)); } return drawn - was; };
  return Object.assign(b, { run, G: w.langtaGuard });
}

const KEY = 'langta.guard', lose = (b) => b.on.webglcontextlost({ preventDefault() {}, stopImmediatePropagation() {} });
test('starts light, climbs one level at a time while frames stay smooth, and starts there next time', () => {
  const b = browser(); assert.equal(b.G.level, 1);
  b.run(11, 16.7); assert.equal(b.G.level, 1); b.run(4, 16.7); assert.equal(b.G.level, 2); b.run(12, 16.7); assert.equal(b.G.level, 3); b.close();
  assert.equal(browser(b.store).G.level, 3);
});

test('steps down within seconds when one frame in six is dropped, and does not go back up in this visit', () => {
  const b = browser({ 'langta.guard': '{"level":3}' }); b.run(9, (i) => (i % 6 ? 16.7 : 33.4)); assert.equal(b.G.level, 2);
  b.run(60, 16.7); assert.equal(b.G.level, 2);
  b.G.reset(); b.run(12, 16.7); assert.equal(b.G.level, 3, 'unless the player asks for full graphics');
});

test('one hitch, or a while in another tab, changes nothing', () => {
  const b = browser({ 'langta.guard': '{"level":2}' }); b.run(5, 16.7); b.run(0.1, 400); b.run(1, 5000); b.run(3, 16.7); assert.equal(b.G.level, 2);
});

const hitches = (b, ms, times, gap = 16.7) => { for (let i = 0; i < times; i++) { b.run(7, gap); b.run(0.01, ms); } b.run(7, gap); };
test('hitches of any length, now and then, are not slowness: the level stays, now and in the next visit', () => {
  for (const ms of [120, 230, 300, 600, 900]) { const b = browser({ [KEY]: '{"level":3}' }); hitches(b, ms, 10); assert.equal(b.G.level, 3, `${ms} ms`); b.close(); assert.equal(browser(b.store).G.level, 3, `${ms} ms, next time`); }
});
test('smooth is smooth on a screen of 48, 50, 60 or 144 Hz; half its pictures missing is not', () => {
  for (const hz of [48, 50, 59.94, 60, 75, 100, 120, 144, 165]) {
    const b = browser(); b.run(40, 1000 / hz); assert.equal(b.G.level, 3, `${hz} Hz climbs`); hitches(b, 300, 3, 1000 / hz); assert.equal(b.G.level, 3, `${hz} Hz with hitches`);
    b.run(40, Math.ceil(24 / (1000 / hz)) * 1000 / hz); assert.equal(b.G.level, 0, `${hz} Hz, slow for long`);
  }
});
test('a level that ran well and then was slow for a while is left for this visit only; one that was slow from the start, for the day', () => {
  const b = browser({ [KEY]: '{"level":3}' }); b.run(30, 16.7); b.run(6, 40); assert.equal(b.G.level, 2); b.run(60, 16.7); assert.equal(b.G.level, 2); b.close();
  const c = browser(b.store); c.run(30, 16.7); assert.equal(c.G.level, 3); c.close(); const d = browser(c.store); d.run(9, 40); assert.equal(d.G.level, 2); d.close();
  const e = browser(d.store); e.run(60, 16.7); assert.equal(e.G.level, 2);
});
test('lost graphics stop the game with a message; it never reloads by itself, and opens light next time', () => {
  const b = browser({ 'langta.guard': '{"level":3}' }); b.run(3, 16.7); lose(b); b.run(0.1, 16.7);
  assert.ok(b.run(5, 16.7) <= 1); assert.equal(b.w.location.reloads, 0); assert.equal(b.body.length, 1); assert.equal(browser(b.store).G.level, 0);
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

// ---------- a window that died, a level that failed, two windows ----------
const soon = () => new Promise((r) => setTimeout(r)); // the lock answers a moment later
test('a visit that dies while a level is on trial makes the next one start below it, today; a goodbye, or ten good seconds, does not', async () => {
  const store = {}, of = world(), first = browser(store, { of }); await soon(); first.run(30, 16.7); assert.equal(first.G.level, 3); first.close(); // level 3 worked
  const froze = browser(store, { of }); await soon(); assert.equal(froze.G.level, 3); froze.run(5, 16.7); froze.die();
  const next = browser(store, { of }); await soon(); assert.equal(next.G.level, 2); next.run(60, 16.7); assert.equal(next.G.level, 2, 'not tried again today'); next.close();
  const calm = browser(store, { of }); await soon(); assert.equal(calm.G.level, 2, 'once, not every time'); calm.close();
  const morning = browser(store, { of, day: new Date(2026, 11, 25) }); await soon(); morning.run(20, 16.7); assert.equal(morning.G.level, 3, 'a new day, a new try'); morning.close();
  for (const [what, end] of [['closed at once', (b) => { b.run(1, 16.7); b.close(); }], ['killed after a while', (b) => { b.run(14, 16.7); b.die(); }], ['put away on a phone, then killed', (b) => { b.run(1, 16.7); b.D.hidden = true; b.on.visibilitychange(); b.die(); }]]) {
    const b = browser(store, { of, day: new Date(2026, 11, 25) }); await soon(); end(b); const after = browser(store, { of, day: new Date(2026, 11, 25) }); await soon(); assert.equal(after.G.level, 3, what); after.close();
  }
});
test('dying while a level is tried for the first time counts too; so does the first level', async () => {
  const store = {}, of = world(), b = browser(store, { of }); await soon(); b.run(15, 16.7); assert.equal(b.G.level, 2); b.die();
  const c = browser(store, { of }); await soon(); assert.equal(c.G.level, 1); c.run(60, 16.7); assert.equal(c.G.level, 1); c.close();
  const s2 = {}, o2 = world(), d = browser(s2, { of: o2 }); await soon(); d.run(2, 16.7); d.die(); const e = browser(s2, { of: o2 }); await soon(); assert.equal(e.G.level, 0);
});
test('a level that failed is not tried again in the next visit of the day', () => {
  const store = {}, slow = (b) => (i) => (b.G.level >= 2 ? 40 : 16.7), b = browser(store); b.run(30, slow(b)); assert.equal(b.G.level, 1); b.close();
  const c = browser(store); let high = 0; for (let i = 0; i < 60; i++) { c.run(1, slow(c)); high = Math.max(high, c.G.level); } assert.equal(high, 1);
  c.G.reset(); c.close(); const d = browser(store); d.run(60, 16.7); assert.equal(d.G.level, 3, 'after the player asked for full graphics');
});
test('two windows: the one you came to last draws, the other waits with a word and goes on at a press; nobody is taken for dead', async () => {
  const store = {}, of = world(), a = browser(store, { of }); await soon(); assert.ok(a.run(2, 16.7) > 100); const b = browser(store, { of }); await soon();
  assert.equal(b.G.level, 1, 'the first is still there'); assert.equal(a.run(2, 16.7), 0); assert.ok(b.run(2, 16.7) > 100); assert.equal(a.body.length, 1); assert.equal(b.body.length, 0);
  a.on.click(); assert.ok(a.run(2, 16.7) > 100); assert.equal(b.run(2, 16.7), 0); assert.equal(a.body.length, 0); assert.equal(b.body.length, 1);
  a.close(); b.on.focus(); assert.ok(b.run(2, 16.7) > 100); assert.equal(b.body.length, 0);
  const back = browser(store, { of, hidden: true }); await soon(); assert.ok(b.run(2, 16.7) > 100, 'one opened in the background takes nothing'); back.D.hidden = false; back.on.visibilitychange(); assert.ok(back.run(2, 16.7) > 100); assert.equal(b.run(1, 16.7), 0);
});
test('a window that gets its turn back opens the page again when the save has changed meanwhile, once, and never after lost graphics', () => {
  const store = {}, of = world(), a = browser(store, { of }), b = browser(store, { of }); let changed = false; a.G.old = () => changed;
  a.on.focus(); b.on.focus(); assert.equal(a.w.location.reloads, 0, 'nothing new'); changed = true; assert.equal(a.w.location.reloads, 0, 'not while it rests');
  a.on.focus(); a.on.click(); assert.equal(a.w.location.reloads, 1); assert.equal(a.run(1, 16.7), 0, 'the old page draws no more');
  const c = browser(store, { of }); c.G.old = () => true; lose(c); c.on.focus(); c.on.click(); assert.equal(c.w.location.reloads, 0);
});
test('48 frames on a 144 Hz screen is not smooth, and a machine that needs over a second for each frame steps down', () => {
  const b = browser({ [KEY]: '{"level":3}' }); b.run(3, 6.94); b.run(30, (i) => (i % 40 ? 20.83 : 6.94)); assert.equal(b.G.level, 0);
  const c = browser({ [KEY]: '{"level":3}' }); c.run(60, 1200); assert.equal(c.G.level, 0);
});

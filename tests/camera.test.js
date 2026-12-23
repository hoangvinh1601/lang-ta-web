import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { follow, sees, cover, BUILT, SOLIDS, TREES, VIEW } from '../src/game/camera.js';
import { PROPS, RADIUS, FLOOR_Y, WALLED, groundY, insideOf, stepPlayer } from '../src/game/village.js';

const settle = (x, z, yaw) => { const p = stepPlayer({ x, z, face: 0 }, 0, 0, 0.01).p, at = { x: p.x, y: groundY(p.x, p.z), z: p.z }, c = {}; for (let i = 0; i < 25; i++) follow(c, at, yaw, 0.1); return { c, at }; };

test('beside, under the eaves of and inside every building you are in plain view, wherever you look', () => {
  const bad = [];
  for (const P of PROPS.filter((q) => BUILT[q.kind])) {
    const b = cover(P), W = WALLED[P.kind];
    const spots = [[0, b.hz + 0.6], [b.hx + 0.6, 0], [0, -b.hz - 0.6], [-b.hx - 0.6, 0], [b.hx, b.hz], [-b.hx, -b.hz], [1.4, b.hz * 0.8], [0, b.hz + 4]];
    if (W) spots.push([0, 0], [W.w / 2 - 0.7, W.d / 2 - 0.7], [0.7 - W.w / 2, 0.7 - W.d / 2], [0, W.d / 2]);
    for (const [ox, oz] of spots) for (let a = 0; a < 6.2; a += 0.785) {
      const { c, at } = settle(b.x + ox * b.c + oz * b.s, b.z - ox * b.s + oz * b.c, a);
      if (!sees(c, at)) bad.push(`${P.kind} ${ox.toFixed(1)},${oz.toFixed(1)} yaw ${a.toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []); // about 2,500 views
});

test('anywhere in the village: in plain view, never overhead outdoors, always at the same distance', () => {
  let hidden = 0, seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * 6.3, r = Math.sqrt(rnd()) * (RADIUS - 2), { c, at } = settle(Math.cos(a) * r, Math.sin(a) * r, rnd() * 6.3);
    if (!sees(c, at)) hidden++;
    if (!insideOf(at.x, at.z)) assert.ok(c.tilt < 1.1 && c.tilt > 0.1, `tilt ${c.tilt}`);
    assert.ok(Math.abs(c.d - (insideOf(at.x, at.z) ? 6.2 : VIEW.d)) < 0.1, `distance ${c.d}`);
  }
  assert.equal(hidden, 0);
});

test('a building only turns to a veil while it is in the way, and always as a whole', () => {
  const H = PROPS.find((p) => p.kind === 'house'), r = H.rot || 0, at = { x: H.x + Math.sin(r) * 4.6, y: 0, z: H.z + Math.cos(r) * 4.6 }, c = {};
  for (let i = 0; i < 30; i++) follow(c, at, r, 0.05); // the house is behind you: the camera looks through it
  const v = c.veils.get(H); assert.ok(v && Object.values(v).every((k) => k === v.roof && k > 0.5));
  for (let i = 0; i < 60; i++) follow(c, at, r + Math.PI, 0.05); // turned round: it stands in front of you, solid
  assert.equal(c.veils.has(H), false);
});

// The player's picture of 23 December (Godot build): a palm in between had a piece of its trunk cut out, its leaves solid.
test('a tree in the way fades as one thing, and comes back when it is out of the way', () => {
  const at = { x: -16.9, y: 0, z: 19.7 }, c = {}, palm = TREES.findIndex((T) => T.kind === 'palm' && Math.hypot(T.x + 17.4, T.z - 21.6) < 0.2), yaw = 178 * Math.PI / 180;
  for (let i = 0; i < 30; i++) follow(c, at, yaw, 0.05);
  assert.equal(c.thin.get(palm), 0.75); assert.ok(Math.abs(c.d - VIEW.d) < 0.01);
  for (let i = 0; i < 60; i++) follow(c, at, yaw + Math.PI, 0.05);
  assert.equal(c.thin.has(palm), false);
  const src = readFileSync(new URL('../src/render/veil.js', import.meta.url), 'utf8');
  assert.match(src, /#ifdef VEIL_LEAF\n  return vThin;/); // one number for all of it: nothing depends on where on the screen a point is
});

test('floors stay when a building fades', () => { for (const [k, y] of Object.entries(FLOOR_Y)) assert.ok(cover({ kind: k, x: 0, z: 0 }).y > y); });
test('the camera knows every building and tree', () => assert.ok(SOLIDS.length > 300 && SOLIDS.every((S) => S.h || S.y1 > S.y0)));

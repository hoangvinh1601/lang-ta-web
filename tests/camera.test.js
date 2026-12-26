import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { follow, sees, hit, openWalls, crowded, BUILT, SOLIDS, VIEW, YARD } from '../src/game/camera.js';
import { newDoor, stepDoor, facing } from '../src/game/door.js';
import { PROPS, RADIUS, WALLED, groundY, insideOf, stepPlayer, behindHedge, NPCS, SPOTS } from '../src/game/village.js';
import { ACTS } from '../src/game/acts.js';
import { FLAGS } from '../src/game/drift.js';

const DT = 1 / 60, stand = (x, z) => { const p = stepPlayer({ x, z, face: 0 }, 0, 0, 0.01).p; return { x: p.x, y: groundY(p.x, p.z), z: p.z }; };
const settle = (x, z, yaw) => { const at = stand(x, z), c = {}, room = insideOf(at.x, at.z); for (let i = 0; i < 40; i++) follow(c, at, yaw, 0.05, { room }); return { c, at }; };
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// a walk of so many seconds, through doors as in the game; look(c, at, k, D) sees every frame that is not quite dark
function walk(x, z, yaw, seconds, look, mx = Math.sin(yaw), mz = Math.cos(yaw)) {
  let p = { ...stand(x, z), face: 0 }; const c = {}, D = newDoor(); D.room = insideOf(p.x, p.z); if (D.room) yaw = facing(D.room);
  for (let k = 0; k < seconds * 60; k++) {
    const q = stepPlayer(p, mx, mz, DT, 0).p, vel = { x: (q.x - p.x) / DT, z: (q.z - p.z) / DT }, was = D.room; p = q; if (stepDoor(D, p, vel, DT)) yaw = facing(D.room || was); const at = { x: p.x, y: groundY(p.x, p.z), z: p.z };
    follow(c, at, yaw, DT, { vel, room: D.room }); if (D.dark < 1) look(c, at, k, D);
  }
  return D;
}

test('beside, under the eaves of and inside every building you are in plain view, wherever you look', () => {
  const bad = []; let n = 0;
  for (const P of PROPS.filter((q) => BUILT[q.kind])) {
    const W = WALLED[P.kind] || { w: 3, d: 2.4 }, c0 = Math.cos(P.rot || 0), s0 = Math.sin(P.rot || 0), hx = W.w / 2 + 1.2, hz = W.d / 2 + 1.3;
    const spots = [[0, hz], [hx, 0], [0, -hz], [-hx, 0], [hx, hz], [-hx, -hz], [1.4, hz - 0.5], [0, hz + 4]]; if (WALLED[P.kind]) spots.push([0, 0], [W.w / 2 - 0.8, W.d / 2 - 0.8], [0, W.d / 2]);
    for (const [ox, oz] of spots) for (let a = 0; a < 6.2; a += 0.785) {
      const x = P.x + ox * c0 + oz * s0, z = P.z - ox * s0 + oz * c0; if (!WALLED[P.kind] && Math.hypot(ox, oz) < (P.r || 0)) continue; // where nobody can stand
      const { c, at } = settle(x, z, a); n++; if (!sees(c, at)) bad.push(`${P.kind} ${ox.toFixed(1)},${oz.toFixed(1)} yaw ${a.toFixed(1)}`);
    }
  }
  assert.ok(n > 900 && bad.length <= n * 0.005, `${bad.length} of ${n}: ${bad.slice(0, 8).join('; ')}`);
});

// The garden behind the hedge is shut, but a jump takes you in. There the leaves are all round you, so what counts is how many of them the camera looks through.
test('in the garden of every house, among its bananas: no trunk before you and hardly any leaves, wherever you look', () => {
  const bad = []; let n = 0;
  for (const P of PROPS.filter((q) => q.kind === 'house')) for (const [, bx, bz, s] of YARD.filter(([kind]) => kind === 'chuoi')) for (let b = 0; b < 6.2; b += 0.785) for (const far of [0.7, 1.1]) {
    const c0 = Math.cos(P.rot || 0), s0 = Math.sin(P.rot || 0), ox = bx + Math.sin(b) * far, oz = bz + Math.cos(b) * far, x = P.x + ox * c0 + oz * s0, z = P.z - ox * s0 + oz * c0, me = stand(x, z); if (Math.hypot(me.x - x, me.z - z) > 0.05) continue;
    for (let a = 0; a < 6.2; a += 1.57) { const { c, at } = settle(x, z, a); n++; const trunk = { x: P.x + bx * c0 + bz * s0, z: P.z - bx * s0 + bz * c0 }, dx = c.x - at.x, dz = c.z - at.z, l = Math.hypot(dx, dz), k = Math.max(0, Math.min(1, ((trunk.x - at.x) * dx + (trunk.z - at.z) * dz) / l / l)), off = Math.hypot(at.x + dx * k - trunk.x, at.z + dz * k - trunk.z); if (off < 0.35 * s) bad.push(`${P.x},${P.z} ${ox.toFixed(1)},${oz.toFixed(1)} yaw ${a.toFixed(1)}: ${off.toFixed(2)} m past the trunk`); }
  }
  assert.ok(n > 400 && !bad.length, `${bad.length} of ${n}: ${bad.slice(0, 6).join('; ')}`);
});

test('anywhere in the village: in plain view and never closer than a room\'s width', () => {
  let hidden = 0, close = 0;
  for (let i = 0; i < 700; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * (RADIUS - 2), x = Math.cos(a) * r, z = Math.sin(a) * r; if (behindHedge(x, z)) continue; const { c, at } = settle(x, z, rnd() * 6.3); if (!sees(c, at)) hidden++; if (c.real < 2.5) close++; }
  assert.deepEqual([hidden, close], [0, 0]);
});

// A villager's back once filled the picture: the camera knew houses and trees, but not people (nor the flags of the bridge).
test('standing or dancing among villagers, by a sign or a flag: nobody and nothing hides your face or your body, wherever you look', () => {
  const still = NPCS.filter((n) => n.move.type === 'still').map((n) => ({ x: n.move.x, y: groundY(n.move.x, n.move.z), z: n.move.z })), bad = []; let n = 0;
  const covers = (q, o, c) => { for (let k = 0; k <= 1; k += 0.01) if (Math.hypot(o.x + (c.x - o.x) * k - q.x, o.z + (c.z - o.z) * k - q.z) < 0.45 && Math.abs(o.y + (c.y - o.y) * k - q.y - 0.95) < 0.95) return true; return false; }; // counted out along the line, not by the camera's own sums
  const look = (name, x, z, extra) => { const at = stand(x, z), people = still.filter((q) => Math.hypot(q.x - at.x, q.z - at.z) < 10); if (behindHedge(at.x, at.z) || insideOf(at.x, at.z)) return;
    for (let a = 0; a < 6.2; a += 0.785) { const c = {}; for (let i = 0; i < 40; i++) follow(c, at, a, 0.05, { people, ...extra }); n++; const o = [1.6, 1].map((h) => ({ x: at.x, y: at.y + h, z: at.z })); if (o.some((p) => people.some((q) => covers(q, p, c))) || !sees(c, at)) bad.push(`${name} ${at.x.toFixed(1)},${at.z.toFixed(1)} yaw ${a.toFixed(1)}`); } };
  for (const q of still) for (let b = 0; b < 6.2; b += 0.785) for (const far of [1.4, 2.6]) look('beside', q.x + Math.sin(b) * far, q.z + Math.cos(b) * far);
  const cast = ACTS.dance.cast.map((id) => NPCS.find((q) => q.id === id).move).map((m) => ({ x: m.x, y: groundY(m.x, m.z), z: m.z })), stage = SPOTS.find((s) => s.kind === 'dance'); look('dancing', stage.x, stage.z, { cast });
  for (const F of FLAGS) for (let b = 0; b < 6.2; b += 0.785) look('flag', F.x + Math.sin(b) * 1.6, F.z + Math.cos(b) * 1.6);
  assert.ok(n > 1500 && bad.length <= n * 0.005, `${bad.length} of ${n}: ${bad.slice(0, 12).join('; ')}`);
});

test('walking anywhere: you stay in view, the picture turns softly and does not swing to and fro', () => {
  let frames = 0, hidden = 0, flips = 0, fro = 0, trunk = 0; const thin = SOLIDS.filter((S) => S.thin);
  for (let w = 0; w < 30; w++) {
    const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; if (behindHedge(x, z)) continue; let last = 0, before = null, at0 = -999;
    walk(x, z, rnd() * 6.3, 8, (c, at, k) => {
      frames++; if (thin.some((S) => { const dx = S.x - c.x, dz = S.z - c.z, n = Math.hypot(dx, dz); return n < 1.6 && c.y < S.y1 && (dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / n > 0.93; })) trunk++; if (!sees(c, at)) hidden++;
      if (before !== null) assert.ok(Math.abs(c.yaw - before) < 4.2 * DT, 'turns at most 4 rad a second'); before = c.yaw;
      const s = Math.sign(Math.round(c.aim[0] * 10)); if (s && last && s !== last) { flips++; if (k - at0 < 120) fro++; at0 = k; } if (s) last = s;
    });
  }
  assert.ok(hidden < frames * 0.003, `hidden in ${hidden} of ${frames} frames`); assert.ok(trunk < frames * 0.004, `a trunk right in front of the lens in ${trunk} of ${frames} frames`); assert.ok(fro === 0 && flips <= 12, `${flips} changes of side in 30 walks of 8 seconds, ${fro} of them within 2 seconds of the one before`);
});

test('it gives way to your hand, and with nothing near it stands straight behind you', () => {
  const c = {}, at = { x: 0, y: 0, z: 46 }; for (let i = 0; i < 90; i++) follow(c, at, 0, DT); assert.ok(Math.abs(c.off) < 0.01 && Math.abs(c.real - VIEW.d) < 0.1, `${c.off} ${c.real}`);
  const d = {}, near = PROPS.find((p) => p.kind === 'house'); // beside a house it has swung; you turn: the swing goes back into your own direction
  for (let i = 0; i < 90; i++) follow(d, stand(near.x, near.z + 7.2), 0, DT); d.off = 0.8; let yaw = 0; for (let i = 0; i < 60; i++) follow(d, stand(near.x, near.z + 7.2), (yaw += 0.02), DT, { held: 0 }); assert.ok(Math.abs(d.off) < 0.05, `off ${d.off}`);
});

test('your back to a wall and turning round by hand: the lens never goes into the house, your head never fills the picture, and it soon finds a better angle', () => {
  for (const H of PROPS.filter((p) => WALLED[p.kind])) for (const [a, turn] of [[0, 1], [0, -1], [-1.6, 1], [1.6, -1]]) {
    const r = H.rot || 0, z = WALLED[H.kind].d / 2 + 0.7, at = stand(H.x + a * Math.cos(r) + z * Math.sin(r), H.z + z * Math.cos(r) - a * Math.sin(r)), c = {}, walls = BUILT[H.kind](H)[0];
    for (let i = 0; i < 300; i++) {
      const let_go = Math.max(0, i - 220) / 60; follow(c, at, r + turn * Math.min(Math.PI, Math.max(0, i - 120) * 0.0314) + Math.PI, DT, { held: i < 120 ? 9 : let_go });
      assert.ok(walls.some(([x, y, w, k]) => x * c.x + y * c.y + w * c.z > k), `${H.kind} ${H.x},${H.z}: inside the house, frame ${i}`); assert.ok(c.close === c.real < 1.9);
    }
    assert.ok(!c.close && sees(c, at), `${H.kind} ${H.x},${H.z}: still at your head ${c.real}`);
  }
});

test('walking round every house and along its porch, whichever way you look: nothing stands before you for long, you are never seen from above, and the lens is squeezed past a wall only for a moment', () => {
  let frames = 0, above = 0, longest = 0, tightest = 0;
  for (const H of PROPS.filter((p) => WALLED[p.kind])) for (const way of [1, -1]) for (const dy of [0, 1.57, 3.14]) {
    const W = WALLED[H.kind], r = H.rot || 0, at = (a, b) => [H.x + a * Math.cos(r) + b * Math.sin(r), H.z - a * Math.sin(r) + b * Math.cos(r)], z = W.d / 2 + 1.6, [x, back] = H.kind === 'house' ? [7.4, -6.6] : [W.w / 2 + 1.2, -z];
    const ring = [[0.6, z + 2.6], [x, z + 2.6], [x, back], [-x, back], [-x, z + 2.6], [0.6, z + 2.6]]; if (way < 0) ring.reverse(); ring.push([W.w / 2 - 1.2, W.d / 2 + 0.55], [1.2 - W.w / 2, W.d / 2 + 0.55], [0.6, z + 2.6]);
    let p = { ...stand(...at(...ring[0])), face: 0 }, gone = 0, tight = 0; const c = {}, yaw = facing(H) + dy;
    for (const to of ring.slice(1).map((q) => at(...q))) for (let k = 0; k < 400; k++) {
      const dx = to[0] - p.x, dz = to[1] - p.z, n = Math.hypot(dx, dz); if (n < 0.3) break; const q = stepPlayer(p, dx / n, dz / n, DT, 0).p, vel = { x: (q.x - p.x) / DT, z: (q.z - p.z) / DT }; p = q; if (insideOf(p.x, p.z)) continue;
      const a = { x: p.x, y: groundY(p.x, p.z), z: p.z }; follow(c, a, yaw, DT, { vel }); frames++;
      gone = sees(c, a) ? 0 : gone + 1; longest = Math.max(longest, gone); tight = c.close ? tight + 1 : 0; tightest = Math.max(tightest, tight); if (Math.atan2(c.y - a.y - 1, Math.hypot(c.x - a.x, c.z - a.z)) > 0.85) above++;
    }
  }
  assert.ok(longest < 24, `hidden for ${longest} frames`); assert.ok(tightest < 30, `squeezed for ${tightest} frames`); assert.ok(above < frames * 0.002, `from above in ${above} of ${frames}`);
});

// The player's rule: standing outside you never see the inside of a house.
test('round every house, onto its porch, in at the door and out: the room shows only while you are in it', () => {
  for (const P of PROPS.filter((q) => WALLED[q.kind])) {
    const W = WALLED[P.kind], r = P.rot || 0, at0 = (x, z) => [P.x + x * Math.cos(r) + z * Math.sin(r), P.z - x * Math.sin(r) + z * Math.cos(r)], name = `${P.kind} ${P.x},${P.z}`; let hidden = 0, close = 0, frames = 0, swaps = 0, was = null;
    const look = (c, at, k, D) => { frames++; const outer = Math.abs((at.x - P.x) * Math.sin(r) + (at.z - P.z) * Math.cos(r)) > W.d / 2 || Math.abs((at.x - P.x) * Math.cos(r) - (at.z - P.z) * Math.sin(r)) > W.w / 2;
      assert.equal(c.room, D.room); if (outer) assert.equal(D.room, null, `${name}: its room is shown while you are outside`); if (D.room) assert.equal(insideOf(at.x, at.z) || P, D.room); if (D.room !== was) swaps++; was = D.room; if (!sees(c, at)) hidden++; if (c.real < 3) close++; };
    for (let a = 0; a < 6.2; a += 0.785) for (const d of [W.w / 2 + 1.5, W.d / 2 + 2.6]) { const [x, z] = [P.x + Math.sin(a) * d, P.z + Math.cos(a) * d]; if (!behindHedge(x, z) && !insideOf(x, z)) { was = null; walk(x, z, a + 1.57, 1.2, look); } } // round it
    for (const sway of [0, 0.5, -0.5]) { was = null; swaps = 0; const far = W.d / 2 + 5; let D = walk(...at0(-Math.tan(sway) * 5 + (P.kind === 'school' ? 0.6 : 0), far), r + Math.PI + sway, 2.2, look); if (!sway) { assert.equal(D.room, P, `${name}: you get in`); assert.equal(swaps, 1); } } // in, straight and aslant
    was = P; swaps = 0; const D = walk(...(P.kind === 'school' ? at0(0.6, 1.4) : at0(0, 0)), r, 3, look); assert.equal(D.room, null, `${name}: you get out`); assert.equal(swaps, 1); // and out
    assert.ok(hidden <= frames * 0.02 && close <= frames * 0.02, `${name}: hidden in ${hidden}, close in ${close} of ${frames} frames`);
  }
});

test('in the doorway: turning round, stopping and stepping to and fro never leaves you in the dark or in the wrong place', () => {
  const P = PROPS.find((q) => q.kind === 'house'), r = P.rot || 0; let p = { x: P.x + Math.sin(r) * 3.4, z: P.z + Math.cos(r) * 3.4, face: 0 }, dark = 0; const D = newDoor(); let z = 3.4, v = 0;
  for (let k = 0; k < 3600; k++) { if (k % 9 === 0) v = (rnd() - 0.5) * 8; z = Math.max(0.5, Math.min(3.6, z + v * DT)); p = { x: P.x + Math.sin(r) * z, z: P.z + Math.cos(r) * z }; stepDoor(D, p, { x: Math.sin(r) * v, z: Math.cos(r) * v }, DT); z = (p.x - P.x) * Math.sin(r) + (p.z - P.z) * Math.cos(r); if (D.dark === 1) dark++; if (D.dark < 1) { if (z > 2.2) assert.equal(D.room, null); } }
  for (let k = 0; k < 60; k++) stepDoor(D, p, { x: 0, z: 0 }, DT); assert.equal(D.dark, 0); assert.equal(D.room, insideOf(p.x, p.z)); assert.ok(dark < 600, `${dark} dark frames of 3600`);
});

// The player's standing complaint: near a roof the picture must neither fill with the hat nor lose you behind a wall.
test('going in under the eaves and along them: the camera is round in the yard already, never close behind the hat', () => {
  let frames = 0, close = 0, hidden = 0;
  for (const P of PROPS.filter((q) => q.kind === 'house')) for (const dir of [1, -1]) for (const [lx, lz, turn, time] of [[3.7, 2.78, 0.5, 2], [6.5, 7.5, 0.75, 2.4], [7.5, 6, 0.65, 2.6]]) {
    const r = P.rot || 0, x = -dir * lx, look = (c, at) => { frames++; if (c.real < 3) close++; if (!sees(c, at)) hidden++; };
    walk(P.x + x * Math.cos(r) + lz * Math.sin(r), P.z - x * Math.sin(r) + lz * Math.cos(r), r + dir * Math.PI * turn, time, look);
  }
  assert.ok(close <= frames * 0.002, `closer than 3 m in ${close} of ${frames} frames`); assert.ok(hidden <= frames * 0.005, `hidden in ${hidden} of ${frames} frames`);
});

test('no roof, wall or tree takes a large part of the picture', () => {
  const seen = []; for (const P of PROPS.filter((q) => q.kind === 'house')) for (let i = 0; i < 40; i++) { const a = rnd() * 6.3, d = 3 + rnd() * 6, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (behindHedge(x, z)) continue; const { c, at } = settle(x, z, rnd() * 6.3); if (!c.room && !behindHedge(at.x, at.z)) seen.push([crowded(c, at, undefined, 99, 0.85), P.x, P.z, +at.x.toFixed(1), +at.z.toFixed(1), +c.yaw.toFixed(2)]); }
  seen.sort((a, b) => b[0] - a[0]); assert.ok(seen.length > 300 && seen[0][0] < 0.42 && seen.filter((s) => s[0] > 0.3).length <= seen.length * 0.03, `${JSON.stringify(seen.slice(0, 8))}`); // share of the picture
});

test('before a door you see the house straight on, not from a corner: the porch posts you may walk between turn nothing', () => {
  for (const P of PROPS.filter((q) => WALLED[q.kind])) for (const far of [2, 3.5, 4.5, 6]) { const d = WALLED[P.kind].d / 2 + far, r = P.rot || 0, { c } = settle(P.x + d * Math.sin(r), P.z + d * Math.cos(r), r + Math.PI); assert.ok(Math.abs(c.off) < 0.35, `${P.kind} ${P.x},${P.z}, ${far} m before it: turned ${c.off}`); }
});

test('nothing in the village turns see-through any more', () => {
  const src = ['village3d', 'world3d', 'kit'].map((f) => readFileSync(new URL(`../src/render/${f}.js`, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/veil|opacity|alphaHash|discard/.test(src)); assert.ok(SOLIDS.length > 100); assert.equal(hit({ x: 0, z: 0, r: 1, y0: 0, y1: 3 }, { x: 0, y: 1, z: -5 }, { x: 0, y: 0, z: 1 }, 0), 4);
});

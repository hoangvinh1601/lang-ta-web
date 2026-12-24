import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { STANDS, INWAY, CHEERS, START, REACH, fansFor, fieldStands, watch, atLarge, roam } from '../src/game/yard.js';
import { GREEN, NPCS, solidNear } from '../src/game/village.js';
import { MARGIN } from '../src/game/arena.js';
import { GAMES, makeConfig } from '../src/core/modes.js';
import { createGame, stepGame } from '../src/game/game.js';
import { snapshot } from '../src/net/protocol.js';

const glb = readFileSync(new URL('../assets/models/rig/chibi.glb', import.meta.url)), clips = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))).animations.map((a) => a.name);

test('every game has people round it, on free ground, out of the game and of each other', () => {
  for (const game of Object.keys(GREEN)) {
    const S = STANDS[game], [gx, gz] = GREEN[game], all = [...S.seats, S.drum], ids = fansFor(game); assert.equal(new Set(ids).size, 9); assert.equal(S.seats.length, 8);
    all.forEach(([x, z], i) => { for (const o of solidNear(gx + x, gz + z)) assert.ok(Math.hypot(o.x - gx - x, o.z - gz - z) > o.r + 0.4, `${game} ${i}: in ${o.kind}`); for (const [a, b, r] of INWAY[game]) assert.ok(Math.hypot(a - x, b - z) > r + 0.4, `${game} ${i}: in the game`); all.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(a - x, b - z) > 1.2, `${game} ${i}: too close`)); });
  }
  const f = fieldStands(9); for (const [x] of [...f.seats, f.drum]) assert.ok(x < -MARGIN - 1 || x > 9 + MARGIN + 1);
  for (const r of CHEERS) { assert.ok(clips.includes(r.act), r.act); if (r.sound) assert.ok(existsSync(new URL(`../assets/audio/sfx/${r.sound}.mp3`, import.meta.url))); }
});

test('in every game they see it begin and end, and something in between, and never stop the game', () => {
  const seen = {}; for (const [game, G] of Object.entries(GAMES)) { const got = new Set();
    for (let seed = 1; seed < 7; seed++) { const g = createGame(makeConfig({ game, style: G.team ? 'team' : 'classic', pk: 'solo', teamSize: 2, level: 1 }), [], seed), plain = createGame(makeConfig({ game, style: G.team ? 'team' : 'classic', pk: 'solo', teamSize: 2, level: 1 }), [], seed), w = {}; for (let i = 0; i < 9000 && !g.over; i++) { stepGame(g, 0.05); stepGame(plain, 0.05); for (const [what, team] of watch(w, snapshot(g))) { got.add(what); assert.ok([0, 1, 2].includes(team)); assert.ok(CHEERS.some((r) => r.on === what), what); } } for (const e of watch(w, snapshot(g))) got.add(e[0]); assert.deepEqual(snapshot(g), snapshot(plain)); }
    seen[game] = [...got]; assert.ok(got.has('start') && (got.has('won') || got.has('draw')) && got.size > 2, `${game}: ${[...got]}`); }
  for (const [game, what] of [['keo-co', 'beat'], ['keo-co', 'gain'], ['nem-con', 'hit'], ['nem-con', 'miss'], ['nhay-day', 'out'], ['o-an-quan', 'gain'], ['co-ganh', 'gain']]) assert.ok(seen[game].includes(what), `${game} never: ${what}`);
});

test('you walk about only while the game does not need you', () => {
  assert.ok(!atLarge({ game: 'keo-co' }, 'me')); assert.ok(atLarge({ game: 'keo-co', over: true }, 'me')); assert.ok(!atLarge({ game: 'nem-con', current: 'me' }, 'me')); assert.ok(atLarge({ game: 'nem-con', current: 'b1' }, 'me'));
  assert.ok(!atLarge({ game: 'nhay-day', s: { out: {} } }, 'me')); assert.ok(atLarge({ game: 'nhay-day', s: { out: { me: true } } }, 'me')); assert.ok(atLarge({ game: 'co-ganh', turn: 1 }, 'me')); assert.ok(!atLarge({ game: 'caro' }, 'me')); // in the Caro field you walk anyway
});

test('about the yard you go round the game, the people and the drum, and stay near', () => {
  for (const game of Object.keys(GREEN)) for (let a = 0; a < 6.28; a += 0.4) {
    const [gx, gz] = GREEN[game], [sx, sz] = START[game] || [0, 3]; let p = { x: gx + sx, z: gz + sz, face: 0 }; const far = Math.hypot(p.x - gx, p.z - gz); assert.ok(far < REACH);
    for (let i = 0; i < 200; i++) { p = roam(p, Math.sin(a + i * 0.01), Math.cos(a + i * 0.01), 1 / 30, 1, game); assert.ok(Math.hypot(p.x - gx, p.z - gz) <= REACH + 0.01); for (const [x, z] of STANDS[game].seats) assert.ok(Math.hypot(p.x - gx - x, p.z - gz - z) > 0.5, `${game}: through somebody`); }
    for (const [x, z, r] of INWAY[game]) assert.ok(Math.hypot(p.x - gx - x, p.z - gz - z) > r - 0.3, `${game}: in the game`);
  }
  assert.ok(NPCS.length > 9);
});

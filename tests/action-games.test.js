import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConfig } from '../src/core/modes.js';
import { createGame, stepGame } from '../src/game/game.js';
import { snapshot } from '../src/net/protocol.js';
import { ACTION } from '../src/game/action-game.js';
import { tugPlayer } from '../src/game/tug.js';
import { createMini, swap3, placePiece, fits, tapKnot, stepMini } from '../src/game/minis.js';

const run = (g, secs, inputs = () => ({})) => { for (let t = 0; t < secs && !g.over; t += 0.05) stepGame(g, 0.05, inputs(t)); return g; };

test('kéo co: pulling on the "Dô ta" beat wins; mashing runs you out of breath and loses', () => {
  const play = (style, level) => {
    const g = createGame(makeConfig({ game: 'keo-co', level }), [{ id: 'me', name: 'A' }], 3);
    g.s.next = 999;
    let t = 0;
    run(g, 60, () => { t += 0.05; const ph = g.s.beat % 1; const on = ph < 0.03 || ph > 0.985; return style === 'beat' && on ? { me: { move: { tap: true } } } : style === 'mash' && (t * 20) % 3 < 1 ? { me: { move: { tap: true } } } : {}; });
    return g;
  };
  assert.equal(play('beat', 1).winner, 1);
  assert.equal(play('mash', 2).winner, 2);
  assert.equal(play('idle', 2).winner, 2);
});

test('kéo co: mini games stop everyone at random times; teammates get different cards; nobody can pull meanwhile', () => {
  const kinds = new Set(), starts = new Set();
  for (const seed of [9, 10, 11, 12]) {
    const g = createGame(makeConfig({ game: 'keo-co', style: 'team', teamSize: 3, pk: 'team', level: 2 }), [{ id: 'me', name: 'A' }], seed);
    g.players.find((p) => p.id === 'me').bot = true;
    for (let i = 0; i < 4000 && !g.over; i++) {
      const rope = g.s.rope, paused = g.s.pause > 0;
      stepGame(g, 0.05);
      const ev = g.events.splice(0);
      if (paused && g.s.pause > 0) assert.equal(g.s.rope, rope, 'the rope holds still');
      if (ev.some((e) => e.type === 'freeze')) {
        starts.add(Math.round(g.s.pulled));
        for (const t of [1, 2]) {
          const k = g.players.filter((p) => p.team === t).map((p) => g.s.p[p.id].mini);
          assert.equal(new Set(k).size, 3, 'teammates have different cards'); k.forEach((x) => kinds.add(x));
        }
      }
    }
    assert.ok(g.over);
    assert.deepEqual(g.players.filter((p) => p.team === 1).map((p) => g.s.p[p.id].role), ['keo', 'tru', 'ho']);
  }
  assert.deepEqual([...kinds].sort(), ['ghep', 'nut', 'xep']); assert.ok(starts.size > 4);
  const h = createGame(makeConfig({ game: 'keo-co' }), [{ id: 'me', name: 'A' }], 1);
  let stopped = false; // the first stop comes within the first half minute
  run(h, 30, () => { stopped ||= h.s.pause > 0; return {}; });
  assert.ok(stopped || h.over);
});

test('kéo co mini games can all be won', () => {
  const m = createMini('ghep');
  for (let n = 0; n < 50 && !m.done; n++) for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { swap3(m, [x, y], [x + 1, y]); if (y < 4) swap3(m, [x, y], [x, y + 1]); }
  assert.ok(m.ok);
  const b = createMini('xep');
  // a player who looks for the move that closes a line, else drops a piece anywhere
  for (let n = 0; n < 40 && !b.done; n++) {
    let best = null;
    for (let i = 0; i < b.pieces.length; i++) for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      if (!fits(b, b.pieces[i], [x, y])) continue;
      const c = structuredClone({ mat: b.mat, pieces: b.pieces, score: 0, goal: 1, done: false });
      const lines = placePiece(c, i, [x, y]);
      if (!best || lines > best.lines) best = { i, x, y, lines };
    }
    if (!best) break;
    placePiece(b, best.i, [best.x, best.y]);
  }
  assert.ok(b.ok);
  const k = createMini('nut');
  while (!k.done) { if (k.x > k.zone + 0.02 && k.x < k.zone + k.w - 0.02) tapKnot(k); stepMini(k, 0.02); }
  assert.ok(k.ok);
});

test('ném còn: about 0.55 power goes through the ring; three throws each, most hits wins', () => {
  const R = ACTION['nem-con'];
  assert.ok(Math.abs(R.height(0.55) - R.H) < R.HIT); assert.ok(Math.abs(R.height(0.47) - R.H) < R.HIT); assert.ok(Math.abs(R.height(0.3) - R.H) > R.HIT);
  const g = createGame(makeConfig({ game: 'nem-con', level: 1 }), [{ id: 'me', name: 'A' }], 5);
  run(g, 60, () => ({ me: { move: { power: 0.55 } } }));
  assert.equal(g.over, true); assert.equal(g.s.throws.length, 6);
  assert.equal(g.s.throws.filter((x) => x.player === 'me' && x.hit).length, 3);
  assert.ok(snapshot(g).action);
});

test('nhảy dây: who never jumps is out at the first sweep; good jumping keeps you in', () => {
  const g = createGame(makeConfig({ game: 'nhay-day', level: 2 }), [{ id: 'me', name: 'A' }], 7);
  run(g, 3);
  assert.equal(g.s.out.me, true); assert.equal(g.over, true); assert.equal(g.winner, 2);
  const h = createGame(makeConfig({ game: 'nhay-day', level: 1 }), [{ id: 'me', name: 'A' }], 7);
  run(h, 8, () => { const k = h.s.phase % 1; return k > 0.8 && k < 0.86 ? { me: { move: { tap: true } } } : {}; });
  assert.ok(!h.s.out.me); assert.ok(h.players.find((p) => p.id === 'me').points >= 3);
});

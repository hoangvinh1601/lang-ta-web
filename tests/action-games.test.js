import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConfig } from '../src/core/modes.js';
import { makeRng } from '../src/core/rng.js';
import { createGame, stepGame } from '../src/game/game.js';
import { snapshot } from '../src/net/protocol.js';
import { localSession } from '../src/net/session.js';
import { ACTION, JUMP } from '../src/game/action-game.js';
import { tugPlayer, tugSoon } from '../src/game/tug.js';
import { createMini, swap3, placePiece, fits, tapKnot, stepMini, goodSwap, closes, over } from '../src/game/minis.js';

const run = (g, secs, inputs = () => ({})) => { for (let t = 0; t < secs && !g.over; t += 0.05) stepGame(g, 0.05, inputs(t)); return g; };

test('kéo co: pulling on the "Dô ta" beat wins; mashing runs you out of breath and loses', () => {
  const play = (style, level) => {
    const g = createGame(makeConfig({ game: 'keo-co', level }), [{ id: 'me', name: 'A' }], 3);
    Object.assign(g.s, { stops: 1, next: 999 }); // as after the mini game
    let t = 0;
    run(g, 60, () => { t += 0.05; const ph = g.s.beat % 1; const on = ph < 0.03 || ph > 0.985; return style === 'beat' && on ? { me: { move: { tap: true } } } : style === 'mash' && (t * 20) % 3 < 1 ? { me: { move: { tap: true } } } : {}; });
    return g;
  };
  assert.equal(play('beat', 1).winner, 1);
  assert.equal(play('mash', 2).winner, 2); const beginner = [...Array(40)].filter((_, i) => { const rng = makeRng(i + 1), h = createGame(makeConfig({ game: 'keo-co', level: 1 }), [{ id: 'me', name: 'A' }], i + 9); let b = -1, off = 0; run(h, 120, () => { const beat = Math.round(h.s.beat), go = !(h.s.pause > 0) && beat !== b && h.s.beat - beat >= off; if (go) { b = beat; off = (rng() - 0.5) * 0.4; } return h.s.pause > 0 ? { me: { move: { go: true } } } : go ? { me: { move: { tap: true } } } : {}; }); return h.winner === 1; }).length; assert.ok(beginner >= 10, `Dễ: người mới thắng ${beginner} trên 40`);
  assert.equal(play('idle', 2).winner, 2);
});

test('kéo co: the first match starts when you have caught the beat twice, is never lost to a mini game and does not tire you; drumming on the button never wins', () => {
  const start = (more) => createGame(makeConfig({ game: 'keo-co', ...more }), [{ id: 'me', name: 'A' }], 5), tap = { me: { move: { tap: true } } };
  const g = start({ first: true, level: 3 }); run(g, 20); assert.deepEqual([g.s.ready, g.s.pulled, g.s.rope], [2, 0, 0], 'nobody pulls before you are ready');
  let b = -1; run(g, 80, () => { if (g.s.pause > 0) return { me: { move: { mini: false } } }; const now = Math.round(g.s.beat), on = now !== b && g.s.beat >= now; if (on) b = now; return on ? tap : {}; });
  assert.equal(g.winner, 1); assert.equal(g.s.stops, 1); assert.equal(g.s.p.me.stam, 1);
  for (const more of [{ first: true }, { level: 1 }, { level: 2 }]) for (const every of [3, 6]) { const h = start(more); let i = 0; run(h, 200, () => (h.s.pause > 0 ? { me: { move: { mini: true } } } : i++ % every ? {} : tap)); assert.notEqual(h.winner, 1, `bấm loạn, ${JSON.stringify(more)}`); }
});

test('kéo co: every match has a mini game, told of ahead, whoever plays it and however well', () => {
  for (const more of [{ first: true }, { level: 1 }, { level: 2 }, { level: 3 }]) for (const late of [0, 0.2, 9]) for (let seed = 1; seed <= 40; seed++) {
    const g = createGame(makeConfig({ game: 'keo-co', ...more }), [{ id: 'me', name: 'A' }], seed); let b = -1, told = 0; if (more.first) g.s.ready = 0;
    run(g, 150, () => { if (g.s.pause > 0) return { me: { move: { mini: true } } }; if (!g.s.stops && tugSoon(g.s)) told += 0.05; const now = Math.round(g.s.beat), on = now !== b && g.s.beat - now >= late; if (on) b = now; return on ? { me: { move: { tap: true } } } : {}; });
    assert.ok(g.over && g.s.stops > 0 && told > 1.9, `${JSON.stringify(more)}, trễ ${late}, ván ${seed}: ${g.s.stops} mini game, báo trước ${told.toFixed(1)} giây`);
  }
});

test('kéo co: a mini game waits for your first touch as long as you like; with somebody else waiting, twelve seconds', () => {
  const g = createGame(makeConfig({ game: 'keo-co', level: 1 }), [{ id: 'me', name: 'A' }], 3); run(g, 5); g.s.next = 0; run(g, 60); assert.ok(g.s.p.me.mini, 'still there after a minute'); run(g, 0.1, () => ({ me: { move: { go: true } } })); run(g, 14); assert.equal(g.s.pause, 0);
  const two = createGame(makeConfig({ game: 'keo-co', style: 'team', teamSize: 2, level: 2 }), [{ id: 'me', name: 'A' }, { id: 'you', name: 'B' }], 3); run(two, 5); two.s.next = 0; run(two, 27); assert.equal(two.s.pause, 0);
});

test('mini games: the way shown is one that works, and a piece lies where you press', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const g = createMini('ghep', makeRng(seed), 1); assert.ok(swap3(g, ...goodSwap(g.grid)) > 0 && g.ok);
    const m = createMini('xep', makeRng(seed), 1), [i, at] = closes(m); for (const [a, b] of m.pieces[i]) { const q = over(m, i, [at[0] + a, at[1] + b]); assert.ok(q && fits(m, m.pieces[i], q)); }
    placePiece(m, i, at); assert.ok(m.ok);
  }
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

// Every table a player can be dealt, not one drawn by lot: 3554 and 5201 once ran into a table with no swap left.
const TABLES = [3554, 5201, ...Array.from({ length: 300 }, (_, i) => i + 1)];
test('ghép ba can always be won: there is a swap to make until the end', () => {
  const swaps = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { if (x < 4) swaps.push([[x, y], [x + 1, y]]); if (y < 4) swaps.push([[x, y], [x, y + 1]]); }
  for (const seed of TABLES) {
    const m = createMini('ghep', makeRng(seed));
    for (let made = true; made && !m.done;) { made = false; for (const [a, b] of swaps) if (swap3(m, a, b)) made = true; }
    assert.ok(m.ok, `table ${seed}`);
  }
});
test('xếp gạch: one of the pieces you start with closes a line', () => {
  for (const seed of TABLES) {
    const b = createMini('xep', makeRng(seed));
    const closes = b.pieces.some((p, i) => b.mat.some((row, y) => row.some((_, x) => fits(b, p, [x, y]) && placePiece({ ...structuredClone({ mat: b.mat, pieces: b.pieces }), score: 0, goal: 1 }, i, [x, y]) > 0)));
    assert.ok(closes, `table ${seed}`);
  }
});
test('thắt nút: tapping inside the band wins in time', () => {
  for (const seed of TABLES) {
    const k = createMini('nut', makeRng(seed));
    while (!k.done) { if (k.x > k.zone + 0.02 && k.x < k.zone + k.w - 0.02) tapKnot(k); stepMini(k, 0.02); }
    assert.ok(k.ok, `knot ${seed}`);
  }
});

test('ném còn: about 0.55 power goes through the ring; three throws each, most hits wins', () => {
  const R = ACTION['nem-con'];
  assert.ok(Math.abs(R.height(0.55) - R.H) < R.HIT); assert.ok(Math.abs(R.height(0.47) - R.H) < R.HIT); assert.ok(Math.abs(R.height(0.3) - R.H) > R.HIT);
  const g = createGame(makeConfig({ game: 'nem-con', level: 1 }), [{ id: 'me', name: 'A' }], 5);
  run(g, 60, () => ({ me: { move: { power: 0.55 } } }));
  assert.equal(g.over, true); assert.equal(g.s.throws.length, 6);
  assert.equal(g.s.throws.filter((x) => x.player === 'me' && x.hit).length, 3);
  assert.ok(snapshot(g).action);
  const h = createGame(makeConfig({ game: 'nem-con', level: 1 }), [{ id: 'me', name: 'A' }], 5); stepGame(h, 0.05, { me: { move: { power: 0.55 } } }); run(h, 0.9); assert.equal(h.s.throws.length, 0); run(h, 0.2); assert.deepEqual([h.s.throws.length, h.players[0].points], [1, 1]); // it counts when it gets there
});

test('nhảy dây: who never jumps is out at the first sweep that counts, told it was not in time; good jumping keeps you in', () => {
  const g = createGame(makeConfig({ game: 'nhay-day', level: 2 }), [{ id: 'me', name: 'A' }], 7);
  run(g, 1.6); assert.ok(!g.s.out.me); run(g, 2.2);
  assert.equal(g.s.out.me, true); assert.equal(g.over, true); assert.equal(g.winner, 2);
  const h = createGame(makeConfig({ game: 'nhay-day', level: 1 }), [{ id: 'me', name: 'A' }], 7);
  run(h, 8, () => { const k = h.s.phase % 1; return k > 0.8 && k < 0.86 ? { me: { move: { tap: true } } } : {}; });
  assert.ok(!h.s.out.me); assert.ok(h.players.find((p) => p.id === 'me').points >= 3);
});

test('nhảy dây, Dễ: three lives, told each time; pressed a moment early still counts; the computer and Khó have no such luck', () => {
  const alone = (level) => { const g = createGame(makeConfig({ game: 'nhay-day', level }), [{ id: 'me', name: 'A' }], 7); g.players.find((p) => p.bot).bot = false; g.rules = { ...g.rules, bot() {} }; return g; }, trips = (g) => g.events.filter((e) => e.type === 'trip' && e.player === 'me').map((e) => e.left);
  const g = alone(1); run(g, 5.4); assert.deepEqual([trips(g), g.s.out.me, g.over], [[2, 1], undefined, false]); run(g, 2.2); assert.equal(g.s.out.me, true);
  for (const [level, out] of [[1, undefined], [2, true]]) { const h = alone(level); let done = false; run(h, 3.6, () => { const left = (1 - h.s.phase) * h.s.period; if (done || left > JUMP + 0.08) return {}; done = true; return { me: { move: { tap: true } } }; }); assert.deepEqual([h.s.out.me, trips(h).length], [out, 0], `level ${level}`); }
});

test('kéo co: one mini game won counts once, however often the player says so', () => {
  const g = createGame(makeConfig({ game: 'keo-co' }), [{ id: 'me', name: 'A' }], 3), me = g.players.find((p) => p.id === 'me');
  g.s.ready = g.s.next = 0; run(g, 0.2); assert.ok(tugPlayer(g, me).mini, 'a card to play');
  run(g, 1, () => ({ me: { move: { mini: true } } })); assert.equal(me.points, 3);
});

test('Nhảy dây: the computer trips now and then, as often on a fast screen as on a slow one', () => {
  for (const [level, skill] of [[1, 0.95], [2, 0.985]]) for (const hz of [144, 60, 20]) {
    let sweeps = 0, trips = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const g = createGame(makeConfig({ game: 'nhay-day', level }), [{ id: 'me', name: 'A' }], seed), bot = g.players.find((p) => p.bot).id;
      while (!g.over && !g.s.out[bot]) { const was = g.s.jumps; stepGame(g, 1 / hz, g.s.phase % 1 > 0.8 ? { me: { move: { tap: true } } } : {}); sweeps += g.s.jumps - was; }
      if (g.s.out[bot]) trips++;
    }
    const usual = sweeps * (1 - skill); assert.ok(trips > usual * 0.5 && trips < usual * 1.6, `mức ${level}, ${hz} hình/giây: vấp ${trips} trong ${sweeps} lượt dây`);
  }
});

test('two commands in one frame both count: let go of Ghì and pull', () => {
  const s = localSession(makeConfig({ game: 'keo-co', level: 2 }), 'A'), me = () => s.state().s.p.me; s.update(0.05);
  s.play({ brace: true }); s.update(0.05); assert.equal(me().brace, true); s.play({ brace: false }); s.play({ tap: true }); s.update(0.05); assert.deepEqual([me().brace, !!me().hit], [false, true]);
});

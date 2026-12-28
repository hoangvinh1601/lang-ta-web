import test from 'node:test';
import assert from 'node:assert/strict';
import * as oaq from '../src/games/o-an-quan.js';
import * as ganh from '../src/games/co-ganh.js';
import { makeRng } from '../src/core/rng.js';

test('Ô ăn quan: stones are never created or lost over many bot games', () => {
  const rng = makeRng(3);
  for (let game = 0; game < 200; game++) {
    const g = oaq.initial();
    let team = 1;
    for (let k = 0; k < 400 && !oaq.isOver(g); k++) {
      if (!oaq.refill(g, team)) break;
      oaq.sow(g, team, oaq.aiMove(g, team, game % 2 ? 2 : 1, rng));
      const total = g.c.reduce((a, b) => a + b, 0) + g.score[1] + g.score[2] + (g.big[0] ? 10 : 0) + (g.big[6] ? 10 : 0);
      assert.equal(total, 70);
      team = 3 - team;
    }
  }
});

test('Ô ăn quan: capturing across an empty square', () => {
  const g = oaq.initial();
  g.c = [0, 1, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0];
  // the stone lands on 2; 3 is empty so 4 is captured (7); 5 is empty so the quan at 6 goes too (10)
  const gain = oaq.sow(g, 1, { pit: 1, dir: 1 });
  assert.equal(gain, 17);
  assert.equal(g.big[6], 0);
});

test('Ô ăn quan: the stronger bot wins most games', () => {
  const rng = makeRng(9);
  let wins = 0;
  for (let game = 0; game < 60; game++) {
    const g = oaq.initial();
    let team = 1;
    for (let k = 0; k < 400 && !oaq.isOver(g); k++) {
      if (!oaq.refill(g, team)) break;
      oaq.sow(g, team, oaq.aiMove(g, team, team === 1 ? 2 : 1, rng));
      team = 3 - team;
    }
    if (oaq.finish(g) === 1) wins++;
  }
  assert.ok(wins > 36, `hard bot won ${wins}/60`);
});

test('Cờ gánh: 8 pieces each, diagonals only on even points', () => {
  const g = ganh.initial();
  assert.equal(ganh.count(g, 1), 8);
  assert.equal(ganh.count(g, 2), 8);
  assert.equal(ganh.neighbours(0).length, 3);
  assert.equal(ganh.neighbours(1).length, 3);
  assert.equal(ganh.neighbours(12).length, 8);
});

test('Cờ gánh: gánh turns the two enemy pieces on both sides', () => {
  const g = { b: new Array(25).fill(0), moves: 0 };
  g.b[11] = 2; g.b[13] = 2; g.b[17] = 1; g.b[0] = 2;
  const turned = ganh.apply(g, 1, { from: 17, to: 12 });
  assert.ok(turned >= 2);
  assert.equal(g.b[11], 1); assert.equal(g.b[13], 1);
});

test('Cờ gánh: bots finish or keep a legal game going without errors', () => {
  const rng = makeRng(5);
  for (let game = 0; game < 30; game++) {
    const g = ganh.initial();
    let team = 1;
    for (let k = 0; k < 300 && !ganh.winner(g); k++) {
      const m = ganh.aiMove(g, team, 2, rng);
      if (!m) break;
      ganh.apply(g, team, m);
      assert.equal(ganh.count(g, 1) + ganh.count(g, 2), 16, 'pieces are turned, never removed');
      team = 3 - team;
    }
  }
});

import { makeConfig } from '../src/core/modes.js';
import { createGame, stepGame } from '../src/game/game.js';
import { currentPlayer } from '../src/game/turn-game.js';

for (const game of ['o-an-quan', 'co-ganh']) {
  test(`${game}: team 2v2 with bots plays to the end, PK theo team gives the winners 3 each`, () => {
    const g = createGame(makeConfig({ game, style: 'team', teamSize: 2, pk: 'team', level: 2 }), [], 4);
    for (const p of g.players) p.bot = true;
    for (let i = 0; i < 3000 && !g.over; i++) stepGame(g, 1);
    assert.ok(g.over);
    if (g.winner) for (const p of g.players) assert.equal(p.points, p.team === g.winner ? 3 : 0);
  });
}

test('only the player whose turn it is can move', () => {
  const g = createGame(makeConfig({ game: 'co-ganh', style: 'team', teamSize: 2 }), [{ id: 'a', name: 'A', team: 1 }, { id: 'b', name: 'B', team: 1 }], 1);
  const first = currentPlayer(g).id, other = first === 'a' ? 'b' : 'a';
  const move = g.rules.legal(g.s, 1)[0];
  stepGame(g, 0.1, { [other]: { move } });
  assert.equal(g.turn, 1, 'teammate out of turn is ignored');
  stepGame(g, 0.1, { [first]: { move } });
  assert.equal(g.turn, 2);
});

test('Ô ăn quan replay log: every step is recorded and ends on the final board', async () => {
  const O = await import('../src/games/o-an-quan.js');
  const g = O.initial(), log = [];
  const gain = O.sow(g, 1, { pit: 2, dir: 1 }, log);
  assert.equal(log[0].k, 'pick');
  assert.ok(log.filter((e) => e.k === 'drop').length >= 5);
  assert.deepEqual(log[log.length - 1].s.c, g.c);
  assert.equal(log.filter((e) => e.k === 'eat').reduce((a, e) => a + e.v, 0), gain);
  const chain = { c: [0, 2, 0, 0, 1, 0, 0, 5, 5, 5, 5, 5], big: { 0: 1, 6: 1 }, score: { 1: 0, 2: 0 } }, l2 = [];
  O.sow(chain, 1, { pit: 1, dir: 1 }, l2);
  assert.deepEqual(l2.map((e) => e.k + e.i), ['pick1', 'drop2', 'drop3', 'pick4', 'drop5', 'end6']);
});

test('turn games report the last move so screens can replay it', async () => {
  const { createTurnGame, stepTurnGame, turnSnapshot } = await import('../src/game/turn-game.js');
  const { makeConfig } = await import('../src/core/modes.js');
  const g = createTurnGame(makeConfig({ game: 'o-an-quan' }), [{ id: 'me', name: 'A' }], 1);
  stepTurnGame(g, 0.1, { me: { move: { pit: 3, dir: -1 } } });
  const s = turnSnapshot(g);
  assert.equal(s.moveNo, 1); assert.deepEqual(s.last.move, { pit: 3, dir: -1 }); assert.equal(s.last.before.c[3], 5);
});

test('Ô ăn quan, Dễ: a beginner who goes first wins about every other game', () => {
  const rng = makeRng(5); let won = 0;
  const beginner = (g) => { let best = -1, move; for (const m of oaq.legal(g, 1)) { const h = oaq.clone(g), v = oaq.sow(h, 1, m) + rng() * 6; if (v > best) { best = v; move = m; } } return move; };
  for (let i = 0; i < 300; i++) { const g = oaq.initial(); let t = 1; for (let k = 0; k < 400 && !oaq.isOver(g) && oaq.refill(g, t); k++) { oaq.sow(g, t, t === 1 ? beginner(g) : oaq.aiMove(g, 2, 1, rng)); t = 3 - t; } won += oaq.finish(g) === 1; }
  assert.ok(won > 120 && won < 190, `${won} trên 300`);
});

test('ô ăn quan: the longest sowing is shown in 5 seconds, 8 while the game is new, and its first steps stay slow', async () => {
  const O = await import('../src/games/o-an-quan.js'), { makeRng } = await import('../src/core/rng.js'), rng = makeRng(5); let most = 0;
  for (let g = 0; g < 60; g++) { let s = O.initial(), team = 1; for (let n = 0; n < 60; n++) {
    const all = O.legal(s, team); if (!all.length) break; const steps = [], next = O.clone(s); O.sow(next, team, all[Math.floor(rng() * all.length)], steps); most = Math.max(most, steps.length);
    for (const early of [true, false]) { const T = O.pace(steps, early); assert.ok(T.reduce((a, b) => a + b, 0) <= (early ? 8 : 5)); assert.equal(T[0], 0.6); assert.equal(T.length, steps.length); }
    s = next; team = 3 - team; } }
  assert.ok(most > 40); // it did meet long ones
});

test('Cờ gánh, Dễ: somebody new who sees one capture in three wins at least one match in four; who sees most wins most', () => {
  const wins = (sees) => { let won = 0; for (let i = 0; i < 120; i++) { const r = makeRng(i + 1), g = ganh.initial(); for (let t = 1; !ganh.winner(g) && g.moves < 100; t = 3 - t) { const l = ganh.legal(g, t); if (!l.length) break; ganh.apply(g, t, t === 1 ? (r() < sees ? ganh.aiMove(g, t, 3, r) : l[Math.floor(r() * l.length)]) : ganh.aiMove(g, t, 1, r)); } won += ganh.count(g, 1) > ganh.count(g, 2); } return won / 120; };
  const few = wins(0.33), most = wins(0.7); assert.ok(few > 0.25 && most > 0.55, `${few}, ${most}`);
});

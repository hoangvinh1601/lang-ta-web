import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConfig } from '../src/core/modes.js';
import { createGame, stepGame } from '../src/game/game.js';
import { snapshot } from '../src/net/protocol.js';
import { ACTION } from '../src/game/action-game.js';

const run = (g, secs, inputs = () => ({})) => { for (let t = 0; t < secs && !g.over; t += 0.05) stepGame(g, 0.05, inputs(t)); return g; };

test('kéo co: a team that pulls harder drags the ribbon over and wins', () => {
  const g = createGame(makeConfig({ game: 'keo-co', style: 'team', teamSize: 2, pk: 'team' }), [{ id: 'me', name: 'A' }], 3);
  run(g, 60, () => ({ me: { move: { tap: true } } })); // tapping every frame: far faster than any bot
  assert.equal(g.over, true); assert.equal(g.winner, 1);
  assert.ok(g.players.find((p) => p.id === 'me').points > 3);
});

test('ném còn: about 0.55 power goes through the ring; three throws each, most hits wins', () => {
  const R = ACTION['nem-con'];
  assert.ok(Math.abs(R.height(0.55) - R.H) < 0.55); assert.ok(Math.abs(R.height(0.2) - R.H) > 0.55);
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

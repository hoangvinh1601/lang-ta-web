import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConfig } from '../src/core/modes.js';
import { createMatch, placePiece } from '../src/core/match.js';
import { createGame, stepGame } from '../src/game/game.js';

test('team match fills empty seats with bots, balanced', () => {
  const m = createMatch(makeConfig({ style: 'team', teamSize: 3 }), [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]);
  assert.equal(m.players.length, 6);
  assert.equal(m.players.filter((p) => p.team === 1).length, 3);
  assert.equal(m.players.filter((p) => p.bot).length, 4);
});

test('turns alternate by team and wrong-team moves are refused', () => {
  const m = createMatch(makeConfig(), [{ id: 'me', name: 'Me', team: 1 }]);
  assert.equal(placePiece(m, 'bot2-0', 0).reason, 'not-your-turn');
  assert.ok(placePiece(m, 'me', 0).ok);
  assert.equal(m.turn, 2);
  assert.equal(placePiece(m, 'bot2-0', 0).reason, 'cell-taken');
});

function playLine(pk) {
  const m = createMatch(makeConfig({ style: 'team', teamSize: 2, pk }), [{ id: 'a', name: 'A', team: 1 }, { id: 'b', name: 'B', team: 1 }]);
  for (let k = 0; k < 5; k++) {
    placePiece(m, k % 2 ? 'b' : 'a', 7 * 15 + k);
    if (k < 4) placePiece(m, 'bot2-0', k);
  }
  return m;
}

test('PK theo team: every winner gets the same points', () => {
  const m = playLine('team');
  assert.equal(m.winner, 1);
  assert.deepEqual(m.players.filter((p) => p.team === 1).map((p) => p.points), [3, 3]);
});

test('PK cá nhân: points follow own pieces in the line plus the finisher bonus', () => {
  const m = playLine('solo');
  const pts = Object.fromEntries(m.players.map((p) => [p.id, p.points]));
  assert.equal(pts.a, 3 + 2); // pieces 0,2,4 and the final move
  assert.equal(pts.b, 2);
});

test('classic game against the bot always finishes', () => {
  for (const level of [1, 2]) {
    const g = createGame(makeConfig({ level }), [{ id: 'me', name: 'Me', team: 1 }], 7);
    const humanBot = { team: 1 };
    for (let i = 0; i < 400 && !g.match.over; i++) {
      // the human side plays a simple scan so the bot gets real moves to answer
      const cell = g.match.turn === humanBot.team ? g.match.board.indexOf(0) : -1;
      stepGame(g, 0.7, cell >= 0 ? { me: { cell } } : {});
    }
    assert.ok(g.match.over, `level ${level} finished`);
    assert.equal(g.match.winner, 2, 'bot beats a naive scan');
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConfig } from '../src/core/modes.js';
import { createArena, stepArena, tryPlace, MARGIN } from '../src/game/arena.js';

test('items spawn off the board, inside the field, in both colours', () => {
  const a = createArena(makeConfig({ style: 'team', teamSize: 2 }), [], 3);
  const n = a.match.n;
  assert.equal(a.items.length, 10);
  for (const it of a.items) {
    assert.ok(!(it.x > -1 && it.x < n + 1 && it.z > -1 && it.z < n + 1));
    assert.ok(it.x >= -MARGIN && it.x <= n + MARGIN);
  }
  assert.deepEqual([...new Set(a.items.map((i) => i.team))].sort(), [1, 2]);
});

test('a player picks up only own-colour items and places on the cell they stand on', () => {
  const a = createArena(makeConfig({ style: 'duel' }), [{ id: 'me', name: 'Me', team: 1 }], 5);
  a.match.players.find((p) => p.bot).bot = false; // freeze the opponent
  const me = a.bodies.me;
  const red = a.items.find((i) => i.team === 2), blue = a.items.find((i) => i.team === 1);
  Object.assign(me, { x: red.x, z: red.z });
  stepArena(a, 0.01);
  assert.equal(me.carry, null);
  assert.equal(tryPlace(a, 'me').reason, 'empty-hands');
  Object.assign(me, { x: blue.x, z: blue.z });
  stepArena(a, 0.01);
  assert.equal(me.carry, blue.kind);
  Object.assign(me, { x: -2, z: 3 });
  assert.equal(tryPlace(a, 'me').reason, 'off-board');
  Object.assign(me, { x: 4.5, z: 6.5 });
  assert.ok(tryPlace(a, 'me').ok);
  assert.equal(a.match.board[6 * 15 + 4], 1);
  assert.equal(a.match.kinds[6 * 15 + 4], blue.kind);
  assert.equal(a.items.filter((i) => i.team === 1).length, 3, 'a new blue item respawns');
});

test('turn passes when the timer runs out', () => {
  const a = createArena(makeConfig({ style: 'duel', turnSeconds: 2 }), [{ id: 'me', name: 'Me', team: 1 }], 1);
  stepArena(a, 2.1);
  assert.equal(a.match.turn, 2);
});

for (const teamSize of [1, 2, 3, 4]) {
  test(`bots-only ${teamSize}v${teamSize} arena match reaches a result`, () => {
    const style = teamSize === 1 ? 'duel' : 'team';
    const a = createArena(makeConfig({ style, teamSize, level: 2 }), [], teamSize);
    for (let t = 0; t < 20 * 900 && !a.match.over; t++) stepArena(a, 0.05);
    assert.ok(a.match.over, 'match over within 15 simulated minutes');
    assert.ok(a.match.moves >= 9);
  });
}

import { BODY } from '../src/game/arena.js';
test('players never overlap each other or the other team\'s items', () => {
  const a = createArena(makeConfig({ style: 'team', teamSize: 2 }), [{ id: 'me', name: 'Me', team: 1 }], 8);
  for (const p of a.match.players) p.bot = false;
  const me = a.bodies.me, mate = a.bodies['bot1-0'];
  Object.assign(mate, { x: 5, z: 5 }); Object.assign(me, { x: 5.1, z: 5 });
  stepArena(a, 0.01);
  assert.ok(Math.hypot(me.x - mate.x, me.z - mate.z) >= BODY * 2 - 1e-6);
  const red = a.items.find((i) => i.team === 2);
  Object.assign(me, { x: red.x, z: red.z + 2 });
  for (let i = 0; i < 40; i++) stepArena(a, 0.05, { me: { mx: 0, mz: -1 } });
  assert.ok(Math.hypot(me.x - red.x, me.z - red.z) >= BODY + 0.3 - 1e-6);
});

test('team play: a shove knocks the piece out of an opponent hands', async () => {
  const { createArena, shove, SHOVE } = await import('../src/game/arena.js');
  const a = createArena(makeConfig({ style: 'team', teamSize: 2 }), [{ id: 'me', name: 'A' }], 3);
  const me = a.bodies.me, foe = a.match.players.find((p) => p.team === 2), fb = a.bodies[foe.id];
  fb.x = me.x + 0.8; fb.z = me.z; fb.carry = 'non-la';
  const items = a.items.length, r = shove(a, 'me');
  assert.equal(r.ok, true); assert.equal(r.dropped, true); assert.equal(fb.carry, null);
  assert.equal(a.items.length, items + 1); assert.ok(fb.kx > 0 && fb.stun > 0);
  assert.equal(shove(a, 'me').ok, false, 'cool-down');
  assert.equal(me.cool, SHOVE.cooldown);
});

test('turn time runs out: a teammate holding a piece on the board puts it down there', async () => {
  const { createArena, stepArena } = await import('../src/game/arena.js');
  const a = createArena(makeConfig({ style: 'duel', turnSeconds: 5 }), [{ id: 'me', name: 'A' }], 4);
  const me = a.bodies.me; me.x = 3.5; me.z = 4.5; me.carry = 'non-la';
  a.match.turnTime = 4.99;
  stepArena(a, 0.05, {});
  assert.equal(a.match.board[4 * a.match.n + 3], 1);
  assert.ok(a.events.some((e) => e.type === 'auto-place'));
});

test('a press that cannot be done says why, to the player who pressed', () => {
  const a = createArena(makeConfig({ style: 'duel' }), [{ id: 'me', name: 'A' }], 3);
  stepArena(a, 1 / 60, { me: { place: true } });
  assert.deepEqual(a.events.filter((e) => e.type === 'no'), [{ type: 'no', player: 'me', why: 'empty-hands' }]);
});

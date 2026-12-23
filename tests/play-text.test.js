// Every game in the menu has what a match shows: a line under the turn, and for real-time games the button and the card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/core/modes.js';
import { HOW_TO } from '../src/ui/how-to.js';

test('every game says how it is played', () => {
  assert.deepEqual(Object.keys(HOW_TO).sort(), Object.keys(GAMES).sort());
  for (const [id, g] of Object.entries(GAMES)) {
    assert.equal(typeof HOW_TO[id].hint, 'string', id);
    assert.equal(!!(HOW_TO[id].button && HOW_TO[id].steps?.length), !!g.action, id);
  }
});

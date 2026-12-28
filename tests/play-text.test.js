// Every game in the menu has what a match shows: a line under the turn, and for real-time games the button and the card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/core/modes.js';
import { HOW_TO } from '../src/ui/how-to.js';
import { resultHtml } from '../src/ui/result.js';

test('every game says how it is played', () => {
  assert.deepEqual(Object.keys(HOW_TO).sort(), Object.keys(GAMES).sort());
  for (const [id, g] of Object.entries(GAMES)) {
    assert.equal(typeof HOW_TO[id].hint, 'string', id);
    assert.equal(!!(HOW_TO[id].button && HOW_TO[id].steps?.length), !!g.action, id);
  }
});

test('the result card: names cannot carry code, and Ô ăn quan ends with the stones each side has', () => {
  const me = { id: 'me', name: '<img src=x onerror="alert(1)">&', team: 1, points: 30 }, s = { winner: 1, players: [me, { id: 'b', name: 'Bà Năm', team: 2, points: 41, bot: true }], s: { score: { 1: 38, 2: 32 } } };
  const html = resultHtml(s, me);
  assert.ok(!/<img|"alert/.test(html), html); assert.match(html, /&#60;img/); assert.match(html, /Đội bạn thắng!.*5 xu.*>38 điểm.*>32 điểm/);
  assert.doesNotMatch(resultHtml({ ...s, winner: 2 }, me), /xu/); assert.match(resultHtml({ winner: 0, players: [me], s: {} }, me), /Hòa.*>30 điểm/);
  assert.match(resultHtml({ game: 'co-ganh', winner: 1, players: [me, { id: 'b', name: 'Bin', team: 2, points: 9, bot: true }], s: { b: [1, 1, 0, 2] } }, me), />2 quân.*>1 quân/);
  const tug = resultHtml({ game: 'keo-co', winner: 2, players: [me, { id: 'b', name: 'Bin', team: 2, points: 21, bot: true }], s: { rope: 1.3 } }, me); assert.match(tug, /Hết giờ, dây lệch 1,3 m về phía đội Đỏ.*Bin/); assert.doesNotMatch(tug, /điểm/); // the rope alone says who won
});

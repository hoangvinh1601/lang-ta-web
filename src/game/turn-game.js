// Board games played turn by turn on a classic board (Ô ăn quan, Cờ gánh). Same players, teams and PK
// rules as Caro: team members take turns in rotation; bots fill empty seats.
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';
import { makePlayers } from '../core/match.js';
import { makeRng } from '../core/rng.js';

export const BOT_DELAY = 0.8;
const MAX_GANH_MOVES = 100; // 50 each, some five minutes

export const RULES = {
  'o-an-quan': {
    initial: OAQ.initial, legal: OAQ.legal, play: OAQ.sow,
    before: OAQ.refill, // a side with an empty row spreads stones first
    over: OAQ.isOver, result: OAQ.finish, ai: OAQ.aiMove, clone: OAQ.clone,
  },
  'co-ganh': {
    initial: GANH.initial, legal: GANH.legal, play: GANH.apply, before: () => true,
    over: (s) => !!GANH.winner(s) || s.moves >= MAX_GANH_MOVES,
    result: (s) => { // no one wiped out after the move limit: more pieces wins
      const a = GANH.count(s, 1), b = GANH.count(s, 2);
      return GANH.winner(s) || (a === b ? 0 : a > b ? 1 : 2);
    },
    ai: GANH.aiMove, clone: GANH.clone,
  },
};

export function createTurnGame(config, humans, seed = Date.now()) {
  const rules = RULES[config.game];
  return { turnGame: true, config, rules, s: rules.initial(), moveNo: 0, last: null, players: makePlayers(config, humans), turn: 1, order: { 1: 0, 2: 0 }, over: false, winner: 0, events: [], botWait: 0, rng: makeRng(seed) };
}

export const currentPlayer = (g) => {
  const team = g.players.filter((p) => p.team === g.turn);
  return team[g.order[g.turn] % team.length];
};

const same = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);

// inputs: { [playerId]: { move } }. Only the player whose turn it is can move.
export function stepTurnGame(g, dt, inputs = {}) {
  if (g.over) return;
  const { rules } = g;
  const row = String(g.s.c); if (!rules.before(g.s, g.turn)) return end(g);
  if (String(g.s.c) !== row) g.events.push({ type: 'refill', team: g.turn });
  const cur = currentPlayer(g);
  let move = null;
  if (cur.bot) {
    g.botWait += dt;
    if (g.botWait < BOT_DELAY) return;
    g.botWait = 0;
    move = rules.ai(g.s, g.turn, g.config.level, g.rng);
  } else {
    const want = inputs[cur.id]?.move;
    move = want && rules.legal(g.s, g.turn).find((m) => same(m, want));
  }
  if (!move) return;
  g.last = { team: g.turn, move, before: rules.clone(g.s) }; g.moveNo++; // lets screens replay the move
  const gained = rules.play(g.s, g.turn, move);
  if (g.config.pk === 'solo') cur.points += gained;
  g.events.push({ type: 'move', player: cur.id, move, gained });
  g.order[g.turn]++;
  g.turn = 3 - g.turn;
  if (rules.over(g.s)) end(g);
}

function end(g) {
  g.over = true;
  g.winner = g.rules.result(g.s);
  if (g.config.pk === 'team' && g.winner) for (const p of g.players) if (p.team === g.winner) p.points += 3;
}

export function turnSnapshot(g) {
  return {
    game: g.config.game, n: 0, s: g.rules.clone(g.s), turn: g.turn, over: g.over, winner: g.winner, current: currentPlayer(g).id, moveNo: g.moveNo, last: g.last,
    players: g.players.map(({ id, name, team, bot, points }) => ({ id, name, team, bot, points, carry: '' })), items: [], board: '', line: [], turnLeft: 0,
  };
}

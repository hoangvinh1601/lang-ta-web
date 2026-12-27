// One entry point for every Caro mode. Used by the local session, the server and the tests.
import { STYLES, ITEMS } from '../core/modes.js';
import { createMatch, placePiece } from '../core/match.js';
import { aiMove } from '../core/caro.js';
import { makeRng } from '../core/rng.js';
import { createArena, stepArena } from './arena.js';
import { RULES, createTurnGame, stepTurnGame } from './turn-game.js';
import { ACTION, createActionGame, stepActionGame } from './action-game.js';

export const BOT_DELAY = 0.6; // seconds a classic bot "thinks"

export function createGame(config, humans, seed = Date.now()) {
  if (RULES[config.game]) return createTurnGame(config, humans, seed);
  if (ACTION[config.game]) return createActionGame(config, humans, seed);
  if (STYLES[config.style].arena) return createArena(config, humans, seed);
  return { match: createMatch(config, humans), rng: makeRng(seed), items: [], bodies: null, events: [], botWait: 0 };
}

// inputs: { [playerId]: { mx, mz, place } } in the arena, { cell } on the classic board.
export function stepGame(g, dt, inputs = {}) {
  if (g.turnGame) return stepTurnGame(g, dt, inputs);
  if (g.actionGame) return stepActionGame(g, dt, inputs);
  if (g.bodies) return stepArena(g, dt, inputs);
  const m = g.match;
  for (const [id, inp] of Object.entries(inputs)) {
    if (Number.isInteger(inp.cell)) placeAndLog(g, id, inp.cell);
  }
  const bot = m.over ? null : m.players.find((p) => p.bot && p.team === m.turn);
  if (!bot) { g.botWait = 0; return; }
  g.botWait += dt;
  if (g.botWait < BOT_DELAY) return;
  g.botWait = 0;
  placeAndLog(g, bot.id, aiMove(m.board, m.n, bot.team, m.config.level, g.rng));
}

function placeAndLog(g, id, cell) {
  const kind = ITEMS[Math.floor(g.rng() * ITEMS.length)].id;
  const r = placePiece(g.match, id, cell, kind);
  if (r.ok) g.events.push({ type: 'place', player: id, cell, win: r.win });
  return r;
}

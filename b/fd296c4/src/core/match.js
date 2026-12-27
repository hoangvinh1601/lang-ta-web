// Turn-based Caro match for any team size. Pure data: runs the same in browser, server and tests.
import { emptyBoard, winLine } from './caro.js';
import { ITEMS } from './modes.js';

// humans: [{ id, name, team? }]. Missing seats are filled with bots.
export function createMatch(config, humans = []) {
  const n = config.boardSize, players = makePlayers(config, humans);
  return { config, n, board: emptyBoard(n), kinds: new Array(n * n).fill(''), owners: new Array(n * n).fill(''), players, turn: 1, moves: 0, turnTime: 0, winner: 0, line: null, over: false };
}

// Seats humans on the emptier team, then fills the rest with bots. Shared by every game.
export function makePlayers(config, humans = []) {
  const players = [];
  const seats = { 1: config.teamSize, 2: config.teamSize };
  for (const h of humans) {
    const team = h.team && seats[h.team] > 0 ? h.team : (seats[1] >= seats[2] ? 1 : 2);
    if (seats[team] <= 0) throw new Error('Match is full');
    seats[team]--;
    players.push({ id: h.id, name: h.name, team, bot: false, points: 0 });
  }
  for (const team of [1, 2]) {
    for (let k = 0; k < seats[team]; k++) players.push({ id: `bot${team}-${k}`, name: botName(team, k), team, bot: true, points: 0 });
  }
  return players;
}

const BOT_NAMES = ['Tí Lém', 'Bé Sen', 'Cu Tèo', 'Mít', 'Bin', 'Na', 'Bơ', 'Su'];
const botName = (team, k) => BOT_NAMES[(team - 1) * 4 + k];

export const player = (m, id) => m.players.find((p) => p.id === id);

export function placePiece(m, playerId, cell, kind = ITEMS[0].id) {
  const p = player(m, playerId);
  if (m.over) return { ok: false, reason: 'over' };
  if (!p) return { ok: false, reason: 'no-player' };
  if (p.team !== m.turn) return { ok: false, reason: 'not-your-turn' };
  if (!(cell >= 0 && cell < m.n * m.n) || m.board[cell]) return { ok: false, reason: 'cell-taken' };
  m.board[cell] = p.team; m.kinds[cell] = kind; m.owners[cell] = p.id; m.moves++;
  const line = winLine(m.board, m.n, cell);
  if (line) finish(m, p, line);
  else if (m.moves === m.n * m.n) m.over = true;
  else { m.turn = 3 - m.turn; m.turnTime = 0; }
  return { ok: true, win: !!line };
}

function finish(m, placer, line) {
  m.over = true; m.winner = placer.team; m.line = line;
  if (m.config.pk === 'team') {
    for (const p of m.players) if (p.team === placer.team) p.points += 3;
    return;
  }
  // PK cá nhân: each player scores their own pieces in the winning line, +2 for the final piece.
  for (const c of line) player(m, m.owners[c]).points += 1;
  placer.points += 2;
}

// Arena turns have a timer; when it runs out the turn passes.
export function tickTurn(m, dt) {
  if (m.over || !m.config.turnSeconds) return;
  m.turnTime += dt;
  if (m.turnTime >= m.config.turnSeconds) { m.turn = 3 - m.turn; m.turnTime = 0; }
}

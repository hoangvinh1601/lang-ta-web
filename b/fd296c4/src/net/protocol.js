// Wire format shared by the web client, the Godot client and the server (JSON over WebSocket).
// Client -> server: create {name, config} | join {room, name} | start | input {mx, mz, place} | place {cell}
// Server -> client: room {room, you, host, config, players} | state {s} | error {msg}
import { turnSnapshot } from '../game/turn-game.js';
import { actionSnapshot } from '../game/action-game.js';

export const TICK_HZ = 20;

// Compact snapshot that every renderer draws from, local or online.
export function snapshot(a) {
  if (a.turnGame) return turnSnapshot(a);
  if (a.actionGame) return actionSnapshot(a);
  const m = a.match;
  return {
    n: m.n, turn: m.turn, winner: m.winner, over: m.over, line: m.line || [],
    turnLeft: m.config.turnSeconds ? Math.max(0, m.config.turnSeconds - m.turnTime) : 0,
    board: m.board.join(''), kinds: m.kinds,
    players: m.players.map((p) => {
      const b = a.bodies ? a.bodies[p.id] : null;
      return { id: p.id, name: p.name, team: p.team, bot: p.bot, points: p.points, x: b ? round(b.x) : 0, z: b ? round(b.z) : 0, face: b ? round(b.face) : 0, carry: (b && b.carry) || '' };
    }),
    items: a.items ? a.items.map((it) => [it.id, it.team, it.kind, round(it.x), round(it.z)]) : [],
  };
}

const round = (v) => Math.round(v * 100) / 100;

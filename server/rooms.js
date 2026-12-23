// Room logic without sockets, so it can be unit-tested and reused by any host.
import { randomInt } from 'node:crypto';
import { makeConfig } from '../src/core/modes.js';
import { createGame, stepGame } from '../src/game/game.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newCode(rooms) {
  let code;
  do { code = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); } while (rooms.has(code));
  return code;
}

export function createRoom(code, host, configInput) {
  return { code, config: makeConfig(configInput), members: [host], host: host.id, game: null, inputs: {} };
}

export function joinRoom(room, member) {
  const cap = room.config.teamSize * 2;
  if (room.game) return 'started';
  if (room.members.length >= cap) return 'full';
  const { name } = member; // nobody can pass for someone already in the room
  for (let n = 2; room.members.some((m) => m.name.toLowerCase() === member.name.toLowerCase()); n++) member.name = `${name} ${n}`;
  room.members.push(member);
  return null;
}

export function leaveRoom(room, id) {
  room.members = room.members.filter((m) => m.id !== id);
  delete room.inputs[id];
  if (room.host === id && room.members.length) room.host = room.members[0].id;
  const seat = room.game && (room.game.match ?? room.game).players.find((p) => p.id === id);
  if (seat) seat.bot = true; // the computer plays on, so leaving on your turn cannot hold up the others
}

// Humans alternate Xanh / Đỏ; empty seats become bots.
export function startRoom(room, seed = Date.now()) {
  const humans = room.members.map((m, i) => ({ id: m.id, name: m.name, team: (i % 2) + 1 }));
  room.game = createGame(room.config, humans, seed);
}

// msg has been through readMessage (inbox.js).
export function setInput(room, id, msg) {
  const cur = room.inputs[id] || {};
  if (msg.t === 'input') room.inputs[id] = { mx: msg.mx, mz: msg.mz, place: cur.place || msg.place, shove: cur.shove || msg.shove };
  if (msg.t === 'place') room.inputs[id] = { ...cur, cell: msg.cell };
  // moves queue up (max 4) so a pull and a Ghì sent within one tick both count; one is played per tick
  if (msg.t === 'move') room.inputs[id] = { ...cur, queue: [...(cur.queue || []), msg.move].slice(-4) };
}

// One-shot actions (place, cell) are cleared after each tick; movement persists until changed.
export function tickRoom(room, dt) {
  const g = room.game;
  for (const inp of Object.values(room.inputs)) if (inp.queue?.length) inp.move = inp.queue.shift();
  stepGame(g, dt, room.inputs);
  for (const inp of Object.values(room.inputs)) { inp.place = false; inp.shove = false; delete inp.cell; delete inp.move; }
  const ev = g.events; g.events = [];
  return ev;
}

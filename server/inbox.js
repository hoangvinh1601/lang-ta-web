// Everything a player sends is a guess until it has been read here: only known fields, of the right type and size,
// go on to the rooms. A message that makes no sense becomes null.
import { GAMES, STYLES, PK } from '../src/core/modes.js';

export const MAX_BYTES = 2048; // the longest honest message is a few hundred bytes

const number = (v, lo, hi) => (typeof v === 'number' ? Math.min(hi, Math.max(lo, v)) : 0); // 1e999 arrives as Infinity
const oneOf = (list, v) => (typeof v === 'string' && Object.hasOwn(list, v) ? v : undefined);

// A name is short plain text: no invisible or direction-changing characters, no stacks of accents, and none of
// the brackets the game itself puts around "(máy)" and "(chủ phòng)".
export function cleanName(v) {
  const s = (typeof v === 'string' ? v : '').normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{C}()<>]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1');
  return [...s.trim()].slice(0, 16).join('').trim() || 'Khách';
}

function cleanConfig(c) {
  if (!c || typeof c !== 'object') return {};
  const out = { game: oneOf(GAMES, c.game), style: oneOf(STYLES, c.style), pk: oneOf(PK, c.pk) };
  for (const k of ['teamSize', 'level', 'boardSize']) if (typeof c[k] === 'number') out[k] = number(c[k], 1, 19) | 0;
  return out; // the length of a turn is the server's to say
}

function cleanMove(m) {
  if (!m || typeof m !== 'object') return null;
  const out = {};
  for (const k of ['tap', 'brace', 'mini']) if (typeof m[k] === 'boolean') out[k] = m[k];
  if (typeof m.power === 'number') out.power = number(m.power, 0, 1);
  for (const k of ['pit', 'dir', 'from', 'to']) if (Number.isInteger(m[k])) out[k] = m[k];
  return Object.keys(out).length ? out : null;
}

export function readMessage(raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return null; }
  switch (m?.t) {
    case 'create': return { t: 'create', name: cleanName(m.name), config: cleanConfig(m.config) };
    case 'join': return { t: 'join', name: cleanName(m.name), room: typeof m.room === 'string' ? m.room.slice(0, 5).toUpperCase() : '' };
    case 'start': return { t: 'start' };
    case 'input': return { t: 'input', mx: number(m.mx, -1, 1), mz: number(m.mz, -1, 1), place: m.place === true, shove: m.shove === true };
    case 'place': return Number.isInteger(m.cell) ? { t: 'place', cell: m.cell } : null;
    case 'move': { const move = cleanMove(m.move); return move && { t: 'move', move }; }
    default: return null;
  }
}

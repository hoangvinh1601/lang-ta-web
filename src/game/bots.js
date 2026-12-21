// Bot brain for the arena: fetch an own-colour item, walk to the AI's chosen cell, place.
import { aiMove } from '../core/caro.js';

export function botInput(a, p, b) {
  const m = a.match;
  if (m.over) return {};
  if (!b.carry) {
    let best = null, bd = Infinity;
    for (const it of a.items) {
      if (it.team !== p.team) continue;
      const d = Math.hypot(it.x - b.x, it.z - b.z);
      if (d < bd) { bd = d; best = it; }
    }
    return best ? toward(b, best.x, best.z) : {};
  }
  if (m.turn !== p.team) return {};
  if (a.plan[p.team] < 0 || m.board[a.plan[p.team]]) a.plan[p.team] = aiMove(m.board, m.n, p.team, m.config.level, a.rng);
  const cell = a.plan[p.team], tx = (cell % m.n) + 0.5, tz = Math.floor(cell / m.n) + 0.5;
  if (Math.hypot(tx - b.x, tz - b.z) < 0.3) return { place: true };
  return toward(b, tx, tz);
}

const toward = (b, x, z) => ({ mx: x - b.x, mz: z - b.z });

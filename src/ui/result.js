// The card at the end of a match, as HTML. Names come from other people: always escaped.
import { TEAMS } from '../core/modes.js';
import { WIN_XU } from '../game/life.js';
import { verdict } from '../game/verdict.js';
import { escapeHtml } from './dom.js';

export const dot = (team) => `<span class="dot" style="background:${TEAMS[team]?.color}"></span>`;

// The winners stand on top, whatever each one's own points are. One against one in Ô ăn quan, a side's stones are its player's points.
export function resultHtml(s, me) {
  const won = !!me && s.winner === me.team, score = s.players.length === 2 && s.s?.score;
  const title = !s.winner ? 'Hòa rồi!' : won ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
  const rows = [...s.players].sort((a, b) => (b.team === s.winner) - (a.team === s.winner) || b.points - a.points)
    .map((p) => `<tr><td>${dot(p.team)}${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${score ? score[p.team] : p.points} điểm</td></tr>`).join('');
  return `<h3>${title}</h3>${won ? `<p>Bạn được thưởng ${WIN_XU} xu!</p>` : ''}<p class="why">${verdict(s)}</p><table>${rows}</table>`;
}

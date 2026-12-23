// The card at the end of a match, as HTML. Names come from other people: always escaped.
import { TEAMS } from '../core/modes.js';
import { WIN_XU } from '../game/life.js';
import { escapeHtml } from './dom.js';

export const dot = (team) => `<span class="dot" style="background:${TEAMS[team]?.color}"></span>`;

export function resultHtml(s, me) {
  const won = !!me && s.winner === me.team, score = s.s?.score; // score: a side's stones when the board is cleared; points: what each player took
  const title = !s.winner ? 'Hòa rồi!' : won ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
  const rows = [...s.players].sort((a, b) => b.points - a.points)
    .map((p) => `<tr><td>${dot(p.team)}${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${score ? 'ăn ' : ''}${p.points} điểm</td></tr>`).join('');
  return `<h3>${title}</h3>${won ? `<p>Bạn được thưởng ${WIN_XU} xu!</p>` : ''}${score ? `<p>${TEAMS[1].name} ${score[1]} – ${score[2]} ${TEAMS[2].name}</p>` : ''}<table>${rows}</table>`;
}

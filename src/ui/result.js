// The card at the end of a match, as HTML. Names come from other people: always escaped.
import { TEAMS } from '../core/modes.js';
import { WIN_XU } from '../game/life.js';
import { verdict } from '../game/verdict.js';
import { escapeHtml } from './dom.js';

export const dot = (team) => `<span class="dot" style="background:${TEAMS[team]?.color}"></span>`;

// The winners stand on top, whatever each one's own points are. One against one on a board, a side's stones or pieces are its player's.
export function resultHtml(s, me) {
  const won = !!me && s.winner === me.team, S = s.players.length === 2 ? s.s : null, has = (p) => (S?.score ? `${S.score[p.team]} điểm` : S && s.game === 'co-ganh' ? `${S.b.filter((v) => v === p.team).length} quân` : S && s.game === 'keo-co' ? '' : `${p.points} điểm`); // one against one the rope says it all
  const title = !s.winner ? 'Hòa rồi!' : won ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
  const rows = [...s.players].sort((a, b) => (b.team === s.winner) - (a.team === s.winner) || b.points - a.points)
    .map((p) => `<tr><td>${dot(p.team)}${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${has(p)}</td></tr>`).join('');
  return `<h3>${title}</h3>${won ? `<p>Bạn được thưởng ${WIN_XU} xu!</p>` : ''}<p class="why">${verdict(s)}</p><table>${rows}</table>`;
}

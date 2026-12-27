// How a match ended, in one sentence for the result card: who won is on the card already, this says why. The Godot build says the same (scripts/game/verdict.gd).
import { TEAMS } from '../core/modes.js';
import { TUG } from './tug.js';

const name = (t) => `đội ${TEAMS[t].name}`, both = (f) => `${TEAMS[1].name} ${f(1)}, ${TEAMS[2].name} ${f(2)}`;

export function verdict(s) {
  const S = s.s || {}, W = s.winner;
  if (s.game === 'keo-co') { const m = Math.abs(S.rope); return (m >= TUG.WIN - 0.001 ? `Dải đỏ qua vạch ${TUG.WIN} m về phía ${name(W)}.` : W ? `Hết giờ, dây lệch ${m.toFixed(1).replace('.', ',')} m về phía ${name(W)}.` : 'Hết giờ, dây còn ở giữa.') + ` Mỗi nhịp trúng ô xanh 1 điểm${Object.values(S.p || {}).some((x) => x.last) ? ', mini game 3 điểm' : ''}.`; }
  if (s.game === 'nem-con') return `Ném trúng vòng: ${both((t) => S.throws.filter((x) => x.team === t && x.hit).length)}.`;
  if (s.game === 'nhay-day') { const left = (t) => s.players.filter((p) => p.team === t && !S.out[p.id]).length; return left(1) && left(2) ? `Hết giờ, còn người nhảy: ${both(left)}.` : W ? `Sau ${S.jumps} vòng chỉ còn ${name(W)} chưa vướng dây.` : 'Hai đội vướng dây cùng một vòng.'; }
  if (s.game === 'o-an-quan') return `${both((t) => S.score[t])}, tính cả sỏi còn trên hàng của mình.`;
  if (s.game === 'co-ganh') { const n = (t) => S.b.filter((v) => v === t).length; return n(1) && n(2) ? `Hết nước đi, quân còn lại: ${both(n)}.` : `Mọi quân đã về tay ${name(W)}.`; }
  return W ? 'Năm quân thẳng một hàng.' : 'Bàn đã đầy, chưa ai có năm quân thẳng hàng.';
}

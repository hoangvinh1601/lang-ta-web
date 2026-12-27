// "Cách chơi": short animated lessons for the board games, drawn with the real rules and board.
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';
import { drawOaq, drawGanh } from '../render/folk2d.js';

const at = (r, c) => r * GANH.SIZE + c;
const ganhBoard = (pieces) => { const b = new Array(25).fill(0); for (const [r, c, t] of pieces) b[at(r, c)] = t; return { b, moves: 0 }; };
const oaqBoard = (c, big = { 0: 1, 6: 1 }) => ({ c, big, score: { 1: 0, 2: 0 } });

// A lesson that shows a move: the chosen piece first, then the board after, with what changed.
function ganhMove(before, move) {
  const after = GANH.clone(before); GANH.apply(after, 1, move);
  const turned = after.b.map((v, i) => (before.b[i] && v && v !== before.b[i] ? i : -1)).filter((i) => i >= 0);
  return (t) => (t % 4.5 < 1.6 ? { s: before, sel: move.from } : { s: after, fx: { ...move, turned } });
}
// A lesson that replays a sowing move step by step, looping.
function oaqMove(before, move) {
  const log = []; OAQ.sow(OAQ.clone(before), 1, move, log);
  const times = log.map((e) => ({ pick: 0.9, drop: 0.5, eat: 1.4, end: 1.2 })[e.k]), total = 1.8 + times.reduce((a, b) => a + b, 0) + 1.5;
  return (t) => {
    let k = t % total;
    if (k < 1.8) return { s: before, sel: move.pit };
    k -= 1.8;
    for (let i = 0; i < log.length; i++) { if (k < times[i]) return { s: before, anim: log[i] }; k -= times[i]; }
    return { s: log[log.length - 1].s };
  };
}

export const TUTORIAL = {
  'co-ganh': [
    { text: 'Bàn cờ có 5 × 5 điểm. Mỗi bên 8 quân: bạn là nón lá xanh ở dưới, đối thủ là gáo dừa đỏ ở trên.', show: () => ({ s: GANH.initial() }) },
    { text: 'Mỗi lượt bạn đi một quân sang điểm trống ngay bên cạnh, theo đường kẻ (có cả đường chéo). Chạm vào quân, rồi chạm điểm vàng.', show: () => ({ s: GANH.initial(), sel: at(4, 2) }) },
    { text: 'Gánh: đi vào đúng giữa hai quân đối thủ nằm thẳng hàng, hai quân đó đổi thành quân của bạn.', show: ganhMove(ganhBoard([[2, 1, 2], [2, 3, 2], [3, 2, 1], [4, 2, 1], [0, 2, 2]]), { from: at(3, 2), to: at(2, 2) }) },
    { text: 'Vây (chẹt): quân đối thủ bị bao kín, không còn đường đi, cũng đổi thành quân của bạn.', show: ganhMove(ganhBoard([[0, 0, 2], [0, 1, 1], [1, 0, 1], [2, 2, 1], [4, 4, 2]]), { from: at(2, 2), to: at(1, 1) }) },
    { text: 'Đối thủ hết quân là bạn thắng. Sau 200 nước mà chưa ai hết quân thì bên nhiều quân hơn thắng.', show: () => ({ s: ganhBoard([[1, 1, 1], [2, 2, 1], [3, 3, 1], [0, 4, 1]]) }) },
  ],
  'o-an-quan': [
    { text: 'Bàn có 10 ô dân, mỗi ô 5 viên sỏi, và 2 ô quan ở hai đầu, mỗi ô một hòn đá quan (đáng 10 điểm). Hàng dưới là của bạn.', show: () => ({ s: OAQ.initial() }) },
    { text: 'Đến lượt, bạn chạm một ô của mình rồi chọn rải sang trái hay phải. Bốc hết sỏi trong ô, rải mỗi ô một viên.', show: oaqMove(OAQ.initial(), { pit: 2, dir: 1 }) },
    { text: 'Rải hết mà ô kế tiếp còn sỏi thì bốc ô đó rải tiếp. Gặp ô quan thì dừng.', show: oaqMove(oaqBoard([0, 2, 0, 0, 1, 0, 0, 5, 5, 5, 5, 5]), { pit: 1, dir: 1 }) },
    { text: 'Rải hết mà ô kế tiếp trống, ô sau nó có sỏi thì bạn ăn cả ô đó. Ăn được ô quan là thêm 10 điểm.', show: oaqMove(oaqBoard([0, 2, 0, 0, 0, 3, 0, 5, 5, 5, 5, 5]), { pit: 1, dir: 1 }) },
    { text: 'Hàng của bạn hết sỏi thì lấy 5 điểm ra rải lại. Khi cả hai ô quan bị ăn hết, ván kết thúc, ai nhiều điểm hơn thắng.', show: () => ({ s: oaqBoard([0, 1, 0, 2, 0, 0, 0, 0, 3, 0, 1, 0], {}) }) },
  ],
};

export function openTutorial(game) {
  const steps = TUTORIAL[game];
  let k = 0, t0 = performance.now(), frame = 0;
  const box = document.createElement('div');
  box.className = 'tutorial';
  box.innerHTML = '<canvas></canvas><div class="panel"><p class="tut-text"></p><div class="row"><button data-a="back">‹ Trước</button><span class="tut-n"></span><button class="big" data-a="next"></button></div><button data-a="close" class="tut-close">Đóng</button></div>';
  document.body.append(box);
  const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  const set = () => {
    box.querySelector('.tut-text').textContent = steps[k].text;
    box.querySelector('.tut-n').textContent = `${k + 1}/${steps.length}`;
    box.querySelector('[data-a=next]').textContent = k === steps.length - 1 ? 'Xong, vào chơi' : 'Tiếp ›';
    t0 = performance.now();
  };
  const close = () => { cancelAnimationFrame(frame); box.remove(); };
  box.onclick = (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'back' && k > 0) { k--; set(); }
    if (a === 'next') { if (k < steps.length - 1) { k++; set(); } else close(); }
    if (a === 'close') close();
  };
  const draw = () => {
    const w = cv.clientWidth * devicePixelRatio, h = cv.clientHeight * devicePixelRatio;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    const v = steps[k].show((performance.now() - t0) / 1000), wide = game === 'o-an-quan';
    const size = wide ? Math.min(w * 0.94, h / 0.5) : Math.min(w, h) * 0.86, r = { x: (w - size) / 2, y: (h - size) / 2, size };
    const snap = { s: v.s, turn: 1, over: false };
    if (wide) drawOaq(ctx, snap, r, 1, { sel: v.sel ?? -1, anim: v.anim });
    else drawGanh(ctx, snap, r, v.sel ?? -1, v.fx);
    frame = requestAnimationFrame(draw);
  };
  set(); draw();
}

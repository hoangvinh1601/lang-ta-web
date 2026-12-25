// Classic boards for Ô ăn quan and Cờ gánh, drawn on a 2D canvas, with tap → move helpers.
import { drawItem } from './items2d.js';
import { PITS, isQuan } from '../games/o-an-quan.js';
import { SIZE, neighbours } from '../games/co-ganh.js';

const INK = '#3b2a1e', TEAM = { 1: '#2f80ed', 2: '#eb4b3d' };

// ---------- Ô ăn quan: quan at both ends, team 1's row at the bottom ----------
const words = (r, px) => Math.round(Math.max(px, r.least || 0)); // r.least: words are never smaller than this, however small the board
// r.tall: how much taller than wide a square is, so that a phone held upright is filled
function oaqLayout(r) {
  const cw = r.size / 7, ch = cw * (r.tall || 1.1), top = r.y + (r.size - ch * 2) / 2;
  const cellOf = (i) => {
    if (i === 0) return { x: r.x, y: top, w: cw, h: ch * 2 };
    if (i === 6) return { x: r.x + cw * 6, y: top, w: cw, h: ch * 2 };
    if (i < 6) return { x: r.x + cw * i, y: top + ch, w: cw, h: ch };
    return { x: r.x + cw * (12 - i), y: top, w: cw, h: ch };
  };
  return { cw, ch, top, cellOf };
}

// Arrow buttons beside the chosen pit: which way the stones go, in screen terms.
// On the bottom row +1 runs rightwards; on the top row +1 runs leftwards.
export function oaqArrows(r, pit) {
  const L = oaqLayout(r), c = L.cellOf(pit), bottom = pit < 6, px = words(r, L.cw * 0.19), w = Math.max(L.cw * 0.95, px * 6.4), h = Math.max(L.cw * 0.46, px * 2.4), x = Math.min(Math.max(c.x + c.w / 2 - w - 4, r.x), r.x + r.size - 2 * w - 8);
  const y = bottom ? c.y + c.h + 10 : c.y - h - 10;
  return [
    { dir: bottom ? -1 : 1, x, y, w, h, label: '◀ Rải trái' },
    { dir: bottom ? 1 : -1, x: x + w + 8, y, w, h, label: 'Rải phải ▶' },
  ];
}

// ui: { sel: chosen pit, anim: one replay step { k, i, hand, v } }
export function drawOaq(ctx, s, r, myTeam, ui = {}) {
  const g = ui.anim?.s || s.s, L = oaqLayout(r), step = ui.anim;
  const myTurn = myTeam && s.turn === myTeam && !s.over && !step;
  ctx.fillStyle = '#f0dcae'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, r.x - 6, L.top - 6, r.size + 12, L.ch * 2 + 12, 28); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const c = L.cellOf(i), mine = myTurn && PITS[myTeam].includes(i) && g.c[i] > 0;
    ctx.fillStyle = i === ui.sel && !step ? '#ffe680' : mine ? '#fff3c4' : '#f7e8c4';
    ctx.beginPath();
    if (isQuan(i)) ctx.ellipse(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.45, c.h * 0.47, 0, 0, 7); else ctx.rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    if (step && step.i === i) { // where the hand is now
      ctx.strokeStyle = step.k === 'eat' ? '#eb4b3d' : step.k === 'end' ? '#8a6a40' : '#ffb300'; ctx.lineWidth = 7; ctx.stroke();
    }
    if (g.big[i]) { ctx.fillStyle = '#6b5a4a'; ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + c.h * 0.35, c.w * 0.16, 0, 7); ctx.fill(); }
    for (let k = 0; k < g.c[i]; k++) {
      const a = k * 2.4, d = Math.min(c.w, c.h) * (0.08 + (k % 6) * (r.tall > 1.5 ? 0.055 : 0.045));
      ctx.fillStyle = ['#8d8d96', '#a39a8a', '#7a7a84'][k % 3];
      ctx.beginPath(); ctx.arc(c.x + c.w / 2 + Math.cos(a) * d, c.y + c.h * (isQuan(i) ? 0.62 : 0.5) + Math.sin(a) * d, c.w * (r.tall > 1.5 ? 0.08 : 0.055), 0, 7); ctx.fill();
    }
    ctx.fillStyle = INK; ctx.font = `bold ${words(r, L.cw * 0.18)}px Nunito, system-ui`; ctx.textAlign = 'center'; // in a quan square, which is round, in the middle at the bottom
    ctx.fillText(String(g.c[i] + (g.big[i] ? 10 : 0)), c.x + c.w * (isQuan(i) ? 0.5 : 0.82), c.y + c.h * (isQuan(i) ? 0.9 : 1) - 8);
  }
  // the hand: stones still to drop, floating over the current square
  if (step) {
    const c = L.cellOf(step.i), x = Math.min(Math.max(c.x + c.w / 2, r.x + L.cw), r.x + r.size - L.cw), y = L.top + L.ch; // on the line between the rows, by the current square
    const text = { pick: `Bốc ${step.hand} viên`, drop: step.hand ? `Còn ${step.hand} viên` : 'Hết sỏi trên tay', eat: `Ăn ${step.v} điểm!`, end: step.why === 'quan' ? 'Gặp ô quan, dừng' : 'Hai ô trống, mất lượt' }[step.k];
    bubble(ctx, x, y, text, words(r, L.cw * 0.15), step.k === 'eat' ? '#eb4b3d' : '#3b2a1e');
  }
  if (myTurn && ui.sel >= 0) for (const a of oaqArrows(r, ui.sel)) {
    ctx.fillStyle = '#2f80ed'; roundRect(ctx, a.x, a.y, a.w, a.h, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `bold ${words(r, L.cw * 0.19)}px Nunito, system-ui`; ctx.fillText(a.label, a.x + a.w / 2, a.y + a.h * 0.64);
  }
  const say = words(r, L.cw * 0.22), low = say * 1.6, side = ui.sel >= 0 && myTurn ? oaqArrows(r, ui.sel)[0].h + 12 : 0; // under the arrows while they are there
  ctx.textAlign = 'center'; ctx.font = `bold ${say}px Nunito, system-ui`;
  ctx.fillStyle = TEAM[2]; ctx.fillText(`Đội Đỏ: ${g.score[2]} điểm`, r.x + r.size / 2, L.top - 18 - (myTeam === 2 ? side : 0));
  ctx.fillStyle = TEAM[1]; ctx.fillText(`Đội Xanh: ${g.score[1]} điểm`, r.x + r.size / 2, L.top + L.ch * 2 + 12 + say + (myTeam === 1 ? side : 0));
  if (myTurn && !(ui.sel >= 0)) { ctx.fillStyle = INK; ctx.font = `${words(r, L.cw * 0.17)}px Nunito, system-ui`; ctx.fillText('Chạm một ô sáng của bạn để bốc sỏi', r.x + r.size / 2, L.top + L.ch * 2 + 12 + say + low); }
}

// Tap: an arrow (play), or one of your pits with stones (choose it). Returns { move } or { sel }.
export function hitOaq(s, r, x, y, myTeam, sel) {
  if (sel >= 0) for (const a of oaqArrows(r, sel)) if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return { move: { pit: sel, dir: a.dir } };
  const L = oaqLayout(r);
  for (const i of PITS[myTeam]) {
    const c = L.cellOf(i);
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h && s.s.c[i]) return { sel: i };
  }
  return null;
}

function bubble(ctx, x, y, text, px, color) {
  ctx.font = `bold ${px}px Nunito, system-ui`; const w = ctx.measureText(text).width + px;
  ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = color; ctx.lineWidth = 3; roundRect(ctx, x - w / 2, y - px, w, px * 1.6, px * 0.6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, x, y + px * 0.35);
}

// ---------- Cờ gánh: 5x5 points with diagonals ----------
const node = (r, i) => ({ x: r.x + (i % SIZE + 0.5) * r.size / SIZE, y: r.y + (Math.floor(i / SIZE) + 0.5) * r.size / SIZE });

// fx: the last move { from, to, turned: [points that changed colour] } to show for a moment.
export function drawGanh(ctx, s, r, sel, fx) {
  const b = s.s.b, step = r.size / SIZE;
  ctx.fillStyle = '#f0dcae'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, r.x, r.y, r.size, r.size, 24); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#8a6a40';
  for (let i = 0; i < SIZE * SIZE; i++) for (const { to } of neighbours(i)) if (to > i) { const a = node(r, i), c = node(r, to); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); }
  const targets = sel >= 0 ? neighbours(sel).filter(({ to }) => !b[to]).map(({ to }) => to) : [];
  for (let i = 0; i < b.length; i++) {
    const p = node(r, i);
    if (targets.includes(i)) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(p.x, p.y, step * 0.16, 0, 7); ctx.fill(); }
    if (!b[i]) continue;
    if (i === sel) { ctx.fillStyle = '#ffd54a88'; ctx.beginPath(); ctx.arc(p.x, p.y, step * 0.42, 0, 7); ctx.fill(); }
    drawItem(ctx, b[i] === 1 ? 'non-la' : 'gao-dua', p.x, p.y, step * 0.3, b[i]);
  }
  if (fx) {
    const a = node(r, fx.from), c = node(r, fx.to), pulse = 0.38 + Math.sin(performance.now() / 120) * 0.05;
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = step * 0.08; ctx.lineCap = 'round'; ctx.setLineDash([step * 0.1, step * 0.12]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = step * 0.06; ctx.strokeStyle = '#eb4b3d';
    for (const i of fx.turned) { const p = node(r, i); ctx.beginPath(); ctx.arc(p.x, p.y, step * pulse, 0, 7); ctx.stroke(); }
    if (fx.turned.length) bubble(ctx, c.x, c.y - step * 0.55, fx.turned.length === 2 && fx.kind !== 'vay' ? 'Gánh! Đổi màu 2 quân' : `Ăn ${fx.turned.length} quân!`, Math.round(step * 0.16), '#eb4b3d');
  }
}

export function hitGanh(r, x, y) {
  for (let i = 0; i < SIZE * SIZE; i++) { const p = node(r, i); if (Math.hypot(p.x - x, p.y - y) < r.size / SIZE * 0.45) return i; }
  return -1;
}

function roundRect(ctx, x, y, w, h, rr) {
  ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
}

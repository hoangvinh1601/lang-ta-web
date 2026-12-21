// Classic boards for Ô ăn quan and Cờ gánh, drawn on a 2D canvas, with tap → move helpers.
import { drawItem } from './items2d.js';
import { PITS, isQuan } from '../games/o-an-quan.js';
import { SIZE, neighbours } from '../games/co-ganh.js';

const INK = '#3b2a1e', TEAM = { 1: '#2f80ed', 2: '#eb4b3d' };

// ---------- Ô ăn quan: quan at both ends, team 1's row at the bottom ----------
function oaqLayout(r) {
  const cw = r.size / 7, ch = cw * 1.1, top = r.y + (r.size - ch * 2) / 2;
  const cellOf = (i) => {
    if (i === 0) return { x: r.x, y: top, w: cw, h: ch * 2 };
    if (i === 6) return { x: r.x + cw * 6, y: top, w: cw, h: ch * 2 };
    if (i < 6) return { x: r.x + cw * i, y: top + ch, w: cw, h: ch };
    return { x: r.x + cw * (12 - i), y: top, w: cw, h: ch };
  };
  return { cw, ch, top, cellOf };
}

export function drawOaq(ctx, s, r, myTeam) {
  const g = s.s, L = oaqLayout(r);
  ctx.fillStyle = '#f0dcae'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, r.x - 6, L.top - 6, r.size + 12, L.ch * 2 + 12, 28); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const c = L.cellOf(i), mine = myTeam && PITS[myTeam].includes(i) && s.turn === myTeam && !s.over;
    ctx.fillStyle = mine ? '#fff3c4' : '#f7e8c4';
    ctx.beginPath();
    if (isQuan(i)) ctx.ellipse(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.45, c.h * 0.47, 0, 0, 7); else ctx.rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6);
    ctx.fill(); ctx.stroke();
    if (g.big[i]) { ctx.fillStyle = '#6b5a4a'; ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + c.h * 0.35, c.w * 0.16, 0, 7); ctx.fill(); }
    for (let k = 0; k < g.c[i]; k++) {
      const a = k * 2.4, d = Math.min(c.w, c.h) * (0.08 + (k % 6) * 0.045);
      ctx.fillStyle = ['#8d8d96', '#a39a8a', '#7a7a84'][k % 3];
      ctx.beginPath(); ctx.arc(c.x + c.w / 2 + Math.cos(a) * d, c.y + c.h * (isQuan(i) ? 0.62 : 0.5) + Math.sin(a) * d, c.w * 0.055, 0, 7); ctx.fill();
    }
    ctx.fillStyle = INK; ctx.font = `bold ${Math.round(L.cw * 0.18)}px system-ui`; ctx.textAlign = 'right';
    ctx.fillText(String(g.c[i] + (g.big[i] ? 10 : 0)), c.x + c.w - 8, c.y + c.h - 8);
    if (mine && g.c[i]) { ctx.textAlign = 'center'; ctx.fillStyle = '#7a1d16'; ctx.fillText('◀', c.x + c.w * 0.18, c.y + c.h * 0.22); ctx.fillText('▶', c.x + c.w * 0.82, c.y + c.h * 0.22); }
  }
  ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(L.cw * 0.22)}px system-ui`;
  ctx.fillStyle = TEAM[2]; ctx.fillText(`Đội Đỏ: ${g.score[2]} điểm`, r.x + r.size / 2, L.top - 18);
  ctx.fillStyle = TEAM[1]; ctx.fillText(`Đội Xanh: ${g.score[1]} điểm`, r.x + r.size / 2, L.top + L.ch * 2 + 34);
}

// Tap the left or right half of one of your pits to sow that way.
export function hitOaq(s, r, x, y, myTeam) {
  const L = oaqLayout(r);
  for (const i of PITS[myTeam]) {
    const c = L.cellOf(i);
    if (x < c.x || x > c.x + c.w || y < c.y || y > c.y + c.h) continue;
    const right = x > c.x + c.w / 2, bottom = i < 6; // +1 runs rightwards on the bottom row, leftwards on top
    return { pit: i, dir: right === bottom ? 1 : -1 };
  }
  return null;
}

// ---------- Cờ gánh: 5x5 points with diagonals ----------
const node = (r, i) => ({ x: r.x + (i % SIZE + 0.5) * r.size / SIZE, y: r.y + (Math.floor(i / SIZE) + 0.5) * r.size / SIZE });

export function drawGanh(ctx, s, r, sel) {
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
}

export function hitGanh(r, x, y) {
  for (let i = 0; i < SIZE * SIZE; i++) { const p = node(r, i); if (Math.hypot(p.x - x, p.y - y) < r.size / SIZE * 0.45) return i; }
  return -1;
}

function roundRect(ctx, x, y, w, h, rr) {
  ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
}

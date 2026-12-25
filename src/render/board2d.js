// Classic paper board, also used as the minimap in the arena.
import { drawItem } from './items2d.js';
import { MARGIN } from '../game/arena.js';

export function drawBoard(ctx, s, size, { me = null, mini = false, aim = -1 } = {}) { // aim: the square under your finger
  // The minimap also shows the grass ring where items lie (pad cells each side).
  const n = s.n, pad = mini ? MARGIN : 0, cell = size / (n + 2 * pad);
  ctx.clearRect(0, 0, size, size);
  if (mini) { ctx.fillStyle = 'rgba(120,200,110,.85)'; ctx.fillRect(0, 0, size, size); }
  ctx.save();
  ctx.translate(pad * cell, pad * cell);
  size = n * cell;
  ctx.fillStyle = mini ? 'rgba(255,248,225,.92)' : '#fff8e1';
  ctx.fillRect(0, 0, size, size);
  if (aim >= 0) { ctx.fillStyle = '#ffd54a55'; ctx.fillRect(0, Math.floor(aim / n) * cell, size, cell); ctx.fillRect(aim % n * cell, 0, cell, size); }
  ctx.strokeStyle = mini ? 'rgba(120,90,50,.35)' : '#cfb47c'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) { ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, size); ctx.moveTo(0, i * cell); ctx.lineTo(size, i * cell); }
  ctx.stroke();
  const win = new Set(s.line || []);
  for (let i = 0; i < n * n; i++) {
    const t = +s.board[i];
    if (!t) continue;
    const x = (i % n + 0.5) * cell, y = (Math.floor(i / n) + 0.5) * cell;
    if (win.has(i)) { ctx.fillStyle = '#ffd54a'; ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell); }
    drawItem(ctx, s.kinds[i], x, y, cell * 0.36, t);
  }
  for (const [, team, , x, z] of s.items) dot(ctx, x * cell, z * cell, 2.2, team === 1 ? '#2f80ed' : '#eb4b3d');
  for (const p of s.players) if (mini) dot(ctx, p.x * cell, p.z * cell, p.id === me ? 4.5 : 3.2, p.id === me ? '#ffd54a' : p.team === 1 ? '#173f78' : '#7a1d16');
  ctx.restore();
}

function dot(ctx, x, y, r, c) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

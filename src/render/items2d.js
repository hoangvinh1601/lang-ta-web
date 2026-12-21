// Village items drawn with plain canvas shapes (no image files). Used on the classic board and the minimap.
const DARK = { 1: '#173f78', 2: '#7a1d16' };

export function drawItem(ctx, kind, x, y, r, team) {
  const fill = team === 1 ? '#2f80ed' : '#eb4b3d', line = DARK[team];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'non-la') {
    ctx.moveTo(-r, r * 0.45); ctx.lineTo(0, -r * 0.8); ctx.lineTo(r, r * 0.45); ctx.quadraticCurveTo(0, r * 0.75, -r, r * 0.45);
  } else if (kind === 'gao-dua') {
    ctx.arc(-r * 0.15, 0, r * 0.7, 0, Math.PI); ctx.closePath();
    ctx.moveTo(r * 0.55, 0); ctx.lineTo(r, -r * 0.7);
  } else if (kind === 'trai-buoi') {
    ctx.arc(0, r * 0.1, r * 0.75, 0, Math.PI * 2);
    ctx.moveTo(0, -r * 0.62); ctx.quadraticCurveTo(r * 0.5, -r, r * 0.6, -r * 0.6);
  } else if (kind === 'con-dieu') {
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, -r * 0.1); ctx.lineTo(0, r * 0.7); ctx.lineTo(-r * 0.7, -r * 0.1); ctx.closePath();
    ctx.moveTo(0, r * 0.7); ctx.quadraticCurveTo(r * 0.4, r, 0, r * 1.1);
  } else if (kind === 'am-tra') {
    ctx.ellipse(0, r * 0.15, r * 0.65, r * 0.55, 0, 0, Math.PI * 2);
    ctx.moveTo(r * 0.6, 0); ctx.lineTo(r, -r * 0.35);
    ctx.moveTo(-r * 0.25, -r * 0.45); ctx.lineTo(r * 0.25, -r * 0.45);
  } else {
    roundRect(ctx, -r * 0.85, -r * 0.6, r * 0.7, r * 1.2, r * 0.3);
    roundRect(ctx, r * 0.15, -r * 0.6, r * 0.7, r * 1.2, r * 0.3);
  }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.15, r * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, rr) {
  ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
}

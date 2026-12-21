// Small map in the corner of the village screen; tap it to open the big map.
import { PROPS, ROADS, RIVER, RADIUS, NPCS, npcPos } from '../game/village.js';
import { SPOTS } from '../game/life.js';

const COL = { house: '#b5651d', dinh: '#c0392b', school: '#e0a030', chua: '#d35400', mieu: '#d35400', field: '#5aa848', pond: '#3fb8e6', stage: '#9b59b6', kiln: '#8e5a3a' };

// Draws the whole island onto a square canvas. me: { x, z, face }, t: village clock.
export function drawMinimap(cv, me, t, big) {
  const n = cv.width, x = cv.getContext('2d'), k = n / (RADIUS * 2 + 8), X = (v) => n / 2 + v * k;
  x.clearRect(0, 0, n, n);
  x.fillStyle = '#2fa8dc'; x.beginPath(); x.arc(n / 2, n / 2, n / 2, 0, 7); x.fill();
  x.fillStyle = '#86d86a'; x.beginPath(); x.arc(n / 2, n / 2, RADIUS * k, 0, 7); x.fill();
  x.fillStyle = '#3fb8e6'; x.fillRect(X(RIVER.x0), X(-RADIUS), (RIVER.x1 - RIVER.x0) * k, RADIUS * 2 * k);
  x.strokeStyle = '#e8c98e'; x.lineCap = 'round';
  for (const [x1, z1, x2, z2, w] of ROADS) { x.lineWidth = Math.max(2, w * k); x.beginPath(); x.moveTo(X(x1), X(z1)); x.lineTo(X(x2), X(z2)); x.stroke(); }
  for (const p of PROPS) {
    if (p.kind === 'field') { x.fillStyle = COL.field; x.fillRect(X(p.x - p.w / 2), X(p.z - p.d / 2), p.w * k, p.d * k); continue; }
    const c = COL[p.kind]; if (!c || !p.r) continue;
    x.fillStyle = c; const r = Math.max(2, p.r * k); x.fillRect(X(p.x) - r, X(p.z) - r, r * 2, r * 2);
  }
  x.fillStyle = '#6b3f1d';
  for (const s of SPOTS) x.fillRect(X(s.x) - 2, X(s.z) - 2, 4, 4);
  for (const v of NPCS) {
    const q = npcPos(v, t); x.fillStyle = v.game ? '#ffd54a' : '#ffffff';
    x.beginPath(); x.arc(X(q.x), X(q.z), v.game ? (big ? 5 : 3.5) : 2, 0, 7); x.fill();
    if (v.game) { x.strokeStyle = '#7a4b1f'; x.lineWidth = 1; x.stroke(); }
  }
  if (big) {
    x.font = 'bold 13px system-ui'; x.textAlign = 'center'; x.fillStyle = '#3b2412';
    const label = (s, a, b) => { x.fillStyle = '#ffffffcc'; const w = x.measureText(s).width + 8; x.fillRect(X(a) - w / 2, X(b) - 10, w, 16); x.fillStyle = '#3b2412'; x.fillText(s, X(a), X(b) + 2); };
    label('Đình làng', 0, -33); label('Làng Ta', 0, 30);
    for (const p of PROPS) if (p.kind === 'sign') label(p.text.charAt(0) + p.text.slice(1).toLowerCase(), p.x, p.z + 5);
    for (const v of NPCS) if (v.game) { const q = npcPos(v, t); label(v.name, q.x, q.z - 4); }
  }
  // me: a red arrow pointing where I face
  const a = me.face, px = X(me.x), pz = X(me.z), s = big ? 9 : 6;
  x.fillStyle = '#eb4b3d'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath();
  x.moveTo(px + Math.sin(a) * s, pz + Math.cos(a) * s);
  x.lineTo(px + Math.sin(a + 2.5) * s * 0.8, pz + Math.cos(a + 2.5) * s * 0.8);
  x.lineTo(px + Math.sin(a - 2.5) * s * 0.8, pz + Math.cos(a - 2.5) * s * 0.8);
  x.closePath(); x.fill(); x.stroke();
}

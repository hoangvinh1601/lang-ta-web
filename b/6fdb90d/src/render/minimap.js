// Small map in the corner of the village screen; tap it to open the big map.
import { PROPS, ROADS, RADIUS, NPCS, npcPos, SPOTS, PATCHES, SOIL } from '../game/village.js';
import { GAMES } from '../core/modes.js';

const COL = { house: '#b5651d', dinh: '#c0392b', school: '#e0a030', chua: '#d35400', mieu: '#d35400', field: '#5aa848', terrace: '#c9b800', stage: '#9b59b6', kiln: '#8e5a3a' };

// Draws the whole island onto a square canvas. me: { x, z, face }, t: village clock.
export function drawMinimap(cv, me, t, big, marks = []) {
  const n = cv.width, x = cv.getContext('2d'), k = n / (RADIUS * 2 + 8), X = (v) => n / 2 + v * k;
  x.clearRect(0, 0, n, n);
  x.fillStyle = '#2fa8dc'; x.beginPath(); x.arc(n / 2, n / 2, n / 2, 0, 7); x.fill();
  x.fillStyle = '#86d86a'; x.beginPath(); x.arc(n / 2, n / 2, RADIUS * k, 0, 7); x.fill();
  const FIELD = PROPS.find((p) => p.kind === 'field'); x.fillStyle = COL.field; x.fillRect(X(FIELD.x - FIELD.w / 2), X(FIELD.z - FIELD.d / 2), FIELD.w * k, FIELD.d * k);
  x.fillStyle = '#3fb8e6'; for (const p of PATCHES) if (SOIL[p.kind].water) { x.beginPath(); if (p.r) x.arc(X(p.x), X(p.z), p.r * k, 0, 7); else { const d = Math.min(p.hd, RADIUS); x.rect(X(p.x) - p.hw * k, X(p.z - d), p.hw * 2 * k, d * 2 * k); } x.fill(); } // all the water you can get wet in
  x.strokeStyle = '#e8c98e'; x.lineCap = 'round';
  for (const [x1, z1, x2, z2, w] of ROADS) { x.lineWidth = Math.max(2, w * k); x.beginPath(); x.moveTo(X(x1), X(z1)); x.lineTo(X(x2), X(z2)); x.stroke(); }
  for (const p of PROPS) {
    const c = COL[p.kind]; if (!c || !p.r) continue;
    x.fillStyle = c; const r = Math.max(2, p.r * k); x.fillRect(X(p.x) - r, X(p.z) - r, r * 2, r * 2);
  }
  for (const s of SPOTS) { // garden and fishing spots brown, pebble piles grey with a yellow ring
    const stone = s.kind === 'pile' || s.kind === 'big';
    x.fillStyle = stone ? '#8d8d96' : '#6b3f1d'; x.beginPath(); x.arc(X(s.x), X(s.z), stone ? (big ? 4 : 2.5) : 2, 0, 7); x.fill();
    if (stone) { x.strokeStyle = '#ffd54a'; x.lineWidth = 1.5; x.stroke(); }
  }
  for (const v of NPCS) {
    const q = npcPos(v, t); x.fillStyle = v.game ? '#ffd54a' : '#ffffff';
    x.beginPath(); x.arc(X(q.x), X(q.z), v.game ? (big ? 5 : 3.5) : 2, 0, 7); x.fill();
    if (v.game) { x.strokeStyle = '#7a4b1f'; x.lineWidth = 1; x.stroke(); }
  }
  if (big) {
    x.font = '800 13px Nunito, system-ui'; x.textAlign = 'center'; x.fillStyle = '#3b2412';
    const placed = [];
    const label = (s, a, b) => { // nudge a label up, down or aside until it overlaps no other, and in from the round edge until all of it is on the map
      const w = x.measureText(s).width + 8;
      for (const [dx, dy] of [0, -18, 18, -36, 36, -54, 54].flatMap((dy) => [[0, dy], [26, dy], [-26, dy]])) {
        const y = X(b) + dy, far = Math.abs(y - 2 - n / 2) + 8, room = Math.sqrt(Math.max(0, (n / 2 - 4) ** 2 - far * far)) - w / 2; if (room < 0) continue; const cx = Math.max(n / 2 - room, Math.min(n / 2 + room, X(a) + dx)), box = [cx - w / 2, y - 10, w, 16];
        if (placed.some((o) => box[0] < o[0] + o[2] && o[0] < box[0] + box[2] && box[1] < o[1] + o[3] && o[1] < box[1] + box[3])) continue;
        placed.push(box); x.fillStyle = '#ffffffdd'; x.fillRect(...box); x.fillStyle = '#3b2412'; x.fillText(s, cx, y + 2); return;
      }
    };
    label('Đình làng', 0, -33); label('Làng Ta', 0, 30); label('Chùa Một Cột', 22, -47); label('Ruộng bậc thang', -78, 4);
    for (const p of PROPS) if (p.kind === 'sign') label(p.text.charAt(0) + p.text.slice(1).toLowerCase(), p.x, p.z + 5);
    for (const v of NPCS) if (v.game) { const q = npcPos(v, t); label(`${v.name}: ${GAMES[v.game].name}`, q.x, q.z - 4); }
  }
  for (const m of marks) { // where you are sent: the same gem as over the place
    const q = m.who ? npcPos(m.who, t) : m, a = X(q.x), b = X(q.z), r = big ? 11 : 9;
    x.fillStyle = '#ffb300'; x.strokeStyle = '#3b2412'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r * 0.75, b); x.lineTo(a, b + r); x.lineTo(a - r * 0.75, b); x.closePath(); x.fill(); x.stroke();
  }
  // me: a red arrow pointing where I face
  const a = me.face, px = X(me.x), pz = X(me.z), s = big ? 9 : 6;
  x.fillStyle = '#eb4b3d'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath();
  x.moveTo(px + Math.sin(a) * s, pz + Math.cos(a) * s);
  x.lineTo(px + Math.sin(a + 2.5) * s * 0.8, pz + Math.cos(a + 2.5) * s * 0.8);
  x.lineTo(px + Math.sin(a - 2.5) * s * 0.8, pz + Math.cos(a - 2.5) * s * 0.8);
  x.closePath(); x.fill(); x.stroke();
}

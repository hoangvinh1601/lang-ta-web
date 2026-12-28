// The paper boards (Caro, Ô ăn quan, Cờ gánh), with the same shape as the 3D views: draw, resize, busy, dispose.
import { drawBoard } from '../render/board2d.js';
import { drawOaq, hitOaq, drawGanh, hitGanh } from '../render/folk2d.js';
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';

const STEP_TIME = { pick: 0.7, drop: 0.38, eat: 1.1, end: 1 };

// onMove(move): Ô ăn quan and Cờ gánh. onCell(cell): Caro.
export function createFlatBoard(place, { onMove, onCell, tell }) {
  const canvas = place.appendChild(document.createElement('canvas')), ctx = canvas.getContext('2d');
  let s = null, team = 0, sel = -1, seen = 0, stepT = 0, fx = null;
  const queue = []; // steps of a sowing still to be shown

  // Square boards fit the height; Ô ăn quan is a long strip, so it fits the width.
  function rect() {
    const w = canvas.width, h = canvas.height, d = devicePixelRatio;
    if (s.game === 'o-an-quan') { const size = Math.min(w * 0.94, (h - 170 * d) / 0.45), room = (h - 330 * d) / 2 / (size / 7); return { x: (w - size) / 2, y: (h - size) / 2 - 10 * d, size, least: 15 * d, tall: Math.min(2.2, Math.max(1.1, room)) }; } // room for arrows and scores
    const size = Math.min(w, h - 80 * d) * 0.94;
    return { x: (w - size) / 2, y: (h - size) / 2 + 30 * d, size };
  }

  // Each move is shown slowly so players can see what happened: Ô ăn quan step by step (pick, drop, eat),
  // Cờ gánh with the move arrow and the pieces that turned.
  function replay(dt) {
    if (s.moveNo && s.moveNo !== seen && s.last) {
      seen = s.moveNo;
      const { team: by, move, before } = s.last;
      if (s.game === 'o-an-quan') OAQ.sow(OAQ.clone(before), by, move, queue);
      if (s.game === 'co-ganh') { const after = GANH.clone(before); GANH.apply(after, by, move); fx = { ...move, turned: after.b.map((v, i) => (before.b[i] && v && v !== before.b[i] ? i : -1)).filter((i) => i >= 0), left: 2.2 }; }
    }
    if (queue.length && (stepT += dt) > STEP_TIME[queue[0].k]) { queue.shift(); stepT = 0; }
    if (fx && (fx.left -= dt) <= 0) fx = null;
  }

  canvas.onclick = (e) => {
    if (queue.length) { queue.length = 0; return; } // a tap skips the replay
    if (!s || s.over || s.turn !== team) return;
    const b = rect(), px = e.clientX * devicePixelRatio, py = e.clientY * devicePixelRatio;
    if (s.game === 'o-an-quan') {
      const h = hitOaq(s, b, px, py, team, sel);
      if (h?.move) { onMove(h.move); sel = -1; } else if (h) sel = h.sel;
    } else if (s.game === 'co-ganh') { // tap your piece, then a highlighted point
      const i = hitGanh(b, px, py);
      if (i < 0) return;
      if (s.s.b[i] === team) sel = i;
      else if (sel >= 0) { onMove({ from: sel, to: i }); sel = -1; }
    }
  };
  // Caro: the squares are small under a finger, so its row and column light up while you hold, and the piece goes down where you let go.
  // On a square that is taken the board shakes its head and a line says why.
  let aim = -1, no = 0; const cellAt = (e) => {
    if (!s?.board || s.over) return -1; const b = rect(), x = Math.floor((e.clientX * devicePixelRatio - b.x) / b.size * s.n), y = Math.floor((e.clientY * devicePixelRatio - b.y) / b.size * s.n);
    return x >= 0 && y >= 0 && x < s.n && y < s.n ? y * s.n + x : -1;
  }, aimAt = (e) => { const c = cellAt(e); aim = c >= 0 && s.turn === team && !+s.board[c] ? c : -1; return c; };
  canvas.onpointerdown = canvas.onpointermove = aimAt; canvas.onpointerleave = canvas.onpointercancel = () => { aim = -1; };
  canvas.onpointerup = (e) => { const c = aimAt(e); if (aim >= 0) onCell(aim); else if (c >= 0) { no = 0.35; tell(s.turn === team ? 'Ô này có quân rồi, chọn ô trống' : 'Chờ đội kia đi xong'); } aim = -1; };

  return {
    busy: () => queue.length > 0,
    draw(state, myTeam, dt) {
      s = state; team = myTeam; replay(dt);
      const b = rect();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (s.game === 'o-an-quan') return drawOaq(ctx, s, b, team, { sel, anim: queue[0] });
      if (s.game === 'co-ganh') return drawGanh(ctx, s, b, sel, fx);
      no = Math.max(0, no - dt); ctx.translate(b.x + Math.sin(no * 50) * no * 24 * devicePixelRatio, b.y); drawBoard(ctx, s, b.size, { aim });
    },
    resize(w, h) { canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; },
    dispose() { canvas.remove(); },
  };
}

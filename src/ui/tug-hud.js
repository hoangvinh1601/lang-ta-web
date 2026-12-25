// Kéo co controls: a "Dô ta" beat ring, Ghì (hold, or Shift) to dig in, a breath bar, your team role,
// and the mini game card that pops up whenever the game hands you one (same as the Godot build).
import { TUG } from '../game/tug.js';
import { MINI, createMini, swap3, placePiece, tapKnot, stepMini } from '../game/minis.js';

const ITEMS = [['Nón', '#f2c94c'], ['Bánh', '#6fcf97'], ['Cam', '#f2994a'], ['Sen', '#f78fb3'], ['Cá', '#56ccf2']];
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

export function createTugHud(host, session) {
  const root = el('div', 'tug', '<b class="tug-pop"></b><div class="panel tug-mini" hidden></div>'); host.append(root);
  // the bars and buttons join the match's own rows, so on a narrow window they wrap instead of lying on each other
  const top = el('div', 'tug-top', `<div class="tug-meter"><i></i><span>Đội bạn</span><span>Đội kia</span></div>
    <p class="chip tug-how">Bấm Kéo <kbd>(phím cách)</kbd> đúng lúc vòng tròn khép lại: "Dô!". Mệt thì giữ Ghì <kbd>(Shift)</kbd> để lấy hơi.</p><p class="chip tug-feed" hidden></p>`);
  const left = el('div', 'tug-left', '<p class="chip tug-role"></p><span>Hơi sức <span class="tug-breath"><i></i></span></span>');
  const act = host.querySelector('#act-btn'), row = el('div', 'tug-row', '<button class="tug-brace">Ghì</button><div class="tug-ring"><i></i><b>Dô!</b></div>');
  host.querySelector('.hud').append(top); act.before(left, row); row.firstChild.after(act);
  const $ = (q) => host.querySelector(q);
  let st = {}, mini = null, sel = null, piece = -1, popT = 0, feedT = 0, sent = false, paused = false, boosted = 0;
  const say = (text, color) => { $('.tug-pop').textContent = text; $('.tug-pop').style.color = color; popT = 0.8; };

  const brace = (on) => session.play({ brace: on });
  const bb = $('.tug-brace');
  bb.onpointerdown = (e) => { e.preventDefault(); brace(true); };
  bb.onpointerup = bb.onpointerleave = () => brace(false);
  const shift = (e) => { if (e.key === 'Shift' && !e.repeat) brace(e.type === 'keydown'); };
  addEventListener('keydown', shift); addEventListener('keyup', shift);

  function drawMini() {
    const box = $('.tug-mini'); left.style.visibility = row.style.visibility = mini ? 'hidden' : ''; // your hands are full: no pulling meanwhile
    if (!mini) { box.hidden = true; return; }
    box.hidden = false;
    let body = '';
    if (mini.kind === 'ghep') body = `<div class="m3">${mini.grid.flatMap((r, y) => r.map((k, x) => `<button data-x="${x}" data-y="${y}" style="background:${ITEMS[k][1]}"${sel && sel[0] === x && sel[1] === y ? ' class="on"' : ''}>${ITEMS[k][0]}</button>`)).join('')}</div>`;
    if (mini.kind === 'xep') body = `<div class="mb">${mini.mat.flatMap((r, y) => r.map((v, x) => `<button data-x="${x}" data-y="${y}" class="${v ? 'full' : ''}"></button>`)).join('')}</div>
      <div class="pieces">${mini.pieces.map((p, i) => { const w = Math.max(...p.map((c) => c[0])) + 1, h = Math.max(...p.map((c) => c[1])) + 1; return `<button data-p="${i}" class="${i === piece ? 'on' : ''}" style="grid-template-columns:repeat(${w},12px)">${Array.from({ length: w * h }, (_, k) => `<i class="${p.some((c) => c[0] === k % w && c[1] === Math.floor(k / w)) ? 'f' : ''}"></i>`).join('')}</button>`; }).join('')}</div>`;
    if (mini.kind === 'nut') body = `<div class="knot"><i style="left:${mini.zone * 100}%;width:${mini.w * 100}%"></i><b></b></div><button class="big knot-tap">Thắt! <kbd>(phím cách)</kbd></button>`;
    const info = mini.kind === 'ghep' ? `Đã ghép ${mini.score}/3` : mini.kind === 'xep' ? (piece < 0 ? 'Chọn mảnh, rồi chọn ô' : 'Chọn ô để đặt mảnh') : `Trúng ${mini.score}/3 · trượt ${mini.miss}/3`;
    box.innerHTML = `<h3>${MINI.NAME[mini.kind]} · thêm sức kéo</h3><p class="how">${MINI.HOW[mini.kind]}</p><div class="time"><i></i></div><p>${mini.done ? (mini.ok ? 'Thành công! Thêm sức kéo' : 'Hết giờ rồi') : info}</p>${body}`;
  }
  $('.tug-mini').onclick = (e) => {
    const b = e.target.closest('button'); if (!b || !mini || mini.done) return;
    if (b.classList.contains('knot-tap')) tapKnot(mini);
    else if (b.dataset.p) piece = +b.dataset.p;
    else if (mini.kind === 'ghep') {
      const c = [+b.dataset.x, +b.dataset.y];
      if (!sel) sel = c; else if (sel[0] === c[0] && sel[1] === c[1]) sel = null; else if (Math.abs(sel[0] - c[0]) + Math.abs(sel[1] - c[1]) === 1) { swap3(mini, sel, c); sel = null; } else sel = c;
    } else if (mini.kind === 'xep' && piece >= 0 && placePiece(mini, piece, [+b.dataset.x, +b.dataset.y]) >= 0) piece = -1;
    drawMini();
  };

  return {
    // Space: tie the knot while that card is open, else pull.
    pull() {
      if (mini?.kind === 'nut') { tapKnot(mini); drawMini(); return; }
      if (paused || st.slip > 0) return;
      session.play({ tap: true });
    },
    update(s, me, dt) {
      st = s.s.p?.[me] || {};
      const S = s.s, ph = S.beat % 1;
      // mini game stop: both teams hold the rope still while everyone plays their card
      if (S.pause > 0 && !paused) { $('.tug-feed').textContent = 'Cả hai đội dừng kéo, giữ chặt dây: ai cũng làm mini game!'; $('.tug-feed').hidden = false; feedT = 99; }
      if (!(S.pause > 0) && paused) { $('.tug-feed').textContent = 'Kéo tiếp!'; feedT = 1.5; if (mini) { mini = null; drawMini(); } }
      paused = S.pause > 0;
      act.disabled = paused; act.textContent = paused ? 'Đang giữ dây' : 'Kéo!';
      bb.disabled = paused;
      // feedback for my last pull (the state records it, so online play shows it too)
      if (st.hitAt && st.hitAt !== this.seen) { this.seen = st.hitAt; ({ perfect: () => say('Chuẩn!', '#3fae4f'), good: () => say('Được', '#2f80ed'), off: () => say('Lệch nhịp', '#9b7b5a') })[st.hit]?.(); }
      if (st.slip > 0 && !this.slipped) say('Hết hơi, trượt chân!', '#eb4b3d');
      this.slipped = st.slip > 0;
      $('.tug-meter i').style.left = `${50 + (S.rope / TUG.WIN) * 50}%`;
      const r = $('.tug-ring'); r.style.setProperty('--k', 1 + (1 - ph) * 0.8); r.classList.toggle('now', ph < 0.1 || ph > 0.9);
      $('.tug-breath i').style.width = `${(st.stam ?? 1) * 100}%`; $('.tug-breath').classList.toggle('low', st.stam < 0.25);
      $('.tug-role').textContent = st.role ? `${TUG.ROLE_NAME[st.role]} · thắng mini game: ${TUG.BOOST[st.role]}` : '';
      bb.classList.toggle('on', !!st.brace);
      popT -= dt; $('.tug-pop').style.opacity = Math.max(0, Math.min(1, popT / 0.3));
      if ((feedT -= dt) <= 0) $('.tug-feed').hidden = true;
      if (st.buff > TUG.BUFF_TIME - 0.1 && boosted !== st.hitAt + ':' + Math.round(S.pulled)) { boosted = st.hitAt + ':' + Math.round(S.pulled); say(`Thêm sức! ${TUG.BOOST[st.role] || ''}`, '#3fae4f'); }
      for (const p of s.players) {
        const o = S.p?.[p.id]; if (!o || p.id === me || !(o.buff > TUG.BUFF_TIME - 0.1)) continue;
        $('.tug-feed').textContent = `${p.team === s.players.find((x) => x.id === me)?.team ? 'Bạn cùng đội' : 'Đội kia'} thắng mini game: ${TUG.BOOST[o.role]}`; $('.tug-feed').hidden = false; feedT = 2.5;
      }
      // the game hands me a mini game: open its card; when it ends, report the result once
      if (!st.mini) sent = false;
      if (st.mini && !mini && !sent && !s.over) { mini = createMini(st.mini); sel = null; piece = -1; say(`${MINI.NAME[st.mini]}!`, '#8e5aa8'); drawMini(); }
      if (mini) {
        const before = mini.done; stepMini(mini, dt);
        if (mini.kind === 'nut') { const k = $('.knot b'); if (k) k.style.left = `${mini.x * 100}%`; }
        const t = $('.tug-mini .time i'); if (t) t.style.width = `${Math.max(0, mini.left / MINI.TIME[mini.kind]) * 100}%`;
        if (mini.done && !before) drawMini();
        if (mini.done && (mini.closeT = (mini.closeT ?? 0.7) - dt) <= 0) {
          const ok = mini.ok; mini = null; sent = true; drawMini(); session.play({ mini: ok });
          say(ok ? 'Xong! Chờ mọi người làm xong' : 'Chưa được, chờ lượt sau', ok ? '#3fae4f' : '#9b7b5a');
        }
      }
      if (s.over) { mini = null; drawMini(); }
    },
    busy: () => !!st.mini,
    dispose() { removeEventListener('keydown', shift); removeEventListener('keyup', shift); row.before(act); for (const e of [root, top, left, row]) e.remove(); },
  };
}

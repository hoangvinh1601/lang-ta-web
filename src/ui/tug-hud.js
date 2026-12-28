// Kéo co controls: a bar with a dot that runs into the green in time with the "Dô ta" beat, the button to press then, and the mini
// game card. Only what this match is made of is there to see (game/tug.js, has): breath and Ghì (hold, or Shift) come later.
import { TUG, has, beatOf, tugSoon } from '../game/tug.js';
import { MINI, createMini, swap3, placePiece, tapKnot, stepMini, goodSwap, over, closes } from '../game/minis.js';

// village goods, drawn: a hat, a square cake, an orange, a lotus, a fish
const svg = (body) => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
const ITEMS = [
  ['nón', '#fff0b8', svg('<path d="M20 7 36 29Q20 36 4 29Z" fill="#e9b93f" stroke="#8a5a18" stroke-width="2"/><path d="M13 17q7 4 14 0M9 23q11 6 22 0" fill="none" stroke="#8a5a18" stroke-width="1.6"/>')],
  ['bánh chưng', '#d6f2c4', svg('<rect x="6" y="6" width="28" height="28" rx="4" fill="#3f9a45" stroke="#1f5b2a" stroke-width="2"/><path d="M15 6v28M25 6v28M6 15h28M6 25h28" stroke="#f3e2a4" stroke-width="2.4"/>')],
  ['cam', '#ffe0c2', svg('<circle cx="20" cy="23" r="13" fill="#ff8f1f" stroke="#a84f0a" stroke-width="2"/><path d="M20 11q3-8 11-6-2 7-11 6Z" fill="#3f9a45" stroke="#1f5b2a" stroke-width="1.6"/>')],
  ['sen', '#ffdbe8', svg('<path d="M20 6q8 10 0 26-8-16 0-26Z" fill="#ff9dc0" stroke="#a83463" stroke-width="2"/><path d="M8 13q11 3 12 19Q6 29 8 13ZM32 13q-11 3-12 19 14-3 12-19Z" fill="#f56a9e" stroke="#a83463" stroke-width="2"/>')],
  ['cá', '#cdebfb', svg('<path d="M4 20q11-14 24-2l8-7v18l-8-7Q15 34 4 20Z" fill="#2f8fd0" stroke="#154a75" stroke-width="2"/><circle cx="12" cy="18" r="2.2" fill="#fff"/>')],
];
const HAND = svg('<path d="M15 37 8 25q-2-4 1-5t5 3V6q0-3 2.5-3T19 6v10l12 3q4 1 4 5l-2 13Z" fill="#ffd9b8" stroke="#3b2a1e" stroke-width="2.4" stroke-linejoin="round"/>');
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

export function createTugHud(host, session, sound = () => {}) {
  const { config } = session, H = has(config), B = beatOf(config);
  const root = el('div', 'tug', `<div class="panel tug-mini" hidden></div><div class="tug-hand" hidden>${HAND}</div>`); host.append(root);
  // the bars and buttons join the match's own rows, so on a narrow window they wrap instead of lying on each other
  const top = el('div', 'tug-top', '<div class="tug-meter"><span>Đội bạn</span><div><i></i></div><span>Đội kia</span></div><p class="chip tug-now"></p><p class="chip tug-feed" hidden></p>');
  const lane = el('div', 'tug-lane', `<i style="width:${B.good * 200}%"></i><i class="best" style="width:${B.best * 200}%"></i><u hidden></u><b></b>`);
  const cheer = el('b', 'tug-pop'), left = el('div', 'tug-left', '<span>Hơi sức <span class="tug-breath"><i></i></span></span>'), act = host.querySelector('#act-btn'), row = el('div', 'tug-row', '<button class="tug-brace">Ghì</button>');
  host.querySelector('.hud').append(top); act.before(cheer, lane, left, row); // praise comes right over the beat, where your eyes are
  row.append(act);
  const $ = (q) => host.querySelector(q), bb = $('.tug-brace'); left.hidden = bb.hidden = !H.breath;
  let st = {}, mini = null, sel = null, piece = -1, popT = 0, feedT = 0, sent = false, paused = false, boosted = 0, idle = 0, hinted = false, note = '', offs = 0, guide = '', guideT = 0, down = null, carry = -1;
  const say = (text, color) => { cheer.textContent = text; cheer.style.color = color; popT = 0.8; }, lead = (text, secs = 2.2) => { guide = text; guideT = secs; };

  const brace = (on) => H.breath && session.play({ brace: on });
  bb.onpointerdown = (e) => { e.preventDefault(); brace(true); };
  bb.onpointerup = bb.onpointerleave = bb.onpointercancel = () => brace(false);
  const shift = (e) => { if (e.key === 'Shift' && !e.repeat) brace(e.type === 'keydown'); };
  addEventListener('keydown', shift); addEventListener('keyup', shift);

  // ---------- the mini game card ----------
  const box = $('.tug-mini');
  const touch = () => { idle = 0; note = ''; if (!mini.go) { mini.go = true; session.play({ go: true }); } }; // your first real move starts the clock
  const wrong = (text) => { note = text; drawMini(); $('.tug-mini').classList.remove('no'); void root.offsetWidth; $('.tug-mini').classList.add('no'); };
  const cellsOf = (i, at) => (at ? mini.pieces[i].map(([a, b]) => `${at[0] + a},${at[1] + b}`) : []);
  function drawMini() {
    for (const e of [cheer, lane, left, row]) e.style.visibility = mini ? 'hidden' : ''; // your hands are full: no pulling meanwhile
    if (!mini) { box.hidden = true; return; }
    box.hidden = false; const m = mini, show = hinted && !m.done; let body = '';
    if (m.kind === 'ghep') { const h = show ? goodSwap(m.grid).map(String) : []; body = `<div class="m3">${m.grid.flatMap((r, y) => r.map((k, x) => `<button data-x="${x}" data-y="${y}" aria-label="${ITEMS[k][0]}" style="background:${ITEMS[k][1]}" class="${String(sel) === `${x},${y}` ? 'on' : ''} ${h.includes(`${x},${y}`) ? 'hint' : ''}">${ITEMS[k][2]}</button>`)).join('')}</div>`; }
    if (m.kind === 'xep') {
      const c = show ? closes(m) : null, h = c && (piece < 0 || piece === c[0]) ? cellsOf(...c) : [];
      body = `<div class="mb">${m.mat.flatMap((r, y) => r.map((v, x) => `<button data-x="${x}" data-y="${y}" class="${v ? 'full' : ''} ${y === m.row && !v ? 'want' : ''} ${h.includes(`${x},${y}`) ? 'hint' : ''}"></button>`)).join('')}</div>
      <div class="pieces">${m.pieces.map((p, i) => { const w = Math.max(...p.map((q) => q[0])) + 1, t = Math.max(...p.map((q) => q[1])) + 1; return `<button data-p="${i}" class="${i === piece ? 'on' : ''} ${c && piece < 0 && c[0] === i ? 'hint' : ''}" style="grid-template-columns:repeat(${w},1.29em)">${Array.from({ length: w * t }, (_, k) => `<i class="${p.some((q) => q[0] === k % w && q[1] === Math.floor(k / w)) ? 'f' : ''}"></i>`).join('')}</button>`; }).join('')}</div>`;
    }
    if (m.kind === 'nut') body = `<div class="knot"><i style="left:${m.zone * 100}%;width:${m.w * 100}%"></i><b></b></div><button class="big knot-tap ${show ? 'hint' : ''}">Thắt! <kbd>(phím cách)</kbd></button>`;
    const done = Array.from({ length: m.goal }, (_, i) => `<i class="${i < m.score ? 'f' : ''}"></i>`).join('');
    box.innerHTML = `<h3>${MINI.NAME[m.kind]} <span class="goal">${done}</span></h3><p class="how">${MINI.HOW[m.kind]}</p><div class="time"><i style="width:${m.left / MINI.TIME[m.kind] * 100}%"></i></div>
      <p class="note${note ? ' bad' : ''}">${m.done ? (m.ok ? 'Xong! Đội bạn được thêm sức' : 'Hết giờ, không sao: kéo tiếp thôi') : note || (m.go ? `Còn ${m.goal - m.score} lần nữa` : 'Cứ xem kỹ đã, đồng hồ chờ bạn bấm')}</p>${body}`;
  }
  // A hand that plays the right move over and over, until you begin and again when you stand still: from one lit thing to the next, pressing each.
  const hand = root.lastElementChild; let handT = 0;
  function showHow(dt) {
    const lit = mini && hinted && !mini.done ? [...box.querySelectorAll('.hint')] : []; hand.hidden = !lit.length; if (!lit.length) { handT = 0; return; }
    const mid = (list) => { const r = list.map((b) => b.getBoundingClientRect()); return [(Math.min(...r.map((q) => q.left)) + Math.max(...r.map((q) => q.right))) / 2, (Math.min(...r.map((q) => q.top)) + Math.max(...r.map((q) => q.bottom))) / 2]; };
    const cells = lit.filter((b) => !b.dataset.p), stops = mini.kind === 'ghep' ? cells.map((b) => mid([b])) : [lit.filter((b) => b.dataset.p), cells].filter((l) => l.length).map(mid);
    handT += dt; const k = handT / 1.1 % stops.length, i = Math.floor(k), f = k - i, a = stops[i], b = stops[(i + 1) % stops.length], go = Math.max(0, (f - 0.5) * 2); // half the time on a thing, half on the way to the next
    const press = mini.kind === 'nut' ? mini.x > mini.zone && mini.x < mini.zone + mini.w : f > 0.12 && f < 0.36; // the knot is tied while the mark is in the green
    hand.style.transform = `translate(${a[0] + (b[0] - a[0]) * go}px, ${a[1] + (b[1] - a[1]) * go}px) scale(${press ? 0.8 : 1})`;
  }
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
  function trade(a, b) { touch(); sel = null; if (!swap3(mini, a, b)) return wrong('Đổi vậy chưa đủ ba món giống nhau'); sound('clink', 0.5); drawMini(); }
  const cellAt = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tug-mini [data-x]'); return b ? [+b.dataset.x, +b.dataset.y] : null; };
  const shadow = (e) => { // where the piece in your hand would lie
    if (mini?.kind !== 'xep' || piece < 0) return; const c = cellAt(e), at = c && over(mini, piece, c), on = cellsOf(piece, at); for (const b of box.querySelectorAll('.mb button')) b.classList.toggle('ghost', on.includes(`${b.dataset.x},${b.dataset.y}`));
  };
  // Drawn from one thing towards its neighbour, however far the finger runs on; or a piece carried up from below and let go over the wall.
  const early = () => mini?.seen < 0.6; // a press still meant for the rope, which was where the card came up
  box.onpointerdown = (e) => { if (early()) return; const p = e.target.closest('[data-p]'); down = cellAt(e); carry = p ? +p.dataset.p : -1; if (e.pointerType !== 'mouse') e.target.releasePointerCapture?.(e.pointerId); shadow(e); };
  box.onpointermove = (e) => { if (carry >= 0 && piece !== carry && cellAt(e)) { touch(); piece = carry; drawMini(); } shadow(e); };
  box.onpointerup = (e) => {
    const c = cellAt(e), way = down && c && [c[0] - down[0], c[1] - down[1]], side = way && Math.abs(way[0]) >= Math.abs(way[1]);
    if (mini && !mini.done && carry >= 0 && c) lay(c); else if (mini?.kind === 'ghep' && !mini.done && way && (way[0] || way[1])) trade(down, [down[0] + (side && Math.sign(way[0])), down[1] + (!side && Math.sign(way[1]))]); down = null; carry = -1;
  };
  box.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || !mini || mini.done || early()) return;
    if (b.classList.contains('knot-tap')) return knot();
    if (b.dataset.p) { touch(); piece = piece === +b.dataset.p ? -1 : +b.dataset.p; return drawMini(); }
    const c = [+b.dataset.x, +b.dataset.y];
    if (mini.kind === 'ghep') { if (sel && near(sel, c)) return trade(sel, c); touch(); if (sel && String(sel) !== String(c)) note = 'Hai món phải nằm cạnh nhau'; sel = String(sel) === String(c) ? null : c; return drawMini(); }
    lay(c);
  };
  function lay(c) {
    if (piece < 0) return wrong('Bấm một mảnh ở dưới trước');
    const at = over(mini, piece, c); if (!at) return wrong('Mảnh này không vừa chỗ đó'); touch(); placePiece(mini, piece, at); piece = -1; sound('knock', 0.5); if (!mini.done) note = 'Chưa kín hàng viền vàng, xếp tiếp nào'; drawMini();
  }
  function knot() { if (mini.done || early()) return; touch(); if (tapKnot(mini)) { sound('knock', 0.5); drawMini(); } else wrong('Trượt rồi: chờ vạch trắng vào dải xanh'); }

  return {
    // Space: tie the knot while that card is open, else pull.
    pull() {
      if (mini?.kind === 'nut') return knot();
      if (paused || st.slip > 0) return;
      session.play({ tap: true });
    },
    update(s, me, dt) {
      const S = s.s, ph = S.beat % 1; st = S.p?.[me] || {};
      // mini game stop: both teams hold the rope still while everyone plays their card
      if (S.pause > 0 && !paused) { $('.tug-feed').textContent = 'Nghỉ kéo: ai cũng làm mini game, xong thì được thêm sức'; $('.tug-feed').hidden = false; feedT = 1e9; }
      const soon = tugSoon(S); if (soon && !s.over) { $('.tug-feed').textContent = `Mini game sau ${soon} giây: làm xong thì đội bạn thêm sức`; $('.tug-feed').hidden = false; feedT = 0.2; if (soon !== this.soon) sound('drum', 0.6); } this.soon = soon;
      if (!(S.pause > 0) && paused) { $('.tug-feed').textContent = 'Kéo tiếp!'; feedT = 1.5; if (mini) { mini = null; drawMini(); } }
      paused = S.pause > 0;
      act.disabled = bb.disabled = paused; act.textContent = paused ? 'Đang giữ dây' : 'Kéo!';
      // the beat: seen on the bar, on the button, and heard
      const beat = Math.floor(S.beat); if (this.beat !== undefined && beat > this.beat && !paused && !s.over) sound('drum', 0.35); this.beat = beat;
      const green = Math.min(ph, 1 - ph) < B.good && !paused; act.classList.toggle('now', green); lane.classList.toggle('now', green); lane.lastElementChild.style.left = `${(S.beat + 0.5) % 1 * 100}%`;
      // my last pull (the state records it, so online play shows it too): a mark on the bar where it fell, words only when it keeps going wrong
      if (st.hitAt && st.hitAt !== this.seen) {
        this.seen = st.hitAt; const good = st.hit === 'perfect' || st.hit === 'good', u = lane.querySelector('u'); u.hidden = false; u.className = good ? 'ok' : ''; u.style.left = `${(0.5 + st.at) * 100}%`;
        offs = good ? 0 : offs + 1; if (good) { say(st.hit === 'perfect' ? 'Chuẩn!' : 'Được!', st.hit === 'perfect' ? '#2f9a40' : '#2f80ed'); if (guideT > 0) guideT = 0; }
        else if (st.hit === 'twice' ? offs > 2 : offs > 1) lead(st.hit === 'twice' ? 'Mỗi nhịp chỉ bấm một lần, chờ chấm quay lại' : st.at < 0 ? 'Hơi sớm: chờ chấm vào ô xanh' : 'Hơi trễ: bấm sớm hơn một chút');
      }
      if (st.slip > 0 && !this.slipped) { say('Trượt chân!', '#eb4b3d'); lead('Hết hơi rồi: giữ Ghì để lấy hơi', 3); }
      this.slipped = st.slip > 0; guideT -= dt;
      const plain = S.ready > 0 ? (config.first ? `Bấm Kéo khi chấm vào ô xanh. Trúng ${S.ready} lần nữa là vào trận` : `Chuẩn bị… ${S.ready}`) : H.breath && st.stam < 0.25 ? 'Sắp hết hơi: giữ Ghì cho lại sức' : 'Bấm Kéo khi chấm vào ô xanh', now = $('.tug-now'), text = guideT > 0 ? guide : plain;
      now.hidden = paused || s.over; if (now.textContent !== text) now.textContent = text;
      if (S.ready !== this.ready) { if (this.ready > 0 && S.ready <= 0) say('Dô ta! Kéo!', '#eb4b3d'); this.ready = S.ready; }
      $('.tug-meter i').style.left = `${50 + (S.rope / TUG.WIN) * 50}%`;
      if (H.breath) { $('.tug-breath i').style.width = `${(st.stam ?? 1) * 100}%`; $('.tug-breath').classList.toggle('low', st.stam < 0.25); bb.classList.toggle('on', !!st.brace); }
      popT -= dt; const strong = st.buff > 0 && !paused && !s.over; lane.classList.toggle('strong', strong); act.classList.toggle('strong', strong); // what the mini game won you: golden and counting down for as long as it lasts
      if (strong && popT <= 0) { cheer.textContent = `Đang được thêm sức: ${Math.ceil(st.buff)} giây`; cheer.style.color = '#8a5a00'; } cheer.style.opacity = strong ? 1 : Math.max(0, Math.min(1, popT / 0.3));
      if ((feedT -= dt) <= 0) $('.tug-feed').hidden = true;
      if (st.buff > TUG.BUFF_TIME - 0.1 && boosted !== st.hitAt + ':' + Math.round(S.pulled)) { boosted = st.hitAt + ':' + Math.round(S.pulled); say(`Thêm sức! ${TUG.BOOST[st.role] || ''}`, '#2f9a40'); }
      for (const p of s.players) {
        const o = S.p?.[p.id]; if (!o || p.id === me || !(o.buff > TUG.BUFF_TIME - 0.1)) continue;
        $('.tug-feed').textContent = `${p.team === s.players.find((x) => x.id === me)?.team ? 'Bạn cùng đội' : 'Đội kia'} thắng mini game: ${TUG.BOOST[o.role]}`; $('.tug-feed').hidden = false; feedT = 2.5;
      }
      // the game hands me a mini game: open its card; when it ends, report the result once
      if (!st.mini) sent = false;
      if (st.mini && !mini && !sent && !s.over) { mini = Object.assign(createMini(st.mini, Math.random, config.first ? 1 : config.level), { seen: 0 }); sel = null; piece = -1; idle = 9; note = ''; hinted = true; drawMini(); }
      if (mini) {
        const before = mini.done; if (st.go) mini.go = true; mini.seen += dt; stepMini(mini, dt); idle += dt; const hint = !mini.go || idle > 3; // shown how until you begin, and again when you stand still
        if (mini.kind === 'nut') { const k = $('.knot b'); if (k) k.style.left = `${mini.x * 100}%`; }
        const t = $('.tug-mini .time i'); if (t) t.style.width = `${Math.max(0, mini.left / MINI.TIME[mini.kind]) * 100}%`;
        if ((mini.done && !before) || hint !== hinted) { hinted = hint; drawMini(); }
        if (mini.done && (mini.closeT = (mini.closeT ?? 1.2) - dt) <= 0) { const ok = mini.ok; mini = null; sent = true; drawMini(); session.play({ mini: ok }); }
      }
      if (s.over && mini) { mini = null; drawMini(); }
      showHow(dt);
    },
    busy: () => !!st.mini,
    dispose() { removeEventListener('keydown', shift); removeEventListener('keyup', shift); act.classList.remove('now', 'strong'); row.before(act); for (const e of [root, top, cheer, lane, left, row]) e.remove(); },
  };
}

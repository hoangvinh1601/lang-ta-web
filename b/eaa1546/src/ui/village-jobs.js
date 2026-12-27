import { dailyGoals, GOAL_XU } from '../game/daily.js';
// Village jobs and pastimes on the village screen: what the action button does near a job spot,
// a fruit tree or a house on your paper round; quizzes for singing and poetry; the hand-fishing
// swing; your house (rent, build, go in, decorate); and the "Việc làng" list of everything to do.
import { ITEMS, DECOR_SLOTS, SET_XU } from '../game/life.js';
import * as J from '../game/jobs.js';
import { ACTS, pose } from '../game/acts.js';
import { sound } from './sound.js';
import { PROPS, NPCS, SPOTS, treeNear, placeAt } from '../game/village.js';
import { climbed } from '../game/acts.js';
import { USES } from '../game/react.js';
import { live } from '../render/village3d.js';

const JOB_KINDS = new Set(['plough', 'transplant', 'dance', 'ride', 'paper', 'catch', 'rent', 'build']);

export function createJobs({ root, s, life, say, save, goal, view, clock }) {
  const box = document.createElement('div'); box.className = 'panel jobbox'; box.hidden = true; root.append(box);
  // Your body does what you do (game/acts.js): s.act = { kind, at, t, seconds, label, done }. Walking off leaves it undone.
  const act = (kind, at, label = '', done = null, seconds = ACTS[kind].seconds) => { if (s.player.swim) { const q = pose(kind, at, 0); s.player = placeAt(s.player, q.x, q.z); } s.act = { kind, at, t: 0, seconds, label, done }; };
  const drop = () => { const a = s.act; if (a?.at.tree) return down(); s.act = null; s.lift = 0; if (a?.done) say('me', 'Bỏ dở rồi, quay lại làm tiếp nha.', 2.5); };
  // Up a tree you stay until you let go: you slide down, or leap off and fall (from there on it is a jump like any other)
  const down = () => { if (s.act?.at.tree) s.act.at.off ??= s.act.t; }, leap = () => { const { at } = s.act; s.player = { ...s.player, air: s.lift, up: 3.2, kx: -Math.sin(at.rot) * 5, kz: -Math.cos(at.rot) * 5 }; s.act = null; s.lift = 0; };
  function climb(t, p) {
    const fruit = J.FRUIT_TREES.find((f) => f.x === t.x && f.z === t.z); s.act = { kind: 'climb', at: { tree: t, x: t.x, z: t.z, rot: Math.atan2(t.x - p.x, t.z - p.z) }, t: 0, seconds: Infinity, label: 'Tụt xuống', run: down,
      top: () => { if (!fruit) return say('me', t.kind === 'dua' ? 'Trên này thấy cả làng luôn!' : 'Ngồi trên này mát ghê!', 3); const r = J.pickFruit(life, fruit, clock()); if (r.ok) save(); say('me', r.ok ? 'Hái được 2 trái xoài chín!' : r.reason, 3); } };
    s.happen('climb');
  }
  // Off the bed, the boat or the swing you are where you sat down from
  const stand = () => { const { from } = s.seat; s.player = placeAt(s.player, from.x, from.z, from.swim); s.seat = null; };
  let leave = null; // what the open panel has running, to stop when it closes
  const close = () => { leave?.(); leave = null; box.hidden = true; box.innerHTML = ''; box.onclick = null; };
  let opened = null; // where you stood: walk off and the panel closes
  const open = (html) => { close(); opened = s.player; box.innerHTML = html + '<div class="foot"><button class="big" data-close>Đóng</button></div>'; box.hidden = false; };
  box.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });

  // ---- the action button ----
  function labelFor(spot) {
    const now = clock();
    switch (spot.kind) {
      case 'plough': case 'transplant': case 'dance': {
        const w = J.workWait(life, spot, now); return w ? `Nghỉ tay · ${Math.ceil(w)}s` : `${J.WORK[spot.kind].name} (+${J.WORK[spot.kind].xu} xu)`;
      }
      case 'ride': return 'Cưỡi trâu';
      case 'paper': return life.route ? `Còn ${life.route.left.length} tờ báo phải giao` : 'Nhận 3 tờ báo đi giao';
      case 'catch': return 'Bắt cá bằng tay';
      case 'rent': case 'build': return {
        free: spot.kind === 'rent' ? `Thuê nhà (${J.RENT} xu)` : `Xây nhà (${J.BUILD} xu)`, yours: 'Nhà của bạn', building: `Thợ đang xây · ${Math.ceil(J.buildLeft(life, now))}s`,
        other: life.home?.kind === 'rent' ? 'Bạn đã thuê nhà rồi' : 'Bạn đã có nhà',
      }[J.houseAt(life, spot.kind, now)];
    }
    return '';
  }
  function run(spot) {
    const now = clock();
    if (['plough', 'transplant', 'dance'].includes(spot.kind)) {
      const w = J.workWait(life, spot, now); if (w) return say('me', `Nghỉ tay chút, ${Math.ceil(w)} giây nữa làm tiếp`, 2.5);
      act(spot.kind, spot, J.WORK[spot.kind].doing, () => { const r = J.finishWork(life, spot, clock()); say('me', r.ok ? `Xong việc, được ${r.xu} xu!` : r.reason, 3); }, J.WORK[spot.kind].seconds);
      return;
    }
    if (spot.kind === 'ride') { s.player = { ...s.player, ride: true }; return say('me', 'Lên lưng trâu! Trâu đi nhanh, nhưng không lội sông đâu.', 3); }
    if (spot.kind === 'paper') {
      const r = J.startRoute(life); save(); targets();
      return say('me', r.ok ? 'Nhận 3 tờ báo! Giao tới các nhà có dấu vàng trên mái.' : r.reason, 3.5);
    }
    if (spot.kind === 'catch') return catchGame();
    if (spot.kind === 'rent' || spot.kind === 'build') {
      const at = J.houseAt(life, spot.kind, now); if (at === 'yours') return say('me', 'Nhà mình đây rồi, đi qua cửa vào trong thôi!', 3);
      if (at !== 'free') return say('me', labelFor(spot), 2.5);
      const r = spot.kind === 'rent' ? J.rentHouse(life, now) : J.buildHouse(life, now); save(); homeView();
      return say('me', r.ok ? (spot.kind === 'rent' ? 'Thuê được nhà rồi! Vào trong trang trí nha.' : `Thợ bắt đầu xây, ${J.BUILD_SECONDS} giây nữa xong.`) : r.reason, 3.5);
    }
  }
  // Things that are not spots: a fruit tree to climb, a house on the paper round.
  function free() {
    const p = s.player;
    if (homePlace() && view.door.room === homePlace()) return { label: 'Trang trí nhà', run: decorate };
    if (s.seat) return { label: 'Đứng dậy', run: stand };
    if (p.ride) return { label: 'Xuống trâu', run: () => { s.player = { ...s.player, ride: false }; say('me', 'Xuống trâu rồi.', 3); } };
    for (const P of PROPS) {
      const use = USES[P.kind]; if (use && Math.hypot(P.x - p.x, P.z - p.z) < use.range) return { label: use.label, run: () => {
        if (use.sound) sound(use.sound, 0.6); if (use.say) say('me', use.say, 2); if (P.kind === 'bell') { const b = live.bells.find((x) => x.P === P); if (b) b.ring = true; }
        if (use.act) act(use.act, { x: p.x, z: p.z, rot: Math.atan2(P.x - p.x, P.z - p.z) }); if (use.sit) { s.seat = { from: p, kind: use.sit, P, face: (P.rot || 0) + (use.sit === 'boat' ? 0 : Math.PI) }; if (use.sit !== 'swing') Object.assign(s.player = { ...p }, { x: P.x + Math.sin(P.rot || 0) * (use.at || 0) + Math.cos(P.rot || 0) * (use.side || 0), z: P.z + Math.cos(P.rot || 0) * (use.at || 0) - Math.sin(P.rot || 0) * (use.side || 0), on: null, swim: false, wade: false }); }
      } };
    }
    if (life.route) for (const h of J.HOUSES) if (life.route.left.includes(h.id) && Math.hypot(h.x - p.x, h.z - p.z) < J.DOOR_RANGE) {
      return { label: 'Bỏ báo vào nhà này', run: () => { const r = J.deliver(life, h.id); save(); targets(); say('me', r.finished ? `Giao xong cả 3 tờ! Được thêm ${r.xu} xu.` : `Giao rồi, +${r.xu} xu. Còn ${life.route.left.length} nhà.`, 3); } };
    }
    const t = treeNear(p); if (t && !p.swim && !p.wade) { const f = J.FRUIT_TREES.find((q) => q.x === t.x && q.z === t.z), w = f ? J.climbWait(life, f, clock()) : 1; return { label: !f ? 'Leo cây' : w ? `Leo cây · xoài chín sau ${Math.ceil(w)}s` : 'Leo cây hái xoài', run: () => climb(t, p) }; }
    return null;
  }

  // ---- every frame ----
  function update(dt) {
    if (!box.hidden && Math.hypot(s.player.x - opened.x, s.player.z - opened.z) > 3) close();
    const a = s.act; if (!a) return;
    if (a.at.tree) { a.t += dt; const { tree, off } = a.at; if (a.top && climbed(a.at, a.t) >= tree.top) { a.top(); a.top = null; } if (off != null && !climbed(a.at, a.t)) { s.act = null; s.lift = 0; } return; }
    if ((a.t += dt) >= a.seconds) { s.act = null; s.lift = 0; if (a.done) { a.done(); save(); } }
  }
  // A gem stands over every place you are sent to, and on the map: the houses on your paper round, and what the line at the top
  // says to do next. A place is { x, z, y }, y being how high the gem hangs; or { who, y, size }, over somebody's head.
  let marks = [];
  const find = (id) => { const who = NPCS.find((n) => n.id === id), p = id === 'home' ? homePlace() : SPOTS.find((q) => q.id === id); return who ? { who, y: 2.75, size: 0.7 } : p && { x: p.x, z: p.z, y: id === 'home' ? 7 : 3.4 }; };
  const targets = () => view.setTargets(marks = [...(life.route?.left || []).map((id) => ({ ...J.HOUSES.find((h) => h.id === id), y: 7 })), find(J.nextStep(life).at)].filter(Boolean));
  const homePlace = () => { const rent = life.home?.kind === 'rent'; return life.home && J.houseAt(life, rent ? 'rent' : 'build', clock()) === 'yours' ? PROPS.find((P) => (rent ? P.rent : P.kind === 'home')) : null; };
  const homeView = () => view.setHome({ building: 'building', yours: 'built' }[J.houseAt(life, 'build', clock())] || 'none');

  // ---- talking: quan họ / hát đối with the singers, poetry with Ông Đồ ----
  function talk(n) {
    if (n.singing) return quiz(J.songQuiz(), `Hát đối với ${n.name}`, `${n.name} hát: “${'{first}'}”. Bạn đối lại câu nào?`);
    if (n.id === 'ong-do') return quiz(J.poemQuiz(), 'Làm thơ với Ông Đồ', 'Ông Đồ đọc câu đầu, bạn điền chữ còn thiếu ở câu sau:');
    return false;
  }
  function quiz(q, title, intro) {
    sound('page', 0.5);
    open(`<h3>${title}</h3><p>${intro.replace('{first}', q.first)}</p>${q.second ? `<p class="verse">${q.first}<br>${q.second}</p>` : ''}`
      + q.options.map((o, i) => `<button data-pick="${i}">${o}</button>`).join(''));
    box.onclick = (e) => {
      const b = e.target.closest('[data-pick]'); if (!b) return;
      const r = J.answerQuiz(life, q, +b.dataset.pick); save();
      box.querySelectorAll('[data-pick]').forEach((x, i) => x.classList.add(i === q.answer ? 'right' : 'wrong'));
      box.querySelector('p').textContent = r.ok ? `Hay quá! Được ${r.xu} xu.` : 'Chưa đúng rồi, câu đúng tô xanh. Thử câu khác nha!';
      box.onclick = null;
    };
    return true;
  }

  // ---- catching fish by hand: stop the swinging needle in the green middle ----
  function catchGame() {
    open('<h3>Bắt cá bằng tay</h3><p>Cá lượn qua lượn lại. Bấm "Chụp!" khi kim nằm ở vùng xanh, đúng giữa là cá lóc.</p><div class="swing"><i></i><b></b></div><button class="big" data-grab>Chụp!</button>');
    const needle = box.querySelector('.swing b'), z = box.querySelector('.swing i');
    z.style.left = `${J.CATCH_ZONE[0] * 100}%`; z.style.width = `${(J.CATCH_ZONE[1] - J.CATCH_ZONE[0]) * 100}%`;
    let k = 0, raf = 0; const t0 = performance.now(), grab = box.querySelector('[data-grab]');
    const move = (now) => { k = 0.5 + 0.5 * Math.sin((now - t0) / 260); needle.style.left = `${k * 100}%`; raf = requestAnimationFrame(move); };
    raf = requestAnimationFrame(move); leave = () => cancelAnimationFrame(raf);
    grab.onclick = () => { // one grab a swing: with the needle stopped the button is done
      leave(); grab.remove(); const r = J.grabFish(life, k); sound('drop', 0.5); if (r.ok) goal('fish'); save();
      box.querySelector('p').textContent = r.ok ? `Chụp được ${ITEMS[r.item].name.toLowerCase()}!` : r.reason;
    };
  }

  // ---- your house ----
  function decorate() { // you stand in the room itself: each piece shows there as you put it
    open('<h3>Nhà của bạn</h3><div class="decor"></div>');
    const draw = () => {
      const have = Object.keys(life.bag).filter((k) => ITEMS[k].decor);
      box.querySelector('.decor').innerHTML = Object.entries(DECOR_SLOTS).map(([slot, name]) => {
        const it = life.home.decor[slot];
        return `<div class="row item"><span>${name}: ${it ? ITEMS[it].name : 'trống'}</span>${it ? `<button data-off="${slot}">Cất</button>` : ''}</div>`;
      }).join('') + (have.length ? `<p>Đặt đồ trong túi:</p>${have.map((k) => `<button data-put="${k}">${ITEMS[k].name}</button>`).join('')}` : '<p class="hint-small">Mua bàn ghế, chõng tre, tranh, bình hoa, đèn dầu ở chợ Cô Lan rồi về đặt vào nhà.</p>');
    };
    box.onclick = (e) => {
      const put = e.target.closest('[data-put]'), off = e.target.closest('[data-off]');
      if (put) J.decorate(life, put.dataset.put); if (off) J.undecorate(life, off.dataset.off);
      if (put || off) { save(); view.setDecor(homePlace(), life.home.decor); draw(); }
    };
    draw();
  }

  // ---- "Việc làng": everything you can do, and where ----
  function list() {
    const rows = [
      ['Nói chuyện với dân làng', 'Lại gần ai đó. Người đang bận (nhảy dây, đọc báo, nấu cơm…) phải đợi xong việc.'],
      ['Chơi Caro, Ô ăn quan, Cờ gánh', 'Tí Lém ở sân đình, Bà Năm dưới gốc đa, Ông Tư ở sân đình. Chưa có sỏi thì chơi bằng bộ mượn của Bà Năm.'],
      ['Nhặt sỏi, đá quan', `Các đống sỏi có dấu vàng gần Bà Năm và bờ sông. Đủ bộ riêng được thưởng ${SET_XU} xu.`],
      ['Trồng rau, thu hoạch', 'Vườn rau cạnh nhà Bà Ba. Hạt giống mua ở chợ Cô Lan.'],
      ['Câu cá, bắt cá bằng tay', 'Bến câu bên sông và bờ ao chùa; bắt cá ở bờ ao phía tây.'],
      ['Chạy, nhảy', 'Chạy: nút Chạy, hoặc giữ phím Shift. Nhảy: nút Nhảy, hoặc phím cách. Vừa chạy vừa nhảy thì qua được mương.'],
      ['Bơi', 'Đi thẳng xuống sông là bơi, nón áo để lại trên bờ. Qua cầu thì khỏi ướt.'],
      ['Leo cây', 'Đứng sát gốc dừa, gốc đa hay cây nào cũng leo được. Cây xoài thì có trái mà hái (bên kia sông, Làng Bên).'],
      ['Cày ruộng, cấy lúa', 'Bảng "Cày ruộng", "Cấy lúa" ở cánh đồng phía tây.'],
      ['Cưỡi trâu', 'Con trâu nghỉ cạnh cánh đồng.'],
      ['Đi giữa ruộng, vườn', 'Đi trên bờ ruộng thôi: giẫm lúa, giẫm rau là hư và bị la đó.'],
      ['Giao báo', 'Bảng "Nhận báo đi giao" cạnh cổng làng.'],
      ['Múa', 'Sân khấu quan họ bên Đường làng nghề.'],
      ['Hát quan họ, hát đối', 'Nói chuyện với Liền anh, Liền chị khi họ nghỉ.'],
      ['Làm thơ', 'Nói chuyện với Ông Đồ ở Đường làng nghề.'],
      ['Thuê nhà, xây nhà, trang trí', `Nhà cho thuê (${J.RENT} xu) gần giữa làng; đất xây nhà (${J.BUILD} xu) cạnh cánh đồng. Đồ đạc mua ở chợ.`],
      ['Bán, mua, tặng quà', 'Túi đồ: bán và mua ở chợ Cô Lan, tặng quà cho người đang nói chuyện.'],
    ];
    const goals = dailyGoals(life).map((g) => `<div class="job"><b>${g.have >= g.need ? '✓ ' : ''}${g.text}</b><span>${g.have}/${g.need} · ${GOAL_XU} xu</span></div>`).join('');
    open(`<h3>Việc hôm nay</h3>${goals}<p class="hint-small">Xong cả ba được thêm ${GOAL_XU} xu. Mai có việc mới.</p><h3>Việc làng</h3>${rows.map(([a, b]) => `<div class="job"><b>${a}</b><span>${b}</span></div>`).join('')}`);
  }

  homeView(); targets(); let at = null; // your room gets your furniture, as soon as you have one
  return {
    act, drop, leap, stand, home: homePlace, handles: (spot) => JOB_KINDS.has(spot.kind), labelFor, run, free, update, talk, list, close,
    marks: () => marks,
    refresh: () => { homeView(); targets(); if (homePlace() !== at) view.setDecor(at = homePlace(), life.home.decor); },
  };
}

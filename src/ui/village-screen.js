import { onSize } from './dom.js';
import { openSettings } from './settings.js';
import { progress } from '../game/daily.js';
// First screen: walk around the village, talk to villagers, Tí Lém opens Caro.
import { createVillageView } from '../render/village3d.js';
import { NPCS, PROPS, SPAWN, ANNOUNCEMENTS, LOA, npcPos, walk, makeWay, topSpeed, nearestNpc, activity, SPOTS, SPOT_RANGE } from '../game/village.js';
import { drawMinimap } from '../render/minimap.js';
import { keys, onKey, makeStick, steer, dragToTurn } from './input.js';
import { GAMES } from '../core/modes.js';
import { createJobs } from './village-jobs.js';
import { nextStep } from '../game/jobs.js';
import { ITEMS, SHOP, OAQ_SET, SET_XU, hasOaqSet, pickStones, stoneWait, loadLife, saveLife, buy, sell, plant, nextSeed, harvest, plotState, fish, gift, matchDone } from '../game/life.js';
import { sound, nextTrack, trackLabel } from './sound.js';
import { ANIMALS, THINGS, newReactions, happened, answer, tread, chat, TALK, BUFFALO } from '../game/react.js';

const GAME_NAME = Object.fromEntries(Object.entries(GAMES).map(([k, v]) => [k, v.name]));

export function createVillage({ onGame, onMenu, onEnter, onAvatar }) {
  const root = document.querySelector('#village'), place = root.querySelector('#village-view');
  const view = createVillageView(place);
  const stick = makeStick(root.querySelector('.stick'));
  const talkBtn = root.querySelector('#talk'), layer = root.querySelector('.bubbles');
  // ?at=x,z starts somewhere else (for testing a spot)
  const at = new URLSearchParams(location.search).get('at')?.split(',').map(Number);
  const s = { t: 0, player: at?.length === 2 && at.every(Number.isFinite) ? { ...SPAWN, x: at[0], z: at[1] } : { ...SPAWN }, moving: false, intro: true };
  const bubbles = new Map();
  let stepT = 0, running = false, active = true, last = 0, frame = 0, nextChat = 3, nextLoa = 8, near = null;
  // Village life: money, bag, garden, fishing, market, gifts (saved on this device).
  const life = loadLife(), clock = () => Date.now() / 1000; // wall clock: crops grow while you are away
  const actBtn = root.querySelector('#act'), xuChip = root.querySelector('#xu'), bagBox = root.querySelector('#bag'), hint = root.querySelector('.hint');
  let spot = null, extra = null, plotTimer = 0;
  // What was begun and has yet to happen, by the village's own time. One thing under each name; leaving the village ends them all.
  const soon = new Map(), after = (name, secs, run) => soon.set(name, { at: s.t + secs, run });
  let xuWas = life.xu;
  const save = () => { saveLife(life); xuChip.textContent = `${life.xu} xu`; if (life.xu !== xuWas) sound('coin', 0.6); xuWas = life.xu; };
  // daily goals: count the action, say it and pay when one is done
  const paid = (r) => { if (r.xu) after('goal', 1.5, () => say('me', r.line, 4)); save(); }, goal = (kind, by = 1) => paid(progress(life, kind, by));
  save();
  const R = newReactions(); s.prints = [];
  const nearSpot = () => SPOTS.find((p) => Math.hypot(p.x - s.player.x, p.z - s.player.z) < SPOT_RANGE) || null;

  const need = () => `${Math.min(life.bag.soi || 0, OAQ_SET.soi)}/${OAQ_SET.soi} sỏi, ${Math.min(life.bag['da-quan'] || 0, OAQ_SET['da-quan'])}/${OAQ_SET['da-quan']} đá quan`;
  function spotLabel(sp) {
    if (jobs.handles(sp)) return jobs.labelFor(sp);
    if (sp.kind === 'pile' || sp.kind === 'big') { const w = stoneWait(life, sp, clock()); return w === Infinity ? 'Đã nhặt hòn này' : w > 0 ? `Sỏi mọc lại sau ${Math.ceil(w)} giây` : sp.kind === 'big' ? 'Nhặt đá quan' : 'Nhặt sỏi'; }
    if (sp.kind === 'fish') return 'Câu cá';
    const st = plotState(life, sp.id, clock());
    if (st.stage === 'ripe') return 'Thu hoạch';
    if (st.stage === 'growing') return `Cây đang lớn (${Math.ceil(st.left)} giây)`;
    const seed = nextSeed(life);
    return seed ? `Gieo ${ITEMS[seed].name.toLowerCase()}` : 'Hết hạt, ra chợ mua nhé';
  }

  let due = false; // pressed in the middle of a jump: it is done when you have landed
  actBtn.onclick = () => {
    if (s.player.air != null) { due = true; return; }
    if (s.act) return s.act.run?.(); if (!spot && extra) return extra.run();
    if (spot && jobs.handles(spot)) return jobs.run(spot);
    if (!spot) return; const beside = { x: s.player.x, z: s.player.z, rot: Math.atan2(spot.x - s.player.x, spot.z - s.player.z) };
    if (spot.kind === 'pile' || spot.kind === 'big') {
      const r = pickStones(life, spot, clock());
      if (r.ok) jobs.act('pile', beside); if (r.ok && r.item === 'soi') goal('stones', r.n);
      if (r.set) after('set', 3.6, () => say('me', `Có bộ sỏi riêng rồi, được thưởng ${SET_XU} xu!`, 3));
      say('me', r.ok ? `Nhặt được ${r.n} ${ITEMS[r.item].name.toLowerCase()}! (${need()})${hasOaqSet(life) ? ' Đủ bộ rồi, tới Bà Năm chơi Ô ăn quan!' : ''}` : r.reason, 3.5);
      save(); return;
    }
    if (spot.kind === 'fish') {
      say('me', 'Thả câu… chờ cá cắn', 2.5);
      jobs.act('fish', spot, 'Đang câu', () => { const r = fish(life); say('me', r.ok ? `Câu được ${ITEMS[r.item].name.toLowerCase()}!` : r.reason, 3); if (r.ok) goal('fish'); });
      return;
    }
    const st = plotState(life, spot.id, clock());
    if (st.stage === 'ripe') { const r = harvest(life, spot.id, clock()); if (r.ok) { jobs.act('harvest', beside); say('me', `Thu được ${r.n} ${ITEMS[r.item].name.toLowerCase()}!`, 3); goal('harvest'); } }
    else if (st.stage === 'empty') { const seed = nextSeed(life), r = seed ? plant(life, spot.id, seed, clock()) : { ok: false, reason: 'Hết hạt rồi, ra chợ gặp Cô Lan mua nhé' }; if (r.ok) jobs.act('plot', beside); say('me', r.ok ? 'Gieo hạt xong, chờ cây lớn nha!' : r.reason, 3); }
    save();
  };

  // Bag: sell at the market, give gifts to whoever you are talking to, buy seeds from Cô Lan. It stays with whoever it was opened beside, until you walk off.
  let beside = null, opened = s.player; // who with, and where you stood
  function openBag(who) {
    beside = who; opened = s.player; const atMarket = who?.shop, friend = who && !who.shop && !activity(who, s.t).busy ? who : null;
    const items = Object.entries(life.bag);
    bagBox.innerHTML = `<h3>Túi đồ · ${life.xu} xu</h3>`
      + (items.length ? items.map(([k, n]) => `<div class="row item"><span>${ITEMS[k].name} × ${n}</span>`
        + (atMarket ? `<button data-sell="${k}">Bán ${ITEMS[k].price} xu</button>` : '')
        + (friend ? `<button data-gift="${k}">Tặng ${friend.name}</button>` : '') + '</div>').join('') : '<p>Túi đang trống.</p>')
      + (atMarket ? `<h3>Chợ của Cô Lan</h3>${SHOP.map((k) => `<div class="row item"><span>${ITEMS[k].name}</span><button data-buy="${k}">Mua ${ITEMS[k].price} xu</button></div>`).join('')}` : '')
      + (!atMarket && !friend ? '<p class="hint-small">Lại gần Cô Lan ở chợ để mua bán, lại gần dân làng để tặng quà.</p>' : '')
      + '<div class="foot"><button class="big" data-close>Đóng</button></div>';
    bagBox.hidden = false;
  }
  bagBox.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) { bagBox.hidden = true; return; }
    let r;
    if (b.dataset.buy) r = buy(life, b.dataset.buy);
    if (b.dataset.sell) r = sell(life, b.dataset.sell);
    if (b.dataset.gift) { r = gift(life, beside.id, b.dataset.gift); if (r.ok) goal('gift'); if (r.ok) say(beside.id, r.back ? 'Cảm ơn cháu nhiều! Cho cháu 5 xu mua bánh nè.' : 'Ôi quý quá, cảm ơn cháu nha!', 3.5); }
    if (r && !r.ok) say('me', r.reason, 2.5);
    save(); openBag(beside);
  };
  // one panel at a time: any top button or Escape closes the open ones first
  const closePanels = () => { root.querySelectorAll('#bag, #settings').forEach((el) => { el.hidden = true; }); jobs.close(); };
  root.querySelector('.row').addEventListener('click', closePanels, true);
  onKey((e) => { if (e.code === 'Escape') { closePanels(); aside(false); } });
  root.querySelector('#bag-btn').onclick = () => openBag(near);
  root.querySelector('#set-btn').onclick = () => openSettings(root.querySelector('#settings'));
  const jobs = createJobs({ root, s, life, say, save, goal, view, clock });
  if (at) window.langta = { s, life, jobs, save, say, view }; // test hook, only with ?at=x,z
  root.querySelector('#jobs-btn').onclick = () => jobs.list();
  // camera: third person (default) or first person; V on the keyboard does the same
  const camBtn = root.querySelector('#cam-btn');
  const toggleCam = () => { view.view.firstPerson = !view.view.firstPerson; camBtn.textContent = `Góc nhìn: ${view.view.firstPerson ? 'thứ 1' : 'thứ 3'}`; };
  camBtn.onclick = toggleCam;
  const musicBtn = root.querySelector('#music-btn'); musicBtn.textContent = trackLabel(); musicBtn.onclick = () => { musicBtn.textContent = nextTrack(); fit(); };
  onKey((e) => { if (running && active && !s.intro && e.code === 'KeyV') toggleCam(); });
  // minimap: tap to open the big map, tap again to close
  const mini = root.querySelector('#minimap');
  mini.onclick = () => mini.classList.toggle('big');
  let mapTimer = 0;

  // Something happened to you, or because of you: whoever answers (game/react.js) says so and does so.
  s.happen = (what, more, to = null) => {
    const p = s.player; if (what === 'bed' && PROPS[more] === jobs.home()) what = 'plot'; // the bed of the house you live in is your own
    for (const a of answer(R, what, { x: p.x, z: p.z, of: more }, s.t, Math.random, to)) {
      if (a.id) view.gesture(a.id, a.act); if (!a.say) continue;
      const n = a.id && NPCS.find((q) => q.id === a.id), P = PROPS[a.house], from = n ? { ...npcPos(n, s.t), y: 2.9 } : { x: P.x + Math.sin(P.rot || 0) * 2.5, z: P.z + Math.cos(P.rot || 0) * 2.5, y: 2.6 };
      if (!view.screenPos(from.x, from.y, from.z).visible) say('goi', `${n ? n.name : 'Chủ nhà'}: ${a.say}`, 3, { ...from, call: true }); else if (n) say(a.id, a.say, 3); else say('nha', a.say, 3, { ...from, call: true }); // somebody behind you is heard all the same, and named
    }
  };
  s.heard = (kind, a) => { sound(ANIMALS[kind].sound, 0.5); if (ANIMALS[kind].say) say('vat', ANIMALS[kind].say, 1.6, { x: a.x, z: a.z, y: 1.5 }); };
  function live(p) {
    for (const [what, more] of happened(R, p, s.t)) {
      if (what === 'swim' || (what === 'wade' && R.fell)) { sound('splash', 0.7); view.splash(p.x, p.z); } if (what === 'hop') { sound('drop', 0.2); R.fell = true; if (Math.hypot(BUFFALO.x - 1.6 - p.x, BUFFALO.z - p.z) < ANIMALS.buffalo.startle) s.heard('buffalo', { x: BUFFALO.x - 1.6, z: BUFFALO.z }); } if (what === 'land') { sound('step', 0.5); R.fell = false; }
      if (what === 'thing') { const T = THINGS[more.kind]; if (T) { sound(T.sound, 0.45); view.knock(more.x, more.z, (more.r || 1) + 1.6, T.shake); } } else if (what === 'near' || what === 'bump') s.happen(what, null, more); else s.happen(what, more);
    }
    if (tread(s.prints, p, s.t)) sound('rustle', 0.35);
  }

  function say(id, text, secs = 4, at = null) { // at: { x, y, z }, for what is said by nobody you see; call: from out of the picture, shown at its edge on that side
    let b = bubbles.get(id);
    if (!b) { b = { el: Object.assign(document.createElement('div'), { className: 'bubble' }) }; layer.append(b.el); bubbles.set(id, b); }
    b.el.textContent = text; b.until = s.t + secs; b.at = at; b.el.hidden = false;
  }

  // Busy villagers finish their work first (jump rope, newspaper, cooking…).
  function interact(n) {
    const a = activity(n, s.t);
    if (a.busy) { say(n.id, `${n.wait} (còn ${Math.ceil(a.left)} giây)`, 3); return; }
    goal('talk');
    if (jobs.talk(n)) return; // singers sing back and forth, Ông Đồ makes poems with you
    if (n.game === 'o-an-quan' && !hasOaqSet(life)) say(n.id, `Chưa có sỏi thì chơi tạm bộ của bà. Nhặt đủ bộ riêng ở mấy đống sỏi ven đường với bờ sông, bà thưởng ${SET_XU} xu!`, 5);
    else say(n.id, n.lines[(n.told = (n.told ?? -1) + 1) % n.lines.length], 5);
    if (n.game) after('talk', 1.2, () => onGame(n.game));
    if (n.shop) after('talk', 0.6, () => openBag(n));
  }

  talkBtn.onclick = () => near && interact(near);
  const enter = root.querySelector('#enter'), quick = root.querySelector('#quick');
  view.opened.then(() => { enter.disabled = quick.disabled = false; enter.textContent = 'Vào làng'; });
  const goIn = () => { s.intro = false; root.classList.remove('intro'); fit(); };
  enter.onclick = () => { goIn(); onEnter(); };
  // the four at the side: in the row where it fits, else behind "Thêm"
  const row = root.querySelector('.vhud .row'), side = root.querySelector('#side'), aside = (on) => side.classList.toggle('open', on);
  root.querySelector('#more-btn').onclick = () => aside(true); side.onclick = (e) => { if (!e.target.closest('#cam-btn, #music-btn')) aside(false); };
  root.querySelector('#avatar-btn').onclick = onAvatar;
  quick.onclick = () => { goIn(); onMenu(); };
  root.querySelector('#menu-btn').onclick = onMenu;
  // Run: held (Shift), or pressed on and off on a phone. Jump: Space or the button; up a tree it lets you leap off.
  const runBtn = root.querySelector('#run-btn'), hop = () => { if (s.act?.at.tree && s.lift > 0.3) { jobs.leap(); s.happen('leap'); } else if (s.seat) jobs.stand(); else if (!s.act) s.player = { ...s.player, hop: true }; };
  const race = (on) => { s.race = on; runBtn.setAttribute('aria-pressed', on); }; runBtn.onclick = () => race(!s.race); root.querySelector('#jump-btn').onpointerdown = (e) => { e.preventDefault(); hop(); };
  onKey((e) => { // Space: jump. Enter: talk to who is near, else what the place offers; F: what the place offers, else talk. Each button says its key
    if (!running || !active || s.intro || e.repeat || !['Space', 'Enter', 'KeyF'].includes(e.code)) return;
    e.preventDefault(); if (e.code === 'Space') return hop(); if (near && (e.code === 'Enter' || actBtn.hidden)) interact(near); else if (!actBtn.hidden) actBtn.onclick();
  });
  dragToTurn(place, () => (s.intro ? null : view.view), (e) => {
    const id = view.pickNpc(e.clientX, e.clientY), n = NPCS.find((x) => x.id === id);
    if (!n) return;
    const q = npcPos(n, s.t);
    if (Math.hypot(q.x - s.player.x, q.z - s.player.z) < 6) interact(n); else say(n.id, 'Lại đây chơi nè!', 2.5);
  });

  let splashT = 0, coveredDt = 0; const blink = root.querySelector('.blink');
  function tick(now) {
    if (!running) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0; // the first frame starts the clock
    last = now; s.t += dt;
    if (!s.intro && active) {
      const raw = steer({ yaw: 0 }, stick, 0); if (view.door.room !== s.room) { s.room = view.door.room; if (!view.view.firstPerson && Math.hypot(...raw) > 0.05) s.keep = { yaw: s.yaw, raw }; } // through a door the picture turns, your steps do not: until you press another way
      if (s.keep && Math.hypot(raw[0] - s.keep.raw[0], raw[1] - s.keep.raw[1]) > 0.3) s.keep = null;
      let [mx, mz] = steer(view.view, stick, dt); s.yaw = s.keep ? s.keep.yaw : view.view.yaw; if (s.keep) [mx, mz] = steer({ yaw: s.keep.yaw }, stick, 0);
      const going = Math.hypot(mx, mz) > 0.05; if (going && !s.going && !s.keep) { view.settle(); [mx, mz] = steer(view.view, stick, 0); } s.going = going; // set off the way the picture shows; from then on your direction holds, whatever the camera does
      if (s.act && going) jobs.drop(); if (s.seat && going) jobs.stand(); // to walk is to get up first
      if (s.moving && !s.player.swim && !s.player.wade && !s.player.ride && s.player.air == null && (stepT -= dt) <= 0) { sound('step', 0.25); stepT = s.player.sprint ? 0.26 : 0.36; }
      s.player.sprint = s.race || keys.has('ShiftLeft') || keys.has('ShiftRight');
      const still = s.seat || s.act, step = still ? { p: { ...s.player, vx: 0, vz: 0 } } : walk(s.player, mx, mz, dt, s.t);
      s.player = step.p;
      const top = topSpeed(s.player); s.vel = { x: s.player.vx * top, z: s.player.vz * top }; s.speed = Math.hypot(s.vel.x, s.vel.z); s.moving = s.speed > 0.3; // m/s
      if (!still && !view.door.room) live(s.player);
      if (!view.door.room && !s.seat && !s.act) for (const id of makeWay(s.player, s.t, dt)) s.happen('block', null, id);
      if ((s.player.wade || s.player.swim) && s.moving && (splashT -= dt) <= 0) { sound('splash', 0.35); splashT = 0.5; }
      if (step.event?.type === 'rope') { say(step.event.npc, 'Ui da! Dây đang quay mà, đợi tụi em nghỉ đã!', 2.5); say('me', 'Bị dây quất văng ra!', 1.5); view.shake(0.35); }
    }
    for (const [name, x] of soon) if (s.t >= x.at) { soon.delete(name); x.run(); }
    chatter();
    // a menu over the village (character, bag, settings): redraw it about 8 times a second, not every frame, so the
    // blurred view behind and the menu's own 3D preview never ask the GPU for two full scenes at once
    coveredDt += dt;
    if (active || s.intro || coveredDt > 0.12) { view.draw(s, coveredDt, !active && !s.intro); coveredDt = 0; blink.style.opacity = view.door.dark; }
    near = s.intro || !active || s.act ? null : nearestNpc(s.player, s.t); if (!bagBox.hidden && Math.hypot(s.player.x - opened.x, s.player.z - opened.z) > 3) bagBox.hidden = true; // you walked off: no buying or giving from afar
    talkBtn.hidden = !near;
    spot = s.intro || s.player.ride ? null : nearSpot(); // on the buffalo's back there is one thing to do: get off
    extra = s.intro || spot ? null : jobs.free();
    actBtn.hidden = !spot && !extra && !s.act; if (s.act) actBtn.textContent = s.act.run ? s.act.label : `${s.act.label || 'Đang làm'}… ${Math.ceil(s.act.seconds - s.act.t)}s`; else if (spot) actBtn.textContent = spotLabel(spot); else if (extra) actBtn.textContent = extra.label;
    if (due && s.player.air == null) { due = false; if (!actBtn.hidden) actBtn.onclick(); }
    if (!s.intro) jobs.update(dt);
    if ((plotTimer -= dt) <= 0) { plotTimer = 1; jobs.refresh(); hint.textContent = nextStep(life).text; look(); view.updatePlots((id) => { const sp = SPOTS.find((x) => x.id === id); return sp.kind === 'pile' || sp.kind === 'big' ? { stage: stoneWait(life, sp, clock()) ? 'gone' : 'ready' } : plotState(life, id, clock()); }); }
    if (near) {
      const a = activity(near, s.t); talkBtn.dataset.key = actBtn.hidden ? 'F' : 'Enter';
      talkBtn.classList.toggle('waiting', a.busy);
      talkBtn.textContent = a.busy ? `Đợi ${near.name} · ${Math.ceil(a.left)}s` : near.game ? `Chơi ${GAME_NAME[near.game]} với ${near.name}` : `Nói chuyện với ${near.name}`;
    }
    if ((mapTimer -= dt) <= 0 && !s.intro) { mapTimer = 0.25; drawMinimap(mini, s.player, s.t, mini.classList.contains('big'), jobs.marks()); }
    placeBubbles();
    frame = requestAnimationFrame(tick);
  }

  // Villagers chat on their own and the loa xã makes announcements, so the village feels alive.
  function chatter() {
    const talking = Math.max(0, ...[...bubbles.values()].map((b) => b.until)); if (talking > s.t) { nextChat = Math.max(nextChat, talking + 1); nextLoa = Math.max(nextLoa, talking + 1); return; } // one voice at a time
    if (s.t > nextChat) {
      // someone near the player says something
      const near = NPCS.filter((n) => { const q = npcPos(n, s.t); return Math.hypot(q.x - s.player.x, q.z - s.player.z) < 30; });
      const n = near[Math.floor(Math.random() * near.length)], line = n && chat(R, n, s.t); nextChat = s.t + TALK.pause[0] + Math.random() * TALK.pause[1];
      if (line) return say(n.id, line, 3.5);
    }
    if (s.t > nextLoa && Math.hypot(LOA.x - s.player.x, LOA.z - s.player.z) < 45) { say('loa', ANNOUNCEMENTS[Math.floor(Math.random() * ANNOUNCEMENTS.length)], 6); nextLoa = s.t + 22; }
  }

  // A small tag over each nearby villager who has a job: busy (with seconds left) or free to talk.
  const tags = new Map(NPCS.filter((n) => n.activity).map((n) => {
    const el = document.createElement('div'); el.className = 'tag'; el.hidden = true;
    root.querySelector('.bubbles').append(el); return [n.id, el];
  }));
  function placeTags() {
    const placed = [];
    for (const [id, el] of tags) {
      const n = NPCS.find((x) => x.id === id), q = npcPos(n, s.t), a = activity(n, s.t);
      const far = Math.hypot(q.x - s.player.x, q.z - s.player.z) > 16 || bubbles.get(id)?.until > s.t;
      const p = far ? null : view.screenPos(q.x, n.bicycle ? 3.4 : 2.9, q.z);
      el.hidden = !p?.visible; if (el.hidden) continue;
      el.classList.toggle('busy', a.busy);
      const text = a.busy ? `Đang ${n.activity.name} · ${Math.ceil(a.left)}s` : `${n.name} rảnh`;
      if (el.textContent !== text) { el.textContent = text; el.half = el.offsetWidth / 2; }
      // a name shows only whole: clear of the window's edges, the top buttons and the map
      if (p.x < el.half + 4 || p.x > wide - el.half - 4 || over.some((r) => p.y - 26 < r.bottom && p.y > r.top && p.x + el.half > r.left && p.x - el.half < r.right)) { el.hidden = true; continue; }
      for (const q of placed) if (Math.abs(q.x - p.x) < q.half + el.half + 4 && Math.abs(q.y - p.y) < 26) p.y = q.y - 26; // two side by side: one above the other
      placed.push({ x: p.x, y: p.y, half: el.half });
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    }
  }

  function placeBubbles() {
    placeTags();
    for (const [id, b] of bubbles) {
      if (s.t > b.until) { b.el.remove(); bubbles.delete(id); continue; }
      const n = NPCS.find((x) => x.id === id), q = b.at || (id === 'me' ? s.player : n ? npcPos(n, s.t) : LOA);
      const p = view.screenPos(q.x, b.at ? b.at.y : id === 'me' ? 2.9 + (s.lift || s.player.air || 0) : n ? (n.bicycle ? 3.4 : 2.9) : 6.6, q.z);
      b.el.hidden = !p.visible && !(b.at?.call && p.side); if (!p.visible) { p.x = p.side * Infinity; p.y = tall * 0.33; }
      const half = b.el.offsetWidth / 2 + 6, x = Math.max(half, Math.min(wide - half, p.x)), y = Math.max(p.y, b.el.offsetHeight + 8 + Math.max(0, ...over.filter((r) => x + half > r.left && x - half < r.right).map((r) => r.bottom))); // slides below what is at the top, and back in at the sides
      b.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  }

  let wide = 1, tall = 1, over = []; // what lies on the picture at the top: words over people keep clear of it
  const look = () => { over = [row, hint, mini].map((e) => e.getBoundingClientRect()).filter((r) => r.width); };
  const fit = () => { row.classList.remove('fold'); row.classList.toggle('fold', row.offsetHeight > row.firstChild.offsetHeight * 1.5); look(); };
  const resize = onSize(place, (w, h) => { wide = w; tall = h; view.resize(w, h); fit(); });

  return {
    resume() { if (running) return; running = true; root.hidden = false; resize(); keys.clear(); last = 0; frame = requestAnimationFrame(tick); },
    pause() { running = false; cancelAnimationFrame(frame); root.hidden = true; },
    // false while a menu covers the village: it keeps living but ignores the player's keys
    setActive(on) { active = on; if (!on) { s.moving = false; race(false); soon.clear(); jobs.drop(); } },
    setAvatar: (av) => view.setAvatar(av), yard: (where, game) => view.lend(where, game),
    matchDone: (won) => { paid(matchDone(life, won)); after('won', 0.6, () => { R.quiet = 0; s.happen(won ? 'won' : 'lost'); }); },
    hasOaqSet: () => hasOaqSet(life), oaqNeed: need, say,
  };
}

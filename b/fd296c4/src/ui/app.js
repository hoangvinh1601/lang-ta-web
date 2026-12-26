// Screens: home (3 styles) -> game list -> setup (PK, team size, level, online) -> play.
import { STYLES, PK, TEAMS, ITEMS, GAMES as GAME_INFO, makeConfig } from '../core/modes.js';
import { localSession, onlineSession, defaultServer } from '../net/session.js';
import { drawBoard } from '../render/board2d.js';
import { drawOaq, hitOaq, drawGanh, hitGanh } from '../render/folk2d.js';
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';
import { TUTORIAL, openTutorial } from './tutorial.js';
import { makeStick, steer, dragToTurn } from './input.js';
import { createVillage } from './village-screen.js';
import { createCreator } from './creator.js';
import { readyPeople } from '../render/people.js';
readyPeople().catch((e) => console.warn('people', e)); // animated villagers; the drawn ones stay if this fails
import { loadAvatar, saveAvatar, DEFAULT_AVATAR } from '../game/avatar.js';

const $ = (s) => document.querySelector(s);
const STYLE_HINT = { classic: 'Bàn cờ giấy, một chọi một với máy', duel: 'Ra sân, tự đi tìm đồ vật làm quân', team: 'Đấu đội 2, 3 hay 4 người' };
const GAMES = [
  { id: 'caro', name: 'Caro', icon: '⭕', ready: true },
  { id: 'o-an-quan', name: 'Ô ăn quan', icon: '🪨', ready: true },
  { id: 'co-ganh', name: 'Cờ gánh', icon: '♟️', ready: true },
  { id: 'nhay-day', name: 'Nhảy dây', icon: '🪢', ready: true },
  { id: 'keo-co', name: 'Kéo co', icon: '💪', ready: true },
  { id: 'nem-con', name: 'Ném còn', icon: '🎯', ready: true },
];
const pick = { game: 'caro', style: 'classic', pk: 'solo', teamSize: 2, level: 1 };
const itemName = (id) => ITEMS.find((i) => i.id === id)?.name || '';

// 'village' hides every overlay screen; 'play' also pauses the village behind the match.
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id === 'play') village.pause(); else village.resume();
  village.setActive(id === 'village');
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500); }
document.addEventListener('click', (e) => { const go = e.target.closest('[data-go]'); if (go) show(go.dataset.go); });

const saved = loadAvatar();
let avatar = saved || DEFAULT_AVATAR;
const creator = createCreator($('#creator'), (av) => {
  avatar = av; saveAvatar(av); village.setAvatar(av); form.name.value = av.name; show('village');
});
const openCreator = () => { creator.open(avatar); show('creator'); };
// First visit: make your character right after entering the village.
const village = createVillage({ onGame: openModes, onMenu: () => show('games'), onEnter: () => { if (!loadAvatar()) openCreator(); }, onAvatar: openCreator });
village.setAvatar(avatar);

// The same three modes for every game; the 3D field is built game by game.
// Board-only games (Ô ăn quan, Cờ gánh) are one on one: against the computer or PK with another player.
function openModes(game) {
  if (game === 'o-an-quan' && !village.hasOaqSet()) toast(`Chơi bằng bộ sỏi mượn của Bà Năm. Nhặt đủ bộ của riêng mình (${village.oaqNeed()}) để được thưởng 10 xu.`);
  pick.game = game;
  $('#home h2').textContent = GAME_INFO[game].name;
  $('#modes').innerHTML = '';
  const board = !GAME_INFO[game].arena, action = GAME_INFO[game].action;
  const choices = action
    ? [['classic', 'Đấu với máy', 'Một chọi một với máy, chọn dễ hay khó', false], ['team', 'Đấu đội', 'Đội 2, 3 hay 4 người, máy chơi chỗ trống', false], ['classic', 'PK 1-1 với người khác', 'Tạo phòng, gửi mã cho bạn vào đấu', true]]
    : board
    ? [['classic', 'Đấu với máy', 'Một chọi một với máy, chọn dễ hay khó', false], ['classic', 'PK 1-1 với người khác', 'Tạo phòng, gửi mã cho bạn vào đấu', true]]
    : Object.entries(STYLES).map(([id, st]) => [id, st.name, STYLE_HINT[id], false]);
  for (const [id, name, hint, pvp] of choices) {
    const b = document.createElement('button');
    b.innerHTML = `${name}<small>${hint}</small>`;
    b.onclick = () => { pick.style = id; pick.pk = id === 'team' ? 'team' : 'solo'; openSetup(board && id !== 'team', pvp, action); };
    $('#modes').append(b);
  }
  if (TUTORIAL[game]) { const h = document.createElement('button'); h.className = 'ghost'; h.innerHTML = 'Cách chơi<small>Xem hướng dẫn từng bước</small>'; h.onclick = () => openTutorial(game); $('#modes').append(h); }
  show('home');
}

// Game list (Caro first; the rest reuse the same modes later)
for (const g of GAMES) {
  const b = document.createElement('button');
  b.innerHTML = `<span>${g.icon}</span>${g.name}${g.ready ? '' : '<small>Sắp có</small>'}`;
  b.disabled = !g.ready;
  b.onclick = () => openModes(g.id);
  $('#game-cards').append(b);
}

function seg(name, options) {
  const box = document.querySelector(`.seg[data-name="${name}"]`);
  box.innerHTML = '';
  for (const [value, label] of options) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.setAttribute('aria-pressed', String(pick[name] === value));
    b.onclick = () => { pick[name] = value; seg(name, options); };
    box.append(b);
  }
}

function openSetup(board = false, pvp = false, action = false) {
  $('#setup-title').textContent = `${GAME_INFO[pick.game].name} · ${board ? (pvp ? 'PK 1-1' : 'Đấu với máy') : STYLES[pick.style].name}`;
  $('#pk-field').hidden = board; $('#level-field').hidden = pvp; $('#vs-bot').hidden = pvp;
  $('#view-field').hidden = !board || action; pick.view3d ??= true; seg('view3d', [[false, 'Bàn giấy 2D'], [true, 'Bàn 3D (tay bốc, quân bay)']]);
  $('#online').open = pvp;
  seg('pk', Object.entries(PK));
  seg('teamSize', [[2, '2 vs 2'], [3, '3 vs 3'], [4, '4 vs 4']]);
  seg('level', pick.game === 'keo-co' ? [[1, 'Dễ'], [2, 'Vừa'], [3, 'Khó']] : [[1, 'Dễ'], [2, 'Khó']]);
  if (pick.game !== 'keo-co' && pick.level === 3) pick.level = 2;
  $('#size-field').hidden = pick.style !== 'team';
  $('#setup-form').server.value ||= defaultServer();
  show('setup');
}

const form = $('#setup-form');
form.name.value = avatar.name;
const config = () => makeConfig({ ...pick });
const playerName = () => form.name.value.trim() || 'Bạn';
form.onsubmit = (e) => { e.preventDefault(); play(localSession(config(), playerName())); };
$('#create-room').onclick = () => online({ t: 'create', name: playerName(), config: config() });
$('#join-room').onclick = () => {
  const room = form.room.value.trim().toUpperCase();
  if (room.length !== 5) return toast('Mã phòng có 5 ký tự');
  online({ t: 'join', room, name: playerName() });
};

let lobby = null;
function online(hello) {
  lobby?.close();
  lobby = onlineSession(form.server.value.trim(), hello, (room) => {
    if (room.started) { if ($('#play').hidden) play(lobby); return; }
    $('#room-code').textContent = room.room;
    $('#room-players').innerHTML = room.players.map((p) => `<li>${escapeHtml(p.name)}${p.id === room.host ? ' (chủ phòng)' : ''}</li>`).join('');
    const host = room.host === room.you;
    $('#start-room').hidden = !host; $('#wait-host').hidden = host;
    show('lobby');
  }, toast);
}
$('#start-room').onclick = () => lobby?.start();
$('#leave-lobby').onclick = () => { lobby?.close(); lobby = null; show('setup'); };
show('village');
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- Play ----------
const stick = makeStick($('#stick'));
let run = null;

addEventListener('keydown', (e) => {
  if (!run || e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' && !run.action) { e.preventDefault(); run.session.place(); }
  if (e.code === 'KeyF') run.session.shove?.();
  if (e.code === 'KeyV' && run.view) run.view.view.firstPerson = !run.view.view.firstPerson;
});
$('#drop').onclick = () => run?.session.place();
$('#shove').onclick = () => run?.session.shove?.(); // team play: knock the piece out of an opponent's hands
$('#cam').onclick = () => { if (run?.view) run.view.view.firstPerson = !run.view.view.firstPerson; };
$('#quit').onclick = stop;

// A canvas keeps its first context (WebGL or 2D) for life, so every match gets a fresh one.
let canvas = $('#view');
function freshCanvas() {
  const c = canvas.cloneNode();
  canvas.replaceWith(c);
  canvas = c;
  dragToTurn(c, () => (run?.board3d ? null : run?.view?.view), (e) => { if (run && !run.view) classicTap(e); }); // 3D boards read the pointer themselves (your hand)
}

async function play(session) {
  stop();
  lobby = null;
  run = { session, view: null, last: performance.now(), frame: 0, me: null, shown: false, queue: [], sel: -1 };
  show('play');
  freshCanvas();
  $('#result').hidden = true;
  const cfg = session.room?.config || config();
  run.classic = !STYLES[cfg.style].arena || !GAME_INFO[cfg.game || 'caro'].arena;
  $('#play').classList.toggle('classic', run.classic);
  $('#shove').hidden = run.classic || cfg.style !== 'team';
  run.action = !!GAME_INFO[cfg.game]?.action;
  run.classic ||= run.action;
  $('#play').classList.toggle('classic', run.classic);
  run.board3d = run.classic && !run.action && cfg.game !== 'caro' && pick.view3d;
  $('#act-btn').hidden = !run.action; $('#power').hidden = cfg.game !== 'nem-con';
  run.intro = run.action && !session.room; // a local match waits on the how-to card; online can't pause the room
  showHowTo(cfg.game, run.action);
  $('#act-btn').disabled = false; $('#act-btn').textContent = { 'keo-co': 'Kéo!', 'nhay-day': 'Nhảy!', 'nem-con': 'Ném!' }[cfg.game] || '';
  if (run.action) {
    const mine = run;
    const { createActionView } = await import('../render/action3d.js');
    if (run !== mine) return;
    run.view = createActionView(canvas, cfg.game, avatar);
    if (cfg.game === 'keo-co') { const { createTugHud } = await import('./tug-hud.js'); if (run !== mine) return; run.tug = createTugHud($('#play'), session); }
  } else
  $('#play').classList.toggle('board3d', !!run.board3d);
  if (run.board3d) {
    const mine = run;
    const { createBoard3D } = await import('../render/board3d.js');
    if (run !== mine) return;
    run.view = createBoard3D(canvas, cfg.game, { onMove: (m) => run?.session.play(m), myTurn: () => !run?.view?.busy() });
  } else if (!run.classic) {
    const mine = run;
    const { createArenaView } = await import('../render/arena3d.js');
    if (run !== mine) return;
    const n = (session.room?.config || config()).boardSize;
    run.view = createArenaView(canvas, n, avatar);
  }
  resize();
  run.frame = requestAnimationFrame(tick);
}

function stop() {
  if (!run) return;
  cancelAnimationFrame(run.frame);
  run.session.close(); run.view?.dispose(); run.tug?.dispose();
  run = null;
  show('village');
}

function resize() {
  if (!run) return;
  const w = innerWidth, h = innerHeight;
  if (run.view) run.view.resize(w, h);
  else { canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; }
}
addEventListener('resize', resize);

function tick(now) {
  const r = run;
  if (!r) return;
  const dt = Math.min(0.1, (now - r.last) / 1000);
  r.last = now;
  if (!r.intro) r.session.update(dt);
  const s = r.session.state();
  if (s) {
    const me = s.players.find((p) => p.id === r.session.me);
    if (r.action) { r.view.draw(s, r.session.me, dt); r.tug?.update(s, r.session.me, dt); powerMeter(dt); $('#act-btn').classList.toggle('now', s.game === 'nhay-day' && (s.s.phase % 1) > 0.7); } // glow: jump now
    else if (r.board3d) r.view.draw(s, me?.team, dt, { sel: r.sel });
    else if (r.view) {
      if (!r.me && me) r.view.view.yaw = me.team === 1 ? Math.PI : 0;
      r.session.move(...steer(r.view.view, stick, dt));
      r.view.draw(s, r.session.me, dt);
      drawBoard($('#mini').getContext('2d'), s, 150, { me: r.session.me, mini: true });
    } else { watchMoves(r, s, dt); drawClassic(s); }
    r.me = me;
    hud(s, me);
    if (s.over && !r.shown && !busyReplaying(r)) { r.shown = true; result(s, me); }
  }
  r.session.events();
  r.frame = requestAnimationFrame(tick);
}

// Square boards fit the height; Ô ăn quan is a long strip, so it fits the width.
function boardRect(wide = false) {
  const w = canvas.width, h = canvas.height;
  if (wide) { const size = Math.min(w * 0.94, (h - 170 * devicePixelRatio) / 0.45); return { x: (w - size) / 2, y: (h - size) / 2 - 10 * devicePixelRatio, size }; } // room for arrows and scores
  const size = Math.min(w, h - 80 * devicePixelRatio) * 0.94;
  return { x: (w - size) / 2, y: (h - size) / 2 + 30 * devicePixelRatio, size };
}

// Replays each board move slowly so players can see what happened: Ô ăn quan step by step
// (pick, drop, eat), Cờ gánh with the move arrow and the pieces that turned.
const STEP_TIME = { pick: 0.7, drop: 0.38, eat: 1.1, end: 1 };
function watchMoves(r, s, dt) {
  if (s.moveNo && s.moveNo !== r.seenMove && s.last) {
    r.seenMove = s.moveNo;
    const { team, move, before } = s.last;
    if (s.game === 'o-an-quan') { const log = []; OAQ.sow(OAQ.clone(before), team, move, log); r.queue.push(...log); }
    if (s.game === 'co-ganh') { const after = GANH.clone(before); GANH.apply(after, team, move); r.fx = { ...move, turned: after.b.map((v, i) => (before.b[i] && v && v !== before.b[i] ? i : -1)).filter((i) => i >= 0), left: 2.2 }; }
  }
  if (r.queue.length && (r.stepT = (r.stepT || 0) + dt) > STEP_TIME[r.queue[0].k]) { r.queue.shift(); r.stepT = 0; }
  if (r.fx && (r.fx.left -= dt) <= 0) r.fx = null;
}
// How to play: a short card before each real-time game; Bắt đầu starts the clock.
const HOWTO = {
  'keo-co': ['Kéo co', ['Bấm <b>Kéo!</b> (phím cách) đúng lúc vòng tròn khép lại "Dô!": đúng nhịp là kéo mạnh nhất.', 'Bấm loạn thì mất hơi. Hết hơi là trượt chân: giữ <b>Ghì</b> (Shift) để lấy hơi.', 'Thỉnh thoảng cả hai đội dừng kéo, mỗi người làm một mini game. Làm xong thì đội được thêm sức.', 'Kéo dải đỏ qua vạch 3 m về phía đội mình là thắng.']],
  'nem-con': ['Ném còn', ['Mỗi người ném 3 lần, lần lượt từng đội. Tên người đang ném hiện to ở trên.', 'Khi tới lượt bạn, kim chạy qua lại trên thanh sức. Bấm <b>Ném!</b> (phím cách) khi kim nằm trong <b>vùng xanh</b>.', 'Quả còn bay lọt vòng đỏ trên ngọn tre là trúng. Đội trúng nhiều hơn thắng.']],
  'nhay-day': ['Nhảy dây', ['Hai người quay một sợi dây dài, cả hai đội cùng nhảy.', 'Bấm <b>Nhảy!</b> (phím cách) khi dây sắp quét sát đất (nút sáng lên là lúc nhảy).', 'Dây quay nhanh dần. Vấp dây là ra ngoài; đội còn người nhảy lâu hơn thắng.']],
};
function showHowTo(game, action) {
  const box = $('#howto'); if (!box) return;
  box.hidden = !(action && HOWTO[game]);
  if (box.hidden) return;
  const [name, steps] = HOWTO[game];
  box.innerHTML = `<h3>Cách chơi ${name}</h3><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol><button class="big" id="howto-go">Bắt đầu</button>`;
  $('#howto-go').onclick = () => { box.hidden = true; if (run) { run.intro = false; run.last = performance.now(); } };
}

// Real-time games: one big button (Space works too). Ném còn: the power needle swings; the
// button throws with the power it shows.
let power = 0, powerT = 0;
function powerMeter(dt) { powerT += dt; power = 0.5 + 0.5 * Math.sin(powerT * 1.7); $('#power b').style.left = `${power * 100}%`; } // slow enough to aim
function act() {
  if (run?.intro) return $('#howto-go')?.click();
  const s = run?.session.state(); if (!run?.action || !s || s.over) return;
  if (run.tug) return run.tug.pull();
  run.session.play(s.game === 'nem-con' ? { power } : { tap: true });
}
$('#act-btn').onclick = act;
addEventListener('keydown', (e) => { if (e.code === 'Space' && run?.action) { e.preventDefault(); act(); } });
const busyReplaying = (r) => r.queue.length > 0 || !!r.view?.busy?.();


function drawClassic(s) {
  const ctx = canvas.getContext('2d'), b = boardRect(s.game === 'o-an-quan');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (s.game === 'o-an-quan') return drawOaq(ctx, s, b, run.me?.team, { sel: run.sel ?? -1, anim: run.queue[0] });
  if (s.game === 'co-ganh') return drawGanh(ctx, s, b, run.sel ?? -1, run.fx);
  ctx.translate(b.x, b.y);
  drawBoard(ctx, s, b.size);
}

function classicTap(e) {
  const s = run.session.state(), me = run.me, b = boardRect(s?.game === 'o-an-quan');
  if (busyReplaying(run)) { run.queue.length = 0; return; } // tap skips the replay
  if (!s || !me || s.over || s.turn !== me.team) return;
  const px = e.clientX * devicePixelRatio, py = e.clientY * devicePixelRatio;
  if (s.game === 'o-an-quan') {
    const h = hitOaq(s, b, px, py, me.team, run.sel ?? -1);
    if (h?.move) { run.session.play(h.move); run.sel = -1; } else if (h) run.sel = h.sel;
    return;
  }
  if (s.game === 'co-ganh') { // tap your piece, then a highlighted point
    const i = hitGanh(b, px, py);
    if (i < 0) return;
    if (s.s.b[i] === me.team) run.sel = i;
    else if (run.sel >= 0) { run.session.play({ from: run.sel, to: i }); run.sel = -1; }
    return;
  }
  const x = (px - b.x) / b.size, y = (py - b.y) / b.size;
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return;
  const cell = Math.floor(y * s.n) * s.n + Math.floor(x * s.n);
  if (+s.board[cell]) return;
  run.session.place(cell);
}

function hud(s, me) {
  if (s.action) { // real-time games: time, rope, throws, who is still jumping
    const left = s.game === 'keo-co' ? (s.s.pause > 0 ? ` · mini game còn ${Math.ceil(s.s.pause)}s` : ` · còn ${Math.max(0, Math.ceil(45 - s.s.pulled))}s`)
      : s.seconds ? ` · còn ${Math.max(0, Math.ceil(s.seconds - s.time))}s` : '';
    const who = s.current ? s.players.find((p) => p.id === s.current) : null;
    const info = s.game === 'keo-co' ? `Dây căng ${Math.round((s.s.tension || 0) * 100)}%`
      : s.game === 'nhay-day' ? `Vòng ${s.s.jumps}${s.s.out[me?.id] ? ' · bạn bị loại rồi' : ''}`
      : `${who?.id === me?.id ? '<b>Lượt của BẠN</b>: bấm Ném khi kim vào vùng xanh' : `Lượt ném: <span class="dot" style="background:${TEAMS[who?.team]?.color}"></span>${who ? escapeHtml(who.name) : ''}`} · lần ${Math.floor(s.s.turn / s.players.length) + 1}/3 · trúng: Xanh ${s.s.throws.filter((x) => x.team === 1 && x.hit).length}, Đỏ ${s.s.throws.filter((x) => x.team === 2 && x.hit).length}`;
    if (s.game === 'nem-con' && who && who.id !== run.lastThrower) { run.lastThrower = who.id; if (who.id === me?.id) toast('Tới lượt bạn ném!'); }
    $('#power').classList.toggle('idle', s.game === 'nem-con' && who?.id !== me?.id); if (s.game === 'nem-con') $('#act-btn').disabled = who?.id !== me?.id && !s.over;
    $('#turn').innerHTML = s.over ? '' : info + left;
    $('#carry').textContent = { 'keo-co': '', 'nhay-day': 'Bấm Nhảy! ngay trước khi dây quét sát đất', 'nem-con': 'Bấm Ném! khi kim nằm trong vùng xanh' }[s.game];
    return;
  }
  const t = TEAMS[s.turn];
  const timer = s.turnLeft ? ` · ${Math.ceil(s.turnLeft)}s` : '';
  const who = s.current ? s.players.find((p) => p.id === s.current) : null; // turn games rotate team members
  const mine = who ? who.id === me?.id : me && me.team === s.turn;
  $('#turn').innerHTML = s.over ? '' : run.classic && !run.board3d && busyReplaying(run) ? 'Đang xem lại nước vừa đi' : `<span class="dot" style="background:${t.color}"></span>Lượt đội ${t.name}${who && !mine ? `: ${escapeHtml(who.name)}` : ''}${mine ? ' (bạn)' : ''}${timer}`;
  const HOW = { 'o-an-quan': 'Chạm một ô của bạn, rồi chọn Rải trái hoặc Rải phải', 'co-ganh': 'Chạm quân của bạn, rồi chạm điểm vàng để đi', caro: 'Chạm ô trống để đặt quân', 'keo-co': 'Bấm Kéo! đúng nhịp "Dô ta", mệt thì giữ Ghì', 'nhay-day': 'Bấm Nhảy! khi dây quét sát đất', 'nem-con': 'Bấm Ném! khi kim nằm trong vùng xanh' };
  const HOW3D = { 'co-ganh': 'Nhấn giữ quân của bạn, kéo tới điểm trống cạnh đó rồi thả tay', 'o-an-quan': 'Nhấn ô của bạn để bốc sỏi, đưa tay sang trái hoặc phải, rồi rải theo ô sáng' };
  if (me && run.board3d) $('#carry').textContent = busyReplaying(run) ? 'Đối thủ đang đi, chạm để xem nhanh' : HOW3D[s.game];
  else if (me) $('#carry').textContent = run.classic ? (busyReplaying(run) ? (s.game === 'o-an-quan' ? 'Đang rải… chạm để xem nhanh' : 'Đang xem nước vừa đi') : HOW[s.game] || '') : me.carry ? `Đang cầm: ${itemName(me.carry)}` : `Đi tìm đồ màu ${TEAMS[me.team].name}`;
}

function result(s, me) {
  const box = $('#result');
  const title = !s.winner ? 'Hòa rồi!' : me && s.winner === me.team ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
  const rows = [...s.players].sort((a, b) => b.points - a.points)
    .map((p) => `<tr><td><span class="dot" style="background:${TEAMS[p.team].color}"></span>${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${p.points} điểm</td></tr>`).join('');
  const won = me && s.winner === me.team;
  if (won) village.reward(5); // winning a match earns xu to spend in the village
  village.goal('game');
  box.innerHTML = `<h3>${title}</h3>${won ? '<p>Bạn được thưởng 5 xu!</p>' : ''}<table>${rows}</table><div class="row"><button class="big" id="again">Chơi lại</button><button id="home-btn">Về làng</button></div>`;
  box.hidden = false;
  $('#again').onclick = () => { if (run.session.room) stop(); else play(localSession(config(), playerName())); };
  $('#home-btn').onclick = stop;
}

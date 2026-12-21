// Screens: home (3 styles) -> game list -> setup (PK, team size, level, online) -> play.
import { STYLES, PK, TEAMS, ITEMS, makeConfig } from '../core/modes.js';
import { localSession, onlineSession, defaultServer } from '../net/session.js';
import { drawBoard } from '../render/board2d.js';

const $ = (s) => document.querySelector(s);
const STYLE_HINT = { classic: 'Bàn cờ giấy, một chọi một với máy', duel: 'Ra sân, tự đi tìm đồ vật làm quân', team: 'Đấu đội 2, 3 hay 4 người' };
const GAMES = [
  { id: 'caro', name: 'Caro', icon: '⭕', ready: true },
  { id: 'o-an-quan', name: 'Ô ăn quan', icon: '🪨' },
  { id: 'nhay-day', name: 'Nhảy dây', icon: '🪢' },
  { id: 'co-cho', name: 'Cờ chó', icon: '🐕' },
];
const pick = { style: 'classic', pk: 'solo', teamSize: 2, level: 1 };
const itemName = (id) => ITEMS.find((i) => i.id === id)?.name || '';

function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500); }
document.addEventListener('click', (e) => { const go = e.target.closest('[data-go]'); if (go) show(go.dataset.go); });

// Home
for (const [id, st] of Object.entries(STYLES)) {
  const b = document.createElement('button');
  b.innerHTML = `${st.name}<small>${STYLE_HINT[id]}</small>`;
  b.onclick = () => { pick.style = id; $('#games-title').textContent = st.name; show('games'); };
  $('#modes').append(b);
}

// Game list (Caro first; the rest reuse the same modes later)
for (const g of GAMES) {
  const b = document.createElement('button');
  b.innerHTML = `<span>${g.icon}</span>${g.name}${g.ready ? '' : '<small>Sắp có</small>'}`;
  b.disabled = !g.ready;
  b.onclick = openSetup;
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

function openSetup() {
  $('#setup-title').textContent = `Caro · ${STYLES[pick.style].name}`;
  seg('pk', Object.entries(PK));
  seg('teamSize', [[2, '2 vs 2'], [3, '3 vs 3'], [4, '4 vs 4']]);
  seg('level', [[1, 'Dễ'], [2, 'Khó']]);
  $('#size-field').hidden = pick.style !== 'team';
  $('#setup-form').server.value ||= defaultServer();
  show('setup');
}

const form = $('#setup-form');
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
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- Play ----------
const keys = new Set(), stick = { x: 0, y: 0 };
let run = null;

addEventListener('keydown', (e) => {
  if (!run || e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); run.session.place(); }
  if (e.code === 'KeyV' && run.view) run.view.view.firstPerson = !run.view.view.firstPerson;
});
addEventListener('keyup', (e) => keys.delete(e.code));
$('#drop').onclick = () => run?.session.place();
$('#cam').onclick = () => { if (run?.view) run.view.view.firstPerson = !run.view.view.firstPerson; };
$('#quit').onclick = stop;

// Joystick
const stickEl = $('#stick'), knob = stickEl.firstElementChild;
stickEl.onpointerdown = (e) => { stickEl.setPointerCapture(e.pointerId); moveStick(e); };
stickEl.onpointermove = (e) => { if (stickEl.hasPointerCapture(e.pointerId)) moveStick(e); };
stickEl.onpointerup = () => { stick.x = stick.y = 0; knob.style.transform = ''; };
function moveStick(e) {
  const r = stickEl.getBoundingClientRect(), max = r.width / 2;
  let x = e.clientX - r.left - max, y = e.clientY - r.top - max;
  const d = Math.hypot(x, y);
  if (d > max) { x *= max / d; y *= max / d; }
  stick.x = x / max; stick.y = y / max;
  knob.style.transform = `translate(${x * 0.6}px,${y * 0.6}px)`;
}

// Drag on the scene turns the camera; tap on the classic board places a piece.
// A canvas keeps its first context (WebGL or 2D) for life, so every match gets a fresh one.
let canvas = $('#view');
let drag = null;
function freshCanvas() {
  const c = canvas.cloneNode();
  canvas.replaceWith(c);
  canvas = c;
  c.onpointerdown = (e) => { drag = { x: e.clientX, moved: 0 }; };
  c.onpointermove = (e) => {
    if (!drag || !run?.view) return;
    run.view.view.yaw -= (e.clientX - drag.x) * 0.008; drag.moved += Math.abs(e.clientX - drag.x); drag.x = e.clientX;
  };
  c.onpointerup = (e) => {
    if (run && !run.view && drag && drag.moved < 6) classicTap(e);
    drag = null;
  };
}

async function play(session) {
  stop();
  lobby = null;
  run = { session, view: null, last: performance.now(), frame: 0, me: null, shown: false };
  show('play');
  freshCanvas();
  $('#result').hidden = true;
  run.classic = !session.room ? !STYLES[pick.style].arena : !STYLES[session.room.config.style].arena;
  $('#play').classList.toggle('classic', run.classic);
  if (!run.classic) {
    const mine = run;
    const { createArenaView } = await import('../render/arena3d.js');
    if (run !== mine) return;
    const n = (session.room?.config || config()).boardSize;
    run.view = createArenaView(canvas, n);
  }
  resize();
  run.frame = requestAnimationFrame(tick);
}

function stop() {
  if (!run) return;
  cancelAnimationFrame(run.frame);
  run.session.close(); run.view?.dispose();
  run = null;
  show('home');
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
  r.session.update(dt);
  const s = r.session.state();
  if (s) {
    const me = s.players.find((p) => p.id === r.session.me);
    if (r.view) {
      if (!r.me && me) r.view.view.yaw = me.team === 1 ? Math.PI : 0;
      steer(r, dt);
      r.view.draw(s, r.session.me, dt);
      drawBoard($('#mini').getContext('2d'), s, 150, { me: r.session.me, mini: true });
    } else drawClassic(s);
    r.me = me;
    hud(s, me);
    if (s.over && !r.shown) { r.shown = true; result(s, me); }
  }
  r.session.events();
  r.frame = requestAnimationFrame(tick);
}

function steer(r, dt) {
  const v = r.view.view;
  if (keys.has('KeyQ')) v.yaw += dt * 2.2;
  if (keys.has('KeyE')) v.yaw -= dt * 2.2;
  const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y;
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x;
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); // forward; right = (-fz, fx)
  r.session.move(fx * fwd - fz * side, fz * fwd + fx * side);
}

function boardRect() {
  const w = canvas.width, h = canvas.height, size = Math.min(w, h - 80 * devicePixelRatio) * 0.94;
  return { x: (w - size) / 2, y: (h - size) / 2 + 30 * devicePixelRatio, size };
}

function drawClassic(s) {
  const ctx = canvas.getContext('2d'), b = boardRect();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.translate(b.x, b.y);
  drawBoard(ctx, s, b.size);
}

function classicTap(e) {
  const s = run.session.state(), me = run.me, b = boardRect();
  if (!s || !me || s.over || s.turn !== me.team) return;
  const x = (e.clientX * devicePixelRatio - b.x) / b.size, y = (e.clientY * devicePixelRatio - b.y) / b.size;
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return;
  const cell = Math.floor(y * s.n) * s.n + Math.floor(x * s.n);
  if (+s.board[cell]) return;
  run.session.place(cell);
}

function hud(s, me) {
  const t = TEAMS[s.turn];
  const timer = s.turnLeft ? ` · ${Math.ceil(s.turnLeft)}s` : '';
  $('#turn').innerHTML = s.over ? '' : `<span class="dot" style="background:${t.color}"></span>Lượt đội ${t.name}${me && me.team === s.turn ? ' (bạn)' : ''}${timer}`;
  if (me) $('#carry').textContent = me.carry ? `Đang cầm: ${itemName(me.carry)}` : `Đi tìm đồ màu ${TEAMS[me.team].name}`;
}

function result(s, me) {
  const box = $('#result');
  const title = !s.winner ? 'Hòa rồi!' : me && s.winner === me.team ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
  const rows = [...s.players].sort((a, b) => b.points - a.points)
    .map((p) => `<tr><td><span class="dot" style="background:${TEAMS[p.team].color}"></span>${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${p.points} điểm</td></tr>`).join('');
  box.innerHTML = `<h3>${title}</h3><table>${rows}</table><div class="row"><button class="big" id="again">Chơi lại</button><button id="home-btn">Về làng</button></div>`;
  box.hidden = false;
  $('#again').onclick = () => { if (run.session.room) stop(); else play(localSession(config(), playerName())); };
  $('#home-btn').onclick = stop;
}

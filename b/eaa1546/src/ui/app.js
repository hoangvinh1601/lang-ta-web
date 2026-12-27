// The menus around the village: make your character, pick a game, pick how to play it, wait in a room. A match is play.js.
import { read, write } from '../game/store.js';
import { STYLES, PK, GAMES, makeConfig } from '../core/modes.js';
import { localSession, onlineSession, serverAsked } from '../net/session.js';
import { TUTORIAL, openTutorial } from './tutorial.js';
import { createVillage } from './village-screen.js';
import { createCreator } from './creator.js';
import { createPlay } from './play.js';
import { $, escapeHtml } from './dom.js';
import { readyPeople } from '../render/people.js';
import { readyWorld } from '../render/world3d.js';
import { thePainter } from '../render/models.js';
import { loadAvatar, saveAvatar, DEFAULT_AVATAR } from '../game/avatar.js';
import { SET_XU } from '../game/life.js';

// No village without 3D: say so at once, and what helps, instead of a button that waits for ever.
try { thePainter(); } catch (e) {
  $('.tagline').textContent = 'Trình duyệt này chưa bật được đồ họa 3D (WebGL 2) nên chưa vào làng được. Bạn thử cập nhật trình duyệt, bật "Tăng tốc phần cứng" trong cài đặt của nó, hoặc mở bằng Chrome, Edge hay Safari mới.';
  $('#quick').hidden = true; $('#enter').textContent = 'Thử lại'; $('#enter').disabled = false; $('#enter').onclick = () => location.reload();
  throw e;
}
// Every screen has villagers in it, so nothing is built before their models are here.
await Promise.all([readyPeople(), readyWorld()]).catch((e) => {
  $('#enter').textContent = 'Chưa tải xong làng, bấm để thử lại'; $('#enter').disabled = false; $('#enter').onclick = () => location.reload();
  throw e;
});

const pick = { game: 'caro', style: 'classic', pk: 'solo', teamSize: 2, level: 1, view3d: true };
const form = $('#setup-form');

// 'village' hides every overlay screen; 'play' also pauses the village behind the match.
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id === 'play') village.pause(); else village.resume();
  village.setActive(id === 'village');
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500); }
document.addEventListener('click', (e) => { const go = e.target.closest('[data-go]'); if (go) show(go.dataset.go); });

// ---------- Your character: made right after entering the village for the first time ----------
let avatar = loadAvatar() || DEFAULT_AVATAR;
const creator = createCreator($('#creator'), (av) => { saveAvatar(av); wear(av); show('village'); });
const openCreator = () => { creator.open(avatar); show('creator'); };
const village = createVillage({ onGame: openModes, onMenu: () => show('games'), onEnter: () => { if (!loadAvatar()) openCreator(); }, onAvatar: openCreator });
function wear(av) { avatar = av; village.setAvatar(av); form.name.value = av.name; }

const match = createPlay({
  avatar: () => avatar, yard: village.yard, onStart: () => { lobby = null; $('#toast').hidden = true; show('play'); }, onStop: () => show('village'),
  onDone(won) { village.matchDone(won); if (pick.game === 'keo-co') write('keo-co', 1); }, say: toast, // winning earns xu to spend in the village
});

// ---------- Which game, and how ----------
for (const [id, g] of Object.entries(GAMES)) {
  const b = document.createElement('button');
  b.innerHTML = `<img src="assets/icons/${id}.svg" alt="">${g.name}`;
  b.onclick = () => openModes(id);
  $('#game-cards').append(b);
}

const SOLO = ['classic', 'Đấu với máy', 'Một chọi một với máy, chọn dễ hay khó'];
const TEAM = ['team', 'Đấu đội', 'Đội 2, 3 hay 4 người, máy chơi chỗ trống'];
const PVP = serverAsked() ? [['classic', 'PK 1-1 với người khác', 'Tạo phòng, gửi mã cho bạn vào đấu', true]] : []; // no public server yet: only a link with ?server= offers it
// Games with the 3D đối kháng yard come in three styles; the others are against the computer, in teams where the game has them, or against a friend.
function openModes(game) {
  if (game === 'o-an-quan' && !village.hasOaqSet()) toast(`Chơi bằng bộ sỏi mượn của Bà Năm. Nhặt đủ bộ của riêng mình (${village.oaqNeed()}) để được thưởng ${SET_XU} xu.`);
  pick.game = game;
  const g = GAMES[game], modes = $('#modes');
  $('#home h2').textContent = g.name;
  modes.innerHTML = '';
  const add = (name, hint, onclick, cls = '') => { const b = document.createElement('button'); b.className = cls; b.innerHTML = `${name}<small>${hint}</small>`; b.onclick = onclick; modes.append(b); };
  for (const [style, name, hint, pvp] of g.arena ? Object.entries(STYLES).map(([id, st]) => [id, st.name, st.hint]) : g.team ? [SOLO, TEAM, ...PVP] : [SOLO, ...PVP])
    add(name, hint, () => { pick.style = style; pick.pk = style === 'team' ? 'team' : 'solo'; openSetup(!!pvp); });
  if (TUTORIAL[game]) add('Cách chơi', 'Xem hướng dẫn từng bước', () => openTutorial(game), 'ghost');
  show('home');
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

function openSetup(pvp) {
  const g = GAMES[pick.game], styled = g.arena || pick.style === 'team', levels = pick.game === 'keo-co' ? ['Dễ', 'Vừa', 'Khó'] : ['Dễ', 'Khó'];
  $('#setup-title').textContent = `${g.name} · ${styled ? STYLES[pick.style].name : pvp ? 'PK 1-1' : 'Đấu với máy'}`;
  $('#pk-field').hidden = $('#size-field').hidden = pick.style !== 'team'; // alone on your side, it is all yours
  $('#view-field').hidden = styled || !!g.action;
  $('#level-field').hidden = $('#vs-bot').hidden = pvp; $('#online').open = pvp; $('#online').hidden = !serverAsked();
  pick.level = Math.min(pick.level, levels.length);
  seg('pk', Object.entries(PK));
  seg('teamSize', [[2, '2 vs 2'], [3, '3 vs 3'], [4, '4 vs 4']]);
  seg('view3d', [[false, 'Bàn giấy 2D'], [true, 'Bàn 3D (tay bốc, quân bay)']]);
  seg('level', levels.map((name, i) => [i + 1, name]));
  form.server.value ||= serverAsked();
  show('setup');
}

// ---------- Start: against the computer, or in a room ----------
const playerName = () => form.name.value.trim() || 'Bạn';
// The first match of Kéo co on this machine is only its beat, whatever level is picked; its card offers that match again later.
function playLocal(first = pick.game === 'keo-co' && !read('keo-co')) { match.start(localSession(makeConfig({ ...pick, first }), playerName()), { view3d: pick.view3d, again: () => playLocal(), practice: () => playLocal(true) }); }
form.onsubmit = (e) => { e.preventDefault(); playLocal(); };
$('#create-room').onclick = () => online({ t: 'create', name: playerName(), config: makeConfig(pick) });
$('#join-room').onclick = () => {
  const room = form.room.value.trim().toUpperCase();
  if (room.length !== 5) return toast('Mã phòng có 5 ký tự');
  online({ t: 'join', room, name: playerName() });
};

let lobby = null; // the room you wait in; once the match starts it belongs to the match
function online(hello) {
  lobby?.close();
  const mine = lobby = onlineSession(form.server.value.trim(), hello, (room) => {
    if (room.started) { if (lobby === mine) match.start(mine, { view3d: pick.view3d }); return; }
    $('#room-code').textContent = room.room;
    $('#room-players').innerHTML = room.players.map((p) => `<li>${escapeHtml(p.name)}${p.id === room.host ? ' (chủ phòng)' : ''}</li>`).join('');
    const host = room.host === room.you;
    $('#start-room').hidden = !host; $('#wait-host').hidden = host;
    show('lobby');
  }, toast);
}
$('#start-room').onclick = () => lobby?.start();
$('#leave-lobby').onclick = () => { lobby?.close(); lobby = null; show('setup'); };

wear(avatar);
show('village');

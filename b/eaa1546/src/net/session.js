// A session is what the UI plays against. Local (bots in the browser) and online (test server)
// expose the same shape: { me, config, update(dt), state(), events(), move(mx, mz), place(cell?), close() }.
import { createGame, stepGame } from '../game/game.js';
import { snapshot } from './protocol.js';

export function localSession(config, name) {
  const me = 'me';
  const g = createGame(config, [{ id: me, name, team: 1 }]), moves = []; // several in one frame all count, in their order (let go of Ghì and pull)
  let input = {};
  return {
    me, config,
    update(dt) { while (moves.length) stepGame(g, 0, { [me]: { move: moves.shift() } }); stepGame(g, Math.min(dt, 0.1), { [me]: input }); input = { mx: input.mx, mz: input.mz }; },
    state: () => snapshot(g),
    events() { const e = g.events; g.events = []; return e; },
    move(mx, mz) { input.mx = mx; input.mz = mz; },
    place(cell) { if (cell === undefined) input.place = true; else input.cell = cell; },
    shove() { input.shove = true; },
    play(move) { moves.push(move); },
    close() {},
  };
}

// The server to play on, from the page's address: ?server=wss://host.
export const serverAsked = () => new URLSearchParams(location.search).get('server') || '';

// What a player reads for each thing that can go wrong with a server.
export const SAY = {
  'no-server': 'Không kết nối được máy chủ, xem lại địa chỉ máy chủ nhé', 'no-room': 'Không có phòng này, xem lại mã phòng nhé', full: 'Phòng đủ người rồi',
  started: 'Phòng này đã vào chơi rồi', 'room-error': 'Phòng này gặp lỗi nên phải đóng, tạo phòng khác nhé',
};

// The page draws what a server sends, and a link with ?server= lets anyone choose the server. Only names
// may be free text (the screens escape them); any other text has to look like an id.
const plain = (k, v) => (typeof v === 'string' && k !== 'name' && !/^[\w-]*$/.test(v) ? '' : v);

export function onlineSession(url, hello, onRoom, onError) {
  let ws; const fail = (code) => onError(SAY[code] || 'Máy chủ không hiểu, tải lại trang rồi thử lại nhé');
  try { ws = new WebSocket(url); } catch { fail('no-server'); return null; }
  let last = null, events = [], sentMove = '';
  const s = {
    me: null,
    room: null,
    get config() { return s.room.config; },
    update() {},
    state: () => last,
    events() { const e = events; events = []; return e; },
    move(mx, mz) {
      const key = `${mx.toFixed(2)},${mz.toFixed(2)}`;
      if (key !== sentMove) { sentMove = key; send({ t: 'input', mx, mz }); }
    },
    place(cell) { send(cell === undefined ? { t: 'input', mx: 0, mz: 0, place: true } : { t: 'place', cell }); sentMove = ''; },
    shove() { send({ t: 'input', mx: 0, mz: 0, shove: true }); sentMove = ''; },
    play(move) { send({ t: 'move', move }); },
    start: () => send({ t: 'start' }),
    close: () => ws.close(),
  };
  const send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
  ws.onopen = () => send(hello);
  ws.onerror = () => fail('no-server');
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data, plain);
    if (m.t === 'room') { s.me = m.you; s.room = m; onRoom(m); }
    if (m.t === 'state') { last = m.s ?? (last && { ...last, ...m.d }); events.push(...m.ev); } // { d } carries only what changed
    if (m.t === 'error') fail(m.msg);
  };
  return s;
}

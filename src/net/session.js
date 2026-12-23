// A session is what the UI plays against. Local (bots in the browser) and online (test server)
// expose the same shape: { me, config, update(dt), state(), events(), move(mx, mz), place(cell?), close() }.
import { createGame, stepGame } from '../game/game.js';
import { snapshot } from './protocol.js';

export function localSession(config, name) {
  const me = 'me';
  const g = createGame(config, [{ id: me, name, team: 1 }]);
  let input = {};
  return {
    me, config,
    update(dt) { stepGame(g, Math.min(dt, 0.1), { [me]: input }); input = { mx: input.mx, mz: input.mz }; },
    state: () => snapshot(g),
    events() { const e = g.events; g.events = []; return e; },
    move(mx, mz) { input.mx = mx; input.mz = mz; },
    place(cell) { if (cell === undefined) input.place = true; else input.cell = cell; },
    shove() { input.shove = true; },
    play(move) { input.move = move; },
    close() {},
  };
}

// Server URL: ?server=wss://host in the page address, else the local test server.
export const defaultServer = () => new URLSearchParams(location.search).get('server') || 'ws://localhost:8787';

// The page draws what a server sends, and a link with ?server= lets anyone choose the server. Only names and
// messages may be free text (the screens escape them); any other text has to look like an id.
const plain = (k, v) => (typeof v === 'string' && k !== 'name' && k !== 'msg' && !/^[\w-]*$/.test(v) ? '' : v);

export function onlineSession(url, hello, onRoom, onError) {
  const ws = new WebSocket(url);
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
  ws.onerror = () => onError('Không kết nối được máy chủ. Máy chủ thử đã chạy chưa?');
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data, plain);
    if (m.t === 'room') { s.me = m.you; s.room = m; onRoom(m); }
    if (m.t === 'state') { last = m.s ?? (last && { ...last, ...m.d }); events.push(...m.ev); } // { d } carries only what changed
    if (m.t === 'error') onError(m.msg);
  };
  return s;
}

// Test server: authoritative rooms over WebSocket. Run: npm run server  (PORT env, default 8787)
import { WebSocketServer } from 'ws';
import { snapshot, TICK_HZ } from '../src/net/protocol.js';
import { readMessage, MAX_BYTES } from './inbox.js';
import { newCode, createRoom, joinRoom, leaveRoom, startRoom, setInput, tickRoom } from './rooms.js';

// Bandwidth: numbers rounded to 3 places, and only the snapshot fields that changed since the last tick
// go out as { d } (clients merge them into their copy). A full { s } goes out every 2 s and whenever
// someone joins, so a client that missed a message catches up. Turn games send nothing while nobody moves.
const round = (_k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export function stateMessage(r, snap, ev) {
  const last = r.sent || {}, d = {}, now = {};
  let changed = 0;
  for (const [k, v] of Object.entries(snap)) { const j = JSON.stringify(v, round); now[k] = j; if (j !== last[k]) { d[k] = v; changed++; } }
  r.sent = now; r.full = (r.full ?? 0) - 1;
  if (r.full <= 0) { r.full = 2 * TICK_HZ; return JSON.stringify({ t: 'state', s: snap, ev }, round); }
  if (!changed && !ev.length) return null;
  return JSON.stringify({ t: 'state', d, ev }, round);
}

// What one player, or one address, may take from everybody else. Phones share addresses, so maxPerIp is generous.
export const LIMITS = {
  maxClients: 2500,  // about what one core carries (docs/LOADTEST.md)
  maxPerIp: 100,
  perSecond: 200,    // messages from one player; the game sends at most one a frame
  wrongCodes: 30,    // wrong room codes from one address in a minute
  behind: 1e6,       // bytes waiting for a player who has stopped reading
  beatMs: 15000,     // a player who misses a whole beat is gone; so is one who never took a seat
  origins: null,     // web pages that may connect, e.g. ['https://hoangvinh1601.github.io']; null = any. Apps send none.
  trustProxy: false, // the host puts a proxy in front: the player's address is the last one in X-Forwarded-For
};

export function startServer({ port = 8787, ...given } = {}) {
  const L = { ...LIMITS, ...given };
  const rooms = new Map(), ips = new Map(); // ips: address -> { open, wrong }
  const stats = { ticks: 0, tickMs: 0, maxTickMs: 0, sent: 0 };
  const ipOf = (req) => (L.trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
  const wss = new WebSocketServer({
    port, maxPayload: MAX_BYTES,
    verifyClient: ({ origin, req }) => wss.clients.size < L.maxClients && (ips.get(ipOf(req))?.open ?? 0) < L.maxPerIp && (!L.origins || !origin || L.origins.includes(origin)),
  });
  let nextId = 1;

  const send = (ws, msg) => {
    if (ws.readyState !== 1) return;
    if (ws.bufferedAmount > L.behind) return ws.terminate();
    ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); stats.sent++;
  };
  // A fault in one match ends that match, never the server.
  const drop = (r, e) => { console.error(`room ${r.code} (${r.config.game}):`, e); rooms.delete(r.code); for (const m of r.members) { send(m.ws, { t: 'error', msg: 'room-error' }); m.ws.close(1011); } };
  const roomInfo = (r) => ({ t: 'room', room: r.code, host: r.host, config: r.config, players: r.members.map(({ id, name }) => ({ id, name })), started: !!r.game });
  const broadcastRoom = (r) => { for (const m of r.members) send(m.ws, { ...roomInfo(r), you: m.id }); };

  wss.on('connection', (ws, req) => {
    const id = `p${nextId++}`, ip = ipOf(req), from = ips.get(ip) ?? { open: 0, wrong: 0 };
    ips.set(ip, from); from.open++;
    let room = null, left = L.perSecond, at = performance.now();
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {}); // a broken or oversized frame: ws closes the connection itself, but an unheard error would end the server
    ws.on('message', (raw) => {
      const now = performance.now();
      left = Math.min(L.perSecond, left + ((now - at) / 1000) * L.perSecond) - 1; at = now;
      if (left < -5 * L.perSecond) return ws.terminate();
      if (left < 0) return;
      const msg = readMessage(raw);
      if (!msg) return send(ws, { t: 'error', msg: 'bad-message' });
      if (msg.t === 'create' && !room) {
        room = createRoom(newCode(rooms), { id, name: msg.name, ws }, msg.config);
        rooms.set(room.code, room); ws.seated = true;
        return broadcastRoom(room);
      }
      if (msg.t === 'join' && !room) {
        const r = rooms.get(msg.room);
        if (!r && ++from.wrong > L.wrongCodes) return ws.terminate();
        const err = r ? joinRoom(r, { id, name: msg.name, ws }) : 'no-room';
        if (err) return send(ws, { t: 'error', msg: err });
        room = r; room.full = 0; ws.seated = true; // the newcomer needs a full snapshot next tick
        return broadcastRoom(room);
      }
      if (!room) return;
      if (msg.t === 'start') {
        if (room.host !== id || room.game) return;
        try { startRoom(room); } catch (e) { return drop(room, e); }
        return broadcastRoom(room);
      }
      if (room.game) setInput(room, id, msg);
    });
    ws.on('close', () => {
      from.open--;
      if (!room) return;
      leaveRoom(room, id);
      if (!room.members.length) rooms.delete(room.code); else broadcastRoom(room);
    });
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive || (!ws.seated && ws.waited)) { ws.terminate(); continue; }
      ws.alive = false; ws.waited = true; ws.ping();
    }
  }, L.beatMs);
  const minute = setInterval(() => { for (const [ip, f] of ips) { f.wrong = 0; if (!f.open) ips.delete(ip); } }, 60000);

  const dt = 1 / TICK_HZ;
  const timer = setInterval(() => {
    const t0 = performance.now();
    for (const r of rooms.values()) {
      if (!r.game) continue;
      let msg;
      try { const ev = tickRoom(r, dt); msg = stateMessage(r, snapshot(r.game), ev); } catch (e) { drop(r, e); continue; } // serialised once per room; null when nothing changed
      if (msg) for (const m of r.members) send(m.ws, msg);
    }
    const ms = performance.now() - t0;
    stats.ticks++; stats.tickMs += ms; stats.maxTickMs = Math.max(stats.maxTickMs, ms);
  }, 1000 / TICK_HZ);

  return {
    wss, rooms, stats,
    ready: new Promise((res) => wss.on('listening', res)),
    port: () => wss.address().port,
    close: () => new Promise((res) => { clearInterval(timer); clearInterval(beat); clearInterval(minute); for (const c of wss.clients) c.terminate(); wss.close(res); }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { PORT, MAX_PER_IP, ORIGINS, TRUST_PROXY } = process.env;
  const srv = startServer({ port: +PORT || 8787, maxPerIp: +MAX_PER_IP || LIMITS.maxPerIp, origins: ORIGINS ? ORIGINS.split(',') : null, trustProxy: TRUST_PROXY === '1' });
  srv.ready.then(() => console.log(`Làng Ta test server on ws://localhost:${srv.port()}`));
  if (process.env.LOADSTATS) { // for tools/loadtest.js: one JSON line of tick cost, memory and CPU every 5 s
    let cpu = process.cpuUsage(), at = performance.now();
    setInterval(() => {
      const c = process.cpuUsage(cpu), now = performance.now(), s = srv.stats;
      console.log(JSON.stringify({ ticks: s.ticks, tickMs: +s.tickMs.toFixed(1), maxTickMs: +s.maxTickMs.toFixed(1), rooms: srv.rooms.size, rssMB: Math.round(process.memoryUsage().rss / 1e6), cpuPct: Math.round(((c.user + c.system) / 1000 / (now - at)) * 100) }));
      s.ticks = 0; s.tickMs = 0; s.maxTickMs = 0; cpu = process.cpuUsage(); at = now;
    }, 5000);
  }
}

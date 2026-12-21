// Test server: authoritative rooms over WebSocket. Run: npm run server  (PORT env, default 8787)
import { WebSocketServer } from 'ws';
import { snapshot, TICK_HZ } from '../src/net/protocol.js';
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

export function startServer({ port = 8787 } = {}) {
  const rooms = new Map();
  const stats = { ticks: 0, tickMs: 0, maxTickMs: 0, sent: 0 };
  const wss = new WebSocketServer({ port });
  let nextId = 1;

  const send = (ws, msg) => { if (ws.readyState === 1) { ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); stats.sent++; } };
  const roomInfo = (r) => ({ t: 'room', room: r.code, host: r.host, config: r.config, players: r.members.map(({ id, name }) => ({ id, name })), started: !!r.game });
  const broadcastRoom = (r) => { for (const m of r.members) send(m.ws, { ...roomInfo(r), you: m.id }); };

  wss.on('connection', (ws) => {
    const id = `p${nextId++}`;
    let room = null;
    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return send(ws, { t: 'error', msg: 'bad-json' }); }
      const name = String(msg.name || 'Khách').slice(0, 16);
      if (msg.t === 'create' && !room) {
        try { room = createRoom(newCode(rooms), { id, name, ws }, msg.config); } catch (e) { return send(ws, { t: 'error', msg: e.message }); }
        rooms.set(room.code, room);
        return broadcastRoom(room);
      }
      if (msg.t === 'join' && !room) {
        const r = rooms.get(String(msg.room || '').toUpperCase());
        const err = r ? joinRoom(r, { id, name, ws }) : 'no-room';
        if (err) return send(ws, { t: 'error', msg: err });
        room = r; room.full = 0; // the newcomer needs a full snapshot next tick
        return broadcastRoom(room);
      }
      if (!room) return;
      if (msg.t === 'start' && room.host === id && !room.game) { startRoom(room); return broadcastRoom(room); }
      if (room.game) setInput(room, id, msg);
    });
    ws.on('close', () => {
      if (!room) return;
      leaveRoom(room, id);
      if (!room.members.length) rooms.delete(room.code); else broadcastRoom(room);
    });
  });

  const dt = 1 / TICK_HZ;
  const timer = setInterval(() => {
    const t0 = performance.now();
    for (const r of rooms.values()) {
      if (!r.game) continue;
      const ev = tickRoom(r, dt);
      const msg = stateMessage(r, snapshot(r.game), ev); // serialised once per room; null when nothing changed
      if (msg) for (const m of r.members) send(m.ws, msg);
    }
    const ms = performance.now() - t0;
    stats.ticks++; stats.tickMs += ms; stats.maxTickMs = Math.max(stats.maxTickMs, ms);
  }, 1000 / TICK_HZ);

  return {
    wss, rooms, stats,
    ready: new Promise((res) => wss.on('listening', res)),
    port: () => wss.address().port,
    close: () => new Promise((res) => { clearInterval(timer); for (const c of wss.clients) c.terminate(); wss.close(res); }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const srv = startServer({ port: +process.env.PORT || 8787 });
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

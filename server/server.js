// Test server: authoritative rooms over WebSocket. Run: npm run server  (PORT env, default 8787)
import { WebSocketServer } from 'ws';
import { snapshot, TICK_HZ } from '../src/net/protocol.js';
import { newCode, createRoom, joinRoom, leaveRoom, startRoom, setInput, tickRoom } from './rooms.js';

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
        room = r;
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
      const msg = JSON.stringify({ t: 'state', s: snapshot(r.game), ev }); // serialise once per room
      for (const m of r.members) send(m.ws, msg);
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
}

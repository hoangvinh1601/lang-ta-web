// Load test: many simulated players in many rooms against an in-process server.
// Usage: npm run loadtest -- [players=400] [teamSize=4] [seconds=20]
import { startServer } from '../server/server.js';

const [players = 400, teamSize = 4, seconds = 20] = process.argv.slice(2).map(Number);
const perRoom = teamSize * 2;
const srv = startServer({ port: 0 });
await srv.ready;
const url = `ws://localhost:${srv.port()}`;
let received = 0, errors = 0;
const sockets = [];

function connect() {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    ws.onopen = () => resolve(ws);
    ws.onerror = () => { errors++; resolve(null); };
    ws.onmessage = (e) => { received++; ws.last = JSON.parse(e.data); if (ws.last.t === 'room') ws.room = ws.last.room; };
    sockets.push(ws);
  });
}

const t0 = performance.now();
for (let r = 0; r * perRoom < players; r++) {
  const host = await connect();
  host.send(JSON.stringify({ t: 'create', name: `H${r}`, config: { style: teamSize > 1 ? 'team' : 'duel', teamSize } }));
  while (!host.room) await new Promise((res) => setTimeout(res, 5));
  for (let k = 1; k < perRoom && r * perRoom + k < players; k++) {
    const ws = await connect();
    ws?.send(JSON.stringify({ t: 'join', room: host.room, name: `P${r}-${k}` }));
  }
  await new Promise((res) => setTimeout(res, 20));
  host.send(JSON.stringify({ t: 'start' }));
}
console.log(`${sockets.length} players in ${srv.rooms.size} rooms connected in ${Math.round(performance.now() - t0)} ms`);

srv.stats.ticks = 0; srv.stats.tickMs = 0; srv.stats.maxTickMs = 0; received = 0;
const moves = setInterval(() => {
  for (const ws of sockets) if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'input', mx: Math.random() * 2 - 1, mz: Math.random() * 2 - 1, place: Math.random() < 0.1 }));
}, 100);
await new Promise((res) => setTimeout(res, seconds * 1000));
clearInterval(moves);

const s = srv.stats, mem = process.memoryUsage().rss / 1e6;
console.log(JSON.stringify({
  players: sockets.length, rooms: srv.rooms.size, seconds,
  ticksPerSec: +(s.ticks / seconds).toFixed(1), avgTickMs: +(s.tickMs / s.ticks).toFixed(2), maxTickMs: +s.maxTickMs.toFixed(2),
  msgsReceivedPerSec: Math.round(received / seconds), errors, rssMB: Math.round(mem),
}, null, 1));
for (const ws of sockets) ws?.close();
await srv.close();

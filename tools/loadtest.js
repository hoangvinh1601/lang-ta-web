// Load test: N simulated players in head-to-head rooms of every online game, against the real server
// running in its own process (so the clients' work doesn't count against it).
// Usage: npm run loadtest -- [players=1000] [seconds=40] [trouble=0]
// trouble: that many percent of the players lose their line, come back, and send messages no game would send. The figures
// are those of everyone else, who must not notice.
// Each bot plays like a person: walks and places in Caro arenas, pulls on the "Dô ta" beat in Kéo co
// (digs in when tired, answers mini games), jumps the rope, throws the còn, sows in Ô ăn quan.
// Prints server tick cost, messages, round-trip time (move -> the state that shows it), memory, errors,
// and how many matches finished with a result. Writes docs/loadtest-<players>.json.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import WebSocket from 'ws';
import { RULES } from '../src/game/turn-game.js';

const [PLAYERS = 1000, SECONDS = 40, TROUBLE = 0] = isMainThread ? process.argv.slice(2).map(Number) : [workerData.players, workerData.seconds, workerData.trouble];
const WORKERS = Math.max(2, Math.min(8, availableParallelism() - 1)); // clients spread over threads so they keep up
// Room mix: [game, style, teamSize, share of players]
const MIX = [['caro', 'team', 4, 0.25], ['keo-co', 'team', 4, 0.25], ['keo-co', 'duel', 1, 0.1], ['nhay-day', 'team', 3, 0.15], ['nem-con', 'team', 2, 0.1], ['o-an-quan', 'duel', 1, 0.1], ['co-ganh', 'duel', 1, 0.05]];
if (isMainThread) await main();
else await clientsRun();

async function main() {
  const PORT = 18000 + Math.floor(Math.random() * 1000);
  const server = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT: String(PORT), LOADSTATS: '1', MAX_PER_IP: '1e5' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const serverStats = [];
  server.stdout.on('data', (d) => { for (const line of String(d).split('\n')) if (line.startsWith('{')) serverStats.push(JSON.parse(line)); });
  await new Promise((res) => server.stdout.once('data', res));
  const t0 = performance.now();
  let seated = 0, startAt = 0; const workers = [];
  const parts = await Promise.all(Array.from({ length: WORKERS }, (_, i) => new Promise((res) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { players: Math.round(PLAYERS / WORKERS), seconds: SECONDS, trouble: TROUBLE, port: PORT, id: i } });
    w.on('message', (m) => {
      if (m.seated) { if (++seated === WORKERS) { startAt = performance.now(); serverStats.length = 0; console.log(`seated in ${Math.round(startAt - t0)} ms, playing ${SECONDS} s`); for (const x of workers) x.postMessage('go'); } }
      else res(m);
    });
    workers.push(w);
  })));
  const lat = parts.flatMap((p) => p.lat).sort((a, b) => a - b);
  const pct = (p) => Math.round(lat[Math.min(lat.length - 1, Math.floor(lat.length * p))] || 0);
  const ticks = serverStats.reduce((a, s) => a + s.ticks, 0), tickMs = serverStats.reduce((a, s) => a + s.tickMs, 0), span = serverStats.length * 5;
  const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
  const rooms = {}, finished = {};
  for (const p of parts) {
    for (const [k, v] of Object.entries(p.rooms)) rooms[k] = (rooms[k] || 0) + v;
    for (const [k, v] of Object.entries(p.finished)) { const f = (finished[k] ??= { rooms: 0, decided: 0 }); f.rooms += v.rooms; f.decided += v.decided; }
  }
  const report = {
    players: sum('players'), clientThreads: WORKERS, rooms, seconds: SECONDS, seatMs: Math.round(startAt - t0),
    server: { ticksPerSec: +(ticks / Math.max(1, span)).toFixed(1), targetTicksPerSec: 20, avgTickMs: +(tickMs / Math.max(1, ticks)).toFixed(2), maxTickMs: Math.max(0, ...serverStats.map((s) => s.maxTickMs)), rssMB: Math.max(0, ...serverStats.map((s) => s.rssMB)), cpuPct: Math.max(0, ...serverStats.map((s) => s.cpuPct)) },
    roundTripMs: { samples: lat.length, p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: Math.round(lat.at(-1) || 0) },
    roundTripP95ByGame: Object.fromEntries([...new Set(parts.flatMap((p) => Object.keys(p.byGame)))].map((g) => { const l = parts.flatMap((p) => p.byGame[g] || []).sort((a, b) => a - b); return [g, Math.round(l[Math.floor(l.length * 0.95)] || 0)]; })),
    downMsgsPerSec: Math.round(sum('received') / SECONDS), downKBps: Math.round(sum('bytes') / SECONDS / 1024), errors: sum('errors'), closedEarly: sum('closedEarly'), pullsNotCounted: sum('uncounted'),
    trouble: TROUBLE ? { players: sum('troublemakers'), droppedLines: sum('drops'), cameBack: sum('back'), badMessages: sum('bad'), serverStillUp: server.exitCode === null } : undefined,
    finished,
  };
  console.log(JSON.stringify(report, null, 1));
  writeFileSync(`docs/loadtest-${PLAYERS}.json`, JSON.stringify(report, null, 1) + '\n');
  const failed = report.errors || report.closedEarly || report.pullsNotCounted > lat.length / 100 || server.exitCode !== null;
  server.kill();
  process.exit(failed ? 1 : 0);
}


async function clientsRun() {
const url = `ws://localhost:${workerData.port}`;
const clients = [];
const lat = [];
let received = 0, bytes = 0, errors = 0, closedEarly = 0, uncounted = 0, drops = 0, back = 0, bad = 0, troublemakers = 0;
const byGame = {};
const results = {};

function connect(game) {
  return new Promise((resolve) => {
    const ws = new WebSocket(url), c = { ws, game, me: null, room: null, last: null, pending: null };
    ws.onopen = () => resolve(c);
    ws.onerror = () => { if (!c.trouble) errors++; resolve(null); };
    ws.onclose = () => { if (c.trouble && !c.done) comeBack(c); else if (!c.done) closedEarly++; };
    ws.onmessage = (e) => {
      received++; bytes += e.data.length;
      const m = JSON.parse(e.data);
      if (m.t === 'room') { c.room = m.room; c.me = m.you; }
      if (m.t === 'error' && !c.trouble && !c.done) errors++;
      if (m.t === 'state') {
        c.last = m.s ?? (c.last && { ...c.last, ...m.d }); if (!c.last) return;
        if (c.pending && c.pending.check(c.last)) { const ms = performance.now() - c.pending.at; if (!c.trouble) { lat.push(ms); (byGame[c.game] ??= []).push(ms); } c.pending = null; }
        if (c.last.over && !c.counted && c.me === c.host) { c.counted = true; const r = (results[c.game] ??= { rooms: 0, decided: 0 }); r.rooms++; if (c.last.winner) r.decided++; }
      }
    };
    clients.push(c);
  });
}

const send = (c, msg) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(msg)); };

// ---------- Players who make trouble ----------
const deep = '['.repeat(900) + ']'.repeat(900);
const BAD = ['', 'x', '{', 'null', '[]', '7', deep, '{"t":"move"}', '{"t":"move","move":{"pit":1e999,"dir":"a"}}', '{"t":"move","move":{"__proto__":{"tap":true}}}', '{"t":"place","cell":-1}', '{"t":"place","cell":99999}',
  '{"t":"input","mx":1e999,"mz":null,"place":"yes"}', '{"t":"create","name":{},"config":{"game":"constructor","teamSize":1e999,"boardSize":-5}}', '{"t":"join","room":["A"]}', '{"t":"start","t2":1}', Buffer.from([0, 255, 254, 1]), 'y'.repeat(5000)];
function misbehave(c) {
  const roll = Math.random();
  if (roll < 0.03) { drops++; c.ws.terminate(); } // the line goes dead without a goodbye
  else if (roll < 0.04) for (let k = 0; k < 400; k++) { bad++; c.ws.send('{"t":"input","mx":1,"mz":0}'); } // a flood
  else if (roll < 0.3) { bad++; c.ws.send(BAD[Math.floor(Math.random() * BAD.length)]); }
}
// Back after a moment: the old room first (its match has gone on without them), then a room of their own.
async function comeBack(c) {
  clients.splice(clients.indexOf(c), 1);
  await new Promise((r) => setTimeout(r, 200 + Math.random() * 1500));
  const n = await connect(c.game); if (!n) return;
  n.config = c.config; n.done = true; back++; // no trouble until seated again
  send(n, { t: 'join', room: c.room, name: 'Trở lại' }); await new Promise((r) => setTimeout(r, 200));
  if (!n.room) { send(n, { t: 'create', name: 'Trở lại', config: c.config }); await new Promise((r) => setTimeout(r, 200)); }
  send(n, { t: 'start' }); n.trouble = true; n.done = false;
}

// One move per bot, chosen from the last state it saw; some moves are timed for the round-trip check.
function act(c, now) {
  const s = c.last; if (!s || s.over) return;
  if (c.game === 'caro') { send(c, { t: 'input', mx: Math.sin(now / 900 + clients.indexOf(c)), mz: Math.cos(now / 1100), place: Math.random() < 0.15 }); return; }
  if (c.game === 'keo-co') {
    const me = s.s.p?.[c.me]; if (!me) return;
    if (me.mini && !c.miniAt) c.miniAt = now + 3000 + Math.random() * 5000;
    if (me.mini && now > c.miniAt) { send(c, { t: 'move', move: { mini: Math.random() < 0.7 } }); c.miniAt = 0; return; }
    if (me.stam < 0.25 && !me.brace) return send(c, { t: 'move', move: { brace: true } });
    if (me.brace && me.stam > 0.7) return send(c, { t: 'move', move: { brace: false } });
    const ph = s.s.beat % 1;
    if (ph > 0.93 && c.beat !== Math.round(s.s.beat)) { // pull just before the beat lands
      c.beat = Math.round(s.s.beat);
      const before = me.hitAt || 0;
      send(c, { t: 'move', move: { tap: true } });
      if (c.pending) { if (!c.trouble) uncounted++; c.pending = null; } // the pull a beat ago was one the rules do not count (a card had just come up): it has no answer, and this one's is not its answer
      if (!me.mini && !me.brace && !(me.slip > 0) && me.stam >= 0.1) c.pending = { at: now, check: (n) => (n.s.p?.[c.me]?.hitAt || 0) !== before };
    }
    return;
  }
  if (c.game === 'nhay-day') { const k = s.s.phase % 1; if (k > 0.78 && k < 0.84 && Math.random() < 0.9) send(c, { t: 'move', move: { tap: true } }); return; }
  if (c.game === 'nem-con') {
    if (s.current === c.me && !s.s.ball && Math.random() < 0.2) { const n = s.s.throws.length; send(c, { t: 'move', move: { power: 0.55 + (Math.random() - 0.5) * 0.2 } }); if (!c.pending) c.pending = { at: now, check: (x) => x.s.throws.length !== n }; }
    return;
  }
  if (RULES[c.game] && s.current === c.me && c.moveNo !== s.moveNo) {
    const legal = RULES[c.game].legal(s.s, s.turn); if (!legal.length) return;
    c.moveNo = s.moveNo; const n = s.moveNo;
    send(c, { t: 'move', move: legal[Math.floor(Math.random() * legal.length)] });
    if (!c.pending) c.pending = { at: now, check: (x) => x.moveNo !== n };
  }
}

const t0 = performance.now();
const roomCount = {};
for (const [game, style, teamSize, share] of MIX) {
  const per = teamSize * 2, want = Math.round(PLAYERS * share), key = `${game} ${style === 'team' ? `${teamSize}v${teamSize}` : '1v1'}`;
  for (let n = 0; n < want; n += per) {
    const host = await connect(game); if (!host) continue;
    const config = { game, style, teamSize, pk: style === 'team' ? 'team' : 'solo', level: 2 };
    send(host, { t: 'create', name: 'Host', config });
    while (!host.room) await new Promise((r) => setTimeout(r, 2));
    host.host = host.me;
    const joins = [];
    for (let k = 1; k < per && n + k < want; k++) joins.push(connect(game).then((c) => { if (c) { c.host = host.me; c.config = config; if (Math.random() * 100 < TROUBLE * per / (per - 1)) { c.trouble = true; troublemakers++; } send(c, { t: 'join', room: host.room, name: `P${k}` }); } }));
    await Promise.all(joins);
    await new Promise((r) => setTimeout(r, 30));
    send(host, { t: 'start' });
    roomCount[key] = (roomCount[key] || 0) + 1;
  }
}
parentPort.postMessage({ seated: true });
await new Promise((r) => parentPort.once('message', r));
for (const k of Object.keys(results)) delete results[k];
const loop = setInterval(() => { const now = performance.now(); for (const c of [...clients]) { if (c.trouble && c.ws.readyState === 1) misbehave(c); act(c, now); } }, 50);
received = 0; bytes = 0; lat.length = 0; for (const k of Object.keys(byGame)) delete byGame[k];
await new Promise((r) => setTimeout(r, SECONDS * 1000));
clearInterval(loop);
parentPort.postMessage({ uncounted, drops, back, bad, troublemakers, players: clients.length, rooms: roomCount, lat, byGame, received, bytes, errors, closedEarly, finished: results });
for (const c of clients) { c.done = true; c.ws.close(); }
}

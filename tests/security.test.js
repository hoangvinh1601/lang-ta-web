// Attacks on our own server, each of which once worked, and a server that lies to the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { connect } from 'node:net';
import { readFileSync } from 'node:fs';
import { startServer } from '../server/server.js';
import { onlineSession } from '../src/net/session.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f) => { for (let i = 0; i < 150; i++) { const v = f(); if (v) return v; await wait(20); } throw new Error(`never happened: ${f}`); };
async function player(srv) {
  const ws = new WebSocket(`ws://localhost:${srv.port()}`), box = [], c = { ws, box, closed: false };
  ws.onmessage = (e) => box.push(JSON.parse(e.data));
  ws.onclose = () => { c.closed = true; };
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('refused')); });
  c.send = (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  c.last = (t) => box.filter((m) => m.t === t).at(-1);
  c.state = () => Object.assign({}, ...box.filter((m) => m.t === 'state').map((m) => m.s ?? m.d));
  return c;
}
const on = (name, limits, f) => test(name, async () => { const srv = startServer({ port: 0, ...limits }); await srv.ready; try { await f(srv); } finally { await srv.close(); } });
async function room(srv, config, names) { // a started match of these people
  const all = [];
  for (const name of names) {
    const p = await player(srv); all.push(p);
    p.send(all.length === 1 ? { t: 'create', name, config } : { t: 'join', name, room: all[0].last('room').room });
    await until(() => p.last('room'));
  }
  all[0].send({ t: 'start' }); await until(() => all.every((p) => p.last('state')));
  return all;
}

on('no message can stop the server', {}, async (srv) => {
  const odd = '{"valueOf":1,"toString":1}';
  const lines = ['null', '7', '"x"', '[]', '{', `{"t":"create","name":${odd}}`, `{"t":"join","room":${odd}}`, '{"t":"create","config":null}',
    '{"t":"create","config":{"game":"constructor","style":"toString","pk":"valueOf"}}', '{"t":"start"}',
    `{"t":"input","mx":${odd},"mz":${odd}}`, `{"t":"place","cell":${odd}}`, `{"t":"move","move":{"power":${odd}}}`, '{"t":"move","move":[null]}', '{"t":"move","move":null}'];
  for (const game of ['', 'nem-con', 'keo-co', 'co-ganh']) {
    const p = await player(srv);
    if (game) { p.send({ t: 'create', config: { game } }); p.send({ t: 'start' }); }
    for (const l of lines) p.send(l);
    await wait(120);
  }
  assert.ok(await player(srv), 'still open for the next player');
});

on('a broken frame or a huge message closes that player only', {}, async (srv) => {
  const c = connect(srv.port(), 'localhost'); c.on('error', () => {});
  c.write('GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n');
  await wait(100); c.write(Buffer.from([0xff, 0xff, 1, 2, 3, 4]));
  const p = await player(srv); p.send({ t: 'create', name: 'x'.repeat(5000) });
  await until(() => p.closed);
  assert.equal(p.box.length, 0);
  await player(srv);
});

on('an endless number cannot make everyone vanish from the yard', {}, async (srv) => {
  const [a, b] = await room(srv, { style: 'team', teamSize: 2 }, ['An', 'Bình']);
  b.send('{"t":"input","mx":1e999,"mz":0}'); await wait(200);
  assert.ok(a.state().players.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z)));
});

on('when a player leaves on their turn the computer plays on', {}, async (srv) => {
  const [a, b] = await room(srv, { game: 'co-ganh' }, ['An', 'Bình']);
  a.ws.close();
  await until(() => b.state().moveNo > 0);
});

on('only the host starts the match, and a move against the rules changes nothing', {}, async (srv) => {
  const a = await player(srv), b = await player(srv);
  a.send({ t: 'create', name: 'An', config: { game: 'co-ganh' } }); await until(() => a.last('room'));
  b.send({ t: 'join', name: 'Bình', room: a.last('room').room }); await until(() => b.last('room'));
  b.send({ t: 'start' }); await wait(150); assert.equal(a.last('room').started, false);
  a.send({ t: 'start' }); await until(() => a.last('state'));
  for (const move of [{ from: 0, to: 24 }, { from: 0, to: 0 }, {}, { from: 'x' }]) a.send({ t: 'move', move });
  await wait(150); assert.equal(a.state().moveNo, 0);
});

on('names are plain, short and different from each other', {}, async (srv) => {
  const [a] = await room(srv, { style: 'team', teamSize: 3 }, ['An', 'an', 'Bà\u202e(chủ phòng) <b>', '\u200b', 'Nguyễn Thị Ánh Tuyết Mai']);
  assert.deepEqual(a.last('room').players.map((p) => p.name), ['An', 'an 2', 'Bàchủ phòng b', 'Khách', 'Nguyễn Thị Ánh T']);
});

on('one address cannot take every seat, and a stranger page is refused', { maxPerIp: 3, origins: ['https://game.example'] }, async (srv) => {
  for (let i = 0; i < 3; i++) await player(srv);
  await assert.rejects(player(srv));
  const status = (origin) => new Promise((res) => { const c = connect(srv.port(), 'localhost'); c.once('data', (d) => { res(+String(d).split(' ')[1]); c.destroy(); }); c.write(`GET / HTTP/1.1\r\nHost: x\r\nOrigin: ${origin}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`); });
  for (const c of srv.wss.clients) c.terminate();
  await until(() => !srv.wss.clients.size);
  assert.equal(await status('https://evil.example'), 401);
  assert.equal(await status('https://game.example'), 101);
});

on('guessing room codes and flooding both end the connection', {}, async (srv) => {
  const g = await player(srv);
  for (let i = 0; i < 60; i++) g.send({ t: 'join', room: 'AAAAA' });
  await until(() => g.closed);
  assert.ok(g.box.length <= 30);
  const f = await player(srv); f.send({ t: 'create' });
  for (let i = 0; i < 3000 && !f.closed; i++) f.send({ t: 'input', mx: 1, mz: 0 });
  await until(() => f.closed);
});

on('an honest player at full speed loses nothing', {}, async (srv) => {
  const p = await player(srv); p.send({ t: 'create' });
  for (let i = 0; i < 90; i++) { p.send({ t: 'input', mx: Math.sin(i), mz: 0 }); await wait(8); }
  assert.equal(p.closed, false);
});

on('someone who never takes a seat is let go', { beatMs: 60 }, async (srv) => {
  const idle = await player(srv), p = await player(srv); p.send({ t: 'create' });
  await until(() => idle.closed); await wait(200);
  assert.equal(p.closed, false);
});

test('a lying server cannot put code on the page', () => {
  let ws; const real = globalThis.WebSocket;
  globalThis.WebSocket = class { constructor() { ws = this; } };
  try {
    const s = onlineSession('wss://evil.example', {}, () => {}, () => {}), bad = '<img src=x onerror=alert(1)>';
    ws.onmessage({ data: JSON.stringify({ t: 'state', ev: [], s: { game: 'nhay-day', s: { jumps: bad }, players: [{ id: 'p1', name: 'Bé Na', points: bad, carry: 'non-la' }] } }) });
    const { s: inner, players: [p] } = s.state();
    assert.equal(inner.jumps, ''); assert.equal(p.points, '');
    assert.deepEqual([p.id, p.name, p.carry], ['p1', 'Bé Na', 'non-la']);
  } finally { globalThis.WebSocket = real; }
});

test('a broken save does not stop the page from starting', async () => {
  const save = { 'langta.settings': '{"music":', 'langta.music': 'abc' };
  Object.assign(globalThis, {
    localStorage: { getItem: (k) => save[k] ?? null, setItem() {} }, document: { querySelector: () => null }, addEventListener() {},
    Audio: class { set volume(v) { if (!(v >= 0 && v <= 1)) throw new TypeError('volume'); } },
  });
  const { settings } = await import('../src/ui/settings.js?broken'), { trackLabel } = await import('../src/ui/sound.js');
  assert.deepEqual(settings, { music: 0.35, sfx: 0.5, quality: 'cao' });
  assert.equal(trackLabel(), 'Nhạc: Sáo trúc');
  save['langta.settings'] = '{"music":"to","sfx":9,"quality":"<b>"}';
  assert.deepEqual((await import('../src/ui/settings.js?odd')).settings, { music: 0.35, sfx: 0.5, quality: 'cao' });
  save['langta.settings'] = '{"music":0,"sfx":1,"quality":"thap"}';
  assert.deepEqual((await import('../src/ui/settings.js?good')).settings, { music: 0, sfx: 1, quality: 'thap' });
});

// The page may only run its own files. Changed the importmap? Put the new hash printed here into index.html.
test('the page runs no script but ours', () => {
  const html = readFileSync('index.html', 'utf8'), csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] ?? '';
  const script = csp.split(';').map((x) => x.trim()).find((x) => x.startsWith('script-src ')) ?? '';
  assert.ok(script && !/unsafe|\*|:\/\//.test(script), 'only our own files');
  for (const [, body] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([^]*?)<\/script>/g)) assert.ok(script.includes(`'sha256-${createHash('sha256').update(body).digest('base64')}'`), `missing 'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  assert.ok(!/\son\w+=/.test(html), 'no inline handlers');
});

test('three.js here is the package as published, byte for byte', () => {
  for (const [ours, theirs] of [['three.module.min.js', 'build/three.module.min.js'], ['LICENSE', 'LICENSE'], ...['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js'].map((f) => [f, `examples/jsm/${f}`])])
    assert.ok(readFileSync(`vendor/three/${ours}`).equals(readFileSync(`node_modules/three/${theirs}`)), ours);
});

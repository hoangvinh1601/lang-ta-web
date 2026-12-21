import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../server/server.js';

function client(port) {
  const ws = new WebSocket(`ws://localhost:${port}`);
  const inbox = [];
  ws.onmessage = (e) => inbox.push(JSON.parse(e.data));
  const next = async (t, pred = () => true) => {
    for (let i = 0; i < 200; i++) {
      const k = inbox.findIndex((m) => m.t === t && pred(m));
      if (k >= 0) return inbox.splice(k, 1)[0];
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`no ${t}`);
  };
  return { ws, next, send: (m) => ws.send(JSON.stringify(m)), open: new Promise((r) => (ws.onopen = r)) };
}

test('two friends join a 2v2 room, bots fill the rest, state streams to both', async () => {
  const srv = startServer({ port: 0 });
  await srv.ready;
  const a = client(srv.port()), b = client(srv.port());
  await Promise.all([a.open, b.open]);
  a.send({ t: 'create', name: 'An', config: { style: 'team', teamSize: 2 } });
  const room = await a.next('room');
  b.send({ t: 'join', room: room.room, name: 'Bình' });
  await b.next('room');
  a.send({ t: 'start' });
  const s = (await b.next('state')).s;
  assert.equal(s.players.length, 4);
  assert.equal(s.players.filter((p) => p.bot).length, 2);
  b.send({ t: 'join', room: 'ZZZZZ', name: 'x' });
  a.send({ t: 'input', mx: 1, mz: 0 });
  const later = (await a.next('state', (m) => (m.s ?? m.d).players?.[0].x > s.players[0].x)); // a change arrives as { d }: only what moved
  const lp = (later.s ?? later.d).players;
  assert.ok(lp[0].x > s.players[0].x, 'host moved');
  a.ws.close(); b.ws.close();
  await srv.close();
});

test('state goes out as changes only: turn games stay quiet until someone moves, a full copy every 2 s', async () => {
  const { stateMessage } = await import('../server/server.js');
  const r = {};
  const first = JSON.parse(stateMessage(r, { a: 1, b: [1, 2] }, []));
  assert.ok(first.s);
  assert.equal(stateMessage(r, { a: 1, b: [1, 2] }, []), null);
  assert.deepEqual(JSON.parse(stateMessage(r, { a: 1.23456, b: [1, 2] }, [])).d, { a: 1.235 });
  let full = 0;
  for (let i = 0; i < 45; i++) if (JSON.parse(stateMessage(r, { a: i, b: [1, 2] }, [])).s) full++;
  assert.equal(full, 1);
});

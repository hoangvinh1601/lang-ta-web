// The rules exist twice, in JavaScript here and in GDScript in lang-ta-godot. This plays short scenes with the rules
// here and writes down what came of them; both repos keep the file, and the Godot tests must get the same answers.
// After a change of rules:  node tools/rule-cases.mjs ../lang-ta-godot/tests/same_as_web.json
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { emptyBoard, winLine, worth } from '../src/core/caro.js';
import { makeConfig } from '../src/core/modes.js';
import { makeRng } from '../src/core/rng.js';
import { createArena, stepArena } from '../src/game/arena.js';
import { createActionGame, stepActionGame, ACTION } from '../src/game/action-game.js';
import { createMini, placePiece, stepMini, tapKnot, MINI } from '../src/game/minis.js';
import * as OAQ from '../src/games/o-an-quan.js';
import * as GANH from '../src/games/co-ganh.js';
import * as LIFE from '../src/game/life.js';
import * as JOBS from '../src/game/jobs.js';
import { SPOTS } from '../src/game/village.js';
import { verdict } from '../src/game/verdict.js';
import { dailyGoals, progress } from '../src/game/daily.js';

const round = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x)));
const spot = (id) => SPOTS.find((s) => s.id === id);

function caro() {
  return [1, 2, 3, 4].map((seed) => {
    const n = 11, rand = makeRng(seed), board = emptyBoard(n);
    for (let k = 0; k < 24 + seed * 6; k++) board[Math.floor(rand() * n * n)] = (k % 2) + 1;
    for (let k = 0; k < 5 && seed > 2; k++) board[(3 + k) * n + (seed === 3 ? 3 + k : 9 - k)] = 2; // a line on each diagonal
    return { n, board: board.join(''), worth: board.map((v, i) => (v ? 0 : worth(board, n, i, 1))), lines: board.map((v, i) => winLine(board, n, i)?.length ?? 0) };
  });
}

// People and things put down by hand, the computer players switched off, then the same steps in both builds.
const ARENA = [
  { about: 'two people on one spot are pushed apart', bodies: { a: [5, 5], b: [5.3, 5.2] }, steps: 1 },
  { about: 'the other team\'s things are solid', bodies: { a: [-3, 8] }, items: [[2, -2, 8]], inputs: { a: { mx: 1, mz: 0 } }, steps: 12 },
  { about: 'you pick up your own colour', bodies: { a: [-3, 8] }, items: [[1, -2, 8]], inputs: { a: { mx: 1, mz: 0 } }, steps: 5 },
  { about: 'a shove sends an opponent back, stuns them, and they drop their piece', bodies: { a: [5, 5], c: [6, 5.5, 'non-la'] }, inputs: { a: { shove: true }, c: { mx: -1, mz: 0 } }, steps: 9 },
  { about: 'nobody shoves a teammate', bodies: { a: [5, 5], b: [6, 5, 'non-la'] }, inputs: { a: { shove: true } }, steps: 3 },
  { about: 'when time runs out the piece in hand goes down where you stand', bodies: { a: [4.5, 6.5, 'con-dieu'] }, turnTime: 24.98, steps: 1 },
  { about: 'with empty hands the turn just passes', bodies: { a: [4.5, 6.5] }, turnTime: 24.98, steps: 1 },
  { about: 'a piece in hand, but off the board: the turn passes', bodies: { a: [-2, 6.5, 'con-dieu'] }, turnTime: 24.98, steps: 1 },
  { about: 'the edge of the field stops you', bodies: { a: [-4.9, 3] }, inputs: { a: { mx: -1, mz: 1 } }, steps: 6 },
];
function arena(c) {
  const humans = [['a', 1], ['b', 1], ['c', 2], ['d', 2]].map(([id, team]) => ({ id, name: id, team }));
  const a = createArena(makeConfig({ style: 'team', teamSize: 2 }), humans, 1), dt = 0.05;
  a.items = (c.items ?? []).map(([team, x, z], i) => ({ id: 100 + i, team, kind: 'non-la', x, z }));
  for (const [id, b] of Object.entries(a.bodies)) { const at = c.bodies[id]; Object.assign(b, at ? { x: at[0], z: at[1], carry: at[2] ?? null } : { x: id === 'b' ? 12 : 14, z: id === 'b' ? 12 : 14 + (id === 'd') * 2 }); }
  a.match.turnTime = c.turnTime ?? 0;
  const events = [];
  for (let k = 0; k < c.steps; k++) { stepArena(a, dt, k ? Object.fromEntries(Object.entries(c.inputs ?? {}).map(([id, i]) => [id, { ...i, shove: false }])) : c.inputs ?? {}); events.push(...a.events.map((e) => e.type)); a.events = []; }
  return { ...c, dt, after: { turn: a.match.turn, board: a.match.board.join(''), events, items: a.items.length, bodies: Object.fromEntries(Object.entries(a.bodies).map(([id, b]) => [id, [b.x, b.z, b.carry ?? '', b.stun]])) } };
}

function boardGame(G, play, before, over) {
  return [1, 2, 3].map((seed) => {
    const rand = makeRng(seed), g = G.initial(), moves = []; let team = 1;
    for (let k = 0; k < 60 && !over(g); k++) {
      if (!before(g, team)) break;
      const legal = G.legal(g, team); if (!legal.length) break;
      const m = legal[Math.floor(rand() * legal.length)]; play(g, team, m); moves.push(m); team = 3 - team;
    }
    return { moves, after: G === OAQ ? { c: g.c, big: [g.big[0], g.big[6]], score: [g.score[1], g.score[2]] } : { b: g.b } };
  });
}

// Kéo co and nhảy dây with people only: who taps on which tick.
function action(game, taps, ticks, brace = {}) {
  const g = createActionGame(makeConfig({ game, style: 'team', teamSize: 2 }), [['a', 1], ['b', 1], ['c', 2], ['d', 2]].map(([id, team]) => ({ id, name: id, team })), 1);
  if (game === 'keo-co') Object.assign(g.s, { stops: 1, next: 1e9 }); // no mini games: those are drawn by lot
  for (let k = 0; k < ticks; k++) {
    const inputs = {};
    for (const [id, every] of Object.entries(taps)) if (k % every === every - 1) inputs[id] = { move: { tap: true } };
    for (const [id, at] of Object.entries(brace)) if (k === at) inputs[id] = { move: { brace: true } };
    stepActionGame(g, 0.05, inputs);
  }
  const s = game === 'keo-co' ? { rope: g.s.rope, tension: g.s.tension, stam: Object.fromEntries(Object.entries(g.s.p).map(([k, v]) => [k, v.stam])) } : { phase: g.s.phase, period: g.s.period, jumps: g.s.jumps, out: Object.keys(g.s.out) };
  return { game, taps, ticks, brace, after: { over: g.over, winner: g.winner, points: g.players.map((p) => p.points), ...s } };
}

function mat() {
  const m = createMini('xep', makeRng(5)); m.mat = m.mat.map((r) => r.map(() => false));
  for (let x = 0; x < MINI.B; x++) if (x > 1) m.mat[2][x] = true;
  m.pieces = [MINI.SHAPES[3], MINI.SHAPES[0], MINI.SHAPES[4]];
  const tries = [[0, [5, 5]], [1, [4, 2]], [1, [0, 2]]];
  return { tries, got: tries.map(([i, at]) => placePiece(m, i, at)), ok: m.ok, left: m.mat.flat().filter(Boolean).length };
}
function knot() {
  const m = createMini('nut', makeRng(5)); m.zone = 0.3; const hits = [];
  for (let k = 0; k < 12; k++) stepMini(m, 0.05);
  hits.push(tapKnot(m)); m.zone = 0.8; for (let k = 0; k < 3; k++) hits.push(tapKnot(m));
  return { hits, x: m.x, speed: m.speed, done: m.done, ok: m.ok };
}

// A day in the village, one act after another; now is in seconds.
const DAY = [
  ['plant', 'plot-0', 'hat-rau', 100], ['plant', 'plot-0', 'hat-rau', 101], ['harvest', 'plot-0', 110], ['harvest', 'plot-0', 1000],
  ['pickStones', 'pile-0', 1000], ['pickStones', 'pile-0', 1010], ['pickStones', 'pile-0', 1040], ['pickStones', 'big-0', 1000], ['pickStones', 'big-0', 9000],
  ['sell', 'rau-muong'], ['sell', 'soi'], ['sell', 'bi-do'], ['buy', 'hat-bi'], ['buy', 'chong-tre'], ['buy', 'den-dau'],
  ['finishWork', 'plough', 1000], ['finishWork', 'plough', 1005], ['finishWork', 'plough', 1030], ['finishWork', 'dance', 1030],
  ['pickFruit', 0, 1000], ['pickFruit', 0, 1030], ['pickFruit', 0, 1061], ['grabFish', 0.5], ['grabFish', 0.42], ['grabFish', 0.7],
  ['gift', 'ba-nam', 'ca-ro'], ['gift', 'ba-nam', 'trai-xoai'], ['gift', 'ba-nam', 'trai-xoai'], ['gift', 'ba-nam', 'soi'],
  ['rentHouse', 1100], ['xu', 100], ['rentHouse', 1100], ['buildHouse', 1100], ['buy', 'chong-tre'], ['buy', 'chong-tre'], ['decorate', 'chong-tre'], ['decorate', 'chong-tre'], ['decorate', 'ban-ghe'],
  ['undecorate', 'goc-trai'], ['undecorate', 'giua'],
];
function day() {
  const l = LIFE.newLife();
  const did = DAY.map(([what, ...a]) => {
    if (what === 'xu') { l.xu += a[0]; return true; }
    if (what === 'finishWork' || what === 'pickStones') a[0] = spot(a[0]);
    if (what === 'pickFruit') a[0] = JOBS.FRUIT_TREES[a[0]];
    return (LIFE[what] ?? JOBS[what])(l, ...a).ok;
  });
  const { xu, bag, friends, home } = l;
  return { acts: DAY, did, after: { xu, bag, friends, decor: home.decor, home: home.kind } };
}
function goals() {
  const l = LIFE.newLife(), days = Array.from({ length: 24 }, (_, i) => `2026-${(i % 12) + 1}-${i + 1}`);
  const kinds = days.map((d) => dailyGoals(l, d).map((g) => g.kind)), last = days.at(-1), paid = kinds.at(-1).map((k) => progress(l, k, 10, last).xu);
  return { days, kinds, paid, xu: l.xu };
}

// What pays, and how often: xu in hand after each.
function pay() {
  const l = LIFE.newLife(), out = {}, note = (k) => { out[k] = l.xu; }, quiz = () => ({ options: ['a', 'b'], answer: 1 });
  l.bag = { soi: 45, 'da-quan': 2 }; LIFE.pickStones(l, spot('pile-0'), 1000); note('the stone that completes your set'); LIFE.pickStones(l, spot('pile-1'), 1000); note('one more pile');
  const q = quiz(); JOBS.answerQuiz(l, q, 1); note('a right answer'); JOBS.answerQuiz(l, q, 1); note('the same answer again');
  const r = quiz(); JOBS.answerQuiz(l, r, 0); JOBS.answerQuiz(l, r, 1); note('a right answer after a wrong one');
  l.daily = { day: 'd', kinds: ['game', 'talk', 'gift'], n: { talk: 3, gift: 1 }, paid: false }; // the last goal of the day
  LIFE.matchDone(l, false, 'd'); note('a match lost, all three goals done'); LIFE.matchDone(l, true, 'd'); note('a match won');
  l.daily.n = {}; for (const k of l.daily.kinds) progress(l, k, 9, 'd'); note('the three goals done once more');
  return out;
}
// Your house, asked at the rented one and at the plot.
function home() {
  const l = LIFE.newLife(), ask = (now) => ['rent', 'build'].map((k) => JOBS.houseAt(l, k, now)), out = [ask(0)];
  l.xu = 100; JOBS.buildHouse(l, 100); out.push(ask(101), ask(159), ask(161)); l.home = null; JOBS.rentHouse(l, 200); out.push(ask(200)); return out;
}
// What the village tells you to do next, as you get on.
function next() {
  const l = LIFE.newLife(), out = [], ask = () => out.push(JOBS.nextStep(l, 'd')); l.daily = { day: 'd', kinds: ['talk', 'fish', 'gift'], n: {}, paid: false }; ask();
  l.played = 1; ask(); l.xu = 20; ask(); JOBS.rentHouse(l, 0); ask(); LIFE.give(l, 'den-dau'); ask(); JOBS.decorate(l, 'den-dau'); ask();
  l.daily.n = { talk: 3 }; ask(); l.daily.n = { talk: 3, fish: 1, gift: 1 }; ask(); return out;
}

// What may lie in the saved file: from an older version, half written, changed by hand. Each comes back as a life one can go on with.
const SAVES = [
  '', '{oops', 'null', '7', '[]', '{}', '{"xu":77,"bag":{"ca-ro":2,"soi":50},"plots":{"plot-1":{"seed":"hat-bi","at":1700000000.5}},"friends":{"ba-nam":3},"picked":{"pile-0":1700000000.25,"big-0":5}}',
  '{"xu":40,"bag":{},"home":{"kind":"built","at":5,"decor":{"giua":"ban-ghe"}}}', '{"xu":40,"bag":{},"home":{"kind":"build","at":5,"decor":{}}}', '{"xu":40,"bag":{},"home":{"kind":"rent","at":5}}',
  '{"xu":10,"home":{"kind":"rent"}}', '{"xu":10,"home":{"kind":"lau-dai","at":5}}', '{"xu":10,"home":"nha"}', '{"xu":10,"home":{"kind":"rent","at":5,"decor":{"giua":"den-dau","mai":"ban-ghe","ban":"den-dau","goc-trai":7}}}',
  '{"xu":-5,"played":3}', '{"played":"2"}', '{"xu":"nhieu"}', '{"xu":12.9}', '{"xu":1e300,"bag":{}}', '{"xu":null,"bag":{"soi":1e300}}', '{"xu":10,"bag":5}', '{"xu":10,"bag":[1,2]}', '{"xu":10,"bag":{"hat-rau":[1],"hat-bi":"3","ca-ro":-2,"ca-tre":1.5,"constructor":5,"vang":9,"ca-loc":2}}',
  '{"xu":10,"plots":{"plot-0":{"seed":"hat-rau"},"plot-1":{"seed":"da","at":1},"plot-2":7,"plot-99":{"seed":"hat-rau","at":1},"plot-3":{"seed":"hat-rau","at":"1"}}}', '{"xu":10,"plots":[]}',
  '{"xu":10,"friends":{"ba-nam":"ban","ong-tu":2},"picked":{"pile-0":"x","pile-1":3}}', '{"xu":10,"friends":4,"picked":null}',
  '{"xu":10,"daily":{"day":"x"}}', '{"xu":10,"daily":{"day":"2026-1-1","kinds":["zzz"],"n":{},"paid":false}}', '{"xu":10,"daily":{"day":"2026-1-1","kinds":["talk","talk","fish"],"n":{},"paid":false}}',
  '{"xu":10,"daily":{"day":"2026-1-1","kinds":["talk","fish","gift"],"n":{"talk":2,"fish":"1","gift":-1,"bay":3},"paid":true}}', '{"xu":10,"daily":{"day":7,"kinds":["talk","fish","gift"],"n":null,"paid":1}}', '{"xu":10,"daily":{"day":"2026-1-1","kinds":["talk","fish","gift"],"paid":1}}',
  '{"xu":10,"route":{}}', '{"xu":10,"bag":{"bao":3},"route":{"left":["house-0","house-2"],"done":1}}', '{"xu":10,"bag":{"bao":3},"route":{"left":["house-99",4],"done":0}}', '{"xu":10,"bag":{"bao":2},"route":null}', '{"xu":10,"route":{"left":["house-1"],"done":"hai"}}',
];
const saves = () => SAVES.map((text) => { let v = null; try { v = JSON.parse(text); } catch { /* not JSON */ } return { text, after: LIFE.normalizeLife(v) }; });

// How it ended, in words (game/verdict.js).
const P = [['a', 1], ['b', 1], ['c', 2], ['d', 2]].map(([id, team]) => ({ id, team })), T = (...hits) => hits.map(([team, hit]) => ({ team, hit: !!hit }));
const ENDS = [
  ['keo-co', 1, { rope: -3 }], ['keo-co', 2, { rope: 1.26 }], ['keo-co', 0, { rope: 0.01 }], ['nem-con', 1, { throws: T([1, 1], [2, 0], [1, 1], [2, 1]) }], ['nhay-day', 2, { jumps: 9, out: { a: true, b: true } }], ['nhay-day', 1, { jumps: 40, out: { c: true } }], ['nhay-day', 0, { jumps: 3, out: { a: true, b: true, c: true, d: true } }],
  ['o-an-quan', 1, { score: { 1: 41, 2: 29 } }], ['co-ganh', 2, { b: [2, 2, 0, 2] }], ['co-ganh', 1, { b: [1, 2, 0, 1] }], ['caro', 2, {}], ['caro', 0, {}],
];
const ends = () => ENDS.map(([game, winner, s]) => ({ game, winner, s, players: P, says: verdict({ game, winner, s, players: P }) }));

export const cases = () => round({
  caro: caro(), arena: ARENA.map(arena),
  oaq: boardGame(OAQ, OAQ.sow, OAQ.refill, OAQ.isOver), ganh: boardGame(GANH, GANH.apply, () => true, GANH.winner),
  action: [
    action('keo-co', { a: 22, b: 7, c: 21, d: 40 }, 300), action('keo-co', { a: 22, b: 22, c: 60, d: 9 }, 150, { d: 100 }),
    action('nhay-day', { a: 22, b: 30, c: 24, d: 1 }, 200),
  ],
  throws: Array.from({ length: 11 }, (_, i) => ACTION['nem-con'].height(i / 10)),
  mat: mat(), knot: knot(), day: day(), goals: goals(), pay: pay(), home: home(), next: next(), saves: saves(), ends: ends(),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const out of [new URL('../tests/rule-cases.json', import.meta.url), ...process.argv.slice(2)]) { writeFileSync(out, JSON.stringify(cases()) + '\n'); console.log('wrote', String(out)); }

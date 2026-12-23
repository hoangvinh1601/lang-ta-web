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
import { dailyGoals, progress } from '../src/game/daily.js';

const round = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x)));
const spot = (id) => LIFE.SPOTS.find((s) => s.id === id);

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
  if (game === 'keo-co') g.s.next = 1e9; // no mini games: those are drawn by lot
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

export const cases = () => round({
  caro: caro(), arena: ARENA.map(arena),
  oaq: boardGame(OAQ, OAQ.sow, OAQ.refill, OAQ.isOver), ganh: boardGame(GANH, GANH.apply, () => true, GANH.winner),
  action: [
    action('keo-co', { a: 22, b: 7, c: 21, d: 40 }, 300), action('keo-co', { a: 22, b: 22, c: 60, d: 9 }, 150, { d: 100 }),
    action('nhay-day', { a: 22, b: 30, c: 24, d: 1 }, 200),
  ],
  throws: Array.from({ length: 11 }, (_, i) => ACTION['nem-con'].height(i / 10)),
  mat: mat(), knot: knot(), day: day(), goals: goals(),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const out of [new URL('../tests/rule-cases.json', import.meta.url), ...process.argv.slice(2)]) { writeFileSync(out, JSON.stringify(cases()) + '\n'); console.log('wrote', String(out)); }

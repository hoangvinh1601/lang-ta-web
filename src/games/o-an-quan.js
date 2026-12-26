// Ô ăn quan. 12 squares in a ring: 0 and 6 are the quan squares, 1–5 belong to team 1, 7–11 to team 2.
// A quan square holds one big stone worth 10 plus any small stones (1 each).
export const PITS = { 1: [1, 2, 3, 4, 5], 2: [7, 8, 9, 10, 11] };
const N = 12;
export const isQuan = (i) => i % 6 === 0;

export function initial() {
  return { c: [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5], big: { 0: 1, 6: 1 }, score: { 1: 0, 2: 0 } };
}
const empty = (g, i) => !g.c[i] && !g.big[i];
export const clone = (g) => ({ c: g.c.slice(), big: { ...g.big }, score: { ...g.score } });
export const isOver = (g) => empty(g, 0) && empty(g, 6);

export function legal(g, team) {
  const moves = [];
  for (const pit of PITS[team]) if (g.c[pit]) for (const dir of [1, -1]) moves.push({ pit, dir });
  return moves;
}

// Sow from pit in dir; keep picking up while the next square has stones; capture across one empty square,
// chaining while empty/full alternate. Returns points gained.
// log (optional) gets every step with the board after it, so the screen can replay the move slowly:
// { k: 'pick' | 'drop' | 'eat' | 'end', i, hand, gain, s }
export function sow(g, team, { pit, dir }, log) {
  let i = pit, hand = g.c[i], gain = 0;
  const note = (k, at, extra) => log?.push({ k, i: at, hand, gain, s: clone(g), ...extra });
  g.c[i] = 0; note('pick', i);
  for (let guard = 0; guard < 300; guard++) {
    while (hand > 0) { i = (i + dir + N) % N; g.c[i]++; hand--; note('drop', i); }
    let nx = (i + dir + N) % N;
    if (!empty(g, nx)) {
      if (isQuan(nx)) { note('end', nx, { why: 'quan' }); break; }
      i = nx; hand = g.c[i]; g.c[i] = 0; note('pick', i); continue;
    }
    for (;;) {
      const t = (nx + dir + N) % N;
      if (empty(g, t)) break;
      const v = g.c[t] + (g.big[t] ? 10 : 0);
      g.c[t] = 0; g.big[t] = 0; g.score[team] += v; gain += v; note('eat', t, { v });
      nx = (t + dir + N) % N;
      if (!empty(g, nx)) break;
    }
    if (!gain) note('end', nx, { why: 'empty2' });
    break;
  }
  return gain;
}

// When a side has no stones it spreads 5 from its score (borrowing from the other side if short).
// Returns false if it cannot, which ends the game.
export function refill(g, team) {
  if (PITS[team].some((i) => g.c[i])) return true;
  const own = Math.min(5, g.score[team]), need = 5 - own, other = 3 - team;
  if (g.score[other] < need) return false;
  g.score[team] -= own; g.score[other] -= need;
  for (const i of PITS[team]) g.c[i] = 1;
  return true;
}

// At the end each side keeps the stones left on its own row.
export function finish(g) {
  for (const t of [1, 2]) for (const i of PITS[t]) { g.score[t] += g.c[i]; g.c[i] = 0; }
  return g.score[1] === g.score[2] ? 0 : g.score[1] > g.score[2] ? 1 : 2;
}

const LUCK = { 1: 30, 2: 0.5 }; // how much of the choice is chance: at 30 a beginner wins about every other game although going first is a drawback here
export function aiMove(g, team, level = 1, rand = Math.random) {
  const search = (s, t, depth) => {
    let best = -1e9, move = null;
    for (const m of legal(s, t)) {
      const h = clone(s);
      let v = sow(h, t, m);
      if (depth > 1 && !isOver(h) && refill(h, 3 - t)) v -= 0.9 * search(h, 3 - t, depth - 1).v;
      v += rand() * (LUCK[level] ?? LUCK[1]);
      if (v > best) { best = v; move = m; }
    }
    return { v: move ? best : 0, move };
  };
  return search(g, team, level === 2 ? 3 : 1).move;
}

// How many seconds each step of a sowing is shown: slow at first so it can be followed, then quicker and quicker so that the
// longest one is over in 5 seconds, or 8 while the game is new (early).
export function pace(steps, early = false) {
  const T = steps.map((e, i) => ({ pick: i ? 0.95 : 0.6, drop: early ? 0.4 : 0.28, eat: 1.3, end: 1 })[e.k]); let gain = 0.05, all;
  do all = T.map((t, i) => t / (1 + gain * i)); while (all.reduce((a, b) => a + b, 0) > (early ? 8 : 5) && (gain += 0.05));
  return all;
}

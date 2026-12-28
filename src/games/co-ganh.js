// Cờ gánh on a 5x5 grid of points. Lines: all rows and columns, and diagonals through points where r + c is even.
// Move one piece to a neighbouring empty point. "Gánh": landing between two enemy pieces on one line turns both.
// "Vây": an enemy group with nowhere to move turns too. Lose every piece and you lose.
export const SIZE = 5;
const at = (r, c) => r * SIZE + c;

export function neighbours(i) {
  const r = Math.floor(i / SIZE), c = i % SIZE, out = [];
  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  if ((r + c) % 2 === 0) dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [dr, dc] of dirs) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) out.push({ to: at(rr, cc), dr, dc });
  }
  return out;
}

// Team 1 sits at the bottom (row 4), team 2 at the top (row 0); 8 pieces each.
export function initial() {
  const b = new Array(SIZE * SIZE).fill(0);
  for (let c = 0; c < SIZE; c++) { b[at(0, c)] = 2; b[at(4, c)] = 1; }
  b[at(1, 0)] = b[at(1, 4)] = b[at(2, 0)] = 2;
  b[at(3, 0)] = b[at(3, 4)] = b[at(2, 4)] = 1;
  return { b, moves: 0 };
}

export const count = (g, t) => g.b.filter((v) => v === t).length;

export function legal(g, team) {
  const out = [];
  g.b.forEach((v, from) => { if (v === team) for (const { to } of neighbours(from)) if (!g.b[to]) out.push({ from, to }); });
  return out;
}

export function apply(g, team, { from, to }) {
  const enemy = 3 - team;
  g.b[from] = 0; g.b[to] = team; g.moves++;
  let turned = 0;
  // gánh: pairs of enemies on opposite sides of the landing point
  for (const { to: a, dr, dc } of neighbours(to)) {
    if (dr < 0 || (dr === 0 && dc < 0)) continue; // each line once
    const r = Math.floor(to / SIZE) - dr, c = (to % SIZE) - dc;
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) continue;
    const b = at(r, c);
    if (g.b[a] === enemy && g.b[b] === enemy) { g.b[a] = g.b[b] = team; turned += 2; }
  }
  // vây: enemy groups that cannot move
  const seen = new Set();
  for (let i = 0; i < g.b.length; i++) {
    if (g.b[i] !== enemy || seen.has(i)) continue;
    const group = [i], stack = [i]; seen.add(i);
    let free = false;
    while (stack.length) {
      const p = stack.pop();
      for (const { to: q } of neighbours(p)) {
        if (!g.b[q]) free = true;
        else if (g.b[q] === enemy && !seen.has(q)) { seen.add(q); group.push(q); stack.push(q); }
      }
    }
    if (!free) for (const p of group) { g.b[p] = team; turned++; }
  }
  return turned;
}

export const winner = (g) => (count(g, 1) === 0 ? 2 : count(g, 2) === 0 ? 1 : 0);
export const clone = (g) => ({ b: g.b.slice(), moves: g.moves });

export function aiMove(g, team, level = 1, rand = Math.random) {
  const score = (s) => count(s, team) - count(s, 3 - team);
  const all = legal(g, team); let best = -1e9, move = null;
  if (level === 1 && all.length && rand() < 0.65) return all[Math.floor(rand() * all.length)]; // Dễ sees a capture one time in three, or somebody new never wins (2 in 100)
  for (const m of all) {
    const h = clone(g);
    apply(h, team, m);
    let v = score(h);
    if (level === 2 && !winner(h)) {
      let worst = 1e9;
      for (const r of legal(h, 3 - team)) { const k = clone(h); apply(k, 3 - team, r); worst = Math.min(worst, score(k)); }
      if (worst < 1e9) v = worst;
    }
    v += rand() * 0.3;
    if (v > best) { best = v; move = m; }
  }
  return move;
}

// Caro (gomoku) rules on a flat board. Cell values: 0 empty, 1 Xanh, 2 Đỏ.
export const WIN = 5;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

export const emptyBoard = (n) => new Array(n * n).fill(0);

function run(b, n, i, dr, dc, t) {
  let r = Math.floor(i / n) + dr, c = (i % n) + dc, k = 0;
  while (r >= 0 && r < n && c >= 0 && c < n && b[r * n + c] === t) { k++; r += dr; c += dc; }
  const open = r >= 0 && r < n && c >= 0 && c < n && b[r * n + c] === 0;
  return { k, open: open ? 1 : 0 };
}

// Cells of the 5+ line through i for the team that owns i, or null.
export function winLine(b, n, i) {
  const t = b[i];
  if (!t) return null;
  for (const [dr, dc] of DIRS) {
    const a = run(b, n, i, dr, dc, t), z = run(b, n, i, -dr, -dc, t);
    if (1 + a.k + z.k < WIN) continue;
    const cells = [i];
    for (let j = 1; j <= a.k; j++) cells.push(i + j * (dr * n + dc));
    for (let j = 1; j <= z.k; j++) cells.push(i - j * (dr * n + dc));
    return cells;
  }
  return null;
}

const value = (k, open) => k >= WIN ? 1e6 : !open ? 0
  : k === 4 ? (open === 2 ? 1e5 : 1e4)
  : k === 3 ? (open === 2 ? 5e3 : 400)
  : k === 2 ? (open === 2 ? 150 : 30) : (open === 2 ? 8 : 2);

function scoreAt(b, n, i, t) {
  let s = 0;
  for (const [dr, dc] of DIRS) {
    const a = run(b, n, i, dr, dc, t), z = run(b, n, i, -dr, -dc, t);
    s += value(1 + a.k + z.k, a.open + z.open);
  }
  return s;
}

// Best cell for team t. level 1 = dễ (defends less, more noise), 2 = khó.
export function aiMove(b, n, t, level = 1, rand = Math.random) {
  const opp = 3 - t;
  let best = -1, bestScore = -1;
  for (let i = 0; i < n * n; i++) {
    if (b[i] || !hasNeighbour(b, n, i)) continue;
    const s = scoreAt(b, n, i, t) + (level === 2 ? 0.95 : 0.55) * scoreAt(b, n, i, opp) + rand() * (level === 2 ? 1 : 60);
    if (s > bestScore) { bestScore = s; best = i; }
  }
  return best < 0 ? (n * n) >> 1 : best;
}

function hasNeighbour(b, n, i) {
  const r = Math.floor(i / n), c = i % n;
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n && b[rr * n + cc]) return true;
  }
  return false;
}

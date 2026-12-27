// Caro (gomoku) rules on a flat board. Cell values: 0 empty, 1 Xanh, 2 Đỏ.
export const WIN = 5;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

export const emptyBoard = (n) => new Array(n * n).fill(0);

// How many stones of team t follow cell i in one direction.
function run(b, n, i, dr, dc, t) {
  let r = Math.floor(i / n) + dr, c = (i % n) + dc, k = 0;
  while (r >= 0 && r < n && c >= 0 && c < n && b[r * n + c] === t) { k++; r += dr; c += dc; }
  return k;
}

// Cells of the 5+ line through i for the team that owns i, or null.
export function winLine(b, n, i) {
  const t = b[i];
  if (!t) return null;
  for (const [dr, dc] of DIRS) {
    const a = run(b, n, i, dr, dc, t), z = run(b, n, i, -dr, -dc, t);
    if (1 + a + z < WIN) continue;
    const cells = [i];
    for (let j = 1; j <= a; j++) cells.push(i + j * (dr * n + dc));
    for (let j = 1; j <= z; j++) cells.push(i - j * (dr * n + dc));
    return cells;
  }
  return null;
}

// What cell i is worth to team t: every row of five cells through it that only one side has stones in, by how many.
// Counting whole rows of five, not just the stones that touch i, also gives a shape with a gap in it its worth.
const OWN = [7, 35, 800, 15000, 800000], THEIRS = [0, 15, 400, 1800, 100000];
export function worth(b, n, i, t) {
  const r = Math.floor(i / n), c = i % n;
  let s = 0;
  for (const [dr, dc] of DIRS) for (let k = -4; k <= 0; k++) {
    const r0 = r + k * dr, c0 = c + k * dc, r4 = r0 + 4 * dr, c4 = c0 + 4 * dc;
    if (r0 < 0 || r4 >= n || c0 < 0 || c0 >= n || c4 < 0 || c4 >= n) continue;
    let own = 0, theirs = 0;
    for (let j = 0; j < 5; j++) { const v = b[(r0 + j * dr) * n + c0 + j * dc]; if (v === t) own++; else if (v) theirs++; }
    if (!theirs) s += OWN[own]; else if (!own) s += THEIRS[theirs];
  }
  return s;
}

// Best cell for team t. Level 2 (khó) always takes the best cell; level 1 (dễ) overlooks it three times in ten.
export function aiMove(b, n, t, level = 1, rand = Math.random) {
  const list = [];
  for (let i = 0; i < n * n; i++) if (!b[i] && hasNeighbour(b, n, i)) list.push({ i, v: worth(b, n, i, t) + rand() });
  if (!list.length) return (n * n) >> 1;
  list.sort((x, y) => y.v - x.v);
  const slip = level === 1 && rand() < 0.3 ? 1 + Math.floor(rand() * 3) : 0;
  return list[Math.min(slip, list.length - 1)].i;
}

function hasNeighbour(b, n, i) {
  const r = Math.floor(i / n), c = i % n;
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n && b[rr * n + cc]) return true;
  }
  return false;
}

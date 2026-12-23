// Quick mini games that pop up during kéo co (same rules as the Godot build, scripts/games/minis.gd).
// ghep: swap two neighbouring village goods to line up three of a kind; make 3 lines.
// xep:  drop the given pieces on the 6x6 mat to fill a whole row or column.
// nut:  tie the rope knot: stop the sliding mark inside the green band 3 times before 3 misses.

export const MINI = {
  TIME: { ghep: 12, xep: 12, nut: 10 },
  NAME: { ghep: 'Ghép ba', xep: 'Xếp gạch', nut: 'Thắt nút' },
  HOW: { ghep: 'Đổi chỗ hai ô cạnh nhau cho ba món giống nhau thẳng hàng. Cần 3 lần.', xep: 'Chọn một mảnh rồi chọn ô để đặt. Lấp kín một hàng hoặc một cột.', nut: 'Bấm khi vạch trắng nằm trong dải xanh. Cần 3 lần trúng.' },
  N3: 5, KINDS: 5, B: 6,
  SHAPES: [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0]]],
};
const R = (n, rng) => Math.floor(rng() * n);

export function createMini(kind, rng = Math.random) {
  const m = { kind, left: MINI.TIME[kind], goal: 3, score: 0, done: false, ok: false, rng };
  if (kind === 'ghep') m.grid = fresh3(rng);
  if (kind === 'xep') freshMat(m);
  if (kind === 'nut') Object.assign(m, { x: 0, dir: 1, speed: 0.7, zone: 0.15 + rng() * 0.5, w: 0.2, miss: 0 });
  return m;
}

// --- ghép ba ---
// A new table: no line yet, and always a swap that makes one (about one table in a few hundred has none).
function fresh3(rng) {
  const g = [];
  for (let y = 0; y < MINI.N3; y++) {
    const row = [];
    for (let x = 0; x < MINI.N3; x++) {
      let k = R(MINI.KINDS, rng);
      while ((x >= 2 && row[x - 1] === k && row[x - 2] === k) || (y >= 2 && g[y - 1][x] === k && g[y - 2][x] === k)) k = R(MINI.KINDS, rng);
      row.push(k);
    }
    g.push(row);
  }
  return hasMove(g) ? g : fresh3(rng);
}

function runs(g) {
  const hit = new Set(), N = MINI.N3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N - 2; x++) if (g[y][x] >= 0 && g[y][x] === g[y][x + 1] && g[y][x] === g[y][x + 2]) for (let i = 0; i < 3; i++) hit.add(`${x + i},${y}`);
  for (let x = 0; x < N; x++) for (let y = 0; y < N - 2; y++) if (g[y][x] >= 0 && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 2][x]) for (let i = 0; i < 3; i++) hit.add(`${x},${y + i}`);
  return [...hit].map((k) => k.split(',').map(Number));
}

export function hasMove(g) {
  const N = MINI.N3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const bx = x + dx, by = y + dy; if (bx >= N || by >= N) continue;
    const c = g.map((r) => [...r]); [c[y][x], c[by][bx]] = [c[by][bx], c[y][x]];
    if (runs(c).length) return true;
  }
  return false;
}

// Swap neighbours a and b ([x, y]). Returns cells cleared; a swap that makes no line is undone.
export function swap3(m, a, b) {
  if (m.done || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return 0;
  const g = m.grid, N = MINI.N3;
  [g[a[1]][a[0]], g[b[1]][b[0]]] = [g[b[1]][b[0]], g[a[1]][a[0]]];
  let cleared = 0, first = true;
  for (let hit = runs(g); hit.length; hit = runs(g)) {
    if (first) { m.score++; first = false; }
    cleared += hit.length;
    for (const [x, y] of hit) g[y][x] = -1;
    for (let x = 0; x < N; x++) {
      const col = []; for (let y = N - 1; y >= 0; y--) if (g[y][x] >= 0) col.push(g[y][x]);
      for (let y = N - 1; y >= 0; y--) { const i = N - 1 - y; g[y][x] = i < col.length ? col[i] : R(MINI.KINDS, m.rng); }
    }
  }
  if (!cleared) [g[a[1]][a[0]], g[b[1]][b[0]]] = [g[b[1]][b[0]], g[a[1]][a[0]]];
  else if (!hasMove(g)) m.grid = fresh3(m.rng);
  check(m);
  return cleared;
}

// --- xếp gạch ---
function freshMat(m) {
  const B = MINI.B, rng = m.rng, mat = [];
  for (let y = 0; y < B; y++) mat.push(Array.from({ length: B }, () => rng() < 0.35));
  const row = R(B, rng), shape = MINI.SHAPES[R(2, rng)], at = R(B - shape.length + 1, rng); // a row the pieces can close
  mat[row].fill(true);
  for (const [cx] of shape) mat[row][at + cx] = false;
  const pieces = [shape];
  while (pieces.length < 3) pieces.push(MINI.SHAPES[R(MINI.SHAPES.length, rng)]);
  for (let i = pieces.length - 1; i > 0; i--) { const j = R(i + 1, rng); [pieces[i], pieces[j]] = [pieces[j], pieces[i]]; }
  Object.assign(m, { mat, pieces, goal: 1 });
}

export function fits(m, piece, [ax, ay]) {
  return piece.every(([cx, cy]) => { const x = ax + cx, y = ay + cy; return x >= 0 && y >= 0 && x < MINI.B && y < MINI.B && !m.mat[y][x]; });
}

// Place piece i with its first cell at `at`. Returns lines cleared, or -1 if it does not fit.
export function placePiece(m, i, at) {
  if (m.done || i < 0 || i >= m.pieces.length || !fits(m, m.pieces[i], at)) return -1;
  const B = MINI.B;
  for (const [cx, cy] of m.pieces[i]) m.mat[at[1] + cy][at[0] + cx] = true;
  m.pieces.splice(i, 1);
  const rows = [], cols = [];
  for (let k = 0; k < B; k++) { if (m.mat[k].every(Boolean)) rows.push(k); if (m.mat.every((r) => r[k])) cols.push(k); }
  for (const r of rows) m.mat[r].fill(false);
  for (const c of cols) for (const r of m.mat) r[c] = false;
  m.score += rows.length + cols.length;
  const anyFits = () => m.pieces.some((pc) => m.mat.some((r, y) => r.some((_, x) => fits(m, pc, [x, y]))));
  if (m.score < m.goal && (!m.pieces.length || !anyFits())) m.pieces = [MINI.SHAPES[4], MINI.SHAPES[0], MINI.SHAPES[2]]; // never stuck: fresh small pieces
  check(m);
  return rows.length + cols.length;
}

// --- thắt nút ---
export function tapKnot(m) {
  if (m.done) return false;
  const hit = m.x >= m.zone && m.x <= m.zone + m.w;
  if (hit) { m.score++; m.speed *= 1.25; m.zone = 0.1 + m.rng() * 0.6; } else if (++m.miss >= 3) m.done = true;
  check(m);
  return hit;
}

export function stepMini(m, dt) {
  if (m.done) return;
  m.left -= dt;
  if (m.kind === 'nut') { m.x += m.dir * m.speed * dt; if (m.x > 1 || m.x < 0) { m.dir *= -1; m.x = Math.max(0, Math.min(1, m.x)); } }
  if (m.left <= 0) m.done = true;
  check(m);
}

function check(m) { if (m.score >= m.goal) { m.done = true; m.ok = true; } }

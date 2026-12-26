// Quick mini games that pop up during kéo co. How much they ask goes by the level (EASE); the clock runs from your first touch (m.go).
// ghep: swap two neighbouring village goods to line up three of a kind.
// xep:  drop the given pieces on the 6x6 mat to fill a whole row or column.
// nut:  tie the rope knot: press while the sliding mark is inside the green band.

export const MINI = {
  TIME: { ghep: 12, xep: 12, nut: 10 },
  NAME: { ghep: 'Ghép ba', xep: 'Xếp gạch', nut: 'Thắt nút' },
  HOW: { ghep: 'Bấm hai món cạnh nhau để đổi chỗ: đủ ba món giống nhau thành hàng.', xep: 'Lấp kín hàng viền vàng: bấm một mảnh, rồi bấm chỗ trống.', nut: 'Bấm khi vạch trắng nằm trong dải xanh.' },
  EASE: { 1: { ghep: 1, nut: 2, speed: 0.42, w: 0.3, misses: Infinity }, 2: { ghep: 2, nut: 3, speed: 0.55, w: 0.24, misses: 4 }, 3: { ghep: 3, nut: 3, speed: 0.7, w: 0.2, misses: 3 } },
  N3: 5, KINDS: 5, B: 6,
  SHAPES: [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0]]],
};
const R = (n, rng) => Math.floor(rng() * n);

export function createMini(kind, rng = Math.random, level = 3) {
  const E = MINI.EASE[level] || MINI.EASE[2], m = { kind, left: MINI.TIME[kind], goal: E[kind] || 1, score: 0, done: false, ok: false, go: false, rng };
  if (kind === 'ghep') m.grid = fresh3(rng);
  if (kind === 'xep') freshMat(m);
  if (kind === 'nut') Object.assign(m, { x: 0, dir: 1, speed: E.speed, zone: 0.15 + rng() * 0.5, w: E.w, miss: 0, misses: E.misses });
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

export const hasMove = (g) => !!goodSwap(g);
// Two neighbours whose swap makes a line, or null
export function goodSwap(g) {
  const N = MINI.N3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const bx = x + dx, by = y + dy; if (bx >= N || by >= N) continue;
    const c = g.map((r) => [...r]); [c[y][x], c[by][bx]] = [c[by][bx], c[y][x]];
    if (runs(c).length) return [[x, y], [bx, by]];
  }
  return null;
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
  Object.assign(m, { mat, pieces, goal: 1, row });
}

export function fits(m, piece, [ax, ay]) {
  return piece.every(([cx, cy]) => { const x = ax + cx, y = ay + cy; return x >= 0 && y >= 0 && x < MINI.B && y < MINI.B && !m.mat[y][x]; });
}

// Where piece i would lie for a press on a square: over that square, on the marked row if it can, else as near its middle as it goes. Null: nowhere.
export function over(m, i, [x, y]) {
  const pc = m.pieces[i]; if (!pc) return null; let best = null;
  for (const [cx, cy] of pc) { const at = [x - cx, y - cy]; if (!fits(m, pc, at)) continue; const full = pc.filter(([, b]) => at[1] + b === m.row).length, mid = Math.hypot(...[0, 1].map((k) => pc.reduce((s, c) => s + c[k], 0) / pc.length - [cx, cy][k])), rank = full * 10 - mid; if (!best || rank > best.rank) best = { rank, at }; }
  return best?.at || null;
}
// A piece that closes the marked row, and where: [piece, [x, y]]
export function closes(m) {
  for (let i = 0; i < m.pieces.length; i++) for (let y = 0; y < MINI.B; y++) for (let x = 0; x < MINI.B; x++) if (fits(m, m.pieces[i], [x, y])) { const t = m.mat[m.row].map((v, k) => v || m.pieces[i].some(([a, b]) => x + a === k && y + b === m.row)); if (t.every(Boolean)) return [i, [x, y]]; }
  return null;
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
  m.go = true;
  if (hit) { m.score++; m.speed *= 1.15; m.zone = 0.1 + m.rng() * (0.8 - m.w); } else if (++m.miss >= m.misses) m.done = true;
  check(m);
  return hit;
}

export function stepMini(m, dt) {
  if (m.done) return;
  if (m.go) m.left -= dt;
  if (m.kind === 'nut') { m.x += m.dir * m.speed * dt; if (m.x > 1 || m.x < 0) { m.dir *= -1; m.x = Math.max(0, Math.min(1, m.x)); } }
  if (m.left <= 0) m.done = true;
  check(m);
}

function check(m) { if (m.score >= m.goal) { m.done = true; m.ok = true; } }

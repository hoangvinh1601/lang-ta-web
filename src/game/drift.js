// What comes and goes along the river and over the village by itself, the same in both builds: where each thing is, not how it looks.
export const BOATS = [{ x: 41, z: 33, len: 34, r: 1.1, speed: 1.1, from: 8, hull: 'thuyen-1', look: { body: 'nu', outfit: 'ba-ba', shirt: 0xb5478a, hat: 'la' } }, { x: 41, z: -37, len: 38, r: 1.1, speed: 0.9, from: 50, hull: 'thuyen-2', look: { outfit: 'ba-ba', shirt: 0x2f6f9e, pants: 0x2b2b2b, hat: 'la' } }];
export const DUCKS = { x: 39.7, z: 9, len: 7, r: 0.55, speed: 0.42, n: 6, gap: 0.62 };
export const EGRETS = { x: 14, z: 2, r: 46, h: 13, speed: 4.6, n: 7 };
export const FLAGS = [-1, 1].flatMap((s) => [-1, 1].map((e) => [41 + s * 4.5, 2.2 * e])).map(([x, z], i) => ({ x, z, rot: (z > 0 ? -1 : 1) * Math.PI / 2 + (i - 1.5) * 0.12 })); // poles at the four corners of the bridge, the cloth blown out from it, never over who walks on it

// Kites over the paddies, each on a line held from (x, z); wheels of coloured paper on sticks, five to a stand.
export const KITES = [{ x: -31.5, z: -16, dx: -9, dz: -12, y: 9.5, color: 0 }, { x: -30.5, z: 6, dx: -13, dz: -5, y: 11, color: 1 }, { x: -29, z: 28.5, dx: -12, dz: -9, y: 8, color: 2 }];
export const WHEELS = [[84.6, 0, -1.57], [21.2, 11, -0.4], [-19.8, 44.4, 0.3]]; // x, z, which way they look
export function kite(K, t) { const a = t * 0.5 + K.color * 2.1; return { x: K.x + K.dx + Math.sin(a) * 1.8, y: K.y + Math.sin(a * 1.7) * 0.9, z: K.z + K.dz + Math.cos(a * 0.8) * 1.4, roll: Math.sin(a * 1.3) * 0.3 }; }

// d metres along a course: up one side, round the end, down the other side, round again. A step is as long everywhere.
export function lap({ x, z, len, r }, d) {
  const L = len / 2, turn = Math.PI * r; d %= 2 * (len + turn); if (d < 0) d += 2 * (len + turn);
  const back = d >= len + turn, s = back ? -1 : 1; if (back) d -= len + turn;
  if (d < len) return { x: x + s * r, z: z + s * (d - L), face: back ? Math.PI : 0 };
  const a = (d - len) / r; return { x: x + s * Math.cos(a) * r, z: z + s * (L + Math.sin(a) * r), face: (back ? Math.PI : 0) - a };
}
export const duckling = (i, t) => lap(DUCKS, t * DUCKS.speed - i * DUCKS.gap - (i ? 0.25 : 0)); // the first is their mother
// Ducks are nobody's wall: they paddle out of your way, clear of you from head (AHEAD of your middle as you swim, by the clip in chibi.glb) to foot, and never up the bank.
export const AHEAD = 0.62, CLEAR = 0.95;
export function shy(q, you) {
  const s = Math.sin(you.face || 0), c = Math.cos(you.face || 0), k = Math.max(0, Math.min(AHEAD, (q.x - you.x) * s + (q.z - you.z) * c)), x = you.x + s * k, z = you.z + c * k, dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz);
  if (d >= CLEAR) return q; const to = d > 1e-3 ? x + dx / d * CLEAR : x + CLEAR, at = Math.max(38.45, Math.min(43.55, to)), side = Math.sqrt(Math.max(0, CLEAR ** 2 - (at - x) ** 2));
  return { ...q, x: at, z: z + (dz < 0 ? -side : side) };
}
// How far each boat has been rowed. It waits for who swims in its way.
const rowed = BOATS.map((B) => B.from);
export const boatAt = (i) => ({ ...lap(BOATS[i], rowed[i]), d: rowed[i] });
export const row = (dt, you) => BOATS.forEach((B, i) => { const q = boatAt(i); if (!(you.wet && Math.hypot(q.x - you.x, q.z - you.z) < 4)) rowed[i] += B.speed * dt; });
// A hull as discs along its keel, [metres from its middle, radius]: the rowed ones, and those tied up (village.js)
const SAMPAN = [[-1.9, 0.5], [-1.3, 0.65], [-0.6, 0.68], [0.1, 0.67], [0.8, 0.62], [1.4, 0.48], [2, 0.34], [2.5, 0.15]];
export const MOORED = [[0, 0.96], [0.7, 0.92], [1.4, 0.8], [2, 0.6], [2.35, 0.35]].flatMap(([z, r]) => (z ? [[0, z, r], [0, -z, r]] : [[0, z, r]]));
// What floats by near you just now, as solid as what stands (village.js, stepPlayer)
export function afloat(x, z) {
  const out = []; if (Math.abs(x - 41) > 5) return out;
  BOATS.forEach((_, i) => { const q = boatAt(i); if (Math.abs(q.z - z) < 5) for (const [k, r] of SAMPAN) out.push({ kind: 'boat', x: q.x + Math.sin(q.face) * k, z: q.z + Math.cos(q.face) * k, r, thin: true }); });
  return out;
}
// the birds fly in a wedge round the village: i counts from the one in front
export function egret(i, t) {
  const E = EGRETS, side = i % 2 ? 1 : -1, row = Math.ceil(i / 2), a = (t * E.speed - row * 1.5) / E.r, r = E.r + side * row * 1.1;
  return { x: E.x + Math.cos(a) * r, y: E.h + Math.sin(a * 3) * 1.4 - row * 0.12, z: E.z + Math.sin(a) * r, face: -a };
}

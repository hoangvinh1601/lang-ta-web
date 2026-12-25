import { trunkAt } from './village.js';
// What you do with your body at a place: where it stands and how it turns, second by second, which move it makes and what
// it holds (render/tools3d.js), and which villagers perform with you (cast). Plain numbers; the Godot build reads ACTS from village.json and does the same sums.
export const ACTS = {
  fish: { clip: 'fish', hold: 'rod', seconds: 3, out: 0.9 },               // at the end of the pier, facing the water
  plough: { clip: 'push', hold: 'plough', out: 0.4, loop: [4.2, 1.5], speed: 1.1 }, // one furrow, round, and the next; the buffalo goes ahead
  transplant: { clip: 'plant', hold: 'seedlings', out: -1.2, speed: -0.24 },  // backwards, a tuft at every step
  dance: { clip: 'dance', hold: 'fans', cast: ['lien-anh', 'lien-chi'] }, // on the stage, between the singers
  climb: { clip: 'climb', rise: 1.5, fall: 2.6 },                          // up the trunk on the side you came from, and there you stay until you let go (at.off: when)
  drink: { clip: 'eat', seconds: 1.6 },
  plot: { clip: 'plant', seconds: 1 }, harvest: { clip: 'harvest', seconds: 1 }, pile: { clip: 'pickup', seconds: 0.9 },
};
export const TUFT = 0.9; // seconds from one tuft of rice to the next

// How high up a tree you are; at: { tree (village.js TREES), rot, off? }
export function climbed({ tree, off }, t) { const { rise, fall } = ACTS.climb, up = (s) => Math.min(tree.top, Math.max(0, s) * rise); return off == null || t < off ? up(t) : Math.max(0, up(off) - (t - off) * fall); }

// at: the place {x, z, rot}, rot being where you face; t: seconds since the start. Returns {x, z, face, up}.
export function pose(kind, at, t) {
  const A = ACTS[kind], s = Math.sin(at.rot), c = Math.cos(at.rot);
  if (at.tree) { const up = climbed(at, t), m = trunkAt(at.tree, up + 0.8), out = at.tree.thick * at.tree.k + 0.38; return { x: m.x - s * out, z: m.z - c * out, face: at.rot, up }; } // your chest against the trunk, however it leans
  let along = A.out || 0, side = 0, turn = 0;
  if (A.loop) [along, side, turn] = furrow(A, t * A.speed); else if (A.speed) along += A.speed * t;
  return { x: at.x + s * along + c * side, z: at.z + c * along - s * side, face: at.rot + turn, up: 0 };
}
// How far it takes you in the next second, for the camera, which looks ahead: {x, y, z}. Not how fast you go just now: near the top of a tree that would place you up in the crown.
export function pace(kind, at, t) { const a = pose(kind, at, t), b = pose(kind, at, t + 1); return { x: b.x - a.x, y: b.up - a.up, z: b.z - a.z }; }
// A place d metres along the furrows: straight, a half circle to the left, straight back, and round again.
export function furrow({ out, loop: [len, r] }, d) {
  const half = len + Math.PI * r, k = d % (2 * half), back = k >= half, e = back ? k - half : k, a = Math.max(0, e - len) / r;
  const along = e < len ? e : len + Math.sin(a) * r, side = e < len ? 0 : r - Math.cos(a) * r;
  return back ? [out + len - along, 2 * r - side, Math.PI + a] : [out + along, side, a];
}

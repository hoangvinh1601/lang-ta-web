// What you do with your body at a place: where it stands and how it turns, second by second, which move it makes and what
// it holds (render/tools3d.js), and which villagers perform with you (cast). Plain numbers; the Godot build reads ACTS from village.json and does the same sums.
export const ACTS = {
  fish: { clip: 'fish', hold: 'rod', seconds: 3, out: 0.9 },               // at the end of the pier, facing the water
  plough: { clip: 'push', hold: 'plough', out: 0.4, loop: [4.2, 1.5], speed: 1.1 }, // one furrow, round, and the next; the buffalo goes ahead
  transplant: { clip: 'plant', hold: 'seedlings', out: -1.2, speed: -0.24 },  // backwards, a tuft at every step
  dance: { clip: 'dance', hold: 'fans', cast: ['lien-anh', 'lien-chi'] }, // on the stage, between the singers
  climb: { clip: 'climb', seconds: 3.4, out: -0.62, up: 1.3 },            // up the trunk, on the side you came from
  plot: { clip: 'plant', seconds: 1 }, harvest: { clip: 'harvest', seconds: 1 }, pile: { clip: 'pickup', seconds: 0.9 },
};
export const TUFT = 0.9; // seconds from one tuft of rice to the next

// at: the place {x, z, rot}, rot being where you face; t: seconds since the start. Returns {x, z, face, up}.
export function pose(kind, at, t) {
  const A = ACTS[kind], s = Math.sin(at.rot), c = Math.cos(at.rot);
  let along = A.out || 0, side = 0, turn = 0, up = 0;
  if (A.loop) [along, side, turn] = furrow(A, t * A.speed); else if (A.speed) along += A.speed * t;
  if (A.up) up = A.up * Math.min(1, t / 1.1, Math.max(0, (A.seconds - t) / 0.9));
  return { x: at.x + s * along + c * side, z: at.z + c * along - s * side, face: at.rot + turn, up };
}
// How fast it takes you along just now, for the camera: {x, y, z} in m/s.
export function pace(kind, at, t) { const a = pose(kind, at, t), b = pose(kind, at, t + 0.2); return { x: (b.x - a.x) * 5, y: (b.up - a.up) * 5, z: (b.z - a.z) * 5 }; }
// A place d metres along the furrows: straight, a half circle to the left, straight back, and round again.
export function furrow({ out, loop: [len, r] }, d) {
  const half = len + Math.PI * r, k = d % (2 * half), back = k >= half, e = back ? k - half : k, a = Math.max(0, e - len) / r;
  const along = e < len ? e : len + Math.sin(a) * r, side = e < len ? 0 : r - Math.cos(a) * r;
  return back ? [out + len - along, 2 * r - side, Math.PI + a] : [out + along, side, a];
}

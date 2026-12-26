// Going in at a door and out again. A house is a closed house for as long as you are outside it: no roof lifts, no wall
// goes. The room is a place of its own, shown alone. Between the two the picture goes dark for a blink, right on the
// threshold, and that is the only moment at which one is swapped for the other.
import { insideOf, WALLED } from './village.js';

export const SHUT = 0.16, OPEN = 0.24; // seconds to go dark, and to light up again
export const newDoor = () => ({ room: null, dark: 0, going: false });
const own = (P, x, z) => { const c = Math.cos(P.rot || 0), s = Math.sin(P.rot || 0); return [x * c - z * s, x * s + z * c]; };

// the building whose threshold you will be over just before it is dark
function ahead(D, p, vel) {
  const t = SHUT * 0.75, q = { x: p.x + vel.x * t, z: p.z + vel.z * t }, next = insideOf(q.x, q.z);
  const P = D.room || next; if (next === D.room) return false; const [x, z] = own(P, p.x - P.x, p.z - P.z); return z > 0 && Math.abs(x) < WALLED[P.kind].door / 2 + 0.3; // through its door, not up against a wall
}
// One step; true at the moment the two are swapped, when it is quite dark. In the room you are held on the threshold until then.
export function stepDoor(D, p, vel, dt) {
  if (D.room) { const P = D.room, W = WALLED[P.kind], [x, z] = own(P, p.x - P.x, p.z - P.z), over = z - (W.d / 2 - 0.05); if (over > 0 && Math.abs(x) < W.w / 2) { p.x -= Math.sin(P.rot || 0) * over; p.z -= Math.cos(P.rot || 0) * over; } }
  if (!D.going && D.dark === 0 && (insideOf(p.x, p.z) !== D.room || ahead(D, p, vel))) D.going = true;
  if (!D.going) { D.dark = Math.max(0, D.dark - dt / OPEN); return false; }
  D.dark = Math.min(1, D.dark + dt / SHUT); if (D.dark < 1) return false;
  const now = insideOf(p.x, p.z), swap = now !== D.room; D.room = now; D.going = false; return swap;
}
// the direction in which you look at a building's front: in the room and on stepping out alike, so "down" always leads out
export const facing = (P) => (P.rot || 0) + Math.PI;

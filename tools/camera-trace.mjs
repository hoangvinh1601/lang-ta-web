// Walks this build's camera and writes what it did, for the Godot build's test "same camera as the web build":
//   node tools/camera-trace.mjs ../lang-ta-godot/tests/camera_same_as_web.json
// Each: the steps [[x, z], …], the direction, then the camera: its place, how far it turned by itself, the building whose room it shows
import { writeFileSync } from 'node:fs';
import { follow, SOLIDS } from '../src/game/camera.js';
import { newDoor, stepDoor, facing } from '../src/game/door.js';
import { PROPS, stepPlayer, groundY, behindHedge, insideOf } from '../src/game/village.js';
for (const S of SOLIDS) for (const k of ['x', 'z', 'r', 'y0', 'y1']) if (S[k] !== undefined) S[k] = +S[k].toFixed(4); // as the Godot build reads them
for (const S of SOLIDS) if (S.h) S.h = S.h.map((p) => p.map((v) => +v.toFixed(4)));
let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), out = [], r = (v) => +v.toFixed(3), houses = PROPS.filter((p) => p.kind === 'house');
while (out.length < 120) {
  const n = out.length, H = houses[n % houses.length], near = n % 3, a = rnd() * 6.283, d = near ? 3 + rnd() * 5 : rnd() * 70, door = n % 5, t = H.rot || 0, f = door ? 0 : 4.5; // every fifth goes in at a door, every fifth out of one
  const [x, z] = door < 2 ? [H.x + Math.sin(t) * f + Math.cos(t) * 0.3, H.z + Math.cos(t) * f - Math.sin(t) * 0.3] : near ? [H.x + Math.cos(a) * d, H.z + Math.sin(a) * d] : [Math.cos(a) * d, Math.sin(a) * d]; if (behindHedge(x, z)) continue;
  let p = { x: r(x), z: r(z), face: 0 }; let yaw = r(door > 1 ? rnd() * 6.283 : door ? t : t + Math.PI); const go = yaw, D = newDoor(); D.room = insideOf(x, z); const secs = door < 2 ? 1.6 : n % 2 ? 0 : 1.2, c = {}, path = [[p.x, p.z]]; follow(c, { x: p.x, y: groundY(p.x, p.z), z: p.z }, yaw, 1 / 60, { room: D.room });
  for (let i = 0; i < secs * 60; i++) { const q = stepPlayer(p, Math.sin(go), Math.cos(go), 1 / 60, 0).p, was = p, left = D.room; p = { ...q, x: r(q.x), z: r(q.z) }; path.push([p.x, p.z]); const vel = { x: (p.x - was.x) * 60, z: (p.z - was.z) * 60 }; if (stepDoor(D, p, vel, 1 / 60)) yaw = facing(D.room || left); follow(c, { x: p.x, y: groundY(p.x, p.z), z: p.z }, yaw, 1 / 60, { vel, room: D.room }); }
  out.push([path, go, [c.x, c.y, c.z].map(r), r(c.off), c.room ? PROPS.indexOf(c.room) : -1]);
}
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.length, 'walks');

// Walks the web rules through a list of situations and writes where each ends, so the Godot build can be held to the same steps:
//   node tools/walk-cases.mjs tests/walk_cases.json ../lang-ta-godot/tests/walk_cases.json      (again after any change to the map or the rules)
import { writeFileSync } from 'node:fs';
import { TREES, walk, npcPos, NPCS, PROPS, SPAWN, RIVER, PATCHES } from '../src/game/village.js';
const sen = NPCS.find((n) => n.jump), rope = npcPos(sen, 0), friend = NPCS.find((n) => n.move.type === 'still' && !n.jump), f = npcPos(friend, 0), house = PROPS.find((p) => p.kind === 'house'), pond = PROPS.find((p) => p.water), dinh = PROPS.find((p) => p.kind === 'dinh'), boat = PROPS.find((p) => p.kind === 'boat' && p.z < 0), canal = PATCHES.find((p) => p.kind === 'shallow' && !p.r), plank = PATCHES.find((p) => p.kind === 'plank'), bed = PATCHES.find((p) => p.kind === 'bed' && !p.rot), by = { x: canal.x - canal.hw - 1.2, z: canal.z + 3 };
const palm = TREES.filter((t) => t.kind === 'dua' && t.x > RIVER.x1).sort((a, b) => a.x - b.x)[0];
const N = [0, -1], E = [1, 0], fps = (secs, rate) => [Math.round(secs * rate), 1 / rate];
const list = { // name: [start, clock, direction, frames, seconds a frame]
  'up the road': [SPAWN, 0, N, ...fps(3, 60)], 'up the road at 5 frames a second': [SPAWN, 0, N, ...fps(3, 5)], 'up the road at 4 frames a second, running': [{ ...SPAWN, sprint: true }, 0, N, ...fps(3, 4)],
  'into a house wall': [{ x: house.x - 8, z: house.z }, 0, E, ...fps(4, 60)], 'into a house wall at 4 frames a second': [{ x: house.x - 8, z: house.z }, 0, E, ...fps(4, 4)],
  'into a villager': [{ x: f.x, z: f.z + 4 }, 0, N, ...fps(2, 30)], 'into the turning rope': [{ x: rope.x, z: rope.z + 4 }, 1, N, ...fps(1.5, 30)], 'into the resting rope': [{ x: rope.x, z: rope.z + 4 }, sen.activity.busy + 1, N, ...fps(1.5, 30)],
  'over the bridge': [{ x: RIVER.x0 - 2, z: 0 }, 0, E, ...fps(3, 30)], 'swimming the river': [{ x: RIVER.x0 - 1, z: 20 }, 0, E, ...fps(1.5, 30)], 'the buffalo stays out of the river': [{ x: RIVER.x0 - 1, z: 20, ride: true }, 0, E, ...fps(2, 30)],
  'swimming under the bridge': [{ x: 41, z: 5 }, 0, N, ...fps(5, 30)], 'swimming into the bank under the bridge': [{ x: 39.5, z: 0.5, swim: true }, 0, [-1, 0], ...fps(2, 30)], 'against the rail of the bridge': [{ x: 40, z: 0 }, 0, [0.4, 1], ...fps(2, 30)],
  'the buffalo stays out of a house': [{ x: dinh.x, z: dinh.z + 9, ride: true }, 0, N, ...fps(3, 30)], 'swimming along a boat': [{ x: boat.x - 1.9, z: boat.z + 4 }, 0, N, ...fps(4, 30)],
  'wading in the pond': [{ x: pond.x, z: pond.z + pond.water }, 0, N, ...fps(1.5, 30)], 'the edge of the island': [{ x: 0, z: 70 }, 0, [0, 1], ...fps(8, 20)], 'aslant between the trees': [{ x: -20, z: 60 }, 0, [0.8, 0.6], ...fps(6, 30)],
  'through the canal': [by, 0, E, ...fps(1.2, 30)], 'over the canal in a running jump': [{ ...by, sprint: true, hop: true }, 0, E, ...fps(1.2, 30)], 'over the plank': [{ x: by.x, z: plank.z }, 0, E, ...fps(1.2, 30)],
  'a leap from a palm on the bank': [{ x: palm.x - 0.6, z: palm.z, air: palm.top, up: 3.2, kx: -5 }, 0, [0, 0], ...fps(2, 30)],
  'among the vegetables': [{ x: bed.x, z: bed.z - bed.hd - 0.6 }, 0, [0, 1], ...fps(0.6, 30)], 'a jump on the spot': [SPAWN, 0, [0, 0], ...fps(0.4, 30)].map((v, i) => (i ? v : { ...SPAWN, hop: true })),
};
export const cases = Object.entries(list).map(([name, [start, t, [mx, mz], frames, dt]]) => {
  let p = { x: start.x, z: start.z, sprint: !!start.sprint, ride: !!start.ride, hop: !!start.hop, swim: !!start.swim, air: start.air ?? null, up: start.up ?? null, kx: start.kx ?? 0 }, hit = 0;
  for (let i = 0; i < frames; i++) { const r = walk(p, mx, mz, dt, t + i * dt); p = r.p; if (r.event) hit++; }
  return { name, x: +start.x.toFixed(4), z: +start.z.toFixed(4), sprint: !!start.sprint, ride: !!start.ride, hop: !!start.hop, swim: !!start.swim, ...(start.air && { air: +start.air.toFixed(4), up: start.up, kx: start.kx }), t, mx, mz, frames, dt, end: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), swim: p.swim, wade: p.wade, on: p.on, air: p.air == null ? null : +p.air.toFixed(2), hit } };
});
for (const f of process.argv[1].endsWith('walk-cases.mjs') ? process.argv.slice(2) : []) writeFileSync(f, '[\n' + cases.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');

import test from 'node:test';
import assert from 'node:assert/strict';
import { BOATS, DUCKS, lap, boatAt, duckling, row } from '../src/game/drift.js';
import { RIVER, PROPS, placeAt, walk } from '../src/game/village.js';

test('what drifts goes on evenly, faces the way it goes, and stays in the water clear of the bridge and the moored boats', () => {
  const still = PROPS.filter((p) => ['boat', 'bridge'].includes(p.kind) && p.x < 45);
  for (const [c, hull] of [...BOATS.map((b) => [b, [[2.75, 0.02], [1.9, 0.36], [0.3, 0.7], [-2.3, 0.44]]]), [DUCKS, [[0.4, 0.05], [0, 0.25]]]]) for (let d = 0; d < 200; d += 0.1) {
    const q = lap(c, d), n = lap(c, d + 0.1), step = Math.hypot(n.x - q.x, n.z - q.z), f = [Math.sin(q.face), Math.cos(q.face)];
    assert.ok(step > 0.09 && step < 0.101, `bước ${step} ở ${d}`); assert.ok((n.x - q.x) * f[0] + (n.z - q.z) * f[1] > 0.098, `đi lùi ở ${d}`);
    for (const [long, wide] of hull) for (const k of [-1, 1]) {
      const x = q.x + f[0] * long + f[1] * wide * k, z = q.z + f[1] * long - f[0] * wide * k; assert.ok(x > RIVER.x0 && x < RIVER.x1, `lên bờ ở ${d}`);
      for (const p of still) assert.ok(Math.abs(z - p.z) > (p.kind === 'bridge' ? RIVER.bridge : 2.6), `đụng ${p.kind} ở ${d}`);
    }
  }
});

// As drawn: the tied-up hull is half an egg 0.96 by 2.56, the rowed one the outline in drift3d.js; the swimmer's head is a ball 0.42 wide, 0.62 ahead (chibi.glb).
test('a swimmer comes up against every boat and every duck, from all sides, and no part of the head or body goes into it', () => {
  const RIM = [[-2.3, 0.44], [-1.5, 0.64], [-0.3, 0.68], [0.9, 0.6], [1.9, 0.36], [2.75, 0.02]], wide = (z) => { const i = RIM.findIndex(([a]) => a > z); if (i < 1) return -1; const [[a, u], [b, v]] = [RIM[i - 1], RIM[i]]; return u + (v - u) * (z - a) / (b - a); };
  const moored = PROPS.filter((p) => p.kind === 'boat' && p.x < 45), what = [...moored.map((p) => [`thuyền neo ${p.z}`, () => ({ x: p.x, z: p.z, face: p.rot }), (z) => (Math.abs(z) < 2.56 ? 0.96 * Math.sqrt(1 - (z / 2.56) ** 2) : -1)]),
    ...BOATS.map((_, i) => [`thuyền chèo ${i}`, () => boatAt(i), wide]), ...[0, 3].map((i) => [`vịt ${i}`, (t) => duckling(i, t), (z) => (Math.abs(z) < 0.3 ? 0.12 : -1)])];
  for (const [name, at, half] of what) for (let k = 0; k < 24; k++) {
    let t = k * 3; const a = k * Math.PI / 12, c = at(t), wet = (v) => Math.max(RIVER.x0 + 0.2, Math.min(RIVER.x1 - 0.2, v)); let p = { ...placeAt({}, wet(c.x + Math.sin(a) * 4), c.z + Math.cos(a) * 4, true), ride: false, yaw: 0 }, hit = false;
    for (let i = 0; i < 260; i++) {
      const q = at(t); t += 1 / 60; row(1 / 60, { x: p.x, z: p.z, wet: true }); p = walk(p, q.x - p.x, q.z - p.z, 1 / 60, t).p; if (!p.swim) break; hit ||= p.hit?.kind === (name.startsWith('vịt') ? 'duck' : 'boat');
      const B = at(t); for (const [ahead, r] of [[0, 0.3], [0.62, 0.36]]) { const dx = p.x + Math.sin(p.face) * ahead - B.x, dz = p.z + Math.cos(p.face) * ahead - B.z, x = dx * Math.cos(B.face) - dz * Math.sin(B.face), z = dx * Math.sin(B.face) + dz * Math.cos(B.face); let far = Math.abs(x) < half(z) ? 0 : 9; for (let e = -2.8; e <= 2.8; e += 0.05) if (half(e) >= 0) far = Math.min(far, Math.hypot(Math.max(0, Math.abs(x) - half(e)), z - e)); assert.ok(far > r - 0.03, `${name}, hướng ${k * 15}: ${ahead ? 'đầu' : 'người'} vào trong ${(r - far).toFixed(2)} m`); }
    }
    assert.ok(hit || !p.swim, `${name}, hướng ${k * 15}: không chạm tới`);
  }
});

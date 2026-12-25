import test from 'node:test';
import assert from 'node:assert/strict';
import { BOATS, DUCKS, lap } from '../src/game/drift.js';
import { RIVER, PROPS } from '../src/game/village.js';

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

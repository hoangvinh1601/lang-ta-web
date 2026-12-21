// Every model file we ship stands on the ground: its lowest point is at y = 0 (kitPiece also lifts
// anything that is not), so nothing floats or sinks. The pagoda is the one exception on purpose: it
// stands at water level and its stone base goes under the pond.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const glbJson = (f) => { const b = readFileSync(f); const n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()); };
const minY = (j) => Math.min(...j.meshes.flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION].min[1])));

test('Polygon World pieces sit on the ground', () => {
  const dir = new URL('../assets/models/pw/', import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.glb') && f !== 'chua-mot-cot.glb')) {
    assert.ok(Math.abs(minY(glbJson(new URL(f, dir)))) < 1e-3, `${f} floats or sinks`);
  }
});

test('the pagoda stands at water level with its base under the pond', () => {
  const j = glbJson(new URL('../assets/models/pw/chua-mot-cot.glb', import.meta.url));
  assert.ok(minY(j) < 0, 'base goes below the water');
});

test('every model the village asks for exists', () => {
  const src = readFileSync(new URL('../src/render/village3d.js', import.meta.url), 'utf8');
  const names = [...src.matchAll(/'((?:pw|nature)\/[\w-]+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 10);
  for (const n of names) readFileSync(new URL(`../assets/models/${n}.glb`, import.meta.url));
});

// Every model the village asks for is there, stands on the ground (its foot at most a hand below), and is our own work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const glbJson = (f) => { const b = readFileSync(f); const n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()); };
const minY = (j) => Math.min(...j.nodes.filter((n) => n.mesh !== undefined && !n.translation).map((n) => j.meshes[n.mesh]).flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION].min[1])));

test('every model the village asks for exists', () => {
  const src = readFileSync(new URL('../src/render/world3d.js', import.meta.url), 'utf8');
  const names = src.match(/const VN = \[(.*?)\]/)[1].match(/[\w-]+/g); assert.ok(names.length > 15);
  for (const n of names) assert.ok(Math.abs(minY(JSON.parse(readFileSync(new URL(`../assets/models/vn/${n}.gltf`, import.meta.url))))) < (n === 'chua' ? 1 : 0.4), `${n} stands on the ground`);
  const have = new Set(glbJson(new URL('../assets/models/cay/cay.glb', import.meta.url)).nodes.map((n) => n.name)); // our plants, in one file
  const plants = [...src.matchAll(/'((?:dua|cau|chuoi|tre|bui|rao|co|hoa|rau|lua|da)-[\w-]+|xoai|cay-tron|mon|sen|da)'/g)].map((m) => m[1]); assert.ok(plants.length > 25);
  for (const n of plants) assert.ok(have.has(n), n);
  for (const n of ['dua-1', 'cau-1', 'chuoi-1', 'xoai', 'cay-tron', 'da', 'bui-1', 'rao-dam-but']) assert.ok(have.has(n + '~') && have.has(n + '~~'), `${n} has its lighter forms`);
});

test('no model from Polygon World: its licence does not allow files anyone can download', () => assert.ok(!existsSync(new URL('../assets/models/pw', import.meta.url))));

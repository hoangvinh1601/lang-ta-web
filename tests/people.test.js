// The villagers' meshes: closed (no slit to look through) and complete (every look finds all its pieces).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pieces, colours } from '../src/game/dress.js';
import { NPCS } from '../src/game/village.js';
import { AVATAR_OPTIONS as OPTIONS } from '../src/game/avatar.js';

const file = readFileSync(new URL('../assets/models/rig/chibi.glb', import.meta.url)), jsonLength = file.readUInt32LE(12), J = JSON.parse(file.toString('utf8', 20, 20 + jsonLength)), bin = 28 + jsonLength;
const KIND = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
function read(i, size) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], [fn, bytes] = KIND[a.componentType], step = v.byteStride || bytes * size, at = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, k) => Array.from({ length: size }, (_, j) => file[fn](at + k * step + j * bytes)));
}
const FLAT = /^(mat|may|mieng|ma)-/; // eyes, brows, mouth and cheeks are thin stickers on the face
// edges that belong to one triangle only, once points in the same place count as one
function open({ primitives }) {
  const id = new Map(), edges = new Map(); let tris = 0;
  for (const p of primitives) {
    const at = read(p.attributes.POSITION, 3).map((q) => { const k = q.map((v) => Math.round(v * 1e5)).join(); if (!id.has(k)) id.set(k, id.size); return id.get(k); }), ix = read(p.indices, 1).flat().map((i) => at[i]);
    for (let i = 0; i < ix.length; i += 3) for (const [a, b] of [[ix[i], ix[i + 1]], [ix[i + 1], ix[i + 2]], [ix[i + 2], ix[i]]]) if (a !== b) { const k = a < b ? `${a},${b}` : `${b},${a}`; edges.set(k, (edges.get(k) || 0) + 1); }
    tris += ix.length / 3;
  }
  return { gaps: [...edges.values()].filter((n) => n === 1).length, tris };
}
const mesh = new Map(J.meshes.map((m) => [m.name, m]));

test('every solid piece of a villager is closed: no open edge anywhere', () => {
  const bad = [...mesh.values()].filter((m) => !FLAT.test(m.name)).map((m) => [m.name, Math.min(open(m).gaps, open({ primitives: m.primitives.filter((p) => J.materials[p.material].name !== 'trim') }).gaps)]).filter(([, n]) => n); // the edging down a shirt front is a thin strip laid on the closed shirt
  assert.deepEqual(bad, []);
});

test('every look a player can make, and every villager, finds all its pieces and a colour for each', () => {
  const id = (list) => list.map(([v]) => v), looks = NPCS.map((n) => n.look);
  for (const outfit of id(OPTIONS.outfit)) for (const body of ['nam', 'nu']) for (const [k, list] of Object.entries(OPTIONS)) for (const v of id(list)) looks.push({ outfit, body, [k]: v });
  assert.ok(looks.length > 200);
  let most = 0;
  for (const l of looks) {
    const paint = colours(l); let tris = 0;
    for (const n of pieces(l)) {
      assert.ok(mesh.has(n), `${n} for ${JSON.stringify(l)}`);
      for (const p of mesh.get(n).primitives) assert.ok(Number.isFinite(paint[J.materials[p.material].name]), `${n}: no colour for ${J.materials[p.material].name}`);
      tris += open(mesh.get(n)).tris;
    }
    most = Math.max(most, tris);
  }
  assert.ok(most < 8000, `${most} faces`); // one villager stays light enough for a phone
});

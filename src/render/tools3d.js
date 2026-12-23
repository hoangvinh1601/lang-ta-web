// What people hold while they work: the fishing rod, the plough behind the buffalo, a bundle of seedlings, two fans.
// Each is made of plain parts, in the frame of the body (feet at 0, facing +z) or of a hand; the Godot build gets the
// same ones with world.bin (tools/export-world.mjs).
import { THREE, part } from './models.js';
import { gather, piece } from './kit.js';

const stick = (a, b, r, color) => { // a round stick from a to b
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = part(new THREE.CylinderGeometry(r, r, d.length(), 7), color);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
const group = (...parts) => { const g = new THREE.Group(); for (const p of parts) g.add(p); return g; }, BAMBOO = 0xa8823f, WOOD = 0x7a4b1f;
const fan = () => { // half a circle of paper on bamboo ribs, opening away from the hand
  const g = group(); for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.2875, leaf = part(new THREE.BoxGeometry(0.115, 0.27, 0.012), i % 2 ? 0xf0563f : 0xffd54a, Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0); leaf.rotation.z = -a; g.add(leaf, stick([0, 0, 0.012], [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.012], 0.007, WOOD)); }
  g.rotation.x = Math.PI / 2; return group(g); // spread upwards from the fist, its face to who watches
};
export const HOLD = {
  rod: { body: () => group(stick([0.3, 0.75, 0.15], [0.3, 1.95, 2.3], 0.022, BAMBOO), stick([0.3, 1.95, 2.3], [0.3, 0.02, 2.75], 0.006, 0xf5f5f5), part(new THREE.SphereGeometry(0.09, 8, 6), 0xeb4b3d, 0.3, -0.02, 2.75)) },
  plough: { body: () => group(stick([-0.22, 0.95, 0.42], [0, 0.5, 0.85], 0.035, WOOD), stick([0.22, 0.95, 0.42], [0, 0.5, 0.85], 0.035, WOOD), stick([0, 0.62, 0.75], [0, 0.02, 1.15], 0.05, WOOD), stick([0, 0.3, 1.0], [0, 0.62, 1.9], 0.04, WOOD),
    Object.assign(part(new THREE.ConeGeometry(0.16, 0.42, 4), 0x8d959c, 0, 0.06, 1.28), {}).rotateX(Math.PI / 2 + 0.35), ...[-0.42, 0.42].map((x) => stick([0, 0.62, 1.9], [x, 0.85, 2.7], 0.018, 0xd8c48a))) },
  seedlings: { handL: () => group(...Array.from({ length: 7 }, (_, i) => stick([0, 0, 0], [Math.sin(i * 2.4) * 0.09, 0.34 + (i % 3) * 0.04, Math.cos(i * 2.4) * 0.09], 0.014, i % 2 ? 0x7cc24a : 0x5fae3c))) },
  fans: { handR: fan, handL: fan },
};
// The thing itself, a mesh for each place it is held at: { body?, handR?, handL? }
export const hold = (name) => Object.fromEntries(Object.entries(HOLD[name]).map(([k, make]) => [k, piece(gather(make()))]));

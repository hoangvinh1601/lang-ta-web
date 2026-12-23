// The furniture you can buy and put in your house: table and chairs, bamboo bed, altar, Đông Hồ painting, lotus vase, oil
// lamp. Where each piece goes is in game/life.js (DECOR_SLOTS).
import { THREE, part, tpart } from './models.js';

const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (t, b, h, s = 12) => new THREE.CylinderGeometry(t, b, h, s);
const WOOD = 0x8a5a2b, DARK = 0x5a3519;

export const FURNITURE = {
  'ban-ghe'() {
    const g = new THREE.Group();
    g.add(tpart(B(1.8, 0.12, 1.1), 'planks', '#9a6a3a', 0, 0.85, 0));
    for (const [x, z] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) g.add(part(C(0.05, 0.05, 0.8, 6), WOOD, x, 0.4, z));
    for (const x of [-1.3, 1.3]) {
      g.add(part(B(0.55, 0.08, 0.55), WOOD, x, 0.5, 0));
      for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.add(part(C(0.04, 0.04, 0.5, 6), DARK, x + dx, 0.25, dz));
      g.add(part(B(0.08, 0.6, 0.55), WOOD, x + (x < 0 ? -0.25 : 0.25), 0.8, 0));
    }
    return g;
  },
  'chong-tre'() {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) g.add(part(C(0.07, 0.07, 2.2, 8), 0xc9b35a, 0, 0.5, -0.6 + i * 0.15)).children.at(-1).rotation.z = Math.PI / 2;
    for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) g.add(part(C(0.06, 0.06, 0.5, 6), 0xa8923f, x, 0.25, z));
    return g;
  },
  'ban-tho'() {
    const g = new THREE.Group();
    g.add(tpart(B(1.8, 1.1, 0.7), 'planks', '#7a2f1f', 0, 0.55, 0));
    g.add(part(B(1.9, 0.08, 0.8), 0xc0392b, 0, 1.14, 0));
    g.add(part(C(0.14, 0.18, 0.25, 12), 0xd4af37, 0, 1.3, 0));
    for (const x of [-0.6, 0.6]) g.add(part(C(0.05, 0.05, 0.5, 8), 0xd4af37, x, 1.4, 0));
    for (const x of [-0.3, 0.3]) g.add(part(new THREE.SphereGeometry(0.12, 10, 8), 0xff8c1a, x, 1.3, 0.15));
    return g;
  },
  'tranh-dong-ho'() { // a framed woodblock-style picture: a spotted pig, the sun and a lotus stalk in bright folk colours
    const g = new THREE.Group(), dab = (r, color, x, y, z, kx = 1) => { const m = part(new THREE.CircleGeometry(r, 18), color, x, y, z); m.scale.x = kx; g.add(m); };
    g.add(part(B(1.5, 1.15, 0.06), 0x7a1d16)); g.add(part(B(1.35, 1, 0.02), 0xf4e3c1, 0, 0, 0.035));
    dab(0.22, 0x2b2b2b, -0.12, -0.1, 0.05, 1.6); dab(0.13, 0x2b2b2b, -0.46, 0.02, 0.052); for (const [x, y] of [[-0.24, -0.04], [0, -0.16], [0.1, 0]]) dab(0.055, 0xf4e3c1, x, y, 0.056);
    dab(0.13, 0xc0392b, 0.42, 0.24, 0.05); g.add(part(B(0.04, 0.42, 0.01), 0x3fae4f, 0.42, -0.1, 0.05)); return g;
  },
  'binh-hoa'() {
    const g = new THREE.Group();
    g.add(part(C(0.18, 0.25, 0.6, 14), 0x2f80ed, 0, 0.3, 0));
    for (let i = 0; i < 3; i++) { g.add(part(C(0.02, 0.02, 0.6, 5), 0x3fae4f, (i - 1) * 0.12, 0.85, 0)); g.add(part(new THREE.SphereGeometry(0.13, 10, 8), 0xff8fb1, (i - 1) * 0.12, 1.18, 0)); }
    return g;
  },
  'den-dau'() {
    const g = new THREE.Group();
    g.add(part(C(0.12, 0.16, 0.12, 12), 0xd4af37, 0, 0.06, 0));
g.add(part(new THREE.SphereGeometry(0.14, 12, 10), 0xffe08a, 0, 0.25, 0));
    g.add(part(C(0.05, 0.08, 0.25, 10), 0xffffff, 0, 0.45, 0));
    return g;
  },
};

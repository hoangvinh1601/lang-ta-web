// The furniture you can buy and put in your house: table and chairs, bamboo bed, altar, Đông Hồ painting, lotus vase, oil
// lamp; and what only the villagers have at home (game/village.js HAS), much of it known from outside. Where each piece goes is in game/life.js (DECOR_SLOTS).
import { THREE, part, tpart } from './models.js';
import { HOLD } from './tools3d.js';
import { wheelStand } from './drift3d.js';
import { PROP, duck } from './world3d.js';

const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (t, b, h, s = 12) => new THREE.CylinderGeometry(t, b, h, s);
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }, all = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const PROP_ = (kind) => () => PROP[kind](); // these stand outdoors too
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
  gom: PROP_('pots'), 'ban-caro': PROP_('caro-table'), 'o-quan': PROP_('oaq-board'), vit: () => duck(),
  trong: () => all(at(HOLD.trong.body(), 0, 0, -0.72)),
  'chong-chong': () => { const g = all(wheelStand()), sail = B(0.3, 0.07, 0.01); [[-0.3, 0.95], [0.3, 1.05], [0, 1.3]].forEach(([x, y], k) => { g.add(at(part(C(0.012, 0.012, y - 0.3, 5), 0xa8823f), x / 2, (y + 0.3) / 2, 0, 0, 0, -x / (y - 0.3))); for (let i = 0; i < 4; i++) g.add(at(part(sail, [0xeb4b3d, 0xffd54a, 0x2f80ed][(k + i) % 3]), x, y, 0.03, 0, 0, i * 0.785)); }); return g; },
  non() { const g = all(part(B(1.5, 0.05, 0.05), WOOD, 0, 2.1, 0.03), part(B(1.5, 0.05, 0.05), WOOD, 0, 1.3, 0.03)); for (let i = 0; i < 6; i++) g.add(at(tpart(new THREE.ConeGeometry(0.33, 0.22, 18), 'straw', '#f3d27a'), (i % 3 - 1) * 0.68, i < 3 ? 2 : 1.2, 0.14, 1.35)); return g; },
  'cau-doi'() { const g = new THREE.Group(); for (const x of [-0.5, 0.5]) { g.add(part(B(0.4, 1.5, 0.03), 0xc8322b, x, 1.65, 0.02)); for (const y of [0.92, 2.38]) g.add(at(part(C(0.03, 0.03, 0.5, 8), 0xd4af37), x, y, 0.03, 0, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) g.add(at(part(B(0.17, 0.035, 0.01), 0xffd54a), x, 2.12 - i * 0.32, 0.04, 0, 0, 0.4), at(part(B(0.17, 0.035, 0.01), 0xffd54a), x, 2.05 - i * 0.32, 0.04, 0, 0, -0.5), part(B(0.035, 0.2, 0.01), 0xffd54a, x, 2.08 - i * 0.32, 0.041)); } return g; },
  'ban-viet': () => all(tpart(B(1.2, 0.08, 0.65), 'planks', '#9a6a3a', 0, 0.38, 0), ...[-0.5, 0.5].map((x) => part(B(0.07, 0.35, 0.55), WOOD, x, 0.17, 0)), part(B(0.5, 0.012, 0.4), 0xfff6dc, 0.1, 0.427, 0), part(C(0.09, 0.09, 0.05, 12), 0x2b2b2b, -0.35, 0.445, -0.1), at(part(C(0.012, 0.012, 0.34, 6), 0x7a1d16), 0.42, 0.44, 0, Math.PI / 2)),
  'can-cau': () => all(...[0, 0.16, 0.34].map((z, i) => at(part(C(0.012, 0.028, 2.5, 6), [0xa8823f, 0xc9a04a, 0x8cc63f][i]), -0.14, 1.23, z, 0, 0, 0.13))),
  ro: () => all(part(C(0.34, 0.24, 0.36, 14), 0xd9a441, 0, 0.18, 0), part(C(0.3, 0.3, 0.02, 14), 0xf1d9a0, 0, 0.355, 0), at(part(new THREE.TorusGeometry(0.34, 0.025, 6, 18), 0xb98352), 0, 0.36, 0, Math.PI / 2)),
  dieu() { const g = new THREE.Group(), tone = (c, ...p) => part(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.02, bevelEnabled: false }), c); g.add(tone(0xeb4b3d, [0, 0.55], [-0.45, 0.1], [0, 0.1]), tone(0xffd54a, [0, 0.55], [0, 0.1], [0.45, 0.1]), tone(0xffd54a, [-0.45, 0.1], [0, -0.6], [0, 0.1]), tone(0xeb4b3d, [0.45, 0.1], [0, 0.1], [0, -0.6])); for (let i = 0; i < 4; i++) g.add(at(part(B(0.14, 0.09, 0.015), i % 2 ? 0x2f80ed : 0xff8f3a), Math.sin(i * 1.4) * 0.07, -0.68 - i * 0.13, 0.01, 0, 0, i % 2 ? 0.4 : -0.4)); return g; },
  'co-hoi': () => all(part(C(0.16, 0.2, 0.3, 12), 0xc98f4a, 0, 0.15, 0), ...['co-do', 'co-xanh', 'co-do'].map((k, i) => at(HOLD[k].handR(), 0, 0.35, 0, 0, i * 2.1, 0.22))),
  lua: () => all(part(C(0.1, 0.2, 0.5, 9), 0xd9b04a, 0, 0.25, 0), part(C(0.3, 0.1, 0.45, 9), 0xf0c84e, 0, 0.72, 0), part(C(0.12, 0.12, 0.06, 9), 0x8a5a2b, 0, 0.5, 0)),
  'o-rom': () => all(part(C(0.5, 0.62, 0.12, 14), 0xe0b95a, 0, 0.06, 0), at(part(new THREE.TorusGeometry(0.5, 0.1, 6, 16), 0xd0a546), 0, 0.12, 0, Math.PI / 2)),
  vai: () => all(tpart(B(1.3, 0.08, 0.6), 'planks', '#9a6a3a', 0, 0.36, 0), ...[-0.55, 0.55].map((x) => part(B(0.07, 0.34, 0.5), WOOD, x, 0.16, 0)), ...[[0xeb4b3d, 0, -0.17], [0x2f80ed, 0, 0.03], [0x3fae4f, 0, 0.23], [0xffd54a, 1, -0.07], [0xb5478a, 1, 0.13]].map(([c, up, z]) => at(part(C(0.1, 0.1, 1, 12), c), 0, 0.5 + up * 0.17, z, 0, 0, Math.PI / 2))),
};

// How that looks (game/drift.js says where): two sampans with who rows them, a duck with her young, a wedge of egrets, the
// five-coloured flags of a festival on the bridge, and the burst of paper when somebody has won. Flat colours, a few draws.
import { THREE, part } from './models.js';
import { gather, piece } from './kit.js';
import { chibi, animateChibi } from './people.js';
import { BOATS, DUCKS, EGRETS, lap, egret } from '../game/drift.js';

const v2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
export function sampan(second) { // its water line at 0, its bow towards +z
  const g = new THREE.Group(), wide = [0.02, 0.36, 0.6, 0.68, 0.64, 0.44], at = [2.75, 1.9, 0.9, -0.3, -1.5, -2.3], rise = [0.62, 0.36, 0.24, 0.2, 0.24, 0.44], p = [], idx = [];
  at.forEach((z, i) => { const w = wide[i], y = rise[i]; p.push(-w, y, z, -w * 0.62, y - 0.42, z, w * 0.62, y - 0.42, z, w, y, z, w * 0.84, y, z, w * 0.52, 0.06 + y * 0.3, z, -w * 0.52, 0.06 + y * 0.3, z, -w * 0.84, y, z); }); // out, down, under, up, over the rim and down inside
  for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + (k + 1) % 8; idx.push(a, a + 8, b, b, a + 8, b + 8); }
  const e = 40; for (const [a, b, c] of [[0, 1, 7], [1, 6, 7], [1, 2, 6], [2, 5, 6], [2, 3, 5], [3, 4, 5]]) idx.push(e + a, e + c, e + b);
  const strip = (from, color) => { const geo = new THREE.BufferGeometry(), keep = []; for (let q = 0; q < idx.length; q += 3) { const k = q < 240 ? Math.floor(q / 6) % 8 : -1; if (from(k)) keep.push(idx[q], idx[q + 1], idx[q + 2]); } geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(keep); const flat = geo.toNonIndexed(); flat.computeVertexNormals(); g.add(part(flat, color)); };
  strip((k) => k < 3, second ? 0x2b7fb8 : 0x8a4a2a); strip((k) => k === 3 || k === 7, 0xf6e6c0); strip((k) => k > 3 && k < 7, 0xb98352); // hull, a light rim, planks
  const arch = new THREE.Shape(); arch.absarc(0, 0, 0.72, 0, Math.PI, false); arch.lineTo(-0.66, 0); arch.absarc(0, 0, 0.66, Math.PI, 0, true);
  const roof = part(new THREE.ExtrudeGeometry(arch, { depth: 1.35, bevelEnabled: false, curveSegments: 10 }), 0xd9a441, 0, 0.22, -0.65); g.add(roof); for (const z of [-0.66, 0, 0.66]) { const rib = part(new THREE.TorusGeometry(0.735, 0.028, 5, 12, Math.PI), 0x9a6a30, 0, 0.22, z); g.add(rib); }
  for (let i = 0; i < 7; i++) g.add(part(new THREE.SphereGeometry(0.17, 9, 7), second ? [0xff7a2f, 0xffa62b][i % 2] : [0xf06fa0, 0xffd54a, 0xff8f5a][i % 3], [-0.2, 0.2, 0][i % 3], 0.3 + (i > 4 ? 0.2 : 0), 1.0 + Math.floor(i / 2) * 0.2)); // pumpkins, or flowers for the market
  return g;
}
export const oar = () => { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.025, 0.03, 2.5, 6), 0xb98352, 0, -0.35, 0), part(new THREE.BoxGeometry(0.2, 0.7, 0.04), 0xf6e6c0, 0, -1.75, 0)); return g; };
// A square of five colours, one in the other, blown out from its pole; kit.js moves it by `sway`
export function festival() {
  const M = { p: [], n: [], c: [], sway: [], roof: [], i: [] }, n = 10, size = 1.15, col = [0xe23b2e, 0xffd23f, 0x2f80ed, 0xfaf4e4, 0x2fa35a].map((c) => new THREE.Color(c)), z = (u) => 0.1 * u * Math.sin(u * 7);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = col[Math.floor(Math.max(Math.abs(i - 4.5), Math.abs(j - 4.5)))]; for (const s of [1, -1]) { const b = M.sway.length;
    for (const [a, h] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const u = (i + a) / n, d = (z(u + 0.01) - z(u - 0.01)) / 0.02 / size, l = Math.hypot(1, d); M.p.push(0.04 + u * size, 3.05 - ((j + h) / n) * size - u * 0.12, z(u) + s * 0.004); M.n.push(-d / l * s, 0.35, s / l); M.c.push(c.r, c.g, c.b); M.sway.push(u); M.roof.push(0); }
    M.i.push(...(s > 0 ? [b, b + 2, b + 1, b, b + 3, b + 2] : [b, b + 1, b + 2, b, b + 2, b + 3])); } }
  const pole = gather(part(new THREE.CylinderGeometry(0.035, 0.045, 3.3, 7), 0xb98352, 0, 1.65, 0)), b = M.sway.length; for (const k of ['p', 'n', 'c', 'sway', 'roof']) M[k].push(...pole[k]); M.i.push(...pole.i.map((q) => q + b)); return M;
}
export function wings() { // an egret from above and below: a slim white body, wings with grey tips; x says how far a point beats
  const g = new THREE.BufferGeometry(), P = [], C = [], t = (color, ...q) => { for (const k of [q, [q[0], q[2], q[1]]]) for (const [x, y, z] of k) { P.push(x, y, z); C.push(...color); } }, W = [1, 1, 1], G = [0.42, 0.47, 0.55];
  for (const s of [-1, 1]) { t(W, [0, 0, 0.18], [s * 0.62, 0, 0.12], [0, 0, -0.2]); t(W, [s * 0.62, 0, 0.12], [s * 0.6, 0, -0.16], [0, 0, -0.2]); t(G, [s * 0.62, 0, 0.12], [s * 1.02, 0, -0.14], [s * 0.6, 0, -0.16]); }
  t(W, [-0.07, 0.01, 0.2], [0.07, 0.01, 0.2], [0, 0.01, 0.72]); t([1, 0.72, 0.2], [-0.03, 0.01, 0.7], [0.03, 0.01, 0.7], [0, 0.01, 0.95]); t(W, [-0.07, 0.01, 0.2], [0.07, 0.01, 0.2], [0, 0.01, -0.5]); t(G, [-0.03, 0, -0.45], [0.03, 0, -0.45], [0, 0, -0.95]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const TIME = { value: 0 };

// duck: the model of the ducks on the pond. Returns tick(t, dt, you, reach): you { x, z, wet }, reach: how far people are drawn
export function createDrift(scene, duck) {
  const all = new THREE.Group(); scene.add(all);
  const boats = BOATS.map((B, i) => { const g = new THREE.Group(), hull = piece(gather(sampan(i)), false), c = chibi({ ...B.look, ring: null }), blade = piece(gather(oar()), false); c.position.set(0, 0.3, -1.75); blade.position.set(0.42, 1.25, -1.35); g.add(hull, c, blade); c.userData.mark.visible = false; all.add(g); return { B, g, c, blade, d: B.from }; });
  const young = piece(duck, false), ducks = new THREE.InstancedMesh(young.geometry, young.material, DUCKS.n), birdMat = new THREE.MeshBasicMaterial({ vertexColors: true }), birds = new THREE.InstancedMesh(wings(), birdMat, EGRETS.n), M = new THREE.Matrix4(), at = new THREE.Object3D();
  birdMat.onBeforeCompile = (sh) => { sh.uniforms.TIME = TIME; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float TIME;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat beat = sin(TIME * 7. + float(gl_InstanceID) * 1.3) * smoothstep(-.6, .4, sin(TIME * .7 + float(gl_InstanceID) * .4)); transformed.y += abs(position.x) * (.12 + beat * .5);'); };
  ducks.frustumCulled = birds.frustumCulled = false; all.add(ducks, birds);
  const put = (mesh, i, q, y, k) => { at.position.set(q.x, y, q.z); at.rotation.set(0, q.face, 0); at.scale.setScalar(k); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); };
  return { group: all, tick(t, dt, you, reach) {
    TIME.value = t;
    for (const b of boats) {
      const q = lap(b.B, b.d), far = Math.hypot(q.x - you.x, q.z - you.z); if (!(you.wet && far < 4)) b.d += b.B.speed * dt; // it waits for who swims in its way
      b.g.visible = far < reach * 1.4; if (!b.g.visible) continue; const pull = Math.sin(b.d * 2.4);
      b.g.position.set(q.x, 0.1 + Math.sin(t * 1.3 + b.d) * 0.025, q.z); b.g.rotation.set(Math.sin(t * 1.1) * 0.012, q.face, Math.sin(t * 0.9) * 0.025);
      animateChibi(b.c, t, false, 'fish'); b.c.rotation.x = 0.1 + pull * 0.09; b.blade.rotation.set(0.35 + pull * 0.4, 0, 0.22);
    }
    ducks.visible = Math.hypot(DUCKS.x - you.x, DUCKS.z - you.z) < 40; if (ducks.visible) { for (let i = 0; i < DUCKS.n; i++) put(ducks, i, lap(DUCKS, t * DUCKS.speed - i * DUCKS.gap - (i ? 0.25 : 0)), 0.06 + Math.sin(t * 2 + i) * 0.015, i ? 0.62 : 1.05); ducks.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < EGRETS.n; i++) { const q = egret(i, t); put(birds, i, q, q.y, 1.7); } birds.instanceMatrix.needsUpdate = true;
  } };
}

// Paper in flat colours thrown up and falling: 90 pieces, three throws at most at a time, all moved by the graphics card.
export const PAPER = [0xe23b2e, 0xffd23f, 0x2f80ed, 0x2fa35a, 0xff8fb1, 0xfaf4e4], LASTS = 3.2;
export function createBursts(scene, most = 3) {
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, n = 90, throws = []; let turn = 0;
  for (let k = 0; k < most; k++) {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(0.2, 0.13)), way = new Float32Array(n * 4), c = new Float32Array(n * 3), col = new THREE.Color(), AGE = { value: 9 }; g.instanceCount = n;
    for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n), v = 5.2 + ((i * 7) % 10) * 0.32; way.set([Math.cos(a) * r * 2.6, v, Math.sin(a) * r * 2.6, (i * 0.618) % 1], i * 4); col.set(PAPER[(i + k) % 6]); c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('way', new THREE.InstancedBufferAttribute(way, 4)); g.setAttribute('paper', new THREE.InstancedBufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { AGE }, side: THREE.DoubleSide, vertexShader: `uniform float AGE; attribute vec4 way; attribute vec3 paper; varying vec3 c;
void main() { float t = AGE, s = way.w * 6.28, k = (1. - exp(-1.7 * t)) / 1.7, w = s + t * (5. + 5. * way.w); vec3 q = position * smoothstep(0., .12, t) * smoothstep(${LASTS.toFixed(1)}, ${(LASTS - 0.5).toFixed(1)}, t);
  q.yz = mat2(cos(w), sin(w), -sin(w), cos(w)) * q.yz; q.xz = mat2(cos(s), sin(s), -sin(s), cos(s)) * q.xz; c = paper * (.82 + .18 * abs(cos(w)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q + way.xyz * k + vec3(sin(t * 3. + s) * .14, -1.45 * t * t * .5 - .35 * t, 0.), 1.); }`, fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); throws.push({ m, AGE });
  }
  return { throw(x, y, z) { if (calm) return; const b = throws[turn++ % most]; b.m.position.set(x, y, z); b.AGE.value = 0; b.m.visible = true; }, tick(dt) { for (const b of throws) if (b.m.visible) b.m.visible = (b.AGE.value += dt) < LASTS; } };
}

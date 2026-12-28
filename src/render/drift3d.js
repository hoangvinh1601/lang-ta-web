// How that looks (game/drift.js says where): two sampans with who rows them, a duck with her young, a wedge of egrets, the
// five-coloured flags of a festival on the bridge, and the burst of paper when somebody has won. Flat colours, a few draws.
import { THREE, part } from './models.js';
import { gather, piece } from './kit.js';
import { chibi, animateChibi } from './people.js';
import { BOATS, DUCKS, EGRETS, KITES, WHEELS, boatAt, row, duckling, shy, egret, kite } from '../game/drift.js';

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
// Cloth blown out from its pole at x 0, w wide and h high, its upper edge at y; kit.js moves it by `sway`. n x m squares, paint(i, j) says
// which colour each has; on: points [across, down] of a figure lying on both sides of it, as triangles, and its colour.
const EMPTY = () => ({ p: [], n: [], c: [], sway: [], roof: [], i: [] });
const join = (M, ...more) => { for (const o of more) { const b = M.sway.length; for (const k of ['p', 'n', 'c', 'sway', 'roof']) for (const v of o[k]) M[k].push(v); for (const q of o.i) M.i.push(q + b); } return M; };
function cloth(w, h, y, n, m, paint, on, tone) {
  const M = EMPTY(), z = (u) => 0.1 * u * Math.sin(u * 7) * w / 1.15, c = new THREE.Color();
  const point = (u, v, s, off) => { const d = (z(u + 0.01) - z(u - 0.01)) / 0.02 / w, l = Math.hypot(1, d); M.p.push(0.04 + u * w, y - v * h - u * 0.12, z(u) + s * off); M.n.push(-d / l * s, 0.35, s / l); M.c.push(c.r, c.g, c.b); M.sway.push(u); M.roof.push(0); };
  const face = (list, s, off) => { const b = M.sway.length; for (const [u, v] of list) point(u, v, s, off); for (let k = 2; k < list.length; k++) M.i.push(b, ...(s > 0 ? [b + k, b + k - 1] : [b + k - 1, b + k])); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.set(paint(i, j)); for (const s of [1, -1]) face([[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, d]) => [(i + a) / n, (j + d) / m]), s, 0.004); }
  if (on) { c.set(tone); for (const s of [1, -1]) for (const t of on) face(t, s, 0.02); }
  return M;
}
const FIVE = [0xe23b2e, 0xffd23f, 0x2f80ed, 0xfaf4e4, 0x2fa35a];
// A square of five colours, one in the other
export const festival = () => join(cloth(1.15, 1.15, 3.05, 10, 10, (i, j) => FIVE[Math.floor(Math.max(Math.abs(i - 4.5), Math.abs(j - 4.5)))]), gather(part(new THREE.CylinderGeometry(0.035, 0.045, 3.3, 7), 0xb98352, 0, 1.65, 0)));
// The school's flag, on its tall pole
export function nation() {
  const tip = (k, r) => [0.5 + Math.sin(k * Math.PI / 5) * r / 1.5, 0.5 - Math.cos(k * Math.PI / 5) * r], star = [0, 2, 4, 6, 8].flatMap((k) => [[tip(k, 0.31), tip(k + 1, 0.118), [0.5, 0.5]], [[0.5, 0.5], tip(k + 9, 0.118), tip(k, 0.31)]]);
  return join(cloth(1.65, 1.1, 5.95, 9, 1, () => 0xda251d, star, 0xffde00), gather(part(new THREE.CylinderGeometry(0.05, 0.07, 6.1, 8), 0xe8e4da, 0, 3.05, 0)));
}
// Little flags of paper on a line that sags from one pole to the other, `long` metres apart along x; the wind moves the middle most
export function garland(long, h, sag = 0.6) {
  const M = EMPTY(), n = Math.round(long / 0.62), c = new THREE.Color(), y = (k) => h - 0.1 - Math.sin(k * Math.PI) * sag, at = (k) => (k - 0.5) * long;
  const tri = (pts, sway) => { for (const s of [1, -1]) { const b = M.sway.length; pts.forEach(([x, yy, z], q) => { M.p.push(x, yy, z); M.n.push(0, 0.5, s * 0.87); M.c.push(c.r, c.g, c.b); M.sway.push(sway[q]); M.roof.push(0); }); M.i.push(b, ...(s > 0 ? [b + 1, b + 2] : [b + 2, b + 1])); } };
  for (let i = 0; i < n; i++) { const k = i / n, k1 = (i + 1) / n, m = (i + 0.5) / n, w = Math.sin(m * Math.PI) * 0.5; c.set(0x8a5a34); const a = [at(k), y(k), 0], b = [at(k1), y(k1), 0]; tri([a, b, [b[0], b[1] + 0.025, 0]], [w, w, w]); tri([a, [b[0], b[1] + 0.025, 0], [a[0], a[1] + 0.025, 0]], [w, w, w]);
    c.set([0xeb4b3d, 0xffd54a, 0x2f80ed, 0x3fae4f, 0xff8fb1][i % 5]); tri([[at(m) - 0.2, y(m), 0], [at(m), y(m) - 0.46, 0], [at(m) + 0.2, y(m), 0]], [w, Math.min(1, w + 0.45), w]); }
  return join(M, ...[-1, 1].map((s) => gather(part(new THREE.CylinderGeometry(0.06, 0.07, h, 7), 0x8a5a34, s * long / 2, h / 2, 0))));
}
// A paper kite seen from below: a diamond in two tones, two tails that the wind plays with. Its nose towards +y.
const KITE = [[0xeb4b3d, 0xffd54a], [0x2f80ed, 0xfaf4e4], [0xff8f3a, 0x2fa35a]];
function kitePaper(k) {
  const M = EMPTY(), c = new THREE.Color(), tri = (tone, pts, sway = [0, 0, 0]) => { c.set(KITE[k][tone]); for (const s of [1, -1]) { const b = M.sway.length; pts.forEach(([x, y, z = 0], q) => { M.p.push(x, y, z); M.n.push(0, 0.55, s * 0.83); M.c.push(c.r, c.g, c.b); M.sway.push(sway[q]); M.roof.push(0); }); M.i.push(b, ...(s > 0 ? [b + 1, b + 2] : [b + 2, b + 1])); } };
  tri(0, [[0, 1.1], [-0.95, 0.25], [0, 0.25, 0.12]]); tri(1, [[0, 1.1], [0, 0.25, 0.12], [0.95, 0.25]]); tri(1, [[-0.95, 0.25], [0, -1.2], [0, 0.25, 0.12]]); tri(0, [[0.95, 0.25], [0, 0.25, 0.12], [0, -1.2]]);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = (j) => s * (0.05 + j * 0.05) + Math.sin(j * 1.3 + s) * 0.1, y = -1.15 - i * 0.38, a = i / 7, b = (i + 1) / 7; tri(i % 2, [[x(i) - 0.07, y], [x(i + 1) - 0.07, y - 0.38], [x(i + 1) + 0.07, y - 0.38]], [a, b, b]); tri(i % 2, [[x(i) - 0.07, y], [x(i + 1) + 0.07, y - 0.38], [x(i) + 0.07, y]], [a, b, a]); }
  return M;
}
// A wheel of folded paper: eight sails round a pin, turning about z
function wheel() {
  const M = EMPTY(), c = new THREE.Color(), p = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4; for (const [tone, q] of [[FIVE[i % 4 === 3 ? 4 : i % 4], [[0, 0, 0.02], p(a, 0.42, 0), p(b, 0.3, 0.12)]]]) { c.set(tone); for (const s of [1, -1]) { const o = M.sway.length; for (const [x, y, z] of q) { M.p.push(x, y, z); M.n.push(0, 0.5, 0.87 * s); M.c.push(c.r, c.g, c.b); M.sway.push(0); M.roof.push(0); } M.i.push(o, ...(s > 0 ? [o + 2, o + 1] : [o + 1, o + 2])); } } }
  return join(M, gather(part(new THREE.SphereGeometry(0.06, 7, 5), 0xffd54a, 0, 0, 0.05)));
}
const FAN = [[0, 1.95, 0], [-0.5, 1.5, 0.1], [0.5, 1.5, 0.1], [-0.95, 1.05, 0.05], [0.95, 1.05, 0.05]]; // where the wheels of a stand are, seen from its front
export const wheelStand = () => { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.3, 0.38, 0.35, 10), 0xc98f4a, 0, 0.17, 0)); FAN.forEach(([x, y]) => { const l = Math.hypot(x, y - 0.3), s = part(new THREE.CylinderGeometry(0.02, 0.025, l, 5), 0xcdb061, x / 2, 0.3 + (y - 0.3) / 2, 0); s.rotation.z = -Math.atan2(x, y - 0.3); g.add(s); }); return g; };
export function wings() { // an egret from above and below: a slim white body, wings with grey tips; x says how far a point beats
  const g = new THREE.BufferGeometry(), P = [], C = [], t = (color, ...q) => { for (const k of [q, [q[0], q[2], q[1]]]) for (const [x, y, z] of k) { P.push(x, y, z); C.push(...color); } }, W = [1, 1, 1], G = [0.42, 0.47, 0.55];
  for (const s of [-1, 1]) { t(W, [0, 0, 0.18], [s * 0.62, 0, 0.12], [0, 0, -0.2]); t(W, [s * 0.62, 0, 0.12], [s * 0.6, 0, -0.16], [0, 0, -0.2]); t(G, [s * 0.62, 0, 0.12], [s * 1.02, 0, -0.14], [s * 0.6, 0, -0.16]); }
  t(W, [-0.07, 0.01, 0.2], [0.07, 0.01, 0.2], [0, 0.01, 0.72]); t([1, 0.72, 0.2], [-0.03, 0.01, 0.7], [0.03, 0.01, 0.7], [0, 0.01, 0.95]); t(W, [-0.07, 0.01, 0.2], [0.07, 0.01, 0.2], [0, 0.01, -0.5]); t(G, [-0.03, 0, -0.45], [0.03, 0, -0.45], [0, 0, -0.95]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const TIME = { value: 0 };

// duck: the model of the ducks on the pond. Returns tick(t, dt, you, reach): you { x, z, face, wet }, reach: how far people are drawn
export function createDrift(scene, duck) {
  const all = new THREE.Group(); scene.add(all);
  const boats = BOATS.map((B, i) => { const g = new THREE.Group(), hull = piece(gather(sampan(i)), false), c = chibi({ ...B.look, ring: null }), blade = piece(gather(oar()), false); c.position.set(0, 0.3, -1.75); blade.position.set(0.42, 1.25, -1.35); g.add(hull, c, blade); c.userData.mark.visible = false; all.add(g); return { g, c, blade }; });
  const young = piece(duck, false), ducks = new THREE.InstancedMesh(young.geometry, young.material, DUCKS.n), birdMat = new THREE.MeshBasicMaterial({ vertexColors: true }), birds = new THREE.InstancedMesh(wings(), birdMat, EGRETS.n), M = new THREE.Matrix4(), at = new THREE.Object3D(), off = []; // off: how far each duck has got out of your way
  birdMat.onBeforeCompile = (sh) => { sh.uniforms.TIME = TIME; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float TIME;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat beat = sin(TIME * 7. + float(gl_InstanceID) * 1.3) * smoothstep(-.6, .4, sin(TIME * .7 + float(gl_InstanceID) * .4)); transformed.y += abs(position.x) * (.12 + beat * .5);'); };
  const kites = KITES.map((K) => piece(kitePaper(K.color), false)), LINE = 9, line = new THREE.BufferGeometry(), run = new Float32Array(KITES.length * (LINE - 1) * 6), lines = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: 0x9a8a6a })); line.setAttribute('position', new THREE.BufferAttribute(run, 3));
  const one = piece(wheel(), false), wheels = new THREE.InstancedMesh(one.geometry, one.material, WHEELS.length * FAN.length);
  for (const o of [ducks, birds, lines, wheels, ...kites]) o.frustumCulled = false; all.add(ducks, birds, lines, wheels, ...kites);
  const put = (mesh, i, q, y, k) => { at.position.set(q.x, y, q.z); at.rotation.set(0, q.face, 0); at.scale.setScalar(k); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); };
  return { group: all, tick(t, dt, you, reach) {
    TIME.value = t;
    row(dt, you); for (const [i, b] of boats.entries()) {
      const q = boatAt(i); b.g.visible = Math.hypot(q.x - you.x, q.z - you.z) < reach * 1.4; if (!b.g.visible) continue; const pull = Math.sin(q.d * 2.4);
      b.g.position.set(q.x, 0.1 + Math.sin(t * 1.3 + q.d) * 0.025, q.z); b.g.rotation.set(Math.sin(t * 1.1) * 0.012, q.face, Math.sin(t * 0.9) * 0.025);
      animateChibi(b.c, t, false, 'fish'); b.c.rotation.x = 0.1 + pull * 0.09; b.blade.rotation.set(0.35 + pull * 0.4, 0, 0.22);
    }
    ducks.visible = Math.hypot(DUCKS.x - you.x, DUCKS.z - you.z) < 40; if (ducks.visible) { for (let i = 0; i < DUCKS.n; i++) { const q = duckling(i, t), w = shy(q, you), o = off[i] ||= [0, 0], k = Math.min(1, dt * 8); o[0] += (w.x - q.x - o[0]) * k; o[1] += (w.z - q.z - o[1]) * k; q.x += o[0]; q.z += o[1]; put(ducks, i, q, 0.06 + Math.sin(t * 2 + i) * 0.015, i ? 0.62 : 1.05); } ducks.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < EGRETS.n; i++) { const q = egret(i, t); put(birds, i, q, q.y, 1.7); } birds.instanceMatrix.needsUpdate = true;
    let o = 0; KITES.forEach((K, i) => { const q = kite(K, t), p = (j) => { const f = j / (LINE - 1); return [K.x + (q.x - K.x) * f, 1.1 + (q.y - 1.1) * f - Math.sin(f * Math.PI) * 1.6, K.z + (q.z - K.z) * f]; }; kites[i].position.set(q.x, q.y, q.z); kites[i].rotation.set(-0.5, Math.atan2(K.x - q.x, K.z - q.z), q.roll, 'YXZ'); for (let j = 1; j < LINE; j++) { run.set(p(j - 1), o); run.set(p(j), o + 3); o += 6; } }); line.attributes.position.needsUpdate = true;
    wheels.visible = WHEELS.some(([x, z]) => Math.hypot(x - you.x, z - you.z) < 45); if (wheels.visible) { WHEELS.forEach(([x, z, turn = 0], i) => FAN.forEach(([a, y, d], j) => { at.position.set(x + Math.cos(turn) * a + Math.sin(turn) * (d + 0.06), y, z - Math.sin(turn) * a + Math.cos(turn) * (d + 0.06)); at.rotation.set(0, turn, -t * (2.2 + ((i * 5 + j) % 4) * 0.5) - Math.sin(t * 0.4 + j) * 1.5, 'YXZ'); at.scale.setScalar(1); at.updateMatrix(); wheels.setMatrixAt(i * FAN.length + j, at.matrix); })); wheels.instanceMatrix.needsUpdate = true; }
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

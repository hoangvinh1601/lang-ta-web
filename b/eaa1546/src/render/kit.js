// The village's models, all in one form: plain arrays of points, normals and colours, no pictures and no outlines.
// assets/models/vn: our buildings (lang-ta-godot/tools/village_kit.py), assets/models/cay: our plants (plants_build.py).
// One clay material draws all of it, so still things merge into a few big meshes (Batch).
import { THREE, clay } from './models.js';
import { LEAVES } from './palette.js';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

const BASE = new URL('../../assets/models/', import.meta.url);
// the same colours as the Godot build's KIT_FLAT
const FLAT = { ngoi: '#d9694a', 'vach-voi': '#f3e3c2', 'vach-dat': '#d9b285', tranh: '#dcae55', go: '#8f5e36', van: '#b98352', tre: '#cdb061', gach: '#cf8160', 'gach-the': '#b8694c', dat: '#c49564', toi: '#5b4334', bang: '#3d6b52',
  la: '#58a543', sanh: '#a5532e', 'qua-0': '#ffb02e', 'qua-1': '#ef4b3b', 'qua-2': '#ffe14d', 'son-do': '#cf4430', vang: '#f2b632', 'den-cua': '#ffd98c', 'den-long': '#f2543a', da: '#b3ab9b', 'lua-0': '#9fcf5a', 'lua-1': '#e0be55' };
export const models = new Map(); const color = new THREE.Color();

// Any object made of meshes -> { p, n, c, sway, roof } with the object's own placing applied.
export function gather(root, isRoof = () => false) {
  const out = { p: [], n: [], c: [], sway: [], roof: [], i: [] }, v = new THREE.Vector3(), N = new THREE.Matrix3(); root.updateMatrixWorld(true);
  root.traverse((o) => {
    const g = o.geometry, P = g?.attributes.position; if (!o.isMesh || !P || o.userData.loose) return;
    N.getNormalMatrix(o.matrixWorld); const base = out.p.length / 3, C = g.attributes.color, m = o.material, up = isRoof(o) ? 1 : 0, flip = o.matrixWorld.determinant() < 0;
    if (C) color.set(0xffffff); else color.set(FLAT[m.name] || o.userData.flat || m.color);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); out.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(N).normalize(); out.n.push(v.x, v.y, v.z);
      if (C) out.c.push(C.getX(k), C.getY(k), C.getZ(k)); else out.c.push(color.r, color.g, color.b);
      out.sway.push(C && C.itemSize === 4 && m.name === 'cay' ? C.getW(k) : 0); out.roof.push(up);
    }
    const n = g.index ? g.index.count : P.count; for (let k = 0; k < n; k += 3) { const t = [k, k + 1, k + 2].map((q) => base + (g.index ? g.index.getX(q) : q)); out.i.push(t[0], t[flip ? 2 : 1], t[flip ? 1 : 2]); }
  });
  return out;
}
// The same plant with its leaves in one tone: what was lighter or darker within it stays so, a third as much.
function toned(M, tone) {
  const leaf = [], light = (i) => M.c[i * 3] * 0.21 + M.c[i * 3 + 1] * 0.72 + M.c[i * 3 + 2] * 0.07, c = M.c.slice(); let sum = 0;
  for (let i = 0; i < M.sway.length; i++) if (c[i * 3 + 1] > c[i * 3] * 1.04 && c[i * 3 + 1] > c[i * 3 + 2] * 1.3) { leaf.push(i); sum += light(i); }
  color.set(tone); for (const i of leaf) { const k = 0.68 + 0.32 * Math.min(2, light(i) * leaf.length / sum); c[i * 3] = color.r * k; c[i * 3 + 1] = color.g * k; c[i * 3 + 2] = color.b * k; }
  return { ...M, c };
}
export async function ready(names) { // names under assets/models, without the ending; the plants come in one file
  const load = new GLTFLoader(), get = (f) => load.loadAsync(new URL(f, BASE).href);
  await Promise.all([get('cay/cay.glb').then((g) => { for (const m of g.scene.children) models.set(m.name, gather(m)); for (const f of ['', '~', '~~']) if (models.has('cay-tron' + f)) models.set('cay-tron2' + f, models.get('cay-tron' + f)); for (const [n, M] of models) { const kind = n.replace(/~/g, ''), tone = LEAVES[kind] ?? LEAVES[kind.split('-')[0]]; if (tone) models.set(n, toned(M, tone)); } }), ...names.map((n) => get(`${n}.gltf`).then(({ scene }) => {
    const apart = {}; for (const k of ['seat', 'bell']) { const o = scene.getObjectByName(k); if (o) { o.updateWorldMatrix(true, false); apart[k] = o.matrixWorld.clone(); const own = o.clone(); own.position.set(0, 0, 0); own.quaternion.identity(); own.scale.set(1, 1, 1); models.set(`${n}:${k}`, gather(own)); o.removeFromParent(); } }
    models.set(n, Object.assign(gather(scene, (o) => { for (let q = o; q; q = q.parent) if (q.name === 'roof') return true; return false; }), { apart }));
  }))]);
}
export const model = (n) => models.get(n);
export function sizeOf(M) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; M.p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); return { lo, hi }; }

// ---- the one material: colours in the points, wind in the leaves, what grows low goes flat under your feet, what you bump into rocks ----
export const WIND = { value: 0 }, STEPS = { value: 0 }, KNOCK = { value: new THREE.Vector4() }; // KNOCK: x, z, how wide, how far
const MOST = 25, FEET = { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }; // FEET: x, z, height of the ground, how flat
export function step(i, x, z, y, flat) { FEET.value[i].set(x, z, y, flat); }
const inject = (wind) => (sh) => {
  Object.assign(sh.uniforms, { WIND: wind, STEPS, KNOCK, FEET });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aux; uniform float WIND; uniform int STEPS; uniform vec4 KNOCK; uniform vec4 FEET[${MOST}];`) // aux: how far the wind moves it; 1: its shadow is a hair slimmer, a half: it is low and soft
    .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed.xz += aux.x * .17 * vec2(sin(WIND * 1.5 + position.x * .31 + position.z * .17), cos(WIND * 1.2 + position.z * .29));
vec2 here = (modelMatrix * vec4(position, 1.)).xz;
if (KNOCK.w > 0. && distance(here, KNOCK.xy) < KNOCK.z) transformed.xz += KNOCK.w * .07 * min(position.y, 3.) * vec2(sin(WIND * 31.), cos(WIND * 27.));
if (STEPS > 0 && aux.y > .3 && aux.y < .7 && distance(here, FEET[0].xy) < 14.) for (int i = 0; i < STEPS; i++) {
  vec4 f = FEET[i]; vec2 d = here - f.xy; float k = f.w * smoothstep(.62, .3, length(d)) * step(f.z, position.y);
  transformed.y = mix(transformed.y, f.z + .03, k * .86); transformed.xz += normalize(d + 1e-4) * k * .16; vColor.rgb *= 1. - .3 * k;
}`);
};
const mat = clay({ vertexColors: true }, inject(WIND));
const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (sh) => { // shadows stand still, and are a hair slimmer than the thing, so a light stand-in never spots the full plant
  inject({ value: 0 })(sh); sh.vertexShader = sh.vertexShader.replace('transformed.xz +=', 'if (aux.y > .7) transformed -= normal * .14;\ntransformed.xz +=').replace(/vec2 here[^]*?\n}/, '');
};
export function mesh(p, n, c, aux, index, shadow) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 2, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const m = new THREE.Mesh(g, mat); m.customDepthMaterial = depth; m.castShadow = m.userData.still = shadow; m.receiveShadow = true; return m;
}
// One part of a building, by itself: which(x, y, z, roof) says of a triangle's middle whether it belongs to it.
export function portion(M, which) {
  const out = { p: [], n: [], c: [], sway: [], roof: [], i: [] }, seen = new Map();
  for (let t = 0; t < M.i.length; t += 3) {
    const q = [M.i[t], M.i[t + 1], M.i[t + 2]], mid = (a) => (M.p[q[0] * 3 + a] + M.p[q[1] * 3 + a] + M.p[q[2] * 3 + a]) / 3; if (!which(mid(0), mid(1), mid(2), M.roof[q[0]])) continue;
    for (const i of q) { if (!seen.has(i)) { seen.set(i, out.sway.length); for (const k of ['p', 'n', 'c']) out[k].push(M[k][i * 3], M[k][i * 3 + 1], M[k][i * 3 + 2]); out.sway.push(M.sway[i]); out.roof.push(M.roof[i]); } out.i.push(seen.get(i)); }
  }
  return out;
}
const CELL = 36;
export class Batch { // things that never move, joined square by square
  constructor(cell = CELL) { this.cell = cell; this.cells = new Map(); }
  add(M, at, slim = 0) { // M: a gathered model; at: Matrix4; slim: 1, its shadow is drawn a hair slimmer; 0.5, it goes flat under your feet
    const e = at.elements, k = `${Math.floor(e[12] / this.cell)},${Math.floor(e[14] / this.cell)}`;
    (this.cells.get(k) || this.cells.set(k, []).get(k)).push([M, at.clone(), slim]); return this;
  }
  build(shadow = true) {
    return [...this.cells].map(([key, list]) => {
      const v = new THREE.Vector3(), N = new THREE.Matrix3();
      const count = list.reduce((s, [M]) => s + M.p.length / 3, 0), p = new Float32Array(count * 3), n = new Int8Array(count * 4), c = new Uint16Array(count * 4), aux = new Uint8Array(count * 2);
      const index = new (count > 65535 ? Uint32Array : Uint16Array)(list.reduce((s, [M]) => s + M.i.length, 0)); let o = 0, w = 0;
      for (const [M, at, slim] of list) {
        N.getNormalMatrix(at); const m = M.p.length / 3;
        for (let i = 0; i < m; i++) {
          const q = o + i;
          v.set(M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]).applyMatrix4(at); p[q * 3] = v.x; p[q * 3 + 1] = v.y; p[q * 3 + 2] = v.z;
          v.set(M.n[i * 3], M.n[i * 3 + 1], M.n[i * 3 + 2]).applyMatrix3(N).normalize(); n[q * 4] = v.x * 127; n[q * 4 + 1] = v.y * 127; n[q * 4 + 2] = v.z * 127;
          for (let a = 0; a < 3; a++) c[q * 4 + a] = Math.min(1, M.c[i * 3 + a]) * 65535; c[q * 4 + 3] = 65535;
          aux[q * 2] = M.sway[i] * 255; aux[q * 2 + 1] = slim * 255;
        }
        for (let k = 0; k < M.i.length; k++) index[w++] = M.i[k] + o;
        o += m;
      }
      const all = mesh(p, n, c, aux, index, shadow); all.matrixAutoUpdate = false; all.geometry.computeBoundingSphere(); all.userData.cell = key.split(',').map(Number); return all;
    });
  }
}
// One loose piece (a swing seat, a gate leaf): it moves, so it stays by itself.
export const piece = (M, shadow = true) => { const b = new Batch(Infinity).add(M, new THREE.Matrix4()).build(shadow)[0]; b.matrixAutoUpdate = true; return b; };

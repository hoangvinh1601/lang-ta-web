// The village's models, all in one form: plain arrays of points, normals and colours, no pictures and no outlines.
// assets/models/vn: our buildings (lang-ta-godot/tools/village_kit.py), assets/models/cay: our plants (plants_build.py),
// assets/models/pw: the pagoda and the terraces. One clay material draws all of it, so still things merge into a few
// big meshes (Batch), and parts of a building can be put away for the moment you are inside it.
import { THREE, clay } from './models.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

const BASE = new URL('../../assets/models/', import.meta.url);
// the same colours as the Godot build's KIT_FLAT
const FLAT = { ngoi: '#d9694a', 'vach-voi': '#f3e3c2', 'vach-dat': '#d9b285', tranh: '#dcae55', go: '#8f5e36', van: '#b98352', tre: '#cdb061', gach: '#cf8160', 'gach-the': '#b8694c', dat: '#c49564', toi: '#5b4334', bang: '#3d6b52',
  la: '#58a543', sanh: '#a5532e', 'qua-0': '#ffb02e', 'qua-1': '#ef4b3b', 'qua-2': '#ffe14d', 'son-do': '#cf4430', vang: '#f2b632', 'den-cua': '#ffd98c', 'den-long': '#f2543a' };
const models = new Map(), color = new THREE.Color();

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
export async function ready(names) { // names under assets/models, without the ending; the plants come in one file
  const load = new GLTFLoader(), get = (f) => load.loadAsync(new URL(f, BASE).href);
  await Promise.all([get('cay/cay.glb').then((g) => { for (const m of g.scene.children) models.set(m.name, gather(m)); }), ...names.map((n) => get(`${n}.${n.startsWith('vn/') ? 'gltf' : 'glb'}`).then(({ scene }) => {
    const apart = {}; for (const k of ['seat', 'bell']) { const o = scene.getObjectByName(k); if (o) { o.updateWorldMatrix(true, false); apart[k] = o.matrixWorld.clone(); const own = o.clone(); own.position.set(0, 0, 0); own.quaternion.identity(); own.scale.set(1, 1, 1); models.set(`${n}:${k}`, gather(own)); o.removeFromParent(); } }
    if (n.startsWith('pw/')) scene.traverse((o) => { const c = o.geometry?.attributes.color; if (c) { o.geometry = o.geometry.toNonIndexed(); const a = o.geometry.attributes.color, f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) color.fromBufferAttribute(a, i).convertSRGBToLinear().toArray(f, i * 3); o.geometry.setAttribute('color', new THREE.BufferAttribute(f, 3)); o.geometry.computeVertexNormals(); } }); // one colour a face, kept flat
    models.set(n, Object.assign(gather(scene, (o) => { for (let q = o; q; q = q.parent) if (q.name === 'roof') return true; return false; }), { apart }));
  }))]);
}
export const model = (n) => models.get(n);
export function sizeOf(M) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; M.p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); return { lo, hi }; }

// ---- the one material: colours in the points, wind in the leaves, and up to five parts of a building put away (which one, how far) ----
export const GONE = { value: Array.from({ length: 5 }, () => new THREE.Vector2()) }, WIND = { value: 0 };
const inject = (wind) => (sh) => {
  Object.assign(sh.uniforms, { GONE, WIND: wind });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; uniform vec2 GONE[5]; uniform float WIND;') // aux: how far the wind moves it, which part of which building
    .replace('#include <begin_vertex>', `#include <begin_vertex>
float blow = aux.x; transformed.xz += blow * .17 * vec2(sin(WIND * 1.5 + position.x * .31 + position.z * .17), cos(WIND * 1.2 + position.z * .29));
float bit = floor(aux.y * 255. + .5); if (bit > .5) for (int i = 0; i < 5; i++) if (abs(GONE[i].x - bit) < .5) transformed.y = GONE[i].y < 1. ? mix(transformed.y, .3, GONE[i].y) : -60.; // a wall sinks into the floor`);
};
const mat = clay({ vertexColors: true }, inject(WIND));
const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (sh) => { // shadows stand still, and are a hair slimmer than the thing, so a light stand-in never spots the full plant
  inject({ value: 0 })(sh); sh.vertexShader = sh.vertexShader.replace('float bit =', 'if (aux.z > 0.) transformed -= normal * .14;\nfloat bit =');
};
export function mesh(p, n, c, aux, index, shadow) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const m = new THREE.Mesh(g, mat); m.customDepthMaterial = depth; m.castShadow = m.userData.still = shadow; m.receiveShadow = true; return m;
}
const CELL = 36;
export class Batch { // things that never move, joined square by square
  constructor(cell = CELL) { this.cell = cell; this.cells = new Map(); }
  // M: a gathered model; at: Matrix4; part(x, y, z, roof) names the part of a building a triangle belongs to (0: always there)
  add(M, at, part = null, slim = 0) { // slim: its shadow is drawn a hair slimmer
    const e = at.elements, k = `${Math.floor(e[12] / this.cell)},${Math.floor(e[14] / this.cell)}`;
    (this.cells.get(k) || this.cells.set(k, []).get(k)).push([M, at.clone(), part, slim]); return this;
  }
  build(shadow = true) {
    return [...this.cells].map(([key, list]) => {
      const v = new THREE.Vector3(), N = new THREE.Matrix3(), jobs = list.map(([M, at, part, slim]) => { // a point shared by two parts is given to each
        if (!part) return { M, at, slim, index: M.i, from: null, code: null };
        const from = [], code = [], seen = new Map(), index = [];
        for (let t = 0; t < M.i.length; t += 3) { const q = [M.i[t], M.i[t + 1], M.i[t + 2]], mid = (a) => (M.p[q[0] * 3 + a] + M.p[q[1] * 3 + a] + M.p[q[2] * 3 + a]) / 3, c = part(mid(0), mid(1), mid(2), M.roof[q[0]]); for (const i of q) { const key = i * 256 + c; if (!seen.has(key)) { seen.set(key, from.length); from.push(i); code.push(c); } index.push(seen.get(key)); } }
        return { M, at, slim, index, from, code };
      });
      const count = jobs.reduce((s, j) => s + (j.from ? j.from.length : j.M.p.length / 3), 0), p = new Float32Array(count * 3), n = new Int8Array(count * 4), c = new Uint16Array(count * 4), aux = new Uint8Array(count * 4);
      const index = new (count > 65535 ? Uint32Array : Uint16Array)(jobs.reduce((s, j) => s + j.index.length, 0)); let o = 0, w = 0;
      for (const { M, at, slim, index: I, from, code } of jobs) {
        N.getNormalMatrix(at); const m = from ? from.length : M.p.length / 3;
        for (let k = 0; k < m; k++) {
          const i = from ? from[k] : k, q = o + k;
          v.set(M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]).applyMatrix4(at); p[q * 3] = v.x; p[q * 3 + 1] = v.y; p[q * 3 + 2] = v.z;
          v.set(M.n[i * 3], M.n[i * 3 + 1], M.n[i * 3 + 2]).applyMatrix3(N).normalize(); n[q * 4] = v.x * 127; n[q * 4 + 1] = v.y * 127; n[q * 4 + 2] = v.z * 127;
          for (let a = 0; a < 3; a++) c[q * 4 + a] = Math.min(1, M.c[i * 3 + a]) * 65535; c[q * 4 + 3] = 65535;
          aux[q * 4] = M.sway[i] * 255; aux[q * 4 + 1] = code ? code[k] : 0; aux[q * 4 + 2] = slim * 255;
        }
        for (let k = 0; k < I.length; k++) index[w++] = I[k] + o;
        o += m;
      }
      const all = mesh(p, n, c, aux, index, shadow); all.matrixAutoUpdate = false; all.geometry.computeBoundingSphere(); all.userData.cell = key.split(',').map(Number); return all;
    });
  }
}
// One loose piece (a swing seat, a gate leaf): it moves, so it stays by itself.
export const piece = (M, shadow = true) => { const b = new Batch(1e9).add(M, new THREE.Matrix4()).build(shadow)[0]; b.matrixAutoUpdate = true; return b; };

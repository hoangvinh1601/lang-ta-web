// Fewer draw calls: everything in the village that never moves is merged, one mesh per material in each
// 40 m square, so the GPU draws a few hundred big pieces instead of thousands of small ones.
// What moves or hides (roofs, the swing seat, the bell, gate leaves, NPCs, ripples) is left alone:
// the caller passes those as `keep`, and anything whose place changes between two looks is skipped too.
import { THREE, toonVC } from './models.js';
import { veiledVC } from './veil.js';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/BufferGeometryUtils.js';

const CELL = 40;
const KEEP = ['position', 'normal', 'uv', 'color'];
const EMPTY = new THREE.BufferGeometry(); // a mesh that still carries children keeps its place but draws nothing
EMPTY.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); EMPTY.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);

// a toon material with no picture and nothing see-through: its colour can live in the vertices
const plain = (mat) => mat.isMeshToonMaterial && !mat.map && !mat.transparent && mat.side !== THREE.BackSide;

// Meshes under `roots` that may be merged, with their world matrix now.
export function snapshot(roots, keep) {
  const list = new Map();
  const walk = (o, ok) => {
    if (!o.visible || keep.has(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && ok && !Array.isArray(o.material) && o.geometry?.attributes.position) list.set(o, o.matrixWorld.clone());
    for (const c of o.children) walk(c, ok);
  };
  for (const r of roots) { r.updateMatrixWorld(true); walk(r, true); }
  return list;
}

// Merge what stood still since `before` (a snapshot), a little at a time: about 8 ms of work, then the browser draws a
// frame, so merging never freezes the page. Resolves with how many meshes went into how many pieces.
export async function bake(scene, before) {
  const groups = new Map();
  for (const [m, was] of before) {
    if (!m.parent || !m.visible) continue;
    let up = m.parent, shown = true; while (up) { if (!up.visible) shown = false; up = up.parent; }
    if (!shown || !m.matrixWorld.equals(was)) continue;
    const g = m.geometry, vc = plain(m.material), attrs = vc ? 'position,normal,color' : KEEP.filter((k) => g.attributes[k]).join(',');
    if (!g.attributes.normal) continue;
    const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld), cell = vc ? CELL : CELL * 2.5; // textured models are fewer and spread out: bigger squares
    const key = [vc ? 'vc' + (m.material.userData.veil || '') : m.material.uuid, attrs, !!g.index, m.castShadow, m.receiveShadow, Math.floor(p.x / cell), Math.floor(p.z / cell)].join('|');
    (groups.get(key) || groups.set(key, []).get(key)).push(m);
  }
  let pieces = 0, merged = 0, perf_skip = 0;
  let t0 = performance.now();
  for (const list of groups.values()) {
    if (list.length < 2 && !list[0].userData.tree) continue;
    if (performance.now() - t0 > 8) { await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); }
    if (list.some((m) => !m.parent)) continue; // something moved or went away while we waited
    const vc = plain(list[0].material);
    const geos = list.map((m) => {
      const c = m.geometry.clone(); c.morphAttributes = {};
      for (const k of Object.keys(c.attributes)) if (!KEEP.includes(k) || (vc && k === 'uv')) c.deleteAttribute(k);
      if (vc) { // the material's colour moves into the vertices, so every plain-coloured piece shares one material
        const n = c.attributes.position.count, col = m.material.color, old = c.attributes.color, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { a[i * 3] = col.r * (old ? old.getX(i) : 1); a[i * 3 + 1] = col.g * (old ? old.getY(i) : 1); a[i * 3 + 2] = col.b * (old ? old.getZ(i) : 1); }
        c.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      for (const k of Object.keys(c.attributes)) { // models mix 8-, 16- and 32-bit attributes; merging needs one kind
        const at = c.attributes[k];
        if (!(at.array instanceof Float32Array) || at.normalized || at.isInterleavedBufferAttribute) {
          const f = new Float32Array(at.count * at.itemSize);
          for (let i = 0; i < at.count; i++) for (let j = 0; j < at.itemSize; j++) f[i * at.itemSize + j] = at.getComponent(i, j);
          c.setAttribute(k, new THREE.BufferAttribute(f, at.itemSize));
        }
      }
      if (c.attributes.color?.itemSize === 4) { const at = c.attributes.color, f = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { f[i * 3] = at.getX(i); f[i * 3 + 1] = at.getY(i); f[i * 3 + 2] = at.getZ(i); } c.setAttribute('color', new THREE.BufferAttribute(f, 3)); }
      if (m.userData.tree) { const a = new Float32Array(c.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(m.userData.tree, i); c.setAttribute('tree', new THREE.BufferAttribute(a, 3)); } // which tree this is a part of
      return c.applyMatrix4(m.matrixWorld);
    });
    const geo = mergeGeometries(geos, false);
    geos.forEach((c) => c.dispose());
    if (!geo) { perf_skip++; continue; }
    const big = new THREE.Mesh(geo, !vc ? list[0].material : list[0].material.userData.veil ? veiledVC(list[0].material.userData.veil) : toonVC());
    big.castShadow = list[0].castShadow; big.receiveShadow = list[0].receiveShadow; big.matrixAutoUpdate = false;
    scene.add(big); pieces++; merged += list.length;
    for (const m of list) { if (m.children.length) m.geometry = EMPTY; else m.parent.remove(m); }
  }
  return { merged, pieces, failed: perf_skip };
}

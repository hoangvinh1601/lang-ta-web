// Fewer draw calls: everything in the village that never moves is merged, one mesh per material in each
// 40 m square, so the GPU draws a few hundred big pieces instead of thousands of small ones.
// What moves or hides (roofs, the swing seat, the bell, gate leaves, NPCs, ripples) is left alone:
// the caller passes those as `keep`, and anything whose place changes between two looks is skipped too.
import { THREE } from './models.js';
import { mergeGeometries } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/BufferGeometryUtils.js';

const CELL = 40;
const KEEP = ['position', 'normal', 'uv', 'color'];
const EMPTY = new THREE.BufferGeometry(); // a mesh that still carries children keeps its place but draws nothing
EMPTY.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); EMPTY.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);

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

// Merge what stood still since `before` (a snapshot). Returns how many meshes went into how many pieces.
export function bake(scene, before) {
  const groups = new Map();
  for (const [m, was] of before) {
    if (!m.parent || !m.visible) continue;
    let up = m.parent, shown = true; while (up) { if (!up.visible) shown = false; up = up.parent; }
    if (!shown || !m.matrixWorld.equals(was)) continue;
    const g = m.geometry, attrs = KEEP.filter((k) => g.attributes[k]).join(',');
    if (!g.attributes.normal) continue;
    const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
    const key = [m.material.uuid, attrs, !!g.index, m.castShadow, m.receiveShadow, Math.floor(p.x / CELL), Math.floor(p.z / CELL)].join('|');
    (groups.get(key) || groups.set(key, []).get(key)).push(m);
  }
  let pieces = 0, merged = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => { const c = m.geometry.clone(); for (const k of Object.keys(c.attributes)) if (!KEEP.includes(k)) c.deleteAttribute(k); c.morphAttributes = {}; return c.applyMatrix4(m.matrixWorld); });
    const geo = mergeGeometries(geos, false);
    geos.forEach((c) => c.dispose());
    if (!geo) continue;
    const big = new THREE.Mesh(geo, list[0].material);
    big.castShadow = list[0].castShadow; big.receiveShadow = list[0].receiveShadow; big.matrixAutoUpdate = false;
    scene.add(big); pieces++; merged += list.length;
    for (const m of list) { if (m.children.length) m.geometry = EMPTY; else m.parent.remove(m); }
  }
  return { merged, pieces };
}

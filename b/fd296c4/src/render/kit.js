// Ready-made models (Kenney Nature Kit, CC0; Quaternius Stylized Nature MegaKit, CC0, names starting nature/;
// Polygon World - Vietnam, names starting pw/) loaded once, recoloured with our toon shading,
// and handed out as clones sized to a target height so they match the collision data.
import { THREE, toonOf, toonVC } from './models.js';
const GLOW = { 'den-cua': new THREE.MeshBasicMaterial({ color: 0xffc46b }), 'den-long': new THREE.MeshBasicMaterial({ color: 0xf0482a }) };
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { SimplifyModifier } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/modifiers/SimplifyModifier.js';

const BASE = new URL('../../assets/models/', import.meta.url);
const file = (n) => n.startsWith('vn/') ? `${n}.gltf` : `${n.includes('/') ? n : 'kenney/' + n}.glb`; // vn/: our village kit (tools in lang-ta-godot), metres, shared textures
const cache = new Map(), loaded = new Map();

// Kenney greens lean blue-teal; turn them into the warm leaf green of a Vietnamese village.
const hsl = {};
function warm(c) {
  c = c.clone(); c.getHSL(hsl);
  if (hsl.h > 0.36 && hsl.h < 0.52) c.setHSL(0.27 + (hsl.h - 0.36) * 0.3, Math.min(1, hsl.s * 0.9), hsl.l * 0.95);
  return c;
}

function prepare(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.geometry.attributes.color && !(o.material.map || o.material[0]?.map)) { // Polygon World: one colour per face, kept flat and low-poly
      // (MegaKit models carry COLOR_0 too, as wind data for their own shader; they keep their textures below)
      const g = o.geometry = o.geometry.toNonIndexed(), a = g.attributes.color, f = new Float32Array(a.count * 3), c = new THREE.Color();
      for (let i = 0; i < a.count; i++) c.fromBufferAttribute(a, i).convertSRGBToLinear().toArray(f, i * 3); // the file keeps the texture's sRGB colours
      g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.computeVertexNormals();
      o.material = toonVC(); o.castShadow = true; o.receiveShadow = true; return;
    }
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const mats = list.map((m) => { // Quaternius MegaKit leaves and bark keep their painted textures
      if (GLOW[m.name]) return GLOW[m.name]; // lit windows and red lanterns: unlit, so they glow by day too
      if (!m.map) return toonOf(warm(m.color));
      const t = toonOf(m.color).clone(); t.map = m.map; t.alphaTest = m.alphaTest || 0; t.side = m.side; return t;
    });
    o.material = Array.isArray(o.material) ? mats : mats[0];
    o.castShadow = true; o.receiveShadow = true;
  });
  const box = new THREE.Box3().setFromObject(scene);
  return { scene, size: box.getSize(new THREE.Vector3()), minY: box.min.y };
}

function loadKit(names) {
  const loader = new GLTFLoader();
  return Promise.all(names.map((n) => cache.get(n) || cache.set(n, loader.loadAsync(new URL(file(n), BASE).href).then((g) => prepare(g.scene))).get(n)));
}

// A copy of a loaded model, scaled so its height is h (or its width is w), standing on y = 0.
// thin < 1 squeezes it sideways (bamboo stems).
export function kitPiece(name, { h, w, thin = 1, origin = false, k: k0 } = {}) { // origin: keep the model's own ground level; k: scale as is
  const p = loaded.get(name);
  if (!p) return null;
  const k = k0 || (h ? h / p.size.y : w / Math.max(p.size.x, p.size.z));
  const g = new THREE.Group(), c = p.scene.clone(true);
  c.scale.set(k * thin, k, k * thin); c.position.y = origin ? 0 : -p.minY * k; g.add(c);
  return g;
}

// Load the models and keep them for kitPiece.
export async function ready(names) {
  const res = await loadKit(names);
  names.forEach((n, i) => loaded.set(n, res[i]));
}

// Many copies of one model in a few draw calls (grass, flowers): one InstancedMesh per part.
// list: [{ x, z, rot, h, thin, tree }] with h the height of each copy (thin < 1 squeezes it sideways), tree: [x, z] of the clump it fades with.
// a copy drawn hundreds of times keeps its outline with far fewer triangles (cached per model part)
const simpler = new Map();
function lowPoly(geo, maxTris) {
  const n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  if (!maxTris || n <= maxTris) return geo;
  if (!simpler.has(geo.uuid)) {
    let g = null;
    try { g = new SimplifyModifier().modify(geo, Math.floor(geo.attributes.position.count * (1 - maxTris / n))); } catch (e) { g = geo; }
    simpler.set(geo.uuid, g);
  }
  return simpler.get(geo.uuid);
}
export function kitInstances(name, list, maxTris = 120) {
  const p = loaded.get(name);
  if (!p || !list.length) return null;
  const g = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  p.scene.updateMatrixWorld(true);
  const cells = new Map(); // one batch per 90 m square, so the camera skips the batches it can't see
  for (const c of list) { const key = `${Math.floor(c.x / 90)},${Math.floor(c.z / 90)}`; (cells.get(key) || cells.set(key, []).get(key)).push(c); }
  p.scene.traverse((o) => {
    if (!o.isMesh) return;
    const geo = lowPoly(o.geometry, maxTris);
    for (const part of cells.values()) {
      let own = geo;
      if (part[0].tree) { // the same shape, shared, with each copy's clump beside it
        own = new THREE.BufferGeometry(); own.index = geo.index; Object.assign(own.attributes, geo.attributes); own.groups = geo.groups;
        own.setAttribute('tree', new THREE.InstancedBufferAttribute(new Float32Array(part.flatMap((c) => [...c.tree, 1])), 3));
      }
      const inst = new THREE.InstancedMesh(own, o.material, part.length);
      part.forEach((c, i) => {
        const k = c.h / p.size.y, th = c.thin || 1;
        m4.compose(new THREE.Vector3(c.x, -p.minY * k, c.z), q.setFromAxisAngle(up, c.rot), new THREE.Vector3(k * th, k, k * th)).multiply(o.matrixWorld);
        inst.setMatrixAt(i, m4);
      });
      inst.computeBoundingSphere(); inst.receiveShadow = true; g.add(inst);
    }
  });
  return g;
}

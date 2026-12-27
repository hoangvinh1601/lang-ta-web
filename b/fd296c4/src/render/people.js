// Animated villagers: sculpted chibis dressed from their look, with motion-capture clips.
// Until the files load, chibi() draws the simple shapes; then every chibi already made is upgraded in place.
import { THREE, people, blob } from './models.js';
import { pieces, colours, FACE, ON_HEAD } from '../game/dress.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/SkeletonUtils.js';

const BASE = new URL('../../assets/models/animals/', import.meta.url);

// The villagers: assets/models/rig/chibi.glb (sculpted by lang-ta-godot/tools/chibi_build.py) holds one skeleton, its
// moves, and closed pieces: head, faces, hair, clothes, hats. A look picks its pieces and colours (game/dress.js);
// here they become one coloured mesh, so each villager is a single draw with nothing painted from a picture.
const RIG = new URL('../../assets/models/rig/', import.meta.url);
const CHIBI_H = 1.72;                     // a head shorter than a door (the hat goes on top)
let rig = null; const dressed = new Map();
const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
matte.onBeforeCompile = (s) => { // shade never goes black, and a soft rim of light like a lit clay toy
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * ( 0.20 + 0.32 * pow( 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 3.0 ) );\n#include <opaque_fragment>');
};
function dress(l) {
  const names = pieces(l), col = colours(l), key = JSON.stringify([names, col, l.face]);
  if (dressed.has(key)) return dressed.get(key);
  const parts = names.flatMap((n) => Object.entries(rig.pieces[n]).map(([slot, g]) => ({ n, slot, g }))), c = new THREE.Color();
  const out = new THREE.BufferGeometry(), count = parts.reduce((s, p) => s + p.g.attributes.position.count, 0), colour = new Float32Array(count * 3);
  for (const [name, T] of [['position', Float32Array], ['normal', Float32Array], ['skinIndex', Uint8Array], ['skinWeight', Uint8Array]]) {
    const size = parts[0].g.attributes[name].itemSize, all = new T(count * size); let at = 0;
    for (const p of parts) { all.set(p.g.attributes[name].array, at); at += p.g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(all, size, name === 'skinWeight'));
  }
  const index = [], pos = out.attributes.position.array, k = FACE[l.face]; let base = 0;
  for (const { n, slot, g } of parts) {
    const m = g.attributes.position.count; c.set(col[slot]);
    for (let i = base; i < base + m; i++) {
      colour.set([c.r, c.g, c.b], i * 3);
      if (k && ON_HEAD.test(n) && pos[i * 3 + 1] > 0.6) { pos[i * 3] *= k[0]; pos[i * 3 + 1] = 0.6 + (pos[i * 3 + 1] - 0.6) * k[1]; pos[i * 3 + 2] *= k[2]; }
    }
    for (const i of g.index.array) index.push(i + base);
    base += m;
  }
  out.setAttribute('color', new THREE.BufferAttribute(colour, 3)); out.setIndex(index);
  dressed.set(key, out); return out;
}
function makeChibi(l = {}, g = new THREE.Group()) {
  if (!rig) return null;
  const m = cloneRig(rig.scene), tall = { thap: 0.9, cao: 1.1 }[l.height] || 1, wide = { gay: 0.88, tron: 1.15 }[l.build] || 1, bones = {};
  m.scale.set(CHIBI_H * wide, CHIBI_H * tall, CHIBI_H * wide);
  m.traverse((o) => { if (o.isSkinnedMesh) { o.geometry = dress(l); o.material = matte; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } if (o.isBone) bones[o.name.replace('.', '')] = o; }); // three.js drops the dot: upperarm.L is upperarmL
  g.add(m, blob());
  if (l.ring != null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: l.ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; g.add(r);
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of rig.clips) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  const ud = g.userData;
  (ud.arms ||= []).splice(0, 2, bones.upperarmR, bones.upperarmL);
  (ud.legs ||= []).splice(0, 2, bones.thighR, bones.thighL);
  Object.assign(ud, { hat: null, head: bones.head, torso: bones.spine, mixer, actions, cur: 'idle', last: null, look: l });
  if (l.scale) g.scale.setScalar(l.scale);
  return g;
}

// Walk when moving, idle otherwise; act names another clip (sit, pick-up, interact-right, ...).
// metres a second each stepping clip covers at 1x (measured in the Godot build's tests/_stride.gd)
const CLIP_SPEED = { run: 2.0, walk: 0.5, carry: 0.56, sprint: 2.5 };
function animate(c, t, moving, act, speed = 0) {
  const u = c.userData, dt = u.last === null ? 0 : Math.min(0.1, Math.max(0, t - u.last)); u.last = t;
  const want = u.actions[act] ? act : moving ? 'run' : 'idle';
  if (want !== u.cur) { u.actions[want].reset().fadeIn(0.15).play(); u.actions[u.cur].fadeOut(0.15); u.cur = want; }
  u.actions[want].timeScale = speed > 0 && CLIP_SPEED[want] ? Math.min(3, Math.max(0.7, speed / CLIP_SPEED[want])) : 1; // feet keep pace with the ground
  u.mixer.update(dt);
}

// Buffalo: Quaternius Farm Animals cow (CC0), converted by tools/fbx2glb.mjs, painted water-buffalo grey,
// with curved horns added on the head bone. Each walks or stands; tickHerd moves them all once a frame.
let cow = null;
const herd = new Set();
const HIDE = { White: 0x4d4f5a, Black: 0x33343c, Pink: 0x8a7f88 };
function makeBuffalo(g = new THREE.Group()) {
  const m = cloneRig(cow.scene), box = new THREE.Box3().setFromObject(cow.scene), k = 2.8 / box.getSize(new THREE.Vector3()).z;
  m.scale.setScalar(k); m.position.y = -box.min.y * k;
  let head = null;
  m.traverse((o) => {
    if (o.isMesh) { const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((x) => new THREE.MeshToonMaterial({ color: HIDE[x.name] ?? 0x4d4f5a })); o.material = mats.length > 1 ? mats : mats[0]; o.castShadow = true; }
    if (o.isBone && o.name === 'Head') head = o;
  });
  g.add(m); m.updateMatrixWorld(true);
  if (head) { // horns in buffalo-sized units, whatever the bone's own scale
    const holder = new THREE.Group(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    head.getWorldQuaternion(q); head.getWorldScale(sc);
    holder.quaternion.copy(q.invert()); holder.scale.setScalar(1 / sc.x * g.scale.x); head.add(holder);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12, Math.PI), new THREE.MeshToonMaterial({ color: 0xe8e0d0 }));
      horn.position.set(s * 0.16, BUFF.hornY, BUFF.hornZ); horn.rotation.set(0, Math.PI / 2, s * 0.6); holder.add(horn);
    }
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of cow.animations) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  Object.assign(g.userData, { mixer, actions, cur: 'idle', want: 'idle', last: null });
  herd.add(g);
  return g;
}
// Dog: Quaternius Shiba Inu (CC0, via Poly Pizza): walks, gallops, sniffs, with real four-legged gaits
let shiba = null;
function makeDog(g = new THREE.Group()) {
  const m = cloneRig(shiba.scene);
  m.scale.setScalar(0.24); // the model is about 4 m nose to tail: this makes it a 1 m village dog
  m.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshToonMaterial({ color: o.material.color }); o.castShadow = true; o.frustumCulled = false; } });
  g.add(m);
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of shiba.animations) actions[c.name.replace('-loop', '')] = mixer.clipAction(c);
  actions.Idle?.play();
  Object.assign(g.userData, { mixer, actions, cur: 'Idle', want: g.userData.want || 'Idle', last: null });
  herd.add(g);
  return g;
}
export const BUFF = { hornY: 0.25, hornZ: 0.05 };
export function animateBuffalo(b, moving) { if (b.userData.mixer) b.userData.want = moving ? 'walk' : 'idle'; }
export function tickHerd(t) {
  for (const b of herd) {
    if (!b.parent) { herd.delete(b); continue; }
    const u = b.userData, dt = u.last === null ? 0 : Math.min(0.1, Math.max(0, t - u.last)); u.last = t;
    if (u.want !== u.cur && u.actions[u.want]) { u.actions[u.want].reset().fadeIn(0.25).play(); u.actions[u.cur]?.fadeOut(0.25); u.cur = u.want; }
    u.mixer.update(dt);
  }
}

function upgrade(g) { // turn a drawn chibi into an animated one, keeping the group and what was added to it
  for (const p of g.userData.parts) g.remove(p);
  makeChibi(g.userData.look, g);
}

let loading = null;
export function readyPeople() {
  if (loading) return loading;
  const loader = new GLTFLoader();
  loading = Promise.all([loader.loadAsync(new URL('trau.glb', BASE).href), loader.loadAsync(new URL('chibi.glb', RIG).href), loader.loadAsync(new URL('cho.glb', BASE).href)]).then(([c, body, dg]) => {
    cow = c; shiba = dg;
    people.dog = () => makeDog();
    for (const g of people.dogs) { for (const p of g.userData.parts) g.remove(p); makeDog(g); }
    people.dogs.clear();
    const meshes = []; body.scene.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
    rig = { scene: body.scene, clips: body.animations, pieces: {} };
    for (const o of meshes) (rig.pieces[o.name.replace(/_\d+$/, '')] ||= {})[o.material.name] = o.geometry; // three.js numbers repeated names
    for (const o of meshes.slice(1)) o.removeFromParent();
    rig.scene.add(meshes[0]); // one skin on the skeleton; each villager gives it their own geometry
    people.buffalo = () => makeBuffalo();
    for (const g of people.herd) { for (const p of g.userData.parts) g.remove(p); makeBuffalo(g); }
    people.herd.clear();
    people.make = (l) => makeChibi(l); people.animate = animate;
    for (const g of people.waiting) upgrade(g);
    people.waiting.clear();
  });
  return loading;
}

// Animated villagers: the rigged Tripo3D chibi (below), with the shirt colour of their look and real clips.
// Until the files load, chibi() draws the simple shapes; then every chibi already made is upgraded in place.
import { THREE, people, headGear } from './models.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/SkeletonUtils.js';

const BASE = new URL('../../assets/models/animals/', import.meta.url);

// Which body: an explicit look.body, else guessed from the clothes and hair.
const isFemale = (l) => l.body ? l.body === 'nu' : ['ao-dai', 'tu-than'].includes(l.outfit) || ['bim', 'dai', 'bui'].includes(l.hairStyle);

// The Tripo3D chibi, rigged in Blender by lang-ta-godot/tools/rig_chibi.py: one boy, one girl, their own clips
// (idle, walk, run, sit, pull, holding-both, interact-right, jump, wave, climb). The shirt takes the look's colour.
const RIG = new URL('../../assets/models/rig/', import.meta.url);
const CHIBI_H = 1.75;                     // a head shorter than a door
const SHIRT_HUE = { nam: 0.55, nu: 0.92 };  // the colour each shirt is painted in
const rigs = {}, shirts = new Map();
function shirtTexture(kind, hex) { // the model's picture with the shirt repainted (hue swap on the shirt's own colour)
  const key = `${kind}:${hex}`; if (shirts.has(key)) return shirts.get(key);
  const src = rigs[kind].map.image, cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const cx = cv.getContext('2d'); cx.drawImage(src, 0, 0); const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data;
  const to = new THREE.Color(hex), hsl = {}, c = new THREE.Color();
  for (let i = 0; i < d.length; i += 4) {
    c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); c.getHSL(hsl);
    const dh = Math.abs(((hsl.h - SHIRT_HUE[kind] + 1.5) % 1) - 0.5);
    if (dh > 0.09 || hsl.s < 0.18) continue;
    const m = Math.min(1, (0.09 - dh) / 0.04) * Math.min(1, (hsl.s - 0.18) / 0.14), v = Math.max(d[i], d[i + 1], d[i + 2]) / 255 / 0.85;
    d[i] += (Math.min(255, to.r * 255 * v) - d[i]) * m; d[i + 1] += (Math.min(255, to.g * 255 * v) - d[i + 1]) * m; d[i + 2] += (Math.min(255, to.b * 255 * v) - d[i + 2]) * m;
  }
  cx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; shirts.set(key, tex); return tex;
}
function makeChibi(l = {}, g = new THREE.Group()) {
  const kind = isFemale(l) ? 'nu' : 'nam', R = rigs[kind];
  if (!R) return null;
  const m = cloneRig(R.scene), tall = { thap: 0.9, cao: 1.1 }[l.height] || 1, wide = { gay: 0.88, tron: 1.15 }[l.build] || 1;
  m.scale.set(CHIBI_H * wide, CHIBI_H * tall, CHIBI_H * wide);
  const map = l.shirt != null ? shirtTexture(kind, l.shirt) : R.map, bones = {};
  m.traverse((o) => { if (o.isSkinnedMesh) { o.material = new THREE.MeshToonMaterial({ map }); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } if (o.isBone) bones[o.name.replace('.', '')] = o; }); // three.js drops the dot: upperarm.L is upperarmL
  if (kind === 'nu' && ['la', 'quai-thao'].includes(l.hat)) { // her nón lá on the head bone (the boy's is part of his model)
    const hat = new THREE.Group(); hat.position.set(0, 0.44, 0.01); hat.scale.setScalar(0.38); headGear(hat, { hat: l.hat, strap: false }); bones.head.add(hat);
  }
  g.add(m);
  if (l.ring != null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: l.ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; g.add(r);
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of R.clips) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  const ud = g.userData;
  (ud.arms ||= []).splice(0, 2, bones.upperarmR, bones.upperarmL);
  (ud.legs ||= []).splice(0, 2, bones.thighR, bones.thighL);
  Object.assign(ud, { hat: null, head: bones.head, torso: bones.spine, mixer, actions, cur: 'idle', last: null, look: l });
  if (l.scale) g.scale.setScalar(l.scale);
  return g;
}

// Walk when moving, idle otherwise; act names another clip (sit, pick-up, interact-right, ...).
// metres a second each stepping clip covers at 1x (the chibis' short legs, measured in the Godot build's tests/_stride.gd)
const CLIP_SPEED = { run: 1.6, walk: 0.45, carry: 0.43, sprint: 2 };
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
  loading = Promise.all([loader.loadAsync(new URL('trau.glb', BASE).href), ...['nam', 'nu'].map((k) => loader.loadAsync(new URL(`chibi-${k}.glb`, RIG).href)), loader.loadAsync(new URL('cho.glb', BASE).href)]).then(([c, nam, nu, dg]) => {
    cow = c; shiba = dg;
    people.dog = () => makeDog();
    for (const g of people.dogs) { for (const p of g.userData.parts) g.remove(p); makeDog(g); }
    people.dogs.clear();
    for (const [k, gl] of [['nam', nam], ['nu', nu]]) { let map = null; gl.scene.traverse((o) => { if (o.isSkinnedMesh) map = o.material.map; }); rigs[k] = { scene: gl.scene, clips: gl.animations, map }; }
    people.buffalo = () => makeBuffalo();
    for (const g of people.herd) { for (const p of g.userData.parts) g.remove(p); makeBuffalo(g); }
    people.herd.clear();
    people.make = (l) => makeChibi(l); people.animate = animate;
    for (const g of people.waiting) upgrade(g);
    people.waiting.clear();
  });
  return loading;
}

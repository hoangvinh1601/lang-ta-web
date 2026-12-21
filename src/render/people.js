// Animated villagers: Kenney Mini Characters (CC0), converted by tools/people.py into light files with
// one colour and one region per vertex (shirt, trousers, shoes, skin, hair). Each villager gets the
// colours of their look, a nón lá or khăn from headGear on the head bone, and real walk/idle clips.
// Until the files load, chibi() draws the simple shapes; then every chibi already made is upgraded in place.
import { THREE, people, headGear, faceParts, toonVC } from './models.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/SkeletonUtils.js';

const BASE = new URL('../../assets/models/people/', import.meta.url);
const MALE = ['male-a', 'male-c', 'male-d', 'male-e', 'male-f'];
const BEARD = ['male-b', 'male-g']; // these two have a full beard in their hair: only for villagers with a beard
const FEMALE = ['female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f'];
const SIZE = 3;                        // Kenney characters are 0.67 tall; ours are 2
const HEAD = { y: 0.164, z: -0.01, k: 0.42 }; // where the drawn head (radius 0.5) sits on the head bone
const lib = new Map();
let clips = [];

// Which body: an explicit look.body, else guessed from the clothes and hair.
const isFemale = (l) => l.body ? l.body === 'nu' : ['ao-dai', 'tu-than'].includes(l.outfit) || ['bim', 'dai', 'bui'].includes(l.hairStyle);
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function colours(l) {
  const outfit = l.outfit || 'ba-ba', shirt = l.shirt ?? 0x2f80ed;
  const top = outfit === 'hoc-tro' ? 0xf7f7f7 : outfit === 'ba-lo' ? 0xf7f7f7 : shirt;
  const legs = outfit === 'ao-dai' ? 0xffffff : outfit === 'ba-lo' ? shirt : outfit === 'hoc-tro' ? 0x1f4fa8 : outfit === 'tu-than' ? 0x2b2b2b : l.pants ?? 0x2b2b3a;
  return [null, top, legs, 0x5a3b22, l.skin ?? 0xffd2a8, l.beard || l.hair || 0x3b2a1e].map((h) => h === null ? null : new THREE.Color(h));
}

function dress(mesh, l) { // a copy of the geometry with this villager's colours
  const g = mesh.geometry.clone(), base = g.attributes.color, reg = g.attributes._region, set = colours(l);
  if (mesh.name === 'head-mesh') set[0] = set[4]; // the model's own eyes and mouth become skin: we draw our face on top
  const out = new Float32Array(base.count * 3), c = new THREE.Color();
  for (let i = 0; i < base.count; i++) {
    const r = set[reg.getX(i)];
    (r || c.fromBufferAttribute(base, i).convertSRGBToLinear()).toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  mesh.geometry = g; mesh.material = toonVC(); mesh.castShadow = true; mesh.receiveShadow = true;
}

function outfitPieces(bones, l) { // clothes the model does not have: áo dài flaps, khăn quàng đỏ
  const col = l.shirt ?? 0x2f80ed;
  if (l.outfit === 'ao-dai') for (const z of [0.125, -0.125]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.012), new THREE.MeshToonMaterial({ color: col }));
    p.position.set(0, -0.07, z); p.rotation.x = z > 0 ? 0.12 : -0.12; p.castShadow = true; bones.torso.add(p);
  }
  if (l.outfit === 'hoc-tro') {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 4), new THREE.MeshToonMaterial({ color: 0xda251d }));
    s.position.set(0.01, 0.12, 0.125); s.rotation.x = Math.PI; bones.torso.add(s);
  }
}

// A villager with this look, or null before the files have loaded.
function make(l = {}, g = new THREE.Group()) {
  const list = l.beard ? BEARD : isFemale(l) ? FEMALE : MALE;
  const name = list[(l.variant ?? hash(`${l.face}${l.eyes}${l.shirt}${l.hair}${l.hat}${l.outfit}`)) % list.length];
  const src = lib.get(name);
  if (!src) return null;
  const m = cloneRig(src); m.scale.setScalar(SIZE);
  const bones = {};
  m.traverse((o) => { if (o.isSkinnedMesh) dress(o, l); if (o.isBone) bones[o.name] = o; });
  const gear = new THREE.Group(); gear.position.set(0, HEAD.y, HEAD.z); gear.scale.setScalar(HEAD.k);
  const hat = gear.clone(); // the hat on its own, so the camera can hide it when it comes close
  faceParts(gear, l);
  headGear(hat, { hat: l.hat ?? 'la', hair: l.hair, strap: false }); // the model's own beard, in the beard colour
  hat.traverse((o) => { o.castShadow = false; }); // no hat shadow over the face
  bones.head.add(gear, hat); outfitPieces(bones, l);
  g.add(m);
  if (l.ring != null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: l.ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; g.add(r);
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of clips) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  const ud = g.userData;
  // the same arrays the drawn chibi had, so code that holds them (rope holders, readers) keeps working
  (ud.arms ||= []).splice(0, 2, bones['arm-right'], bones['arm-left']);
  (ud.legs ||= []).splice(0, 2, bones['leg-right'], bones['leg-left']);
  Object.assign(ud, { hat, head: bones.head, torso: bones.torso, mixer, actions, cur: 'idle', last: null, look: l });
  if (l.scale) g.scale.setScalar(l.scale);
  const tall = { thap: 0.9, cao: 1.1 }[l.height] || 1, wide = { gay: 0.88, tron: 1.15 }[l.build] || 1;
  m.scale.set(SIZE * wide, SIZE * tall, SIZE * wide);
  return g;
}

// Walk when moving, idle otherwise; act names another clip (sit, pick-up, interact-right, ...).
function animate(c, t, moving, act) {
  const u = c.userData, dt = u.last === null ? 0 : Math.min(0.1, Math.max(0, t - u.last)); u.last = t;
  const want = u.actions[act] ? act : moving ? 'walk' : 'idle';
  if (want !== u.cur) { u.actions[want].reset().fadeIn(0.2).play(); u.actions[u.cur].fadeOut(0.2); u.cur = want; }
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
  make(g.userData.look, g);
}

let loading = null;
export function readyPeople() {
  if (loading) return loading;
  const loader = new GLTFLoader(), file = (n) => loader.loadAsync(new URL(`${n}.glb`, BASE).href);
  loading = Promise.all([file('anims'), loader.loadAsync(new URL('../animals/trau.glb', BASE).href), ...[...MALE, ...BEARD, ...FEMALE].map(file)]).then(([a, c, ...models]) => {
    clips = a.animations; cow = c;
    people.buffalo = () => makeBuffalo();
    for (const g of people.herd) { for (const p of g.userData.parts) g.remove(p); makeBuffalo(g); }
    people.herd.clear();
    [...MALE, ...BEARD, ...FEMALE].forEach((n, i) => lib.set(n, models[i].scene));
    people.make = (l) => make(l); people.animate = animate;
    for (const g of people.waiting) upgrade(g);
    people.waiting.clear();
  });
  return loading;
}

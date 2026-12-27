// Animated villagers: sculpted chibis dressed from their look, with motion-capture clips.
// readyPeople() fetches them all; the game waits for it before it builds anything (ui/app.js).
import { THREE, blob, clay, part } from './models.js';
import { pieces, colours, left, FACE, ON_HEAD } from '../game/dress.js';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone as cloneRig } from '../../vendor/three/utils/SkeletonUtils.js';

const BASE = new URL('../../assets/models/', import.meta.url);

// The villagers: assets/models/rig/chibi.glb (sculpted by lang-ta-godot/tools/chibi_build.py) holds one skeleton, its
// moves, and closed pieces: head, faces, hair, clothes, hats. A look picks its pieces and colours (game/dress.js);
// here they become one coloured mesh, so each villager is a single draw with nothing painted from a picture.
const CHIBI_H = 1.72;                     // a head shorter than a door (the hat goes on top)
let rig = null; const dressed = new Map();
const ROUND = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.2); // a person in any move, hat and all, in the model's own size: who is out of the picture is not drawn
const matte = clay({ vertexColors: true });
function dress(l, names = pieces(l)) {
  const col = colours(l), key = JSON.stringify([names, col, l.face]);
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
// The same person in other clothes (dress.js: in the river)
export function wear(c, l) { c.traverse((o) => { if (o.isSkinnedMesh) o.geometry = dress(l); }); }
// Hat on the folded shirt, on the bank while their owner swims. The hat is always made, seen or not, so it is ready to draw before play starts
export function clothes(l) {
  const { hat, shirt } = left(l), g = new THREE.Group(), o = new THREE.Mesh(dress(l, [hat || 'non-la']), matte);
  if (shirt) for (const [w, h, d, x, y] of [[0.46, 0.09, 0.36, 0, 0.045], [0.4, 0.07, 0.3, 0.02, 0.125]]) g.add(part(new THREE.BoxGeometry(w, h, d), colours(l).shirt, x, y, 0));
  o.visible = !!hat; o.geometry.computeBoundingBox(); o.scale.setScalar(CHIBI_H); o.position.set(0.12, (shirt ? 0.16 : 0) - o.geometry.boundingBox.min.y * CHIBI_H, 0.1); g.add(o); return g;
}
export function chibi(l = {}) {
  const g = new THREE.Group(), m = cloneRig(rig.scene), tall = { thap: 0.9, cao: 1.1 }[l.height] || 1, wide = { gay: 0.88, tron: 1.15 }[l.build] || 1, bones = {};
  m.scale.set(CHIBI_H * wide, CHIBI_H * tall, CHIBI_H * wide);
  m.traverse((o) => { if (o.isSkinnedMesh) { o.geometry = dress(l); o.material = matte; o.castShadow = true; o.receiveShadow = true; o.boundingSphere = ROUND; } if (o.isBone) bones[o.name.replace('.', '')] = o; }); // three.js drops the dot: upperarm.L is upperarmL
  const mark = new THREE.Group(); mark.add(blob()); g.add(m, mark); // what lies on the ground under you
  if (l.ring != null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.78, 28), new THREE.MeshBasicMaterial({ color: l.ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.075; mark.add(r);
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of rig.clips) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  g.userData = { arms: [bones.upperarmR, bones.upperarmL], legs: [bones.thighR, bones.thighL], head: bones.head, handR: bones.handR, handL: bones.handL, mixer, actions, cur: 'idle', last: null, mark };
  if (l.scale) g.scale.setScalar(l.scale);
  return g;
}

// Put a thing in a hand: it keeps its own size and stands along the fingers.
export function inHand(bone, o) { bone.updateWorldMatrix(true, false); const k = 1 / new THREE.Vector3().setFromMatrixScale(bone.matrixWorld).x; o.scale.setScalar(k); o.position.set(0, 0.06 * k, 0); o.rotation.set(0, 0, 0); bone.add(o); }

// Walk when moving, idle otherwise; act names another clip (sit, pick-up, interact-right, ...).
// metres a second each stepping clip covers at 1x (measured in the Godot build's tests/_stride.gd)
const CLIP_SPEED = { run: 2.0, walk: 0.5, carry: 0.56, sprint: 2.5 }, RACE = 5; // from here on a run is a sprint
export function animateChibi(c, t, moving, act, speed = 0) {
  const u = c.userData, dt = u.last === null ? 0 : Math.min(0.1, Math.max(0, t - u.last)); u.last = t;
  const want = u.actions[act] ? act : moving ? (speed > RACE ? 'sprint' : 'run') : 'idle';
  if (want !== u.cur) { const a = u.actions[want].reset().fadeIn(want === 'jump' ? 0.06 : 0.15).play(); if (want === 'jump') { a.time = 0.24; a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } // off the ground at once, then the legs stay as they are
    u.actions[u.cur].fadeOut(0.15); u.cur = want; }
  u.actions[want].timeScale = speed > 0 && CLIP_SPEED[want] ? Math.min(3, Math.max(0.7, speed / CLIP_SPEED[want])) : want === 'swim' ? 0.5 + speed * 0.35 : 1; // feet keep pace with the ground, strokes with the water
  u.mixer.update(dt);
}

// Buffalo: Quaternius Farm Animals cow (CC0), converted by tools/fbx2glb.mjs, painted water-buffalo grey,
// with curved horns added on the head bone. Each walks or stands; tickHerd moves them all once a frame.
let cow = null;
const herd = new Set();
const HIDE = { White: 0x4d4f5a, Black: 0x33343c, Pink: 0x8a7f88 };
export function buffalo() {
  const g = new THREE.Group(), m = cloneRig(cow.scene), box = new THREE.Box3().setFromObject(cow.scene), k = 2.8 / box.getSize(new THREE.Vector3()).z;
  m.scale.setScalar(k); m.position.y = -box.min.y * k;
  let head = null;
  m.traverse((o) => {
    if (o.isMesh) { const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((x) => clay({ color: HIDE[x.name] ?? 0x4d4f5a })); o.material = mats.length > 1 ? mats : mats[0]; o.castShadow = true; }
    if (o.isBone && o.name === 'Head') head = o;
  });
  g.add(m); m.updateMatrixWorld(true);
  if (head) { // horns in buffalo-sized units, whatever the bone's own scale
    const holder = new THREE.Group(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    head.getWorldQuaternion(q); head.getWorldScale(sc);
    holder.quaternion.copy(q.invert()); holder.scale.setScalar(1 / sc.x * g.scale.x); head.add(holder);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12, Math.PI), clay({ color: 0xe8e0d0 }));
      horn.position.set(s * 0.16, BUFF.hornY, BUFF.hornZ); horn.rotation.set(0, Math.PI / 2, s * 0.6); holder.add(horn);
    }
  }
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of cow.animations) actions[c.name] = mixer.clipAction(c);
  actions.idle?.play();
  g.userData = { mixer, actions, cur: 'idle', want: 'idle', last: null };
  herd.add(g);
  return g;
}
// Dog: Quaternius Shiba Inu (CC0, via Poly Pizza): walks, gallops, sniffs, with real four-legged gaits
let shiba = null;
export function dog() {
  const g = new THREE.Group(), m = cloneRig(shiba.scene);
  m.scale.setScalar(0.24); // the model is about 4 m nose to tail: this makes it a 1 m village dog
  m.traverse((o) => { if (o.isMesh) { o.material = clay({ color: o.material.color }); o.castShadow = true; } });
  g.add(m);
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of shiba.animations) actions[c.name.replace('-loop', '')] = mixer.clipAction(c);
  actions.Idle?.play();
  g.userData = { mixer, actions, cur: 'Idle', want: 'Idle', last: null };
  herd.add(g);
  return g;
}
export const BUFF = { hornY: 0.25, hornZ: 0.05 };
export function animateBuffalo(b, moving) { b.userData.want = moving ? 'walk' : 'idle'; }
export function tickHerd(t) {
  for (const b of herd) {
    if (!b.parent) { herd.delete(b); continue; }
    const u = b.userData, dt = u.last === null ? 0 : Math.min(0.1, Math.max(0, t - u.last)); u.last = t;
    if (u.want !== u.cur && u.actions[u.want]) { u.actions[u.want].reset().fadeIn(0.25).play(); u.actions[u.cur]?.fadeOut(0.25); u.cur = u.want; }
    u.mixer.update(dt);
  }
}

export async function readyPeople() {
  const loader = new GLTFLoader(), get = (f) => loader.loadAsync(new URL(f, BASE).href);
  const [c, body, d] = await Promise.all([get('animals/trau.glb'), get('rig/chibi.glb'), get('animals/cho.glb')]);
  cow = c; shiba = d;
  const meshes = []; body.scene.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  rig = { scene: body.scene, clips: body.animations, pieces: {} };
  for (const o of meshes) (rig.pieces[o.name.replace(/_\d+$/, '')] ||= {})[o.material.name] = o.geometry; // three.js numbers repeated names
  for (const o of meshes.slice(1)) o.removeFromParent();
  rig.scene.add(meshes[0]); // one skin on the skeleton; each villager gives it their own geometry
}

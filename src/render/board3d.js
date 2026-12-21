// 3D boards for Cờ gánh and Ô ăn quan, on a low wooden bed (phản) under the open sky.
// Cờ gánh: a piece lifts, flies over to its new point and lands; captured pieces flip over
// to the other side's colour. Ô ăn quan: a hand scoops the stones from a pit, drops them one by
// one along the board, and slams down to take a capture. Moves come from the snapshot's `last`.
import { THREE, part, tpart, createStage, itemMesh, palm, bush, haystack, lantern } from './models.js';
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';

const SKIN = 0xffdcc0, ease = (k) => k * k * (3 - 2 * k);

export function createBoard3D(canvas, game) {
  const stage = createStage(canvas, { shadowSpan: 10 }), { scene, camera } = stage;
  const ground = part(new THREE.CircleGeometry(40, 40), 0x86d86a, 0, 0, 0, { outline: 0 }); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const bed = tpart(new THREE.BoxGeometry(game === 'o-an-quan' ? 12 : 7.4, 0.5, game === 'o-an-quan' ? 5.4 : 7.4), 'planks', '#a8743f', 0, 0.75, 0);
  scene.add(bed); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) scene.add(part(new THREE.BoxGeometry(0.4, 0.5, 0.4), 0x7a4b1f, x * (game === 'o-an-quan' ? 5.5 : 3.3), 0.25, z * (game === 'o-an-quan' ? 2.3 : 3.3)));
  const TOP = 1.0, view = { yaw: 0, firstPerson: false };
  // a little yard around the bed: palms, bushes, a haystack, lanterns
  for (const [x, z, f] of [[-9, -6, palm], [8, -8, palm], [11, 2, palm], [-11, 4, bush], [6, 9, bush], [-6, 10, haystack], [9.5, -3, bush], [-4, -10, palm]]) { const o = f(); o.position.set(x, 0, z); scene.add(o); }
  for (const x of [-7, 7]) { const l = lantern(); l.position.set(x, 0, -4); scene.add(l); }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), hit = new THREE.Vector3();
  const shake = { k: 0 };
  const g = game === 'o-an-quan' ? oaqBoard(scene, TOP) : ganhBoard(scene, TOP);
  camera.position.set(0, game === 'o-an-quan' ? 9 : 10, game === 'o-an-quan' ? 9.5 : 8.5);

  function toWorld(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1 }, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  }
  let t = 0;
  return {
    view,
    pick: (cx, cy) => { const p = toWorld(cx, cy); return p ? g.pick(p.x, p.z) : -1; },
    busy: () => g.busy(),
    skip: () => g.skip(),
    draw(s, myTeam, dt, ui = {}) {
      t += dt;
      g.update(s, dt, ui, myTeam, shake);
      const a = view.yaw + (myTeam === 2 ? Math.PI : 0), d = game === 'o-an-quan' ? 10 : 9.5;
      const sx = shake.k > 0 ? Math.sin(t * 70) * shake.k * 0.25 : 0; shake.k = Math.max(0, shake.k - dt * 2);
      camera.position.set(Math.sin(a) * d + sx, game === 'o-an-quan' ? 7 : 7.5, Math.cos(a) * d);
      camera.lookAt(0, TOP, 0);
      stage.follow(0, 0, dt);
      stage.renderer.render(scene, camera);
    },
    resize: stage.resize, dispose: stage.dispose,
  };
}

// ---------- Cờ gánh ----------
function ganhBoard(scene, TOP) {
  const N = GANH.SIZE, step = 1.5, pos = (i) => ({ x: ((i % N) - 2) * step, z: (Math.floor(i / N) - 2) * step });
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'); c.fillStyle = '#e9cf98'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#6b4a22'; c.lineWidth = 6;
  const px = (i) => [((i % N) + 0.5) * 512 / N, (Math.floor(i / N) + 0.5) * 512 / N];
  for (let i = 0; i < N * N; i++) for (const { to } of GANH.neighbours(i)) if (to > i) { c.beginPath(); c.moveTo(...px(i)); c.lineTo(...px(to)); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(N * step, 0.08, N * step), new THREE.MeshToonMaterial({ map: tex })); board.position.y = TOP + 0.04; board.receiveShadow = true; scene.add(board);
  const marks = new THREE.Group(); scene.add(marks);
  let shown = null, seen = -1, anim = null; // shown: board drawn now; anim: { piece, from, to, t, after, turned }
  const pieces = new Map(); // point -> mesh
  const make = (team) => { const m = itemMesh(team === 1 ? 'non-la' : 'gao-dua', team); m.scale.setScalar(1.25); return m; };
  function lay(b) {
    for (const m of pieces.values()) scene.remove(m); pieces.clear();
    b.forEach((v, i) => { if (!v) return; const m = make(v), p = pos(i); m.position.set(p.x, TOP + 0.08, p.z); scene.add(m); pieces.set(i, m); });
  }
  const ring = (i, col, r = 0.55) => { const p = pos(i), m = new THREE.Mesh(new THREE.RingGeometry(r * 0.8, r, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, TOP + 0.1, p.z); marks.add(m); };
  return {
    busy: () => !!anim,
    skip() { if (anim) { anim.t = 99; } },
    pick(x, z) { let best = -1, bd = step * 0.45; for (let i = 0; i < N * N; i++) { const p = pos(i), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } } return best; },
    update(s, dt, ui) {
      if (!shown) { shown = (s.last?.before || s.s).b.slice(); lay(shown); seen = s.moveNo ? s.moveNo - (s.last ? 1 : 0) : 0; }
      if (!anim && s.moveNo > seen && s.last) { // start the next move
        seen = s.moveNo;
        const { team, move, before } = s.last, after = GANH.clone(before); GANH.apply(after, team, move);
        shown = before.b.slice(); lay(shown);
        anim = { piece: pieces.get(move.from), ...move, t: 0, after: after.b, turned: after.b.map((v, i) => (before.b[i] && v && v !== before.b[i] ? i : -1)).filter((i) => i >= 0) };
      }
      if (anim) {
        anim.t += dt;
        const k = Math.min(1, anim.t / 0.8), a = pos(anim.from), b = pos(anim.to);
        if (anim.piece) { anim.piece.position.set(a.x + (b.x - a.x) * ease(k), TOP + 0.08 + Math.sin(k * Math.PI) * 1.6, a.z + (b.z - a.z) * ease(k)); anim.piece.rotation.y = k * Math.PI * 2; }
        const flip = Math.min(1, Math.max(0, (anim.t - 0.8) / 0.5));
        for (const i of anim.turned) { const m = pieces.get(i); if (m) { m.rotation.z = flip * Math.PI; m.position.y = TOP + 0.08 + Math.sin(flip * Math.PI) * 0.9; } }
        if (anim.t > 1.5) { shown = anim.after.slice(); lay(shown); anim = null; }
      } else if (s.s.b.join() !== shown.join() && !(s.moveNo > seen)) { shown = s.s.b.slice(); lay(shown); }
      marks.clear();
      if (!anim && ui.sel >= 0) { ring(ui.sel, 0xffd54a, 0.75); for (const { to } of GANH.neighbours(ui.sel)) if (!s.s.b[to]) ring(to, 0xffb300, 0.4); }
      if (anim) for (const i of anim.turned) ring(i, 0xeb4b3d, 0.8);
    },
  };
}

// ---------- Ô ăn quan ----------
function oaqBoard(scene, TOP) {
  // pits 1..5 near you (team 1 side, +z), 7..11 far side; quan 0 on the left, 6 on the right
  const pitPos = (i) => (i === 0 ? { x: -4.6, z: 0 } : i === 6 ? { x: 4.6, z: 0 } : i < 6 ? { x: -4.6 + i * 1.53, z: 0.85 } : { x: 4.6 - (i - 6) * 1.53, z: -0.85 });
  for (let i = 0; i < 12; i++) {
    const p = pitPos(i), q = OAQ.isQuan(i);
    const m = q ? new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 28, 1, false, i === 0 ? Math.PI : 0, Math.PI), new THREE.MeshToonMaterial({ color: 0xd9b27a }))
      : new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.55), new THREE.MeshToonMaterial({ color: 0xd9b27a }));
    m.position.set(p.x, TOP + 0.03, p.z); m.receiveShadow = true; scene.add(m);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x5a3519 })); edge.position.copy(m.position); scene.add(edge);
  }
  const MAXS = 80, stones = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshToonMaterial({ color: 0x9a9aa3 }), MAXS);
  stones.castShadow = true; scene.add(stones);
  const bigs = [0, 6].map(() => { const b = part(new THREE.DodecahedronGeometry(0.32), 0x5f5f68, 0, 0, 0); scene.add(b); return b; });
  const hand = makeHand(); scene.add(hand); hand.visible = false;
  const count = label(); scene.add(count); count.visible = false;
  const scores = { 1: pile(scene, -4.7, 2.0), 2: pile(scene, 4.7, -2.0) };
  const m4 = new THREE.Matrix4(), sel = new THREE.Group(); scene.add(sel);
  let shown = null, seen = -1, steps = [], stepT = 0, flying = null;
  function lay(b) {
    let k = 0;
    for (let i = 0; i < 12; i++) {
      const p = pitPos(i);
      for (let n = 0; n < b.c[i] && k < MAXS; n++, k++) { const a = n * 2.4 + i, r = 0.12 + (n % 7) * 0.07; m4.makeTranslation(p.x + Math.cos(a) * r * (OAQ.isQuan(i) ? 0.5 : 1) + (i === 0 ? -0.35 : i === 6 ? 0.35 : 0), TOP + 0.13 + Math.floor(n / 7) * 0.12, p.z + Math.sin(a) * r); stones.setMatrixAt(k, m4); }
    }
    stones.count = k; stones.instanceMatrix.needsUpdate = true;
    [0, 6].forEach((q, j) => { bigs[j].visible = !!b.big[q]; const p = pitPos(q); bigs[j].position.set(p.x + (q === 0 ? -0.45 : 0.45), TOP + 0.3, p.z); });
    for (const t of [1, 2]) scores[t].set(b.score[t]);
  }
  return {
    busy: () => steps.length > 0,
    skip() { if (steps.length) { shown = steps[steps.length - 1].s; steps = []; lay(shown); hand.visible = count.visible = false; } },
    pick(x, z) { for (let i = 0; i < 12; i++) { if (OAQ.isQuan(i)) continue; const p = pitPos(i); if (Math.abs(p.x - x) < 0.7 && Math.abs(p.z - z) < 0.78) return i; } return -1; },
    update(s, dt, ui, myTeam, shake) {
      if (!shown) { shown = s.last?.before || s.s; seen = s.moveNo ? s.moveNo - (s.last ? 1 : 0) : 0; lay(shown); }
      if (!steps.length && s.moveNo > seen && s.last) { // replay the next move with the hand
        seen = s.moveNo; const log = []; OAQ.sow(OAQ.clone(s.last.before), s.last.team, s.last.move, log);
        steps = log; stepT = 0; shown = s.last.before; lay(shown);
      }
      if (steps.length) {
        const e = steps[0], DUR = { pick: 0.9, drop: 0.42, eat: 1.1, end: 0.8 }[e.k], p = pitPos(e.i);
        stepT += dt; const k = Math.min(1, stepT / DUR);
        hand.visible = count.visible = true;
        const lift = e.k === 'eat' ? (k < 0.55 ? k / 0.55 * 1.6 : Math.max(0, 1.6 - (k - 0.55) / 0.15 * 1.6)) : e.k === 'pick' ? 1.2 - Math.sin(k * Math.PI) * 0.9 : 0.9 - Math.sin(k * Math.PI) * 0.4;
        hand.position.lerp(new THREE.Vector3(p.x, TOP + 0.6 + lift, p.z + 0.35), Math.min(1, dt * 12));
        hand.rotation.x = e.k === 'eat' && k > 0.55 ? 0.3 : -0.2;
        count.position.set(hand.position.x, hand.position.y + 1.3, hand.position.z); count.set(e.k === 'eat' ? `+${e.v}` : `${e.hand}`);
        if (e.k === 'eat' && k > 0.7 && !e.slam) { e.slam = true; shake.k = 0.8; }
        if (k >= 1) { shown = e.s; lay(shown); steps.shift(); stepT = 0; if (!steps.length) hand.visible = count.visible = false; }
      } else if (s.moveNo <= seen && JSON.stringify(s.s) !== JSON.stringify(shown)) { shown = s.s; lay(shown); }
      sel.clear();
      if (!steps.length && ui.sel >= 0) { const p = pitPos(ui.sel), r = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffd54a })); r.rotation.x = -Math.PI / 2; r.position.set(p.x, TOP + 0.1, p.z); sel.add(r); }
      if (!steps.length && myTeam && s.turn === myTeam && !s.over) for (const i of OAQ.PITS[myTeam]) if (shown.c[i] && i !== ui.sel) { const p = pitPos(i), r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); r.rotation.x = -Math.PI / 2; r.position.set(p.x, TOP + 0.09, p.z); sel.add(r); }
    },
  };
}

// A cartoon hand: palm, four fingers and a thumb, cupped a little.
function makeHand() {
  const g = new THREE.Group();
  const palm = part(new THREE.BoxGeometry(0.7, 0.22, 0.8), SKIN, 0, 0, 0); g.add(palm);
  for (let i = 0; i < 4; i++) { const f = part(new THREE.CapsuleGeometry(0.08, 0.36, 4, 8), SKIN, -0.25 + i * 0.17, -0.05, -0.55); f.rotation.x = Math.PI / 2 + 0.4; g.add(f); }
  const th = part(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), SKIN, 0.42, -0.02, -0.05); th.rotation.z = 1.1; g.add(th);
  g.scale.setScalar(2);
  return g;
}

// A floating number (stones in hand, points taken).
function label() {
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 64; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(2.1, 0.7, 1);
  let last = '';
  sp.set = (text) => { if (text === last) return; last = text; c.clearRect(0, 0, 192, 64); c.fillStyle = '#fffdf5'; c.beginPath(); c.roundRect(4, 4, 184, 56, 20); c.fill(); c.lineWidth = 4; c.strokeStyle = '#3b2a1e'; c.stroke(); c.fillStyle = '#3b2a1e'; c.font = 'bold 36px system-ui'; c.textAlign = 'center'; c.fillText(text, 96, 46); tex.needsUpdate = true; };
  return sp;
}

// Each side's points as a little heap of stones beside the board, with the number.
function pile(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 1.0, z); scene.add(g);
  const tag = label(); tag.position.set(0, 0.8, 0); g.add(tag);
  const heap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshToonMaterial({ color: 0x8d8d96 }), 60); g.add(heap);
  const m4 = new THREE.Matrix4();
  g.set = (n) => { const k = Math.min(60, n); for (let i = 0; i < k; i++) { const a = i * 2.4, r = 0.1 + (i % 9) * 0.06; m4.makeTranslation(Math.cos(a) * r, 0.1 + Math.floor(i / 9) * 0.1, Math.sin(a) * r); heap.setMatrixAt(i, m4); } heap.count = k; heap.instanceMatrix.needsUpdate = true; tag.set(`${n} điểm`); };
  return g;
}

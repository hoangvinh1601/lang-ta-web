// 3D boards for Cờ gánh and Ô ăn quan, on a low wooden bed (phản) in front of the đình.
// Cờ gánh: a piece lifts, flies over to its new point and lands; captured pieces flip over
// to the other side's colour. Ô ăn quan: a hand scoops the stones from a pit, drops them one by
// one along the board, and slams down to take a capture. Moves come from the snapshot's `last`.
import { THREE, clay, part, tpart, itemMesh, blob } from './models.js';
import { chibi, animateChibi } from './people.js';
import * as OAQ from '../games/o-an-quan.js';
import * as GANH from '../games/co-ganh.js';

const TOP = 1.0, SKIN = 0xffdcc0, ease = (k) => k * k * (3 - 2 * k);

// yard: the spot in the village it is played on (village3d.js, lend); place: the element your finger or mouse is on.
// opts.onMove(move): your hand finished a move. opts.myTurn(): true when it is your turn to play.
export function createBoard3D(yard, place, game, opts = {}) {
  const { scene, camera } = yard, oaq = game === 'o-an-quan', still = (m) => { m.userData.still = true; scene.add(m); };
  const bed = tpart(new THREE.BoxGeometry(oaq ? 12 : 7.4, 0.5, oaq ? 5.4 : 7.4), 'planks', '#a8743f', 0, 0.75, 0);
  still(bed); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) still(part(new THREE.BoxGeometry(0.4, 0.5, 0.4), 0x7a4b1f, x * (oaq ? 5.5 : 3.3), 0.25, z * (oaq ? 2.3 : 3.3)));
  // your fingertips are where you point, or your hand waits beside the board; the other player's comes from across the table
  const me = makeHand(SKIN), foe = makeHand(0xe8b894);
  me.rest = new THREE.Vector3(oaq ? 3.5 : 4.4, TOP + 0.6, oaq ? 3 : 2.6); foe.rest = new THREE.Vector3(oaq ? -1.6 : -1.4, TOP + 0.5, oaq ? -2 : -2.8);
  for (const h of [me, foe]) { h.tip.copy(h.rest); scene.add(h, h.shade); }
  // hands belong to arms: a short sleeve towards your shoulder, which is under the window, and theirs all the way to the
  // villager sitting across the table (so no hand floats on its own)
  const across = chibi({ outfit: 'ba-ba', shirt: 0xeb4b3d, hat: 'la' }); across.scale.setScalar(1.25); scene.add(across);
  const armOf = (color) => { const a = part(new THREE.CylinderGeometry(0.17, 0.2, 1, 10), color, 0, 0, 0); scene.add(a); return a; };
  me.arm = armOf(0x5b86c9); foe.arm = armOf(0xeb4b3d);
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  function reach(h, most = Infinity) { // the hand behind its fingertips, its cuff towards the shoulder, and the sleeve that way, no longer than `most`
    const turn = h.rotation.y = Math.atan2(h.shoulder.x - h.tip.x, h.shoulder.z - h.tip.z); h.position.set(h.tip.x + Math.sin(turn) * TIPS, h.tip.y, h.tip.z + Math.cos(turn) * TIPS);
    h.updateMatrix(); const wrist = tmp.set(0, 0.02, 0.6).applyMatrix4(h.matrix), way = h.shoulder.clone().sub(wrist).clampLength(0, most);
    h.arm.position.copy(wrist).addScaledVector(way, 0.5); h.arm.scale.set(1, way.length(), 1); h.arm.quaternion.setFromUnitVectors(up, way.normalize());
    h.shade.position.set(h.position.x, TOP + 0.1, h.position.z);
  }
  // the sleeve starts at the villager's own shoulder bone, the arm nearer the hand; that arm's own mesh
  // folds away (bone scaled down after the pose is applied) so they don't show two right arms
  const sh = new THREE.Vector3(), sh2 = new THREE.Vector3();
  function foeShoulder(sd) {
    const { arms } = across.userData;
    across.updateMatrixWorld(true);
    scene.worldToLocal(arms[0].getWorldPosition(sh)); scene.worldToLocal(arms[1].getWorldPosition(sh2));
    const [use, keep] = sh.distanceToSquared(foe.position) < sh2.distanceToSquared(foe.position) ? [arms[0], arms[1]] : [arms[1], arms[0]];
    keep.scale.setScalar(1); use.scale.setScalar(0.02);
    return use === arms[0] ? sh : sh2;
  }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), hit = new THREE.Vector3();
  const shake = { k: 0 }, pointer = { x: 0, z: 0, on: false, down: false };
  const g = oaq ? oaqBoard(scene) : ganhBoard(scene);
  function toWorld(e) {
    const r = place.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return false;
    scene.worldToLocal(hit); pointer.x = hit.x; pointer.z = hit.z; pointer.on = true; return true;
  }
  const ctx = { me, foe, pointer, shake, opts, eye: camera.position };
  place.addEventListener('pointerdown', (e) => { if (!toWorld(e)) return; place.setPointerCapture?.(e.pointerId); pointer.down = true; if (g.busy()) g.skip(); else g.press?.(ctx); });
  place.addEventListener('pointermove', (e) => { toWorld(e); });
  place.addEventListener('pointerup', () => { pointer.down = false; g.release?.(ctx); });
  place.addEventListener('pointerleave', () => { pointer.on = false; });
  const from = new THREE.Vector3(), to = new THREE.Vector3(), corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => new THREE.Vector3(x * (oaq ? 6 : 3.7), TOP, z * (oaq ? 2.7 : 3.7)))); // the whole board
  let t = 0;
  return {
    busy: () => g.busy(),
    draw(s, myTeam, dt, about = null) { // about: you have got up and walk round the yard (game/yard.js)
      t += dt;
      ctx.s = s; ctx.myTeam = myTeam; ctx.t = t;
      g.update(s, dt, ctx);
      const sd = myTeam === 2 ? -1 : 1;
      across.position.set(0, 0, -sd * (oaq ? 3.5 : 4.5)); across.rotation.y = sd > 0 ? 0 : Math.PI; animateChibi(across, t, false);
      me.shoulder.set(1.4, TOP + 1.9, sd * (oaq ? 5.2 : 5.9)); foe.shoulder.copy(foeShoulder(sd)); reach(me, 0.6); reach(foe);
      // seated at the table on your side, looking down at the board like a real player
      const side = myTeam === 2 ? -1 : 1, sx = shake.k > 0 ? Math.sin(t * 70) * shake.k * 0.2 : 0; shake.k = Math.max(0, shake.k - dt * 2);
      for (const o of [me, me.arm, me.shade]) o.visible = !about; if (about) yard.stroll(about, dt);
      else yard.aim(from.set(sx, TOP + (oaq ? 4.2 : 4.6), side * (oaq ? 5.6 : 6.2)), to.set(0, TOP, side * (oaq ? 0.4 : 0.6)), corners, true);
      yard.follow(0, 0, dt); yard.render();
    },
    back: yard.back, clear: yard.clear, resize: yard.resize, dispose: yard.dispose,
  };
}

// Move a hand's fingertips towards a point; open (0) or close (1) its fingers.
function steerHand(h, x, y, z, grip, dt, speed = 14) {
  h.tip.lerp(new THREE.Vector3(x, y, z), Math.min(1, dt * speed));
  h.grip += (grip - h.grip) * Math.min(1, dt * 12);
  for (const f of h.fingers) f.rotation.x = -(0.2 + h.grip * 1.25); // curl down to hold
}
// Over the board your fingertips stand on the line from your eye to the spot you point at, so on the screen they are on it.
const myHandFollows = (ctx, dt, up, grip) => {
  const { me, pointer, eye } = ctx, k = up / (eye.y - TOP || 1);
  if (pointer.on) steerHand(me, pointer.x + (eye.x - pointer.x) * k, TOP + up, pointer.z + (eye.z - pointer.z) * k, grip, dt, 20); else steerHand(me, me.rest.x, me.rest.y, me.rest.z, grip, dt);
};

// Flat marks on the board, put down afresh each frame from the same few meshes.
function markers(scene, segments, inner, turn = 0) {
  const geo = new THREE.RingGeometry(inner, 1, segments, 1, turn).rotateX(-Math.PI / 2), pool = []; let n = 0;
  return {
    clear() { for (const m of pool) m.visible = false; n = 0; },
    add(x, y, z, color, size) {
      if (!pool[n]) { pool[n] = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88 })); scene.add(pool[n]); }
      const m = pool[n++]; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(size); m.material.color.set(color);
    },
  };
}

// ---------- Cờ gánh ----------
// Your turn: press on one of your pieces to pick it up, carry it, let go over an empty point next to
// it. The other side's hand does the same for their moves; captured pieces flip over.
function ganhBoard(scene) {
  const N = GANH.SIZE, step = 1.5, pos = (i) => ({ x: ((i % N) - 2) * step, z: (Math.floor(i / N) - 2) * step });
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'); c.fillStyle = '#e9cf98'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#6b4a22'; c.lineWidth = 6;
  const px = (i) => [((i % N) + 0.5) * 512 / N, (Math.floor(i / N) + 0.5) * 512 / N];
  for (let i = 0; i < N * N; i++) for (const { to } of GANH.neighbours(i)) if (to > i) { c.beginPath(); c.moveTo(...px(i)); c.lineTo(...px(to)); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.BoxGeometry(N * step, 0.08, N * step), clay({ map: tex })); board.position.y = TOP + 0.04; board.receiveShadow = true; scene.add(board);
  const marks = markers(scene, 28, 0.8);
  const pieces = new Map(), make = (team) => { const m = itemMesh(team === 1 ? 'non-la' : 'gao-dua', team); m.scale.setScalar(1.25); return m; };
  let shown = null, seen = -1, anim = null, held = null, mine = 0; // mine: moves of yours already shown by your own hand
  const nearest = (x, z, r = step * 0.5) => { let best = -1, bd = r; for (let i = 0; i < N * N; i++) { const p = pos(i), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } } return best; };
  function lay(b) {
    for (const m of pieces.values()) scene.remove(m); pieces.clear();
    b.forEach((v, i) => { if (!v) return; const m = make(v), p = pos(i); m.position.set(p.x, TOP + 0.08, p.z); scene.add(m); pieces.set(i, m); });
  }
  const ring = (i, col, r) => { const p = pos(i); marks.add(p.x, TOP + 0.1, p.z, col, r); };
  const flips = (before, after) => after.map((v, i) => (before[i] && v && v !== before[i] ? i : -1)).filter((i) => i >= 0);
  return {
    busy: () => !!anim,
    skip() { if (anim) anim.t = 99; },
    press(ctx) {
      const { s, myTeam, pointer } = ctx;
      if (anim || held || !s || s.over || s.turn !== myTeam || !ctx.opts.myTurn?.()) return;
      const i = nearest(pointer.x, pointer.z);
      if (i >= 0 && shown[i] === myTeam) held = { from: i, mesh: pieces.get(i) };
    },
    release(ctx) {
      if (!held) return;
      const to = nearest(ctx.pointer.x, ctx.pointer.z), ok = to >= 0 && !shown[to] && GANH.neighbours(held.from).some((n) => n.to === to);
      const p = pos(ok ? to : held.from); held.mesh.position.set(p.x, TOP + 0.08, p.z);
      if (ok) { // the piece is down where you put it; the rules then turn any captured pieces
        pieces.delete(held.from); pieces.set(to, held.mesh); shown[to] = shown[held.from]; shown[held.from] = 0;
        mine++; ctx.opts.onMove?.({ from: held.from, to });
      }
      held = null;
    },
    update(s, dt, ctx) {
      const { me, foe } = ctx;
      if (!shown) { shown = s.s.b.slice(); lay(shown); seen = s.moveNo || 0; }
      if (!anim && s.moveNo > seen && s.last) {
        seen = s.moveNo;
        const { team, move, before } = s.last, after = GANH.clone(before); GANH.apply(after, team, move);
        const yours = team === ctx.myTeam && mine > 0;
        if (yours) mine--;
        if (!yours) { shown = before.b.slice(); lay(shown); }
        anim = { piece: pieces.get(yours ? move.to : move.from), ...move, t: yours ? 0.9 : 0, after: after.b, turned: flips(before.b, after.b), foe: !yours };
      }
      myHandFollows(ctx, dt, 0.7, held ? 1 : 0); if (held) held.mesh.position.set(me.tip.x, me.tip.y - 0.45, me.tip.z);
      if (anim) {
        anim.t += dt;
        const a = pos(anim.from), b = pos(anim.to);
        if (anim.foe) { // their hand: reach (0–0.5 s), carry (0.5–1.3 s), let go
          const k = Math.min(1, Math.max(0, (anim.t - 0.5) / 0.8)), at = anim.t < 0.5 ? a : { x: a.x + (b.x - a.x) * ease(k), z: a.z + (b.z - a.z) * ease(k) };
          const lift = anim.t < 0.5 ? 1.2 : 0.75 + Math.sin(k * Math.PI) * 0.6;
          steerHand(foe, at.x, TOP + lift + 0.4, at.z, anim.t > 0.4 && anim.t < 1.3 ? 1 : 0, dt);
          if (anim.t >= 0.5 && anim.piece) anim.piece.position.set(foe.tip.x, Math.max(TOP + 0.08, foe.tip.y - 0.45), foe.tip.z);
          if (anim.t >= 1.3 && anim.piece) anim.piece.position.set(b.x, TOP + 0.08, b.z);
        }
        const flip = Math.min(1, Math.max(0, (anim.t - 1.3) / 0.5));
        for (const i of anim.turned) { const m = pieces.get(i); if (m) { m.rotation.z = flip * Math.PI; m.position.y = TOP + 0.08 + Math.sin(flip * Math.PI) * 0.9; } }
        if (anim.t > 2) { shown = anim.after.slice(); lay(shown); anim = null; }
      } else { steerHand(foe, foe.rest.x, foe.rest.y, foe.rest.z, 0, dt); if (!held && s.s.b.join() !== shown.join() && !(s.moveNo > seen)) { shown = s.s.b.slice(); lay(shown); } }
      marks.clear();
      if (held) for (const { to } of GANH.neighbours(held.from)) if (!shown[to]) ring(to, 0xffb300, 0.45);
      if (anim) for (const i of anim.turned) ring(i, 0xeb4b3d, 0.8);
    },
  };
}

// ---------- Ô ăn quan ----------
// Your turn, by hand: press on one of your squares to scoop up its stones, then move the hand into
// the square on the left or the right: that is the way you sow. Move the hand along the glowing
// squares and a stone drops in each; press on a glowing square to scoop it and carry on; when the
// board says "Đập!", press to slap down and take the stones. The other side's hand plays itself.
function oaqBoard(scene) {
  // pits 1..5 near you (team 1 side, +z), 7..11 far side; quan 0 on the left, 6 on the right
  const pitPos = (i) => (i === 0 ? { x: -4.6, z: 0 } : i === 6 ? { x: 4.6, z: 0 } : i < 6 ? { x: -4.6 + i * 1.53, z: 0.85 } : { x: 4.6 - (i - 6) * 1.53, z: -0.85 });
  for (let i = 0; i < 12; i++) {
    const p = pitPos(i), q = OAQ.isQuan(i);
    const m = q ? new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 28, 1, false, i === 0 ? Math.PI : 0, Math.PI), clay({ color: 0xd9b27a }))
      : new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.55), clay({ color: 0xd9b27a }));
    m.position.set(p.x, TOP + 0.03, p.z); m.receiveShadow = true; scene.add(m);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x5a3519 })); edge.position.copy(m.position); scene.add(edge);
  }
  const MAXS = 80, stones = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), clay({ color: 0x9a9aa3 }), MAXS);
  stones.castShadow = true; scene.add(stones);
  const bigs = [0, 6].map(() => { const b = part(new THREE.DodecahedronGeometry(0.32), 0x5f5f68, 0, 0, 0); scene.add(b); return b; });
  const count = label(); scene.add(count); count.visible = false;
  const tip = label(); scene.add(tip); tip.visible = false;
  const scores = { 1: pile(scene, -4.7, 2.0), 2: pile(scene, 4.7, -2.0) };
  const m4 = new THREE.Matrix4(), glow = markers(scene, 4, 0.82, Math.PI / 4);
  let shown = null, seen = -1, steps = [], stepT = 0, play = null, mine = 0;
  // play (your move by hand): { pit, dir?, log, k, hand } – k = next step of the log to do
  const at = (x, z) => { for (let i = 0; i < 12; i++) { const p = pitPos(i), q = OAQ.isQuan(i); if (q ? Math.hypot(p.x + (i ? 0.4 : -0.4) - x, p.z - z) < 1.15 : Math.abs(p.x - x) < 0.72 && Math.abs(p.z - z) < 0.8) return i; } return -1; };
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
  const square = (i, col, size = 0.85) => { const p = pitPos(i); glow.add(p.x + (OAQ.isQuan(i) ? (i ? 0.45 : -0.45) : 0), TOP + 0.1, p.z, col, size); };
  const nextStep = () => play?.log?.[play.k]; // no steps yet while you choose the way
  function advance(ctx) { // a step of your move is done: show the board after it, go on, or finish
    const e = nextStep(); shown = e.s; lay(shown); play.k++;
    if (e.k === 'eat') ctx.shake.k = 0.8;
    while (nextStep() && nextStep().k === 'end') { shown = nextStep().s; play.k++; }
    if (!nextStep()) { mine++; ctx.opts.onMove?.({ pit: play.pit, dir: play.dir }); play = null; }
  }
  return {
    busy: () => steps.length > 0,
    skip() { if (steps.length) { shown = steps[steps.length - 1].s; steps = []; lay(shown); } },
    press(ctx) {
      const { s, myTeam, pointer } = ctx, i = at(pointer.x, pointer.z);
      if (steps.length || !s || s.over || s.turn !== myTeam || !ctx.opts.myTurn?.()) return;
      if (!play) { if (OAQ.PITS[myTeam].includes(i) && shown.c[i]) { play = { pit: i, log: null, k: 0 }; const c = OAQ.clone(shown); c.c[i] = 0; lay(c); } return; }
      const e = nextStep(); if (!e) return;
      if ((e.k === 'pick' || e.k === 'eat') && i === e.i) advance(ctx); // scoop the next square, or slap down to take it
    },
    update(s, dt, ctx) {
      const { me, foe, pointer, myTeam } = ctx;
      if (!shown) { shown = s.s; seen = s.moveNo || 0; lay(shown); }
      if (!steps.length && !play && s.moveNo > seen && s.last) {
        seen = s.moveNo;
        if (s.last.team === myTeam && mine > 0) { mine--; shown = s.s; lay(shown); } // you already sowed it by hand
        else { const log = []; OAQ.sow(OAQ.clone(s.last.before), s.last.team, s.last.move, log); steps = log; stepT = 0; shown = s.last.before; lay(shown); }
      }
      if (!steps.length && !play && !mine && s.moveNo === seen && JSON.stringify(shown) !== JSON.stringify(s.s)) { shown = s.s; lay(shown); } // what is no move: an empty row sown again, the last stones counted
      glow.clear(); tip.visible = false; count.visible = false;
      if (steps.length) { // the other side's hand plays its move
        const e = steps[0], DUR = { pick: 0.9, drop: 0.42, eat: 1.1, end: 0.8 }[e.k], p = pitPos(e.i);
        stepT += dt; const k = Math.min(1, stepT / DUR);
        const lift = e.k === 'eat' ? (k < 0.55 ? k / 0.55 * 1.6 : Math.max(0, 1.6 - (k - 0.55) / 0.15 * 1.6)) : e.k === 'pick' ? 1.2 - Math.sin(k * Math.PI) * 0.9 : 0.9 - Math.sin(k * Math.PI) * 0.4;
        steerHand(foe, p.x, TOP + 0.3 + lift, p.z, e.k === 'pick' && k > 0.5 ? 1 : e.hand ? 1 : 0, dt);
        count.visible = true; count.position.set(foe.position.x, foe.position.y + 0.9, foe.position.z); count.set(e.k === 'eat' ? `+${e.v}` : `${e.hand}`);
        if (e.k === 'eat' && k > 0.7 && !e.slam) { e.slam = true; ctx.shake.k = 0.8; }
        if (k >= 1) { shown = e.s; lay(shown); steps.shift(); stepT = 0; }
      } else steerHand(foe, foe.rest.x, foe.rest.y, foe.rest.z, 0, dt);
      // your hand
      const holding = play && (!play.log || ['drop'].includes(nextStep()?.k) || play.k > 0 && nextStep()?.k !== 'pick');
      myHandFollows(ctx, dt, 0.5, holding ? 1 : 0);
      if (!play && !steps.length && s.turn === myTeam && !s.over) for (const i of OAQ.PITS[myTeam]) if (shown.c[i]) square(i, 0xffffff, 0.75);
      if (play && !play.log) { // choose the way: move into the square on the left or right
        const ring12 = [1, -1].map((d) => (play.pit + d + 12) % 12);
        for (const n of ring12) square(n, 0xffd54a);
        const i = pointer.on ? at(pointer.x, pointer.z) : -1, d = i === ring12[0] ? 1 : i === ring12[1] ? -1 : 0;
        if (d) { play.dir = d; play.log = []; OAQ.sow(OAQ.clone(shown), myTeam, { pit: play.pit, dir: d }, play.log); play.k = 1; } // step 0 was the scoop
        tipAt(me, `${shown.c[play.pit]} viên · đưa tay sang trái hay phải`);
      } else if (play) {
        const e = nextStep();
        if (e) {
          square(e.i, e.k === 'eat' ? 0xeb4b3d : 0xffd54a, e.k === 'pick' ? 0.85 : 0.8);
          const i = pointer.on ? at(pointer.x, pointer.z) : -1;
          if (e.k === 'drop' && i === e.i) advance(ctx); // a stone drops as your hand passes over
          tipAt(me, e.k === 'drop' ? `Còn ${e.hand + 1} viên · rải vào ô sáng` : e.k === 'pick' ? 'Bốc ô sáng rải tiếp' : 'Đập! (bấm ô đỏ)');
        }
      }
    },
  };
  function tipAt(h, text) { tip.visible = true; tip.position.set(h.position.x, h.position.y + 1.2, h.position.z); tip.set(text); }
}

// A cartoon hand with a sleeve: palm, four fingers that curl to grip, and a thumb. tip: where its fingertips are.
const TIPS = 0.6; // from the middle of the hand to them
function makeHand(skin) {
  const g = Object.assign(new THREE.Group(), { tip: new THREE.Vector3(), shoulder: new THREE.Vector3(), shade: blob() });
  g.add(part(new THREE.BoxGeometry(0.62, 0.2, 0.7), skin, 0, 0, 0));
  g.add(part(new THREE.CylinderGeometry(0.2, 0.22, 0.28, 12), 0xf7f2e4, 0, 0.02, 0.48)).children.at(-1).rotation.x = Math.PI / 2; // a short sleeve cuff, so the hand stays the main thing
  g.fingers = [];
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group(); pivot.position.set(-0.23 + i * 0.155, 0, -0.33);
    const f = part(new THREE.CapsuleGeometry(0.065, 0.3, 4, 8), skin, 0, 0, -0.2); f.rotation.x = Math.PI / 2; pivot.add(f);
    g.add(pivot); g.fingers.push(pivot);
  }
  const th = part(new THREE.CapsuleGeometry(0.075, 0.26, 4, 8), skin, 0.38, -0.02, -0.1); th.rotation.set(0, 0.6, 1.2); g.add(th);
  g.grip = 0; g.scale.setScalar(0.8);
  return g;
}

// A floating number (stones in hand, points taken).
function label() {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 64; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(4.2, 0.7, 1);
  let last = '';
  sp.set = (text) => { // a rounded tag just wide enough for the text, centred
    if (text === last) return; last = text; c.clearRect(0, 0, 384, 64);
    let px = 34; c.font = `bold ${px}px Nunito, system-ui`; while (c.measureText(text).width > 350 && px > 14) { px -= 2; c.font = `bold ${px}px Nunito, system-ui`; }
    const w = c.measureText(text).width + 30;
    c.fillStyle = '#fffdf5'; c.beginPath(); c.roundRect(192 - w / 2, 4, w, 56, 20); c.fill(); c.lineWidth = 4; c.strokeStyle = '#3b2a1e'; c.stroke();
    c.fillStyle = '#3b2a1e'; c.textAlign = 'center'; c.fillText(text, 192, 44); tex.needsUpdate = true;
  };
  return sp;
}

// Each side's points as a little heap of stones beside the board, with the number.
function pile(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 1.0, z); scene.add(g);
  const tag = label(); tag.position.set(0, 0.8, 0); g.add(tag);
  const heap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), clay({ color: 0x8d8d96 }), 60); g.add(heap);
  const m4 = new THREE.Matrix4();
  g.set = (n) => { const k = Math.min(60, n); for (let i = 0; i < k; i++) { const a = i * 2.4, r = 0.1 + (i % 9) * 0.06; m4.makeTranslation(Math.cos(a) * r, 0.1 + Math.floor(i / 9) * 0.1, Math.sin(a) * r); heap.setMatrixAt(i, m4); } heap.count = k; heap.instanceMatrix.needsUpdate = true; tag.set(`${n} điểm`); };
  return g;
}

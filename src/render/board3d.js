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
// opts.onMove(move): you chose a move. opts.myTurn(): true when it is your turn to play. opts.tell(text): a few words, which lie
// beside the table (play.js). Whatever you press, something happens on the board or a line says why not.
export function createBoard3D(yard, place, game, opts = {}) {
  const { scene, camera } = yard, oaq = game === 'o-an-quan', still = (m) => { m.userData.still = true; scene.add(m); };
  const bed = tpart(new THREE.BoxGeometry(oaq ? 12 : 7.4, 0.5, oaq ? 5.4 : 7.4), 'planks', '#a8743f', 0, 0.75, 0); bed.name = 'ban';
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
  // What you point at stands on the board, so where you point is reckoned as high as its middle (at): on the bare board behind it is already the next row.
  const at = oaq ? 0.12 : 0.3, ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP - at), hit = new THREE.Vector3();
  const shake = { k: 0 }, pointer = { x: 0, z: 0, on: false, down: false };
  const g = oaq ? oaqBoard(scene) : ganhBoard(scene);
  function toWorld(e) {
    const r = place.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return false;
    scene.worldToLocal(hit); pointer.x = hit.x; pointer.z = hit.z; pointer.on = true; return true;
  }
  const onScreen = new THREE.Vector3(), table = () => { const { width, height } = place.getBoundingClientRect(), y = corners[0].slice(0, 4).map((c) => (1 - scene.localToWorld(onScreen.copy(c)).project(camera).y) / 2 * height); return { top: Math.min(...y), bottom: Math.max(...y), mid: width / 2 }; }; // from where to where the table top reaches in the window
  // sight(up): the point that high over the board on the line from your eye to where you point, so on the screen it lies under the pointer
  const sight = (up) => { const { x, y, z } = camera.position, k = (up - at) / (y - TOP - at); return { x: pointer.x + (x - pointer.x) * k, y: TOP + up, z: pointer.z + (z - pointer.z) * k }; };
  const ctx = { me, foe, pointer, sight, shake, opts, tell: (text) => opts.tell?.(text), mine: () => ctx.s && !ctx.s.over && ctx.s.turn === ctx.myTeam && opts.myTurn?.() };
  const up1 = (go) => () => { if (!pointer.down) return; pointer.down = false; if (go) g.release?.(ctx); };
  place.addEventListener('pointerdown', (e) => { if (!toWorld(e) || ctx.s?.over) return; opts.tell?.(''); place.setPointerCapture?.(e.pointerId); if (g.busy()) return g.skip(); pointer.down = true; g.press(ctx); });
  place.addEventListener('pointermove', (e) => { toWorld(e); });
  place.addEventListener('pointerup', up1(true)); place.addEventListener('pointercancel', up1(false));
  place.addEventListener('pointerleave', () => { pointer.on = false; });
  const from = new THREE.Vector3(), to = new THREE.Vector3(), corners = [1, -1].map((sd) => [-1, 1].flatMap((x) => [-1, 1].map((z) => new THREE.Vector3(x * (oaq ? 6 : 3.7), TOP, z * (oaq ? 2.7 : 3.7)))).concat(oaq ? [] : [-1, 1].map((x) => new THREE.Vector3(x * 3.7, TOP + 0.55, sd * 4.2)))); // the whole board, and from your side a piece of your front row held up in your hand
  let t = 0;
  return {
    busy: () => g.busy(), saying: () => g.saying(ctx), by: () => g.by(), key: (code) => !!g.key?.(ctx, code),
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
      else yard.aim(from.set(sx, TOP + (oaq ? 4.2 : 4.6), side * (oaq ? 5.6 : 6.2)), to.set(0, TOP, side * (oaq ? 0.4 : 0.6)), corners[side > 0 ? 0 : 1], true);
      yard.follow(0, 0, dt); yard.render();
    },
    table, back: yard.back, clear: yard.clear, resize: yard.resize, dispose: yard.dispose,
  };
}

// Move a hand's fingertips towards a point; open (0) or close (1) its fingers.
function steerHand(h, x, y, z, grip, dt, speed = 14) {
  h.tip.lerp(new THREE.Vector3(x, y, z), Math.min(1, dt * speed));
  h.grip += (grip - h.grip) * Math.min(1, dt * 12);
  for (const f of h.fingers) f.rotation.x = -(0.2 + h.grip * 1.25); // curl down to hold
}
// Your fingertips are where you point, or your hand waits beside the board.
const myHandFollows = ({ me, pointer, sight }, dt, up) => { const { x, y, z } = pointer.on ? sight(up) : me.rest; steerHand(me, x, y, z, 0, dt, pointer.on ? 20 : 14); };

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
// Your turn: take one of your pieces and put it on a yellow spot. Press the piece and then the spot, or carry it there: both do. The
// piece is right under the pointer; near a yellow spot that spot lights up and the piece lies over it (lit). Let go, and it goes down
// on the spot that is lit; with none lit it stays in your hand and nothing is played.
function ganhBoard(scene) {
  const N = GANH.SIZE, step = 1.5, pos = (i) => ({ x: ((i % N) - 2) * step, z: (Math.floor(i / N) - 2) * step });
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'); c.fillStyle = '#e9cf98'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#6b4a22'; c.lineWidth = 6;
  const px = (i) => [((i % N) + 0.5) * 512 / N, (Math.floor(i / N) + 0.5) * 512 / N];
  for (let i = 0; i < N * N; i++) for (const { to } of GANH.neighbours(i)) if (to > i) { c.beginPath(); c.moveTo(...px(i)); c.lineTo(...px(to)); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const MID = 0.22, tmp = new THREE.Vector3(); // from a piece's foot to its middle
  const board = new THREE.Mesh(new THREE.BoxGeometry(N * step, 0.08, N * step), clay({ map: tex })); board.position.y = TOP + 0.04; board.receiveShadow = true; scene.add(board);
  const marks = markers(scene, 28, 0.8), dots = markers(scene, 20, 0);
  const pieces = new Map(), make = (team) => { const m = itemMesh(team === 1 ? 'non-la' : 'gao-dua', team); m.scale.setScalar(1.25); return m; };
  let shown = null, seen = -1, anim = null, held = null, mine = 0, nudge = 0; // held: the piece in your hand, fresh while the press that took it lasts, away once it has left its place, over: the spot it leans to, by how much (k); mine: moves of yours already shown by your own hand; nudge: the spots jump, for you let go of it elsewhere
  const link = part(new THREE.BoxGeometry(1, 0.05, 0.12), 0xeb4b3d, 0, 0, 0), links = [link, ...Array.from({ length: 7 }, () => link.clone())]; for (const l of links) { l.visible = false; l.castShadow = false; scene.add(l); } // from the piece that turned them to those it turned
  const every = Array.from({ length: N * N }, (_, i) => i);
  const nearest = ({ x, z }, among = every) => { let best = -1, bd = step * 0.75; for (const i of among) { const p = pos(i), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } } return best; };
  function lay(b) {
    for (const m of pieces.values()) scene.remove(m); pieces.clear();
    b.forEach((v, i) => { if (!v) return; const m = make(v), p = pos(i); m.position.set(p.x, TOP + 0.08, p.z); scene.add(m); pieces.set(i, m); });
  }
  const ring = (i, col, r) => { const p = pos(i); marks.add(p.x, TOP + 0.1, p.z, col, r); };
  const ways = (i) => GANH.neighbours(i).map((n) => n.to).filter((to) => !shown[to]); let last = '';
  const lit = ({ pointer }) => (!held || !pointer.on || shown[nearest(pointer)] ? -1 : nearest(pointer, ways(held.from))); // what is drawn and what letting go does are both this; nearer to a piece than to the spot, it is not the spot you mean
  const putBack = () => { const p = pos(held.from); held.mesh.position.set(p.x, TOP + 0.08, p.z); held = null; };
  const take = (i, ctx) => { if (ways(i).length) held = { from: i, mesh: pieces.get(i), fresh: ctx.pointer.down, away: false, over: pos(i), k: 1 }; else ctx.tell('Quân này hết đường, chọn quân khác'); };
  const flips = (before, after) => after.map((v, i) => (before[i] && v && v !== before[i] ? i : -1)).filter((i) => i >= 0);
  return {
    busy: () => !!anim,
    skip() { if (anim) anim.pace = 3; },
    by: () => anim?.team,
    saying: (ctx) => (!ctx.mine() ? '' : held ? 'Bấm hoặc kéo tới một chấm vàng' : `${last}Chọn một quân có vòng sáng`),
    press(ctx) {
      const { pointer, tell } = ctx, i = nearest(pointer);
      if (!ctx.mine()) return tell('Chờ đội kia đi xong');
      if (held || i < 0) return;
      if (shown[i] !== ctx.myTeam) return tell(shown[i] ? 'Đó là quân đội kia' : 'Bấm một quân của bạn trước');
      take(i, ctx);
    },
    release(ctx) {
      if (!held) return; const { pointer, tell } = ctx, i = nearest(pointer), to = lit(ctx), { fresh, from } = held; held.fresh = false;
      if (to >= 0) { // the piece is down where you put it; the rules then turn any captured pieces
        const p = pos(to); held.mesh.position.set(p.x, TOP + 0.08, p.z); pieces.delete(from); pieces.set(to, held.mesh); shown[to] = shown[from]; shown[from] = 0;
        mine++; ctx.opts.onMove?.({ from, to }); held = null; return;
      }
      if (i === from) { if (!fresh || held.away) putBack(); return; } // the first press only takes it; press it again, or bring it back, to put it down there
      if (shown[i] === ctx.myTeam && !fresh) { putBack(); return take(i, ctx); }
      nudge = 1; tell(i < 0 ? 'Thả vào một chấm vàng nha' : shown[i] ? 'Điểm này có quân rồi' : 'Chỉ đi một bước theo đường kẻ, tới chấm vàng');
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
        const turned = flips(before.b, after.b), pairs = turned.filter((i) => turned.includes(2 * move.to - i) && GANH.neighbours(move.to).some((n) => n.to === i)), n = turned.length;
        anim = { piece: pieces.get(yours ? move.to : move.from), ...move, team, t: yours ? 0.9 : 0, after: after.b, turned, foe: !yours, words: n ? `${pairs.length ? 'Gánh' : 'Vây'}! Lật ${n} quân` : '' };
        last = team === ctx.myTeam || !n ? '' : `Đội kia ${pairs.length ? 'gánh' : 'vây'} mất ${n} quân. `;
      }
      if (held && !ctx.mine()) putBack(); // your time ran out with it in your hand
      const to = lit(ctx); nudge = Math.max(0, nudge - dt * 1.6);
      if (held) { // carried: under the pointer, or leaning over to the spot that is lit; a finger has left the glass: it waits over its own place
        const on = ctx.pointer.on, near = nearest(ctx.pointer); held.away ||= on && near !== held.from; if (!on || to >= 0) held.over = pos(on ? to : held.from);
        held.k += ((!on || to >= 0) - held.k) * Math.min(1, dt * 18); const p = held.mesh.position.copy(ctx.sight(0.7)).lerp(tmp.set(held.over.x, TOP + 0.45, held.over.z), held.k); p.y -= MID;
        steerHand(me, p.x + 0.45, p.y + 0.3, p.z + 0.1, 1, dt, 40);
      } else myHandFollows(ctx, dt, 0.7);
      if (anim) {
        anim.t += dt * (anim.pace || 1);
        const a = pos(anim.from), b = pos(anim.to);
        if (anim.foe) { // their hand: reach (0–0.5 s), carry (0.5–1.3 s), let go
          const k = Math.min(1, Math.max(0, (anim.t - 0.5) / 0.8)), at = anim.t < 0.5 ? a : { x: a.x + (b.x - a.x) * ease(k), z: a.z + (b.z - a.z) * ease(k) };
          const lift = anim.t < 0.5 ? 1.2 : 0.75 + Math.sin(k * Math.PI) * 0.6;
          steerHand(foe, at.x, TOP + lift + 0.4, at.z, anim.t > 0.4 && anim.t < 1.3 ? 1 : 0, dt);
          if (anim.t >= 0.5 && anim.piece) anim.piece.position.set(foe.tip.x, Math.max(TOP + 0.08, foe.tip.y - 0.45), foe.tip.z);
          if (anim.t >= 1.3 && anim.piece) anim.piece.position.set(b.x, TOP + 0.08, b.z);
        }
        const flip = Math.min(1, Math.max(0, (anim.t - 1.3) / 0.5)); if (anim.words && anim.t > 1.3) { ctx.tell(anim.words); anim.words = ''; }
        links.forEach((l, k) => { const i = anim.turned[k]; l.visible = anim.t > 1.2 && i != null; if (!l.visible) return; const q = pos(i), dx = q.x - b.x, dz = q.z - b.z; l.position.set((q.x + b.x) / 2, TOP + 0.13, (q.z + b.z) / 2); l.scale.x = Math.hypot(dx, dz); l.rotation.y = -Math.atan2(dz, dx); });
        for (const i of anim.turned) { const m = pieces.get(i); if (m) { m.rotation.z = flip * Math.PI; m.position.y = TOP + 0.08 + Math.sin(flip * Math.PI) * 0.9; } }
        if (anim.t > (anim.turned.length ? 2.9 : 2)) { shown = anim.after.slice(); lay(shown); anim = null; for (const l of links) l.visible = false; }
      } else { steerHand(foe, foe.rest.x, foe.rest.y, foe.rest.z, 0, dt); if (!held && s.s.b.join() !== shown.join() && !(s.moveNo > seen)) { shown = s.s.b.slice(); lay(shown); } }
      marks.clear(); dots.clear();
      if (held) for (const i of ways(held.from)) { const p = pos(i), k = i === to ? 1.35 : 1 + nudge * 0.35 * Math.abs(Math.sin(nudge * 9)); ring(i, 0xffb300, 0.6 * k); dots.add(p.x, TOP + 0.1, p.z, i === to ? 0xfff176 : 0xffd54a, 0.34 * k); }
      else if (!anim && ctx.mine()) { const at = ctx.pointer.on ? nearest(ctx.pointer) : -1; shown.forEach((v, i) => { if (v === ctx.myTeam && ways(i).length) ring(i, 0xffffff, i === at ? 0.84 : 0.72 + Math.sin(ctx.t * 4) * 0.03); }); }
      if (anim) for (const i of anim.turned) ring(i, 0xeb4b3d, 0.8);
    },
  };
}

// ---------- Ô ăn quan ----------
// Your turn is two presses: one of your squares, then one of the two arrows that come up before it. Dots in the colour of each arrow
// show where its first handful goes, a ring where the last stone lands. Then the hand sows by itself, yours and theirs alike, and a
// line of words says what it does and why it stops.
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
  const scores = { 1: pile(scene, -4.7, 2.0), 2: pile(scene, 4.7, -2.0) };
  const m4 = new THREE.Matrix4(), glow = markers(scene, 4, 0.82, Math.PI / 4);
  let shown = null, seen = -1, steps = [], stepT = 0, pit = -1, turns = 0, run = null, last = ''; // pit: the square you have chosen; run: how the move being shown goes on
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
  const plenty = (i, team) => OAQ.PITS[team].includes(i) && shown.c[i] > 0;
  // the arrows lie on the table before your squares, not on them: a press on a square always means that square
  const WAYS = [{ d: 1, color: 0xff8f1f }, { d: -1, color: 0x12a5a0 }].map((w) => { const a = new THREE.Shape([[-0.62, 0.17], [0.08, 0.17], [0.08, 0.42], [0.66, 0], [0.08, -0.42], [0.08, -0.17], [-0.62, -0.17]].map(([x, y]) => new THREE.Vector2(x, y))), m = part(new THREE.ExtrudeGeometry(a, { depth: 0.08, bevelEnabled: false }).rotateX(-Math.PI / 2), w.color, 0, 0, 0); m.visible = false; scene.add(m); return { ...w, m }; });
  const wayAt = (ctx, w) => { const side = ctx.myTeam === 2 ? -1 : 1, p = pitPos(pit), q = pitPos((pit + w.d + 12) % 12), right = Math.sign(q.x - p.x) || 1; return { x: Math.max(-4.4, Math.min(4.4, p.x)) + right * 0.85, z: side * 2.22, right }; };
  const DOTS = markers(scene, 14, 0, 0), RINGS = markers(scene, 26, 0.78);
  // how many stones lie in each square: the same few pictures of numbers for all of them
  const pics = new Map(), number = (n) => { if (!pics.has(n)) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(32, 32, 29, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#3b2a1e'; c.stroke(); c.fillStyle = '#3b2a1e'; c.font = `800 ${n > 9 ? 32 : 40}px Nunito, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 32, 35); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; pics.set(n, t); } return pics.get(n); };
  const tags = Array.from({ length: 12 }, (_, i) => { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: number(0), depthTest: false })), p = pitPos(i); t.scale.setScalar(0.42); t.position.set(p.x + (i === 0 ? -0.5 : i === 6 ? 0.5 : 0.46), TOP + 0.2, p.z + (OAQ.isQuan(i) ? 0.78 : i < 6 ? 0.56 : -0.56)); scene.add(t); return t; });
  const counts = () => tags.forEach((t, i) => { const n = shown.c[i] + (shown.big[i] ? 10 : 0); t.material.map = number(n); t.visible = n > 0; });
  const show = (b) => { shown = b; lay(b); counts(); };
  const who = (yours) => (yours ? 'Bạn' : 'Đội kia');
  const words = (e) => (e.k === 'drop' ? (e.hand ? `rải, còn ${e.hand} viên` : 'rải viên cuối') : e.k === 'pick' ? (e.first ? `bốc ${e.hand} viên` : `ô kế còn sỏi: bốc ${e.hand} viên rải tiếp`) : e.k === 'eat' ? `gặp ô trống, ăn ô sau: được ${e.v}` : e.why === 'quan' ? 'tới ô quan thì dừng' : 'gặp hai ô trống thì dừng');
  function sow(ctx, d) { ctx.opts.onMove?.({ pit, dir: d }); pit = -1; }
  return {
    busy: () => steps.length > 0,
    skip() { if (run) run.fast = 3; },
    by: () => steps.length && run.team,
    saying: (ctx) => (steps.length ? `${who(run.yours)}: ${words(steps[0])}` : !ctx.mine() ? '' : pit < 0 ? `${last}Chọn một ô sỏi ở hàng của bạn` : 'Chọn một mũi tên. Vòng tròn: nơi viên cuối rơi vào'),
    key(ctx, code) { if (pit < 0 || !ctx.mine() || steps.length || !/^Arrow(Left|Right)$/.test(code)) return false; const seat = ctx.myTeam === 2 ? -1 : 1, want = (code === 'ArrowRight' ? 1 : -1) * seat; sow(ctx, WAYS.find((w) => wayAt(ctx, w).right === want).d); return true; },
    press(ctx) {
      const { myTeam, pointer, tell } = ctx, i = at(pointer.x, pointer.z);
      if (!ctx.mine()) return tell('Chờ đội kia rải xong');
      if (pit >= 0) { const w = WAYS.map((q) => ({ q, l: wayAt(ctx, q) })).map(({ q, l }) => ({ q, far: Math.hypot(l.x - pointer.x, (l.z - pointer.z) * 1.2) })).sort((a, b) => a.far - b.far)[0]; if (w.far < 0.8 && i < 0) return sow(ctx, w.q.d); }
      if (i >= 0 && plenty(i, myTeam)) { pit = i === pit ? -1 : i; return; }
      tell(i < 0 ? (pit < 0 ? 'Bấm một ô sỏi ở hàng của bạn' : 'Bấm một trong hai mũi tên') : OAQ.PITS[myTeam].includes(i) ? 'Ô này hết sỏi, chọn ô khác' : OAQ.isQuan(i) ? 'Ô quan không bốc được' : 'Hàng này của đội kia');
    },
    update(s, dt, ctx) {
      const { me, foe, myTeam } = ctx;
      if (!shown) { seen = s.moveNo || 0; show(s.s); }
      if (!steps.length && s.moveNo > seen && s.last) {
        seen = s.moveNo; turns++; pit = -1; steps = []; OAQ.sow(OAQ.clone(s.last.before), s.last.team, s.last.move, steps); OAQ.pace(steps, turns < 5).forEach((secs, i) => { steps[i].secs = secs; }); steps[0].first = true;
        run = { team: s.last.team, yours: s.last.team === myTeam, fast: 1, gain: 0 }; stepT = 0; show(s.last.before);
      }
      if (!steps.length && s.moveNo === seen && JSON.stringify(shown) !== JSON.stringify(s.s)) show(s.s); // what is no move: an empty row sown again, the last stones counted
      if (pit >= 0 && (!ctx.mine() || !plenty(pit, myTeam))) pit = -1;
      glow.clear(); DOTS.clear(); RINGS.clear(); count.visible = false; const hand = steps.length ? (run.yours ? me : foe) : null;
      if (hand) {
        const e = steps[0], p = pitPos(e.i);
        stepT += dt * run.fast; const k = Math.min(1, stepT / e.secs);
        const lift = e.k === 'eat' ? (k < 0.55 ? k / 0.55 * 1.6 : Math.max(0, 1.6 - (k - 0.55) / 0.15 * 1.6)) : e.k === 'pick' ? 1.2 - Math.sin(k * Math.PI) * 0.9 : 0.9 - Math.sin(k * Math.PI) * 0.4;
        steerHand(hand, p.x, TOP + 0.3 + lift, p.z, e.k === 'pick' ? (k > 0.5 ? 1 : 0) : e.hand ? 1 : 0, dt);
        square(e.i, e.k === 'eat' ? 0xeb4b3d : e.k === 'end' ? 0xffffff : 0xffd54a);
        if (e.k !== 'end') { count.visible = true; count.position.set(hand.position.x, hand.position.y + 0.9, hand.position.z); count.set(e.k === 'eat' ? `+${e.v}` : `${e.hand}`); }
        if (e.k === 'eat' && k > 0.7 && !e.slam) { e.slam = true; ctx.shake.k = 0.8; run.gain += e.v; }
        if (k >= 1) { show(e.s); steps.shift(); stepT -= e.secs; if (!steps.length) { if (run.gain) ctx.tell(`${who(run.yours)} ăn được ${run.gain}!`); last = run.yours ? '' : run.gain ? `Đội kia ăn ${run.gain}. ` : 'Đội kia chưa ăn được. '; } }
      }
      if (hand !== foe) steerHand(foe, foe.rest.x, foe.rest.y, foe.rest.z, 0, dt);
      const choose = !hand && pit >= 0;
      if (choose) steerHand(me, me.rest.x, me.rest.y, me.rest.z, 0, dt); else if (hand !== me) myHandFollows(ctx, dt, 0.5); // out of the way of the two arrows
      if (!hand && ctx.mine()) for (const i of OAQ.PITS[myTeam]) if (shown.c[i]) square(i, i === pit ? 0xffd54a : 0xffffff, i === pit ? 0.9 : 0.75);
      for (const w of WAYS) {
        w.m.visible = choose; if (!choose) continue; const l = wayAt(ctx, w); w.m.position.set(l.x + l.right * Math.sin(ctx.t * 4) * 0.06, TOP + 0.02, l.z); w.m.rotation.y = l.right > 0 ? 0 : Math.PI;
        for (let n = 1; n <= Math.min(11, shown.c[pit]); n++) { const p = pitPos((pit + w.d * n + 12) % 12), q = OAQ.isQuan((pit + w.d * n + 12) % 12) ? Math.sign(p.x) * 0.45 : 0, end = n === shown.c[pit]; DOTS.add(p.x + q + w.d * 0.14, TOP + 0.4, p.z, w.color, 0.13); if (end) RINGS.add(p.x + q, TOP + 0.38, p.z, w.color, 0.6 + (w.d > 0 ? 0.08 : 0)); }
      }
    },
  };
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

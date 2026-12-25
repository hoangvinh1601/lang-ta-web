// The real-time folk games, played out in the village: Kéo co, Ném còn, Nhảy dây. Players are chibi villagers in
// their team's colour (you wear your own look); the snapshot says where the rope or ball is.
import { THREE, part } from './models.js';
import { chibi, animateChibi } from './people.js';
import { inTeam } from '../game/dress.js';
import { ACTION, JUMP } from '../game/action-game.js';

const BODY = [-0.65, 0.65].flatMap((e) => [[e, 1.9, 0], [0, 1.9, e], [e, 0, 0]]); // the brim of the hat and the feet, about where someone stands
const SHIRT = { 1: 0x2f80ed, 2: 0xeb4b3d };
// The village's shadows stand still, so what flies has a flat dark copy of itself on the ground, to see where it is.
const DARK = new THREE.MeshBasicMaterial({ color: 0x21290d, transparent: true, opacity: 0.3, depthWrite: false });
function shadeOf(o, scene) { const flat = new THREE.Group(), copy = o.clone(); copy.traverse((m) => { if (m.isMesh) m.material = DARK; }); flat.scale.y = 0.001; flat.position.y = 0.05; flat.add(copy); scene.add(flat); return copy; }

// yard: the spot in the village it is played on (village3d.js, lend)
export function createActionView(yard, game, avatar) {
  const { scene } = yard, view = { yaw: 0 };
  const people = new Map();
  const person = (p, me) => {
    if (!people.has(p.id)) { const c = chibi(p.id === me && avatar ? { ...inTeam(avatar, SHIRT[p.team]), ring: 0xffd54a } : { outfit: 'ba-ba', shirt: SHIRT[p.team], hat: 'none' }); scene.add(c); people.set(p.id, c); }
    return people.get(p.id);
  };
  // Where the game wants somebody: they walk over there, and once there do what it says. more: a last touch to the pose.
  const want = (c, x, y, z, turn, act = null, more = null, lean = 0) => { c.userData.want = { x, y, z, turn, act, more, lean }; };
  function goThere(c, dt) {
    const w = c.userData.want, dx = w.x - c.position.x, dz = w.z - c.position.z, d = Math.hypot(dx, dz), near = !c.userData.came || d < 0.35 && !(c.userData.far && d > 0.08);
    if (near) { c.userData.came = true; c.userData.far = false; c.position.set(w.x, w.y, w.z); c.rotation.set(0, w.turn, 0); if (w.lean) c.rotateX(-w.lean); animateChibi(c, t, false, w.act); w.more?.(); return; }
    const k = Math.min(1, 6 * dt / d); c.userData.far = true; c.position.x += dx * k; c.position.z += dz * k; c.position.y = 0; c.rotation.set(0, Math.atan2(dx, dz), 0); animateChibi(c, t, true, null, 6);
  }
  const from = new THREE.Vector3(), to = new THREE.Vector3(), p = new THREE.Vector3(), corners = [0, 1, 2, 3].map(() => new THREE.Vector3()); let t = 0, mid = null, half = 0;
  const scene3 = game === 'keo-co' ? tug(scene, want) : game === 'nem-con' ? toss(scene, want) : rope(scene, people, want);
  if (scene3.top) corners.push(new THREE.Vector3(...scene3.top));
  // The camera looks at the middle of everyone the game has put out here, and stands far enough back for all of them, from the
  // brim of the hat to the feet, however they lean. Room once needed is kept, so the picture never pumps in and out.
  function gather(dt) {
    let lo = 1e9, hi = -1e9, front = -1e9;
    for (const c of people.values()) for (const [x, y, z] of BODY) { p.set(x, y, z).applyQuaternion(c.quaternion).add(c.position); lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); front = Math.max(front, c.position.z); }
    const ease = mid === null ? 1 : Math.min(1, dt * 8), want = (lo + hi) / 2; mid = (mid ?? want) + (want - (mid ?? want)) * ease; half += Math.max(0, Math.max(hi - mid, mid - lo) - half) * ease;
    corners.slice(0, 4).forEach((q, i) => q.set(mid + (i & 1 ? half : -half), i & 2 ? 2 : 0, front));
  }
  return {
    view,
    where: (me) => people.get(me)?.position,
    draw(s, me, dt, about = null) { // about: you walk round the yard just now (game/yard.js)
      t += dt;
      scene3.update(s, me, t, person); const mine = people.get(me); for (const c of people.values()) if (!(about && c === mine)) goThere(c, dt);
      if (about) { mine.userData.far = true; yard.stroll(about, dt, mine); yard.follow(0, 0, dt); yard.render(); return; } if (mine) mine.visible = true;
      const a = view.yaw; gather(dt); from.set(mid + Math.sin(a) * scene3.dist, scene3.height, Math.cos(a) * scene3.dist + scene3.z); to.set(mid, scene3.look, scene3.z - 2);
      yard.aim(from, to, corners);
      yard.follow(0, 0, dt); yard.render();
    },
    back: yard.back, clear: yard.clear, resize: yard.resize, dispose: yard.dispose,
  };
}

// Kéo co: two lines facing each other along x leaning back harder as the rope tightens; the straw
// rope sags between the two front pullers when nobody heaves. Digging in crouches, a slip sits you down.
function tug(scene, want) {
  const SEGS = 28, segs = [];
  for (let i = 0; i < SEGS; i++) { const m = part(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), 0xd9b05a, 0, 1, 0); scene.add(m); segs.push(m); }
  const ribbon = part(new THREE.BoxGeometry(0.18, 0.55, 0.18), 0xeb4b3d, 0, 0.75, 0); scene.add(ribbon);
  for (const x of [-3, 0, 3]) { const l = part(new THREE.BoxGeometry(0.14, 0.03, 3.4), x ? 0xffffff : 0xffd54a, x, 0.06, 0); scene.add(l); }
  const up = new THREE.Vector3(0, 1, 0), dir3 = new THREE.Vector3(); let over = null;
  return {
    dist: 10.5, height: 4.2, look: 1.0, z: 2,
    update(s, me, t, person) {
      if (s.over) over ??= t; const fall = over === null ? 0 : Math.min(1, (t - over) * 1.6) ** 2; // it is over: they let go, and the rope drops
      const S = s.s, ten = S.tension || 0, side = { 1: 0, 2: 0 }, hands = {};
      for (const p of s.players) {
        const k = side[p.team]++, dir = p.team === 1 ? -1 : 1, c = person(p, me), st = S.p?.[p.id] || {};
        const lean = fall ? 0 : 0.12 + ten * 0.4 + (st.brace ? 0.25 : 0) + (st.slip > 0 ? 0.6 : 0);
        want(c, S.rope + dir * (1.7 + k * 1.25), fall ? 0 : st.slip > 0 ? -0.25 : st.brace ? -0.08 : 0, fall ? 0.45 : 0, dir < 0 ? Math.PI / 2 : -Math.PI / 2, fall ? null : 'holding-both', null, lean);
        if (k === 0) hands[p.team] = S.rope + dir * 1.35;
      }
      const a = hands[1] ?? S.rope - 1.4, b = hands[2] ?? S.rope + 1.4, sag = 0.45 + (0.04 - 0.45) * ten, pts = [];
      for (let i = 0; i <= SEGS; i++) {
        const x = a - 6 + (b - a + 12) * (i / SEGS); let y = 0.76;
        if (x > a && x < b) { const v = (x - a) / (b - a); y -= sag * 4 * v * (1 - v); }
        pts.push(new THREE.Vector3(x, y + (0.07 - y) * fall, Math.sin(i * 0.9) * 0.12 * fall));
      }
      for (let i = 0; i < SEGS; i++) {
        const p0 = pts[i], p1 = pts[i + 1], m = segs[i];
        m.position.copy(p0).add(p1).multiplyScalar(0.5); m.scale.set(1, p0.distanceTo(p1), 1);
        m.quaternion.setFromUnitVectors(up, dir3.copy(p1).sub(p0).normalize());
      }
      const v = Math.min(1, Math.max(0, (S.rope - a) / Math.max(0.01, b - a)));
      ribbon.position.set(S.rope, (0.76 - sag * 4 * v * (1 - v) - 0.25) * (1 - fall) + 0.1 * fall, 0); ribbon.rotation.z = fall * 1.5;
    },
  };
}

// Ném còn: a tall bamboo pole with the ring on top; the thrower steps up, the còn flies.
function toss(scene, want) {
  const R = ACTION['nem-con'];
  const pole = part(new THREE.CylinderGeometry(0.12, 0.16, R.H + 1.5, 10), 0x9bc25a, 0, (R.H + 1.5) / 2, -R.D); pole.userData.still = true; scene.add(pole);
  const ring = part(new THREE.TorusGeometry(0.55, 0.06, 8, 28), 0xeb4b3d, 0, R.H, -R.D + 0.15); scene.add(ring);
  const paper = part(new THREE.CircleGeometry(0.5, 24), 0xfff3d0, 0, R.H, -R.D + 0.12); scene.add(paper);
  const ball = new THREE.Group(); ball.add(part(new THREE.SphereGeometry(0.3, 12, 10), 0xffe14a, 0, 0, 0)); // yellow, with a long tail: against the red roof behind it and against the sky
  for (let i = 0; i < 5; i++) { const tail = part(new THREE.BoxGeometry(0.1, 1.1, 0.03), [0xffffff, 0x3fae4f, 0x2f80ed, 0xff8fb1, 0xffffff][i], Math.cos(i * 1.257) * 0.12, -0.75, Math.sin(i * 1.257) * 0.12); tail.rotation.set(Math.sin(i * 1.257) * -0.15, 0, Math.cos(i * 1.257) * 0.15); ball.add(tail); }
  scene.add(ball); ball.visible = false; const shade = shadeOf(ball, scene);
  return {
    dist: 9, height: 4.5, look: 2, z: 3, top: [0, R.H + 0.8, -R.D],
    update(s, me, t, person) {
      let k1 = 0, k2 = 0;
      for (const p of s.players) {
        const c = person(p, me), up = p.id === s.current;
        const x = p.team === 1 ? -1.5 - k1++ * 1.4 : 1.5 + k2++ * 1.4;
        want(c, up ? 0 : x, 0, up ? 0 : 1.5, Math.PI, null, up ? () => { c.userData.arms[1].rotation.x = s.s.ball ? -2.5 : -0.4 + Math.sin(t * 4) * 0.3; } : null);
      }
      const b = s.s.ball; ball.visible = shade.visible = !!b;
      if (b) { // follow the same arc the rules used, then fall
        const v = 6 + b.power * 10, a = 1.0, f = Math.min(1, b.t / R.FLIGHT), dz = R.D * f * (b.hit ? 1 : 1.08), tt = dz / (v * Math.cos(a));
        ball.position.set(0, Math.max(0.2, 1.5 + v * Math.sin(a) * tt - 4.9 * tt * tt), -dz); ball.rotation.x = Math.atan2(v * Math.sin(a) - 9.8 * tt, v * Math.cos(a)) - Math.PI / 2; shade.position.copy(ball.position); shade.rotation.copy(ball.rotation);
        paper.material.color.set(b.hit && f >= 1 ? 0x3fae4f : 0xfff3d0);
      } else paper.material.color.set(0xfff3d0);
    },
  };
}

// Nhảy dây: two holders turn a rope as long as the row of players needs; everyone still in jumps between them.
function rope(scene, people, want) {
  const holders = [-1, 1].map((side) => { const h = chibi({ outfit: 'ba-ba', shirt: 0x8e5aa8, hat: 'la' }); h.rotation.y = -side * Math.PI / 2; scene.add(h); people.set(side, h); return h; });
  const arc = part(new THREE.TorusGeometry(5.2, 0.06, 6, 48, Math.PI), 0xff6b3d, 0, 1.4, 0); arc.scale.set(1, 0.25, 0.25); scene.add(arc); // sweeps from overhead to just above the ground
  const shade = shadeOf(arc, scene);
  return {
    dist: 11, height: 5, look: 1, z: 0,
    update(s, me, t, person) {
      arc.rotation.x = shade.rotation.x = (s.s.phase % 1) * Math.PI * 2 + Math.PI; // bottom of the swing at whole phases
      const reach = 2.2 + 0.45 * s.players.length; arc.scale.x = shade.scale.x = (reach - 0.3) / 5.2; holders.forEach((h, i) => want(h, i ? reach : -reach, 0, 0, i ? -Math.PI / 2 : Math.PI / 2, null, () => { h.userData.arms[1].rotation.x = Math.sin(s.s.phase * Math.PI * 2) * 0.9; }));
      
      let o = 0;
      const live = s.players.filter((p) => !s.s.out[p.id]);
      for (const p of s.players) {
        const c = person(p, me), out = s.s.out[p.id];
        if (out) { want(c, (o++ - (s.players.length - live.length - 1) / 2) * 1.2, 0, -3, 0, 'clap'); continue; } // watching from behind the rope
        const i = live.indexOf(p);
        const air = s.s.air[p.id] > 0; want(c, (i - (live.length - 1) / 2) * 1.2, air ? Math.sin(s.s.air[p.id] / JUMP * Math.PI) * 0.9 : 0, 0, 0, air ? 'jump' : null);
      }
    },
  };
}

// 3D yards for the real-time folk games: Kéo co, Ném còn, Nhảy dây. Players are chibi villagers in
// their team's colour (you wear your own look); the snapshot says where the rope or ball is.
import { THREE, part, createStage, chibi, animateChibi, palm, bush, haystack } from './models.js';
import { ACTION } from '../game/action-game.js';

const SHIRT = { 1: 0x2f80ed, 2: 0xeb4b3d };

export function createActionView(canvas, game, avatar) {
  const stage = createStage(canvas, { shadowSpan: 14 }), { scene, camera } = stage;
  const ground = part(new THREE.CircleGeometry(45, 40), 0x86d86a, 0, 0, 0, { outline: 0 }); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  for (const [x, z, f] of [[-14, -10, palm], [13, -12, palm], [16, 4, bush], [-15, 6, haystack], [-9, -16, palm], [9, 10, bush]]) { const o = f(); o.position.set(x, 0, z); scene.add(o); }
  const view = { yaw: 0, firstPerson: false };
  const people = new Map();
  const person = (p, me) => {
    if (!people.has(p.id)) { const c = chibi(p.id === me && avatar ? { ...avatar, ring: 0xffd54a } : { outfit: 'ba-lo', shirt: SHIRT[p.team], hat: 'none' }); scene.add(c); people.set(p.id, c); }
    return people.get(p.id);
  };
  let t = 0;
  const scene3 = game === 'keo-co' ? tug(scene) : game === 'nem-con' ? toss(scene) : rope(scene);
  return {
    view,
    draw(s, me, dt) {
      t += dt;
      scene3.update(s, me, t, person);
      const a = view.yaw; camera.position.set(Math.sin(a) * scene3.dist, scene3.height, Math.cos(a) * scene3.dist + scene3.z);
      camera.lookAt(0, scene3.look, scene3.z - 2);
      stage.follow(0, 0, dt); stage.renderer.render(scene, camera);
    },
    resize: stage.resize, dispose: stage.dispose,
  };
}

// Kéo co: two lines facing each other along x, the rope between, a red ribbon in the middle.
function tug(scene) {
  const ropeMesh = part(new THREE.CylinderGeometry(0.07, 0.07, 22, 8), 0xc9a04a, 0, 1.0, 0); ropeMesh.rotation.z = Math.PI / 2; scene.add(ropeMesh);
  const ribbon = part(new THREE.BoxGeometry(0.15, 0.6, 0.15), 0xeb4b3d, 0, 0.75, 0); scene.add(ribbon);
  for (const x of [-3, 0, 3]) { const l = part(new THREE.BoxGeometry(0.12, 0.02, 3), x ? 0xffffff : 0xffd54a, x, 0.02, 0, { outline: 0 }); scene.add(l); }
  return {
    dist: 12, height: 7, look: 0.8, z: 0,
    update(s, me, t, person) {
      const off = s.s.rope; ropeMesh.position.x = off; ribbon.position.x = off;
      const side = { 1: 0, 2: 0 };
      for (const p of s.players) {
        const k = side[p.team]++, dir = p.team === 1 ? -1 : 1, c = person(p, me);
        c.position.set(off + dir * (1.6 + k * 1.3), 0, 0); c.rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2;
        c.rotation.z = dir * -0.25 + Math.sin(t * 9 + k) * 0.05; // leaning back to pull
        animateChibi(c, t, !s.over);
      }
    },
  };
}

// Ném còn: a tall bamboo pole with the ring on top; the thrower steps up, the còn flies.
function toss(scene) {
  const R = ACTION['nem-con'];
  const pole = part(new THREE.CylinderGeometry(0.12, 0.16, R.H + 1.5, 10), 0x9bc25a, 0, (R.H + 1.5) / 2, -R.D); scene.add(pole);
  const ring = part(new THREE.TorusGeometry(0.55, 0.06, 8, 28), 0xeb4b3d, 0, R.H, -R.D + 0.15); scene.add(ring);
  const paper = part(new THREE.CircleGeometry(0.5, 24), 0xffd54a, 0, R.H, -R.D + 0.12, { outline: 0 }); scene.add(paper);
  const ball = new THREE.Group(); ball.add(part(new THREE.SphereGeometry(0.2, 12, 10), 0xeb4b3d, 0, 0, 0));
  for (let i = 0; i < 5; i++) { const tail = part(new THREE.BoxGeometry(0.05, 0.5, 0.02), [0xffd54a, 0x3fae4f, 0x2f80ed, 0xff8fb1, 0xffffff][i], Math.cos(i) * 0.08, -0.35, Math.sin(i) * 0.08, { outline: 0 }); ball.add(tail); }
  scene.add(ball); ball.visible = false;
  return {
    dist: 9, height: 4.5, look: 3, z: 3,
    update(s, me, t, person) {
      let k1 = 0, k2 = 0;
      for (const p of s.players) {
        const c = person(p, me), up = p.id === s.current;
        const x = p.team === 1 ? -1.5 - k1++ * 1.4 : 1.5 + k2++ * 1.4;
        c.position.set(up ? 0 : x, 0, up ? 0 : 1.5); c.rotation.y = Math.PI; animateChibi(c, t, false);
        if (up) c.userData.arms[1].rotation.x = s.s.ball ? -2.5 : -0.4 + Math.sin(t * 4) * 0.3;
      }
      const b = s.s.ball; ball.visible = !!b;
      if (b) { // follow the same arc the rules used, then fall
        const v = 6 + b.power * 10, a = 1.0, f = Math.min(1, b.t / 1.1), dz = R.D * f * (b.hit ? 1 : 1.08), tt = dz / (v * Math.cos(a));
        ball.position.set(0, Math.max(0.2, 1.5 + v * Math.sin(a) * tt - 4.9 * tt * tt), -dz); ball.rotation.x = t * 6;
        paper.material.color.set(b.hit && f >= 1 ? 0x3fae4f : 0xffd54a);
      } else paper.material.color.set(0xffd54a);
    },
  };
}

// Nhảy dây: two holders turn a long rope; everyone still in jumps in a row between them.
function rope(scene) {
  const holders = [-5.5, 5.5].map((x) => { const h = chibi({ outfit: 'ba-ba', shirt: 0x8e5aa8, hat: 'la' }); h.position.set(x, 0, 0); h.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(h); return h; });
  const arc = part(new THREE.TorusGeometry(5.2, 0.06, 6, 48, Math.PI), 0xff6b3d, 0, 1.4, 0, { outline: 0 }); arc.scale.set(1, 0.25, 0.25); scene.add(arc); // a long rope: sweeps from overhead to just above the ground
  return {
    dist: 11, height: 5, look: 1, z: 0,
    update(s, me, t, person) {
      arc.rotation.x = (s.s.phase % 1) * Math.PI * 2 + Math.PI; // bottom of the swing at whole phases
      for (const h of holders) { animateChibi(h, t, false); h.userData.arms[1].rotation.x = Math.sin(s.s.phase * Math.PI * 2) * 0.9; }
      let k = 0;
      const live = s.players.filter((p) => !s.s.out[p.id]);
      for (const p of s.players) {
        const c = person(p, me), out = s.s.out[p.id];
        if (out) { c.position.set(-7 + (p.team - 1) * 14, 0, 3 + k * 0.3); c.rotation.y = 0; continue; }
        const i = live.indexOf(p);
        c.position.set((i - (live.length - 1) / 2) * 1.2, s.s.air[p.id] > 0 ? Math.sin((0.45 - s.s.air[p.id]) / 0.45 * Math.PI) * 0.9 : 0, 0); c.rotation.y = 0;
        animateChibi(c, t, false); k++;
      }
    },
  };
}

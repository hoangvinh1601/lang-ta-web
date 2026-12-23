// Đối kháng arena: the Caro board laid on the sân đình during a village festival.
import { THREE, TEAM, toon, part, createStage, island, palm, bamboo, bush, lantern, bunting, dinh, haystack, itemMesh, beacon, setCarry } from './models.js';
import { chibi, animateChibi } from './people.js';
import { inTeam } from '../game/dress.js';
import { MARGIN } from '../game/arena.js';

export function createArenaView(canvas, n, avatar = null) {
  const stage = createStage(canvas, { shadowSpan: 16 });
  const { scene, camera } = stage;
  buildWorld(scene, n);

  const pieces = new Map(), items = new Map(), people = new Map();
  const cursor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.96), new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.75 }));
  scene.add(cursor);
  const view = { yaw: Math.PI, firstPerson: false };
  let t = 0;

  function draw(s, me, dt) {
    t += dt;
    for (let i = 0; i < n * n; i++) {
      const team = +s.board[i];
      if (!team || pieces.has(i)) continue;
      const m = itemMesh(s.kinds[i], team);
      m.position.set(i % n + 0.5, 0.14, Math.floor(i / n) + 0.5);
      m.scale.setScalar(1.25);
      scene.add(m); pieces.set(i, m);
    }
    const seen = new Set();
    for (const [id, team, kind, x, z] of s.items) {
      seen.add(id);
      if (!items.has(id)) { const m = itemMesh(kind, team); m.add(beacon(team)); m.scale.setScalar(1.4); scene.add(m); items.set(id, m); }
      const m = items.get(id);
      m.position.set(x, 0.25 + Math.sin(t * 3 + id) * 0.12, z);
      m.rotation.y += dt * 1.5;
    }
    for (const [id, m] of items) if (!seen.has(id)) { scene.remove(m); items.delete(id); }

    let mine = null;
    for (const p of s.players) {
      if (!people.has(p.id)) {
        const c = p.id === me && avatar ? chibi({ ...inTeam(avatar, TEAM[p.team]), ring: TEAM[p.team] }) : chibi({ shirt: TEAM[p.team], ring: TEAM[p.team], hat: p.bot ? 'la' : 'coi' });
        c.position.set(p.x, 0, p.z); scene.add(c); people.set(p.id, c);
      }
      const c = people.get(p.id);
      const moving = Math.hypot(p.x - c.position.x, p.z - c.position.z) > 0.01;
      const k = Math.min(1, dt * 12); // smooth network jumps
      c.position.x += (p.x - c.position.x) * k; c.position.z += (p.z - c.position.z) * k;
      c.rotation.y = p.face;
      animateChibi(c, t, moving);
      setCarry(c, p.carry, p.team);
      c.visible = !(view.firstPerson && p.id === me);
      if (p.id === me) mine = { p, c };
    }
    for (const i of s.line || []) pieces.get(i)?.position.setY(0.3 + Math.abs(Math.sin(t * 5)) * 0.4);

    if (mine) {
      const { p, c } = mine, cx = Math.floor(c.position.x), cz = Math.floor(c.position.z);
      cursor.visible = !!p.carry && s.turn === p.team && cx >= 0 && cz >= 0 && cx < n && cz < n && !+s.board[cz * n + cx];
      cursor.position.set(cx + 0.5, 0.11, cz + 0.5);
      placeCamera(c.position);
      stage.follow(c.position.x, c.position.z, dt);
    }
    stage.render();
  }

  function placeCamera(at) {
    const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw);
    if (view.firstPerson) {
      camera.position.set(at.x, 1.6, at.z);
      camera.lookAt(at.x + fx * 5, 0.6, at.z + fz * 5);
    } else {
      camera.position.set(at.x - fx * 6.5, 5.2, at.z - fz * 6.5);
      camera.lookAt(at.x + fx * 2.5, 0.6, at.z + fz * 2.5);
    }
  }

  return { draw, resize: stage.resize, dispose: stage.dispose, view };
}

function buildWorld(scene, n) {
  const c = n / 2, R = Math.ceil((n / 2 + MARGIN) * Math.SQRT2) + 1; // island covers the square item field
  scene.add(island(R, c, c));
  // wooden stage with a darker frame so the grid reads from low angles
  scene.add(part(new THREE.BoxGeometry(n + 1.2, 0.3, n + 1.2), 0x9b5e2e, c, -0.08, c));
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.12, 0.92), toon(0xffffff), n * n);
  tiles.receiveShadow = true;
  const m4 = new THREE.Matrix4(), a = new THREE.Color(0xfff6dc), b = new THREE.Color(0xf4d99a);
  for (let i = 0; i < n * n; i++) {
    m4.setPosition(i % n + 0.5, 0.08, Math.floor(i / n) + 0.5);
    tiles.setMatrixAt(i, m4);
    tiles.setColorAt(i, ((i % n) + Math.floor(i / n)) % 2 ? a : b);
  }
  scene.add(tiles);
  // corner lanterns and festival bunting beside the board
  const corners = [[-0.6, -0.6], [n + 0.6, -0.6], [n + 0.6, n + 0.6], [-0.6, n + 0.6]];
  corners.forEach(([x, z], i) => { const l = lantern(i % 2 ? 0xffb02e : 0xe8432f); l.position.set(x, 0, z); l.rotation.y = -Math.PI / 4 + i * Math.PI / 2; scene.add(l); });
  for (const x of [-2.4, n + 2.4]) scene.add(bunting({ x, z: -0.6 }, { x, z: n + 0.6 }, 3.4)); // along both sides, from pole to pole: nothing hangs over the board or between you and it
  // village around: palms, bamboo, bushes with flowers, haystacks, the đình behind
  for (let k = 0; k < 18; k++) {
    const ang = (k / 18) * Math.PI * 2, r = R - 1.5 + (k % 2) * 0.8;
    const o = k % 3 === 0 ? bamboo() : k % 3 === 1 ? palm() : bush();
    o.position.set(c + Math.cos(ang) * r, 0, c + Math.sin(ang) * r);
    o.rotation.y = ang;
    scene.add(o);
  }
  for (const [x, z] of [[-3, n + 3], [n + 3, -3], [n + 3.5, n + 2]]) { const h = haystack(); h.position.set(x, 0, z); scene.add(h); }
  const d = dinh(); d.position.set(c, 0, -MARGIN - 3.5); scene.add(d);
}

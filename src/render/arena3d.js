// Cartoon 3D arena with three.js (loaded only when an arena match opens).
// Everything is built from simple shapes: bright, rounded, readable on low-end phones.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { MARGIN } from '../game/arena.js';

const TEAM = { 1: 0x2f80ed, 2: 0xeb4b3d };
const mat = (color, extra = {}) => new THREE.MeshToonMaterial({ color, ...extra });

export function createArenaView(canvas, n) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd8ff);
  scene.fog = new THREE.Fog(0x8fd8ff, 40, 90);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9ad17a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(10, 20, 6);
  scene.add(sun);
  buildWorld(scene, n);

  const pieces = new Map(), items = new Map(), people = new Map();
  const cursor = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.6 }));
  scene.add(cursor);
  const view = { yaw: Math.PI, firstPerson: false };

  function draw(s, me, dt) {
    for (let i = 0; i < n * n; i++) {
      const t = +s.board[i];
      if (!t || pieces.has(i)) continue;
      const m = itemMesh(s.kinds[i], t);
      m.position.set(i % n + 0.5, 0.25, Math.floor(i / n) + 0.5);
      m.scale.setScalar(1.3);
      scene.add(m); pieces.set(i, m);
    }
    const seen = new Set();
    for (const [id, team, kind, x, z] of s.items) {
      seen.add(id);
      if (!items.has(id)) { const m = itemMesh(kind, team); scene.add(m); items.set(id, m); }
      const m = items.get(id);
      m.position.set(x, 0.35 + Math.sin(performance.now() / 300 + id) * 0.1, z);
      m.rotation.y += dt * 1.5;
    }
    for (const [id, m] of items) if (!seen.has(id)) { scene.remove(m); items.delete(id); }

    let mine = null;
    for (const p of s.players) {
      if (!people.has(p.id)) { const c = chibi(p.team, p.id === me); c.position.set(p.x, 0, p.z); scene.add(c); people.set(p.id, c); }
      const c = people.get(p.id);
      const k = Math.min(1, dt * 12); // smooth network jumps
      c.position.x += (p.x - c.position.x) * k; c.position.z += (p.z - c.position.z) * k;
      c.rotation.y = p.face;
      const moving = Math.hypot(p.x - c.position.x, p.z - c.position.z) > 0.01;
      c.position.y = moving ? Math.abs(Math.sin(performance.now() / 90)) * 0.12 : 0;
      setCarry(c, p.carry, p.team);
      c.visible = !(view.firstPerson && p.id === me);
      if (p.id === me) mine = { p, c };
    }
    for (const i of s.line || []) pieces.get(i)?.position.setY(0.45 + Math.abs(Math.sin(performance.now() / 200)) * 0.3);

    if (mine) {
      const { p, c } = mine, cx = Math.floor(c.position.x), cz = Math.floor(c.position.z);
      cursor.visible = !!p.carry && s.turn === p.team && cx >= 0 && cz >= 0 && cx < n && cz < n && !+s.board[cz * n + cx];
      cursor.position.set(cx + 0.5, 0.12, cz + 0.5);
      placeCamera(c.position);
    }
    renderer.render(scene, camera);
  }

  function placeCamera(at) {
    const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw);
    if (view.firstPerson) {
      camera.position.set(at.x, 1.5, at.z);
      camera.lookAt(at.x + fx * 5, 0.8, at.z + fz * 5);
    } else {
      camera.position.set(at.x - fx * 6, 6.5, at.z - fz * 6);
      camera.lookAt(at.x + fx * 2, 0.5, at.z + fz * 2);
    }
  }

  function resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  function dispose() { renderer.dispose(); }
  return { draw, resize, dispose, view };
}

function buildWorld(scene, n) {
  const c = n / 2, R = n / 2 + MARGIN + 3;
  const water = new THREE.Mesh(new THREE.CircleGeometry(120, 48), mat(0x4cc3e8));
  water.rotation.x = -Math.PI / 2; water.position.set(c, -0.4, c);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 1.5, 0.8, 48), mat(0x7fd26a));
  island.position.set(c, -0.4, c);
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.5, R + 2.5, 0.5, 48), mat(0xf5dd9b));
  sand.position.set(c, -0.55, c);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(n + 0.8, 0.2, n + 0.8), mat(0xb7793f));
  deck.position.set(c, -0.02, c);
  scene.add(water, island, sand, deck);
  // checker tiles so cells are easy to see from the ground
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, 0.1, 0.94), mat(0xffffff), n * n);
  const m4 = new THREE.Matrix4(), a = new THREE.Color(0xfff3d1), b = new THREE.Color(0xf6dfa8);
  for (let i = 0; i < n * n; i++) {
    m4.setPosition(i % n + 0.5, 0.08, Math.floor(i / n) + 0.5);
    tiles.setMatrixAt(i, m4);
    tiles.setColorAt(i, ((i % n) + Math.floor(i / n)) % 2 ? a : b);
  }
  scene.add(tiles);
  // village dressing: coconut palms, bamboo, a đình roof, lanterns
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14) * Math.PI * 2, r = R - 1;
    const tree = k % 3 ? palm() : bamboo();
    tree.position.set(c + Math.cos(ang) * r, 0, c + Math.sin(ang) * r);
    scene.add(tree);
  }
  const dinh = new THREE.Group();
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3, 1.6, 4), mat(0xd9534f));
  roof.position.y = 2.6; roof.rotation.y = Math.PI / 4;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.4), mat(0xfff0c8));
  hall.position.y = 0.9;
  dinh.add(hall, roof);
  dinh.position.set(c, 0, -MARGIN - 1.5);
  scene.add(dinh);
}

function palm() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 3, 8), mat(0xa0703c));
  trunk.position.y = 1.5;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), mat(0x3fae4f));
    leaf.scale.set(1, 0.25, 0.45);
    leaf.position.set(Math.cos(i * 1.26) * 0.7, 3, Math.sin(i * 1.26) * 0.7);
    leaf.rotation.y = -i * 1.26;
    g.add(leaf);
  }
  return g;
}

function bamboo() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3 + i * 0.4, 6), mat(0x8cc63f));
    s.position.set(Math.cos(i * 1.6) * 0.3, (3 + i * 0.4) / 2, Math.sin(i * 1.6) * 0.3);
    g.add(s);
  }
  return g;
}

// Village items in team colour. Same set for both teams; colour tells them apart.
function itemMesh(kind, team) {
  const col = TEAM[team], g = new THREE.Group();
  const add = (geo, color = col, y = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat(color)); m.position.y = y; m.scale.set(sx, sy, sz); g.add(m); return m;
  };
  if (kind === 'non-la') add(new THREE.ConeGeometry(0.38, 0.3, 16), col, 0.05);
  else if (kind === 'gao-dua') {
    add(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col, 0.2);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), 0xa0703c, 0.25).rotation.z = 1;
  } else if (kind === 'trai-buoi') {
    add(new THREE.SphereGeometry(0.25, 14, 10), col, 0.05);
    add(new THREE.SphereGeometry(0.09, 8, 6), 0x3fae4f, 0.3, 1.4, 0.4, 0.8);
  } else if (kind === 'con-dieu') {
    add(new THREE.OctahedronGeometry(0.3), col, 0.1, 1, 1.3, 0.2);
  } else if (kind === 'am-tra') {
    add(new THREE.SphereGeometry(0.22, 14, 10), col, 0.02, 1, 0.85, 1);
    add(new THREE.CylinderGeometry(0.03, 0.05, 0.25, 6), col, 0.05).rotation.z = -0.9;
    add(new THREE.SphereGeometry(0.06, 8, 6), 0xffffff, 0.22);
  } else {
    add(new THREE.CapsuleGeometry(0.08, 0.25, 4, 8), col, 0, 1, 1, 0.6).rotation.x = Math.PI / 2;
    const b = add(new THREE.CapsuleGeometry(0.08, 0.25, 4, 8), col, 0, 1, 1, 0.6);
    b.rotation.x = Math.PI / 2; b.position.x = 0.2;
  }
  return g;
}

// Original chibi villager: big head, áo bà ba in team colour, nón lá.
function chibi(team, isMe) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.35, 4, 10), mat(TEAM[team]));
  body.position.y = 0.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(0xffd9b0));
  head.position.y = 1.35;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3b2a1e));
  hair.position.y = 1.38; hair.rotation.x = -0.25;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.4, 20), mat(0xf3d27a));
  hat.position.y = 1.85;
  const eyeGeo = new THREE.SphereGeometry(0.06, 8, 6), eyeMat = mat(0x222222);
  for (const x of [-0.14, 0.14]) { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(x, 1.38, 0.38); g.add(e); }
  for (const x of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.15, 4, 6), mat(0x2b2b3a));
    leg.position.set(x, 0.15, 0); g.add(leg);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color: isMe ? 0xffd54a : TEAM[team], side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14;
  g.add(body, head, hair, hat, ring);
  g.userData.team = team;
  return g;
}

function setCarry(c, kind, team) {
  if (c.userData.carry === kind) return;
  if (c.userData.carryMesh) c.remove(c.userData.carryMesh);
  c.userData.carry = kind; c.userData.carryMesh = null;
  if (!kind) return;
  const m = itemMesh(kind, team);
  m.position.y = 2.25; m.scale.setScalar(1.2);
  c.add(m); c.userData.carryMesh = m;
}

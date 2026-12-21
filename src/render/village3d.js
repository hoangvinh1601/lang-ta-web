// The village of 1975–2000 as the first screen: fields, buffalo ploughing, kids playing, loa xã, sân đình.
import { THREE, part, toon, createStage, island, palm, bamboo, bush, house, dinh, banyan, haystack, buffalo, dog, bicycle, lantern, bunting, chibi, animateChibi } from './models.js';
import { NPCS, LOA, RADIUS, npcPos } from '../game/village.js';

export function createVillageView(canvas) {
  const stage = createStage(canvas, { shadowSpan: 26 });
  const { scene, camera } = stage;
  buildVillage(scene);
  const npcs = new Map();
  for (const n of NPCS) {
    const g = new THREE.Group(), c = chibi({ ...n.look, ring: null });
    g.add(c); g.userData = { body: c, extras: extras(n, g, c) };
    scene.add(g); npcs.set(n.id, g);
  }
  const player = chibi({ shirt: 0xeb4b3d, hat: 'la', ring: 0xffd54a });
  scene.add(player);
  const view = { yaw: Math.PI };
  const ray = new THREE.Raycaster(), v = new THREE.Vector3();

  function draw(s, dt) {
    const t = s.t;
    for (const n of NPCS) {
      const g = npcs.get(n.id), q = npcPos(n, t), moving = n.move.type !== 'still';
      g.position.set(q.x, 0, q.z);
      const near = Math.hypot(s.player.x - q.x, s.player.z - q.z) < 6 && !n.fishing && !n.jump;
      g.rotation.y = moving ? q.face : near ? Math.atan2(s.player.x - q.x, s.player.z - q.z) : 0;
      animateChibi(g.userData.body, t, moving && !n.bicycle);
      g.userData.extras?.(t);
    }
    player.position.set(s.player.x, 0, s.player.z); player.rotation.y = s.player.face;
    animateChibi(player, t, s.moving);
    if (s.intro) {
      const a = t * 0.12;
      camera.position.set(Math.cos(a) * 34, 18, Math.sin(a) * 34);
      camera.lookAt(0, 0, 0);
      stage.follow(0, 0, dt);
    } else {
      const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), p = player.position;
      camera.position.set(p.x - fx * 8, 6, p.z - fz * 8);
      camera.lookAt(p.x + fx * 3, 1, p.z + fz * 3);
      stage.follow(p.x, p.z, dt);
    }
    stage.renderer.render(scene, camera);
  }

  // Screen position (CSS px) above a villager's head, for speech bubbles.
  function screenPos(x, y, z) {
    v.set(x, y, z).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, visible: v.z < 1 };
  }

  function pickNpc(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: -((clientY - r.top) / r.height) * 2 + 1 }, camera);
    const hit = ray.intersectObjects([...npcs.values()], true)[0];
    if (!hit) return null;
    for (const [id, g] of npcs) { let o = hit.object; while (o) { if (o === g) return id; o = o.parent; } }
    return null;
  }

  return { draw, resize: stage.resize, dispose: stage.dispose, view, screenPos, pickNpc };
}

// Props that move with a villager: buffalo, jump rope, kite, fishing rod, shoulder pole, bicycle, dog.
function extras(n, g, c) {
  if (n.buffalo) {
    const b = buffalo(); b.position.z = 1.8; g.add(b);
    const plough = part(new THREE.BoxGeometry(0.1, 0.1, 1.2), 0x7a4b1f, 0, 0.6, 1.0); g.add(plough);
    return (t) => { b.position.y = Math.abs(Math.sin(t * 6)) * 0.05; };
  }
  if (n.jump) {
    const holders = [-1.6, 1.6].map((x) => { const h = chibi({ shirt: x < 0 ? 0x2f80ed : 0xffb02e, hat: 'none', scale: 0.85 }); h.position.x = x; h.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(h); return h; });
    const rope = part(new THREE.TorusGeometry(1.5, 0.025, 6, 24, Math.PI), 0xffffff, 0, 0.75, 0, { outline: 0 });
    g.add(rope);
    return (t) => {
      rope.rotation.x = t * 6;
      c.position.y = Math.max(0, Math.sin(t * 6)) * 0.5;
      for (const h of holders) animateChibi(h, t, false);
    };
  }
  if (n.kite) {
    const kite = part(new THREE.OctahedronGeometry(0.7), 0xeb4b3d, 3, 9, 4); kite.scale.set(1, 1.3, 0.15);
    const tail = part(new THREE.BoxGeometry(0.1, 1.6, 0.05), 0xffd54a, 0, -1.5, 0, { outline: 0 }); kite.add(tail);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.3, 1, 0), new THREE.Vector3(3, 9, 4)]), new THREE.LineBasicMaterial({ color: 0x555555 }));
    g.add(kite, line);
    return (t) => {
      kite.position.set(3 + Math.sin(t * 0.7) * 0.8, 9 + Math.sin(t * 1.3) * 0.6, 4);
      kite.rotation.z = Math.sin(t * 1.1) * 0.3;
      line.geometry.setFromPoints([new THREE.Vector3(0.3, 1, 0), kite.position]);
    };
  }
  if (n.fishing) {
    const rod = part(new THREE.CylinderGeometry(0.02, 0.03, 2.4, 6), 0x8a6a40, 0.3, 1.4, 1.1); rod.rotation.x = 1.0; g.add(rod);
    const bob = part(new THREE.SphereGeometry(0.08, 8, 6), 0xeb4b3d, 0.3, -0.55, 2.6, { outline: 0 }); g.add(bob);
    g.rotation.y = 0;
    return (t) => { bob.position.y = -0.55 + Math.sin(t * 2) * 0.05; };
  }
  if (n.carryPole) {
    const pole = part(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), 0xa0703c, 0, 1.15, 0); pole.rotation.z = Math.PI / 2; g.add(pole);
    for (const x of [-1.05, 1.05]) g.add(part(new THREE.CylinderGeometry(0.32, 0.25, 0.35, 10), 0xd9a441, x, 0.55, 0));
    return null;
  }
  if (n.bicycle) {
    const b = bicycle(); b.scale.setScalar(1.3); g.add(b);
    c.position.y = 0.55;
    return (t) => { c.userData.legs[0].rotation.x = Math.sin(t * 8) * 0.6; c.userData.legs[1].rotation.x = -Math.sin(t * 8) * 0.6; };
  }
  if (n.dogChase) {
    const d = dog(); d.position.set(-1.4, 0, -1.4); d.rotation.y = 0; g.add(d);
    return (t) => { d.position.y = Math.abs(Math.sin(t * 14)) * 0.1; };
  }
  return null;
}

function buildVillage(scene) {
  scene.add(island(RADIUS + 3));
  const dirt = 0xdcb57a;
  // roads: gate to đình, and the ring road for Chú Tư's bicycle
  const road = part(new THREE.BoxGeometry(3.2, 0.06, 40), dirt, 0, 0.02, 6, { outline: 0, shadow: false }); scene.add(road);
  const ring = new THREE.Mesh(new THREE.RingGeometry(25, 27, 64), toon(dirt)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.receiveShadow = true; scene.add(ring);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(8, 40), toon(0xe9cf98)); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.04, -8); yard.receiveShadow = true; scene.add(yard);
  // rice field with water and rows of young rice
  scene.add(part(new THREE.BoxGeometry(12, 0.08, 26), 0x7fc6b0, -22, 0.02, -1, { outline: 0, shadow: false }));
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.18, 0.6, 5), toon(0x9ad94a), 13 * 26);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let x = 0; x < 13; x++) for (let z = 0; z < 26; z++) { m4.setPosition(-27.5 + x * 0.9, 0.3, -13.5 + z * 1); tuft.setMatrixAt(k++, m4); }
  tuft.castShadow = true; scene.add(tuft);
  // pond with lily pads
  const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), toon(0x3fb8e6)); pond.rotation.x = -Math.PI / 2; pond.position.set(14, 0.05, 16); scene.add(pond);
  for (const [x, z] of [[13, 15], [15.5, 17], [12.5, 18]]) scene.add(part(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 10), 0x4fbf55, x, 0.08, z, { outline: 0 }));
  // buildings
  const d = dinh(); d.position.set(0, 0, -18); scene.add(d);
  const by = banyan(); by.position.set(15, 0, -11); scene.add(by);
  const board = part(new THREE.BoxGeometry(1.6, 0.12, 0.6), 0xb7793f, 15, 0.1, -8.2); scene.add(board);
  for (const [x, z, r, roof] of [[-12, 16, 0.6, 0xc98a3a], [12, 2, -1.8, 0xd9534f], [-12, -2, 1.8, 0xc98a3a], [20, -2, -1.5, 0xe0a33a]]) {
    const h = house({ roof }); h.position.set(x, 0, z); h.rotation.y = r; scene.add(h);
  }
  // Tí Lém's little caro table on the sân đình
  scene.add(part(new THREE.BoxGeometry(1.4, 0.6, 1), 0xb7793f, -4, 0.3, -4.7));
  scene.add(part(new THREE.BoxGeometry(1.1, 0.04, 0.8), 0xfff6dc, -4, 0.62, -4.7, { outline: 0 }));
  // loa xã on its pole
  scene.add(part(new THREE.CylinderGeometry(0.1, 0.12, 6, 8), 0x8a8a8a, LOA.x, 3, LOA.z));
  for (const r of [0.6, -0.6]) { const horn = part(new THREE.ConeGeometry(0.35, 0.8, 12, 1, true), 0xdddddd, LOA.x + r * 0.5, 5.8, LOA.z); horn.rotation.z = r * 2.2; scene.add(horn); }
  scene.add(gate());
  // festival dressing around the yard
  scene.add(bunting({ x: -7, z: -3 }, { x: 7, z: -3 }, 3.2));
  for (const x of [-7, 7]) { const l = lantern(); l.position.set(x, 0, -3); scene.add(l); }
  for (const [x, z] of [[-17, 18], [19, 9], [-6, 18], [9, -16]]) { const h = haystack(); h.position.set(x, 0, z); scene.add(h); }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = RADIUS + 0.5 + (i % 2);
    if (Math.abs(Math.cos(a)) < 0.12 && Math.sin(a) > 0) continue; // keep the gate open
    const o = i % 3 === 0 ? palm() : i % 3 === 1 ? bamboo() : bush();
    o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.rotation.y = a;
    scene.add(o);
  }
  for (const [x, z] of [[6, 18], [-8, 10], [8, -6], [-15, 6], [18, 6]]) { const b = bush(); b.position.set(x, 0, z); scene.add(b); }
}

// Cổng làng with a painted sign.
function gate() {
  const g = new THREE.Group();
  for (const x of [-2.4, 2.4]) g.add(part(new THREE.BoxGeometry(0.7, 4.2, 0.7), 0xf0e2c0, x, 2.1, 0));
  g.add(part(new THREE.BoxGeometry(6, 0.6, 0.9), 0xc0392b, 0, 4.5, 0));
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff3c4'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#7a1d16'; x.font = 'bold 76px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LÀNG TA', 256, 68);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  sign.position.set(0, 3.6, 0.36);
  const back = sign.clone(); back.position.z = -0.36; back.rotation.y = Math.PI;
  g.add(sign, back, part(new THREE.BoxGeometry(3.8, 1.1, 0.6), 0x9b5e2e, 0, 3.6, 0));
  g.position.set(0, 0, RADIUS - 1);
  return g;
}

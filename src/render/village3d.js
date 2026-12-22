// The villages as the first screen: Làng Ta with its sân đình, the craft road across the river,
// Làng Bên, Xóm Chài. Villagers loop through their daily work. Built from PROPS so collisions match.
import { THREE, part, tpart, toon, toonTex, waterMat, ripples, createStage, island, palm, bamboo, bush, house, dinh, banyan, haystack, buffalo, dog, bicycle, lantern, bunting, chibi, animateChibi } from './models.js';
import { ready, kitPiece, kitInstances } from './kit.js';
import { snapshot, bake } from './bake.js';
import { sound } from '../ui/sound.js';
import { animateBuffalo, tickHerd } from './people.js';
import { NPCS, PROPS, ROADS, RIVER, RADIUS, NATURE, WALLED, isFree, insideOf, groundY, cameraSpot, camHeight, npcPos, activity, isMoving } from '../game/village.js';
import { SPOTS, CROPS } from '../game/life.js';

export function createVillageView(canvas) {
  const stage = createStage(canvas, { shadowSpan: 30, warm: true });
  const { scene, camera } = stage;
  const loaded = build(scene);
  Object.defineProperty(perf, 'scene', { value: scene, configurable: true }); // for the debug console, not saved
  const npcs = new Map();
  for (const n of NPCS) {
    const g = new THREE.Group(), c = chibi({ ...n.look, ring: null });
    g.add(c); g.userData = { body: c, anim: extras(n, g, c) };
    scene.add(g); npcs.set(n.id, g);
  }
  let player = chibi({ outfit: 'ba-ba', shirt: 0xeb4b3d, hat: 'la', ring: 0xffd54a });
  scene.add(player);
  function setAvatar(av) { scene.remove(player); player = chibi({ ...av, ring: 0xffd54a }); scene.add(player); }
  const view = { yaw: Math.PI, firstPerson: false };
  const mount = buffalo(); mount.visible = false; scene.add(mount); // the buffalo you ride
  let targets = []; // markers over houses waiting for a newspaper
  function setTargets(list) {
    for (const b of targets) scene.remove(b);
    targets = list.map(({ x, z }) => { const m = part(new THREE.OctahedronGeometry(0.6), 0xffb300, x, 7, z, { outline: 0.04 }); scene.add(m); return m; });
  }
  const plotProp = scene.children.find((c) => c.userData.home);
  function setHome(state) { // 'none' | 'building' | 'built' for the build plot
    if (!plotProp) return;
    const h = plotProp.userData.home; h.scaffold.visible = state === 'building'; h.built.visible = state === 'built'; h.sign.visible = state === 'none';
  }
  const cam = { yaw: Math.PI, d: 8.5, face: 0 }; // what the screen shows, eased towards view and the player
  const ray = new THREE.Raycaster(), v = new THREE.Vector3();
  const pre = new Set(scene.children), plots = buildSpots(scene), spotGroups = scene.children.filter((c) => !pre.has(c));
  // once the models are in, merge whatever stands still (two looks 1.5 s apart) into a few big meshes
  loaded.then(() => {
    const keep = new Set([...npcs.values(), player, mount, ...targets, ...spotGroups,
      ...live.roofs.values(), ...live.swings.map((w) => w.seat), ...live.bells.map((b) => b.bell), ...live.gates.map((g) => g.hinge)]);
    if (plotProp) keep.add(plotProp);
    const before = snapshot(scene.children.filter((c) => !keep.has(c)), keep);
    setTimeout(() => { if (!new URLSearchParams(location.search).has('nobake')) bake(scene, before).then((r) => Object.assign(perf, r)); }, 1500);
  });
  ready(KIT.stones).then(() => { // Quaternius pebbles in place of the drawn ones on each Ô ăn quan pile
    for (const p of plots.values()) {
      if (!p.heap) continue;
      const big = p.heap.children.length < 3;
      for (const c of [...p.heap.children]) if (c !== p.mark) p.heap.remove(c);
      if (big) { const o = kitPiece('nature/Rock_Medium_1', { w: 1 }); if (o) p.heap.add(o); continue; }
      for (let k = 0; k < 11; k++) { const top = k >= 7, r = top ? 0.12 : 0.18 + k * 0.05, o = kitPiece(KIT.stones[3 + (k % 4)], { w: 0.36 }); if (!o) break; o.position.set(Math.cos(k * 2.4) * r, top ? 0.07 : 0, Math.sin(k * 2.4) * r); o.rotation.set(top ? 0.3 : 0, k, 0); p.heap.add(o); } // a small heap, not a flat patch
    }
  }).catch(() => {});

  // Show each garden plot as empty soil, a sprout that grows, or a ripe crop.
  function updatePlots(stateOf) {
    for (const [id, p] of plots) {
      const st = stateOf(id);
      if (p.heap) { p.heap.visible = st.stage === 'ready'; continue; }
      if (!p.sprout) continue;
      const crop = st.seed ? CROPS[st.seed].grows : null;
      p.sprout.visible = st.stage === 'growing';
      if (st.stage === 'growing') p.sprout.scale.setScalar(0.4 + 0.6 * (1 - st.left / CROPS[st.seed].seconds));
      p.rau.visible = st.stage === 'ripe' && crop === 'rau-muong';
      p.bi.visible = st.stage === 'ripe' && crop === 'bi-do';
    }
  }

  let feet = 0, indoors = null;
  // the building whose walls and roof cover (x, z), grown by the roof's overhang
  function nearBuilding(x, z) {
    for (const P of live.roofs.keys()) { const W = WALLED[P.kind], c = Math.cos(P.rot || 0), sn = Math.sin(P.rot || 0), dx = x - P.x, dz = z - P.z; if (Math.abs(dx * c - dz * sn) < W.w / 2 + 1.6 && Math.abs(dx * sn + dz * c) < W.d / 2 + 2.6) return P; }
    return null;
  }
  // the swing, the bell and the garden gate move; a seated player rides the swing
  function use(s, dt) {
    const was = indoors; indoors = insideOf(s.player.x, s.player.z);
    if (indoors !== was && indoors) sound('door', 0.25);
    for (const w of live.swings) {
      const on = s.seat?.P === w.P && s.seat.kind === 'swing';
      if (on && !w.pushed) { w.v = 1.4; w.pushed = true; } if (!on) w.pushed = false;
      w.v += -9.8 / 1.95 * Math.sin(w.a) * dt; if (on && Math.abs(w.a) < 0.05 && Math.abs(w.v) < 1.2) w.v += Math.sign(w.v || 1) * 8 * dt;
      w.v *= 1 - dt * (on ? 0.15 : 0.6); w.a += w.v * dt; w.seat.rotation.x = w.a;
      if (on) { const r = w.P.rot || 0; s.player.x = w.P.x + Math.sin(r) * Math.sin(w.a) * 1.95; s.player.z = w.P.z + Math.cos(r) * Math.sin(w.a) * 1.95; s.seatY = 0.65 + (1 - Math.cos(w.a)) * 1.95; }
    }
    if (s.seat?.kind === 'bed') s.seatY = 0.08;
    if (!s.seat) s.seatY = null;
    for (const b of live.bells) { if (b.ring) { b.v = 2.2; b.ring = false; } b.v += -9.8 * Math.sin(b.a) * dt; b.v *= 1 - dt * 0.8; b.a += b.v * dt; b.bell.rotation.x = b.a; }
    for (const g of live.gates) { const near = Math.hypot(s.player.x - g.x, s.player.z - g.z) < 2.4; g.a += ((near ? 1.6 : 0) - g.a) * Math.min(1, dt * 4); g.hinge.rotation.y = g.a; }
  }
  function draw(s, dt, covered = false) { // covered: a menu is over the village, drawn a few times a second only
    const t = s.t;
    for (const n of NPCS) {
      const g = npcs.get(n.id), q = npcPos(n, t), moving = isMoving(n, t), busy = activity(n, t).busy;
      // only draw villagers near the player: the map is large
      g.visible = Math.hypot(q.x - s.player.x, q.z - s.player.z) < 50;
      if (!g.visible) continue;
      g.position.set(q.x, groundY(q.x, q.z), q.z);
      const near = !busy && Math.hypot(s.player.x - q.x, s.player.z - q.z) < 6;
      g.rotation.y = moving ? q.face : near ? Math.atan2(s.player.x - q.x, s.player.z - q.z) : q.face;
      animateChibi(g.userData.body, t, false, npcMove(n, moving, busy), moving ? n.move.speed || 1 : 0);
      g.userData.anim?.(t, busy);
    }
    for (const p of plots.values()) if (p.mark) { p.mark.rotation.y = t * 2; p.mark.position.y = 1.4 + Math.sin(t * 3) * 0.12; }
    cam.face += angleDiff(s.player.face, cam.face) * Math.min(1, dt * 12); // turn smoothly
    // swimming sits low in the water, riding sits on the buffalo, climbing lifts you up the trunk
    use(s, dt);
    const floor = groundY(s.player.x, s.player.z); feet += (floor - feet) * Math.min(1, dt * 10); // step up onto a plinth, not a jump
    const y = s.player.swim ? -0.95 + Math.sin(t * 4) * 0.06 : s.player.ride ? 0.95 : s.player.wade ? -0.45 : s.seatY ?? (s.lift || 0) + feet;
    if (s.seat?.face != null) cam.face = s.seat.face;
    player.position.set(s.player.x, y, s.player.z); player.rotation.y = cam.face;
    animateChibi(player, t, s.moving && !s.seat, s.working ? 'interact-right' : s.player.ride || s.seat ? 'sit' : null, s.speed || 0);
    mount.visible = !!s.player.ride; mount.position.set(s.player.x, 0, s.player.z); mount.rotation.y = cam.face;
    animateBuffalo(mount, s.moving); tickHerd(t);
    for (const b of targets) { b.rotation.y = t * 2; b.position.y = 7 + Math.sin(t * 3) * 0.3; }
    if (s.intro) {
      const a = t * 0.1;
      camera.position.set(Math.cos(a) * 46, 26, 10 + Math.sin(a) * 46);
      camera.lookAt(0, 0, 4);
      stage.follow(0, 4, dt);
    } else {
      cam.yaw += angleDiff(view.yaw, cam.yaw) * Math.min(1, dt * 10); // drag turns ease in
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), p = player.position;
      const under = !indoors && !view.firstPerson ? nearBuilding(p.x, p.z) : null;
      player.visible = !view.firstPerson; if (player.userData.hat) player.userData.hat.visible = cam.d > 4; // close behind you: the nón lá would fill the view
      if (view.firstPerson) {
        camera.position.set(p.x + fx * 0.3, 1.7, p.z + fz * 0.3);
        camera.lookAt(p.x + fx * 6, 1.4, p.z + fz * 6);
      } else if (indoors) { // the roof lifts away and the camera looks down into the room
        camera.position.set(p.x - fx * 3.4, p.y + 5.2, p.z - fz * 3.4);
        camera.lookAt(p.x, p.y + 0.9, p.z);
      } else if (under) { // under the eaves: that whole roof lifts away and the camera looks down nearly overhead, so no wall comes between
        camera.position.set(p.x - fx * 1.6, p.y + 7, p.z - fz * 1.6);
        camera.lookAt(p.x, p.y + 0.9, p.z);
      } else {
        // slide in fast when something is behind, back out slowly: no popping
        const want = cameraSpot(p.x, p.z, cam.yaw).d;
        cam.d += (want - cam.d) * Math.min(1, dt * (want < cam.d ? 14 : 2.5));
        const sh = cam.shake > 0 ? (cam.shake -= dt, Math.sin(t * 60) * cam.shake * 0.6) : 0;
        const up = p.y > 0 ? p.y : 0; // on a buffalo or up a tree
        camera.position.set(p.x - fx * cam.d + sh, camHeight(cam.d) + up, p.z - fz * cam.d);
        camera.lookAt(p.x + fx * 2.5, 1.2 + up, p.z + fz * 2.5);
      }
      stage.follow(p.x, p.z, dt);
      // roofs: the one you are under, and any between the camera and you, lift away
      const hide = new Set(); if (indoors) hide.add(indoors); if (under) hide.add(under);
      { const b = !view.firstPerson && nearBuilding(camera.position.x, camera.position.z); if (b && camera.position.y < 6.5) hide.add(b); } // only the roof the camera is inside lifts away, whole; one merely in between stays
      for (const [P, roof] of live.roofs) roof.visible = !hide.has(P);
    }
    const sm = stage.renderer.shadowMap; sm.autoUpdate = false; sm.needsUpdate = s.moving || (perf.frame = (perf.frame || 0) + 1) % 2 === 0; // every frame while you move (a stale shadow trails and smears), every other frame standing still
    stage.renderer.render(scene, camera);
    const inf = stage.renderer.info;
    if (covered) return; // the quality steps judge only the village as you play it
    perf.fps += ((dt > 0 ? 1 / dt : 60) - perf.fps) * 0.05; // what the frame cost, for tests and the debug line
    perf.slow = Math.max(0, (perf.slow || 0) + (perf.fps < 40 ? dt : -dt * 0.5)); // under 40 fps for 3 s: step the quality down
    perf.age = (perf.age || 0) + dt; // judge only after the models are in and merged
    if (perf.slow > 3 && (perf.step || 0) < 3 && perf.age > 10) { perf.step = (perf.step || 0) + 1; stage.lower(perf.step); perf.slow = 0; }
    perf.good = perf.fps > 56 ? (perf.good || 0) + dt : 0; // smooth for 6 s once settled: allow full quality (once)
    if (perf.good > 6 && perf.age > 12 && !perf.step && !perf.raised) { perf.raised = true; stage.raise(); }
    Object.assign(perf, { calls: inf.render.calls, tris: inf.render.triangles, geos: inf.memory.geometries, pr: stage.renderer.getPixelRatio(), objects: scene.children.length });
  }

  function screenPos(x, y, z) {
    v.set(x, y, z).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, visible: v.z < 1 && Math.abs(v.x) < 1.1 };
  }

  function pickNpc(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: -((clientY - r.top) / r.height) * 2 + 1 }, camera);
    const hit = ray.intersectObjects([...npcs.values()].filter((g) => g.visible), true)[0];
    for (let o = hit?.object; o; o = o.parent) for (const [id, g] of npcs) if (o === g) return id;
    return null;
  }

  return { draw, resize: stage.resize, dispose: stage.dispose, view, screenPos, pickNpc, setAvatar, updatePlots, setTargets, setHome, shake: (k) => { cam.shake = k; } };
}

// Props that belong to a villager's activity. The returned function animates them; busy = working now.
function extras(n, g, c) {
  const { arms } = c.userData;
  if (n.buffalo) {
    const b = buffalo(); b.position.z = 1.9; g.add(b);
    g.add(part(new THREE.BoxGeometry(0.1, 0.1, 1.3), 0x7a4b1f, 0, 0.6, 1.0));
    return (t, busy) => { animateBuffalo(b, busy); arms[0].rotation.x = arms[1].rotation.x = busy ? -0.9 : 0; };
  }
  if (n.jump) {
    const holders = [-1.7, 1.7].map((x) => { const h = chibi({ outfit: 'ba-lo', shirt: x < 0 ? 0x2f80ed : 0xffb02e, hat: 'none', scale: 0.85 }); h.position.x = x; h.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(h); return h; });
    const rope = part(new THREE.TorusGeometry(1.55, 0.03, 6, 28, Math.PI), 0xffffff, 0, 0.9, 0, { outline: 0 });
    g.add(rope);
    return (t, busy) => {
      rope.rotation.x = busy ? t * 6 : Math.PI; // rests on the ground during the break
      rope.position.y = busy ? 0.9 : 0.05;
      c.position.y = busy ? Math.max(0, Math.sin(t * 6)) * 0.55 : 0;
      for (const h of holders) { animateChibi(h, t, false); h.userData.arms[1].rotation.x = busy ? Math.sin(t * 6) * 0.8 : 0; }
    };
  }
  if (n.paper) {
    const paper = tpart(new THREE.BoxGeometry(0.7, 0.5, 0.02), 'planks', '#f5f0e0', 0, 1.15, 0.55, { outline: 0.04 });
    g.add(paper); c.position.y = 0.25; // sits on the bench
    return (t, busy) => { paper.position.y = busy ? 1.15 : 0.7; paper.rotation.x = busy ? 0 : -1.2; arms[0].rotation.x = arms[1].rotation.x = busy ? -1.2 : 0; };
  }
  if (n.cooking) {
    const pot = part(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, Math.PI / 2.6, Math.PI / 1.6), 0x333333, 0, 0.75, 1.3); g.add(pot);
    const fire = part(new THREE.ConeGeometry(0.22, 0.5, 8), 0xff8c1a, 0, 0.35, 1.3, { outline: 0 }); g.add(fire);
    const smoke = [0, 1, 2].map((k) => { const m = part(new THREE.SphereGeometry(0.18, 8, 6), 0xeeeeee, 0, 1.2 + k * 0.4, 1.3, { outline: 0, shadow: false }); g.add(m); return m; });
    return (t, busy) => {
      fire.visible = busy; fire.scale.y = 1 + Math.sin(t * 15) * 0.2;
      smoke.forEach((m, k) => { m.visible = busy; m.position.y = 1.1 + ((t * 0.6 + k / 3) % 1) * 1.6; m.scale.setScalar(0.6 + ((t * 0.6 + k / 3) % 1)); });
      arms[1].rotation.x = busy ? -1 + Math.sin(t * 5) * 0.3 : 0;
    };
  }
  if (n.kite) {
    const kite = part(new THREE.OctahedronGeometry(0.8), 0xeb4b3d, 3, 10, 4); kite.scale.set(1, 1.3, 0.15);
    kite.add(part(new THREE.BoxGeometry(0.1, 1.8, 0.05), 0xffd54a, 0, -1.6, 0, { outline: 0 }));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x555555 }));
    g.add(kite, line);
    return (t) => {
      kite.position.set(3 + Math.sin(t * 0.7) * 0.8, 10 + Math.sin(t * 1.3) * 0.6, 4);
      kite.rotation.z = Math.sin(t * 1.1) * 0.3; arms[1].rotation.x = -1.4;
      line.geometry.setFromPoints([new THREE.Vector3(0.45, 1.1, 0.2), kite.position]);
    };
  }
  if (n.fishing) {
    const rod = part(new THREE.CylinderGeometry(0.02, 0.03, 2.6, 6), 0x8a6a40, 0.3, 1.4, 1.2); rod.rotation.x = 1.0; g.add(rod);
    const bob = part(new THREE.SphereGeometry(0.09, 8, 6), 0xeb4b3d, 0.3, -0.45, 2.8, { outline: 0 }); g.add(bob);
    return (t, busy) => { rod.visible = bob.visible = busy; bob.position.y = -0.45 + Math.sin(t * 2) * 0.05; arms[1].rotation.x = busy ? -1 : 0; };
  }
  if (n.carryPole) {
    const pole = part(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), 0xa0703c, 0, 1.25, 0); pole.rotation.z = Math.PI / 2; g.add(pole);
    const baskets = [-1.1, 1.1].map((x) => { const b = part(new THREE.CylinderGeometry(0.34, 0.26, 0.38, 12), 0xd9a441, x, 0.55, 0); g.add(b); g.add(part(new THREE.SphereGeometry(0.22, 8, 6), 0xffffff, x, 0.78, 0, { outline: 0.05 })); return b; });
    return (t, busy) => { pole.visible = busy; for (const b of baskets) b.position.y = busy ? 0.55 + Math.sin(t * 8) * 0.04 : 0.2; };
  }
  if (n.bicycle) {
    const b = bicycle(); b.scale.setScalar(1.35); g.add(b);
    const bag = part(new THREE.BoxGeometry(0.5, 0.35, 0.3), 0xf5f0e0, 0, 1.05, -0.8); g.add(bag); // newspapers
    return (t, busy) => {
      c.position.y = busy ? 0.6 : 0; b.position.x = busy ? 0 : 0.8;
      c.userData.legs[0].rotation.x = busy ? Math.sin(t * 8) * 0.6 : 0; c.userData.legs[1].rotation.x = busy ? -Math.sin(t * 8) * 0.6 : 0;
    };
  }
  if (n.dogChase) {
    const d = dog(); d.position.set(-1.4, 0, -1.4); g.add(d);
    return (t, busy) => { d.userData.want = busy ? 'Gallop' : 'Idle'; }; // gallops after Tũn round the yard, sits by him on his break
  }
  if (n.singing) return (t, busy) => { arms[0].rotation.z = busy ? -0.6 - Math.sin(t * 2) * 0.3 : 0; arms[1].rotation.z = busy ? 0.6 + Math.sin(t * 2) * 0.3 : 0; c.userData.head.rotation.z = busy ? Math.sin(t * 1.5) * 0.1 : 0; };
  if (n.craft) return (t, busy) => { arms[0].rotation.x = arms[1].rotation.x = busy ? -0.9 + Math.sin(t * (n.craft === 'code' ? 18 : 5)) * 0.2 : 0; };
  return null;
}

// Garden plots and fishing piers from SPOTS.
function buildSpots(scene) {
  const plots = new Map();
  for (const sp of SPOTS) {
    const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); scene.add(g);
    if (JOB_SIGN[sp.kind]) { // jobs and pastimes: a signpost so you can find them, a buffalo to ride
      const sign = signBoard(JOB_SIGN[sp.kind], 2.6, 1.4, 2.1, 0); g.add(sign);
      g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6), 0x7a4b1f, 1.4, 1.05, -0.05));
      const mark = part(new THREE.OctahedronGeometry(0.2), 0xffd54a, 0, 2.2, 0, { outline: 0 }); g.add(mark);
      if (sp.kind === 'ride') { const b = buffalo(); b.position.set(-1.6, 0, 0); g.add(b); plots.set(sp.id, { buffalo: b, mark }); }
      else plots.set(sp.id, { mark });
      continue;
    }
    if (sp.kind === 'pile' || sp.kind === 'big') { // pebbles to pick for Ô ăn quan, with a little marker
      const heap = new THREE.Group();
      if (sp.kind === 'big') heap.add(part(new THREE.DodecahedronGeometry(0.45), 0x6b6b74, 0, 0.35, 0));
      else for (let k = 0; k < 9; k++) heap.add(part(new THREE.SphereGeometry(0.13, 6, 5), [0x9a9aa3, 0xb3a996, 0x7e7e88][k % 3], Math.cos(k * 2.4) * (0.15 + k * 0.04), 0.1, Math.sin(k * 2.4) * (0.15 + k * 0.04), { outline: 0 }));
      const mark = part(new THREE.OctahedronGeometry(0.18), 0xffd54a, 0, 1.4, 0, { outline: 0 });
      heap.add(mark); g.add(heap);
      plots.set(sp.id, { heap, mark });
      continue;
    }
    if (sp.kind === 'fish') {
      const pier = tpart(new THREE.BoxGeometry(1.6, 0.15, 1.2), 'planks', '#b7793f', 0.6, 0.1, 0); g.add(pier);
      continue;
    }
    g.add(part(new THREE.BoxGeometry(2, 0.25, 2), 0x7a5230, 0, 0.12, 0, { outline: 0.02 }));
    for (let k = -1; k <= 1; k++) g.add(part(new THREE.BoxGeometry(1.8, 0.12, 0.3), 0x8a6040, 0, 0.27, k * 0.6, { outline: 0 }));
    const sprout = new THREE.Group();
    for (let k = -1; k <= 1; k++) for (const x of [-0.5, 0.5]) { const l = part(new THREE.ConeGeometry(0.12, 0.5, 5), 0x6cc24a, x, 0.5, k * 0.6, { outline: 0.1 }); sprout.add(l); }
    const rau = new THREE.Group();
    for (let k = -1; k <= 1; k++) for (const x of [-0.5, 0, 0.5]) rau.add(part(new THREE.SphereGeometry(0.22, 8, 6), 0x3fae4f, x, 0.45, k * 0.6));
    const bi = new THREE.Group();
    for (const [x, z] of [[-0.4, -0.4], [0.45, 0.3]]) { const b = part(new THREE.SphereGeometry(0.35, 12, 10), 0xff8c1a, x, 0.55, z); b.scale.y = 0.75; bi.add(b); bi.add(part(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 5), 0x3fae4f, x, 0.85, z)); }
    g.add(sprout, rau, bi);
    sprout.visible = rau.visible = bi.visible = false;
    plots.set(sp.id, { sprout, rau, bi });
  }
  return plots;
}

// ---------- world ----------
function build(scene) {
  live.roofs.clear(); live.swings.length = live.bells.length = live.gates.length = 0; stalls = 0;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 4, 72), toonTex('meadow', '#80cf62', 24));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const beach = part(new THREE.CylinderGeometry(RADIUS + 6, RADIUS + 9, 1, 72), 0xf7e0a3, 0, -0.55, 0, { outline: 0, shadow: false });
  scene.add(ground, beach);
  const dirt = toonTex('dirt', '#dcb57a', 6);
  for (const [x1, z1, x2, z2, w] of ROADS) {
    const len = Math.hypot(x2 - x1, z2 - z1), road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, len), dirt);
    road.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2); road.rotation.y = Math.atan2(x2 - x1, z2 - z1); road.receiveShadow = true;
    scene.add(road);
  }
  // footpaths: from each house door to the nearest road
  for (const P of PROPS.filter((p) => p.kind === 'house')) {
    const fx = P.x + Math.sin(P.rot || 0) * 5.6, fz = P.z + Math.cos(P.rot || 0) * 5.6;
    let best = null;
    for (const [x1, z1, x2, z2] of ROADS) { const dx = x2 - x1, dz = z2 - z1, k = Math.max(0, Math.min(1, ((fx - x1) * dx + (fz - z1) * dz) / (dx * dx + dz * dz))), px = x1 + dx * k, pz = z1 + dz * k, d = Math.hypot(px - fx, pz - fz); if (!best || d < best.d) best = { px, pz, d }; }
    if (!best || best.d > 18) continue;
    const len = best.d + 1, path = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, len), dirt);
    path.position.set((fx + best.px) / 2, 0.026, (fz + best.pz) / 2); path.rotation.y = Math.atan2(best.px - fx, best.pz - fz); path.receiveShadow = true; scene.add(path);
  }
  // river with a bamboo bridge
  // the river flows south; sandy banks on both sides
  const water = new THREE.Mesh(new THREE.PlaneGeometry(RIVER.x1 - RIVER.x0, RADIUS * 2.2), waterMat(1, [0, -0.25]));
  water.material.map.repeat.set(1, 30); water.rotation.x = -Math.PI / 2; water.position.set((RIVER.x0 + RIVER.x1) / 2, 0.05, 0); scene.add(water);
  for (const x of [RIVER.x0 - 0.4, RIVER.x1 + 0.4]) { const bank = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, RADIUS * 2.2), toonTex('dirt', '#d9c08a', 4)); bank.position.set(x, 0.03, 0); bank.receiveShadow = true; scene.add(bank); }
  for (const P of PROPS) {
    const o = PROP[P.kind]?.(P);
    if (!o) continue;
    o.position.set(P.x, o.position.y, P.z); o.rotation.y = P.rot || 0; o.userData.prop = P;
    scene.add(o);
  }
  // nature everywhere else (same data the player collides with)
  // drawn with our simple shapes first, swapped for the Kenney models once they load
  const NAT = { palm, bamboo, bush, rock };
  const spots = NATURE.filter((n) => n.kind !== 'bamboo').map((n) => { const g = new THREE.Group(); g.position.set(n.x, 0, n.z); g.rotation.y = n.rot; const o = NAT[n.kind](); o.scale.multiplyScalar(n.scale); g.add(o); scene.add(g); return { g, n }; });
  const fruit = PROPS.filter((p) => p.kind === 'fruit-tree');
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const free = (x, z) => isFree(x, z) && !NATURE.some((n) => Math.hypot(n.x - x, n.z - z) < n.r + 0.3);
  flowers(scene, free, rnd);
  const loaded = ready([...Object.values(KIT).flat(), ...VN]).then(() => {
    const pick = (list, i) => list[i % list.length];
    spots.forEach(({ g, n }, i) => {
      const k = KIT[n.kind], o = kitPiece(pick(k, i), SIZE[n.kind](n));
      if (!o) return;
      g.clear(); g.add(o);
    });
    for (const [i, P] of fruit.entries()) {
      const o = kitPiece(pick(KIT.fruit, i), { h: 5.5 }); if (!o) continue;
      const old = scene.children.find((c) => c.userData.prop === P); if (old) { old.clear(); old.add(o); }
    }
    for (const P of PROPS) {
      const sw = SWAP[P.kind]?.(P), o = sw && kitPiece(sw[0], sw[1]); if (!o) continue;
      const old = scene.children.find((c) => c.userData.prop === P); if (!old) continue;
      old.clear(); old.add(o); if (sw[2]) old.add(sw[2]());
      const roof = o.getObjectByName('roof'), seat = o.getObjectByName('seat'), bell = o.getObjectByName('bell');
      if (roof && WALLED[P.kind]) live.roofs.set(P, roof);
      if (seat) live.swings.push({ P, seat, a: 0, v: 0 });
      if (bell) live.bells.push({ P, bell, a: 0, v: 0 });
    }
    for (const P of PROPS.filter((p) => p.kind === 'fence')) { // bamboo fence round the garden, its gate opens as you come near
      const g = scene.children.find((c) => c.userData.prop === P), hw = P.w / 2, hd = P.d / 2;
      for (const [x, z, rot, len] of [[0, -hd, 0, P.w], [-hw, 0, Math.PI / 2, P.d], [hw, 0, Math.PI / 2, P.d], [-(hw + 0.9) / 2, hd, 0, hw - 0.9], [(hw + 0.9) / 2, hd, 0, hw - 0.9]]) {
        const f = kitPiece('vn/hang-rao', AS_IS); if (!f) break; f.position.set(x, 0, z); f.rotation.y = rot; f.scale.x = len / 4; g.add(f);
      }
      const hinge = new THREE.Group(); hinge.position.set(-0.9, 0, hd); const leaf = kitPiece('vn/hang-rao', AS_IS);
      if (leaf) { leaf.scale.x = 0.45; leaf.position.x = 0.9; hinge.add(leaf); g.add(hinge); live.gates.push({ x: P.x, z: P.z + hd, hinge, a: 0 }); }
    }
    for (let i = 0, n = 13; i < n; i++) { // stepping stones from the đình yard to Chùa Một Cột
      const f = i / (n - 1), o = kitPiece(KIT.stones[i % 3], { w: 0.9 + (i % 2) * 0.2 }); if (!o) break;
      o.position.set(6 + f * 13 + Math.sin(i * 1.7) * 0.3, 0.01, -20 - f * 14); o.rotation.y = i * 1.3; scene.add(o);
    }
    // lũy tre: every bamboo clump as 6 stems, all drawn as instances
    const stems = KIT.bamboo.map(() => []);
    NATURE.filter((n) => n.kind === 'bamboo').forEach((n, i) => {
      for (let k = 0; k < 4; k++) { const a = k * 1.57 + n.rot, r = 0.25 + (k % 2) * 0.3; stems[k % 2].push({ x: n.x + Math.cos(a) * r, z: n.z + Math.sin(a) * r, rot: a, h: (5 + ((i * 7 + k * 3) % 5) * 0.6) * n.scale, thin: 0.3 }); }
    });
    stems.forEach((list, k) => { const o = kitInstances(KIT.bamboo[k], list); if (o) scene.add(o); });
    // grass tufts and mushrooms on open ground
    const tufts = Object.fromEntries(KIT.grass.map((n) => [n, []]));
    for (let i = 0; i < 900; i++) { // drawn as instances: hundreds of tufts in a handful of draw calls
      const a = rnd() * 6.3, r = 6 + Math.sqrt(rnd()) * (RADIUS - 10), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (free(x, z)) tufts[pick(KIT.grass, i)].push({ x, z, rot: rnd() * 6, h: 0.45 + rnd() * 0.45 });
    }
    for (const [n, list] of Object.entries(tufts)) { const o = kitInstances(n, list); if (o) scene.add(o); }
  }).catch((e) => console.warn('village models', e)); // keep the simple shapes if the models cannot load
  horizon(scene);
  scene.add(bunting({ x: -9, z: -2 }, { x: 9, z: -2 }, 3.4));
  for (const x of [-9, 9]) { const l = lantern(); l.position.set(x, 0, -2); scene.add(l); }
  return loaded;
}

// Kenney Nature Kit models for each kind, and how big to make them (matching village.js colliders)
const JOB_SIGN = { plough: 'CÀY RUỘNG', transplant: 'CẤY LÚA', ride: 'CƯỠI TRÂU', paper: 'NHẬN BÁO ĐI GIAO', dance: 'SÂN KHẤU MÚA', catch: 'BẮT CÁ' };

const KIT = {
  palm: ['pw/palm', 'tree_palmDetailedTall', 'tree_palmTall', 'pw/palm', 'tree_palmBend'],
  bamboo: ['crops_bambooStageB', 'crops_bambooStageA'],
  bush: ['nature/Bush_Common', 'pw/bush', 'nature/Bush_Common_Flowers', 'plant_bushDetailed', 'nature/Fern_1'],
  rock: ['rock_largeA', 'rock_largeC', 'rock_largeE'],
  fruit: ['pw/tree-round', 'nature/CommonTree_1', 'pw/tree-tall', 'nature/CommonTree_5'],
  props: ['pw/chua-mot-cot', 'pw/ruong-bac-thang'],
  grass: ['nature/Grass_Common_Short', 'nature/Plant_1', 'nature/Clover_1', 'nature/Grass_Wispy_Short', 'nature/Flower_3_Group', 'flower_redA', 'flower_yellowA', 'nature/Clover_2', 'nature/Mushroom_Common'],
  stones: ['nature/RockPath_Round_Small_1', 'nature/RockPath_Round_Small_2', 'nature/RockPath_Round_Small_3', 'nature/Pebble_Round_1', 'nature/Pebble_Round_2', 'nature/Pebble_Round_3', 'nature/Pebble_Round_4', 'nature/Rock_Medium_1'],
};
// props whose simple shape is swapped for a model once it loads: Polygon World, or our village kit (vn/, in metres)
const AS_IS = { k: 1, origin: true };
let stalls = 0;
const SWAP = {
  chua: () => ['pw/chua-mot-cot', { h: 9.3, origin: true }, () => pondOf(4.6, 0.9)], terrace: () => ['pw/ruong-bac-thang', { w: 17 }],
  house: (P) => [P.roof === 'thatch' ? 'vn/nha-tranh' : 'vn/nha-ngoi', AS_IS, () => houseExtras(P)],
  dinh: () => ['vn/dinh', AS_IS], school: () => ['vn/truong', AS_IS, () => signBoard('TRƯỜNG LÀNG', 3, 0, 3.4, 2.75)],
  gate: () => ['vn/cong-lang', AS_IS, () => signBoard('LÀNG TA', 2.4, 0, 4.6, 0.72)], well: () => ['vn/gieng', AS_IS],
  stall: () => [`vn/sap-cho-${stalls++ % 4}`, AS_IS], stage: () => ['vn/san-khau', AS_IS, () => signBoard('QUAN HỌ', 2.4, 0, 4.25, -2.2)],
  kiln: () => ['vn/lo-gom', AS_IS], mieu: () => ['vn/mieu', AS_IS], haystack: () => ['vn/cay-rom', AS_IS],
  bench: () => ['vn/chong-tre', AS_IS], chong: () => ['vn/chong-tre', AS_IS], swing: () => ['vn/xich-du', AS_IS], bell: () => ['vn/gac-chuong', AS_IS],
};
function houseExtras(P) { // the yard in front, and the rent sign
  const g = new THREE.Group(); g.add(yard(P, true));
  if (P.rent) { g.add(signBoard('CHO THUÊ · 20 XU', 3.4, 0, 2.2, 5.2)); g.add(part(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), 0x7a4b1f, 0, 1.1, 5.1)); }
  return g;
}
// What each villager's body does: the motion-capture moves (walk, carry a pole, fish, kneel at the wheel, chat…)
export function npcMove(n, moving, busy) {
  if (n.bicycle) return 'sit';
  if (moving) return n.carryPole ? 'carry' : (n.move?.speed || 1) > 2 ? 'run' : 'walk';
  if (n.paper) return 'sit';
  if (n.fishing || n.kite) return 'fish';
  if (n.craft) return busy ? (n.craft === 'pottery' ? 'kneel-work' : 'interact-right') : 'idle';
  if (n.cooking) return busy ? 'interact-right' : 'idle';
  if (n.singing || n.shop) return 'talk';
  return n.look?.old ? 'fold-arms' : 'idle';
}
export const perf = (globalThis.langtaPerf = { fps: 60 });
export const live = { roofs: new Map(), swings: [], bells: [], gates: [] }; // parts that move or hide, found once the kit loads
// Round water with a sandy bank, flowing ripples (the đình pond, the pagoda's pond).
function pondOf(r, bank = 0.8) {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CircleGeometry(r, 40), waterMat(3, [0.01, 0.006])); w.rotation.x = -Math.PI / 2; w.position.y = 0.05; g.add(w);
  const shore = new THREE.Mesh(new THREE.RingGeometry(r, r + bank, 40), toonTex('dirt', '#d9c08a', 2)); shore.rotation.x = -Math.PI / 2; shore.position.y = 0.04; shore.receiveShadow = true; g.add(shore);
  for (let i = 0; i < 14; i++) { const a = i * 0.45, o = part(new THREE.DodecahedronGeometry(0.22 + (i % 3) * 0.06), 0x9a948a, Math.cos(a) * (r + 0.1), 0.06, Math.sin(a) * (r + 0.1), { outline: 0 }); o.scale.y = 0.5; g.add(o); } // stones along the rim
  g.add(ripples(r));
  return g;
}
const VN = ['nha-ngoi', 'nha-tranh', 'dinh', 'truong', 'cong-lang', 'gieng', 'sap-cho-0', 'sap-cho-1', 'sap-cho-2', 'sap-cho-3', 'san-khau', 'lo-gom', 'mieu', 'cay-rom', 'chong-tre', 'xich-du', 'gac-chuong', 'hang-rao'].map((n) => 'vn/' + n);
const SIZE = {
  palm: (n) => ({ h: 6.5 * n.scale }),
  bush: (n) => ({ w: 2 * n.cam }),
  rock: (n) => ({ w: 2 * n.cam }),
};

// A house's own plot, as in the old village paintings: a brick or earth yard before the door, a
// vegetable garden in rows at the side, a banana tree and water jars, a low hedge behind.
function yard(P, kit = false) { // kit: around the walk-in house (6 x 4.4 walls on a 7 x 6.8 plinth)
  const g = new THREE.Group(), brick = (Math.abs(P.x * 7 + P.z * 3) | 0) % 2 === 0, o = kit ? 1 : 0;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 3.2), toonTex(brick ? 'stone' : 'dirt', brick ? '#c9785a' : '#d9b57c', 3)); pad.position.set(0, 0.025, 4.0 + o * 1.5); pad.receiveShadow = true; g.add(pad);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 3.6), toonTex('dirt', '#8a5a33', 2)); bed.position.set(4.1 + o * 0.6, 0.06, 0.6); bed.receiveShadow = true; g.add(bed);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) g.add(part(new THREE.SphereGeometry(0.2, 6, 5), r === 1 ? 0x7fcf4a : 0x4fae3a, 3.35 + o * 0.6 + r * 0.75, 0.2, -0.95 + k * 0.62, { outline: 0 }));
  const banana = new THREE.Group(); banana.position.set(-3.6 - o * 0.8, 0, -1.6);
  banana.add(part(new THREE.CylinderGeometry(0.12, 0.17, 2.2, 8), 0x8fa64a, 0, 1.1, 0));
  for (let i = 0; i < 6; i++) { const l = part(new THREE.BoxGeometry(0.42, 0.03, 1.7), i % 2 ? 0x5cbf3a : 0x4aa83a, Math.cos(i) * 0.6, 2.1, Math.sin(i) * 0.6, { outline: 0.04 }); l.rotation.set(-0.5, -i * 1.05, 0, 'YXZ'); banana.add(l); }
  g.add(banana);
  if (!kit) for (const x of [-1.9, -1.35]) { g.add(part(new THREE.SphereGeometry(0.34, 10, 8), 0x8a4a2a, x, 0.33, 2.55)); g.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), 0x5a2e1a, x, 0.66, 2.55, { outline: 0 })); } // chum: water jars by the door
  for (let i = 0; i < 6; i++) { const b = part(new THREE.SphereGeometry(0.55, 8, 6), i % 2 ? 0x4f9a3a : 0x5aa844, -2.6 + i * 1.05, 0.4, -3.0 - o * 1.2, { outline: 0.03 }); b.scale.y = 0.75; g.add(b); } // hedge behind
  return g;
}

function duck(x, z, rot) { // vịt: white body, yellow beak, bobbing with the water's ripples
  const d = new THREE.Group(); d.position.set(x, 0.12, z); d.rotation.y = rot;
  const body = part(new THREE.SphereGeometry(0.26, 12, 8), 0xffffff, 0, 0, 0); body.scale.set(0.8, 0.6, 1.2); d.add(body);
  d.add(part(new THREE.SphereGeometry(0.14, 10, 8), 0xffffff, 0, 0.22, 0.26));
  d.add(part(new THREE.ConeGeometry(0.06, 0.16, 6), 0xffb02e, 0, 0.2, 0.42, { outline: 0 })).children;
  d.children[d.children.length - 1].rotation.x = Math.PI / 2;
  return d;
}

// Soft hills and tree lines far away, so the view ends in country, not open sea.
function horizon(scene) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.05, r = 122 + (i % 4) * 6;
    const h = part(new THREE.SphereGeometry(1, 16, 10), i % 2 ? 0x8fbf6a : 0x7aae5c, Math.cos(a) * r, -2, Math.sin(a) * r, { outline: 0, shadow: false });
    h.scale.set(16 + (i % 5) * 5, 7 + (i % 3) * 4, 12); h.rotation.y = -a; scene.add(h);
  }
}

const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function rock() {
  const g = new THREE.Group();
  const r = part(new THREE.DodecahedronGeometry(0.6), 0xa8a29a, 0, 0.3, 0); r.scale.set(1.3, 0.7, 1); g.add(r);
  return g;
}

function flowers(scene, free, rnd) {
  const geo = new THREE.SphereGeometry(0.12, 6, 4), cols = [0xff6b8a, 0xffd54a, 0xffffff, 0xc77dff];
  const m = new THREE.InstancedMesh(geo, toon(0xffffff), 900), m4 = new THREE.Matrix4(), col = new THREE.Color();
  let k = 0;
  while (k < 900) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * RADIUS, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z)) continue;
    m4.setPosition(x, 0.12, z); m.setMatrixAt(k, m4); m.setColorAt(k, col.setHex(cols[k % 4])); k++;
  }
  scene.add(m);
  const tuftGeo = new THREE.ConeGeometry(0.1, 0.45, 4), tufts = new THREE.InstancedMesh(tuftGeo, toon(0x5cb83c), 1500);
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * RADIUS;
    m4.makeRotationZ((rnd() - 0.5) * 0.5).setPosition(Math.cos(a) * r, 0.2, Math.sin(a) * r); tufts.setMatrixAt(i, m4);
  }
  scene.add(tufts);
}

const wood = '#b7793f';
const PROP = {
  swing: () => new THREE.Group(), bell: () => new THREE.Group(), chong: () => new THREE.Group(), fence: () => new THREE.Group(),
  gate() {
    const g = new THREE.Group();
    for (const x of [-2.6, 2.6]) { g.add(tpart(new THREE.BoxGeometry(0.8, 4.4, 0.8), 'plaster', '#f0e2c0', x, 2.2, 0)); g.add(part(new THREE.ConeGeometry(0.5, 0.6, 4), 0xc0392b, x, 4.7, 0)); }
    g.add(tpart(new THREE.BoxGeometry(6.4, 0.6, 1.1), 'tiles', '#c4522f', 0, 4.8, 0));
    g.add(signBoard('LÀNG TA', 3.8, 0, 3.7, 0));
    return g;
  },
  sign(P) { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), 0x7a4b1f, 0, 1.3, 0)); g.add(signBoard(P.text, 3.2, 0, 2.4, 0)); return g; },
  dinh: () => dinh(),
  yard(P) { const m = new THREE.Mesh(new THREE.CircleGeometry(P.size, 40), toonTex('stone', '#e9d6a8', 8)); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.receiveShadow = true; return m; },
  'caro-table'() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(1.5, 0.12, 1.1), 'planks', wood, 0, 0.62, 0));
    for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), 0x7a4b1f, x, 0.3, z));
    g.add(part(new THREE.BoxGeometry(1.1, 0.02, 0.8), 0xfff6dc, 0, 0.69, 0, { outline: 0 }));
    for (let i = 0; i < 6; i++) g.add(part(new THREE.SphereGeometry(0.05, 6, 4), i % 2 ? 0x2f80ed : 0xeb4b3d, -0.3 + i * 0.12, 0.72, (i % 3) * 0.1 - 0.1, { outline: 0 }));
    return g;
  },
  bench() { const g = new THREE.Group(); g.add(tpart(new THREE.BoxGeometry(1.8, 0.1, 0.5), 'planks', wood, 0, 0.5, 0)); for (const x of [-0.75, 0.75]) g.add(part(new THREE.BoxGeometry(0.1, 0.5, 0.45), 0x7a4b1f, x, 0.25, 0)); return g; },
  banyan: () => banyan(),
  'oaq-board'() { const g = new THREE.Group(); g.add(tpart(new THREE.BoxGeometry(1.8, 0.1, 0.7), 'planks', wood, 0, 0.1, 0)); for (let i = 0; i < 5; i++) for (const z of [-0.15, 0.15]) g.add(part(new THREE.SphereGeometry(0.05, 6, 4), 0x777777, -0.6 + i * 0.3, 0.18, z, { outline: 0 })); return g; },
  loa() { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.1, 0.12, 6, 8), 0x8a8a8a, 0, 3, 0)); for (const r of [0.6, -0.6]) { const h = part(new THREE.ConeGeometry(0.35, 0.8, 12, 1, true), 0xdddddd, r * 0.5, 5.8, 0); h.rotation.z = r * 2.2; g.add(h); } return g; },
  well() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16), 'stone', '#b8b0a0', 0, 0.45, 0));
    const w = part(new THREE.CircleGeometry(0.95, 16), 0x2f6f9e, 0, 0.92, 0, { outline: 0 }); w.rotation.x = -Math.PI / 2; g.add(w);
    for (const x of [-1, 1]) g.add(part(new THREE.BoxGeometry(0.12, 2.2, 0.12), 0x7a4b1f, x, 1.1, 0));
    g.add(tpart(new THREE.ConeGeometry(1.5, 0.8, 4), 'thatch', '#c9a04a', 0, 2.5, 0));
    return g;
  },
  stove() { const g = new THREE.Group(); for (const x of [-0.3, 0.3]) g.add(tpart(new THREE.BoxGeometry(0.2, 0.4, 0.5), 'stone', '#a89f90', x, 0.2, 0)); return g; },
  school() {
    const g = house({ wall: 0xfff3c4, roof: 0xd9534f }); g.scale.set(2, 1.2, 1.5);
    const s = signBoard('TRƯỜNG LÀNG', 3, 0, 3, 2.4); s.scale.set(0.5, 0.85, 0.67); g.add(s);
    return g;
  },
  flag() { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 6, 6), 0xdddddd, 0, 3, 0)); const f = part(new THREE.BoxGeometry(1.4, 0.9, 0.03), 0xda251d, 0.72, 5.4, 0, { outline: 0 }); g.add(f); const st = part(new THREE.OctahedronGeometry(0.2, 0), 0xffde00, 0.72, 5.4, 0.03, { outline: 0 }); st.scale.z = 0.1; g.add(st); return g; },
  chua() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(7, 0.5, 6), 'stone', '#c8bca0', 0, 0.25, 0));
    for (let i = 0; i < 3; i++) {
      g.add(tpart(new THREE.BoxGeometry(5 - i * 1.4, 1.6, 4 - i * 1.1), 'plaster', '#fff0c8', 0, 1.3 + i * 2, 0));
      const r = tpart(new THREE.ConeGeometry(4.2 - i * 1.2, 1.1, 4), 'tiles', '#c4522f', 0, 2.5 + i * 2, 0, { repeat: 2 }); r.rotation.y = Math.PI / 4; r.scale.z = 0.85; g.add(r);
    }
    g.add(part(new THREE.SphereGeometry(0.3, 10, 8), 0xffd54a, 0, 7.3, 0));
    return g;
  },
  pond() {
    const g = pondOf(5.5);
    for (const [x, z, r] of [[-2.2, 1.4, 0.5], [-1.4, 2.4, 1.3], [2.6, -1.8, 2.8]]) g.add(duck(x, z, r));
    for (let i = 0; i < 8; i++) { const a = i * 0.8, r = 1.5 + (i % 3); g.add(part(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 12), 0x4fbf55, Math.cos(a) * r, 0.08, Math.sin(a) * r, { outline: 0 })); if (i % 2) g.add(part(new THREE.ConeGeometry(0.18, 0.35, 6), 0xff8fb1, Math.cos(a) * r, 0.3, Math.sin(a) * r)); }
    return g;
  },
  bridge() {
    const g = new THREE.Group(), w = RIVER.x1 - RIVER.x0 + 3;
    g.add(tpart(new THREE.BoxGeometry(w, 0.25, RIVER.bridge * 2), 'planks', wood, 0, 0.35, 0));
    for (const z of [-RIVER.bridge, RIVER.bridge]) { g.add(part(new THREE.BoxGeometry(w, 0.08, 0.08), 0x8cc63f, 0, 1.1, z)); for (let i = 0; i < 5; i++) g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), 0x8cc63f, -w / 2 + i * (w / 4), 0.7, z)); }
    return g;
  },
  river: () => null,
  terrace: () => new THREE.Group(), // rice terraces: only the Polygon World model
  field(P) { // paddies between earth dikes (bờ ruộng), ripe gold to the north, young green to the south, a canal on the west
    const g = new THREE.Group(), dike = 0x9b7a4a, rows = Math.round(P.d / 6.5), step = P.d / rows;
    const water = new THREE.Mesh(new THREE.BoxGeometry(P.w, 0.06, P.d), toon(0x8fd0bf)); water.position.y = 0.02; g.add(water);
    for (const x of [-P.w / 2, P.w / 2]) g.add(part(new THREE.BoxGeometry(0.6, 0.3, P.d), dike, x, 0.15, 0, { outline: 0 }));
    for (let i = 0; i <= rows; i++) g.add(part(new THREE.BoxGeometry(P.w, 0.26, 0.5), dike, 0, 0.13, -P.d / 2 + i * step, { outline: 0 }));
    g.add(part(new THREE.BoxGeometry(0.45, 0.24, P.d), dike, 0, 0.12, 0, { outline: 0 }));
    const m4 = new THREE.Matrix4(), geo = new THREE.ConeGeometry(0.16, 0.65, 5);
    const crops = [toon(0xe8c547), toon(0x9ad94a)].map((mat) => new THREE.InstancedMesh(geo, mat, Math.ceil(P.w / 0.9) * Math.ceil(P.d / 1.0)));
    const used = [0, 0];
    for (let x = -P.w / 2 + 0.6; x < P.w / 2 - 0.4; x += 0.9) for (let z = -P.d / 2 + 0.5; z < P.d / 2; z += 1) {
      const fromDike = Math.abs(((z + P.d / 2) % step) - 0), nearDike = fromDike < 0.6 || step - fromDike < 0.6 || Math.abs(x) < 0.5;
      if (nearDike) continue;
      const k = z < 0 ? 0 : 1; m4.setPosition(x, 0.33, z); crops[k].setMatrixAt(used[k]++, m4);
    }
    crops.forEach((c, k) => { c.count = used[k]; c.castShadow = true; g.add(c); });
    // irrigation canal with banks, and a plank bridge where the path crosses it
    const cx = -P.w / 2 - 1.8, canal = new THREE.Mesh(new THREE.PlaneGeometry(1.8, P.d + 2), waterMat(1, [0, -0.15]));
    canal.material.map.repeat.set(1, 12); canal.rotation.x = -Math.PI / 2; canal.position.set(cx, 0.05, 0); g.add(canal);
    for (const dx of [-1.15, 1.15]) { const bank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, P.d + 2), toonTex('dirt', '#c9ab72', 4)); bank.position.set(cx + dx, 0.05, 0); bank.receiveShadow = true; g.add(bank); }
    g.add(tpart(new THREE.BoxGeometry(2.8, 0.14, 1.4), 'planks', '#a36f3c', cx, 0.24, 0));
    return g;
  },
  stall() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(2.4, 0.9, 1.2), 'planks', wood, 0, 0.45, 0));
    for (const x of [-1.1, 1.1]) g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), 0x7a4b1f, x, 1.2, -0.55));
    const aw = tpart(new THREE.BoxGeometry(2.8, 0.08, 1.8), 'stripes', '#eb4b3d', 0, 2.3, 0); aw.rotation.x = 0.25; g.add(aw);
    const goods = [0xff8c1a, 0x3fae4f, 0xffd54a, 0xeb4b3d, 0x8e5aa8];
    for (let i = 0; i < 8; i++) g.add(part(new THREE.SphereGeometry(0.13, 8, 6), goods[i % 5], -0.9 + (i % 4) * 0.6, 1.0, i < 4 ? -0.2 : 0.25));
    return g;
  },
  house(P) {
    const g = house({ roof: P.roof === 'thatch' ? 0xc9a04a : 0xc4522f, thatch: P.roof === 'thatch' });
    g.add(yard(P));
    if (P.rent) { g.add(signBoard('CHO THUÊ · 20 XU', 3.4, 0, 2.2, 4.6)); g.add(part(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), 0x7a4b1f, 0, 1.1, 4.5)); }
    return g;
  },
  'build-plot'() { // fenced bare land; scaffolding while building; your house when done (see setHome)
    const g = new THREE.Group();
    const soil = part(new THREE.BoxGeometry(6, 0.1, 5), 0xa77b4f, 0, 0.05, 0, { outline: 0 }); soil.receiveShadow = true; g.add(soil);
    for (const [x, z, w, d] of [[0, -2.6, 6.2, 0.12], [-3.1, 0, 0.12, 5.2], [3.1, 0, 0.12, 5.2]]) g.add(part(new THREE.BoxGeometry(w, 0.5, d), 0x9b6b3d, x, 0.4, z, { outline: 0.02 }));
    const sign = signBoard('ĐẤT XÂY NHÀ · 60 XU', 3.6, 0, 2.2, 4.2); g.add(sign); g.add(part(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), 0x7a4b1f, 0, 1.1, 4.1));
    const scaffold = new THREE.Group();
    for (const [x, z] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]]) scaffold.add(part(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), 0xc9a04a, x, 1.8, z, { outline: 0.02 }));
    for (const y of [1.2, 2.4, 3.4]) scaffold.add(part(new THREE.BoxGeometry(5, 0.08, 0.08), 0xc9a04a, 0, y, 2, { outline: 0 }));
    const built = house({ roof: 0x2f80ed, wall: '#ffe7b8' });
    scaffold.visible = built.visible = false;
    g.add(scaffold, built); g.userData.home = { scaffold, built, sign };
    return g;
  },
  haystack: () => haystack(),
  'fruit-tree'() {
    const g = new THREE.Group();
    g.add(part(new THREE.CylinderGeometry(0.22, 0.3, 2, 8), 0x7a5230, 0, 1, 0));
    g.add(part(new THREE.SphereGeometry(1.6, 14, 10), 0x4fbf55, 0, 2.8, 0));
    for (let i = 0; i < 7; i++) g.add(part(new THREE.SphereGeometry(0.16, 8, 6), 0xff8c1a, Math.cos(i) * 1.3, 2.4 + (i % 3) * 0.5, Math.sin(i) * 1.3));
    return g;
  },
  kiln() { const g = new THREE.Group(); const k = tpart(new THREE.SphereGeometry(1.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'stone', '#b5652e', 0, 0, 0); g.add(k); g.add(part(new THREE.CylinderGeometry(0.3, 0.35, 1.6, 10), 0x8a4a2a, 0.9, 2, 0)); g.add(part(new THREE.CircleGeometry(0.6, 12), 0x222222, 0, 0.6, 1.75, { outline: 0 })); return g; },
  pots() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = part(new THREE.SphereGeometry(0.28 + (i % 2) * 0.08, 12, 10), [0xc4703a, 0x2f6f9e, 0xd9c39a][i % 3], (i % 3) * 0.6 - 0.6, 0.3, Math.floor(i / 3) * 0.6); p.scale.y = 1.3; g.add(p); } g.add(part(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 14), 0x7a4b1f, 1.2, 0.5, 0)); return g; },
  stage() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(6, 0.5, 4), 'planks', wood, 0, 0.25, 0));
    for (const x of [-2.8, 2.8]) for (const z of [-1.8, 1.8]) g.add(part(new THREE.CylinderGeometry(0.12, 0.12, 3, 8), 0xb5302a, x, 1.75, z));
    const r = tpart(new THREE.ConeGeometry(4.4, 1.4, 4), 'tiles', '#c4522f', 0, 3.9, 0, { repeat: 2 }); r.rotation.y = Math.PI / 4; r.scale.z = 0.7; g.add(r);
    g.add(signBoard('QUAN HỌ', 2.4, 0, 2.9, 2));
    return g;
  },
  calligraphy() {
    const g = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(2.4, 0.04, 1.4), 0xd94b3d, 0, 0.03, 0, { outline: 0 }));
    g.add(tpart(new THREE.BoxGeometry(1.2, 0.3, 0.6), 'planks', wood, 0, 0.15, 0));
    for (let i = 0; i < 3; i++) g.add(signBoard(['Phúc', 'Lộc', 'Nhẫn'][i], 0.7, -1 + i, 1.1, -0.9, 1.3, '#fff3c4', '#1d1d1d'));
    return g;
  },
  'code-stall'() {
    const g = new THREE.Group();
    g.add(tpart(new THREE.BoxGeometry(1.6, 0.1, 0.9), 'planks', '#8cc63f', 0, 0.75, 0));
    for (const x of [-0.7, 0.7]) g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6), 0x6a9a2a, x, 0.37, 0));
    g.add(part(new THREE.BoxGeometry(0.7, 0.55, 0.5), 0xe8e0c8, 0, 1.12, -0.1));
    g.add(signBoard('> chạy test… OK', 0.6, 0, 1.15, 0.16, 0.42, '#123d1a', '#7dff8a'));
    g.add(signBoard('CODE TRUYỀN THỐNG', 2.6, 0, 2.2, -0.6));
    return g;
  },
  'hat-rack'() { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const h = tpart(new THREE.ConeGeometry(0.45, 0.28, 20), 'straw', '#f3d27a', -1 + (i % 3) * 1, 0.6 + Math.floor(i / 3) * 0.6, 0); h.rotation.x = -0.8; g.add(h); } g.add(part(new THREE.BoxGeometry(3, 0.08, 0.08), 0x7a4b1f, 0, 1.2, -0.2)); return g; },
  'painting-stall'() { const g = new THREE.Group(); const cols = ['#eb4b3d', '#3fae4f', '#ffd54a']; for (let i = 0; i < 3; i++) g.add(signBoard(['Gà', 'Lợn', 'Chuột'][i], 0.8, -1 + i, 1.2, 0, 1.1, cols[i], '#1d1d1d')); g.add(part(new THREE.BoxGeometry(3, 0.08, 0.08), 0x7a4b1f, 0, 1.85, 0)); return g; },
  mieu() { const g = new THREE.Group(); g.add(tpart(new THREE.BoxGeometry(3, 2, 2.4), 'plaster', '#fff0c8', 0, 1, 0)); const r = tpart(new THREE.ConeGeometry(2.6, 1.2, 4), 'tiles', '#c4522f', 0, 2.6, 0); r.rotation.y = Math.PI / 4; g.add(r); return g; },
  boat() { const g = new THREE.Group(); const b = tpart(new THREE.SphereGeometry(1.6, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'planks', '#2f6f9e', 0, 0.6, 0); b.scale.set(0.6, 0.5, 1.6); g.add(b); g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), 0x7a4b1f, 0, 1.6, 0)); return g; },
};

// A painted wooden sign with text (canvas texture), facing +z.
function signBoard(text, w, x, y, z, h = w * 0.25, bg = '#fff3c4', fg = '#7a1d16') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = cv.height * 0.6; c.font = `bold ${size}px system-ui, sans-serif`;
  while (c.measureText(text).width > cv.width * 0.9) { size *= 0.9; c.font = `bold ${size}px system-ui, sans-serif`; }
  c.fillText(text, cv.width / 2, cv.height / 2 + 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(w + 0.15, h + 0.15, 0.12), 0x7a4b1f, 0, 0, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.z = 0.07; g.add(face);
  const back = face.clone(); back.position.z = -0.07; back.rotation.y = Math.PI; g.add(back);
  g.position.set(x, y, z);
  return g;
}

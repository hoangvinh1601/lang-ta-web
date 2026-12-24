// The villages as the first screen: Làng Ta with its sân đình, the craft road across the river,
// Làng Bên, Xóm Chài. Villagers loop through their daily work. Built from PROPS so collisions match.
import { THREE, part, createStage, giveBack, aim, clear, bicycle } from './models.js';
import { model, gather, piece, Batch, WIND } from './kit.js';
import { buildWorld, buildRoom } from './world3d.js';
import { sound } from '../ui/sound.js';
import { chibi, animateChibi, inHand, buffalo, dog, animateBuffalo, tickHerd } from './people.js';
import { ACTS, TUFT, pose, pace as along } from '../game/acts.js';
import { hold } from './tools3d.js';
import { NPCS, PROPS, settle as build, furnish, groundY, groundLie, npcPos, activity, isMoving, SPOTS, TALK_RANGE } from '../game/village.js';
import { follow, openWalls, VIEW, raise } from '../game/camera.js';
import { newDoor, stepDoor, facing } from '../game/door.js';
import { CROPS, placed } from '../game/life.js';

const DARK = new THREE.Color(0x2b1d13);

export function createVillageView(place) {
  const stage = createStage(place, { shadowSpan: 30, warm: true, still: true });
  const { scene, camera } = stage; camera.fov = VIEW.fov; camera.near = 0.2;
  Object.defineProperty(perf, 'scene', { value: scene, configurable: true }); // for the debug console, not saved
  const npcs = new Map();
  for (const n of NPCS) {
    const g = new THREE.Group(), c = chibi({ ...n.look, ring: null });
    g.add(c); g.userData = { body: c, anim: extras(n, g, c) };
    scene.add(g); npcs.set(n.id, g);
  }
  let player = chibi({ outfit: 'ba-ba', shirt: 0xeb4b3d, hat: 'la', ring: 0xffd54a });
  scene.add(player);
  function setAvatar(av) { const old = player; scene.remove(old); opened.then(() => giveBack(old)); player = chibi({ ...av, ring: 0xffd54a }); scene.add(player); }
  const view = { yaw: Math.PI, firstPerson: false };
  const mount = buffalo(); mount.visible = false; scene.add(mount); // the buffalo you ride
  let targets = []; const gems = new THREE.Group(), gem = part(new THREE.OctahedronGeometry(0.6), 0xffb300); scene.add(gems); // over where you are sent (village-jobs.js)
  function setTargets(list) { targets = list; while (gems.children.length < list.length) gems.add(gem.clone()); gems.children.forEach((g, i) => { g.visible = i < list.length; g.scale.setScalar(list[i]?.size || 1); }); }
  let home = 'none'; // 'none' | 'building' | 'built' for the build plot
  function setHome(state) { if (state !== home) stage.redoShadows(); home = state; for (const k in live.home) live.home[k].visible = k === state; if (state === 'built') { const P = PROPS.find((p) => p.kind === 'build-plot'); if (P) { build(P); raise(P); } } }
  let mine = null; // your own house, with what you put in it: { P, decor }
  const rented = () => { for (const k in live.rent) live.rent[k].visible = (k === 'yours') === !!mine?.P.rent; }; // what the board in front of the house to let says
  function setDecor(P, decor) { mine = P && { P, decor: placed(decor) }; if (P) furnish(P, mine.decor); rented(); if (!rooms.has(P)) return; const old = rooms.get(P); rooms.delete(P); giveBack(old); if (room !== old) return; rooms.set(P, room = buildRoom(P, mine.decor)); scene.add(room); }
  const cam = { yaw: Math.PI, face: 0 }, eye = {}; // what the screen shows, eased towards view and the player
  const ray = new THREE.Raycaster(), v = new THREE.Vector3();
  // Nothing is drawn until the village stands in its final form: a few big meshes, their shaders compiled in the background.
  let open = false, plots = new Map(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const opened = (async () => {
    Object.assign(live, buildWorld(scene)); setHome(home); rented(); plots = buildSpots(scene);
    await Promise.race([stage.renderer.compileAsync(scene, camera), wait(20000)]);
    stage.warmShadows();
    globalThis.langtaGuard?.settle(3); open = globalThis.langtaOpen = true; // tests measure play from here
  })();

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

  let feet = 0, now = 0; const UP = new THREE.Vector3(0, 1, 0), slope = new THREE.Vector3();
  // A house is always a closed house; its room is a place of its own (game/door.js). In the dark blink on the threshold the
  // whole village is put away and the room stands there alone, or the other way round.
  const door = newDoor(), rooms = new Map(); let room = null, outside = [], sky = null;
  function goThrough(P, left) { sound('door', 0.25); if (!view.firstPerson) view.yaw = cam.yaw = facing(P || left); put(P); }
  function put(P) {
    if (room) { room.visible = false; for (const o of outside) o.visible = true; scene.background = sky; room = null; }
    if (P) {
      if (!rooms.has(P)) { rooms.set(P, buildRoom(P, P === mine?.P ? mine.decor : null)); scene.add(rooms.get(P)); }
      outside = scene.children.filter((o) => o.visible && !o.isLight && o !== player && o !== rooms.get(P)); for (const o of outside) o.visible = false;
      sky = scene.background; scene.background = DARK; room = rooms.get(P); room.visible = true;
    }
    stage.indoors(!!P);
  }
  // What you do at a place (game/acts.js): your body goes where the act has it, with what it holds in your hands.
  let doing = null, tools = [], tufts = null; const held = new Map();
  function act(s, dt) {
    const a = s.act; if (a !== doing) {
      for (const o of tools) o.removeFromParent(); tools = []; if (tufts) tufts.visible = false; doing = a;
      const kind = a && ACTS[a.kind].hold; if (kind) {
        if (!held.has(kind)) held.set(kind, hold(kind));
        for (const [k, o] of Object.entries(held.get(kind))) { tools.push(o); if (k === 'body') player.add(o); else inHand(player.userData[k], o); }
      }
      if (a?.kind === 'transplant') { if (tufts) { tufts.removeFromParent(); tufts.geometry.dispose(); } const all = new Batch(Infinity); for (let k = 0; k < 9; k++) for (const w of [-0.3, 0.3]) { const q = pose(a.kind, a.at, k * TUFT), f = Math.sin(q.face), c = Math.cos(q.face); all.add(model('lua-non'), new THREE.Matrix4().makeScale(0.7, 0.7, 0.7).setPosition(q.x + f * 0.75 + c * w, 0, q.z + c * 0.75 - f * w)); } scene.add(tufts = all.build()[0]); }
    }
    if (!a) return;
    const q = pose(a.kind, a.at, a.t), dx = q.x - s.player.x, dz = q.z - s.player.z, far = Math.hypot(dx, dz), k = Math.min(1, Math.max(3, ACTS[a.kind].speed || 0) * dt / (far || 1)); // the first step over to it is walked, not jumped
    s.player.x += dx * k; s.player.z += dz * k; s.player.face = q.face; s.lift = q.up;
    if (tufts?.visible) tufts.geometry.setDrawRange(0, Math.floor(a.t / TUFT) * 2 * tufts.geometry.index.count / 18);
    if (a.kind === 'transplant') tufts.visible = true;
  }
  // the swing, the bell and the garden gate move; a seated player rides the swing
  function use(s, dt) {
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
  // everyone at their daily work, as seen from (x, z)
  function folk(t, x, z) {
    now = t;
    for (const n of NPCS) {
      const g = npcs.get(n.id), q = npcPos(n, t), moving = isMoving(n, t), busy = activity(n, t).busy;
      // only draw villagers near the player: the map is large
      g.visible = Math.hypot(q.x - x, q.z - z) < [22, 26, 40, 46][stage.level()];
      if (!g.visible) continue;
      g.position.set(q.x, groundY(q.x, q.z), q.z);
      const near = !busy && Math.hypot(x - q.x, z - q.z) < 6;
      g.rotation.y = moving ? q.face : near ? Math.atan2(x - q.x, z - q.z) : q.face;
      animateChibi(g.userData.body, t, false, npcMove(n, moving, busy), moving ? n.move.speed || 1 : 0);
      g.userData.anim?.(t, busy);
    }
  }
  function draw(s, dt, covered = false) { // covered: a menu is over the village, drawn a few times a second only
    const t = s.t, left = door.room, pace = s.act ? along(s.act.kind, s.act.at, s.act.t) : s.moving && !s.seat ? s.vel : undefined;
    if (!s.intro && open && stepDoor(door, s.player, pace || { x: 0, z: 0 }, dt)) goThrough(door.room, left);
    if (!room) folk(t, s.player.x, s.player.z);
    for (const p of plots.values()) if (p.mark) { p.mark.rotation.y = t * 2; p.mark.position.y = 1.4 + Math.sin(t * 3) * 0.12; }
    cam.face += angleDiff(s.player.face, cam.face) * Math.min(1, dt * 12); // turn smoothly
    // swimming sits low in the water, riding sits on the buffalo, climbing lifts you up the trunk
    use(s, dt); act(s, dt);
    const floor = groundY(s.player.x, s.player.z); feet += (floor - feet) * Math.min(1, dt * 10); // step up onto a plinth, not a jump
    const y = s.player.swim ? -0.95 + Math.sin(t * 4) * 0.06 : s.player.ride ? 0.95 : s.player.wade ? -0.45 : s.seatY ?? (s.lift || 0) + feet;
    if (s.seat?.face != null) cam.face = s.seat.face;
    player.position.set(s.player.x, y, s.player.z); player.rotation.y = cam.face;
    const mark = player.userData.mark, lie = groundLie(s.player.x, s.player.z), up = Math.max(0, y); mark.visible = !s.player.swim && !s.lift; mark.position.y = s.seat || s.lift || s.player.ride || s.player.wade ? 0 : (lie.y - up) / player.scale.y;
    mark.quaternion.setFromUnitVectors(UP, slope.set(-lie.dx, 1, -lie.dz).normalize().applyAxisAngle(UP, -cam.face));
    animateChibi(player, t, s.moving && !s.seat, s.act ? ACTS[s.act.kind].clip : s.player.ride || s.seat ? 'sit' : null, s.speed || 0);
    const team = s.act?.kind === 'plough' && pose('plough', s.act.at, s.act.t + AHEAD / ACTS.plough.speed); // the buffalo at the plough is further along the same furrow
    mount.visible = (!!s.player.ride || !!team) && !room; if (team) { mount.position.set(team.x, 0, team.z); mount.rotation.y = team.face; } else { mount.position.set(s.player.x, 0, s.player.z); mount.rotation.y = cam.face; }
    animateBuffalo(mount, s.moving || !!team); tickHerd(t);
    targets.forEach((m, i) => { const q = m.who ? npcPos(m.who, t) : m, g = gems.children[i]; g.visible = Math.hypot(q.x - s.player.x, q.z - s.player.z) > TALK_RANGE; g.position.set(q.x, m.y + Math.sin(t * 3) * 0.15, q.z); g.rotation.y = t * 2; });
    if (s.intro) {
      const a = t * 0.1;
      camera.position.set(Math.cos(a) * 46, 26, 10 + Math.sin(a) * 46);
      camera.lookAt(0, 0, 4);
      stage.follow(0, 4, dt); show(Math.cos(a) * 37, 10 + Math.sin(a) * 37); // plants are as fine as if you walked where the eye is, it being some 9 m behind you as ever
    } else {
      const was = cam.yaw; cam.yaw += angleDiff(view.yaw, cam.yaw) * Math.min(1, dt * 12); // drag turns ease in
      cam.held = Math.abs(angleDiff(cam.yaw, was)) > 2e-3 ? 0 : (cam.held ?? 9) + dt; if (!cam.held && Math.abs(eye.off) > 0.01) settle();
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), p = player.position;
      player.visible = !view.firstPerson;
      if (view.firstPerson) {
        camera.position.set(p.x + fx * 0.3, p.y + 1.6, p.z + fz * 0.3); camera.lookAt(p.x + fx * 6, p.y + 1.35, p.z + fz * 6); show(p.x, p.z);
      } else {
        const sh = cam.shake > 0 ? (cam.shake -= dt, Math.sin(t * 60) * cam.shake * 0.6) : 0;
        follow(eye, { x: p.x, y: Math.max(0, p.y), z: p.z }, cam.yaw, dt, { vel: pace, held: cam.held, room: door.room, wide: camera.aspect, cast: s.act && ACTS[s.act.kind].cast?.map((id) => npcs.get(id).position) }); // p.y: on a buffalo, up a tree
        show(p.x, p.z); player.visible = !eye.close;
        camera.position.set(eye.x + sh, eye.y, eye.z); camera.lookAt(eye.tx, eye.ty, eye.tz);
      }
      stage.follow(p.x + fx * 8, p.z + fz * 8, dt); // shadows where you look, not behind the camera
    }
    WIND.value = t;
    if (!open) return; // still building: the page shows its own sky and the title card
    stage.render();
    const inf = stage.renderer.info;
    if (covered) return;
    perf.fps += ((dt > 0 ? 1 / dt : 60) - perf.fps) * 0.05; // what the frame cost, for tests and the debug line
    Object.assign(perf, { calls: inf.render.calls, tris: inf.render.triangles, geos: inf.memory.geometries, pr: stage.renderer.getPixelRatio(), objects: scene.children.length });
  }

  // Plants far off are drawn light, small ones not at all. In a room, the walls between you and the camera are left out, whole.
  function show(x, z) {
    if (room) { const w = view.firstPerson ? [] : openWalls(eye); room.userData.walls.forEach((o, i) => { o.visible = !w[i]; }); return; }
    const full = [0, 3, 16, 24][stage.level()], mid = [8, 12, 26, 34][stage.level()], gap = (m) => { const b = m.geometry.boundingSphere; return Math.hypot(b.center.x - x, b.center.z - z) - b.radius; };
    for (const { m, cells } of live.tall) { m.visible = gap(m) > mid - (m.visible ? 2 : 0); for (const [f, light] of cells) { light.visible = !m.visible; f.visible = light.visible && gap(f) < full - (f.visible ? 0 : 2); } }
    const far = [18, 24, 38, 44][stage.level()]; for (const m of live.small) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - x, b.center.z - z) - b.radius < far; }
  }

  // A game played out here, at (x, z): what it puts in `scene` stands on the ground round that spot, and the village goes on
  // about it without you. Nobody
  // stands between you and the game. The rest is what a stage of its own has (models.js), so a game never knows the difference.
  function lend(where, [x, z]) {
    const here = new THREE.Group(), eye = new THREE.PerspectiveCamera(50, 1, 0.1, 170), inside = door.room; let t = now;
    here.position.set(x, 0, z); here.add(eye); if (inside) put(null); scene.add(here); stage.hang(where); stage.redoShadows();
    const yours = [player, mount, gems, ...[...plots.values()].map((p) => p.mark).filter(Boolean)]; for (const o of yours) o.visible = false;
    return {
      scene: here, camera: eye, aim: (...a) => aim(eye, ...a), clear: (...sides) => clear(eye, ...size, ...sides),
      follow(_x, _z, dt) { WIND.value = t += dt; folk(t, x, z); eye.getWorldPosition(v); const free = v.distanceTo(here.position) - 1; for (const g of npcs.values()) if (v.distanceTo(g.position) < free) g.visible = false; tickHerd(t); show(x, z); stage.follow(x, z, dt); },
      render: () => stage.render(eye), resize(w, h) { eye.aspect = w / h; eye.updateProjectionMatrix(); resize(w, h); },
      dispose() { giveBack(here); for (const o of yours) o.visible = true; if (inside) put(inside); stage.hang(); stage.redoShadows(); },
    };
  }

  const size = [1, 1], resize = (w, h) => { size[0] = w; size[1] = h; stage.resize(w, h); };
  function screenPos(x, y, z) {
    if (room && Math.hypot(x - player.position.x, z - player.position.z) > 0.5) return { x: 0, y: 0, visible: false }; // the village is not there
    v.set(x, y, z).project(camera);
    return { x: (v.x + 1) / 2 * size[0], y: (1 - v.y) / 2 * size[1], visible: v.z < 1 && Math.abs(v.x) < 1.1 };
  }

  function pickNpc(clientX, clientY) {
    const r = place.getBoundingClientRect();
    ray.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: -((clientY - r.top) / r.height) * 2 + 1 }, camera);
    const hit = ray.intersectObjects([...npcs.values()].filter((g) => g.visible), true)[0];
    for (let o = hit?.object; o; o = o.parent) for (const [id, g] of npcs) if (o === g) return id;
    return null;
  }

  // The angle the camera found by itself becomes yours: when you set off, or take the view in hand, nothing jumps.
  function settle() { const o = eye.off || 0; view.yaw += o; cam.yaw += o; if (eye.last !== undefined) { eye.last += o; eye.off = eye.offV = 0; eye.aim = [0, eye.aim[1], eye.aim[2]]; } }

  return { opened, settle, draw, lend, resize, dispose: stage.dispose, view, door, screenPos, pickNpc, setAvatar, updatePlots, setTargets, gems, setHome, setDecor, shake: (k) => { cam.shake = k; } };
}

const AHEAD = 3.7; // the buffalo's middle, this far before the hands on the plough
// Props that belong to a villager's activity. The returned function animates them; busy = working now.
export function extras(n, g, c) {
  const { arms } = c.userData;
  if (n.buffalo) {
    const b = buffalo(); b.position.z = AHEAD; g.add(b, hold('plough').body);
    return (t, busy) => animateBuffalo(b, busy);
  }
  if (n.jump) {
    const holders = [-1.7, 1.7].map((x) => { const h = chibi({ outfit: 'ba-lo', shirt: x < 0 ? 0x2f80ed : 0xffb02e, hat: 'none', scale: 0.85 }); h.position.x = x; h.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(h); return h; });
    const rope = part(new THREE.TorusGeometry(1.55, 0.03, 6, 28, Math.PI), 0xffffff, 0, 0.9, 0);
    g.add(rope);
    return (t, busy) => {
      rope.rotation.x = busy ? t * 6 : Math.PI; // rests on the ground during the break
      rope.position.y = busy ? 0.9 : 0.05;
      c.position.y = busy ? Math.max(0, Math.sin(t * 6)) * 0.55 : 0;
      for (const h of holders) { animateChibi(h, t, false); h.userData.arms[1].rotation.x = busy ? Math.sin(t * 6) * 0.8 : 0; }
    };
  }
  if (n.paper) {
    const paper = part(new THREE.BoxGeometry(0.7, 0.5, 0.02), 0xf5f0e0, 0, 1.15, 0.55);
    g.add(paper); c.position.y = 0.25; // sits on the bench
    return (t, busy) => { paper.position.y = busy ? 1.15 : 0.7; paper.rotation.x = busy ? 0 : -1.2; arms[0].rotation.x = arms[1].rotation.x = busy ? -1.2 : 0; };
  }
  if (n.cooking) {
    const pot = part(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, Math.PI / 2.6, Math.PI / 1.6), 0x333333, 0, 0.75, 1.3); g.add(pot);
    const fire = part(new THREE.ConeGeometry(0.22, 0.5, 8), 0xff8c1a, 0, 0.35, 1.3); g.add(fire);
    const smoke = [0, 1, 2].map((k) => { const m = part(new THREE.SphereGeometry(0.18, 8, 6), 0xeeeeee, 0, 1.2 + k * 0.4, 1.3, { shadow: false }); g.add(m); return m; });
    return (t, busy) => {
      fire.visible = busy; fire.scale.y = 1 + Math.sin(t * 15) * 0.2;
      smoke.forEach((m, k) => { m.visible = busy; m.position.y = 1.1 + ((t * 0.6 + k / 3) % 1) * 1.6; m.scale.setScalar(0.6 + ((t * 0.6 + k / 3) % 1)); });
      arms[1].rotation.x = busy ? -1 + Math.sin(t * 5) * 0.3 : 0;
    };
  }
  if (n.kite) {
    const kite = part(new THREE.OctahedronGeometry(0.8), 0xeb4b3d, 3, 10, 4); kite.scale.set(1, 1.3, 0.15);
    kite.add(part(new THREE.BoxGeometry(0.1, 1.8, 0.05), 0xffd54a, 0, -1.6, 0));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x555555 }));
    g.add(kite, line);
    return (t) => {
      kite.position.set(3 + Math.sin(t * 0.7) * 0.8, 10 + Math.sin(t * 1.3) * 0.6, 4);
      kite.rotation.z = Math.sin(t * 1.1) * 0.3; arms[1].rotation.x = -1.4;
      line.geometry.setFromPoints([new THREE.Vector3(0.45, 1.1, 0.2), kite.position]);
    };
  }
  if (n.fishing) {
    const rod = hold('rod').body; g.add(rod);
    return (t, busy) => { rod.visible = busy; rod.rotation.x = Math.sin(t * 2) * 0.01; };
  }
  if (n.carryPole) {
    const pole = part(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), 0xa0703c, 0, 1.25, 0); pole.rotation.z = Math.PI / 2; g.add(pole);
    const baskets = [-1.1, 1.1].map((x) => { const b = part(new THREE.CylinderGeometry(0.34, 0.26, 0.38, 12), 0xd9a441, x, 0.55, 0); g.add(b); g.add(part(new THREE.SphereGeometry(0.22, 8, 6), 0xffffff, x, 0.78, 0)); return b; });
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
    if (sp.kind === 'rent' || sp.kind === 'build') continue; // their signs stand in world3d.js
    const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); scene.add(g);
    g.position.y = sp.kind === 'fish' || sp.kind === 'plot' ? 0 : groundY(sp.x, sp.z);
    if (['plough', 'transplant', 'ride', 'paper', 'dance', 'catch'].includes(sp.kind)) { // a mark over each job (its signpost stands in world3d.js), a buffalo to ride
      const mark = part(new THREE.OctahedronGeometry(0.2), 0xffd54a, 0, 2.2, 0); g.add(mark); plots.set(sp.id, { mark });
      if (sp.kind === 'ride') { const b = buffalo(); b.position.set(-1.6, 0, 0); g.add(b); plots.get(sp.id).buffalo = b; }
      continue;
    }
    if (sp.kind === 'pile' || sp.kind === 'big') { // pebbles to pick for Ô ăn quan, with a little marker
      const heap = new THREE.Group(), all = new Batch(Infinity), M = new THREE.Matrix4(), q = new THREE.Quaternion(), k1 = (k) => new THREE.Vector3(k, k, k);
      if (sp.kind === 'big') all.add(model('da-2'), M.compose(new THREE.Vector3(), q, k1(0.85)));
      else for (let k = 0; k < 11; k++) { const top = k >= 7, r = top ? 0.12 : 0.18 + k * 0.05; all.add(model(`da-${1 + k % 3}`), M.compose(new THREE.Vector3(Math.cos(k * 2.4) * r, top ? 0.12 : 0, Math.sin(k * 2.4) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k), k1(0.17))); } // a small heap, not a flat patch
      heap.add(...all.build());
      const mark = part(new THREE.OctahedronGeometry(0.18), 0xffd54a, 0, 1.4, 0);
      heap.add(mark); g.add(heap);
      plots.set(sp.id, { heap, mark });
      continue;
    }
    if (sp.kind === 'fish') {
      const pier = part(new THREE.BoxGeometry(1.2, 0.15, 1.6), 0xb98352, 0, 0.1, 0.6); g.add(pier); g.rotation.y = sp.rot;
      continue;
    }
    const soil = new THREE.Group(); soil.add(part(new THREE.BoxGeometry(2, 0.22, 2), 0x8a5f42, 0, 0.1, 0)); for (let k = -1; k <= 1; k++) soil.add(part(new THREE.BoxGeometry(1.8, 0.1, 0.34), 0x9c7152, 0, 0.24, k * 0.6)); g.add(piece(gather(soil)));
    const rows = (n, k, xs) => { const all = new Batch(Infinity); for (let r = -1; r <= 1; r++) for (const x of xs) all.add(model(n), new THREE.Matrix4().makeScale(k, k, k).setPosition(x, 0.27, r * 0.6)); return all.build()[0]; };
    const sprout = rows('co-2', 1, [-0.6, -0.2, 0.2, 0.6]), rau = rows('rau-1', 1.15, [-0.6, 0, 0.6]), pumpkins = new THREE.Group();
    for (const [x, z] of [[-0.45, -0.4], [0.45, 0.35]]) { for (let k = 0; k < 6; k++) { const b = part(new THREE.SphereGeometry(0.2, 8, 7), 0xf28a2e, x + Math.cos(k * 1.047) * 0.14, 0.45, z + Math.sin(k * 1.047) * 0.14); b.scale.set(1, 1.05, 1); pumpkins.add(b); } pumpkins.add(part(new THREE.CylinderGeometry(0.03, 0.045, 0.16, 5), 0x5f8a3a, x, 0.72, z)); }
    const bi = new THREE.Group(); bi.add(piece(gather(pumpkins)), rows('co-1', 0.8, [-0.7, 0.05, 0.75]));
    g.add(sprout, rau, bi);
    sprout.visible = rau.visible = bi.visible = false;
    plots.set(sp.id, { sprout, rau, bi });
  }
  return plots;
}

// What each villager's body does: the motion-capture moves (walk, carry a pole, fish, kneel at the wheel, chat…)
export function npcMove(n, moving, busy) {
  if (n.bicycle) return 'sit';
  if (moving) return n.carryPole ? 'carry' : n.buffalo ? 'push' : (n.move?.speed || 1) > 2 ? 'run' : 'walk';
  if (n.paper) return 'sit';
  if (n.fishing || n.kite) return 'fish';
  if (n.craft) return busy ? (n.craft === 'pottery' ? 'kneel-work' : 'interact-right') : 'idle';
  if (n.cooking) return busy ? 'interact-right' : 'idle';
  if (n.singing || n.shop) return 'talk';
  return n.look?.old ? 'fold-arms' : 'idle';
}
export const perf = (globalThis.langtaPerf = { fps: 60 });
export const live = { swings: [], bells: [], gates: [], small: [], tall: [], home: null }; // what moves or hides, filled once the village is built
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

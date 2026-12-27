// Writes everything that stands still in the village for the Godot build: the very models, places and colours this build
// draws (src/render/world3d.js), so nobody has to keep two villages alike by hand.
//   node tools/export-world.mjs ../lang-ta-godot      (CHROMIUM=/path when Playwright's own browser is not there)
// -> assets/data/world.bin   models (points, normals, colours) and where each copy stands, square by square
//    assets/data/chu.png     the words on the boards
//    assets/shaders/palette.gdshaderinc   the light, the haze, the sky and the water (src/render/palette.js)
//    web/camera.js           this build's camera, for the browser build: GDScript is too slow there
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { serve, launch, open } from '../tests/visual/browser.mjs';

const out = process.argv[2] || '../lang-ta-godot', site = await serve(), browser = await launch(), { page, errors } = await open(browser, `${site.url}tools/`, { clock: false });
const map = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
const got = await page.evaluate(async (map) => {
  document.head.append(Object.assign(document.createElement('script'), { type: 'importmap', textContent: map }));
  const kit = await import('/src/render/kit.js'), { THREE } = await import('/src/render/models.js'), { readyWorld, buildWorld, buildRoom, dim } = await import('/src/render/world3d.js'), { readyPeople } = await import('/src/render/people.js'), { extras } = await import('/src/render/village3d.js'), { HOLD } = await import('/src/render/tools3d.js'), { FURNITURE } = await import('/src/render/furniture3d.js'), { NPCS } = await import('/src/game/village.js');
  const { Batch, gather, models } = kit, log = [], soft = new Set(), add = Batch.prototype.add; let maker = 0;
  Batch.prototype.add = function (M, at, slim) { this.no ??= ++maker; log.push([this, M, at.clone()]); if (slim === 0.5) soft.add(M); return add.call(this, M, at, slim); };
  const scene = new THREE.Scene(), live = (await Promise.all([readyWorld(), readyPeople()]), buildWorld(scene));
  // every different model once
  const list = [], known = new Map(), srgb = new THREE.Color(), P = [], N = [], C = [], I = [];
  const model = (M) => {
    if (known.has(M)) return known.get(M);
    const n = M.p.length / 3; list.push([P.length / 3, n, I.length, M.i.length]);
    for (let i = 0; i < n; i++) { P.push(M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]); N.push(M.n[i * 3], M.n[i * 3 + 1], M.n[i * 3 + 2]);
      srgb.setRGB(Math.min(1, M.c[i * 3]), Math.min(1, M.c[i * 3 + 1]), Math.min(1, M.c[i * 3 + 2])); const e = srgb.clone().convertLinearToSRGB(); C.push(e.r, e.g, e.b, M.sway[i] * 0.49 + (soft.has(M) ? 0.5 : 0)); } // the fourth number: how far the wind moves it, and from a half on that it is low and soft and goes flat under your feet
    for (const i of M.i) I.push(i);
    known.set(M, list.length - 1); return list.length - 1;
  };
  const names = {}, cells = new Map(), sizes = { 36: 'big', 24: 'small', 48: 'rough' }; let first16 = 0;
  for (const [B, M, at] of log) {
    if (B.cell > 1e6) continue; if (B.cell === 16) first16 ||= B.no;
    const layer = sizes[B.cell] || (B.no === first16 ? 'near' : 'light'), e = at.elements, key = `${layer},${Math.floor(e[12] / B.cell)},${Math.floor(e[14] / B.cell)}`;
    (cells.get(key) || cells.set(key, []).get(key)).push([model(M), e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]]);
  }
  const own = (o) => { const c = o.clone(); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); return model(gather(c)); }, mat = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]]; };
  for (const m of scene.children) if (['land', 'hills'].includes(m.name)) (names[m.name] ||= []).push(model(gather(m)));
  const { around } = await import('/src/game/arena.js'); // the Caro yard is dressed with these: names, so the other build finds them
  for (const n of new Set(['co-1', 'co-2', 'rau-1', 'lua-non', 'da-1', 'da-2', 'da-3', ...around(15).map(([n]) => n)])) names[n] = model(n === 'dinh-toi' ? dim('dinh') : models.get(n));
  names['hoi-lang'] = model((await import('/src/render/arena3d.js')).festival(15));
  // what drifts by (src/render/drift3d.js)
  const D = await import('/src/game/drift.js'), look = await import('/src/render/drift3d.js'), W = await import('/src/render/world3d.js'), drift = { boats: D.BOATS.map((b, i) => ({ ...b, m: model(gather(look.sampan(i))) })), oar: model(gather(look.oar())), ducks: { ...D.DUCKS, m: model(gather(W.duck())) }, egrets: { ...D.EGRETS, m: model(gather(new THREE.Mesh(look.wings(), new THREE.MeshBasicMaterial({ vertexColors: true })))) }, paper: look.PAPER };
  { const flow = look.createDrift(new THREE.Scene(), gather(W.duck())), g = flow.group.children, wheels = g.at(-1 - D.KITES.length), plain = (o) => new THREE.Mesh(o.geometry, o.material), M = new THREE.Matrix4(), per = wheels.count / D.WHEELS.length; // the kites; each wheel of paper: x, y, z, which way it looks
    const [x, z] = D.WHEELS[0]; flow.tick(0, 0, { x, z }, 0); drift.kites = D.KITES.map((K, i) => ({ ...K, m: model(gather(plain(g.at(i - D.KITES.length)))) }));
    drift.wheels = { m: model(gather(plain(wheels))), per, at: Array.from({ length: wheels.count }, (_, i) => { wheels.getMatrixAt(i, M); return [...M.elements.slice(12, 15), D.WHEELS[Math.floor(i / per)][2] || 0]; }) }; }
  const { PROPS, WALLED } = await import('/src/game/village.js'), at = (P) => PROPS.indexOf(P);
  const moving = { ducks: live.ducks.map(({ o, a }) => ({ i: a.i, x: a.x, z: a.z, m: own(o) })), swings: live.swings.map((w) => ({ p: at(w.P), at: mat(w.seat.parent), m: own(w.seat) })), bells: live.bells.map((w) => ({ p: at(w.P), at: mat(w.bell.parent), m: own(w.bell) })), gates: live.gates.map((g) => ({ x: g.x, z: g.z, at: mat(g.hinge), m: own(g.hinge) })), home: Object.fromEntries(Object.entries(live.home).map(([k, o]) => [k, { at: mat(o), m: own(o) }])) };
  // the rooms, one for each kind of building: floor and furniture, right, left, front and back wall; what one house alone has (PROPS[].has) is put in from the furniture below
  const rooms = {}; for (const P of PROPS) if (WALLED[P.kind]) { const k = P.kind + (P.roof || ''); rooms[k] ||= buildRoom({ ...P, x: 0, z: 0, rot: 0, has: null }).children.map((o) => model(gather(o))); }
  // what a villager works with: { id: [[model, x, y, z], …] } in the order village3d.js makes them, each round its own middle
  const things = {}; for (const n of NPCS) { const g = new THREE.Group(), arm = () => new THREE.Group(), c = new THREE.Group(); c.userData = { arms: [arm(), arm()], legs: [arm(), arm()], head: arm() }; extras(n, g, c);
    const parts = g.children.filter((o) => o !== c && !o.userData.mixer && !o.userData.body && !o.isLine && !o.rise); if (parts.length) things[n.id] = parts.map((o) => { const s = o.scale.toArray(), r = o.rotation.toArray().slice(0, 3); return { m: own(o), at: o.position.toArray(), rot: r, k: s }; }); }
  // what you hold while you work, by the place it is held at; the furniture for your own house
  const holds = Object.fromEntries(Object.entries(HOLD).map(([k, at]) => [k, Object.fromEntries(Object.entries(at).map(([w, make]) => [w, model(gather(make()))]))])), furniture = Object.fromEntries(Object.entries(FURNITURE).map(([k, make]) => [k, model(gather(make()))]));
  const words = (m) => ({ p: [...m.geometry.attributes.position.array], uv: [...m.geometry.attributes.uv.array] }), signs = scene.children.find((m) => m.name === 'signs'), boards = { plot: words(live.home.none.children.find((m) => m.userData.loose)), free: words(live.rent.free), yours: words(live.rent.yours) };
  const png = signs.material.map.image.toDataURL('image/png').split(',')[1];
  const spots = [], order = []; for (const [k, l] of cells) { const [layer, x, z] = k.split(','); order.push([layer, +x, +z, spots.length / 13, l.length]); for (const s of l) spots.push(...s); }
  return { list, names, order, moving, drift, rooms, things, holds, furniture, P, N, C, I, spots, signs: words(signs), boards, png };
}, map);
await browser.close(); site.close(); if (errors.filter((e) => !/404/.test(e)).length) throw new Error(errors.join('\n'));
// packed arrays as Godot's bytes_to_var reads them: kind, count, numbers
const packed = (kind, per, a, T = Float32Array) => { const b = Buffer.alloc(8 + a.length * 4); b.writeUInt32LE(kind, 0); b.writeUInt32LE(a.length / per, 4); Buffer.from(T.from(a).buffer).copy(b, 8); return b; };
const V2 = 35, V3 = 36, COL = 37, INT = 30, FLT = 32, parts = { p: packed(V3, 3, got.P), n: packed(V3, 3, got.N), c: packed(COL, 4, got.C), i: packed(INT, 1, got.I, Int32Array), at: packed(FLT, 1, got.spots), signsP: packed(V3, 3, got.signs.p), signsUV: packed(V2, 2, got.signs.uv), ...Object.fromEntries(Object.entries(got.boards).flatMap(([k, w]) => [[`${k}P`, packed(V3, 3, w.p)], [`${k}UV`, packed(V2, 2, w.uv)]])) };
let from = 0; const where = {}; for (const k in parts) { where[k] = [from, parts[k].length]; from += parts[k].length; }
const head = Buffer.from(JSON.stringify({ models: got.list, names: got.names, cells: got.order, moving: got.moving, drift: got.drift, rooms: got.rooms, things: got.things, holds: got.holds, furniture: got.furniture, where }, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v))), body = Buffer.concat([Buffer.alloc(4), head, ...Object.values(parts)]); body.writeUInt32LE(head.length, 0);
const size = Buffer.alloc(4); size.writeUInt32LE(body.length, 0); writeFileSync(`${out}/assets/data/world.bin`, Buffer.concat([size, brotliCompressSync(body)])); writeFileSync(`${out}/assets/data/chu.png`, Buffer.from(got.png, 'base64'));
const { LIGHT, HAZE, SKY, WATER } = await import('../src/render/palette.js'), hex = (c) => [c >> 16, (c >> 8) & 255, c & 255].map((v) => v / 255), lin = (v) => v.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)), vec = (k, v) => `const vec3 ${k} = vec3(${v.map((x) => x.toFixed(4)).join(', ')});`;
mkdirSync(`${out}/assets/shaders`, { recursive: true }); writeFileSync(`${out}/assets/shaders/palette.gdshaderinc`, `// Made by lang-ta-web/tools/export-world.mjs from src/render/palette.js: change it there. Light and haze as light, sky and water as shown.\n${[vec('SKY', LIGHT.sky), vec('GROUND', LIGHT.ground), vec('SUNLIGHT', LIGHT.sun), vec('HAZE', lin(hex(HAZE.color))), `const float HAZE_FROM = ${HAZE.from.toFixed(1)}, HAZE_TO = ${HAZE.to.toFixed(1)};`, vec('SKY_TOP', SKY.top), vec('SKY_MID', SKY.mid), vec('SKY_LOW', SKY.low), vec('RIVER', hex(WATER.river)), vec('SEA', hex(WATER.sea))].join('\n')}\n`);
console.log(`world.bin: ${got.list.length} models, ${got.P.length / 3} points, ${got.spots.length / 13} places in ${got.order.length} squares, ${(body.length / 1e6).toFixed(1)} MB unpacked`);

// ---- the camera with what it imports, as one script: each file a function of its own ----
const seen = new Map(); const take = (f) => {
  if (seen.has(f)) return; seen.set(f, null); const src = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), names = []; let need = '';
  const code = src.replace(/^import \{([^}]*)\} from '\.\/([^']+)';$/gm, (_, n, g) => { take(`game/${g}`); need += `const {${n.replace(/ as /g, ': ')}} = F['game/${g}'];`; return ''; }).replace(/^export (const|let|function|class) (\w+)/gm, (_, k, n) => { names.push(n); return `${k} ${n}`; });
  seen.set(f, `F['${f}'] = (() => { ${need}\n${code}\nreturn { ${names.join(', ')} }; })();`); order.push(f);
}, order = [];
take('game/camera.js');
const js = `(() => { const F = {};\n${order.map((f) => seen.get(f)).join('\n')}\nconst { follow, raise } = F['game/camera.js'], { PROPS, settle } = F['game/village.js']; let c = {};\n// one step; the answer as numbers in a row: place, look-at point, own angle, whether it is right at your head. room: the place in PROPS of the building whose room you are in, or -1; cast: [{ x, y, z }, …] as text, or nothing; people: who stands still about you, the same way\nwindow.langtaCam = { reset() { c = {}; }, raise(id) { settle(PROPS[id]); raise(PROPS[id]); }, settle() { const o = c.off || 0; if (c.last !== undefined) { c.last += o; c.off = c.offV = 0; c.aim = [0, c.aim[1], c.aim[2]]; } return o; },\n step(x, y, z, yaw, dt, vx, vy, vz, held, room, wide, cast, people) { follow(c, { x, y, z }, yaw, dt, { vel: { x: vx, y: vy, z: vz }, held, room: PROPS[room] || null, wide, cast: cast ? JSON.parse(cast) : null, people: people ? JSON.parse(people) : [] }); return [c.x, c.y, c.z, c.tx, c.ty, c.tz, c.off, +c.close].map((v) => +v.toFixed(5)).join(); } }; })();\n`;
writeFileSync(`${out}/web/camera.js`, `// Made by lang-ta-web/tools/export-world.mjs from src/game/camera.js: change it there.\n${js}`);

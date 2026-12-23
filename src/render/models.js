import { pixelRatio, shadows, level } from '../ui/settings.js';
// Shared art kit: every 3D screen has the same clean clay look. Smooth matte surfaces, one soft sun, a light rim on
// round edges, no outlines. Soft shadows, sky dome, drifting clouds. Everything is built from code shapes.
import * as THREE from '../../vendor/three/three.module.min.js';

export { THREE };
export const TEAM = { 1: 0x2f80ed, 2: 0xeb4b3d };

// The one surface: matte, never black in the shade, with a soft rim of light. more: a further change to the shader.
export function clay(opts, more) {
  const m = new THREE.MeshLambertMaterial(opts);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * ( 0.05 + 0.20 * pow( 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 3.0 ) );\n#include <opaque_fragment>');
    more?.(s);
  };
  m.customProgramCacheKey = () => (more ? 'clay+' : 'clay'); return m;
}
const mats = new Map();
export function toon(color) {
  if (!mats.has(color)) mats.set(color, clay({ color }));
  return mats.get(color);
}

// Patterns painted on a small canvas (no image files): straw, roof tiles, wood, plaster, water, stone.
const texCache = new Map();
function pattern(name, base = '#ffffff', repeat = 1) {
  const key = `${name}|${base}|${repeat}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256; // painted at 2x for crisp patterns
  const x = c.getContext('2d'); x.scale(2, 2);
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  PAINT[name](x);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(key, t);
  return t;
}
const PAINT = {
  straw(x) { // nón lá rings and ribs
    x.strokeStyle = '#c99a3a'; x.lineWidth = 2;
    for (let i = 8; i < 128; i += 12) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
    x.strokeStyle = '#e8c070'; x.lineWidth = 1;
    for (let i = 0; i < 128; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); }
  },
  thatch(x) {
    for (let i = 0; i < 400; i++) { x.strokeStyle = i % 3 ? '#b88a3a' : '#9a6f2a'; x.beginPath(); const px = (i * 29) % 128, py = (i * 71) % 128; x.moveTo(px, py); x.lineTo(px + 2, py + 14); x.stroke(); }
  },
  tiles(x) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      x.fillStyle = (r + c) % 3 ? '#c4522f' : '#b04428';
      x.beginPath(); x.arc(c * 16 + (r % 2) * 8, r * 16 + 14, 9, Math.PI, 0); x.fill();
    }
  },
  planks(x) {
    x.strokeStyle = '#00000033'; x.lineWidth = 2;
    for (let i = 0; i < 128; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = '#ffffff14'; x.fillRect((i * 41) % 128, (i * 23) % 128, 20, 2); }
  },
  plaster(x) {
    for (let i = 0; i < 160; i++) { x.fillStyle = i % 2 ? '#00000010' : '#ffffff22'; x.fillRect((i * 37) % 128, (i * 59) % 128, 6, 3); }
    x.fillStyle = '#00000018'; x.fillRect(0, 110, 128, 18);
  },
  water(x) { // soft wave lines and sparkles; scrolled every frame
    x.strokeStyle = '#ffffff55'; x.lineWidth = 2;
    for (let r = 8; r < 128; r += 16) { x.beginPath(); for (let c = 0; c <= 128; c += 8) x.lineTo(c, r + Math.sin((c + r * 3) / 12) * 3); x.stroke(); }
    for (let i = 0; i < 30; i++) { x.fillStyle = '#ffffff88'; x.fillRect((i * 43) % 128, (i * 71) % 128, 3, 1); }
  },
  stone(x) {
    x.strokeStyle = '#00000030'; x.lineWidth = 2;
    for (let r = 0; r < 128; r += 21) { x.beginPath(); x.moveTo(0, r); x.lineTo(128, r); x.stroke(); for (let c = (r / 21) % 2 * 16; c < 128; c += 32) { x.beginPath(); x.moveTo(c, r); x.lineTo(c, r + 21); x.stroke(); } }
  },
};
function toonTex(name, base, repeat = 1) {
  const key = `tex|${name}|${base}|${repeat}`;
  if (!mats.has(key)) mats.set(key, clay({ map: pattern(name, base, repeat) }));
  return mats.get(key);
}
// Same as part() but with a painted pattern.
export function tpart(geo, name, base, x = 0, y = 0, z = 0, opts = {}) {
  const m = part(geo, 0xffffff, x, y, z, opts);
  m.material = toonTex(name, base, opts.repeat || 1); m.userData.flat = base; // its plain colour, where patterns are left out
  return m;
}

// One mesh part.
export function part(geo, color, x = 0, y = 0, z = 0, { shadow = true } = {}) {
  const m = new THREE.Mesh(geo, toon(color));
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const cyl = (t, b, h, s = 12) => new THREE.CylinderGeometry(t, b, h, s);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Things that move every frame (water flowing, ripples). The stage calls them.
const tickers = [];
const onTick = (fn) => tickers.push(fn);

// Flowing water: a scrolling wave texture. dir = [u, v] speed in repeats per second.
export function waterMat(repeat, dir = [0, 0.05], base = '#3fb8e6') {
  const t = pattern('water', base, repeat).clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat);
  const m = new THREE.MeshLambertMaterial({ map: t });
  onTick((dt) => { t.offset.x += dir[0] * dt; t.offset.y += dir[1] * dt; });
  return m;
}

// Expanding rings on still water (ponds).
export function ripples(r, count = 3) {
  const g = new THREE.Group(), rings = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(Math.cos(i * 2.1) * r * 0.4, 0.07, Math.sin(i * 2.1) * r * 0.4);
    g.add(m); rings.push(m);
  }
  let t = 0;
  onTick((dt) => { t += dt; rings.forEach((m, i) => { const k = (t * 0.35 + i / count) % 1; m.scale.setScalar(0.2 + k * r * 0.35); m.material.opacity = 0.5 * (1 - k); }); });
  return g;
}

// A soft round shade under each villager, seen only while real shadows are off, so nobody seems to float.
const blobMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
export function blob() {
  if (!blobMat.map) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64;
    const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgb(33,41,13)'); r.addColorStop(0.45, 'rgba(33,41,13,.8)'); r.addColorStop(1, 'rgba(33,41,13,0)');
    x.fillStyle = r; x.fillRect(0, 0, 64, 64); blobMat.map = new THREE.CanvasTexture(c); blobMat.map.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(blob.geo ||= new THREE.PlaneGeometry(1.25, 1.25), blobMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.07; return m;
}

// One renderer for the whole game: its canvas hangs in the place of the screen that is open. A renderer for each match never
// went away again, because the materials that all screens share remember every renderer that has drawn them.
let painter = null, shown = ''; const scenes = new Set();
function thePainter() {
  if (painter) return painter;
  // powerPreference default: never wake a laptop's second GPU (the switch can flash the whole screen black)
  painter = new THREE.WebGLRenderer({ antialias: level() > 0, powerPreference: 'default' });
  painter.shadowMap.enabled = shadows(); painter.shadowMap.type = THREE.PCFSoftShadowMap; painter.shadowMap.autoUpdate = false; return painter;
}
// A second one, small and see-through, for a picture inside a panel while the village goes on behind it.
let mini = null; export const smallPainter = () => (mini ||= new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' }));

// Gives back what only this part of a scene had on the graphics card; what another scene still shows stays.
const used = (root, into = new Set()) => { root.traverse((o) => { for (const x of [o.geometry, o.skeleton, o.isInstancedMesh && o, o.isLight && o].concat(o.material)) if (x) { into.add(x); if (x.map) into.add(x.map); } }); return into; };
export function giveBack(root) { root.removeFromParent(); scenes.delete(root); const kept = new Set(); for (const s of scenes) used(s, kept); for (const x of used(root)) if (!kept.has(x)) x.dispose(); }

// Stands at `from` looking at `to`, or as much further back as it takes for the points to be in the window, whatever
// its shape (a phone held upright is three times as narrow). rise: the further back, the higher, to look down on a board.
const eyes = { aim: new THREE.Vector3(), side: new THREE.Vector3(), over: new THREE.Vector3(), p: new THREE.Vector3() };
export function aim(camera, from, to, points, rise = false) {
  const { aim: d, side, over, p } = eyes, tall = Math.tan(camera.fov * Math.PI / 360) * 0.96, wide = tall * camera.aspect, least = d.subVectors(from, to).length();
  const back = () => { d.normalize(); side.set(d.z, 0, -d.x).normalize(); over.crossVectors(d, side); return points.reduce((far, q) => { p.subVectors(q, to); return Math.max(far, p.dot(d) + Math.abs(p.dot(side)) / wide, p.dot(d) + Math.abs(p.dot(over)) / tall); }, least); };
  let far = back(); if (rise && far > least) { d.y *= far / least; far = back(); }
  camera.position.copy(to).addScaledVector(d, far); p.copy(to); camera.lookAt(camera.parent ? camera.parent.localToWorld(p) : p);
}

// Sky, light and shadows shared by every 3D screen.
// where the sun stands, and the two axes of its shadow map
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('bool frustumTest = inFrustum &&', 'bool frustumTest = shadowIntensity > 0. && inFrustum &&'); // shadows off: skip their texture reads too
const SUN = new THREE.Vector3(18, 30, 12), SIDE = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), UP = SUN.clone().normalize().cross(SIDE);
// still: the place's shadows are drawn once and kept until you have walked a few metres (people get a soft round one under
// their feet), so they cost next to nothing and every machine can have them. Used by the village.
export function createStage(place, { shadowSpan = 24, warm = false, still = false } = {}) { // place: the element it is seen in; warm: golden afternoon light (the village)
  const renderer = thePainter(), before = renderer.domElement.parentNode, scene = new THREE.Scene(); scenes.add(scene); place.append(renderer.domElement);
  scene.fog = new THREE.Fog(warm ? 0xf1ead0 : 0xbfe9ff, 55, 150);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 170); // nothing past the fog is drawn
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying float h; void main(){ vec3 top=vec3(.32,.66,.98), mid=vec3(.62,.86,1.), low=WARM; gl_FragColor=vec4(mix(mix(low,mid,smoothstep(0.,.25,h)),top,smoothstep(.25,.9,h)),1.); }',
  }));
  sky.material.fragmentShader = sky.material.fragmentShader.replace('WARM', warm ? 'vec3(.99,.9,.74)' : 'vec3(.93,.97,1.)');
  sky.frustumCulled = false; sky.onBeforeRender = (r, sc, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); }; // centred on the camera, so the far plane never cuts a hole in it
  scene.add(sky); scene.background = new THREE.Color(0x52a8f5);
  scene.add(new THREE.HemisphereLight(warm ? 0xfff4e2 : 0xf0f8ff, warm ? 0xe2cf9c : 0xa9cf8a, warm ? 2.15 : 1.75));
  const sun = new THREE.DirectionalLight(warm ? 0xffe8c4 : 0xfff1d6, warm ? 2 : 2.1);
  sun.castShadow = true;
  const size = still || level() > 2 ? 2048 : 1024; sun.shadow.mapSize.set(size, size); // stays this size: a new map in the middle of play is a stutter
  sun.shadow.intensity = still || level() > 1 ? 1 : 0;
  Object.assign(sun.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan, near: 1, far: 120 });
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; // clean shadows: no stripes, no gaps
  scene.add(sun, sun.target);
  const clouds = [], puffs = new THREE.InstancedMesh(sph(1, 12, 8), clay({ color: 0xffffff, emissive: 0x8fa3b0, fog: false }), 36), pm = new THREE.Matrix4(); puffs.frustumCulled = false; scene.add(puffs); // nine clouds of four puffs, drawn as one
  for (let i = 0; i < 9; i++) clouds.push({ x: Math.random() * 160 - 80, y: 30 + Math.random() * 10, z: Math.random() * 160 - 80, puffs: [0, 1, 2, 3].map((k) => [k * 2.2 - 3, Math.random(), Math.random() * 1.5, 2 + Math.random() * 1.5]) });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48), waterMat(60, [0.02, 0.012], '#2fa8dc'));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.7;
  scene.add(sea);
  let t = 0, w = 1, h = 1, stale = true, mid = null, inRoom = false; const from = tickers.length;
  return {
    renderer, scene, camera, sun, level, // level(): how much to draw now, 0 to 3
    hang(where = place) { where.append(renderer.domElement); }, // seen somewhere else for a while, or back in its own place
    aim: (...a) => aim(camera, ...a),
    // keep the shadow box around what the camera looks at, clouds drifting
    follow(x, z, dt) {
      t += dt;
      // the box moves in whole shadow-map pixels only, so the edges of shadows stand still while you walk
      if (still) { if (mid && Math.hypot(mid[0] - x, mid[1] - z) < 5) { [x, z] = mid; } else { mid = [x, z]; stale = true; } }
      const px = 2 * shadowSpan / sun.shadow.mapSize.x, a = Math.round((x * SIDE.x + z * SIDE.z) / px) * px, b = Math.round((x * UP.x + z * UP.z) / px) * px, det = SIDE.x * UP.z - SIDE.z * UP.x;
      const sx = (a * UP.z - b * SIDE.z) / det, sz = (b * SIDE.x - a * UP.x) / det;
      sun.position.set(sx + SUN.x, SUN.y, sz + SUN.z); sun.target.position.set(sx, 0, sz);
      clouds.forEach((c, i) => { c.x += dt * 1.2; if (c.x > x + 90) c.x = x - 90; c.puffs.forEach(([a, b, d, r], k) => puffs.setMatrixAt(i * 4 + k, pm.makeScale(r, r * 0.72, r).setPosition(c.x + a, c.y + b, c.z + d))); }); puffs.instanceMatrix.needsUpdate = true;
      for (const f of tickers) f(dt);
      sea.position.y = -0.7 + Math.sin(t * 0.8) * 0.05;
    },
    resize(nw, nh) { w = nw; h = nh; camera.aspect = w / h; camera.updateProjectionMatrix(); },
    // Draws one frame at the guard's level. A new size is set right before drawing, in the same turn, so the canvas is never
    // shown empty; shadows fade in or out by a number the shaders read, so nothing is compiled again while you play.
    render(eye = camera) {
      const now = level(), size = `${now} ${w} ${h}`, sh = sun.shadow, want = inRoom ? 0 : still ? (now > 0 ? 1 : 0) : now > 1 ? 1 : 0;
      if (shown !== size) { shown = size; renderer.setPixelRatio(pixelRatio(w, h)); renderer.setSize(w, h, false); }
      sh.intensity += Math.sign(want - sh.intensity) * Math.min(0.04, Math.abs(want - sh.intensity));
      blobMat.opacity = 0.4 * (1 - (renderer.shadowMap.enabled && !still ? sh.intensity : 0)); blobMat.visible = blobMat.opacity > 0;
      renderer.shadowMap.needsUpdate = sh.intensity > 0 && (!still || stale);
      if (still && stale) { scene.traverse((m) => { if (m.isMesh && !m.userData.still) m.castShadow = false; }); }
      renderer.render(scene, eye); if (still) stale = renderer.shadowMap.needsUpdate; // the renderer clears it once the shadows are drawn
    },
    indoors(on) { inRoom = on; sun.shadow.intensity = on ? 0 : level() > 0 ? 1 : 0; }, // in a room the roofs outside throw no shade
    redoShadows() { stale = true; }, // something of the place itself changed
    // Draws the whole place into the shadow map once while it opens, so the shaders for shadows are ready before the level
    // rises to one that shows them: built then, they stop the game in the middle of a walk.
    warmShadows() {
      if (!renderer.shadowMap.enabled) return;
      const c = sun.shadow.camera, box = [c.left, c.right, c.top, c.bottom], fit = (l, r, t, b) => { Object.assign(c, { left: l, right: r, top: t, bottom: b }); c.updateProjectionMatrix(); };
      fit(-150, 150, 150, -150); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); fit(...box); stale = true;
    },
    dispose() { tickers.splice(from); giveBack(scene); before?.append(renderer.domElement); },
  };
}

// Round grassy island with a sandy beach.
export function island(r, cx = 0, cz = 0) {
  const g = new THREE.Group();
  const sand = part(cyl(r + 2, r + 3.5, 1, 48), 0xf7e0a3, 0, -0.75, 0);
  const grass = part(cyl(r, r + 1, 0.9, 48), 0x9dcf5e, 0, -0.45, 0);
  sand.castShadow = grass.castShadow = false;
  g.add(sand, grass);
  g.position.set(cx, 0, cz);
  return g;
}

export function palm() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) g.add(part(cyl(0.2 - i * 0.02, 0.24 - i * 0.02, 0.75, 8), 0xa0703c, Math.sin(i * 0.5) * 0.15, 0.37 + i * 0.7, 0));
  for (let i = 0; i < 6; i++) {
    const leaf = part(sph(1, 10, 6), i % 2 ? 0x3fae4f : 0x55c45c, Math.cos(i * 1.05) * 0.9, 3.5, Math.sin(i * 1.05) * 0.9);
    leaf.scale.set(1.2, 0.18, 0.4); leaf.rotation.set(0, -i * 1.05, -0.35);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) g.add(part(sph(0.17, 8, 6), 0x7a4b1f, Math.cos(i * 2.1) * 0.25, 3.25, Math.sin(i * 2.1) * 0.25));
  return g;
}

export function bamboo() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const h = 3.2 + i * 0.5, s = part(cyl(0.09, 0.1, h, 6), 0x8cc63f, Math.cos(i * 1.4) * 0.35, h / 2, Math.sin(i * 1.4) * 0.35);
    s.rotation.z = (i - 2) * 0.05;
    g.add(s);
    const tuft = part(sph(0.5, 8, 6), 0x5cb83c, s.position.x, h, s.position.z);
    tuft.scale.set(1, 0.5, 1); g.add(tuft);
  }
  return g;
}

export function bush(color = 0x4fbf55) {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) g.add(part(sph(0.55 - k * 0.1, 10, 8), color, k * 0.45 - 0.45, 0.35, (k % 2) * 0.3));
  for (let k = 0; k < 3; k++) g.add(part(sph(0.1, 6, 4), [0xff6b8a, 0xffd54a, 0xffffff][k], k * 0.4 - 0.4, 0.75, 0.25));
  return g;
}

export function lantern(color = 0xe8432f) {
  const g = new THREE.Group();
  g.add(part(cyl(0.06, 0.08, 2.2, 6), 0x7a4b1f, 0, 1.1, 0));
  g.add(part(box(0.9, 0.06, 0.06), 0x7a4b1f, 0.35, 2.15, 0));
  const l = part(sph(0.32, 12, 10), color, 0.7, 1.75, 0);
  l.scale.y = 1.2; g.add(l);
  g.add(part(cyl(0.12, 0.12, 0.08), 0xffd54a, 0.7, 2.13, 0));
  g.add(part(cyl(0.12, 0.12, 0.08), 0xffd54a, 0.7, 1.37, 0));
  return g;
}

// Festival bunting between two points (hội làng flags).
export function bunting(a, b, h = 3.2) {
  const g = new THREE.Group(), n = 14, cols = [0xeb4b3d, 0xffd54a, 0x2f80ed, 0x3fae4f, 0xff8fb1];
  const tri = new THREE.ConeGeometry(0.22, 0.45, 3);
  for (let i = 0; i <= n; i++) {
    const k = i / n, sag = Math.sin(k * Math.PI) * 0.8;
    const f = part(tri, cols[i % cols.length], a.x + (b.x - a.x) * k, h - sag, a.z + (b.z - a.z) * k, { shadow: false });
    f.rotation.x = Math.PI; f.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    g.add(f);
  }
  const at = (k) => new THREE.Vector3(a.x + (b.x - a.x) * k, h + 0.22 - Math.sin(k * Math.PI) * 0.8, a.z + (b.z - a.z) * k); // the string they hang on, and its two poles
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(at)), 14, 0.02, 4), 0x7a4b1f, 0, 0, 0, { shadow: false }));
  for (const p of [a, b]) g.add(part(new THREE.CylinderGeometry(0.06, 0.08, h + 0.4, 7), 0xa8823f, p.x, (h + 0.4) / 2, p.z));
  return g;
}

// A roof with two slopes; w across the slopes, d along the ridge, h from eaves to ridge, sitting at y.
function gable(w, d, h, kind, color, y) {
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const r = tpart(geo, kind, color, 0, y, 0, { repeat: 0.5 });
  return r;
}

export function dinh() {
  const g = new THREE.Group();
  g.add(tpart(box(9, 0.5, 6), 'stone', '#d9c39a', 0, 0.25, 0, { repeat: 2 }));
  for (const x of [-3.6, -1.2, 1.2, 3.6]) g.add(part(cyl(0.22, 0.22, 2.6, 10), 0xb5302a, x, 1.8, 2.4));
  g.add(tpart(box(8, 2.6, 4), 'plaster', '#fff0c8', 0, 1.8, -0.4));
  const roof = tpart(new THREE.ConeGeometry(6.2, 2.6, 4), 'tiles', '#c0392b', 0, 4.4, 0, { repeat: 3 });
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.8); g.add(roof);
  for (const x of [-5.2, 5.2]) { const tip = part(new THREE.ConeGeometry(0.3, 1, 6), 0xc0392b, x, 3.9, 0); tip.rotation.z = x > 0 ? -0.9 : 0.9; g.add(tip); }
  g.add(part(sph(0.35, 10, 8), 0xffd54a, 0, 5.7, 0));
  return g;
}

export function haystack() { // rơm: a round straw dome on a pole
  const g = new THREE.Group();
  const dome = tpart(sph(1.3, 18, 14), 'thatch', '#f2c94c', 0, 0.8, 0, { repeat: 2 }); dome.scale.set(1, 1.15, 1); g.add(dome);
  g.add(part(cyl(0.05, 0.05, 1.2, 5), 0x7a4b1f, 0, 2.4, 0));
  g.add(part(cyl(1.25, 1.35, 0.25, 18), 0xd9a441, 0, 0.12, 0));
  return g;
}

export function bicycle() {
  const g = new THREE.Group();
  for (const z of [-0.55, 0.55]) { const w = part(new THREE.TorusGeometry(0.35, 0.05, 6, 16), 0x333333, 0, 0.38, z); w.rotation.y = Math.PI / 2; g.add(w); }
  const f = part(box(0.06, 0.06, 1.1), 0x2f80ed, 0, 0.75, 0); g.add(f);
  g.add(part(cyl(0.03, 0.03, 0.5), 0x2f80ed, 0, 0.6, 0.45));
  g.add(part(box(0.5, 0.04, 0.04), 0x333333, 0, 0.95, 0.5));
  return g;
}

// Village items in team colour, sized to read from across the board.
export function itemMesh(kind, team) {
  const col = TEAM[team], g = new THREE.Group();
  if (kind === 'non-la') {
    g.add(part(new THREE.ConeGeometry(0.42, 0.36, 18), col, 0, 0.18, 0));
    const band = part(new THREE.TorusGeometry(0.3, 0.025, 6, 18), 0xffffff, 0, 0.08, 0); band.rotation.x = Math.PI / 2; g.add(band);
  } else if (kind === 'gao-dua') {
    g.add(part(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col, 0, 0.3, 0));
    g.add(part(cyl(0.27, 0.27, 0.02), col, 0, 0.25, 0)); // an empty half ball has no inside when you look at it from above
    const h = part(cyl(0.04, 0.04, 0.55, 6), 0xa0703c, 0.32, 0.35, 0); h.rotation.z = 1; g.add(h);
  } else if (kind === 'trai-buoi') {
    g.add(part(sph(0.3, 16, 12), col, 0, 0.3, 0));
    const leaf = part(sph(0.12, 8, 6), 0x3fae4f, 0.1, 0.6, 0); leaf.scale.set(1.5, 0.4, 0.8); g.add(leaf);
  } else if (kind === 'con-dieu') {
    const k = part(new THREE.OctahedronGeometry(0.34), col, 0, 0.45, 0); k.scale.set(1, 1.3, 0.25); g.add(k);
    for (let i = 0; i < 3; i++) g.add(part(sph(0.06, 6, 4), 0xffd54a, 0, 0.0 - i * 0.12 + 0.05, 0));
  } else if (kind === 'am-tra') {
    const p = part(sph(0.28, 16, 12), col, 0, 0.28, 0); p.scale.y = 0.85; g.add(p);
    const s = part(cyl(0.04, 0.06, 0.3, 6), col, 0.3, 0.32, 0); s.rotation.z = -0.9; g.add(s);
    g.add(part(sph(0.08, 8, 6), 0xffffff, 0, 0.55, 0));
  } else {
    for (const x of [-0.13, 0.13]) { const s = part(cap(0.1, 0.28), col, x, 0.12, 0); s.rotation.x = Math.PI / 2; s.scale.y = 1; g.add(s); }
  }
  return g;
}

// Soft light pillar so loose items are easy to spot from far away.
export function beacon(team) {
  const m = new THREE.Mesh(cyl(0.18, 0.3, 6, 12), new THREE.MeshBasicMaterial({ color: TEAM[team], transparent: true, opacity: 0.14, depthWrite: false }));
  m.position.y = 3;
  return m;
}

export function setCarry(c, kind, team) {
  if (c.userData.carry === kind) return;
  if (c.userData.carryMesh) c.remove(c.userData.carryMesh);
  c.userData.carry = kind; c.userData.carryMesh = null;
  if (!kind) return;
  const m = itemMesh(kind, team);
  m.position.y = 2.45; m.scale.setScalar(1.3);
  c.add(m); c.userData.carryMesh = m;
}

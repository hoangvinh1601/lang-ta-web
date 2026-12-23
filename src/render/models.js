import { pixelRatio, shadows, level } from '../ui/settings.js';
// Shared art kit: every 3D screen has the same clean clay look. Smooth matte surfaces, one soft sun, a light rim on
// round edges, no outlines. Soft shadows, sky dome, drifting clouds. Everything is built from code shapes.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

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

// Patterns painted on a small canvas (no image files): fabric, straw, roof tiles, wood, grass.
const texCache = new Map();
export function pattern(name, base = '#ffffff', repeat = 1) {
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
  flowers(x) { // áo dài: small five-petal flowers
    for (let i = 0; i < 14; i++) {
      const cx = (i * 37) % 128, cy = (i * 53) % 128;
      x.fillStyle = i % 2 ? '#ffffffcc' : '#ffd54acc';
      for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + Math.cos(k * 1.26) * 5, cy + Math.sin(k * 1.26) * 5, 3.5, 0, 7); x.fill(); }
      x.fillStyle = '#e8432f'; x.beginPath(); x.arc(cx, cy, 2.2, 0, 7); x.fill();
    }
  },
  checks(x) { // khăn rằn
    x.fillStyle = '#1d1d1d';
    for (let i = 0; i < 8; i++) { x.fillRect(i * 16, 0, 7, 128); x.fillRect(0, i * 16, 128, 7); }
  },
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
  meadow(x) { // soft light and dark patches, placed at random so no rows show
    let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 128;
    for (let i = 0; i < 22; i++) {
      const cx = r(), cy = r(), rad = 14 + r() / 5, g = x.createRadialGradient(cx, cy, 1, cx, cy, rad);
      g.addColorStop(0, i % 2 ? '#a3e07f55' : '#5fae4855'); g.addColorStop(1, '#00000000');
      x.fillStyle = g; for (const [dx, dy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { x.save(); x.translate(dx, dy); x.fillRect(-dx, -dy, 128, 128); x.restore(); }
    }
    // no single-pixel blades: at 3 cm wide on the ground they shimmered and smeared as you walked; tufts are real models
  },
  grass(x) {
    for (let i = 0; i < 700; i++) { x.fillStyle = ['#79c95c', '#8fd96c', '#6cbf52', '#9be07a'][i % 4]; x.fillRect((i * 53) % 128, (i * 97) % 128, 2, 4); }
  },
  dirt(x) {
    for (let i = 0; i < 300; i++) { x.fillStyle = i % 2 ? '#c99a5c' : '#e8c48a'; x.fillRect((i * 31) % 128, (i * 67) % 128, 3, 2); }
  },
  stripes(x) { // market awning
    x.fillStyle = '#ffffff'; for (let i = 0; i < 128; i += 32) x.fillRect(i, 0, 16, 128);
  },
  stone(x) {
    x.strokeStyle = '#00000030'; x.lineWidth = 2;
    for (let r = 0; r < 128; r += 21) { x.beginPath(); x.moveTo(0, r); x.lineTo(128, r); x.stroke(); for (let c = (r / 21) % 2 * 16; c < 128; c += 32) { x.beginPath(); x.moveTo(c, r); x.lineTo(c, r + 21); x.stroke(); } }
  },
};
export function toonTex(name, base, repeat = 1) {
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
export const onTick = (fn) => tickers.push(fn);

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

// Renderer, sky, light and shadows shared by every 3D screen.
// where the sun stands, and the two axes of its shadow map
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('bool frustumTest = inFrustum &&', 'bool frustumTest = shadowIntensity > 0. && inFrustum &&'); // shadows off: skip their texture reads too
const SUN = new THREE.Vector3(18, 30, 12), SIDE = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), UP = SUN.clone().normalize().cross(SIDE);
// still: the place's shadows are drawn once and kept until you have walked a few metres (people get a soft round one under
// their feet), so they cost next to nothing and every machine can have them. Used by the village.
export function createStage(canvas, { shadowSpan = 24, warm = false, still = false } = {}) { // warm: golden afternoon light (the village)
  // powerPreference default: never wake a laptop's second GPU (the switch can flash the whole screen black)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: level() > 0, powerPreference: 'default' });
  renderer.shadowMap.enabled = shadows();
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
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
  let t = 0, drawnAt = -1, w = 1, h = 1, stale = true, mid = null, inRoom = false; const from = tickers.length;
  return {
    renderer, scene, camera, sun, level, // level(): how much to draw now, 0 to 3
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
    resize(nw, nh) { w = nw; h = nh; camera.aspect = w / h; camera.updateProjectionMatrix(); drawnAt = -1; },
    // Draws one frame at the guard's level. A new size is set right before drawing, in the same turn, so the canvas is never
    // shown empty; shadows fade in or out by a number the shaders read, so nothing is compiled again while you play.
    render(freshShadows = true) {
      const now = level(), sh = sun.shadow, want = inRoom ? 0 : still ? (now > 0 ? 1 : 0) : now > 1 ? 1 : 0;
      if (drawnAt !== now) { drawnAt = now; renderer.setPixelRatio(pixelRatio(w, h)); renderer.setSize(w, h, false); }
      sh.intensity += Math.sign(want - sh.intensity) * Math.min(0.04, Math.abs(want - sh.intensity));
      blobMat.opacity = 0.4 * (1 - (renderer.shadowMap.enabled && !still ? sh.intensity : 0)); blobMat.visible = blobMat.opacity > 0;
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = sh.intensity > 0 && (still ? stale : freshShadows);
      if (still && stale) { scene.traverse((m) => { if (m.isMesh && !m.userData.still) m.castShadow = false; }); }
      renderer.render(scene, camera); if (still) stale = renderer.shadowMap.needsUpdate; // the renderer clears it once the shadows are drawn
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
    dispose() { tickers.splice(from); globalThis.langtaGuard?.bye(canvas); renderer.dispose(); renderer.forceContextLoss(); }, // give the graphics memory back now, not when the browser gets round to it
  };
}

// Round grassy island with a sandy beach.
export function island(r, cx = 0, cz = 0) {
  const g = new THREE.Group();
  const sand = part(cyl(r + 2, r + 3.5, 1, 48), 0xf7e0a3, 0, -0.75, 0, { outline: 0 });
  const grass = part(cyl(r, r + 1, 0.9, 48), 0x86d86a, 0, -0.45, 0, { outline: 0 });
  sand.castShadow = grass.castShadow = false;
  g.add(sand, grass);
  g.position.set(cx, 0, cz);
  return g;
}

export function palm() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) g.add(part(cyl(0.2 - i * 0.02, 0.24 - i * 0.02, 0.75, 8), 0xa0703c, Math.sin(i * 0.5) * 0.15, 0.37 + i * 0.7, 0, { outline: 0.08 }));
  for (let i = 0; i < 6; i++) {
    const leaf = part(sph(1, 10, 6), i % 2 ? 0x3fae4f : 0x55c45c, Math.cos(i * 1.05) * 0.9, 3.5, Math.sin(i * 1.05) * 0.9, { outline: 0.05 });
    leaf.scale.set(1.2, 0.18, 0.4); leaf.rotation.set(0, -i * 1.05, -0.35);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) g.add(part(sph(0.17, 8, 6), 0x7a4b1f, Math.cos(i * 2.1) * 0.25, 3.25, Math.sin(i * 2.1) * 0.25));
  return g;
}

export function bamboo() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const h = 3.2 + i * 0.5, s = part(cyl(0.09, 0.1, h, 6), 0x8cc63f, Math.cos(i * 1.4) * 0.35, h / 2, Math.sin(i * 1.4) * 0.35, { outline: 0.15 });
    s.rotation.z = (i - 2) * 0.05;
    g.add(s);
    const tuft = part(sph(0.5, 8, 6), 0x5cb83c, s.position.x, h, s.position.z, { outline: 0.06 });
    tuft.scale.set(1, 0.5, 1); g.add(tuft);
  }
  return g;
}

export function bush(color = 0x4fbf55) {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) g.add(part(sph(0.55 - k * 0.1, 10, 8), color, k * 0.45 - 0.45, 0.35, (k % 2) * 0.3));
  for (let k = 0; k < 3; k++) g.add(part(sph(0.1, 6, 4), [0xff6b8a, 0xffd54a, 0xffffff][k], k * 0.4 - 0.4, 0.75, 0.25, { outline: 0 }));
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
    const f = part(tri, cols[i % cols.length], a.x + (b.x - a.x) * k, h - sag, a.z + (b.z - a.z) * k, { outline: 0.1, shadow: false });
    f.rotation.x = Math.PI; f.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    g.add(f);
  }
  return g;
}

// A village house sized for the chibi villagers (about 2.1 tall): door taller than a person,
// walls 3 high, a gable roof with eaves (tiles or thatch) and a front porch on posts.
export function house({ wall = '#fff0c8', roof = 0xc4522f, thatch = false } = {}) {
  const g = new THREE.Group(), W = 5.2, D = 4.2, H = 3;
  g.add(tpart(box(W + 0.3, 0.35, D + 0.3), 'stone', '#b8b0a0', 0, 0.17, 0));
  g.add(tpart(box(W, H, D), 'plaster', typeof wall === 'number' ? `#${wall.toString(16)}` : wall, 0, 0.35 + H / 2, 0));
  g.add(gable(W + 1.4, D + 1.6, 2.1, thatch ? 'thatch' : 'tiles', thatch ? '#c9a04a' : `#${roof.toString(16)}`, 0.35 + H));
  const front = D / 2 + 0.02;
  g.add(tpart(box(1.15, 2.3, 0.1), 'planks', '#8a5a2b', 0, 0.35 + 1.15, front));
  for (const x of [-1.6, 1.6]) { g.add(part(box(0.9, 0.8, 0.1), 0x6ec6ff, x, 1.9, front)); g.add(part(box(1, 0.1, 0.14), 0x8a5a2b, x, 1.45, front + 0.03)); }
  for (const x of [-2.3, 2.3]) g.add(part(cyl(0.11, 0.11, H, 8), 0x8a5a2b, x, 0.35 + H / 2, front + 0.75));
  return g;
}

// A roof with two slopes; w across the slopes, d along the ridge, h from eaves to ridge, sitting at y.
export function gable(w, d, h, kind, color, y) {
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

export function banyan() {
  const g = new THREE.Group();
  g.add(part(cyl(0.9, 1.3, 3.5, 10), 0x7a5230, 0, 1.75, 0));
  for (let k = 0; k < 7; k++) { const a = k * 0.9; g.add(part(sph(2.2 - (k % 3) * 0.3, 12, 10), k % 2 ? 0x3fa34d : 0x4fbf55, Math.cos(a) * 2.2, 4.6 + (k % 2), Math.sin(a) * 2.2)); }
  g.add(part(sph(2.6, 12, 10), 0x48b350, 0, 6, 0));
  for (let k = 0; k < 6; k++) { const a = k * 1.05; g.add(part(cyl(0.05, 0.05, 2.5, 4), 0x8a6a40, Math.cos(a) * 2.5, 2.4, Math.sin(a) * 2.5, { outline: 0 })); }
  return g;
}

export function haystack() { // rơm: a round straw dome on a pole
  const g = new THREE.Group();
  const dome = tpart(sph(1.3, 18, 14), 'thatch', '#f2c94c', 0, 0.8, 0, { repeat: 2 }); dome.scale.set(1, 1.15, 1); g.add(dome);
  g.add(part(cyl(0.05, 0.05, 1.2, 5), 0x7a4b1f, 0, 2.4, 0));
  g.add(part(cyl(1.25, 1.35, 0.25, 18), 0xd9a441, 0, 0.12, 0));
  return g;
}

export function buffalo() {
  const b = people.buffalo?.();
  if (b) return b;
  const g = drawnBuffalo(); g.userData.parts = [...g.children]; people.herd.add(g);
  return g;
}
function drawnBuffalo() {
  const g = new THREE.Group();
  const body = part(cap(0.55, 1.1), 0x5b5b66, 0, 0.95, 0); body.rotation.x = Math.PI / 2; g.add(body);
  g.add(part(sph(0.42, 12, 10), 0x5b5b66, 0, 1.15, 1.05));
  g.add(part(sph(0.22, 10, 8), 0x8d8d96, 0, 1.0, 1.42));
  for (const s of [-1, 1]) {
    const horn = part(new THREE.TorusGeometry(0.32, 0.06, 6, 12, Math.PI), 0xe8e0d0, s * 0.18, 1.5, 1.0); horn.rotation.set(0, Math.PI / 2, s * 0.6); g.add(horn);
    g.add(part(sph(0.06, 6, 4), 0x111111, s * 0.2, 1.25, 1.42, { outline: 0 }));
    for (const z of [-0.5, 0.5]) g.add(part(cyl(0.13, 0.13, 0.7, 8), 0x4a4a55, s * 0.3, 0.35, z));
  }
  return g;
}

export function dog() { // the Shiba Inu model once it loads; the drawn dog until then
  const d = people.dog?.();
  if (d) return d;
  const g = drawnDog(); g.userData.parts = [...g.children]; people.dogs.add(g);
  return g;
}
function drawnDog() {
  const g = new THREE.Group();
  const b = part(cap(0.2, 0.4), 0xc98a3a, 0, 0.4, 0); b.rotation.x = Math.PI / 2; g.add(b);
  g.add(part(sph(0.22, 10, 8), 0xc98a3a, 0, 0.6, 0.38));
  for (const s of [-1, 1]) g.add(part(sph(0.09, 6, 4), 0x7a4b1f, s * 0.15, 0.78, 0.34));
  g.add(part(sph(0.06, 6, 4), 0x222222, 0, 0.58, 0.6, { outline: 0 }));
  for (const x of [-0.12, 0.12]) for (const z of [-0.2, 0.2]) g.add(part(cyl(0.05, 0.05, 0.25, 6), 0xc98a3a, x, 0.12, z));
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
    const band = part(new THREE.TorusGeometry(0.3, 0.025, 6, 18), 0xffffff, 0, 0.08, 0, { outline: 0 }); band.rotation.x = Math.PI / 2; g.add(band);
  } else if (kind === 'gao-dua') {
    g.add(part(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col, 0, 0.3, 0));
    const h = part(cyl(0.04, 0.04, 0.55, 6), 0xa0703c, 0.32, 0.35, 0); h.rotation.z = 1; g.add(h);
  } else if (kind === 'trai-buoi') {
    g.add(part(sph(0.3, 16, 12), col, 0, 0.3, 0));
    const leaf = part(sph(0.12, 8, 6), 0x3fae4f, 0.1, 0.6, 0); leaf.scale.set(1.5, 0.4, 0.8); g.add(leaf);
  } else if (kind === 'con-dieu') {
    const k = part(new THREE.OctahedronGeometry(0.34), col, 0, 0.45, 0); k.scale.set(1, 1.3, 0.25); g.add(k);
    for (let i = 0; i < 3; i++) g.add(part(sph(0.06, 6, 4), 0xffd54a, 0, 0.0 - i * 0.12 + 0.05, 0, { outline: 0 }));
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

// Original chibi villager in Vietnamese clothes. outfit: 'ba-ba' (áo bà ba + quần dài), 'ao-dai' (áo dài with
// flower pattern and long front/back panels), 'ba-lo' (kid's tank top + shorts). hat: 'la' | 'coi' | 'khan' | 'none'.
// Once people.js has loaded the animated characters it fills these in, and every chibi becomes one.
export const people = { make: null, animate: null, waiting: new Set(), buffalo: null, herd: new Set(), dog: null, dogs: new Set() };

export function chibi(look = {}) {
  const p = people.make?.(look);
  if (p) return p;
  const g = drawnChibi(look);
  if (!people.make) { g.userData.look = look; g.userData.parts = [...g.children]; people.waiting.add(g); }
  return g;
}

function drawnChibi({ outfit = 'ba-ba', shirt = 0x2f80ed, pants = 0x2b2b3a, hat = 'la', hair = 0x3b2a1e, skin = 0xffdcc0, ring = null, scale = 1, mood = 'happy',
  face = 'tron', eyes = 'tron', brows = mood === 'fierce' ? 'rau' : 'cong', mouth = 'cuoi', hairStyle = 'ngan', blush = true, lips = 0x8a2f2f, beard = 0, old = false } = {}) {
  const g = new THREE.Group();
  const css = `#${shirt.toString(16).padStart(6, '0')}`;
  const top = outfit === 'ba-lo' || outfit === 'hoc-tro' ? 0xf7f7f7 : shirt;
  const legCol = outfit === 'ao-dai' ? 0xffffff : outfit === 'ba-lo' ? shirt : outfit === 'hoc-tro' ? 0x1f4fa8 : outfit === 'tu-than' ? 0x2b2b2b : pants;
  // legs and feet
  const legs = [-0.16, 0.16].map((x) => {
    const l = new THREE.Group(); l.position.set(x, 0.42, 0);
    l.add(part(cyl(0.13, outfit === 'ba-lo' ? 0.13 : 0.15, outfit === 'ba-lo' ? 0.16 : 0.3, 10), legCol, 0, outfit === 'ba-lo' ? -0.04 : -0.14, 0));
    if (outfit === 'ba-lo') l.add(part(cyl(0.08, 0.08, 0.18, 8), skin, 0, -0.2, 0));
    const foot = part(sph(0.12, 10, 8), 0x5a3b22, 0, -0.34, 0.05); foot.scale.set(1, 0.6, 1.4); l.add(foot);
    g.add(l); return l;
  });
  // torso
  const torso = new THREE.Group(); torso.position.y = 0.78; g.add(torso);
  const body = outfit === 'ao-dai' ? tpart(sph(0.4, 20, 16), 'flowers', css, 0, 0, 0) : part(sph(0.4, 20, 16), top);
  body.scale.set(1, 1.05, 0.85); torso.add(body);
  if (outfit === 'ba-ba') {
    torso.add(part(new THREE.BoxGeometry(0.03, 0.62, 0.02), 0x222222, 0, -0.02, 0.33, { outline: 0 }));
    for (let i = 0; i < 4; i++) torso.add(part(sph(0.028, 6, 4), 0xffffff, 0.04, 0.2 - i * 0.13, 0.335, { outline: 0 }));
    for (const x of [-0.2, 0.2]) torso.add(part(new THREE.BoxGeometry(0.15, 0.12, 0.03), top, x, -0.18, 0.3, { outline: 0.15 }));
  }
  if (outfit === 'ao-dai') {
    torso.add(part(cyl(0.16, 0.18, 0.14, 14), shirt, 0, 0.42, 0)); // mandarin collar
    for (const z of [0.2, -0.2]) {
      const panel = tpart(new THREE.BoxGeometry(0.5, 0.62, 0.04), 'flowers', css, 0, -0.55, z, { outline: 0.06 });
      panel.rotation.x = z > 0 ? 0.12 : -0.12; torso.add(panel);
    }
  }
  if (outfit === 'ba-lo') torso.add(part(new THREE.TorusGeometry(0.2, 0.03, 6, 16, Math.PI), top, 0, 0.3, 0.2, { outline: 0 }));
  if (outfit === 'tu-than') { // áo tứ thân: open coat over a yếm, coloured sash, long skirt
    torso.add(part(new THREE.BoxGeometry(0.34, 0.42, 0.04), 0xff6b4a, 0, 0.02, 0.33, { outline: 0.08 }));
    const sash = part(new THREE.TorusGeometry(0.38, 0.05, 6, 24), 0x3fae4f, 0, -0.22, 0); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.85, 1); torso.add(sash);
    torso.add(part(cyl(0.36, 0.48, 0.5, 18), 0x2b2b2b, 0, -0.5, 0));
  }
  if (outfit === 'hoc-tro') { // white shirt, blue trousers, khăn quàng đỏ
    const scarf = part(new THREE.TorusGeometry(0.2, 0.05, 6, 16), 0xda251d, 0, 0.3, 0.03); scarf.rotation.x = Math.PI / 2 - 0.3; torso.add(scarf);
    const tail = part(new THREE.ConeGeometry(0.08, 0.28, 4), 0xda251d, 0.04, 0.12, 0.33, { outline: 0.1 }); tail.rotation.x = Math.PI; torso.add(tail);
    for (let i = 0; i < 3; i++) torso.add(part(sph(0.025, 6, 4), 0xbbbbbb, 0, 0.12 - i * 0.14, 0.34, { outline: 0 }));
  }
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.4, 0.98, 0);
    const sleeve = part(cap(0.085, 0.24), outfit === 'ba-lo' ? skin : outfit === 'ao-dai' ? shirt : top, s * 0.05, -0.17, 0); sleeve.rotation.z = s * 0.3; a.add(sleeve);
    a.add(part(sph(0.085, 8, 6), skin, s * 0.11, -0.36, 0));
    g.add(a); return a;
  });
  // head: face shape, hair style, eyes, brows, mouth, blush, lips
  const head = new THREE.Group(); head.position.y = 1.52; g.add(head);
  const skull = part(sph(0.5, 24, 18), skin);
  skull.scale.set(...({ tron: [1, 1, 1], 'trai-xoan': [0.92, 1.08, 0.97], vuong: [1.06, 0.95, 1] }[face] || [1, 1, 1]));
  head.add(skull);
  if (hairStyle !== 'dinh') {
    const back = part(new THREE.SphereGeometry(0.535, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hair, 0, 0, -0.03); back.rotation.x = -0.95; head.add(back); // tilted back: the hairline sits above the brows
    const fringe = part(new THREE.TorusGeometry(0.36, 0.09, 8, 20, Math.PI), hair, 0, 0.2, 0.3, { outline: 0.04 }); fringe.rotation.x = -0.5; head.add(fringe);
  } else {
    const cap = part(new THREE.SphereGeometry(0.52, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.02, -0.02); cap.rotation.x = -0.3; head.add(cap);
  }
  if (hairStyle === 'bui') head.add(part(sph(0.2, 12, 10), hair, 0, 0.35, -0.4));
  if (hairStyle === 'bim') for (const x of [-0.45, 0.45]) { const b = part(cap(0.11, 0.3), hair, x, -0.3, -0.12); b.rotation.z = x > 0 ? 0.2 : -0.2; head.add(b); head.add(part(sph(0.06, 6, 4), 0xda251d, x * 0.97, -0.08, -0.12, { outline: 0 })); }
  if (hairStyle === 'dai') { const l = part(new THREE.BoxGeometry(0.8, 0.9, 0.12), hair, 0, -0.45, -0.38); head.add(l); }
  faceParts(head, { eyes, brows, mouth, blush, lips, mood, hair });
  if (old) for (const y of [0.24, 0.29]) head.add(part(new THREE.BoxGeometry(0.2, 0.012, 0.01), 0xc79a7a, 0, y, 0.455 - (y - 0.24) * 0.4, { outline: 0 })); // forehead lines
  headGear(head, { hat, hair, hairStyle, beard });
  if (ring !== null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; g.add(r);
  }
  g.userData = { arms, legs, head, torso };
  g.scale.setScalar(scale);
  return g;
}

// Eyes with a highlight, brows, blush and mouth on a head centred at the origin (front at z = 0.46).
// Shared by the drawn chibi and the animated characters, so every face in the game is the same cute one.
export function faceParts(head, { eyes = 'tron', brows = 'cong', mouth = 'cuoi', blush = true, lips = 0x8a2f2f, mood = 'happy', hair = 0x3b2a1e } = {}) {
  for (const x of [-0.18, 0.18]) {
    if (eyes === 'cuoi') {
      const e = part(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI), 0x1d1d1d, x, -0.03, 0.46, { outline: 0 }); head.add(e);
    } else {
      const eye = part(sph(0.085, 12, 10), 0x1d1d1d, x, -0.02, 0.44, { outline: 0 });
      eye.scale.set(eyes === 'dai' ? 1.15 : 0.8, eyes === 'dai' ? 0.8 : 1.15, 0.5); head.add(eye);
      head.add(part(sph(0.03, 6, 4), 0xffffff, x + 0.03, 0.02, 0.49, { outline: 0 }));
      if (eyes === 'mi') { const lash = part(new THREE.BoxGeometry(0.06, 0.018, 0.02), 0x1d1d1d, x + Math.sign(x) * 0.08, 0.05, 0.45, { outline: 0 }); lash.rotation.z = Math.sign(x) * 0.6; head.add(lash); }
    }
    const brow = part(new THREE.BoxGeometry(0.14, brows === 'rau' ? 0.045 : 0.025, 0.02), hair === 0xdddddd ? 0x999999 : 0x3b2a1e, x, 0.13, 0.46, { outline: 0 });
    brow.rotation.z = ({ cong: -0.4, thang: 0, rau: 0.25 }[brows] ?? -0.4) * (x > 0 ? 0.35 : -0.35); head.add(brow);
    if (blush) { const cheek = part(sph(0.08, 8, 6), 0xff8f8f, x * 1.5, -0.14, 0.4, { outline: 0 }); cheek.scale.set(1, 0.55, 0.3); head.add(cheek); }
  }
  let m;
  if (mouth === 'chum') { m = part(sph(0.04, 8, 6), lips, 0, -0.17, 0.47, { outline: 0 }); m.scale.set(1, 0.8, 0.5); }
  else if (mouth === 'ha') { m = part(new THREE.SphereGeometry(0.06, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x6a1f1f, 0, -0.15, 0.46, { outline: 0 }); m.rotation.x = -Math.PI / 2; m.scale.z = 0.5; }
  else if (mouth === 'mim') m = part(new THREE.BoxGeometry(0.1, 0.018, 0.02), lips, 0, -0.17, 0.47, { outline: 0 });
  else { m = part(new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI), lips, 0, -0.17, 0.46, { outline: 0 }); m.rotation.z = mood === 'fierce' ? 0 : Math.PI; }
  head.add(m);
}

// Hats and beards on a head centred at the origin with radius 0.5. Shared by the drawn chibi and the
// animated characters (people.js), which hang the same pieces on their head bone.
export function headGear(head, { hat = 'none', hair = 0x3b2a1e, hairStyle, beard = 0, strap = true } = {}) {
  if (beard) { // moustache and a goatee for the old men
    for (const x of [-1, 1]) { const mo = part(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), beard, x * 0.08, -0.11, 0.47, { outline: 0.02 }); mo.rotation.z = x * 1.25; head.add(mo); }
    const goatee = part(new THREE.ConeGeometry(0.1, 0.3, 10), beard, 0, -0.42, 0.36, { outline: 0.03 }); goatee.rotation.x = Math.PI + 0.35; head.add(goatee);
  }
  if (hat === 'la') {
    const cone = tpart(new THREE.ConeGeometry(1.0, 0.7, 36, 1, true), 'straw', '#f3d27a', 0, 0.55, 0);
    const rim = part(new THREE.TorusGeometry(0.99, 0.025, 6, 36), 0xd9a441, 0, 0.21, 0, { outline: 0 }); rim.rotation.x = Math.PI / 2; head.add(rim);
    cone.material = cone.material.clone(); cone.material.side = THREE.DoubleSide; head.add(cone);
    if (strap) { const s = part(new THREE.TorusGeometry(0.47, 0.015, 6, 24, Math.PI), 0xe8432f, 0, 0, 0.05, { outline: 0 }); s.rotation.set(0, Math.PI / 2, Math.PI); head.add(s); }
  } else if (hat === 'coi') {
    head.add(part(new THREE.SphereGeometry(0.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x6b8e3a, 0, 0.12, 0));
    head.add(part(cyl(0.74, 0.74, 0.05, 24), 0x6b8e3a, 0, 0.12, 0));
  } else if (hat === 'quai-thao') { // nón quai thao: wide shallow dish, short crown, black silk fringe, red ribbons
    const prof = [[0.05, 0.02], [0.45, 0.0], [0.8, 0.05], [1.02, 0.16], [1.05, 0.2], [1.0, 0.18], [0.78, 0.08], [0.45, 0.04], [0.05, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
    const brim = tpart(new THREE.LatheGeometry(prof, 36), 'straw', '#e9c87a', 0, 0.42, 0, { outline: 0.03 });
    brim.material = brim.material.clone(); brim.material.side = THREE.DoubleSide; head.add(brim);
    head.add(tpart(cyl(0.42, 0.48, 0.22, 24), 'straw', '#e0b860', 0, 0.38, 0, { outline: 0.04 }));
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; head.add(part(new THREE.BoxGeometry(0.03, 0.16, 0.015), 0x1d1d1d, Math.cos(a) * 1.02, 0.52, Math.sin(a) * 1.02, { outline: 0, shadow: false })); }
    for (const x of [-0.42, 0.42]) { const rib = part(new THREE.BoxGeometry(0.07, 0.9, 0.02), 0xda251d, x, -0.05, 0.2, { outline: 0.1 }); rib.rotation.z = x > 0 ? -0.08 : 0.08; head.add(rib); }
  } else if (hat === 'khan') {
    const k = tpart(new THREE.TorusGeometry(0.48, 0.1, 8, 24), 'checks', '#f2f2f2', 0, 0.12, 0); k.rotation.x = Math.PI / 2; head.add(k);
  } else if (hairStyle === 'ngan') {
    const tuft = part(sph(0.16, 8, 6), hair, 0, 0.5, -0.05); tuft.scale.set(1, 1.3, 1); head.add(tuft);
  }
}

// Walk cycle: swing arms and legs, small bounce. Idle: gentle breathing.
export function animateChibi(c, t, moving, act, speed = 0) {
  if (c.userData.mixer) return people.animate(c, t, moving, act, speed);
  const { arms, legs, head } = c.userData, s = moving ? Math.sin(t * 12) * 0.6 : 0;
  arms[0].rotation.x = s; arms[1].rotation.x = -s;
  legs[0].rotation.x = -s * 0.8; legs[1].rotation.x = s * 0.8;
  // waddle while walking, breathe while idle
  c.userData.torso.rotation.z = moving ? Math.sin(t * 12) * 0.05 : 0;
  head.position.y = 1.52 + (moving ? Math.abs(Math.sin(t * 12)) * 0.04 : Math.sin(t * 2) * 0.012);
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

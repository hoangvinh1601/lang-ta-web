// Shared cartoon art kit (arena and village use the same look): toon shading in 3 steps,
// dark-brown outlines, soft shadows, sky dome, drifting clouds. Everything is built from code shapes.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export { THREE };
export const TEAM = { 1: 0x2f80ed, 2: 0xeb4b3d };
const INK = 0x3b2a1e;

const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
const mats = new Map();
export function toon(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
  return mats.get(color);
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

// One mesh part with optional cartoon outline (inverted hull) and shadows.
export function part(geo, color, x = 0, y = 0, z = 0, { outline = 0.06, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, toon(color));
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, OUTLINE);
    o.scale.setScalar(1 + outline);
    m.add(o);
  }
  return m;
}
const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const cyl = (t, b, h, s = 12) => new THREE.CylinderGeometry(t, b, h, s);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Renderer, sky, light and shadows shared by every 3D screen.
export function createStage(canvas, { shadowSpan = 24 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe9ff, 60, 140);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying float h; void main(){ vec3 top=vec3(.32,.66,.98), mid=vec3(.62,.86,1.), low=vec3(.93,.97,1.); gl_FragColor=vec4(mix(mix(low,mid,smoothstep(0.,.25,h)),top,smoothstep(.25,.9,h)),1.); }',
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xdff4ff, 0x8fcf6a, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan, near: 1, far: 120 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) c.add(part(sph(2 + Math.random() * 1.5, 12, 8), 0xffffff, k * 2.2 - 3, Math.random(), Math.random() * 1.5, { outline: 0, shadow: false }));
    c.position.set(Math.random() * 160 - 80, 28 + Math.random() * 10, Math.random() * 160 - 80);
    scene.add(c); clouds.push(c);
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48), toon(0x3fb8e6));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.7;
  scene.add(sea);
  let t = 0;
  return {
    renderer, scene, camera, sun,
    // keep the shadow box around what the camera looks at, clouds drifting
    follow(x, z, dt) {
      t += dt;
      sun.position.set(x + 18, 30, z + 12); sun.target.position.set(x, 0, z);
      sky.position.set(x, 0, z);
      for (const c of clouds) { c.position.x += dt * 1.2; if (c.position.x > x + 90) c.position.x = x - 90; }
      sea.position.y = -0.7 + Math.sin(t * 0.8) * 0.05;
    },
    resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    dispose() { renderer.dispose(); },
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

export function house({ wall = 0xfff0c8, roof = 0xc98a3a } = {}) {
  const g = new THREE.Group();
  g.add(part(box(4, 2.2, 3), wall, 0, 1.1, 0));
  const r = part(new THREE.ConeGeometry(3.4, 2, 4), roof, 0, 3.1, 0);
  r.rotation.y = Math.PI / 4; r.scale.z = 0.8; g.add(r);
  g.add(part(box(0.9, 1.4, 0.1), 0x8a5a2b, 0, 0.7, 1.52));
  for (const x of [-1.3, 1.3]) g.add(part(box(0.7, 0.6, 0.1), 0x6ec6ff, x, 1.3, 1.52));
  return g;
}

export function dinh() {
  const g = new THREE.Group();
  g.add(part(box(9, 0.5, 6), 0xd9c39a, 0, 0.25, 0));
  for (const x of [-3.6, -1.2, 1.2, 3.6]) g.add(part(cyl(0.22, 0.22, 2.6, 10), 0xb5302a, x, 1.8, 2.4));
  g.add(part(box(8, 2.6, 4), 0xfff0c8, 0, 1.8, -0.4));
  const roof = part(new THREE.ConeGeometry(6.2, 2.6, 4), 0xc0392b, 0, 4.4, 0);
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

export function haystack() {
  const g = new THREE.Group();
  g.add(part(cyl(0.9, 1.1, 1.2, 12), 0xf2c94c, 0, 0.6, 0));
  g.add(part(new THREE.ConeGeometry(1.0, 1.2, 12), 0xe8b93a, 0, 1.75, 0));
  g.add(part(cyl(0.04, 0.04, 0.6, 4), 0x7a4b1f, 0, 2.5, 0));
  return g;
}

export function buffalo() {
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

export function dog() {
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
  const m = new THREE.Mesh(cyl(0.35, 0.35, 6, 12, true), new THREE.MeshBasicMaterial({ color: TEAM[team], transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  m.position.y = 3;
  return m;
}

// Original chibi villager: one round bean-shaped body in the outfit colour (áo bà ba), a big face,
// tiny hands and feet, and a Vietnamese hat. hat: 'la' (nón lá), 'coi' (nón cối), 'khan' (khăn rằn) or 'none'.
export function chibi({ shirt = 0x2f80ed, pants = 0x2b2b3a, hat = 'la', hair = 0x3b2a1e, skin = 0xffdcc0, ring = null, scale = 1, mood = 'happy' } = {}) {
  const g = new THREE.Group();
  const body = part(sph(0.62, 24, 18), shirt, 0, 0.82, 0, { outline: 0.05 }); body.scale.set(1, 1.18, 0.95); g.add(body);
  g.add(part(sph(0.05, 6, 4), 0xffffff, 0.3, 0.55, 0.5, { outline: 0 }));
  g.add(part(sph(0.05, 6, 4), 0xffffff, 0.34, 0.38, 0.45, { outline: 0 }));
  const legs = [-0.22, 0.22].map((x) => {
    const l = new THREE.Group(); l.position.set(x, 0.18, 0);
    const foot = part(sph(0.17, 10, 8), pants, 0, -0.06, 0.06); foot.scale.set(1, 0.7, 1.3); l.add(foot);
    g.add(l); return l;
  });
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.6, 0.75, 0.05);
    a.add(part(sph(0.15, 10, 8), shirt, s * 0.04, -0.08, 0));
    a.add(part(sph(0.11, 8, 6), skin, s * 0.07, -0.2, 0.04));
    g.add(a); return a;
  });
  const head = new THREE.Group(); head.position.y = 0;
  const face = part(sph(0.44, 22, 16), skin, 0, 1.05, 0.3, { outline: 0.03 }); face.scale.set(1, 0.82, 0.55); head.add(face);
  const fringe = part(new THREE.TorusGeometry(0.36, 0.1, 8, 20, Math.PI), hair, 0, 1.12, 0.38, { outline: 0.04 }); fringe.scale.set(1, 0.75, 0.8); head.add(fringe);
  for (const x of [-0.16, 0.16]) {
    const eye = part(sph(0.075, 10, 8), 0x1d1d1d, x, 1.03, 0.53, { outline: 0 }); eye.scale.set(0.8, 1.1, 0.5); head.add(eye);
    head.add(part(sph(0.026, 6, 4), 0xffffff, x + 0.025, 1.06, 0.57, { outline: 0 }));
    const brow = part(new THREE.BoxGeometry(0.13, 0.025, 0.02), 0x3b2a1e, x, 1.16, 0.53, { outline: 0 });
    brow.rotation.z = (mood === 'fierce' ? 1 : -0.4) * (x > 0 ? 0.35 : -0.35); head.add(brow);
    const cheek = part(sph(0.075, 8, 6), 0xff8f8f, x * 1.55, 0.93, 0.5, { outline: 0 }); cheek.scale.set(1, 0.55, 0.3); head.add(cheek);
  }
  const mouth = part(new THREE.TorusGeometry(0.05, 0.015, 6, 12, Math.PI), 0x8a2f2f, 0, 0.93, 0.55, { outline: 0 });
  mouth.rotation.z = mood === 'fierce' ? 0 : Math.PI; head.add(mouth);
  if (hat === 'la') {
    head.add(part(new THREE.ConeGeometry(0.95, 0.55, 28), 0xf3d27a, 0, 1.92, 0));
    const band = part(new THREE.TorusGeometry(0.68, 0.025, 6, 28), 0xd9a441, 0, 1.73, 0, { outline: 0 }); band.rotation.x = Math.PI / 2; head.add(band);
  } else if (hat === 'coi') {
    head.add(part(new THREE.SphereGeometry(0.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x6b8e3a, 0, 1.6, 0));
    head.add(part(cyl(0.75, 0.75, 0.05, 24), 0x6b8e3a, 0, 1.6, 0));
  } else if (hat === 'khan') {
    const k = part(new THREE.TorusGeometry(0.5, 0.09, 8, 24), 0xd94b3d, 0, 1.5, 0); k.rotation.x = Math.PI / 2; head.add(k);
  } else {
    const tuft = part(sph(0.16, 8, 6), hair, 0, 1.78, 0); tuft.scale.set(1, 1.4, 1); head.add(tuft);
  }
  g.add(head);
  if (ring !== null) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: ring, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; g.add(r);
  }
  g.userData = { arms, legs, head };
  g.scale.setScalar(scale);
  return g;
}

// Walk cycle: swing arms and legs, small bounce. Idle: gentle breathing.
export function animateChibi(c, t, moving) {
  const { arms, legs, head } = c.userData, s = moving ? Math.sin(t * 12) * 0.6 : 0;
  arms[0].rotation.x = s; arms[1].rotation.x = -s;
  legs[0].position.z = s * 0.12; legs[1].position.z = -s * 0.12;
  legs[0].position.y = 0.18 + Math.max(0, s) * 0.08; legs[1].position.y = 0.18 + Math.max(0, -s) * 0.08;
  // waddle while walking, breathe while idle
  c.children[0].rotation.z = moving ? Math.sin(t * 12) * 0.06 : 0;
  head.position.y = moving ? Math.abs(Math.sin(t * 12)) * 0.04 : Math.sin(t * 2) * 0.012;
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

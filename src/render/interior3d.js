import { pixelRatio, shadows } from '../ui/settings.js';
// Inside your house: a room with plaster walls, a tiled floor, a window and the door, and the
// furniture you placed (table and chairs, bamboo bed, altar, Đông Hồ painting, lotus vase, oil lamp).
import { THREE, part, tpart } from './models.js';

const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (t, b, h, s = 12) => new THREE.CylinderGeometry(t, b, h, s);
const WOOD = 0x8a5a2b, DARK = 0x5a3519;

const FURNITURE = {
  'ban-ghe'() {
    const g = new THREE.Group();
    g.add(tpart(B(1.8, 0.12, 1.1), 'planks', '#9a6a3a', 0, 0.85, 0));
    for (const [x, z] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) g.add(part(C(0.05, 0.05, 0.8, 6), WOOD, x, 0.4, z));
    for (const x of [-1.3, 1.3]) {
      g.add(part(B(0.55, 0.08, 0.55), WOOD, x, 0.5, 0));
      for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.add(part(C(0.04, 0.04, 0.5, 6), DARK, x + dx, 0.25, dz));
      g.add(part(B(0.08, 0.6, 0.55), WOOD, x + (x < 0 ? -0.25 : 0.25), 0.8, 0));
    }
    return g;
  },
  'chong-tre'() {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) g.add(part(C(0.07, 0.07, 2.2, 8), 0xc9b35a, 0, 0.5, -0.6 + i * 0.15, { outline: 0.02 })).children.at(-1).rotation.z = Math.PI / 2;
    for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) g.add(part(C(0.06, 0.06, 0.5, 6), 0xa8923f, x, 0.25, z));
    return g;
  },
  'ban-tho'() {
    const g = new THREE.Group();
    g.add(tpart(B(1.8, 1.1, 0.7), 'planks', '#7a2f1f', 0, 0.55, 0));
    g.add(part(B(1.9, 0.08, 0.8), 0xc0392b, 0, 1.14, 0));
    g.add(part(C(0.14, 0.18, 0.25, 12), 0xd4af37, 0, 1.3, 0));
    for (const x of [-0.6, 0.6]) g.add(part(C(0.05, 0.05, 0.5, 8), 0xd4af37, x, 1.4, 0));
    for (const x of [-0.3, 0.3]) g.add(part(new THREE.SphereGeometry(0.12, 10, 8), 0xff8c1a, x, 1.3, 0.15));
    return g;
  },
  'tranh-dong-ho'() { // a framed woodblock-style picture: pigs and lotus in bright folk colours
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192;
    const c = cv.getContext('2d');
    c.fillStyle = '#f4e3c1'; c.fillRect(0, 0, 256, 192);
    c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(110, 120, 70, 42, 0, 0, 7); c.fill();
    c.fillStyle = '#f4e3c1'; for (const [x, y] of [[90, 105], [130, 130], [110, 120]]) { c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); }
    c.fillStyle = '#c0392b'; c.beginPath(); c.arc(200, 60, 26, 0, 7); c.fill();
    c.fillStyle = '#3fae4f'; c.fillRect(196, 84, 8, 60);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    g.add(part(B(1.5, 1.15, 0.06), 0x7a1d16, 0, 0, 0));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1), new THREE.MeshBasicMaterial({ map: tex })); pic.position.z = 0.04; g.add(pic);
    return g;
  },
  'binh-hoa'() {
    const g = new THREE.Group();
    g.add(part(C(0.18, 0.25, 0.6, 14), 0x2f80ed, 0, 0.3, 0));
    for (let i = 0; i < 3; i++) { g.add(part(C(0.02, 0.02, 0.6, 5), 0x3fae4f, (i - 1) * 0.12, 0.85, 0, { outline: 0 })); g.add(part(new THREE.SphereGeometry(0.13, 10, 8), 0xff8fb1, (i - 1) * 0.12, 1.18, 0)); }
    return g;
  },
  'den-dau'() {
    const g = new THREE.Group();
    g.add(part(C(0.12, 0.16, 0.12, 12), 0xd4af37, 0, 0.06, 0));
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.6 })); glass.position.y = 0.25; g.add(glass);
    g.add(part(C(0.05, 0.08, 0.25, 10), 0xffffff, 0, 0.45, 0, { outline: 0 }));
    const light = new THREE.PointLight(0xffc870, 3, 5); light.position.y = 0.35; g.add(light);
    return g;
  },
};
// where each slot stands in the room (the table top is on the table)
const SLOT_AT = { giua: [0, 0, 0.3, 0], 'goc-trai': [-2.6, 0, 1.2, Math.PI / 2], 'goc-phai': [2.9, 0, 1.8, 0], 'tuong-sau': [0, 0, -2.4, 0], 'tuong-trai': [-3.45, 1.9, -0.6, Math.PI / 2], ban: [0.4, 0.91, 0.3, 0] };

export function createInterior(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = shadows();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf6ead2);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50); camera.position.set(0, 4.6, 6.4); camera.lookAt(0, 0.8, -0.4);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xb08a60, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); sun.position.set(3, 6, 4); sun.castShadow = true; scene.add(sun);
  const floor = tpart(B(7, 0.1, 5.4), 'tiles', '#c4522f', 0, -0.05, 0, { repeat: 3 }); floor.receiveShadow = true; scene.add(floor);
  scene.add(tpart(B(7, 3, 0.15), 'plaster', '#fff0c8', 0, 1.5, -2.75));
  scene.add(tpart(B(0.15, 3, 5.4), 'plaster', '#fff0c8', -3.55, 1.5, 0));
  scene.add(tpart(B(0.15, 3, 5.4), 'plaster', '#fff0c8', 3.55, 1.5, 0));
  scene.add(part(B(1.2, 0.9, 0.05), 0x6ec6ff, 2, 1.9, -2.66)); scene.add(part(B(1.1, 2.1, 0.06), WOOD, 3.47, 1.05, 1.2).rotateY(Math.PI / 2));
  const placed = new THREE.Group(); scene.add(placed);
  function show(decor) {
    placed.traverse((o) => o.geometry?.dispose()); placed.clear();
    for (const [slot, item] of Object.entries(decor)) {
      const o = FURNITURE[item]?.(); if (!o) continue;
      const [x, y, z, ry] = SLOT_AT[slot]; o.position.set(x, slot === 'ban' && !decor.giua ? 0 : y, z); o.rotation.y = ry; placed.add(o);
    }
    renderer.render(scene, camera);
  }
  return {
    show,
    resize(w, h) { renderer.setPixelRatio(pixelRatio(w, h)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); },
    dispose() { globalThis.langtaGuard?.bye(canvas); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

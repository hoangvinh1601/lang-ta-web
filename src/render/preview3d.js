import { pixelRatio } from '../ui/settings.js';
// Turntable preview for the character creator. It lives only while the creator is open.
import { THREE, smallPainter, giveBack } from './models.js';
import { chibi, animateChibi } from './people.js';

export function createPreview(place) {
  const renderer = smallPainter(), canvas = renderer.domElement; place.append(canvas); renderer.setPixelRatio(pixelRatio());
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.6, 5.2); camera.lookAt(0, 1.05, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8e0a0, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2); sun.position.set(2, 4, 3); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: 0x9dcf5e }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  let model = null, yaw = 0.3, frame = 0, t = 0, last = 0, drag = null;
  place.onpointerdown = (e) => { drag = e.clientX; };
  place.onpointermove = (e) => { if (drag !== null) { yaw += (e.clientX - drag) * 0.01; drag = e.clientX; } };
  place.onpointerup = place.onpointerleave = () => { drag = null; };

  function loop(now) {
    t += Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (model) { model.rotation.y = yaw; animateChibi(model, t, false); }
    const w = place.clientWidth, h = place.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);
  return {
    show(avatar) { if (model) giveBack(model); model = chibi(avatar); scene.add(model); },
    dispose() { cancelAnimationFrame(frame); giveBack(scene); },
  };
}

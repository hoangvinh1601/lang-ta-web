// Keyboard + on-screen joystick, shared by the village and the arena.
export const keys = new Set();
// Every key the game listens to comes through here: while you type, letters are only letters (Escape still closes).
export const onKey = (f) => addEventListener('keydown', (e) => { if (e.code === 'Escape' || !e.target.closest?.('input, textarea, select')) f(e); });
onKey((e) => keys.add(e.code));
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
// The names of keys in the words on the screen (<kbd>) are there for who has a keyboard: gone at the first touch, back at the next key.
const byTouch = (on) => document.documentElement.classList.toggle('touch', on);
byTouch(matchMedia('(hover: none)').matches); addEventListener('keydown', () => byTouch(false), true); addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') byTouch(true); }, true);

export function makeStick(el) {
  const s = { x: 0, y: 0 }, knob = el.firstElementChild;
  const move = (e) => {
    const r = el.getBoundingClientRect(), max = r.width / 2;
    let x = e.clientX - r.left - max, y = e.clientY - r.top - max;
    const d = Math.hypot(x, y);
    if (d > max) { x *= max / d; y *= max / d; }
    s.x = x / max; s.y = y / max;
    knob.style.transform = `translate(${x * 0.6}px,${y * 0.6}px)`;
  };
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); move(e); };
  el.onpointermove = (e) => { if (el.hasPointerCapture(e.pointerId)) move(e); };
  el.onpointerup = el.onpointercancel = () => { s.x = s.y = 0; knob.style.transform = ''; };
  return s;
}

// Movement relative to the camera. Q/E turn the camera; returns [mx, mz] in world space.
export function steer(view, stick, dt) {
  if (keys.has('KeyQ')) view.yaw += dt * 2.2;
  if (keys.has('KeyE')) view.yaw -= dt * 2.2;
  const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y;
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x;
  const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw); // right = (-fz, fx)
  return [fx * fwd - fz * side, fz * fwd + fx * side];
}

// Drag on a canvas turns the camera; a short tap calls onTap.
export function dragToTurn(canvas, getView, onTap) {
  let drag = null;
  canvas.onpointerdown = (e) => { drag = { x: e.clientX, moved: 0 }; canvas.setPointerCapture?.(e.pointerId); };
  canvas.onpointermove = (e) => {
    const v = getView();
    if (!drag || !v) return;
    v.yaw -= (e.clientX - drag.x) * 0.008; drag.moved += Math.abs(e.clientX - drag.x); drag.x = e.clientX;
  };
  canvas.onpointerup = (e) => { if (drag && drag.moved < 6) onTap(e); drag = null; };
}

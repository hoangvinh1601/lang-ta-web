// First screen: walk around the village, talk to villagers, Tí Lém opens Caro.
import { createVillageView } from '../render/village3d.js';
import { NPCS, SPAWN, ANNOUNCEMENTS, LOA, npcPos, stepPlayer, nearestNpc, activity } from '../game/village.js';
import { keys, makeStick, steer, dragToTurn } from './input.js';
import { GAMES } from '../core/modes.js';

const GAME_NAME = Object.fromEntries(Object.entries(GAMES).map(([k, v]) => [k, v.name]));

const pickLine = (n) => n.lines[Math.floor(Math.random() * n.lines.length)];

export function createVillage({ onGame, onMenu, onEnter, onAvatar }) {
  const root = document.querySelector('#village'), canvas = root.querySelector('canvas');
  const view = createVillageView(canvas);
  const stick = makeStick(root.querySelector('.stick'));
  const talkBtn = root.querySelector('#talk'), layer = root.querySelector('.bubbles');
  const s = { t: 0, player: { ...SPAWN }, moving: false, intro: true };
  const bubbles = new Map();
  let running = false, active = true, last = 0, frame = 0, nextChat = 3, nextLoa = 8, near = null;

  function say(id, text, secs = 4) {
    let b = bubbles.get(id);
    if (!b) { b = { el: Object.assign(document.createElement('div'), { className: 'bubble' }) }; layer.append(b.el); bubbles.set(id, b); }
    b.el.textContent = text; b.until = s.t + secs; b.el.hidden = false;
  }

  // Busy villagers finish their work first (jump rope, newspaper, cooking…).
  function interact(n) {
    const a = activity(n, s.t);
    if (a.busy) { say(n.id, `${n.wait} (còn ${Math.ceil(a.left)} giây)`, 3); return; }
    say(n.id, pickLine(n), 5);
    if (n.game) setTimeout(() => running && onGame(n.game), 1200);
  }

  talkBtn.onclick = () => near && interact(near);
  root.querySelector('#enter').onclick = () => { s.intro = false; root.classList.remove('intro'); onEnter(); };
  root.querySelector('#avatar-btn').onclick = onAvatar;
  root.querySelector('#quick').onclick = () => { s.intro = false; root.classList.remove('intro'); onMenu(); };
  root.querySelector('#menu-btn').onclick = onMenu;
  addEventListener('keydown', (e) => { if (running && active && !s.intro && (e.code === 'Enter' || e.code === 'Space') && near) { e.preventDefault(); interact(near); } });
  dragToTurn(canvas, () => (s.intro ? null : view.view), (e) => {
    const id = view.pickNpc(e.clientX, e.clientY), n = NPCS.find((x) => x.id === id);
    if (!n) return;
    const q = npcPos(n, s.t);
    if (Math.hypot(q.x - s.player.x, q.z - s.player.z) < 6) interact(n); else say(n.id, 'Lại đây chơi nè!', 2.5);
  });

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now; s.t += dt;
    if (!s.intro && active) {
      const [mx, mz] = steer(view.view, stick, dt);
      s.moving = Math.hypot(mx, mz) > 0.05;
      const step = stepPlayer(s.player, mx, mz, dt, s.t);
      s.player = step.p;
      if (step.event?.type === 'rope') say(step.event.npc, 'Ui da! Dây đang quay mà, đợi tụi em nghỉ đã!', 2.5);
    }
    chatter();
    view.draw(s, dt);
    near = s.intro || !active ? null : nearestNpc(s.player, s.t);
    talkBtn.hidden = !near;
    if (near) talkBtn.textContent = near.game ? `Chơi ${GAME_NAME[near.game]} với ${near.name}` : `Nói chuyện với ${near.name}`;
    placeBubbles();
    frame = requestAnimationFrame(tick);
  }

  // Villagers chat on their own and the loa xã makes announcements, so the village feels alive.
  function chatter() {
    if (s.t > nextChat) {
      // someone near the player says something
      const near = NPCS.filter((n) => { const q = npcPos(n, s.t); return Math.hypot(q.x - s.player.x, q.z - s.player.z) < 30; });
      const n = near[Math.floor(Math.random() * near.length)];
      if (n) say(n.id, activity(n, s.t).busy ? `Đang ${n.activity.name}…` : pickLine(n), 3.5);
      nextChat = s.t + 3 + Math.random() * 2;
    }
    if (s.t > nextLoa && Math.hypot(LOA.x - s.player.x, LOA.z - s.player.z) < 45) { say('loa', ANNOUNCEMENTS[Math.floor(Math.random() * ANNOUNCEMENTS.length)], 6); nextLoa = s.t + 22; }
  }

  function placeBubbles() {
    for (const [id, b] of bubbles) {
      if (s.t > b.until) { b.el.hidden = true; continue; }
      const n = NPCS.find((x) => x.id === id), q = n ? npcPos(n, s.t) : LOA;
      const p = view.screenPos(q.x, n ? (n.bicycle ? 3.4 : 2.9) : 6.6, q.z);
      b.el.hidden = !p.visible;
      b.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    }
  }

  const resize = () => view.resize(innerWidth, innerHeight);
  addEventListener('resize', resize);
  resize();

  return {
    resume() { if (running) return; running = true; root.hidden = false; keys.clear(); last = performance.now(); frame = requestAnimationFrame(tick); },
    pause() { running = false; cancelAnimationFrame(frame); root.hidden = true; },
    // false while a menu covers the village: it keeps living but ignores the player's keys
    setActive(on) { active = on; if (!on) s.moving = false; },
    setAvatar: (av) => view.setAvatar(av),
  };
}

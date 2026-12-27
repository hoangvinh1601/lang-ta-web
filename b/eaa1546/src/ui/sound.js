import { read, write } from '../game/store.js';
// Background music (Pixabay tracks, compressed to small mono mp3) and a few Kenney RPG Audio sounds (CC0).
// Music starts on the first tap or key (browsers block sound before that); the choice is kept on this device.
const BASE = new URL('../../assets/audio/', import.meta.url);
export const TRACKS = [
  ['bai-1', 'Sáo trúc'], ['bai-2', 'Làng quê lãng mạn'], ['bai-3', 'Việt Nam tươi sáng'],
  ['bai-4', 'Mặt hồ chiều'], ['bai-5', 'Hành trình Việt Nam'], ['bai-6', 'Khúc trống ra trận'],
];
const SFX = {
  step: ['footstep00', 'footstep02', 'footstep04', 'footstep06'], coin: ['handleCoins', 'handleCoins2'],
  page: ['bookFlip1'], door: ['doorOpen_1'], drop: ['dropLeather'],
  bell: ['bell'], splash: ['splash'], ...Object.fromEntries(['rustle', 'quack', 'bark', 'moo', 'knock', 'clink', 'drum', 'cheer'].map((k) => [k, [k]])), // ours: tools/sounds.py
};
const music = new Audio(); music.loop = true; music.volume = 0.35;
let sfxVol = 1;
export function setVolumes(m, f) { music.volume = m; sfxVol = f * 2; }
let pick = Number(read('music')), started = false;
if (pick !== -1 && !TRACKS[pick]) pick = 0;
const players = new Map(); // sound -> its players, used again once they are done

function playTrack() {
  if (pick < 0) { music.pause(); return; }
  const src = new URL(`music/${TRACKS[pick][0]}.mp3`, BASE).href; if (music.src !== src) music.src = src;
  music.play().catch(() => {});
}

// Next track, then off, then the first again. Returns the label to show on the button.
export function nextTrack() {
  pick = pick + 1 >= TRACKS.length ? -1 : pick + 1;
  write('music', pick); started = true; playTrack();
  return trackLabel();
}
export const trackLabel = () => (pick < 0 ? 'Nhạc: tắt' : `Nhạc: ${TRACKS[pick][1]}`);

export function sound(kind, volume = 0.5) {
  const list = SFX[kind]; if (!list) return;
  const name = list[(Math.random() * list.length) | 0];
  if (!players.has(name)) players.set(name, []);
  let a = players.get(name).find((x) => x.paused);
  if (!a) players.get(name).push(a = new Audio(new URL(`sfx/${name}.mp3`, BASE).href));
  a.volume = Math.min(1, volume * sfxVol); a.play().catch(() => {});
}

// quiet while the tab is hidden, or the game is played in another window (src/guard.js)
for (const what of ['visibilitychange', 'langta-luot']) addEventListener(what, () => { if (document.hidden || globalThis.langtaGuard?.mine === false) music.pause(); else if (started) playTrack(); });
const start = () => { if (!started) { started = true; playTrack(); } };
addEventListener('pointerdown', start, { once: true });
addEventListener('keydown', start, { once: true });

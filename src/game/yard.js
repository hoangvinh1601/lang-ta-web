// The yard while a game is on: who stands round it and cheers, and where you may walk when the game leaves you free. The games'
// own rules know nothing of this: it only reads what they show (a snapshot), so it can never spoil a match, here or online.
// Places are metres from the yard's middle (village.js GREEN), you playing towards -z. The Godot build reads the same tables.
import { NPCS, GREEN, BODY, npcPos, walk } from './village.js';
import { MARGIN } from './arena.js';

// ---- who cheers ---- seats: [x, z], the first half for team 1, the rest for team 2; drum: the big drum and whoever beats it stand there
const ARC = [[-4.4, -3.4], [-5.9, -2.2], [-3, -4.4], [-7.1, -0.7], [4.4, -3.4], [5.9, -2.2], [3, -4.4], [7.1, -0.7]];
export const STANDS = {
  'keo-co': { seats: [[-3, -3.4], [-4.6, -3.1], [-6.2, -3.3], [-7.7, -2.8], [3, -3.4], [4.6, -3.1], [6.2, -3.3], [7.7, -2.8]], drum: [0, -3.9] },
  'nem-con': { seats: ARC, drum: [-7.4, -4.2] },
  'nhay-day': { seats: ARC.map(([x, z]) => [x * 1.06, z - 1.6]), drum: [0, -6] },
  'o-an-quan': { seats: ARC.map(([x, z]) => [x * 1.12, z - 2]), drum: [0, -6.6] }, 'co-ganh': { seats: ARC.map(([x, z]) => [x * 1.12, z - 2.4]), drum: [0, -7] },
};
// round the Caro field: along both sides of it, out of the way of who walks there and of the camera behind them
export const fieldStands = (n) => { const w = MARGIN + 1.7, at = [0.5, 0.32, 0.68, 0.14]; return { seats: [-w, n + w].flatMap((x) => at.map((k) => [x, n * k])), drum: [n + w + 0.4, n * 0.94] }; };
// Villagers who can leave their place: nothing goes about with them, or hangs on them. The nearest come first.
const free = (n) => !(n.buffalo || n.jump || n.paper || n.cooking || n.kite || n.fishing || n.carryPole || n.bicycle);
export const fansFor = (game) => { const [x, z] = GREEN[game] || [0, 0]; return NPCS.filter(free).map((n) => { const q = npcPos(n, 0); return [n, Math.hypot(q.x - x, q.z - z)]; }).sort((a, b) => a[1] - b[1]).slice(0, 9).map(([n]) => n.id); }; // eight seats and a drummer

// ---- what they answer to ---- on: what happened; side: who does it, 'own' (those for the team it was good for) or 'all'; act: a move
// of chibi.glb; secs: how long; drum: strokes; sound (ui/sound.js); say: one of them shouts it. rest: what they do in between.
export const CHEERS = [
  { on: 'start', side: 'all', act: 'cheer', secs: 1.6, drum: 3, say: ['Bắt đầu rồi bà con ơi!', 'Lại coi, lại coi!'] },
  { on: 'beat', side: 'own', act: 'cheer', secs: 0.7, drum: 1, say: ['Dô ta nào!', 'Hai ba, dô!', 'Kéo mạnh lên!'] },
  { on: 'gain', side: 'own', act: 'cheer', secs: 1.8, drum: 2, sound: 'cheer', say: ['Hay quá!', 'Ăn đậm rồi!', 'Cố lên, sắp được rồi!'] },
  { on: 'hit', side: 'own', act: 'cheer', secs: 2.2, drum: 3, sound: 'cheer', say: ['Trúng rồi!', 'Lọt vòng rồi, giỏi quá!'] },
  { on: 'miss', side: 'all', act: 'clap', secs: 1.2, say: ['Hụt chút xíu!', 'Tiếc ghê, ném lại nghen!'] },
  { on: 'slip', side: 'all', act: 'jump', secs: 0.8, say: ['Ui, trượt chân rồi!', 'Đứng dậy, kéo tiếp!'] },
  { on: 'out', side: 'all', act: 'jump', secs: 0.8, say: ['Vướng dây rồi!', 'Úi chà, mất một người!'] },
  { on: 'round', side: 'all', act: 'clap', secs: 1.5, drum: 2, say: ['Đều quá, đều quá!', 'Chưa ai chịu thua hết!'] },
  { on: 'won', side: 'own', act: 'cheer', secs: 6, drum: 6, sound: 'cheer', say: ['Đội {đội} thắng rồi!', 'Hoan hô đội {đội}!'] },
  { on: 'draw', side: 'all', act: 'clap', secs: 4, drum: 3, say: ['Hai bên ngang tài ngang sức!'] },
  { on: 'visit', side: 'one', act: 'wave', secs: 1.6, say: ['Chơi hay lắm!', 'Cố lên nghen!', 'Bà con coi từ nãy giờ đó!'] }, // you come by while the game goes on without you
  { on: 'rest', side: 'all', act: 'clap', secs: 1.4, every: 5 },
];

// What the people round the yard have just seen, from one snapshot to the next: [[what, team it was good for (0: nobody's)], …]
export function watch(w, s) {
  const S = s.s || {}, count = (f) => s.players.filter(f).length, now = { over: s.over, moves: s.moveNo };
  if (s.game === 'keo-co') { now.beat = S.pause > 0 ? w.beat : Math.floor(S.beat); now.rope = Math.trunc(S.rope); now.slip = s.players.filter((p) => S.p?.[p.id]?.slip > 0).map((p) => p.team); }
  if (s.game === 'nem-con') { now.landed = S.throws.length - (S.ball && S.ball.t < 1.1 ? 1 : 0); }
  if (s.game === 'nhay-day') { now.out = count((p) => S.out[p.id]); now.jumps = S.jumps; }
  if (s.game === 'o-an-quan') now.score = { ...S.score }; if (s.game === 'co-ganh') now.score = [0, 1, 2].map((t) => S.b.filter((v) => v === t).length);
  if (s.board) now.stones = [...s.board].filter((c) => c !== '0' && c !== '.').length;
  const was = { ...w }, out = []; Object.assign(w, now); if (was.over === undefined) return [['start', 0]];
  if (now.over && !was.over) return [s.winner ? ['won', s.winner] : ['draw', 0]]; if (now.over) return [];
  if (now.slip?.length > was.slip?.length) out.push(['slip', 3 - now.slip.at(-1)]);
  if (now.rope !== was.rope && Math.abs(now.rope) > Math.abs(was.rope)) out.push(['gain', now.rope < 0 ? 1 : 2]);
  if (now.beat > was.beat && now.beat % 4 === 0) out.push(['beat', now.beat % 8 ? 1 : 2]);
  if (now.landed > was.landed) { const b = S.throws[now.landed - 1]; out.push([b.hit ? 'hit' : 'miss', b.team]); }
  if (now.out > was.out) out.push(['out', 0]); else if (now.jumps > was.jumps && now.jumps % 5 === 0) out.push(['round', 0]);
  if (now.score) for (const t of [1, 2]) if (now.score[t] - was.score[t] >= (s.game === 'co-ganh' ? 1 : 5)) out.push(['gain', t]);
  if (now.stones > was.stones && now.stones % 4 === 0) out.push(['round', 0]);
  return out;
}

// ---- walking about ---- Is your body your own just now? Never while the game needs it: your hands on the rope, your throw, your jump.
export function atLarge(s, me) {
  if (s.over) return true; if (s.game === 'nem-con') return s.current !== me; if (s.game === 'nhay-day') return !!s.s.out[me]; return ['o-an-quan', 'co-ganh'].includes(s.game); // you may get up from the table: nobody plays for you meanwhile
}
export const REACH = 10; // metres from the middle, no further
// What stands in the yard itself, as discs [x, z, r]
export const INWAY = {
  'keo-co': [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((x) => [x, 0, 0.75]), 'nem-con': [[0, -7, 0.5]], 'nhay-day': [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => [x, 0, 0.9]),
  'o-an-quan': [-5, -3, -1, 1, 3, 5].flatMap((x) => [[x, -1.4, 1.5], [x, 1.4, 1.5]]), 'co-ganh': [-2.4, 0, 2.4].flatMap((x) => [-2.4, 0, 2.4].map((z) => [x, z, 1.7])),
};
// One step about the yard: the village's own walking (village.js), kept near the game and out of what stands in it. p in village places.
export function roam(p, mx, mz, dt, t, game) {
  const [gx, gz] = GREEN[game], { p: q } = walk(p, mx, mz, dt, t), St = STANDS[game], push = (x, z, r) => { const dx = q.x - gx - x, dz = q.z - gz - z, d = Math.hypot(dx, dz) || 1e-3; if (d < r) { q.x = gx + x + dx / d * r; q.z = gz + z + dz / d * r; } };
  for (const [x, z, r] of INWAY[game]) push(x, z, r + 0.3); for (const [x, z] of [...St.seats, St.drum]) push(x, z, BODY * 2); // as clear of each other as in the village
  const x = q.x - gx, z = q.z - gz, d = Math.hypot(x, z); if (d > REACH) { q.x = gx + x / d * REACH; q.z = gz + z / d * REACH; } return q;
}
export const START = { 'keo-co': [0, 2.4], 'nem-con': null, 'nhay-day': null, 'o-an-quan': [1.4, 4.6], 'co-ganh': [1.4, 5.4] }; // where you get up from, when the game does not show you standing

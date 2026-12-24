// The village answers you. What you do becomes a word (went into the water, stood in the lettuce, bumped into someone, climbed,
// won…); the tables here say who or what answers to it, and how: a line to say, a move of the body, a sound, a shake.
// To give somebody or something new an answer, add a row. The Godot build reads the same tables from village.json.
import { NPCS, PROPS, PATCHES, SOIL, SPOTS, npcPos, activity, groundY } from './village.js';

// ---- people ----
// on: what happened. who: one villager's id, or 'kid', 'old', 'any'; a row for one person goes before a row for many.
// within: how near they must be to notice, metres. act: a move of chibi.glb, or 'dodge' (a step out of your way). cool: seconds before the
// same person answers to the same thing again. home: nobody near enough? Then it is called from inside the house it belongs to.
export const ANSWERS = [
  { on: 'bed', who: 'any', within: 14, act: 'scold', cool: 7, home: true, say: ['Trời đất ơi, giẫm nát luống rau người ta rồi!', 'Ê ê, bước ra khỏi luống rau mau!', 'Rau mới lớn mà giẫm vậy hả? Đi vòng ngoài giùm!'] },
  { on: 'bed', who: 'kid', within: 14, act: 'scold', cool: 7, home: true, say: ['Méc bà nè, có người giẫm rau kìa!', 'Ui, hư hết rau rồi kìa!'] },
  { on: 'rice', who: 'ong-bay', within: 60, act: 'scold', cool: 9, say: ['Lúa của tui! Lên bờ mà đi con ơi!', 'Giẫm vậy mùa này lấy gì mà ăn!', 'Đi trên bờ ruộng đó, đừng lội vô lúa nghen!'] },
  { on: 'rice', who: 'any', within: 14, act: 'scold', cool: 9, say: ['Lúa người ta đang trổ, lên bờ đi con!'] },
  { on: 'plot', who: 'any', within: 12, act: 'yes', cool: 25, say: ['Rau của mình mà giẫm vậy, coi chừng hư nghen!'] },
  { on: 'swim', who: 'be-na', within: 16, act: 'scold', cool: 20, say: ['Bơi nhẹ thôi, cá chạy hết trơn rồi!'] },
  { on: 'swim', who: 'bac-chai', within: 20, act: 'wave', cool: 20, say: ['Bơi giỏi dữ ta! Mai theo bác ra khơi nghen!'] },
  { on: 'swim', who: 'kid', within: 18, act: 'cheer', cool: 20, say: ['Cho em bơi chung với!'] },
  { on: 'swim', who: 'any', within: 18, act: 'wave', cool: 20, say: ['Nước sâu đó, bơi cẩn thận nghen!', 'Tắm sông mát hông con?'] },
  { on: 'wade', who: 'any', within: 12, act: 'yes', cool: 25, say: ['Lội nước coi chừng trơn nghen!', 'Ướt hết quần rồi kìa!'] },
  { on: 'climb', who: 'kid', within: 16, act: 'cheer', cool: 15, say: ['Leo giỏi quá! Cho em leo với!'] },
  { on: 'climb', who: 'any', within: 16, act: 'scold', cool: 15, say: ['Leo cẩn thận, té gãy tay bây giờ!', 'Bám cho chắc nghen con!'] },
  { on: 'leap', who: 'any', within: 16, act: 'jump', cool: 12, say: ['Hết hồn! Nhảy từ trên cây xuống luôn!', 'Trời ơi, làm giật cả mình!'] },
  { on: 'hop', who: 'kid', within: 5, act: 'jump', cool: 18, say: ['Nhảy cao dữ! Em cũng nhảy nè!'] },
  { on: 'race', who: 'kid', within: 5, act: 'cheer', cool: 20, say: ['Chạy lẹ quá, chờ em với!'] },
  { on: 'race', who: 'any', within: 4, act: 'dodge', cool: 20, say: ['Chạy đâu mà lẹ dữ vậy?', 'Từ từ thôi, coi chừng té!'] },
  { on: 'bump', who: 'kid', within: 3, act: 'dodge', cool: 5, say: ['Ui da! Đụng trúng em rồi!', 'Chơi đuổi bắt hả?'] },
  { on: 'bump', who: 'old', within: 3, act: 'dodge', cool: 5, say: ['Đi đứng cẩn thận chút con.', 'Từ từ thôi cháu, ông bà già rồi!'] },
  { on: 'bump', who: 'any', within: 3, act: 'dodge', cool: 5, say: ['Ấy, đụng nhau rồi!', 'Xin lỗi nghen, để tui né qua.'] },
  { on: 'block', who: 'chu-tu', within: 6, act: 'wave', cool: 12, say: ['Reng reng! Cho chú qua với con ơi!', 'Nhường đường cho chú đi giao báo chút nghen!'] }, // you stand in their way
  { on: 'block', who: 'ong-bay', within: 8, act: 'wave', cool: 12, say: ['Tránh cho trâu nó qua con ơi!'] },
  { on: 'block', who: 'any', within: 6, act: 'wave', cool: 12, say: ['Cho tui đi nhờ chút nghen!', 'Tránh giùm chút xíu nghen!'] },
  { on: 'near', who: 'kid', within: 4.5, act: 'wave', cool: 60, say: ['Anh chị ơi, chơi với tụi em đi!', 'A, tới rồi kìa!'] },
  { on: 'near', who: 'old', within: 4.5, act: 'yes', cool: 60, say: ['Khỏe hông cháu?', 'Cháu đi đâu đó?', 'Ghé chơi hả cháu?'] },
  { on: 'near', who: 'any', within: 4.5, act: 'wave', cool: 60, say: ['Đi đâu đó?', 'Ghé chơi nè!', 'Bữa nay rảnh hả?'] },
  { on: 'won', who: 'any', within: 40, act: 'cheer', cool: 1, crowd: 6, say: ['Thắng rồi! Giỏi quá!', 'Coi mà đã con mắt luôn!', 'Làng mình có cao thủ rồi!'] },
  { on: 'lost', who: 'any', within: 40, act: 'clap', cool: 1, crowd: 3, say: ['Thua keo này ta bày keo khác!', 'Chơi vậy là hay rồi, làm ván nữa đi!'] },
];
// ---- what they say of their own accord ---- each line once in `again` seconds, whoever says it; a person waits `rest` seconds before the next
export const TALK = { again: 180, rest: 14, pause: [5, 4],
  kid: ['Chiều nay thả diều hông?', 'Má dặn về trước lúc nấu cơm.', 'Nãy em thấy con chuồn chuồn bự lắm!', 'Đố anh chị cây gì cao nhất làng?', 'Mai được nghỉ học, đã ghê!', 'Em mới tập bơi được một khúc rồi đó.', 'Ai chơi năm mười hông?', 'Trên đình có ổ chim sẻ kìa!'],
  old: ['Trời này chắc chiều có mưa.', 'Hồi xưa cây đa này nhỏ xíu hà.', 'Đêm qua ếch kêu râm ran.', 'Sắp tới hội làng rồi đó con.', 'Uống miếng trà cho ấm bụng.', 'Tụi nhỏ bây giờ lanh ghê.', 'Lúa trổ đều vầy là được mùa.', 'Đi đâu cũng nhớ về ăn cơm nghen.'],
  any: ['Bữa nay chợ đông dữ!', 'Nước sông bữa nay trong ghê.', 'Rau muống nhà tui lên xanh mướt.', 'Hôm nào rảnh ghé nhà chơi nghen!', 'Gió mát quá, muốn ngủ luôn.', 'Nghe nói tối nay có hát quan họ đó.', 'Cá dưới sông dạo này nhiều lắm.', 'Làm lẹ còn về nấu cơm nữa.'] };
// Their own lines only when they have time for you; '' when everything has been said lately.
export function chat(R, n, t, rand = Math.random) {
  if (t < (R.spoke[n.id] || 0)) return ''; const fresh = [...(activity(n, t).busy ? [] : n.lines), ...TALK[KIND_OF[n.id]]].filter((l) => !(t < R.said[l])); if (!fresh.length) return '';
  const line = fresh[Math.floor(rand() * fresh.length)]; R.said[line] = t + TALK.again; R.spoke[n.id] = t + TALK.rest; return line;
}
// ---- things you walk into ---- shake: how far it rocks; sound: ui/sound.js
export const THINGS = {
  haystack: { shake: 0.5, sound: 'rustle' }, dua: { shake: 0.35, sound: 'rustle' }, tron: { shake: 0.5, sound: 'rustle' }, 'fruit-tree': { shake: 0.5, sound: 'rustle' }, banyan: { shake: 0.2, sound: 'rustle' }, bui: { shake: 1.6, sound: 'rustle' },
  pots: { shake: 0.8, sound: 'clink' }, 'caro-table': { shake: 0.7, sound: 'knock' }, 'oaq-board': { shake: 0.7, sound: 'knock' }, bench: { shake: 0.5, sound: 'knock' }, chong: { shake: 0.5, sound: 'knock' }, swing: { shake: 0.2, sound: 'knock' }, stall: { shake: 0.25, sound: 'knock' }, sign: { shake: 0.6, sound: 'knock' }, loa: { shake: 0.25, sound: 'clink' }, flag: { shake: 0.3, sound: 'clink' },
  'hat-rack': { shake: 0.6, sound: 'knock' }, 'painting-stall': { shake: 0.5, sound: 'knock' }, calligraphy: { shake: 0.5, sound: 'knock' }, 'code-stall': { shake: 0.4, sound: 'knock' }, boat: { shake: 1.2, sound: 'splash' }, bell: { shake: 0.1, sound: 'bell' }, stove: { shake: 0.4, sound: 'clink' },
};
// ---- things you can use, standing within `range` ---- sit: where you sit down; act: game/acts.js
export const USES = {
  bell: { range: 2.6, label: 'Đánh chuông', say: 'Boong… boong…', sound: 'bell' }, swing: { range: 2, label: 'Đánh đu', say: 'Đu cao nào!', sit: 'swing' },
  chong: { range: 1.9, label: 'Ngồi nghỉ', sit: 'bed', top: 0.54 }, bench: { range: 1.9, label: 'Ngồi nghỉ', sit: 'bed', top: 0.54, side: 0.5 }, // top: how high the bamboo is; side: beside whoever sits there
  boat: { range: 3.4, label: 'Ngồi thuyền', say: 'Hò ơ… thuyền ơi!', sit: 'boat', at: -1.2 },
  well: { range: 3, label: 'Múc nước giếng uống', say: 'Nước giếng mát rượi!', sound: 'splash', act: 'drink' },
};
// ---- animals ---- keep: how far they stay from you; from: how near you must be, and race: only when you come running
export const ANIMALS = {
  duck: { flee: 3.4, speed: 2.4, idle: 0.25, sound: 'quack' },
  dog: { follow: 7, keep: 1.7, secs: 9, speed: 5.6, sound: 'bark', say: 'Gâu gâu!' }, // runs along with you for a while when you run past
  buffalo: { startle: 3, sound: 'moo', say: 'Ụm bò…' },
};

const kind = (n) => (n.look.old ? 'old' : /^(Bé|Cu|Tí|Tũn)/.test(n.name) ? 'kid' : 'any');
export const KIND_OF = Object.fromEntries(NPCS.map((n) => [n.id, kind(n)]));
const order = (row, n) => (row.who === n.id ? 0 : row.who === KIND_OF[n.id] && row.who !== 'any' ? 1 : row.who === 'any' ? 2 : 9);

// cool: who has just answered to what, until when; quiet: nobody speaks before then, so the village never talks all at once, but for who scolds you: that cannot wait
export const newReactions = () => ({ cool: {}, quiet: 0, was: null, beside: {}, said: {}, spoke: {} });
// Something happened at p. Returns who answers: [{ id, say, act }], the first one speaks; or { house, say } for a voice from indoors.
export function answer(R, on, p, t, rand = Math.random, only = null) {
  const near = NPCS.filter((n) => !only || n.id === only).map((n) => { const q = npcPos(n, t); return { n, d: Math.hypot(q.x - p.x, q.z - p.z) }; }).sort((a, b) => a.d - b.d), out = [];
  const speak = (row) => { if (t < R.quiet && row.act !== 'scold') return ''; R.quiet = t + 2.8; return row.say[Math.floor(rand() * row.say.length)]; };
  const best = near.flatMap(({ n, d }) => { const row = ANSWERS.filter((r) => r.on === on && order(r, n) < 9 && d < r.within).sort((a, b) => order(a, n) - order(b, n))[0]; return row ? [{ n, row, first: order(row, n) === 0 }] : []; }).sort((a, b) => b.first - a.first);
  for (const { n, row } of best) {
    if (out.length >= (row.crowd || 1)) break; const key = `${on} ${n.id}`; if (t < (R.cool[key] || 0)) { if (row.crowd) continue; return out; } // the one who would answer just did: the next one along does not take over
    R.cool[key] = t + row.cool; out.push({ id: n.id, act: row.act, say: out.length ? '' : speak(row) });
  }
  const row = ANSWERS.find((r) => r.on === on && r.home); if (!out.length && !best.length && row && p.of >= 0 && t >= (R.cool[on] || 0)) { R.cool[on] = t + row.cool; const say = speak(row); if (say) out.push({ house: p.of, say }); }
  return out;
}

// What you have just done, from one look at you to the next: [[what, more], …]
export function happened(R, p, t) {
  const was = R.was || p, out = [], patch = p.on && p.on !== was.on ? PATCHES.find((q) => q.kind === p.on && Math.hypot(q.x - p.x, q.z - p.z) < (q.r || q.hw + q.hd)) : null; R.was = p;
  if (p.on !== was.on) { if (p.swim) out.push(['swim']); else if (p.wade) out.push(['wade']); else if (was.swim || was.wade) out.push(['ashore']); }
  if (patch?.kind === 'bed') out.push([patch.plot ? 'plot' : 'bed', patch.of]); if (p.on === 'rice' && was.on !== 'rice') out.push(['rice']);
  if (p.air != null && was.air == null) out.push(['hop']); if (p.air == null && was.air != null) out.push(['land']);
  if (p.hit && !(was.hit && same(p.hit, was.hit))) out.push([p.hit.npc ? 'bump' : 'thing', p.hit.npc || p.hit]);
  if (p.sprint && Math.hypot(p.vx || 0, p.vz || 0) > 0.7) out.push(['race']);
  for (const n of NPCS) { const q = npcPos(n, t), d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 6) R.beside[n.id] = false; else if (d < 4.5 && !R.beside[n.id]) { R.beside[n.id] = true; if (!activity(n, t).busy) out.push(['near', n.id]); } } // coming up to somebody who has time for you
  return out;
}
const same = (a, b) => a.npc === b.npc && a.x === b.x && a.z === b.z;

// ---- footprints ---- where you trod on what grows, newest last: { x, z, y, t }. It lies flat, and stands up again after a while.
export const PRINT = { gap: 0.45, most: 24, stay: 40, rise: 6 };
export function tread(prints, p, t) {
  while (prints.length && t - prints[0].t > PRINT.stay) prints.shift();
  if (!SOIL[p.on]?.soft) return false;
  const last = prints.at(-1); if (last && Math.hypot(last.x - p.x, last.z - p.z) < PRINT.gap) return false;
  if (prints.length >= PRINT.most) prints.shift(); prints.push({ x: p.x, z: p.z, y: groundY(p.x, p.z), t }); return true;
}
// How flat, 0 to 1: quickly down, slowly up again; the oldest ones begin to rise when there are many
export const flatness = (prints, i, t) => { const age = t - prints[i].t; return Math.min(1, age * 8 + 0.2, Math.max(0, (PRINT.stay - age) / PRINT.rise), (i + 1 + PRINT.most - prints.length) / 5); };

// ---- animals that move by themselves ---- plain numbers {x, z, face}; one step of dt seconds
const go = (a, x, z, most, dt) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), k = Math.min(d, most * dt); if (d > 0.02) { a.x += dx / d * k; a.z += dz / d * k; const turn = Math.atan2(dx, dz) - a.face; a.face += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6); } return d; };
// a duck keeps to its pond ({x, z, r}): it paddles about, and away from whoever comes close. Returns true when it takes fright.
export function stepDuck(a, pond, p, t, dt) {
  const D = ANIMALS.duck, dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1, was = a.scared; a.scared = d < D.flee;
  let x = pond.x + Math.sin(t * 0.11 + a.i * 2.1) * pond.r * 0.55, z = pond.z + Math.cos(t * 0.13 + a.i * 2.1) * pond.r * 0.55;
  if (a.scared) { const side = (a.i - 1) * 2.5; x = a.x + dx / d * 2 - dz / d * side; z = a.z + dz / d * 2 + dx / d * side; }
  const far = Math.hypot(x - pond.x, z - pond.z), most = pond.r - 0.5; if (far > most) { x = pond.x + (x - pond.x) / far * most; z = pond.z + (z - pond.z) / far * most; }
  go(a, x, z, a.scared ? D.speed : D.idle, dt); return a.scared && !was;
}
// the dog trots after its master ({x, z}); run past it and it runs along with you. Returns true when it sets off after you.
export function stepDog(a, master, p, t, dt) {
  const D = ANIMALS.dog, near = Math.hypot(a.x - p.x, a.z - p.z); let start = false;
  if (p.race && near < D.follow && t > (a.until || 0) + 12) { a.until = t + D.secs; start = true; }
  const you = t < (a.until || 0) && !p.wet && near < 16, to = you ? p : master, keep = you ? D.keep : 0.2, dx = a.x - to.x, dz = a.z - to.z, d = Math.hypot(dx, dz) || 1;
  a.speed = d > keep + 0.15 ? Math.min(D.speed, (d - keep) * 3) : 0; if (a.speed) go(a, to.x + dx / d * keep, to.z + dz / d * keep, a.speed, dt); return start;
}
export const PONDS = PATCHES.filter((q) => q.kind === 'shallow' && q.r && PROPS.some((P) => P.kind === 'pond' && P.x === q.x));
export const BUFFALO = SPOTS.find((q) => q.kind === 'ride');

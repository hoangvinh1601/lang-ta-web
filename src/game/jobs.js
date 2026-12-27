// Village jobs and pastimes: timed work (ploughing, transplanting rice, dancing), climbing fruit
// trees, catching fish by hand, delivering newspapers, quan họ and hát đối, poetry with Ông Đồ,
// and having a house (rent or build, then decorate). Pure rules on the life save; the screen draws them.
import { ITEMS, DECOR_SLOTS, give, take, since } from './life.js';
import { PROPS, HOUSES } from './village.js';
import { dailyGoals } from './daily.js';

const wait = (l, id, now, secs) => Math.max(0, secs - since(l.picked[id] ?? -1e9, now));

// Timed work: hold the button for `seconds`, earn xu, then rest a while.
export const WORK = {
  plough: { name: 'Cày ruộng', doing: 'Đang dắt trâu cày', seconds: 8, xu: 4, rest: 20 },
  transplant: { name: 'Cấy lúa', doing: 'Đang cấy từng khóm mạ', seconds: 8, xu: 4, rest: 20 },
  dance: { name: 'Múa trên sân khấu', doing: 'Đang múa quạt', seconds: 6, xu: 3, rest: 15 },
};
export function workWait(l, spot, now) { return wait(l, spot.id, now, WORK[spot.kind].rest); }
export function finishWork(l, spot, now) {
  const w = WORK[spot.kind], left = workWait(l, spot, now);
  if (left > 0) return { ok: false, reason: `Nghỉ tay chút, ${Math.ceil(left)} giây nữa làm tiếp` };
  l.xu += w.xu; l.picked[spot.id] = now;
  return { ok: true, xu: w.xu };
}

// Fruit trees: climb, pick two ripe mangoes, then the tree needs a minute to ripen more.
export const FRUIT_TREES = PROPS.filter((p) => p.kind === 'fruit-tree').map((p, i) => ({ id: `tree-${i}`, x: p.x, z: p.z }));
export const CLIMB_RANGE = 2.6;
export function climbWait(l, tree, now) { return wait(l, tree.id, now, 60); }
export function pickFruit(l, tree, now) {
  const left = climbWait(l, tree, now);
  if (left > 0) return { ok: false, reason: `Hết trái chín rồi, ${Math.ceil(left)} giây nữa quay lại` };
  give(l, 'trai-xoai', 2); l.picked[tree.id] = now;
  return { ok: true, item: 'trai-xoai', n: 2 };
}

// Catching fish by hand: a needle swings; stop it in the middle to grab the fish.
export const CATCH_ZONE = [0.4, 0.6];
export function grabFish(l, needle) {
  if (needle < CATCH_ZONE[0] || needle > CATCH_ZONE[1]) return { ok: false, reason: 'Cá trơn tuột mất rồi!' };
  const item = needle > 0.47 && needle < 0.53 ? 'ca-loc' : 'ca-ro';
  give(l, item); return { ok: true, item };
}

// Newspapers: take three, drop one at each marked house, earn 2 xu each and 3 more for the round.
export { HOUSES };
export const DOOR_RANGE = 5;
export function startRoute(l, rand = Math.random) {
  if (l.route?.left.length) return { ok: false, reason: 'Còn báo chưa giao xong' };
  const ids = HOUSES.map((h) => h.id).sort(() => rand() - 0.5).slice(0, 3);
  l.route = { left: ids, done: 0 }; give(l, 'bao', 3);
  return { ok: true, left: ids };
}
export function deliver(l, houseId) {
  if (!l.route?.left.includes(houseId) || !take(l, 'bao')) return { ok: false };
  l.route.left = l.route.left.filter((x) => x !== houseId); l.route.done++; l.xu += 2;
  const finished = !l.route.left.length;
  if (finished) { l.xu += 3; l.route = null; }
  return { ok: true, xu: finished ? 5 : 2, finished };
}

// Quan họ, hát đối and poetry use ca dao (folk verses passed down by the people).
export const VERSES = [
  ['Trèo lên cây bưởi hái hoa', 'Bước xuống vườn cà hái nụ tầm xuân'],
  ['Công cha như núi Thái Sơn', 'Nghĩa mẹ như nước trong nguồn chảy ra'],
  ['Gió đưa cành trúc la đà', 'Tiếng chuông Trấn Vũ canh gà Thọ Xương'],
  ['Bầu ơi thương lấy bí cùng', 'Tuy rằng khác giống nhưng chung một giàn'],
  ['Thân em như tấm lụa đào', 'Phất phơ giữa chợ biết vào tay ai'],
  ['Đường vô xứ Nghệ quanh quanh', 'Non xanh nước biếc như tranh họa đồ'],
  ['Rủ nhau xuống bể mò cua', 'Đem về nấu quả mơ chua trên rừng'],
  ['Ai ơi bưng bát cơm đầy', 'Dẻo thơm một hạt đắng cay muôn phần'],
  ['Nhiễu điều phủ lấy giá gương', 'Người trong một nước phải thương nhau cùng'],
  ['Anh đi anh nhớ quê nhà', 'Nhớ canh rau muống nhớ cà dầm tương'],
];
// Sing back: the other singer gives the first line, you pick the line that answers it.
export function songQuiz(rand = Math.random) {
  const i = Math.floor(rand() * VERSES.length), wrong = VERSES.map((v, k) => k).filter((k) => k !== i).sort(() => rand() - 0.5).slice(0, 2);
  const options = [i, ...wrong].sort(() => rand() - 0.5).map((k) => VERSES[k][1]);
  return { first: VERSES[i][0], options, answer: options.indexOf(VERSES[i][1]) };
}
// Poetry with Ông Đồ: a verse with one word missing; pick the word.
export function poemQuiz(rand = Math.random) {
  const [a, b] = VERSES[Math.floor(rand() * VERSES.length)], words = b.split(' '), k = words.length - 1 - Math.floor(rand() * 2);
  const answer = words[k], pool = VERSES.flatMap((v) => v[1].split(' ')).filter((w) => w !== answer);
  const options = [answer, ...pool.sort(() => rand() - 0.5).slice(0, 2)].sort(() => rand() - 0.5);
  return { first: a, second: words.map((w, j) => (j === k ? '…' : w)).join(' '), options, answer: options.indexOf(answer) };
}
export const QUIZ_XU = 3;
export function answerQuiz(l, quiz, pick) { // one answer to a question
  if (quiz.done) return { ok: false };
  quiz.done = true; if (pick !== quiz.answer) return { ok: false };
  l.xu += QUIZ_XU; return { ok: true, xu: QUIZ_XU };
}

// A house of your own: rent the empty house (20 xu) or build on the plot (60 xu, ready in 60 s).
export const RENT = 20, BUILD = 60, BUILD_SECONDS = 60;
export function rentHouse(l, now) {
  if (l.home) return { ok: false, reason: 'Bạn đã có nhà rồi' };
  if (l.xu < RENT) return { ok: false, reason: `Thuê nhà cần ${RENT} xu` };
  l.xu -= RENT; l.home = { kind: 'rent', at: now, decor: {} };
  return { ok: true };
}
export function buildHouse(l, now) {
  if (l.home) return { ok: false, reason: 'Bạn đã có nhà rồi' };
  if (l.xu < BUILD) return { ok: false, reason: `Xây nhà cần ${BUILD} xu` };
  l.xu -= BUILD; l.home = { kind: 'built', at: now, decor: {} };
  return { ok: true };
}
export const buildLeft = (l, now) => (l.home?.kind === 'built' ? Math.max(0, BUILD_SECONDS - since(l.home.at, now)) : 0);
// Your house, asked at the place where one is let ('rent') or built ('build'): 'free' to take, 'building', 'yours' to walk
// into, or 'other' when you have the other kind.
export const houseAt = (l, kind, now) => (!l.home ? 'free' : (l.home.kind === 'rent') !== (kind === 'rent') ? 'other' : buildLeft(l, now) ? 'building' : 'yours');
// What to do next, for someone who does not know: a first match, a house, something in it, then today's goals.
// at: the villager or the place it sends you to, by id ('home': your own house), when it is one place.
const GOAL_AT = { game: 'ti-lem', fish: 'fish-river', harvest: 'plot-1', stones: 'pile-0' };
export function nextStep(l, day) {
  const go = (text, at = null) => ({ text, at });
  if (!l.played && !l.home) return go('Đi tới Tí Lém ở sân đình để chơi Caro', 'ti-lem');
  if (!l.home) return l.xu < RENT ? go(`Kiếm ${RENT} xu để thuê nhà, còn thiếu ${RENT - l.xu} xu`) : go('Đủ xu rồi, tới thuê nhà gần giữa làng', 'rent');
  if (!Object.keys(l.home.decor).length) return Object.keys(l.bag).some((k) => ITEMS[k].decor) ? go('Về nhà bày đồ mới mua', 'home') : go('Ra chợ Cô Lan mua đồ về bày trong nhà', 'co-lan');
  const g = dailyGoals(l, day).find((x) => x.have < x.need);
  return g ? go(`Việc hôm nay: ${g.text.toLowerCase()} (${g.have}/${g.need})`, GOAL_AT[g.kind]) : go('Xong việc hôm nay rồi, mai có việc mới');
}
// Put a piece of furniture from the bag into its place; whatever stood there goes back to the bag.
export function decorate(l, item) {
  const slot = ITEMS[item]?.decor;
  if (!l.home || !slot || !take(l, item)) return { ok: false, reason: 'Chưa có món này, mua ở chợ Cô Lan' };
  const old = l.home.decor[slot]; if (old) give(l, old);
  l.home.decor[slot] = item;
  return { ok: true, slot, name: DECOR_SLOTS[slot] };
}
export function undecorate(l, slot) {
  const item = l.home?.decor[slot]; if (!item) return { ok: false };
  delete l.home.decor[slot]; give(l, item); return { ok: true, item };
}

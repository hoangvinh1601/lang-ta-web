// Kéo co v4. Every match has the beat and at least one mini game, told of a few seconds ahead (SOON).
//   the first match (config.first)  Dễ, and it starts once you have caught the beat twice
//   Dễ                              the beat, slower and wider, and one mini game
//   Vừa, Khó                        also breath and "Ghì" (has), and mini games at random times
// Pull on the beat for full strength. Each beat takes one press: a press off the beat is weak and that beat is gone, so drumming
// on the button never beats listening. Hold "Ghì" to dig in: you stop pulling, get your breath back and soak up the other
// side's pull. Run out of breath and you slip.
// Mini games come at random times, the first at the latest when the ribbon is half way, and nobody wins before it. For everyone at once: both teams stop and hold the rope still
// (nobody has the hands to pull and play), each player gets a random kind (never the same as a
// teammate's), and when all are done or time is up the winners give their team a jolt and their
// role's boost for a few seconds. Team roles: kéo (pulls harder), trụ (digs in harder), hô (wider beat).
// Per-player state lives in g.s.p[id] so snapshots (and the online server) carry it.

export const TUG = {
  WIN: 3, SECONDS: 45, BUFF_TIME: 6, MINI_TIME: 13, SOON: 3,
  MINIS: ['ghep', 'xep', 'nut'],
  ROLES: ['keo', 'tru', 'ho', 'keo'],
  ROLE_NAME: { keo: 'Người kéo', tru: 'Người trụ', ho: 'Người hô' },
  BOOST: { keo: 'Sức kéo x1.6', tru: 'Trụ chắc hơn', ho: 'Nhịp rộng hơn' },
  // out of 100: somebody new (0.22 s off) wins every first match, 55 at Dễ, 10 at Vừa; somebody good (0.05 s off) wins 95 at Vừa, 55 at Khó; drumming on the button wins none
  BEAT: { 1: { period: 1.3, best: 0.08, good: 0.2 }, 2: { period: 1.1, best: 0.06, good: 0.15 }, 3: { period: 1.1, best: 0.06, good: 0.12 } }, // how near the beat, in parts of it
  WAIT: 12, // seconds a player may look at a mini game before it starts, when somebody else in the room is waiting
  LEVELS: { first: { noise: 0.48, mini: 0, rest: false }, 1: { noise: 0.24, mini: 0.3, rest: false }, 2: { noise: 0.16, mini: 0.5, rest: true }, 3: { noise: 0.08, mini: 0.7, rest: true } },
};

const rnd = (g, a, b) => a + g.rng() * (b - a);
export const has = ({ first, level }) => ({ breath: !first && level > 1 });
export const beatOf = ({ first, level }) => TUG.BEAT[first ? 1 : level] || TUG.BEAT[2];
const lv = (g) => TUG.LEVELS[g.config.first ? 'first' : g.config.level] || TUG.LEVELS[2];

// ready: beats still to come before the pull starts, or in the first match beats you have still to catch; pause: seconds left of a mini
// game stop (0 = pulling); pulled: pulling time so far; next: when the next stop comes, stops: how many there were
export function tugInit(rng = Math.random, { first = false, level = 2 } = {}) { return { rope: 0, beat: 0.25, F: { 1: 0, 2: 0 }, tension: 0, p: {}, ready: first ? 2 : 3, pause: 0, pulled: 0, stops: 0, next: first ? 10 : level === 1 ? 13 + rng() * 5 : 7 + rng() * 5 }; }
export const tugPaused = (g) => g.s.pause > 0;
export const tugSoon = (s) => (!(s.pause > 0) && s.next - s.pulled <= TUG.SOON ? Math.max(1, Math.ceil(s.next - s.pulled)) : 0); // seconds until the mini game, once it is near

// Lazily give each player their breath and role (players are made after init).
export function tugPlayer(g, p) {
  let me = g.s.p[p.id];
  if (me) return me;
  const mates = g.players.filter((o) => o.team === p.team), i = mates.indexOf(p);
  me = g.s.p[p.id] = { stam: 1, brace: false, slip: 0, buff: 0, role: mates.length > 1 ? TUG.ROLES[i % 4] : 'keo', mini: '', miniT: 0, last: '', won: false, pulled: -1, aim: 0 };
  return me;
}

const teamBuff = (g, team, role) => g.players.some((o) => o.team === team && g.s.p[o.id]?.role === role && g.s.p[o.id].buff > 0);

// How close the press is to the beat: 1 perfect, 0.6 good, 0.25 off.
export function tugQuality(g, team) {
  const ph = g.s.beat % 1, d = Math.min(ph, 1 - ph), B = beatOf(g.config);
  return d < B.best ? 1 : d < B.good + (teamBuff(g, team, 'ho') ? 0.08 : 0) ? 0.6 : 0.2;
}

// Moves: { tap } pull, { brace: bool } dig in or let go, { go } the first touch of a mini game, { mini: bool } it is won or lost.
export function tugAct(g, p, move) {
  const s = g.s, me = tugPlayer(g, p);
  if (move.go) { if (me.mini) me.go = true; return ''; }
  if ('mini' in move) return miniDone(g, p, !!move.mini);
  if (tugPaused(g)) return ''; // everyone is holding still for the mini games
  if ('brace' in move) { me.brace = !!move.brace && has(g.config).breath; return ''; }
  if (!move.tap || me.brace || me.slip > 0) return '';
  const tires = has(g.config).breath; if (tires && me.stam < 0.08) { me.slip = 0.9; return 'slip'; }
  let q = tugQuality(g, p.team);
  const b = Math.round(s.beat);
  me.at = s.beat - b; // before the beat or after it
  if (me.pulled === b) { me.hit = 'twice'; me.hitAt = g.time; if (tires) me.stam = Math.max(0, me.stam - 0.1); return 'twice'; }
  me.pulled = b; me.hit = q >= 1 ? 'perfect' : q >= 0.6 ? 'good' : 'off'; me.hitAt = g.time;
  if (s.ready > 0) { if (g.config.first && q >= 0.6 && !p.bot) s.ready--; return me.hit; } // still finding the beat
  s.F[p.team] += q * (me.role === 'keo' ? 1.25 : 1) * (me.buff > 0 && me.role === 'keo' ? 1.6 : 1);
  if (tires) me.stam = Math.max(0, me.stam - (q >= 0.6 ? 0.12 : 0.16));
  if (q >= 0.6) p.points += 1; // every press in the green
  return me.hit;
}

function miniDone(g, p, ok) {
  const me = tugPlayer(g, p);
  if (!me.mini) return '';
  me.last = me.mini; me.mini = ''; me.won = ok;
  if (ok) p.points += 3;
  return ok ? 'won' : 'minifail';
}

// Everyone stops: each team's members get different kinds, picked at random.
function startMinis(g) {
  g.s.pause = TUG.MINI_TIME; g.s.stops++; g.s.F = { 1: 0, 2: 0 };
  for (const t of [1, 2]) {
    const kinds = [...TUG.MINIS];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(g.rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    g.players.filter((o) => o.team === t).forEach((p, i) => {
      const me = tugPlayer(g, p);
      Object.assign(me, { mini: kinds[i] ?? TUG.MINIS[Math.floor(g.rng() * 3)], miniT: p.bot ? rnd(g, 3, 8) : TUG.MINI_TIME, go: !!p.bot, look: 0, brace: false, won: false, slip: 0 });
      g.events.push({ type: 'mini', player: p.id, kind: me.mini });
    });
  }
  g.events.push({ type: 'freeze' });
}

function endMinis(g) {
  g.s.pause = 0; g.s.next = g.config.first || g.config.level === 1 ? 1e9 : g.s.pulled + rnd(g, 10, 16);
  for (const p of g.players) {
    const me = tugPlayer(g, p);
    if (me.mini) miniDone(g, p, false);
    if (me.won) { me.won = false; me.buff = TUG.BUFF_TIME; g.s.F[p.team] += 2.5; g.events.push({ type: 'boost', player: p.id }); } // a jolt as the pull starts again
  }
  g.events.push({ type: 'resume' });
}

function resist(g, team) {
  let r = 0;
  for (const p of g.players) {
    const me = g.s.p[p.id];
    if (p.team === team && me?.brace && me.slip <= 0) r += 0.22 + (me.role === 'tru' ? 0.12 : 0) + (me.role === 'tru' && me.buff > 0 ? 0.2 : 0);
  }
  return Math.min(r, 0.75);
}

export function tugBot(g, p, dt) {
  const me = tugPlayer(g, p), L = lv(g);
  if (tugPaused(g)) { if (me.mini && (me.miniT -= dt) <= 0) miniDone(g, p, g.rng() < L.mini); return; }
  if (L.rest) { if (me.stam < 0.25) me.brace = true; else if (me.brace && me.stam > 0.75) me.brace = false; }
  if (me.brace || g.s.ready > 0) return;
  const ph = (g.s.beat - me.aim + 1) % 1;
  if (ph < (dt / beatOf(g.config).period) * 1.01 && g.rng() < 0.92) { tugAct(g, p, { tap: true }); me.aim = rnd(g, -L.noise, L.noise); }
}

// Runs after the bots and inputs of this tick (stepActionGame calls bot/act first, then tick).
export function tugTick(g, dt) {
  const s = g.s;
  for (const p of g.players) tugPlayer(g, p);
  if (tugPaused(g)) {
    const people = g.players.filter((p) => !p.bot).map((p) => s.p[p.id]), playing = people.filter((me) => me.mini); let holds = false;
    for (const me of playing) if (!me.go) { if (people.length > 1 && (me.look += dt) > TUG.WAIT) me.go = true; else holds = true; } // the clock starts with your first touch: read the card as long as you like, unless somebody waits for you
    if (!holds) s.pause -= dt; if (!playing.length) for (const p of g.players) if (p.bot) s.p[p.id].miniT = Math.min(s.p[p.id].miniT, 0.8); // nor do you wait for the computer
    for (const p of g.players) {
      const me = s.p[p.id];
      me.stam = Math.min(1, me.stam + dt * 0.2); // a breather while the hands are busy
      if (!p.bot && me.mini && me.go && (me.miniT -= dt) <= 0) miniDone(g, p, false); // a card left open too long counts as lost
    }
    if (s.pause <= 0 || g.players.every((p) => !s.p[p.id].mini)) endMinis(g);
    s.tension += (0.15 - s.tension) * Math.min(1, dt * 3); // held still, the rope stays just taut
    return 0;
  }
  if (s.ready > 0) { const was = Math.floor(s.beat); s.beat += dt / beatOf(g.config).period; if (!g.config.first && Math.floor(s.beat) > was) s.ready--; return 0; }
  s.pulled += dt;
  if (s.pulled >= s.next && s.pulled < TUG.SECONDS - 3) { startMinis(g); return 0; }
  s.beat += dt / beatOf(g.config).period;
  for (const p of g.players) {
    const me = s.p[p.id];
    me.slip = Math.max(0, me.slip - dt); me.buff = Math.max(0, me.buff - dt);
    me.stam = Math.min(1, me.stam + dt * (me.brace ? 0.32 : 0.07));
  }
  const net = s.F[1] * (1 - resist(g, 2)) - s.F[2] * (1 - resist(g, 1));
  const far = s.stops ? TUG.WIN : TUG.WIN - 0.3; s.rope = Math.max(-far, Math.min(far, s.rope - net * 0.55 * dt)); if (!s.stops && Math.abs(s.rope) > TUG.WIN / 2) s.next = Math.min(s.next, s.pulled + TUG.SOON);
  const want = Math.max(0, Math.min(1, (s.F[1] + s.F[2]) / (g.players.length * 1.2)));
  s.tension += (want - s.tension) * Math.min(1, dt * 4);
  for (const t of [1, 2]) s.F[t] *= Math.exp(-2.5 * dt);
  if (Math.abs(s.rope) >= TUG.WIN - 0.001) return s.rope < 0 ? 1 : 2;
  if (s.pulled >= TUG.SECONDS) return Math.abs(s.rope) < 0.05 ? -1 : s.rope < 0 ? 1 : 2; // time is pulling time only
  return 0;
}

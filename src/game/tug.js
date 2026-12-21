// Kéo co v2 (same rules as the Godot build, scripts/games/tug.gd).
// Pull on the "Dô ta" beat for full strength; off the beat is weak and tiring. Hold "Ghì" to dig in:
// you stop pulling, get your breath back and soak up the other side's pull. Run out of breath and you slip.
// Mini games pop up at random times for each player (a random kind, never the same as a teammate's);
// winning one gives your team a jolt on the rope plus your role's boost for a few seconds.
// Team roles: kéo (pulls harder), trụ (anchor, digs in harder), hô (caller, widens the beat window).
// Per-player state lives in g.s.p[id] so snapshots (and the online server) carry it.

export const TUG = {
  WIN: 3, SECONDS: 45, PERIOD: 1.1, BUFF_TIME: 6,
  MINIS: ['ghep', 'xep', 'nut'],
  ROLES: ['keo', 'tru', 'ho', 'keo'],
  ROLE_NAME: { keo: 'Người kéo', tru: 'Người trụ', ho: 'Người hô' },
  BOOST: { keo: 'Sức kéo x1.6', tru: 'Trụ chắc hơn', ho: 'Nhịp rộng hơn' },
  LEVELS: { 1: { noise: 0.16, mini: 0.5, rest: false }, 2: { noise: 0.08, mini: 0.7, rest: true }, 3: { noise: 0.04, mini: 0.85, rest: true } },
};

const rnd = (g, a, b) => a + g.rng() * (b - a);
const lv = (g) => TUG.LEVELS[g.config.level] || TUG.LEVELS[2];

export function tugInit() { return { rope: 0, beat: 0.25, F: { 1: 0, 2: 0 }, tension: 0, p: {} }; }

// Lazily give each player their breath, role and first mini-game time (players are made after init).
export function tugPlayer(g, p) {
  let me = g.s.p[p.id];
  if (me) return me;
  const mates = g.players.filter((o) => o.team === p.team), i = mates.indexOf(p);
  me = g.s.p[p.id] = { stam: 1, brace: false, slip: 0, buff: 0, role: mates.length > 1 ? TUG.ROLES[i % 4] : 'keo', mini: '', miniT: 0, last: '', next: rnd(g, 5, 10), pulled: -1, aim: 0 };
  return me;
}

const teamBuff = (g, team, role) => g.players.some((o) => o.team === team && g.s.p[o.id]?.role === role && g.s.p[o.id].buff > 0);

// How close the press is to the beat: 1 perfect, 0.6 good, 0.25 off.
export function tugQuality(g, team) {
  const ph = g.s.beat % 1, d = Math.min(ph, 1 - ph), win = teamBuff(g, team, 'ho') ? 0.2 : 0.12;
  return d < 0.06 ? 1 : d < win ? 0.6 : 0.25;
}

// Moves: { tap } pull, { brace: bool } dig in or let go, { mini: bool } a mini game won or lost.
export function tugAct(g, p, move) {
  const s = g.s, me = tugPlayer(g, p);
  if ('brace' in move) { me.brace = !!move.brace; return ''; }
  if ('mini' in move) return miniDone(g, p, !!move.mini);
  if (!move.tap || me.brace || me.slip > 0 || me.mini) return '';
  if (me.stam < 0.08) { me.slip = 0.9; return 'slip'; }
  let q = tugQuality(g, p.team);
  const b = Math.round(s.beat);
  if (q >= 0.6 && me.pulled === b) q = 0.25; // one strong pull per beat; mashing only tires you
  if (q >= 0.6) me.pulled = b;
  s.F[p.team] += q * (me.role === 'keo' ? 1.25 : 1) * (me.buff > 0 && me.role === 'keo' ? 1.6 : 1);
  me.stam = Math.max(0, me.stam - (q >= 0.6 ? 0.12 : 0.16));
  if (q >= 1) p.points += 1;
  me.hit = q >= 1 ? 'perfect' : q >= 0.6 ? 'good' : 'off'; me.hitAt = g.time;
  return me.hit;
}

function miniDone(g, p, ok) {
  const me = tugPlayer(g, p);
  if (!me.mini) return '';
  me.last = me.mini; me.mini = ''; me.next = g.time + rnd(g, 7, 14);
  if (!ok) return 'minifail';
  me.buff = TUG.BUFF_TIME; p.points += 3; g.s.F[p.team] += 2.5; // a jolt on the rope
  g.events.push({ type: 'boost', player: p.id });
  return 'boost';
}

function pickMini(g, p) {
  const me = g.s.p[p.id], mates = g.players.filter((o) => o.team === p.team && o !== p).map((o) => tugPlayer(g, o));
  const now = mates.map((o) => o.mini), recent = mates.map((o) => o.mini || o.last);
  let free = TUG.MINIS.filter((k) => !recent.includes(k) && k !== me.last);
  if (!free.length) free = TUG.MINIS.filter((k) => !now.includes(k) && k !== me.last);
  if (!free.length) free = TUG.MINIS.filter((k) => !now.includes(k));
  return free[Math.floor(g.rng() * free.length)];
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
  if (me.mini) { if ((me.miniT -= dt) <= 0) miniDone(g, p, g.rng() < L.mini); return; }
  if (L.rest) { if (me.stam < 0.25) me.brace = true; else if (me.brace && me.stam > 0.75) me.brace = false; }
  if (me.brace) return;
  const ph = (g.s.beat - me.aim + 1) % 1;
  if (ph < (dt / TUG.PERIOD) * 1.01 && g.rng() < 0.92) { tugAct(g, p, { tap: true }); me.aim = rnd(g, -L.noise, L.noise); }
}

export function tugTick(g, dt) {
  const s = g.s;
  s.beat += dt / TUG.PERIOD;
  for (const p of g.players) {
    const me = tugPlayer(g, p);
    me.slip = Math.max(0, me.slip - dt); me.buff = Math.max(0, me.buff - dt);
    me.stam = Math.min(1, me.stam + dt * (me.brace ? 0.32 : 0.07));
    if (!me.mini && g.time >= me.next) { me.mini = pickMini(g, p); me.miniT = p.bot ? rnd(g, 3, 7) : 15; me.brace = false; g.events.push({ type: 'mini', player: p.id, kind: me.mini }); }
  }
  for (const p of g.players) { const me = s.p[p.id]; if (!p.bot && me.mini && (me.miniT -= dt) <= 0) miniDone(g, p, false); } // a card left open too long counts as lost
  const net = s.F[1] * (1 - resist(g, 2)) - s.F[2] * (1 - resist(g, 1));
  s.rope = Math.max(-TUG.WIN, Math.min(TUG.WIN, s.rope - net * 0.55 * dt));
  const want = Math.max(0, Math.min(1, (s.F[1] + s.F[2]) / (g.players.length * 1.2)));
  s.tension += (want - s.tension) * Math.min(1, dt * 4);
  for (const t of [1, 2]) s.F[t] *= Math.exp(-2.5 * dt);
  if (Math.abs(s.rope) >= TUG.WIN - 0.001) return s.rope < 0 ? 1 : 2;
  return 0;
}

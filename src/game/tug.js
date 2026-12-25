// Kéo co v3 (same rules as the Godot build, scripts/games/tug.gd).
// Pull on the "Dô ta" beat for full strength; off the beat is weak and tiring. Hold "Ghì" to dig in:
// you stop pulling, get your breath back and soak up the other side's pull. Run out of breath and you slip.
// Mini games come at random times, for everyone at once: both teams stop and hold the rope still
// (nobody has the hands to pull and play), each player gets a random kind (never the same as a
// teammate's), and when all are done or time is up the winners give their team a jolt and their
// role's boost for a few seconds. Team roles: kéo (pulls harder), trụ (digs in harder), hô (wider beat).
// Per-player state lives in g.s.p[id] so snapshots (and the online server) carry it.

export const TUG = {
  WIN: 3, SECONDS: 45, PERIOD: 1.1, BUFF_TIME: 6, MINI_TIME: 13,
  MINIS: ['ghep', 'xep', 'nut'],
  ROLES: ['keo', 'tru', 'ho', 'keo'],
  ROLE_NAME: { keo: 'Người kéo', tru: 'Người trụ', ho: 'Người hô' },
  BOOST: { keo: 'Sức kéo x1.6', tru: 'Trụ chắc hơn', ho: 'Nhịp rộng hơn' },
  // against who presses 0.2 of a beat off and wins 3 mini games of 10, Dễ loses 6 games of 10; Khó loses 2 of 3 to a perfect hand
  LEVELS: { 1: { noise: 0.3, mini: 0.3, rest: false }, 2: { noise: 0.16, mini: 0.5, rest: true }, 3: { noise: 0.08, mini: 0.7, rest: true } },
};

const rnd = (g, a, b) => a + g.rng() * (b - a);
const lv = (g) => TUG.LEVELS[g.config.level] || TUG.LEVELS[2];

// pause: seconds left of a mini game stop (0 = pulling); pulled: pulling time so far; next: when the next stop comes
export function tugInit(rng = Math.random) { return { rope: 0, beat: 0.25, F: { 1: 0, 2: 0 }, tension: 0, p: {}, pause: 0, pulled: 0, next: 7 + rng() * 5 }; }
export const tugPaused = (g) => g.s.pause > 0;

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
  const ph = g.s.beat % 1, d = Math.min(ph, 1 - ph), win = teamBuff(g, team, 'ho') ? 0.2 : 0.12;
  return d < 0.06 ? 1 : d < win ? 0.6 : 0.25;
}

// Moves: { tap } pull, { brace: bool } dig in or let go, { mini: bool } a mini game won or lost.
export function tugAct(g, p, move) {
  const s = g.s, me = tugPlayer(g, p);
  if ('mini' in move) return miniDone(g, p, !!move.mini);
  if (tugPaused(g)) return ''; // everyone is holding still for the mini games
  if ('brace' in move) { me.brace = !!move.brace; return ''; }
  if (!move.tap || me.brace || me.slip > 0) return '';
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
  me.last = me.mini; me.mini = ''; me.won = ok;
  if (ok) p.points += 3;
  return ok ? 'won' : 'minifail';
}

// Everyone stops: each team's members get different kinds, picked at random.
function startMinis(g) {
  g.s.pause = TUG.MINI_TIME; g.s.F = { 1: 0, 2: 0 };
  for (const t of [1, 2]) {
    const kinds = [...TUG.MINIS];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(g.rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    g.players.filter((o) => o.team === t).forEach((p, i) => {
      const me = tugPlayer(g, p);
      Object.assign(me, { mini: kinds[i] ?? TUG.MINIS[Math.floor(g.rng() * 3)], miniT: p.bot ? rnd(g, 3, 8) : TUG.MINI_TIME, brace: false, won: false, slip: 0 });
      g.events.push({ type: 'mini', player: p.id, kind: me.mini });
    });
  }
  g.events.push({ type: 'freeze' });
}

function endMinis(g) {
  g.s.pause = 0; g.s.next = g.s.pulled + rnd(g, 10, 16);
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
  if (me.brace) return;
  const ph = (g.s.beat - me.aim + 1) % 1;
  if (ph < (dt / TUG.PERIOD) * 1.01 && g.rng() < 0.92) { tugAct(g, p, { tap: true }); me.aim = rnd(g, -L.noise, L.noise); }
}

// Runs after the bots and inputs of this tick (stepActionGame calls bot/act first, then tick).
export function tugTick(g, dt) {
  const s = g.s;
  for (const p of g.players) tugPlayer(g, p);
  if (tugPaused(g)) {
    s.pause -= dt;
    for (const p of g.players) {
      const me = s.p[p.id];
      me.stam = Math.min(1, me.stam + dt * 0.2); // a breather while the hands are busy
      if (!p.bot && me.mini && (me.miniT -= dt) <= 0) miniDone(g, p, false); // a card left open too long counts as lost
    }
    if (s.pause <= 0 || g.players.every((p) => !s.p[p.id].mini)) endMinis(g);
    s.tension += (0.15 - s.tension) * Math.min(1, dt * 3); // held still, the rope stays just taut
    return 0;
  }
  s.pulled += dt;
  if (s.pulled >= s.next && s.pulled < TUG.SECONDS - 3) { startMinis(g); return 0; }
  s.beat += dt / TUG.PERIOD;
  for (const p of g.players) {
    const me = s.p[p.id];
    me.slip = Math.max(0, me.slip - dt); me.buff = Math.max(0, me.buff - dt);
    me.stam = Math.min(1, me.stam + dt * (me.brace ? 0.32 : 0.07));
  }
  const net = s.F[1] * (1 - resist(g, 2)) - s.F[2] * (1 - resist(g, 1));
  s.rope = Math.max(-TUG.WIN, Math.min(TUG.WIN, s.rope - net * 0.55 * dt));
  const want = Math.max(0, Math.min(1, (s.F[1] + s.F[2]) / (g.players.length * 1.2)));
  s.tension += (want - s.tension) * Math.min(1, dt * 4);
  for (const t of [1, 2]) s.F[t] *= Math.exp(-2.5 * dt);
  if (Math.abs(s.rope) >= TUG.WIN - 0.001) return s.rope < 0 ? 1 : 2;
  if (s.pulled >= TUG.SECONDS) return Math.abs(s.rope) < 0.05 ? -1 : s.rope < 0 ? 1 : 2; // time is pulling time only
  return 0;
}

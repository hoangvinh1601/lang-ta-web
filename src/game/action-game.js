// Folk games played in real time rather than turn by turn: Kéo co (tug of war), Ném còn (throw
// the còn ball through the ring on the pole) and Nhảy dây (everyone jumps the same long rope).
// Same players, teams, bots and PK scoring as Caro. Inputs: { [playerId]: { move } } where move is
// { tap: true } (pull / jump) or { power } (0..1, a throw).
import { makePlayers } from '../core/match.js';
import { makeRng } from '../core/rng.js';

export const ACTION = {
  // Each tap pulls the rope 0.12 m your way (bots tap 3–5 times a second). First to drag the
  // marker 3 m wins; after 40 s whoever is ahead wins.
  'keo-co': {
    seconds: 40,
    init: () => ({ rope: 0, taps: {} }),
    act(g, p, move) { if (!move.tap) return; g.s.rope += p.team === 1 ? -0.12 : 0.12; g.s.taps[p.id] = (g.s.taps[p.id] || 0) + 1; p.points += 1; },
    bot(g, p, dt) { const rate = g.config.level === 2 ? 5 : 3.4; if (g.rng() < rate * dt) this.act(g, p, { tap: true }); },
    tick(g) { if (Math.abs(g.s.rope) >= 3) return g.s.rope < 0 ? 1 : 2; return 0; },
    timeUp: (g) => (Math.abs(g.s.rope) < 0.05 ? 0 : g.s.rope < 0 ? 1 : 2),
  },
  // Turns go round the players; a throw's power decides the arc. The ring is 6 m up a pole 7 m
  // away: about 0.6 power goes through. 3 throws each; most hits wins.
  'nem-con': {
    seconds: 0, THROWS: 3, D: 7, H: 6,
    init: () => ({ turn: 0, throws: [], ball: null }),
    current(g) { const n = g.players.length; const k = g.s.turn % n, team1 = g.players.filter((p) => p.team === 1), team2 = g.players.filter((p) => p.team === 2); return (k % 2 ? team2 : team1)[Math.floor(k / 2) % team1.length]; },
    height(power) { const v = 6 + power * 10, a = 1.0, t = 7 / (v * Math.cos(a)); return 1.5 + v * Math.sin(a) * t - 4.9 * t * t; },
    act(g, p, move) {
      if (g.s.ball || p !== this.current(g) || !(move.power >= 0)) return;
      const power = Math.min(1, Math.max(0, +move.power)), y = this.height(power), hit = Math.abs(y - this.H) < 0.55;
      g.s.ball = { player: p.id, power, y, hit, t: 0 }; g.s.throws.push({ player: p.id, team: p.team, hit });
      if (hit) p.points += 1;
    },
    bot(g, p, dt) { if (p !== this.current(g) || g.s.ball) return; g.wait = (g.wait || 0) + dt; if (g.wait < 1) return; g.wait = 0; const best = 0.55, noise = g.config.level === 2 ? 0.06 : 0.14; this.act(g, p, { power: best + (g.rng() - 0.5) * 2 * noise }); },
    tick(g, dt) {
      if (g.s.ball && (g.s.ball.t += dt) > 1.6) { g.s.ball = null; g.s.turn++; }
      if (g.s.turn >= g.players.length * this.THROWS && !g.s.ball) { const h = (t) => g.s.throws.filter((x) => x.team === t && x.hit).length; return h(1) === h(2) ? -1 : h(1) > h(2) ? 1 : 2; }
      return 0;
    },
    timeUp: () => 0,
  },
  // The rope goes round every `period` seconds and speeds up. Tap "Nhảy" while it is low under
  // your feet; miss and you are out. Last side with someone still jumping wins.
  'nhay-day': {
    seconds: 60,
    init: () => ({ phase: 0.3, period: 1.6, jumps: 0, air: {}, out: {} }),
    low: (s) => { const k = s.phase % 1; return k > 0.82 || k < 0.08; }, // the rope is passing under the feet
    act(g, p, move) { if (move.tap && !g.s.out[p.id] && !(g.s.air[p.id] > 0)) g.s.air[p.id] = 0.45; },
    bot(g, p) { const k = g.s.phase % 1, skill = g.config.level === 2 ? 0.985 : 0.95; if (!g.s.out[p.id] && !(g.s.air[p.id] > 0) && k > 0.8 && k < 0.84) { if (g.rng() < skill) this.act(g, p, { tap: true }); } },
    tick(g, dt) {
      const s = g.s;
      s.phase += dt / s.period;
      for (const id of Object.keys(s.air)) s.air[id] -= dt;
      if (Math.floor(s.phase) > s.jumps) { // the rope sweeps under everyone's feet now
        s.jumps++; s.period = Math.max(0.75, s.period * 0.97);
        for (const p of g.players) if (!s.out[p.id]) { if (s.air[p.id] > 0) p.points += 1; else { s.out[p.id] = true; g.events.push({ type: 'out', player: p.id }); } }
      }
      const alive = (t) => g.players.some((p) => p.team === t && !s.out[p.id]);
      if (!alive(1) || !alive(2)) return alive(1) ? 1 : alive(2) ? 2 : -1;
      return 0;
    },
    timeUp: (g) => { const n = (t) => g.players.filter((p) => p.team === t && !g.s.out[p.id]).length; return n(1) === n(2) ? 0 : n(1) > n(2) ? 1 : 2; },
  },
};

export function createActionGame(config, humans, seed = Date.now()) {
  const rules = ACTION[config.game];
  return { actionGame: true, config, rules, s: rules.init(), players: makePlayers(config, humans), time: 0, over: false, winner: 0, events: [], rng: makeRng(seed) };
}

export function stepActionGame(g, dt, inputs = {}) {
  if (g.over) return;
  const r = g.rules;
  g.time += dt;
  for (const p of g.players) {
    if (p.bot) r.bot.call(r, g, p, dt);
    else if (inputs[p.id]?.move) r.act.call(r, g, p, inputs[p.id].move);
  }
  const w = r.tick.call(r, g, dt);
  if (w) return end(g, w < 0 ? 0 : w);
  if (r.seconds && g.time >= r.seconds) end(g, r.timeUp(g));
}

function end(g, winner) {
  g.over = true; g.winner = winner;
  if (g.config.pk === 'team' && winner) for (const p of g.players) if (p.team === winner) p.points += 3;
}

export function actionSnapshot(g) {
  return {
    game: g.config.game, action: true, s: JSON.parse(JSON.stringify(g.s)), over: g.over, winner: g.winner, time: g.time, seconds: g.rules.seconds,
    current: g.rules.current ? g.rules.current(g).id : null, turn: g.rules.current ? g.rules.current(g).team : 0,
    players: g.players.map(({ id, name, team, bot, points }) => ({ id, name, team, bot, points, carry: '' })), items: [], board: '', line: [], turnLeft: 0, n: 0,
  };
}

// Folk games played in real time rather than turn by turn: Kéo co (tug of war), Ném còn (throw
// the còn ball through the ring on the pole) and Nhảy dây (everyone jumps the same long rope).
// Same players, teams, bots and PK scoring as Caro. Inputs: { [playerId]: { move } } where move is
// { tap: true } (pull / jump) or { power } (0..1, a throw).
import { makePlayers } from '../core/match.js';
import { makeRng } from '../core/rng.js';
import { TUG, tugInit, tugAct, tugBot, tugTick } from './tug.js';

export const ACTION = {
  // Kéo co (src/game/tug.js): pull on the "Dô ta" beat; from the second match on mini games add pull
  // power, and above Dễ you have breath to mind. First to drag the ribbon 3 m wins; after 45 s whoever is ahead.
  'keo-co': {
    seconds: 0, // the tick ends it after 45 s of pulling; mini game pauses don't count
    init: tugInit,
    act(g, p, move) { tugAct(g, p, move); },
    bot: (g, p, dt) => tugBot(g, p, dt),
    tick: (g, dt) => tugTick(g, dt),
    timeUp: (g) => (Math.abs(g.s.rope) < 0.05 ? 0 : g.s.rope < 0 ? 1 : 2),
  },
  // Turns go round the players; a throw's power decides the arc. The ring is 6 m up a pole 7 m
  // away: about 0.6 power goes through. 3 throws each; most hits wins.
  'nem-con': {
    seconds: 0, THROWS: 3, D: 7, H: 6, HIT: 0.9, FLIGHT: 1.1, // the ring's paper is big: powers 0.47–0.62 go through
    init: () => ({ turn: 0, throws: [], ball: null }),
    current(g) { const n = g.players.length; const k = g.s.turn % n, team1 = g.players.filter((p) => p.team === 1), team2 = g.players.filter((p) => p.team === 2); return (k % 2 ? team2 : team1)[Math.floor(k / 2) % team1.length]; },
    height(power) { const v = 6 + power * 10, a = 1.0, t = 7 / (v * Math.cos(a)); return 1.5 + v * Math.sin(a) * t - 4.9 * t * t; },
    act(g, p, move) {
      if (g.s.ball || p !== this.current(g) || !(move.power >= 0)) return;
      const power = Math.min(1, Math.max(0, +move.power)), y = this.height(power);
      g.s.ball = { player: p.id, power, y, hit: Math.abs(y - this.H) < this.HIT, t: 0 };
    },
    bot(g, p, dt) { if (p !== this.current(g) || g.s.ball) return; g.wait = (g.wait || 0) + dt; if (g.wait < 1) return; g.wait = 0; const best = 0.55, noise = g.config.level === 2 ? 0.1 : 0.2; this.act(g, p, { power: best + (g.rng() - 0.5) * 2 * noise }); },
    tick(g, dt) {
      const b = g.s.ball; if (b) { // it counts when it gets there, not when it leaves the hand
        const air = b.t < this.FLIGHT; b.t += dt; if (air && b.t >= this.FLIGHT) { const p = g.players.find((q) => q.id === b.player); g.s.throws.push({ player: p.id, team: p.team, hit: b.hit }); g.events.push({ type: 'throw', player: p.id, hit: b.hit, high: b.y > this.H }); if (b.hit) p.points += 1; }
        if (b.t > 1.6) { g.s.ball = null; g.s.turn++; }
      }
      if (g.s.turn >= g.players.length * this.THROWS && !g.s.ball) { const h = (t) => g.s.throws.filter((x) => x.team === t && x.hit).length; return h(1) === h(2) ? -1 : h(1) > h(2) ? 1 : 2; }
      return 0;
    },
    timeUp: () => 0,
  },
  // The rope goes round every `period` seconds and speeds up. Tap "Nhảy" while it is low under
  // your feet; miss and you are out. At Dễ you have LIVES, and
  // landing a moment too early (SOFT) still counts. Last side with someone still jumping wins.
  'nhay-day': {
    seconds: 60,
    init: () => ({ phase: -0.7, period: 2.0, jumps: 0, air: {}, out: {}, trips: {} }), // a calm start: one sweep every 2 s, and the first one is only to watch
    act(g, p, move) { if (move.tap && !g.s.out[p.id] && !(g.s.air[p.id] > 0)) { g.s.air[p.id] = JUMP; (g.went ??= {})[p.id] = g.s.phase; } },
    bot(g, p) { // one go at each sweep: tried again every frame, nobody ever missed
      const tried = (g.tried ??= {}); if (g.s.out[p.id] || g.s.phase % 1 < 0.8 || tried[p.id] === g.s.jumps) return;
      tried[p.id] = g.s.jumps; if (g.rng() < (g.config.level === 2 ? 0.985 : 0.95)) this.act(g, p, { tap: true });
    },
    tick(g, dt) {
      const s = g.s, early = (p) => s.phase - (g.went?.[p.id] ?? -9) < 0.7;
      s.phase += dt / s.period;
      for (const id of Object.keys(s.air)) s.air[id] -= dt;
      if (Math.floor(s.phase) > s.jumps) { // the rope sweeps under everyone's feet now
        s.jumps++; s.period = Math.max(1.1, s.period * 0.985); // speeds up gently, never faster than 1.1 s
        for (const p of g.players) if (!s.out[p.id]) { const easy = g.config.level === 1 && !p.bot, trips = (s.trips[p.id] || 0) + 1; if (s.air[p.id] > (easy ? -SOFT : 0)) p.points += 1; else if (easy && trips < LIVES) { s.trips[p.id] = trips; g.events.push({ type: 'trip', player: p.id, early: early(p), left: LIVES - trips }); } else { s.out[p.id] = true; g.events.push({ type: 'out', player: p.id, early: early(p) }); } }
      }
      const alive = (t) => g.players.some((p) => p.team === t && !s.out[p.id]);
      if (!alive(1) || !alive(2)) return alive(1) ? 1 : alive(2) ? 2 : -1;
      return 0;
    },
    timeUp: (g) => { const n = (t) => g.players.filter((p) => p.team === t && !g.s.out[p.id]).length; return n(1) === n(2) ? 0 : n(1) > n(2) ? 1 : 2; },
  },
};

export const JUMP = 0.55; // seconds in the air, for the rules and for the picture
export const LIVES = 3, SOFT = 0.12; // Nhảy dây at Dễ, for people: trips until you are out, and how many seconds after landing the rope still lets you off

export function createActionGame(config, humans, seed = Date.now()) {
  const rules = ACTION[config.game];
  const rng = makeRng(seed);
  return { actionGame: true, config, rules, s: rules.init(rng, config), players: makePlayers(config, humans), time: 0, over: false, winner: 0, events: [], rng };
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

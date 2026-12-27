// The people round a game: villagers who have come over from their places to cheer (game/yard.js says who, where, and at what).
import { THREE } from './models.js';
import { chibi, animateChibi, inHand } from './people.js';
import { hold } from './tools3d.js';
import { NPCS } from '../game/village.js';
import { CHEERS } from '../game/yard.js';
import { TEAMS } from '../core/modes.js';

const REST = CHEERS.find((r) => r.on === 'rest');
// scene: where they stand; ids: which villagers, the last one at the drum; stands: { seats, drum }; look: the point they watch
export function createCrowd(scene, ids, { seats, drum }, look = [0, 0]) {
  const all = Object.assign(new THREE.Group(), { name: 'crowd' }), fans = [], t0 = Math.random() * 9, at = new THREE.Vector3(); let t = 0, strokes = 0, sound = null, next = null, play = null;
  scene.add(all);
  const seat = (i) => { // one comes at a time, so a game never stops for it
    const beats = i === seats.length, [x, z] = beats ? drum : seats[i], team = beats ? 0 : i < seats.length / 2 ? 1 : 2, n = NPCS.find((q) => q.id === ids[beats ? ids.length - 1 : i]); if (!n) return;
    const c = chibi({ ...n.look, ring: null }), H = beats ? hold('trong') : i % 2 ? null : hold(team === 1 ? 'co-xanh' : 'co-do'); c.position.set(x, 0, z); c.rotation.y = Math.atan2(look[0] - x, look[1] - z); all.add(c);
    for (const [k, o] of Object.entries(H || {})) if (k === 'body') c.add(o); else inHand(c.userData[k], o);
    fans.push({ c, i, beats, team, act: null, from: 0, until: 0, idle: t + 1 + (i * 1.7) % 5 });
  };
  return {
    // rows of CHEERS put to use. Returns what one of them shouts, if anything
    cheer(what, team) {
      const row = CHEERS.find((r) => r.on === what); if (!row || !fans.length) return null; strokes = Math.max(strokes, row.drum || 0); sound ??= row.sound;
      const them = fans.filter((f) => !f.beats && (row.side === 'all' || !team || f.team === team)); for (const f of them) { f.act = row.act; f.from = t + (f.i % 4) * 0.09; f.until = t + row.secs + (f.i % 3) * 0.2; }
      const who = them[Math.floor(Math.random() * them.length)]; return who && row.say ? { text: row.say[Math.floor(Math.random() * row.say.length)].replace('{đội}', TEAMS[team]?.name), who: who.c } : null;
    },
    hear(f) { play = f; }, // who plays the sounds they make: f(kind)
    // dt seconds on; most: how many the machine can show
    update(dt, most = 9) {
      t += dt; if (fans.length < Math.min(most, seats.length + 1)) seat(fans.length ? fans.length - 1 : seats.length); // the drummer first
      if (sound) { play?.(sound); sound = null; } if (strokes && (next ??= t) <= t) { play?.('drum'); strokes--; next = strokes ? t + 0.32 : null; }
      fans.forEach((f, k) => {
        f.c.visible = k < most; if (!f.c.visible) return; if (f.beats) return animateChibi(f.c, t + t0, false, strokes || next ? 'drum' : 'idle');
        if (t > f.until && t > f.idle) { f.act = REST.act; f.from = t; f.until = t + REST.secs; f.idle = t + REST.every + (f.i * 1.3) % 4; }
        animateChibi(f.c, t + t0, false, t >= f.from && t < f.until ? f.act : 'idle');
      });
    },
    // you come by: who stands there has a word for you
    greet(x, z) {
      const row = CHEERS.find((r) => r.on === 'visit'), f = fans.find((q) => !q.beats && t > (q.met || 0) && Math.hypot(q.c.position.x - x, q.c.position.z - z) < 1.9); if (!f) return null;
      f.met = t + 14; f.act = row.act; f.from = t; f.until = t + row.secs; return { text: row.say[Math.floor(Math.random() * row.say.length)], who: f.c };
    },
    standing: () => fans.filter((f) => f.c.visible).map((f) => f.c.getWorldPosition(new THREE.Vector3())),
    place: (c) => c.getWorldPosition(at).setY(2.6), // where words over somebody go
  };
}

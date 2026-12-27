// One match on screen: picks the view for the game, reads the player's input, shows whose turn it is and the result.
import { STYLES, TEAMS, ITEMS, GAMES } from '../core/modes.js';
import { drawBoard } from '../render/board2d.js';
import { createFlatBoard } from './flat-board.js';
import { HOW_TO, ABOUT } from './how-to.js';
import { makeStick, steer, dragToTurn, onKey, keys } from './input.js';
import { atLarge, roam, watch, START } from '../game/yard.js';
import { GREEN, topSpeed } from '../game/village.js';
import { JUMP } from '../game/action-game.js';
import { sound } from './sound.js';
import { dot, resultHtml } from './result.js';
import { $, escapeHtml, onSize } from './dom.js';

const itemName = (id) => ITEMS.find((i) => i.id === id)?.name || '';

// onStop(): back to the village. onDone(won): a match was played to its end. yard(place, game): a spot in the village to play on.
export function createPlay({ avatar, yard, onStart, onStop, onDone, say }) {
  const stick = makeStick($('#stick')), actBtn = $('#act-btn'), backBtn = $('#seat-btn'), howto = $('#howto'), shout = $('#shout'), told = $('#told');
  let run = null, place = $('#view'), practice = null; // practice(): the same game with only its main thing

  // again(): starts the same match once more; left out for an online room.
  async function start(session, { view3d = true, again = null, practice: easy = null } = {}) {
    stop(); practice = easy;
    const { game, style, boardSize } = session.config, action = !!GAMES[game].action;
    const kind = action ? 'action' : GAMES[game].arena && STYLES[style].arena ? 'arena' : game !== 'caro' && view3d ? 'board' : 'flat';
    const mine = run = { session, kind, again, view: null, tug: null, intro: action && !session.room, last: 0, frame: 0, shown: false, power: 0, powerT: 0, seen: {}, yard: null, me: null, yaw: 0, said: null, quiet: 0, t: 0 };
    onStart();
    $('#result').hidden = true;
    $('#play').classList.toggle('classic', kind !== 'arena');
    $('#shove').hidden = kind !== 'arena' || style !== 'team';
    $('#power').hidden = game !== 'nem-con';
    actBtn.hidden = !action; actBtn.disabled = false; actBtn.textContent = HOW_TO[game].button || '';
    showHowTo(session.config); shout.hidden = told.hidden = true; $('#play').classList.toggle('seated', kind === 'board'); free(false); home();
    // the 3D views load when first needed
    const view = kind === 'action' ? (await import('../render/action3d.js')).createActionView
      : kind === 'board' ? (await import('../render/board3d.js')).createBoard3D
      : kind === 'arena' ? (await import('../render/arena3d.js')).createArenaView : null;
    const hud = game === 'keo-co' ? (await import('./tug-hud.js')).createTugHud : null;
    if (run !== mine) return; // left while it was loading
    if (kind === 'action' || kind === 'board') run.yard = yard(place, game);
    run.view = kind === 'action' ? view(run.yard, game, avatar())
      : kind === 'board' ? view(run.yard, place, game, { onMove: (m) => session.play(m), myTurn: () => !mine.me && !mine.view?.busy(), tell })
      : kind === 'arena' ? view(place, boardSize, avatar())
      : createFlatBoard(place, { onMove: (m) => session.play(m), onCell: (c) => session.place(c) });
    if (hud) run.tug = hud($('#play'), session, sound);
    if (kind === 'arena') run.yard = run.view; // it has people round its field too
    run.yard?.hear(sound);
    if (kind !== 'flat') dragToTurn(place, () => (mine.me ? mine : mine.view.view), () => {});
    resize();
    run.frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (!run) return;
    cancelAnimationFrame(run.frame);
    run.session.close(); run.view?.dispose(); run.tug?.dispose();
    const fresh = place.cloneNode(); place.replaceWith(fresh); place = fresh; // what the match listened to goes with it
    run = null; for (const q of ['#turn', '#carry', '#result']) $(q).replaceChildren(); $('#result').hidden = true;
    onStop();
  }

  let wide = 1, tall = 1; const resize = onSize($('#play'), (w, h) => { wide = w; tall = h; if (run) { run.want = null; run.lookT = 0; } run?.view?.resize(w, h); });
  // How much of the window the words at the top, and the buttons or the result at the bottom or at the right, take: looked at a
  // few times a second. Words that once took a second row keep it, or the picture would nod with every turn.
  function taken(r, dt) {
    if ((r.lookT = (r.lookT || 0) - dt) <= 0) {
      r.lookT = 0.3; const low = (r.me ? [] : [$('#play .act-row'), $('#result')]).map((e) => e.getBoundingClientRect()).find((b) => b.height), right = low?.left >= wide / 2; r.edge = right ? low.left : wide; $('#play').style.setProperty('--low', `${low && !right ? tall - low.top : 0}px`);
      r.want = [Math.max(r.want?.[0] || 0, $('#play .hud').getBoundingClientRect().bottom / tall), low && !right ? 1 - low.top / tall : 0, right ? 1 - low.left / wide : 0]; r.now ||= r.want;
    }
    r.now = r.now.map((v, i) => v + (r.want[i] - v) * Math.min(1, dt * 6)); r.view.clear?.(...r.now);
  }

  // ---------- The people round the yard, and you among them (game/yard.js) ----------
  // Whenever the game does not need you, you may walk about: set off, and the picture follows you; back in your place it shows the game.
  const free = (on) => { if (run) run.free = on; $('#play').classList.toggle('large', on); }, home = () => { $('#play').classList.remove('about'); backBtn.hidden = true; if (run?.me) { run.me = null; run.view.back(); } };
  function about(r, s, dt) {
    const ok = (r.kind === 'action' || r.kind === 'board') && !r.intro && atLarge(s, r.session.me); free(ok); if (!ok) return r.me && home();
    const team = s.players.find((p) => p.id === r.session.me)?.team, back = r.kind === 'board' && team === 2 ? 0 : Math.PI + (r.view.view?.yaw || 0), was = r.yaw, [mx, mz] = steer(r.me ? r : { yaw: back }, stick, r.me ? dt : 0), game = s.game, [gx, gz] = GREEN[game];
    if (!r.me) { if (Math.hypot(mx, mz) < 0.3 && !r.up) return; r.up = false; const q = r.view.where?.(r.session.me), [x, z] = q ? [q.x, q.z] : START[game].map((v) => (team === 2 ? -v : v)); r.me = { x: gx + x, z: gz + z, face: Math.hypot(mx, mz) > 0.3 ? Math.atan2(mx, mz) : back, held: 9 }; r.yaw = back; backBtn.textContent = r.kind === 'board' ? 'Ngồi vào bàn' : 'Về chỗ'; backBtn.hidden = false; $('#play').classList.add('about'); }
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight'), p = roam({ ...r.me, sprint, hop: r.hop }, mx, mz, dt, r.t, game), top = topSpeed(p); r.hop = false; p.vel = { x: p.vx * top, z: p.vz * top }; p.speed = Math.hypot(p.vel.x, p.vel.z);
    p.held = r.yaw === was ? r.me.held + dt : 0; p.yaw = r.yaw; r.me = p; if (p.speed > 0.3 && p.air == null && (r.stepT = (r.stepT || 0) - dt) <= 0) { sound('step', 0.25); r.stepT = sprint ? 0.26 : 0.36; }
    hear(r, r.yard.greet(p));
  }
  function hear(r, said, loud = false) { if (!said || (!loud && r.t < r.quiet)) return; r.said = { ...said, until: r.t + 2.4 }; r.quiet = r.t + 3.2; shout.textContent = said.text; }
  // A few words when you press, or when something happens: never silence. They lie off the table, whose pieces you are looking at: below
  // it, or above it, or where neither has the room (or you walk about) at the right under the words at the top. The table moves, so they do.
  function tell(text) { if (!run) return; told.textContent = text; told.hidden = !text; run.told = 1 + text.length * 0.045; if (text) putTold(run); }
  function putTold(r) {
    const { top, bottom, mid } = r.me ? { top: 0, bottom: tall } : r.view.table(), w = told.offsetWidth, h = told.offsetHeight, edge = r.edge ?? wide, high = $('#play .hud').getBoundingClientRect().bottom + 8, low = tall * (1 - (r.want?.[1] || 0)) - 4;
    const under = bottom + 8 + h <= low, over = top - 8 - h >= high; told.style.transform = `translate(${Math.max(8, Math.min(under || over ? mid - w / 2 : edge, edge - w - 8))}px, ${under ? bottom + 8 : over ? top - 8 - h : high}px)`;
  }
  function crowd(r, s, dt) {
    r.t += dt; if (!r.yard) return; if (!r.view.busy?.() && !r.intro) for (const [what, team] of watch(r.seen, s)) hear(r, r.yard.cheer(what, team), what === 'won');
    const at = r.said && r.t < r.said.until ? r.yard.words(r.said.who) : null; shout.hidden = !at?.visible; if (shout.hidden) return;
    const half = shout.offsetWidth / 2 + 6, low = $('#play .hud').offsetHeight + shout.offsetHeight + 16; shout.style.transform = `translate(${Math.max(half, Math.min((r.edge ?? wide) - half, at.x))}px, ${Math.max(low, at.y)}px) translate(-50%, -100%)`;
  }

  // How to play: a card before each real-time game. A local match waits for Bắt đầu; an online room can't be paused.
  function showHowTo(config) {
    const { game } = config, how = HOW_TO[game], grows = typeof how.steps === 'function', steps = grows ? how.steps(config) : how.steps;
    howto.hidden = !steps;
    if (!steps) return;
    howto.innerHTML = `<h3>Cách chơi ${GAMES[game].name}</h3><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol><div class="foot">${grows && !config.first && practice ? '<button class="small" id="practice">Ván tập: chỉ bấm nhịp</button>' : ''}<button class="big">Bắt đầu</button></div>`;
    howto.querySelector('.big').onclick = begin; if ($('#practice')) $('#practice').onclick = practice;
  }
  function begin() { howto.hidden = true; if (run) run.intro = false; }

  function tick(now) {
    const r = run, dt = r.last ? Math.min(0.1, (now - r.last) / 1000) : 0; // the first frame starts the clock
    r.last = now; if (!told.hidden && (r.told -= dt) <= 0) told.hidden = true;
    if (!r.intro) r.session.update(dt);
    const s = r.session.state(), me = s?.players.find((p) => p.id === r.session.me);
    if (s) {
      taken(r, dt); $('#play').classList.toggle('over', s.over);
      if (r.kind === 'arena') {
        if (!r.faced && me) { r.faced = true; r.view.view.yaw = me.team === 1 ? Math.PI : 0; }
        r.session.move(...steer(r.view.view, stick, dt));
        r.view.draw(s, r.session.me, dt);
        drawBoard($('#mini').getContext('2d'), s, 150, { me: r.session.me, mini: true });
      } else { about(r, s, dt); r.view.draw(s, r.kind === 'action' ? r.session.me : me?.team, dt, r.me); }
      crowd(r, s, dt); if (!told.hidden) putTold(r);
      if (r.kind === 'action') actionHud(r, s, me, dt); else turnHud(r, s, me);
      if (s.over && !r.shown && !r.view.busy?.()) { r.shown = true; result(r, s, me); }
    }
    for (const e of r.session.events()) notice(e, me);
    r.frame = requestAnimationFrame(tick);
  }

  // ---------- Input ----------
  function act() { // the one button of a real-time game (Space works too)
    if (run?.kind !== 'action') return;
    if (!howto.hidden) return begin();
    const s = run.session.state(); if (!s || s.over) return;
    if (run.tug) run.tug.pull(); else run.session.play(s.game === 'nem-con' ? { power: run.power } : { tap: true });
  }
  const put = () => { if (run?.kind === 'arena') run.session.place(); };
  const shove = () => { if (run?.kind === 'arena') run.session.shove(); }; // team play: knock the piece out of an opponent's hands
  const turnView = () => { const v = run?.kind === 'arena' && run.view?.view; if (v) v.firstPerson = !v.firstPerson; };
  actBtn.onclick = act; $('#drop').onclick = put; $('#shove').onclick = shove; $('#cam').onclick = turnView; $('#quit').onclick = stop; backBtn.onclick = home; $('#stroll-btn').onclick = () => { if (run) run.up = true; };
  onKey((e) => {
    if (!run) return;
    if (run.view?.key?.(e.code)) { keys.delete(e.code); return e.preventDefault(); } // the arrows choose a way on the board before they walk you round it
    if (run.me) { if (e.code === 'Space') { e.preventDefault(); run.hop = !e.repeat; } if (e.code === 'Enter') { e.preventDefault(); home(); } return; } // on your feet: jump, or back to your place
    if (e.code === 'Space' && run.kind !== 'flat') { e.preventDefault(); act(); put(); }
    if (e.code === 'KeyF') shove();
    if (e.code === 'KeyV') turnView();
  });

  // ---------- What the player reads ----------
  // What the rules did by themselves is said in words, or a turn seems to vanish.
  function notice(e, me) {
    const mine = e.team === me?.team, who = mine ? 'bạn' : `đội ${TEAMS[e.team]?.name}`;
    if (e.type === 'timeout') say(`Hết giờ, ${who} mất lượt`);
    if (e.player && e.player === me?.id) {
      if (e.type === 'no') say({ 'empty-hands': `Tay chưa cầm gì: chạy tới món đồ màu ${TEAMS[me.team].name} để nhặt`, 'off-board': 'Bước vào trong bàn rồi mới đặt được', 'cell-taken': 'Ô này có quân rồi, bước sang ô trống', 'not-your-turn': 'Chưa tới lượt bạn, cứ cầm sẵn trên tay', 'no-one': 'Chưa có ai đứng đủ gần để xô' }[e.why] || '');
      if (e.type === 'out') say(e.early ? 'Vấp dây: nhảy sớm quá, chân chạm đất trước khi dây tới' : 'Vấp dây: chưa kịp nhảy, bấm lúc nút sáng');
      if (e.type === 'throw') say(e.hit ? 'Trúng rồi!' : e.high ? 'Mạnh tay quá, còn bay qua vòng' : 'Nhẹ tay quá, còn chưa tới vòng');
    }
    if (e.type === 'refill') say(`Hàng của ${who} hết sỏi: lấy 5 điểm rải lại mỗi ô 1 viên`);
  }
  function actionHud(r, s, me, dt) {
    r.tug?.update(s, r.session.me, dt);
    let info = '', left = s.seconds ? s.seconds - s.time : 0;
    if (s.game === 'keo-co') left = 45 - s.s.pulled;
    if (s.game === 'nhay-day') {
      info = `Vòng ${s.s.jumps}${s.s.out[me?.id] ? ' · bạn bị loại rồi' : ''}`;
      actBtn.classList.toggle('now', (Math.floor(s.s.phase) + 1 - s.s.phase) * s.s.period < JUMP - 0.03 && s.s.phase > 0); // lit = a press now clears the rope
    }
    if (s.game === 'nem-con') {
      r.powerT += dt; r.power = 0.5 + 0.5 * Math.sin(r.powerT * 1.7); $('#power b').style.left = `${r.power * 100}%`; // slow enough to aim
      const who = s.players.find((p) => p.id === s.current), mine = who && who.id === me?.id && !s.s.ball, hits = (team) => s.s.throws.filter((x) => x.team === team && x.hit).length;
      $('#power').classList.toggle('idle', !mine); actBtn.disabled = !mine && !s.over;
      info = `${mine ? `<b style="color:${TEAMS[who.team].color}">Lượt của BẠN</b>` : who ? `Lượt ném: ${dot(who.team)}${escapeHtml(who.name)}` : ''} · lần ${Math.floor(s.s.turn / s.players.length) + 1}/3 · trúng: Xanh ${hits(1)}, Đỏ ${hits(2)}`;
    }
    const clock = s.s.pause > 0 ? (s.s.p?.[me?.id]?.go ? `Mini game còn ${Math.ceil(s.s.pause)}s` : 'Mini game') : s.s.ready > 0 ? 'Sắp vào trận' : left ? `Còn ${Math.max(0, Math.ceil(left))}s` : '';
    $('#turn').innerHTML = s.over ? '' : [info, clock].filter(Boolean).join(' · ');
    $('#carry').innerHTML = r.me ? ABOUT.on : r.free ? ABOUT.off : s.over || actBtn.disabled ? '' : HOW_TO[s.game].hint;
  }

  function turnHud(r, s, me) {
    const busy = !!r.view.busy?.(), how = HOW_TO[r.session.config.game];
    const who = s.current ? s.players.find((p) => p.id === s.current) : null; // turn games rotate team members
    const mine = who ? who.id === me?.id : me?.team === s.turn;
    const by = r.view.by?.() || s.last?.team; // the board may still be showing the move before the last
    $('#turn').innerHTML = s.over && !busy ? '' : busy ? `${dot(by)}Đội ${TEAMS[by].name} đang ${s.game === 'o-an-quan' ? 'rải sỏi' : 'đi'}`
      : `${dot(s.turn)}Lượt đội ${TEAMS[s.turn].name}${who && !mine ? `: ${escapeHtml(who.name)}` : ''}${mine ? ' (bạn)' : ''}${s.turnLeft ? ` · ${Math.ceil(s.turnLeft)}s` : ''}`;
    if (r.me || (r.free && !mine && !busy && !s.over)) $('#carry').innerHTML = r.me ? ABOUT.on : ABOUT.seat;
    else $('#carry').textContent = !me || (s.over && !busy) ? '' : r.kind === 'arena' ? (me.carry ? `Đang cầm: ${itemName(me.carry)}` : `Đi tìm đồ màu ${TEAMS[me.team].name}`)
      : r.kind === 'board' ? r.view.saying() || (busy ? 'Chạm để xem nhanh' : '') : busy ? 'Chạm để xem nhanh' : how.hint;
  }

  function result(r, s, me) {
    const box = $('#result');
    onDone(!!me && s.winner === me.team);
    box.innerHTML = `${resultHtml(s, me)}<div class="foot"><button class="big" id="again">Chơi lại</button><button id="home-btn">Về làng</button></div>`;
    box.hidden = false;
    $('#again').onclick = r.again || stop;
    $('#home-btn').onclick = stop;
  }

  return { start, stop };
}

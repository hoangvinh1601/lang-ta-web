// One match on screen: picks the view for the game, reads the player's input, shows whose turn it is and the result.
import { STYLES, TEAMS, ITEMS, GAMES } from '../core/modes.js';
import { drawBoard } from '../render/board2d.js';
import { createFlatBoard } from './flat-board.js';
import { HOW_TO } from './how-to.js';
import { makeStick, steer, dragToTurn } from './input.js';
import { $, escapeHtml } from './dom.js';

const dot = (team) => `<span class="dot" style="background:${TEAMS[team]?.color}"></span>`;
const itemName = (id) => ITEMS.find((i) => i.id === id)?.name || '';

// onStop(): back to the village. onWin(), onPlayed(): what a match is worth there.
export function createPlay({ avatar, toast, onStart, onStop, onWin, onPlayed }) {
  const stick = makeStick($('#stick')), actBtn = $('#act-btn'), howto = $('#howto');
  let run = null, canvas = $('#view');

  // again(): starts the same match once more; left out for an online room.
  async function start(session, { view3d = true, again = null } = {}) {
    stop();
    const { game, style, boardSize } = session.config, action = !!GAMES[game].action;
    const kind = action ? 'action' : GAMES[game].arena && STYLES[style].arena ? 'arena' : game !== 'caro' && view3d ? 'board' : 'flat';
    const mine = run = { session, kind, again, view: null, tug: null, intro: action && !session.room, last: 0, frame: 0, shown: false, thrower: null, power: 0, powerT: 0 };
    onStart();
    const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; // a canvas keeps its first context for life, so every match gets a new one
    $('#result').hidden = true;
    $('#play').classList.toggle('classic', kind !== 'arena');
    $('#shove').hidden = kind !== 'arena' || style !== 'team';
    $('#power').hidden = game !== 'nem-con';
    actBtn.hidden = !action; actBtn.disabled = false; actBtn.textContent = HOW_TO[game].button || '';
    showHowTo(game);
    // the 3D views load when first needed
    const view = kind === 'action' ? (await import('../render/action3d.js')).createActionView
      : kind === 'board' ? (await import('../render/board3d.js')).createBoard3D
      : kind === 'arena' ? (await import('../render/arena3d.js')).createArenaView : null;
    const hud = game === 'keo-co' ? (await import('./tug-hud.js')).createTugHud : null;
    if (run !== mine) return; // left while it was loading
    run.view = kind === 'action' ? view(canvas, game, avatar())
      : kind === 'board' ? view(canvas, game, { onMove: (m) => session.play(m), myTurn: () => !mine.view?.busy() })
      : kind === 'arena' ? view(canvas, boardSize, avatar())
      : createFlatBoard(canvas, { onMove: (m) => session.play(m), onCell: (c) => session.place(c) });
    if (hud) run.tug = hud($('#play'), session);
    if (run.view.view) dragToTurn(canvas, () => mine.view.view, () => {});
    resize();
    run.last = performance.now(); run.frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (!run) return;
    cancelAnimationFrame(run.frame);
    run.session.close(); run.view?.dispose(); run.tug?.dispose();
    run = null;
    onStop();
  }

  const resize = () => run?.view?.resize(innerWidth, innerHeight);
  addEventListener('resize', resize);

  // How to play: a card before each real-time game. A local match waits for Bắt đầu; an online room can't be paused.
  function showHowTo(game) {
    const { steps } = HOW_TO[game];
    howto.hidden = !steps;
    if (!steps) return;
    howto.innerHTML = `<h3>Cách chơi ${GAMES[game].name}</h3><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol><button class="big">Bắt đầu</button>`;
    howto.querySelector('button').onclick = begin;
  }
  function begin() { howto.hidden = true; if (run) run.intro = false; }

  function tick(now) {
    const r = run, dt = Math.min(0.1, (now - r.last) / 1000);
    r.last = now;
    if (!r.intro) r.session.update(dt);
    const s = r.session.state();
    if (s) {
      const me = s.players.find((p) => p.id === r.session.me);
      if (r.kind === 'arena') {
        if (!r.faced && me) { r.faced = true; r.view.view.yaw = me.team === 1 ? Math.PI : 0; }
        r.session.move(...steer(r.view.view, stick, dt));
        r.view.draw(s, r.session.me, dt);
        drawBoard($('#mini').getContext('2d'), s, 150, { me: r.session.me, mini: true });
      } else r.view.draw(s, r.kind === 'action' ? r.session.me : me?.team, dt);
      if (r.kind === 'action') actionHud(r, s, me, dt); else turnHud(r, s, me);
      if (s.over && !r.shown && !r.view.busy?.()) { r.shown = true; result(r, s, me); }
    }
    r.session.events();
    r.frame = requestAnimationFrame(tick);
  }

  // ---------- Input ----------
  function act() { // the one button of a real-time game (Space works too)
    if (run?.kind !== 'action') return;
    if (!howto.hidden) return begin();
    const s = run.session.state(); if (!s || s.over) return;
    if (run.tug) run.tug.pull(); else run.session.play(s.game === 'nem-con' ? { power: run.power } : { tap: true });
  }
  const place = () => { if (run?.kind === 'arena') run.session.place(); };
  const shove = () => { if (run?.kind === 'arena') run.session.shove(); }; // team play: knock the piece out of an opponent's hands
  const turnView = () => { const v = run?.kind === 'arena' && run.view?.view; if (v) v.firstPerson = !v.firstPerson; };
  actBtn.onclick = act; $('#drop').onclick = place; $('#shove').onclick = shove; $('#cam').onclick = turnView; $('#quit').onclick = stop;
  addEventListener('keydown', (e) => {
    if (!run || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' && run.kind !== 'flat') { e.preventDefault(); act(); place(); }
    if (e.code === 'KeyF') shove();
    if (e.code === 'KeyV') turnView();
  });

  // ---------- What the player reads ----------
  function actionHud(r, s, me, dt) {
    r.tug?.update(s, r.session.me, dt);
    let info = '', left = s.seconds ? s.seconds - s.time : 0;
    if (s.game === 'keo-co') { info = `Dây căng ${Math.round((s.s.tension || 0) * 100)}%`; left = 45 - s.s.pulled; }
    if (s.game === 'nhay-day') {
      info = `Vòng ${s.s.jumps}${s.s.out[me?.id] ? ' · bạn bị loại rồi' : ''}`;
      actBtn.classList.toggle('now', (s.s.phase % 1) > 0.7); // glow: jump now
    }
    if (s.game === 'nem-con') {
      r.powerT += dt; r.power = 0.5 + 0.5 * Math.sin(r.powerT * 1.7); $('#power b').style.left = `${r.power * 100}%`; // slow enough to aim
      const who = s.players.find((p) => p.id === s.current), mine = who && who.id === me?.id, hits = (team) => s.s.throws.filter((x) => x.team === team && x.hit).length;
      if (who && who.id !== r.thrower) { r.thrower = who.id; if (mine) toast('Tới lượt bạn ném!'); }
      $('#power').classList.toggle('idle', !mine); actBtn.disabled = !mine && !s.over;
      info = `${mine ? '<b>Lượt của BẠN</b>: bấm Ném khi kim vào vùng xanh' : who ? `Lượt ném: ${dot(who.team)}${escapeHtml(who.name)}` : ''} · lần ${Math.floor(s.s.turn / s.players.length) + 1}/3 · trúng: Xanh ${hits(1)}, Đỏ ${hits(2)}`;
    }
    const clock = s.s.pause > 0 ? ` · mini game còn ${Math.ceil(s.s.pause)}s` : left ? ` · còn ${Math.max(0, Math.ceil(left))}s` : '';
    $('#turn').innerHTML = s.over ? '' : info + clock;
    $('#carry').textContent = HOW_TO[s.game].hint;
  }

  function turnHud(r, s, me) {
    const busy = !!r.view.busy?.(), how = HOW_TO[r.session.config.game];
    const who = s.current ? s.players.find((p) => p.id === s.current) : null; // turn games rotate team members
    const mine = who ? who.id === me?.id : me?.team === s.turn;
    $('#turn').innerHTML = s.over ? '' : busy && r.kind === 'flat' ? 'Đang xem lại nước vừa đi'
      : `${dot(s.turn)}Lượt đội ${TEAMS[s.turn].name}${who && !mine ? `: ${escapeHtml(who.name)}` : ''}${mine ? ' (bạn)' : ''}${s.turnLeft ? ` · ${Math.ceil(s.turnLeft)}s` : ''}`;
    $('#carry').textContent = !me ? '' : r.kind === 'arena' ? (me.carry ? `Đang cầm: ${itemName(me.carry)}` : `Đi tìm đồ màu ${TEAMS[me.team].name}`)
      : r.kind === 'board' ? (busy ? 'Đối thủ đang đi, chạm để xem nhanh' : how.hint3d) : busy ? 'Đang rải… chạm để xem nhanh' : how.hint;
  }

  function result(r, s, me) {
    const box = $('#result'), won = me && s.winner === me.team;
    const title = !s.winner ? 'Hòa rồi!' : won ? 'Đội bạn thắng!' : `Đội ${TEAMS[s.winner].name} thắng`;
    const rows = [...s.players].sort((a, b) => b.points - a.points)
      .map((p) => `<tr><td>${dot(p.team)}${escapeHtml(p.name)}${p.bot ? ' (máy)' : ''}</td><td>${p.points} điểm</td></tr>`).join('');
    if (won) onWin();
    onPlayed();
    box.innerHTML = `<h3>${title}</h3>${won ? '<p>Bạn được thưởng 5 xu!</p>' : ''}<table>${rows}</table><div class="row"><button class="big" id="again">Chơi lại</button><button id="home-btn">Về làng</button></div>`;
    box.hidden = false;
    $('#again').onclick = r.again || stop;
    $('#home-btn').onclick = stop;
  }

  return { start, stop };
}

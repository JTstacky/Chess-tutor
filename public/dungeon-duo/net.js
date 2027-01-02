// Dungeon Duo on two tablets. The host's tablet runs the dungeon; the other one sends its finger and draws what the host
// tells it, about thirty times a second. Each player has the whole screen to steer with, and both have to be ready.
// (Loaded after the game's own scripts, whose names it shares. build_site.py makes the few changes in them that ask duoNet.)
(function () {
  const link = window.TGLan && TGLan.pair('dungeon-duo', { message: m => got(m), up: on => joined(on) }); if (!link) return;
  const host = link.host, me = host ? 0 : 1, own = (window.TGOffline && TGOffline.playing() || {}).name || 'You', names = host ? [own, link.name()] : [link.name(), own], SKIP = new Set(['old', 'pose', 'switched', 'tiltFrom', 'liftFrom', 'tilt', 'lift', 'seen', 'owner', 'pts', 'marks']);
  let ok = false, sent = 0, events = [], uid = 0, helping = false, lastStick = '', stickAt = 0, started = false;
  const net = window.duoNet = {
    me, names, size: null,
    go: () => host ? !link.up ? 'Waiting for ' + names[1] + '…' : ok ? 'Start adventure' : names[1] + ' isn’t ready yet' : ok ? 'Ready! Waiting…' : 'I’m ready!',
    color: () => (host ? ok && link.up : !ok) ? gold : '#b9b3d6',
    press: () => { if (!host) { ok = !ok; mineAt = performance.now(); tone(ok ? 880 : 420, .15); link.send({ k: 'ready', ok }); } else if (ok && link.up) start(); else tone(220, .12); },
    end: won => won ? 'Play again' : 'Try again', hint: 'Drag anywhere to move   •   Attacks and skills are automatic', state: () => ({ ok, up: link.up, mode, room, players, foes, sent }),
  };
  const tell = t => { hint.textContent = t; hint.hidden = !t; }, real = { start, pause, pick, select, confirmChoice, showScene, spray, ring, tone, tick, draw };
  function joined(on) {
    if (host) { ok = false; sticks[1] = null; if (!on && active()) real.pause(); tell(on ? '' : started ? 'Waiting for ' + names[1] + '’s device…' : ''); } else { ok = false; tell(on ? '' : 'Looking for ' + names[0] + '’s game…'); if (on) { link.send({ k: 'pick', n: data.picks[1] }); } }
  }

  // ---- what each player may press
  pick = (i, n) => { if (i !== me) return; real.pick(i, n); if (!host) { mine = (n + 4) % 4; mineAt = performance.now(); link.send({ k: 'pick', n: mine }); } };
  confirmChoice = i => { if (i !== me) return; if (host) real.confirmChoice(i); else { ready[1] = true; link.send({ k: 'sure', n: selection }); } };
  select = n => { real.select(n); if (!host) link.send({ k: 'choose', n }); };
  if (host) {
    start = () => { started = true; real.start(); };
    showScene = s => { if (s === 'pick') ok = false; real.showScene(s); };
  } else {
    pause = () => link.send({ k: 'pause' }); start = () => link.send({ k: 'again' });
    showScene = s => { if (s === 'help') { helping = true; mode = 'help'; } else if (helping) { helping = false; mode = 'pick'; } else link.send({ k: 'heroes' }); };
  }
  let mine = data.picks[1], mineAt = 0;

  // ---- one finger, anywhere on the screen
  canvas.onpointerdown = e => {
    e.preventDefault(); unlock(); const p = point(e), b = hitButton(p); if (b) { tone(580, .08); b.act(); return; }
    if (active() && !sticks[me]) { canvas.setPointerCapture(e.pointerId); sticks[me] = { ...p, id: e.pointerId, dx: 0, dy: 0 }; }
  };
  function stick() { const s = sticks[1], now = performance.now(), t = JSON.stringify(s ? [Math.round(s.dx), Math.round(s.dy)] : 0); if (t === lastStick && now - stickAt < 120) return; if (t !== lastStick && now - stickAt < 15 && s) return; lastStick = t; stickAt = now; link.send({ k: 'stick', s: JSON.parse(t) }); }
  function got(m) {
    if (!host) return show(m);
    if (m.k === 'stick') sticks[1] = m.s && active() ? { id: -1, x: -900, y: -900, dx: clamp(+m.s[0] || 0, -45, 45), dy: clamp(+m.s[1] || 0, -45, 45) } : null;
    else if (m.k === 'pick' && heroes[m.n]) { data.picks[1] = m.n; save(); tone(500, .1); }
    else if (m.k === 'ready') { ok = !!m.ok; if (ok) chime(); }
    else if (m.k === 'choose' && mode === 'upgrade' && choices[m.n]) real.select(m.n);
    else if (m.k === 'sure' && mode === 'upgrade') { if (m.n === selection) real.confirmChoice(1); }
    else if (m.k === 'pause') { if (active() || mode === 'pause') real.pause(); }
    else if (m.k === 'again' && ['win', 'lose'].includes(mode)) start();
    else if (m.k === 'heroes' && ['win', 'lose', 'pause'].includes(mode)) showScene('pick');
  }

  // ---- the host tells
  const plain = (k, v) => SKIP.has(k) ? undefined : k === 'target' ? v && { type: v.type } : typeof v === 'number' ? Math.round(v * 100) / 100 : v, id = a => { for (const o of a) o.uid ||= ++uid; return a; };
  if (host) {
    spray = (...a) => { events.push(['s', ...a]); real.spray(...a); }; ring = (...a) => { events.push(['r', ...a]); real.ring(...a); }; tone = (...a) => { if (mode !== 'pick') events.push(['t', ...a]); real.tone(...a); };
    draw = () => {
      real.draw(); const t = performance.now(); if (events.length > 200) events = []; if (!link.up || t - sent < 31 || link.waiting() > 60000) return; sent = t;
      link.send({ k: 'd', d: JSON.stringify({ mode: mode === 'help' ? 'pick' : mode, size: [W, H], room, loot, spell, linked, notice, noticeTime, budget, total, selection, ready, reward, age, ok, picks: data.picks, wins: data.wins, gems: data.gems, best: data.best, choices: choices.map(c => gifts.indexOf(c)),
        players, foes: id(foes), shots: id(shots), drops: id(drops), magic: id(magic), fallen: id(fallen), bursts: id(bursts), hazards: id(hazards), seal: seal && { ...seal, e: foes.indexOf(seal.e) }, trails, ev: events.splice(0).slice(-60) }, plain) });
    };
    return;
  }

  // ---- the other tablet shows
  // Things keep their place in `seen` from one telling to the next, so they glide between tellings and the drawing keeps its own poses.
  function merge(list, fresh, key) { const was = new Map(list.map((o, i) => [key(o, i), o])); return fresh.map((f, i) => { const o = was.get(key(f, i)); if (!o) { f.tx = f.x; f.ty = f.y; return f; } const { x, y } = o; for (const k in o) if (!(k in f) && !SKIP.has(k)) delete o[k]; Object.assign(o, f); o.tx = f.x; o.ty = f.y; if (hypot(f.x - x, f.y - y) < 90) { o.x = x; o.y = y; } return o; }); }
  const byId = o => o.uid, byPlace = (o, i) => i;
  function show(m) {
    if (m.k !== 'd') return; const d = JSON.parse(m.d), before = mode;
    if (!net.size || net.size[0] !== d.size[0] || net.size[1] !== d.size[1]) { net.size = d.size; resize(); trails = []; }
    room = d.room; loot = d.loot; spell = d.spell; linked = d.linked; notice = d.notice; noticeTime = d.noticeTime; budget = d.budget; total = d.total; reward = d.reward; ready = d.ready; if (performance.now() - mineAt > 600) ok = d.ok;
    data.picks[0] = d.picks[0]; if (performance.now() - mineAt > 600) data.picks[1] = d.picks[1]; data.wins = d.wins; data.gems = d.gems; data.best = d.best; selection = d.selection; choices = d.choices.map(i => gifts[i]);
    players = merge(players, d.players, byPlace); foes = merge(foes, d.foes, byId); shots = merge(shots, d.shots, byId); drops = merge(drops, d.drops, byId); magic = d.magic; fallen = d.fallen; bursts = d.bursts; hazards = d.hazards; seal = d.seal && { ...d.seal, e: foes[d.seal.e] || d.seal.at };
    if (!(helping && d.mode === 'pick')) { helping = false; if (before !== d.mode) { clearInput(); mode = d.mode; buttons = []; age = d.age; if (mode === 'fight' || mode === 'trace') { trails = []; fx = []; } } }
    if (mode === 'trace') { if (trails.length !== 2) trails = [makeTrail(0), makeTrail(1)]; d.trails.forEach((t, i) => Object.assign(trails[i], t)); } else trails = [];
    for (const [k, ...a] of d.ev) (k === 's' ? real.spray : k === 'r' ? real.ring : real.tone)(...a);
  }
  tick = dt => {
    now += dt; age += dt; noticeTime -= dt; for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.t -= dt; } fx = fx.filter(f => f.t > 0).slice(-350);
    const k = 1 - Math.exp(-dt * 22); for (const s of shots) { s.tx += s.vx * dt; s.ty += s.vy * dt; } for (const l of [players, foes, shots, drops]) for (const o of l) { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
    if (active()) stick();
  };
  blurGame = () => { clearInput(); if (active()) link.send({ k: 'pause' }); };
  window.addEventListener('blur', blurGame); document.addEventListener('visibilitychange', () => { if (document.hidden) blurGame(); });
  tell('Looking for ' + names[0] + '’s game…');
})();

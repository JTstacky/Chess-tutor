// The existing two-seat TGLan room still handles discovery, invites and reconnect.
// Its host chooses the rules and owns the turn order. Neither seat is a fleet server.
(function () {
  'use strict';
  const R = SeaRules, id = 'sea-battle', protocol = 2;
  const get = (key, temporary = false) => {
    try { return JSON.parse((temporary ? sessionStorage : localStorage).getItem(key)); } catch { return null; }
  };
  function put(key, value, temporary = false) {
    try {
      const store = temporary ? sessionStorage : localStorage;
      if (value === null) store.removeItem(key);
      else store.setItem(key, JSON.stringify(value));
    } catch { /* A private browser may deny storage. The open tab still works. */ }
  }
  const token = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('.');
  const cleanName = value => String(value || 'Player').trim().slice(0, 16) || 'Player';
  const color = (value, fallback) => /^#[\da-f]{6}$/i.test(String(value)) ? String(value) : fallback;
  const options = saved => ({
    size: ['small', 'medium', 'big'].includes(saved?.size) ? saved.size : 'small',
    more: saved?.more === '0' ? '0' : '1',
    level: ['0', '1', '2'].includes(saved?.level) ? saved.level : '0'
  });
  // Preserve the colours of the original table choices without creating or changing a badge.
  const legacy = { cat: '#ffb95e', dog: '#8ed6f5', panda: '#9fe0a5', fox: '#a9e3d1',
    lion: '#7ecdf2', unicorn: '#d3c2ff', dino: '#ffc46b', penguin: '#ffce9f' };
  const colours = ['#ffb95e', '#8ed6f5', '#9fe0a5', '#ff9687', '#d3c2ff', '#ff9ac1', '#a9e3d1', '#ffe879'];

  function open(draw) {
    const profile = window.TGOffline?.playing() || {};
    const old = get('table.me') || get('tg.table.me') || {};
    const saved = get('table.' + id) || get('tg.' + id) || {};
    const player = { name: cleanName(profile.name || 'You'), colour: color(saved.colour,
      color(profile.colour || profile.color || old.colour || old.color, legacy[old.pal])) };
    const berth = 'tg.sea-battle.berth', ticket = 'tg.sea-battle.return';
    const pass = get(ticket, true) || token();
    let opts = options(saved), S = null, seats = [], round = '', again = [false, false], wins = [0, 0];
    let link, peer, guest, channel, lastFrame = 0, frame = 0, command = 0, received = 0;
    let connected = false, waiting = false, ready = false, standby = false, late = false, incompatible = false;
    let timer, retry, grace, botKey, result, locked = false, invited;
    const host = () => !link || link.host;
    const seat = () => host() ? 0 : 1;
    const live = () => !!(link?.up && connected);
    const others = () => host() ? guest : seats[0];
    const snapshot = () => ({
      host: host(), seat: seat(), up: live(), linked: !!link, late, incompatible,
      waiting, ready: host() ? !!guest?.ready : ready, locked: locked || S?.pending != null,
      stage: late ? 'late' : S ? 'play' : 'lobby', opts, round, again, wins, over: result,
      seats: S ? seats : host() ? [player, guest] : [seats[0], player],
      opponent: others()?.name || link?.name() || 'Robo Owl',
      S: host() ? S : null, view: S && R.view(S, seat())
    });
    function show() {
      if (link) TGLan.tell({ lobby: !S && !host(), ready: !S && !host() && ready && !late });
      draw(snapshot());
    }
    function save() {
      put('table.' + id, { ...saved, ...(host() ? opts : {}), colour: player.colour });
    }
    function choose(key, value) {
      if (S) return;
      if (key === 'colour') {
        if (!colours.includes(value)) return;
        player.colour = value;
        if (!host()) crew();
      } else {
        if (!host() || !['size', 'more', 'level'].includes(key)) return;
        opts = options({ ...opts, [key]: value });
      }
      save();
      share();
      show();
    }
    function remember() {
      // Scoped to this page session and round. No fleet in a synced save or link message.
      if (!host()) put(berth, S ? { round, ships: S.ships[1] } : null, true);
    }
    function clearBot() {
      clearTimeout(timer);
      botKey = null;
    }
    function think() {
      if (!S || !host() || result || (link && !standby)) return clearBot();
      const plan = R.bot(S, 1, +opts.level);
      if (!plan) return clearBot();
      if (botKey === plan.key) return;
      clearBot();
      botKey = plan.key;
      timer = setTimeout(() => {
        botKey = null;
        if ((!link || standby) && S && R.act(S, 1, plan.a)) changed();
      }, plan.in);
    }
    function changed() {
      const end = R.over(S);
      if (end && !result) wins[end.win]++;
      result = end;
      share();
      show();
      think();
    }
    function begin() {
      if (!host() || (link && (!live() || !guest?.ready))) return;
      clearBot();
      round = token();
      const other = guest || { name: 'Robo Owl', colour: '#b6a5f2', bot: true };
      seats = [player, { name: other.name, colour: other.colour, bot: !!other.bot }];
      if (seats[1].name === seats[0].name) seats[1].name += ' 2';
      S = R.make(opts, link ? 0 : null);
      again = [false, false];
      result = null;
      standby = false;
      changed();
    }
    function lobby() {
      if (!host()) return;
      clearBot();
      clearTimeout(retry);
      S = result = null;
      seats = [];
      round = '';
      standby = waiting = false;
      again = [false, false];
      if (guest) guest.ready = false;
      if (invited && link?.up) {
        const { m, k } = invited;
        invited = null;
        welcome(m, k);
      } else { share(); show(); }
    }
    function rematch(i) {
      if (!result) return;
      again[i] = true;
      if (!link) return begin();
      if (!host()) send({ k: 'again' });
      else if (again.every(Boolean) && live()) return begin();
      else share();
      show();
    }
    function play() {
      if (!link || host()) return begin();
      if (!live() || late) return;
      ready = !ready;
      crew();
      show();
    }
    function action(a) {
      if (!S || result || waiting || late || locked || !a) return false;
      // A placement gesture never even triggers a network update.
      if (['turn', 'move', 'mix'].includes(a.t)) {
        const ok = R.act(S, seat(), a);
        if (ok) remember();
        show();
        return ok;
      }
      if (link && !live() && !standby) return false;
      if (host()) {
        if (!R.act(S, 0, a)) return false;
        changed();
      } else {
        if (a.t === 'fire') {
          if (![a.x, a.y].every(v => Number.isInteger(v) && v >= 0 && v < S.size)) return false;
          const p = a.y * S.size + a.x;
          if (!R.canFire(S, 1, p)) return false;
          send({ k: 'fire', n: S.n, p });
        } else if (S.stage === 'place' && a.t === (S.ready[1] ? 'wait' : 'ready')) {
          send({ k: 'set', ready: a.t === 'ready' });
        } else return false;
        locked = true;
      }
      return true;
    }

    // One allow-list for initial, in-game, end-of-game and reconnect frames.
    // No serialising the game, the local view, options storage or an input event.
    function share() {
      if (!host() || !live() || !peer) return;
      const crew = S ? seats : [player, guest];
      const state = {
        k: 'state', v: protocol, channel, frame: ++frame, round,
        seats: crew.map(s => ({ name: s.name, colour: s.colour })),
        opts: options(opts), wins: wins.slice(), again: again.slice(), ready: !!guest.ready,
        board: S ? R.record(S) : null
      };
      link.send(state, peer);
      clearTimeout(retry);
      if (S?.pending != null) retry = setTimeout(share, 1900);
    }
    function send(fields) {
      if (link?.up && !host()) link.send({ v: protocol, channel, round, order: ++command, ...fields });
    }
    function crew() {
      send({ k: 'crew', name: player.name, colour: player.colour, ready });
    }
    function hello() {
      channel = token();
      command = lastFrame = 0;
      send({ k: 'hello', pass, name: player.name, colour: player.colour, ready });
    }
    function welcome(m, k) {
      if (!m.pass || !m.channel || !link.up) return;
      if (S && guest.pass !== m.pass) {
        invited = { m, k };
        link.send({ k: 'late', v: protocol, channel: m.channel }, k);
        return;
      }
      peer = k;
      channel = m.channel;
      received = m.order;
      connected = true;
      incompatible = waiting = false;
      clearTimeout(grace);
      if (!S) guest = { pass: m.pass, name: cleanName(m.name), colour: color(m.colour, colours[1]), ready: !!m.ready };
      if (standby) {
        // Return control to the real captain. Do not send the stand-in fleet.
        clearBot();
        standby = false;
        S.ships[1] = null;
        seats[1].bot = false;
      }
      if (S && result && again.every(Boolean)) return begin();
      share();
      show();
    }
    function receive(m, k) {
      if (m.k === 'hello') return welcome(m, k);
      if (!live() || peer !== k || m.channel !== channel || !Number.isSafeInteger(m.order) || m.order <= received) return;
      received = m.order;
      if (m.k === 'crew' && !S) {
        Object.assign(guest, { name: cleanName(m.name), colour: color(m.colour, colours[1]), ready: !!m.ready });
        share();
        show();
        return;
      }
      if (!S || round !== m.round) return;
      if (m.k === 'again' && result) return rematch(1);
      if (result) return;
      let ok = false;
      if (m.k === 'set' && S.stage === 'place') ok = R.act(S, 1, { t: m.ready ? 'ready' : 'wait' });
      if (m.k === 'fire' && m.n === S.n && R.canFire(S, 1, m.p)) {
        ok = R.act(S, 1, { t: 'fire', x: m.p % S.size, y: Math.floor(m.p / S.size) });
      }
      if (m.k === 'answer') {
        if (R.accept(S, m.n, m.reply)) changed();
      } else if (ok) changed();
      else share(); // stale tap or already resolved
    }
    function update(m) {
      if (!link.up || channel !== m.channel) return;
      if (m.k === 'late') {
        late = true;
        waiting = false;
        clearTimeout(grace);
        return show();
      }
      if (m.k !== 'state' || !Number.isSafeInteger(m.frame) || m.frame <= lastFrame) return;
      const nextOptions = options(m.opts);
      let next = null;
      if (m.board) {
        next = R.replay(nextOptions, m.board);
        if (!next) return;
        const backup = m.round === round && S ? S.ships[1] : null;
        const local = backup ? null : get(berth, true);
        next.ships[1] = R.restore(next, 1, backup || (local?.round === m.round ? local.ships : null));
        if (!next.ships[1]) return;
      }
      const fresh = !S || round !== m.round;
      lastFrame = m.frame;
      connected = true;
      late = locked = incompatible = waiting = false;
      clearTimeout(grace);
      seats = m.seats.map((s, i) => ({ name: cleanName(s.name), colour: color(s.colour, colours[i]) }));
      ready = !!m.ready;
      opts = nextOptions;
      S = next;
      round = m.round;
      again = m.again;
      wins = m.wins;
      result = S && R.over(S);
      if (fresh || !S) remember();
      if (S?.pending != null) {
        const reply = R.answer(S, 1, S.pending);
        if (reply) send({ k: 'answer', n: S.n, reply });
      }
      show();
    }
    function message(m, k) {
      if (!m) return;
      if (m.v !== protocol) {
        if (!connected && (m.k === 'me' || m.k === 'state')) { incompatible = true; show(); }
        return;
      }
      if (host()) receive(m, k);
      else update(m);
    }
    function disconnected() {
      connected = false;
      locked = false;
      clearTimeout(retry);
      clearTimeout(grace);
      if (host() && !S) guest = null;
      if (S && !result && !standby) {
        grace = setTimeout(() => { if (!live() && !standby && !late) { waiting = true; show(); } }, 900);
      }
      show();
    }
    function carryOn() {
      if (!host() || !S || !waiting || live()) return;
      S.ships[1] = R.restore(S, 1, null);
      if (!S.ships[1]) return lobby();
      standby = true;
      seats[1].bot = true;
      waiting = false;
      if (S.pending !== null) R.accept(S, S.n, R.answer(S, 1, S.pending));
      changed();
    }
    const handlers = {
      message,
      up(on) {
        if (!on) return disconnected();
        if (!host()) hello();
        show();
      },
      seat(k, on) {
        if (!on && invited?.k === k) invited = null;
        if (!on && k === peer) disconnected();
      }
    };
    link = window.TGLan?.pair(id, handlers, 2) || null;
    player.colour ||= colours[seat()];
    if (link) {
      if (!host()) put(ticket, pass, true);
      TGLan.tell({ lobby: true, ready: false });
      if (link.up && !host()) hello();
    }
    window.__table = { G: R, state: snapshot, act: action };
    const api = { play, choose, act: action, lobby, rematch: () => rematch(seat()), carryOn, state: snapshot };
    queueMicrotask(show);
    return api;
  }
  window.SeaRoom = { open, colours };
})();

// What the table games share: choosing (each player picks an animal and taps Ready), two to four tablets or the computer, turns,
// sounds and the end of a game. The hosting tablet holds the whole game. The other one only ever gets what its own player
// may see, so a hand of cards or a fleet stays private. A game gives: make, view, act, draw, over, and bot, sys and leave if needed;
// pick(opts, key) runs after the host taps an option and may set the others, and an option's is(opts) says which of its values to light up;
// players: [2, 4] lets in more than two. People sit first (seat 0 hosts), then computer players.
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), A = window.TGArt, el = (tag, p = {}, to) => { const e = Object.assign(document.createElement(tag), p); if (to) to.append(e); return e; };
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const PALS = ['cat', 'dog', 'panda', 'fox', 'lion', 'unicorn', 'dino', 'penguin'], BOTS = [['Robo Owl', 'owl'], ['Robo Frog', 'frog'], ['Robo Mouse', 'mouse']];
  const LEVELS = { k: 'level', label: 'How clever is the computer?', values: [['0', 'Easy'], ['1', 'Medium'], ['2', 'Clever']], def: '0' };
  let audio, mute = !!get('tg.table.mute');
  const ears = () => { audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume(); return audio; };
  // A wooden bar struck with a soft mallet: the note, a quick bright knock above it, and nothing held on.
  const bar = (f, at = 0, v = .16, d = .5) => { if (mute) return; try { const c = ears(), t = c.currentTime + at; for (const [m, a, l] of [[1, v, d], [3.93, v * .22, d * .22], [9.2, v * .07, .03]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(c.destination); o.start(t); o.stop(t + l + .02); } } catch { } };
  const noise = (d, f, v) => { if (mute) return; try { audio ||= new AudioContext(); const n = audio.sampleRate * d, b = audio.createBuffer(1, n, audio.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(audio.destination); s.start(); } catch { } };
  const SND = { tap: () => { noise(.025, 1900, .12); bar(294, 0, .05, .09); }, card: () => noise(.09, 2600, .22), good: () => [392, 523, 659].forEach((f, i) => bar(f, i * .075)), oops: () => { bar(220, 0, .13, .35); bar(175, .13, .13, .45); }, win: () => { [392, 523, 659, 784].forEach((f, i) => bar(f, i * .11)); [523, 659, 1047].forEach(f => bar(f, .5, .12, .9)); }, lose: () => [330, 294, 247, 196].forEach((f, i) => bar(f, i * .2, .12, .6)), splash: () => noise(.4, 900, .4), boom: () => { noise(.55, 420, .8); bar(65, 0, .4, .5); }, turn: () => { bar(440, 0, .09, .3); bar(587, .1, .1, .4); } };
  // Plain drawn signs, in the colour of the words beside them.
  const sign = (d, more = '') => `<svg class="sign" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${more}<path d="${d}"/></svg>`, cone = '<path d="M3 9.5v5h3.6L12 19V5L6.600 9.500z" fill="currentColor"/>';
  const ICON = { sound: sign('M15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.500a8 8 0 0 1 0 11', cone), muted: sign('M16 9.500l5 5M21 9.500l-5 5', cone), tick: sign('M4.500 12.500l5 5L19.500 7'), mix: sign('M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.800 0 3-1.300 4-3M13.500 10c1-1.700 2.200-3 4-3H21M18 4l3 3-3 3M18 14l3 3-3 3') };
  addEventListener('pointerdown', () => { if (audio && audio.state === 'suspended') audio.resume(); });

  // who has the most: a seat, several seats, or -1 when nobody is ahead
  const best = l => { const m = Math.max(...l), w = l.map((x, i) => x === m ? i : -1).filter(i => i >= 0); return w.length === l.length ? -1 : w.length > 1 ? w : w[0]; }, list = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || '';
  window.TGTable = { el, $, SND, ICON, ears, quiet: () => mute, run, best, list };
  // What was chosen last time is kept for each child, as the games' saves are: only keys that start with tg. are the whole tablet's.
  function run(G) {
    // a game may bring sounds of its own, { tap, card, good, … }: they are only played while the sound is on
    for (const k in G.sounds || {}) SND[k] = (...a) => { if (!mute) try { G.sounds[k](...a); } catch { } };
    const kept = get('table.' + G.id) || get('tg.' + G.id) || {}, me = (window.TGOffline && TGOffline.playing()) || {}, mine = get('table.me') || get('tg.table.me') || {}, all = G.options.concat(LEVELS), chosen = Object.fromEntries(all.map(o => [o.k, kept[o.k] ?? o.def]));
    for (const o of all) if (!o.values.some(v => v[0] === chosen[o.k])) chosen[o.k] = o.def;
    let link = null, stage = 'lobby', S = null, n = 0, seats = [], wins = {}, again = [], opts = chosen, bots = {}, view = null, over = null, shown = '', you = 0, crowd = [];   // crowd: on a tablet that joined, who is there (the host first)
    const self = { name: me.name || 'You', pal: PALS.includes(mine.pal) ? mine.pal : PALS[0], ready: false }, most = (G.players || [2, 2])[1], guests = {};   // guests: on the host, by the tablet's own number
    const there = () => Object.keys(guests).sort().map(k => guests[k]), everyone = () => host() ? [self, ...there()] : crowd;
    document.title = G.title; document.body.style.setProperty('--bg', G.bg);
    document.body.innerHTML = '<header><a href="/">← <span class="long">&nbsp;Teng Games</span></a><div id="seats"></div><button id="mute" aria-label="Sound"></button></header><main id="main"></main>';
    const main = $('#main'), muteB = $('#mute'), sound = () => { muteB.innerHTML = mute ? ICON.muted : ICON.sound; muteB.setAttribute('aria-pressed', mute); muteB.setAttribute('aria-label', mute ? 'Turn sound on' : 'Turn sound off'); }; sound(); muteB.onclick = () => { mute = !mute; put('tg.table.mute', mute); sound(); SND.tap(); };
    const host = () => !link || link.host, seat = () => link && !link.host ? you : 0;
    const start = () => {
      if (!window.TGLan) return; link = TGLan.pair(G.id, { message: got, seat: came, up: on => { if (on && !link.host && !mine.pal) { mine.pal = 'x'; self.pal = PALS[+link.seat() || 1]; }   // so that not everybody starts as the cat
        if (on && !link.host) link.send({ k: 'me', ...self }); lost(); if (stage === 'lobby') lobby(); } }, most);
      if (link) { if (!link.host) crowd = [{ name: link.name('h'), pal: 'dog' }]; TGLan.tell({ lobby: true }); }
    };

    // ---- between the tablets
    function came(k, on) {   // on the host: a tablet came in, or went
      if (on) { const at = seats.findIndex(x => x.from === k); guests[k] = { k, name: link.name(k), pal: 'dog', ready: false, late: stage === 'play' && at < 0 }; if (stage === 'play' && at >= 0) { seats[at].away = false; if (seats[at].stand) { seats[at].bot = seats[at].stand = false; if (bots[at]) { clearTimeout(bots[at].t); delete bots[at]; } } table(); } }
      else { delete guests[k]; const i = seats.findIndex(x => x.from === k); if (stage === 'play' && i >= 0 && !seats[i].gone && !seats[i].stand) seats[i].away = true; }
      if (stage === 'lobby') lobby(); else if (over) rematch(); lost();
    }
    function got(m, k) {
      if (link.host) {
        const p = guests[k]; if (!p) return;
        if (m.k === 'me') { const was = p.ready; Object.assign(p, { name: String(m.name).slice(0, 14), pal: PALS.includes(m.pal) ? m.pal : 'dog', ready: !!m.ready }); if (p.ready && !was) SND.turn(); if (stage === 'lobby') lobby(); share(); }
        else if (m.k === 'a' && stage === 'play') { const i = seats.findIndex(x => x.from === k); if (i > 0) act(i, m.a); }
        else if (m.k === 'again') { const i = seats.findIndex(x => x.from === k); if (i > 0) { again[i] = true; rematch(); } }
      } else if (m.k === 'state') {
        crowd = m.crowd; opts = m.opts; seats = m.seats; again = m.again; wins = m.wins; you = m.you; const was = stage; stage = m.stage === 'play' && you < 0 ? 'late' : m.stage; if (was !== stage && stage === 'lobby') self.ready = false;
        if (stage === 'lobby' || stage === 'late') { over = null; view = null; lobby(); } else { view = m.view; over = m.over; table(was !== stage || m.fresh); }
      }
    }
    function share(fresh) {
      if (!link || !link.host) return; const all = everyone().map(p => ({ name: p.name, pal: p.pal, ready: p.ready }));
      for (const k in guests) { const at = stage === 'play' ? seats.findIndex(x => x.from === k) : 0; link.send({ k: 'state', stage, opts, seats, again, wins, fresh, crowd: all, you: at, view: S && at > 0 ? G.view(S, at) : null, over }, k); }
    }
    // Somebody's tablet is out of reach: wait, and let the host carry on without that player where the game allows it.
    function lost() {
      const gone = !link ? [] : link.host ? stage === 'play' && !over ? seats.filter(x => x.away) : [] : link.up ? [] : [{ name: crowd[0]?.name || link.name('h') }], key = gone.map(x => x.name).join(); let d = $('.lost'); if (d && d.dataset.key !== key) { d.remove(); d = null; } clearTimeout(lost.t); if (!gone.length || d) return;
      lost.t = setTimeout(() => {
        d = el('div', { className: 'lost' }, document.body); d.dataset.key = key; el('div', { textContent: 'Waiting for ' + list(gone.map(x => x.name + '’s')) + ' device' + (gone.length > 1 ? 's' : '') + '…' }, d);
        if (link.host) el('button', { className: 'go', textContent: 'Carry on without ' + list(gone.map(x => x.name)), onclick: () => without(gone) }, d);
      }, 900);
    }
    function without(gone) {
      for (const x of gone) { const i = seats.indexOf(x); x.away = false; if (G.leave && G.leave(S, i)) { x.gone = true; n++; } else if (G.bot) { x.bot = x.stand = true; n++; } else return again_lobby(); }
      changed(); lost();
    }
    function again_lobby() { stage = 'lobby'; over = null; S = null; for (const p of there()) { p.ready = false; p.late = false; } ctx = null; share(); lobby(); lost(); }

    // ---- choosing
    function lobby() {
      const two = !!link, h = host(); $('#seats').textContent = ''; main.replaceChildren(); const box = el('div', { className: 'lobby' }, main), l = el('div', { className: 'panel' }, box), r = el('div', { className: 'panel' }, box);
      el('h1', { textContent: G.title }, l); el('p', { textContent: G.about }, l); if (!A.plain) el('h2', { textContent: 'Who are you today?' }, l); const pals = A.plain ? null : el('div', { className: 'pals' }, l);   // A.plain: a name and a colour are enough
      if (pals) PALS.forEach(p => { const b = el('button', { innerHTML: A.svg(p), className: p === self.pal ? 'on' : '', ariaLabel: A.name(p) }, pals); b.style.setProperty('--tint', A.tint(p)); b.onclick = () => { SND.tap(); self.pal = p; put('table.me', { pal: p }); tellMe(); lobby(); }; });
      if (two) {
        const p = el('div', { className: 'crowd' }, l); everyone().forEach((x, i) => { const d = el('span', { className: i && x.ready ? 'on' : '', innerHTML: A.svg(x.pal, i, x.name) }, p); if (i && x.ready) d.insertAdjacentHTML('beforeend', ICON.tick); d.append(h && !i ? 'You' : x.name); });
        if (!h || !link.up) el('p', { textContent: h ? 'Waiting for ' + link.name() + ' to come in…' : crowd[0].name + ' picks how to play.' }, l);
      }
      for (const o of all) {
        if (o === LEVELS && (two ? !(+opts.friends) : G.alone && G.alone(opts))) continue; if (o.only && !o.only(two)) continue;
        el('h2', { textContent: o.label }, r); const row = el('div', { className: 'opts' }, r);
        o.values.forEach(([v, t]) => { const b = el('button', { textContent: t, className: (o.is ? o.is(opts) : opts[o.k]) === v ? 'on' : '', disabled: !h }, row); b.onclick = () => { SND.tap(); opts[o.k] = v; if (G.pick) G.pick(opts, o.k); put('table.' + G.id, opts); share(); lobby(); }; });
      }
      const go = el('button', { className: 'go' }, r);
      if (!h) { go.textContent = stage === 'late' ? 'You’re in the next game' : self.ready ? 'Ready! Waiting for ' + crowd[0].name : 'I’m ready!'; if (self.ready && stage !== 'late') go.insertAdjacentHTML('afterbegin', ICON.tick); go.classList.toggle('done', self.ready); go.disabled = !link.up || stage === 'late'; go.onclick = () => { SND.good(); self.ready = !self.ready; tellMe(); lobby(); }; }
      else if (two) { const wait = there().filter(x => !x.ready).map(x => x.name); go.disabled = !link.up || wait.length > 0; go.textContent = wait.length ? 'Waiting for ' + list(wait) + ' to tap Ready' : link.up ? 'Start!' : 'Waiting for ' + link.name(); go.onclick = begin; }
      else { go.textContent = 'Play!'; go.onclick = begin; }
      if (two) TGLan.tell({ lobby: !h, ready: !h && self.ready });
    }
    function tellMe() { if (link) { if (link.host) share(); else link.send({ k: 'me', ...self }); } }

    // ---- playing (only the host, or the one tablet, decides)
    function begin() {
      SND.win(); for (const k in bots) clearTimeout(bots[k].t); bots = {}; stage = 'play'; over = null; const people = everyone(), count = Math.max(people.length, G.seats(opts, !!link, people.length)); again = people.map(() => false); for (const k in guests) guests[k].late = false;
      seats = Array.from({ length: count }, (_, i) => people[i] ? { name: people[i].name, pal: people[i].pal, from: people[i].k } : { name: BOTS[i - people.length][0], pal: BOTS[i - people.length][1], bot: true });
      seats.forEach((x, i) => { const same = seats.slice(0, i).filter(y => y.name === x.name).length; if (same) x.name += ' ' + (same + 1); }); S = G.make(opts, count); n++; changed(true);
    }
    function act(i, a) { if (stage !== 'play' || over || !a || !G.act(S, i, a)) return; n++; changed(); }
    function changed(fresh) {
      over = G.over(S); if (over) { for (const i of [].concat(over.win)) if (i >= 0) { const w = seats[i].name; wins[w] = (wins[w] || 0) + 1; } for (const k in bots) clearTimeout(bots[k].t); bots = {}; }
      view = G.view(S, 0); share(fresh); table(fresh); if (!over) think();
    }
    // The computer players, and things that happen by themselves after a moment. One still waiting to do the same thing keeps its own time.
    function think() {
      const due = (k, x, run) => { const b = bots[k]; if (b && x && b.key === x.key) return; if (b) clearTimeout(b.t); delete bots[k]; if (x) bots[k] = { key: x.key, t: setTimeout(() => { delete bots[k]; run(x.a); }, x.in) }; };
      if (G.sys) due('sys', G.sys(S), a => act(-1, a)); seats.forEach((s, i) => { if (s.bot) due(i, G.bot(S, i, +opts.level), a => act(i, a)); });
    }
    const send = a => { if (link && !link.host) link.send({ k: 'a', a }); else act(0, a); };
    let ctx = null;
    function table(fresh) {
      if (fresh || !ctx || !main.contains(ctx.root)) { main.replaceChildren(); ctx = { root: el('div', { className: 'table' }, main), send, seats, me: seat(), opts, say, stars }; ctx.root.style.cssText = 'position:relative;height:100%'; shown = ''; if (link) TGLan.tell({ lobby: false, ready: false }); }
      ctx.seats = seats; ctx.opts = opts; const head = $('#seats'), marks = G.score ? G.score(view, seats.length) : [], on = over ? -1 : view.turn;
      head.replaceChildren(...seats.map((s, i) => { const d = el('div', { className: 'seat' + (on === i ? ' on' : '') + (s.gone ? ' gone' : ''), innerHTML: A.svg(s.pal, i, s.name) }); el('span', { textContent: i === ctx.me ? 'You' : s.name }, d); if (marks[i] !== undefined) el('em', { textContent: marks[i] }, d); return d; }));
      G.draw(ctx, view); lost(); const key = over ? n + JSON.stringify([over, again]) : ''; if (key === shown) return; const first = !shown || shown === ''; shown = key; $('.over', main)?.remove(); if (over) setTimeout(() => { if (over) end(first); }, first ? (over.wait ?? 1500) : 0);
    }
    function say(t, mine) { let s = $('.say', main); if (!s) s = el('div', { className: 'say' }, main); s.textContent = t; s.classList.toggle('me', !!mine); s.hidden = !t; }
    function stars(x, y, k = 9) { const r = main.getBoundingClientRect(); for (let i = 0; i < k; i++) { const s = el('div', { className: 'star', innerHTML: '<svg viewBox="-12 -12 24 24"><path fill="' + ['#ffce54', '#fffdf7', '#ff9f6b'][i % 3] + '" d="' + (i % 2 ? 'M0-10Q1.500-1.500 10 0Q1.500 1.500 0 10Q-1.500 1.500-10 0Q-1.500-1.500 0-10z' : 'M-6-4l10-3l2 10l-10 3z') + '"/></svg>' }, main), a = i * 6.283 / k; s.style.cssText = `left:${x - r.left - 17}px;top:${y - r.top - 20}px;--x:${Math.cos(a) * 130}px;--y:${Math.sin(a) * 110}px`; setTimeout(() => s.remove(), 1000); } }
    function end(first) {
      $('.over', main)?.remove(); const i = seat(), winners = [].concat(over.win).filter(x => x >= 0), won = winners.includes(i) || over.win === 'all', d = el('div', { className: 'over' }, main), best = won || !winners.length ? i : winners[0], who = over.show || seats[best].pal, name = k => k === i ? 'You' : seats[k].name;
      if (first) (won || over.win === -1 ? SND.win : SND.lose)(); d.innerHTML = A.svg(who, best, seats[best].name); el('b', { textContent: over.win === 'all' ? 'You did it!' : over.win === -1 ? 'It’s a draw!' : over.lost !== undefined ? (over.lost === i ? 'You have the Old Maid!' : name(over.lost) + ' has the Old Maid!') : winners.length > 1 ? list(winners.map(name)) + ' win!' : winners[0] === i ? 'You win!' : name(over.win) + ' wins!' }, d);
      if (over.text) el('span', { textContent: over.text }, d); const two = Object.entries(wins); if (link && two.length) el('span', { textContent: 'Games won: ' + two.map(([k, v]) => k + ' ' + v).join(', ') }, d);
      const wait = seats.filter((x, k) => k !== i && !x.bot && !x.gone && !x.away && !again[k]).map(x => x.name), want = seats.filter((x, k) => k !== i && again[k]).map(x => x.name), row = el('div', { className: 'row' }, d), b = el('button', { className: 'go', textContent: again[i] ? 'Waiting for ' + list(wait) + '…' : 'Play again', disabled: !!(link && again[i]) }, row);
      b.onclick = () => { SND.tap(); if (!link) return begin(); if (link.host) { again[0] = true; rematch(); } else { again[i] = true; link.send({ k: 'again' }); end(); } };
      if (link && !again[i] && want.length) el('span', { textContent: list(want) + (want.length > 1 ? ' want' : ' wants') + ' to play again.' }, d);
      if (host()) el('button', { className: 'quiet', textContent: 'Change how to play', onclick: again_lobby }, row);
    }
    function rematch() { if (!over) return; if (seats.every((x, i) => again[i] || x.bot || x.gone || x.away) && again[0]) { if (link && !there().length) return share(); return begin(); } share(); end(); }
    addEventListener('resize', () => { if (stage === 'play' && ctx && view) G.draw(ctx, view); });
    start(); lobby(); lost();
    window.__table = { act: a => send(a), state: () => ({ host: host(), stage, over, view, opts, seats, seat: seat(), up: link && link.up, S }), G };
  }
})();

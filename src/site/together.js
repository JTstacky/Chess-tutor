// "Play together" on the home page: host a room or join one with its code, see who is in, and, for the host, pick the game.
// The room's line and what happens inside the games are in /tg-together.js (window.TGLan).
import { account } from './auth.js';
import './qr.js';

const L = window.TGLan, el = (tag, props = {}, to) => { const e = Object.assign(document.createElement(tag), props); to?.append(e); return e; };
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', CODE = new RegExp('^[' + LETTERS + ']{5}$');
// A tablet with the Teng Games app can host on a home Wi-Fi. Its code starts with four numbers, and the letters after them are the tablet's address there, always one that
// only exists inside a home. make.py --tablets switches this on, once an app that can do it is out.
const TABLETS = true;
function tablet(code) {
  const m = new RegExp('^(\\d{4})([' + LETTERS + ']{4,6})$').exec(code); if (!TABLETS || !m) return null; let n = 0; for (const c of m[2]) n = n * 20 + LETTERS.indexOf(c);
  const [first, size] = { 4: ['192.168', 1 << 16], 5: ['172', 1 << 20], 6: ['10', 1 << 24] }[m[2].length]; if (n >= size) return null;
  const low = (n >> 8 & 255) + '.' + (n & 255), b = n >> 16; return { code: m[1], url: 'http://' + first + (m[2].length === 4 ? '' : '.' + (m[2].length === 5 ? 16 + b : b)) + '.' + low + ':8080/phone/#' + m[1] };
}
// What can be played in a room: how many, and which accounts the game itself asks for (the relay checks those, as it always has).
// 'account': chess keeps its games per profile, so no guests. 'full': the retro games that only full accounts have.
const GAMES = [
  ['/old-maid/', 'Old Maid', 4], ['/snap/', 'Snap', 4], ['/memory-pairs/', 'Memory Pairs', 4], ['/monster-mugshots/', 'Monster Mugshots', 4], ['/sea-battle/', 'Sea Battle', 2], ['/dungeon-duo/', 'Dungeon Duo', 2],
  ['/chess/', 'Hoot’s Chess Club', 2, 'chess.webp', 'account'], ['/arcane-arena/', 'Arcane Arena', 4, 'arcane.webp'], ['/hammerguys-party/', 'Hammerguy’s Party', 4, 'party.webp'], ['/battle-bots/', 'Battle Bots', 4, 'bots.webp'],
  ['/mission-mars/', 'Mission Mars', 3, 'mars.webp'], ['/ninja-nab/', 'Ninja Nab', 2, 'ninja.webp'], ['/fling-forts/', 'Fling Forts', 2, 'forts.webp'], ['/zeliard/', 'Zeliard', 4, 'zeliard.webp'],
  ['/retro/web/heroes2/', 'Heroes II', 4, 'retro/heroes2.png', 'full'], ['/retro/web/heroes3/', 'Heroes III', 4, 'retro/heroes3.png', 'full'],
  ...[['', 'Metal Slug'], ['-2', 'Metal Slug 2'], ['-x', 'Metal Slug X'], ['-3', 'Metal Slug 3'], ['-4', 'Metal Slug 4'], ['-5', 'Metal Slug 5'], ['-6', 'Metal Slug 6']].map(([n, name]) => ['/retro/web/metal-slug' + n + '/', name, 2, 'retro/metal-slug' + n + '.png', 'full']),
].map(([href, name, most, icon, need]) => ({ href, name, most, need, icon: '/icons/' + (icon || href.replace(/\//g, '') + '.svg') }));
// These deal latecomers into the next round themselves, so they stay open for whoever comes.
const DEALS = ['/old-maid/', '/snap/', '/memory-pairs/', '/monster-mugshots/'];

// Drawn signs, as in the app: cream lines and one gold part.
const line = (d, gold) => `<svg class="art" viewBox="0 0 64 56" fill="none" stroke="#fff6dd" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${gold}" fill="#ffce54" stroke="#ffce54"/><path d="${d}"/></svg>`;
const ART = {
  host: line('M23 12h18a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4zM11 20a14 14 0 0 0 0 20M4 14a24 24 0 0 0 0 32M53 20a14 14 0 0 1 0 20M60 14a24 24 0 0 1 0 32', 'M25 19h14v20H25z'),
  join: line('M27 5a19 19 0 1 1 0 38a19 19 0 0 1 0-38zM41 38l15 14', 'M21 15h12v18H21z'),
  wait: line('M18 5h28M18 51h28M22 5v8c0 8 20 10 20 15s-20 7-20 15v8M42 5v8c0 8-20 10-20 15s20 7 20 15v8', 'M27 47c0-5 5-7 5-10 0 3 5 5 5 10z'),
  two: '<svg viewBox="0 0 48 48" fill="#ffb400" aria-hidden="true"><circle cx="17" cy="16" r="8"/><path d="M3 41V37a14 11 0 0 1 28 0v4z"/><circle cx="34" cy="18" r="6.500"/><path d="M34.500 41V36c0-4-1.500-7-4-9.500 7-2.500 14.500 1.500 14.500 9V41z"/></svg>',
  plus: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M24 11v26M11 24h26"/></svg>',
};
const art = (name, to, cls) => { to.insertAdjacentHTML('beforeend', ART[name]); if (cls) to.lastElementChild.classList.add(cls); };

export function mountTogether({ bar }) {
  if (!L) return;
  const box = el('section', { className: 'tg-room', hidden: true }, document.body); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Play together');
  let view = '', busy = false, error = '', was = '', seen = {};
  const lead = (text, cls = 'lead') => el('p', { textContent: text, className: cls }, box), button = (text, onclick, cls = 'main', to = box) => el('button', { type: 'button', textContent: text, onclick, className: cls }, to);
  const shut = () => { view = ''; box.hidden = true; document.body.classList.remove('party-open'); };
  const show = v => { view = v; error = ''; draw(); };
  const me = () => account.user || 'You', letter = name => (name.trim()[0] || '?').toUpperCase();

  // The buttons on the home page itself
  function drawBar() {
    const s = L.now(), on = s.state !== 'off'; bar.replaceChildren(); bar.hidden = false;
    if (!on) { el('b', { textContent: 'Play together' }, bar).insertAdjacentHTML('afterbegin', ART.two); el('span', { textContent: 'One hosts, up to three more join with the code.' }, bar); const two = el('div', { className: 'party-btns' }, bar); button('Host', host, 'party-btn', two); button('Join', () => show('join'), 'party-btn join', two); return; }
    el('b', { textContent: 'Room ' + s.code }, bar).insertAdjacentHTML('afterbegin', ART.two); el('span', { textContent: L.crowd() ? 'With ' + L.names(Object.values(L.tabs())) : 'Nobody else is here yet.' }, bar); button('Back to the room', () => { L.mem('tg.together', '1'); L.tell({ at: 1 }); show('room'); }, 'party-btn', bar);
  }
  function host() { busy = true; show('start'); L.host().then(() => { busy = false; show('room'); }, e => { busy = false; error = e.message; draw(); }); }
  let toTablet = null; addEventListener('pageshow', e => { if (e.persisted && toTablet) { toTablet = null; draw(); } });
  function join(code) { busy = true; error = ''; draw(); L.join(code).then(() => { busy = false; show('room'); }, e => { busy = false; view = 'join'; error = e.message; draw(); }); }

  // Everybody who is here, by seat, each in their own colour; the host first.
  function crew(small) {
    const s = L.now(), tabs = L.tabs(), mine = L.seat(), all = [];
    for (const k of ['h', '1', '2', '3']) { const t = tabs[k]; if (k === mine) all.push({ k, name: me(), tag: s.host ? 'You, the host' : 'You' }); else if (t) all.push({ k, name: t.by, tag: t.note?.alone ? 'Playing alone' : k === 'h' ? 'Host' : '' }); }
    const row = el('div', { className: 'crew' + (small ? ' small' : '') }, box), now = {};
    for (const x of all) {
      const d = el('div', { className: seen[x.k] === x.name ? '' : 'in' }, row); d.style.setProperty('--c', L.colour(x.k)); el('i', { textContent: letter(x.name) }, d); el('span', { textContent: x.name }, d); el('small', { textContent: x.tag }, d); now[x.k] = x.name;
      if (s.host && !small && x.k !== 'h') el('button', { type: 'button', className: 'out', textContent: 'Take out', onclick: e => { const b = e.target; if (b.dataset.sure) L.remove(x.k); else { b.dataset.sure = '1'; b.textContent = 'Sure?'; } } }, d);
    }
    seen = now; if (!small) for (let i = all.length; i < 4; i++) { const f = el('div', { className: 'free' }, row); art('plus', el('i', {}, f)); el('span', { textContent: 'Free' }, f); }
    return row;
  }
  const link = code => location.origin + '/?join=' + code;
  function invite(code) {
    const d = el('div', { className: 'invite' }, box), left = el('div', {}, d), copy = el('button', { type: 'button', className: 'quiet', textContent: navigator.share ? 'Send a link' : 'Copy a link' }); el('small', { textContent: 'The code' }, left); el('strong', { textContent: code }, left).setAttribute('aria-label', code.split('').join(' ')); left.append(copy);
    copy.onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Teng Games', text: 'Play with me on Teng Games. The code is ' + code + '.', url: link(code) }); else { await navigator.clipboard.writeText(link(code)); copy.textContent = 'Copied'; } } catch { } };
    const svg = window.TGQR?.svg(link(code)); if (svg) { const q = el('div', { className: 'qr', innerHTML: svg }, d); el('small', { textContent: 'or point a camera here' }, q); }
  }

  function draw() {
    const s = L.now(); drawBar(); if (!view) return; const typed = box.querySelector('input')?.value || '', scroll = box.scrollTop;
    box.replaceChildren(); box.hidden = false; document.body.classList.add('party-open'); el('img', { src: '/icons/wordmark.png', alt: 'Teng Games', className: 'mark' }, box); const h1 = el('h1', { textContent: 'Play together' }, box);
    if (view === 'room' && s.state === 'off') view = 'start';
    if (view === 'join' && toTablet) {
      art('wait', box, 'wait'); lead('Opening the tablet’s own page…'); lead('If nothing comes, go back, and check that this device is on the same Wi-Fi as the tablet.', 'lead small');
      el('br', {}, box); button('Back', () => { toTablet = null; draw(); }, 'quiet');
    } else if (view === 'join') {
      lead('Type the code that the host’s screen shows.'); const f = el('form', {}, box), i = el('input', { value: typed, maxLength: TABLETS ? 11 : 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'CODE', disabled: busy }, f); i.setAttribute('aria-label', 'Code');
      if (error) lead(error, 'lead wrong').setAttribute('role', 'alert'); const go = button(busy ? 'Joining…' : 'Join', null, 'main', f); go.type = 'submit'; go.disabled = busy;
      const tidy = () => { i.value = i.value.toUpperCase().replace(TABLETS ? /[^A-Z0-9]/g : /[^A-Z]/g, ''); return i.value; }; i.oninput = () => { if (CODE.test(tidy())) join(i.value); };
      f.onsubmit = e => { e.preventDefault(); const t = tablet(tidy()); if (t) { toTablet = t; draw(); setTimeout(() => { location.href = t.url; }, 900); } else if (CODE.test(i.value)) join(i.value); else { error = TABLETS ? 'That isn’t a whole code. Type it just as the host’s screen shows it.' : 'A code is five letters, like BKFTM.'; draw(); } }; if (!busy) i.focus();
      el('br', {}, box); button('Back', () => show('start'), 'quiet');
    } else if (view === 'start') {
      if (busy) lead('Opening a room…'); else {
        lead({ ended: 'The host has closed the room.', out: 'The host has taken you out of the room.', again: 'You opened this room in another tab. Carry on there.' }[s.ended] || 'One of you hosts, and the others join with the code. Up to four can play, each on a phone, a tablet or a computer.');
        if (error) lead(error, 'lead wrong').setAttribute('role', 'alert');
        const row = el('div', { className: 'row' }, box); for (const [a, t, go] of [['host', 'Host', host], ['join', 'Join', () => show('join')]]) { const b = button('', go, 'pick', row); art(a, b); b.append(t); }
      }
      el('br', {}, box); button('Back to the games', () => { L.mem('tg.ended', null); shut(); drawBar(); }, 'quiet');
    } else if (s.host) hosting(s, h1); else waiting(s, h1);
    box.scrollTop = scroll;
  }
  function leaveRow(s) {
    const row = el('div', { className: 'row end' }, box); button('Look at the games', () => { L.mem('tg.together', '0'); L.tell({ at: 0 }); shut(); drawBar(); }, 'quiet', row);
    const b = button(s.host ? 'Close the room' : 'Leave the room', () => { if (s.host && L.crowd() && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Close it for everybody?'; return; } L.stop(); show('start'); }, 'quiet', row);
  }
  function hosting(s, h1) {
    L.mem('tg.for', null); L.mem('tg.crew', null); L.mem('tg.hello', null); const all = L.mates(), here = all.length + 1;
    if (!(all.length && L.mem('tg.picking') === '1')) {
      // The waiting room. It stays until the host says that everyone is in, and the others may come at any time.
      h1.textContent = !all.length ? 'Waiting for the others' : here === 4 ? 'All four are here' : here + ' are here';
      lead(here === 4 ? 'Everyone’s in. Pick a game when you’re ready.' : 'On each other device, open ' + location.host.replace(/^www\./, '') + ', tap Join and type this code.'); if (here < 4) invite(s.code);
      crew(); const go = button('Pick a game', () => { L.mem('tg.picking', '1'); draw(); }); go.disabled = !all.length; return leaveRow(s);
    }
    h1.textContent = 'Pick a game for ' + (all.length > 1 ? 'all of you' : 'both of you'); const top = crew(true); if (L.crowd() < 3) button('Add another player', () => { L.mem('tg.picking', null); draw(); }, '', top);
    const grid = () => el('div', { className: 'row games-row' }, box), first = grid(); GAMES.filter(g => g.need !== 'full').forEach(g => tile(g, first, all));
    if (account.full) { lead('Retro games, for full accounts.', 'lead sub'); const r = grid(); GAMES.filter(g => g.need === 'full').forEach(g => tile(g, r, all)); }
    leaveRow(s);
  }
  // Whoever joins later waits here for the next game. A game that an account can't open isn't offered for it.
  function tile(g, grid, all, chosen) {
    const can = all.filter(t => L.can(t, g.need)), meToo = g.need !== 'account' || !account.guest, b = button('', () => {
      if (can.length + 1 > g.most && !chosen) return choose(g, can, all); const seats = L.mem('tg.for') || can.map(t => t.seat).join(',');
      if (!chosen && (can.length < all.length || !DEALS.includes(g.href))) L.mem('tg.for', seats); L.mem('tg.crew', seats); L.mem('tg.most', String(g.most)); L.mem('tg.need', g.need || 'any');
      L.mem('tg.start', g.href === '/zeliard/' ? '/zeliard/game/' : g.href); location.href = g.href === '/zeliard/' ? '/zeliard/game/?nointro=1' : g.href + (/heroes3/.test(g.href) ? '?online=1' : '');
    }, '', grid);
    el('img', { src: g.icon, alt: '', width: 84, height: 84, loading: 'lazy', className: /retro/.test(g.icon) ? 'cover' : '' }, b); el('span', { textContent: g.name }, b); b.disabled = !can.length || !meToo;
    const twin = all.some(t => t.twin), why = can.length < all.length || !meToo ? (!meToo || all.some(t => t.tier === 'guest') ? 'not for guests' : twin ? 'needs a profile each' : 'needs full accounts') : all.length + 1 > g.most ? (g.most > 2 ? 'up to ' : '') + g.most + ' players' : ''; if (why) el('small', { textContent: why }, b); return b;
  }
  // More people than the game has room for: who plays this one?
  function choose(g, can, all) {
    view = 'choose'; box.replaceChildren(); const picked = []; el('h1', { textContent: 'Who plays ' + g.name + ' with you?' }, box); lead('This game is for ' + (g.most > 2 ? 'up to ' : '') + g.most + ' players.'); const row = el('div', { className: 'row' }, box);
    for (const t of can) { const b = button('', () => { const i = picked.indexOf(t.seat); if (i >= 0) picked.splice(i, 1); else { picked.push(t.seat); if (picked.length > g.most - 1) picked.shift(); } for (const x of row.children) x.classList.toggle('on', picked.includes(x.dataset.seat)); go.disabled = !picked.length; }, '', row); b.dataset.seat = t.seat; el('i', { className: 'face', textContent: letter(t.by) }, b).style.background = L.colour(t.seat); b.append(t.by); }
    el('br', {}, box); const go = button('Play', () => { L.mem('tg.for', picked.join(',')); tile(g, el('div'), all, true).click(); }); go.disabled = true; el('br', {}, box); button('Back to the games', () => show('room'), 'quiet');
  }
  function waiting(s, h1) {
    const h = L.tabs().h, name = h ? h.by : 'the host';
    if (s.state === 'joining') { h1.textContent = 'Getting back to the room'; art('wait', box, 'wait'); lead('The connection dropped. Trying again.'); return leaveRow(s); }
    const busy = h && h.at !== '/', mine = L.inGame(), play = ((h && h.for) || []).map(k => L.tabs()[k]).filter(Boolean);
    h1.textContent = !busy ? 'You’re in!' : mine ? 'Here comes ' + h.title : L.names([h].concat(play)) + ' are playing ' + h.title;
    lead(!busy ? 'Waiting for ' + name + ' to pick a game. It opens here by itself.' : mine ? name + ' picked it. It opens here by itself when it’s ready.' : 'Stay here: you’re in when ' + name + ' picks the next game.'); crew(); leaveRow(s);
  }

  L.on(s => {
    const key = JSON.stringify([s, L.tabs()]); if (key === was) return; was = key;
    if (s.state !== 'off' && !view && !busy && L.mem('tg.together') === '1') view = 'room';
    if (view === 'choose' && s.state !== 'off') return drawBar();
    draw();
  });
  // A link or QR code from the host: tenggames.com.au/?join=CODE
  const code = (new URLSearchParams(location.search).get('join') || '').toUpperCase();
  if (code) { history.replaceState(null, '', '/'); if (CODE.test(code) && L.now().code !== code) { view = 'join'; draw(); box.querySelector('input').value = code; join(code); } }
  addEventListener('keydown', e => { if (e.key === 'Escape' && view && L.now().state === 'off') { shut(); drawBar(); } });
}

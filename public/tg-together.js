// Playing together on the website: one person hosts, up to three more join with a code, and the host picks the games.
// tg-profile.js loads this on the home page, and on every page while this tab is in a room. It is the website's side of what the
// tablets' app does with no internet (shim/lan.js there); the room itself is relay/src/party.js.
//
// The games that could already be played online keep their own rooms: this only tells the others which game and room the host
// has opened, so that they get there by themselves. The table games and Dungeon Duo talk to each other through the room (pair).
(function () {
  'use strict';
  if (window.top !== window || window.TGLan) return;
  var RELAY = 'tenggames-relay.justintengyz.workers.dev', WSS = 'wss://' + RELAY, HTTPS = 'https://' + RELAY;
  var pid = Math.random().toString(36).slice(2, 8), count = 0, socks = {}, gone = false, was = false, slow = /^\/retro\/web\/heroes/.test(location.pathname), offers = [], heard = [];
  var spot = location.pathname, root = document.documentElement, Old = window.WebSocket;
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var mem = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } };
  var parse = function (s) { try { return JSON.parse(s); } catch (e) { return null; } };
  var myName = function () { return get('evonline.user') || 'You'; };

  // ---- this tab's place in a room: { code, seat, pass, who } for as long as the tab is open
  var room = parse(mem('tg.party')); if (room && room.who !== get('tenggames.profileId')) { room = null; mem('tg.party', null); }   // another profile plays now
  var line = null, up = false, tries = 0, later = [], made = {}, beat = 0, slowTimer = 0;
  var now = { state: room ? room.seat === 'h' ? 'hosting' : 'linked' : 'off', host: !!room && room.seat === 'h', detail: '' };
  var linked = function () { return !!room; };
  function wire(l) { if (up) line.send(l); else if (l[0] === 'o' || l[0] === 'm') later.push(l); }   // the rest is told again once the line is there
  function dial() {
    if (!room || (line && line.readyState < 2)) return;
    var mine = line = new Old(WSS + '/party/' + room.code, ['tg-party', 'tg-pass.' + room.pass]);
    mine.onopen = function () { if (line !== mine) return; tries = 0; clearInterval(beat); beat = setInterval(function () { if (mine.readyState === 1) mine.send('~'); }, 20000); };
    mine.onmessage = function (e) { if (line === mine && e.data !== '~') { if (e.data[0] === 't') take([e.data]); else take(e.data.split('\n')); } };
    mine.onclose = function (e) {
      if (line !== mine) return; line = null; clearInterval(beat); var had = up; up = false; later = [];
      Object.keys(socks).forEach(function (k) { if (socks[k].pair) socks[k].end(1006, ''); });
      if (e.code === 4001) { leave(); mem('tg.ended', 'again'); state(); return; }
      if (e.code === 4410 || e.code === 4404 || e.code === 4003) { var host = now.host; leave(); mem('tg.ended', host ? null : e.code === 4003 ? 'out' : 'ended'); state(); farewell(e.code); return; }
      tries++; setTimeout(dial, Math.min(8000, 300 * Math.pow(2, tries))); clearTimeout(slowTimer); if (had) slowTimer = setTimeout(state, 2500); else if (tries > 2) state();
    };
  }
  /** Out of the room, here in this tab. */
  function leave() { room = null; offers = []; tabs = {}; made = {}; ['tg.party', 'tg.tabs', 'tg.for', 'tg.crew', 'tg.most', 'tg.need', 'tg.picking', 'tg.together', 'tg.tried', 'tg.auto', 'tg.start', 'tg.hello', 'tg.side'].forEach(function (k) { mem(k, null); }); }
  function enterRoom(code) {
    var token = get('evonline.session'); if (!token) return Promise.reject(new Error('Pick a profile first.'));
    return fetch(HTTPS + '/party' + (code ? '/' + encodeURIComponent(code) : ''), { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'That didn’t work. Try again.'); return j; }); }, function () { throw new Error('Can’t reach Teng Games. Check the internet connection.'); })
      .then(function (j) { leave(); room = { code: j.code, seat: j.seat, pass: j.pass, who: get('tenggames.profileId') }; mem('tg.party', JSON.stringify(room)); mem('tg.ended', null); mem('tg.together', '1'); seat = room.seat; tries = 0; state(); dial(); });
  }
  function exit() { if (up) try { line.send('l|'); } catch (e) { } var l = line; line = null; up = false; clearInterval(beat); leave(); mem('tg.ended', null); if (l) setTimeout(function () { l.close(1000); }, 200); state(); }
  addEventListener('pagehide', function () { if (line) { var l = line; line = null; up = false; l.close(1000); } });
  addEventListener('pageshow', function (e) { if (e.persisted && room) location.reload(); });
  // A phone that slept: its line is usually dead without a word, so look at once.
  document.addEventListener('visibilitychange', function () { if (!document.hidden && room && !line) { tries = 0; dial(); } });

  // ---- the games' own sockets
  var bare = function (url) { return String(url).split('?')[0]; }, sidNow = function () { return pid + '.' + (++count); };
  /** A line through the room, which looks like a socket to the game's page. */
  function PairSocket(url) {
    var me = this, t = document.createElement('i'), sid = me.sid = sidNow();
    me.pair = true; me.url = String(url); me.readyState = 0; me.protocol = me.extensions = ''; me.binaryType = 'blob'; me.onopen = me.onmessage = me.onclose = me.onerror = null;
    me.addEventListener = t.addEventListener.bind(t); me.removeEventListener = t.removeEventListener.bind(t);
    me.dispatchEvent = function (e) { var f = me['on' + e.type]; if (typeof f === 'function') f.call(me, e); t.dispatchEvent(e); return true; };
    Object.defineProperty(me, 'bufferedAmount', { get: function () { return line ? line.bufferedAmount : 0; } });
    me.send = function (d) { if (me.readyState === 1) wire('t|' + sid + '|' + d); };
    me.close = function (code) { if (me.readyState > 1) return; wire('c|' + sid); me.end(code || 1000, ''); };
    me.end = function (code, why) { if (me.readyState === 3) return; if (code === 4410) gone = true;
      me.readyState = 3; delete socks[sid]; setTimeout(tell, 1200); setTimeout(function () { me.dispatchEvent(new CloseEvent('close', { code: code, reason: why, wasClean: code !== 1006 })); }, 0); };
    me.got = function (d) { gone = false; me.dispatchEvent(new MessageEvent('message', { data: d })); };
    socks[sid] = me; setTimeout(tell, 0);
    wire('o|' + sid + '|' + JSON.stringify({ url: me.url.slice(WSS.length), page: location.pathname, title: title(), for: now.host && chosen() || undefined }));
  }
  function title() { return document.title.replace(/\s+[|·–—-]\s.*$/, ''); }
  /** The other games talk to their own rooms, as always. Here it is only noted which, and the host's goes to the others as an offer. */
  function watch(ws, url) {
    var sid = sidNow(), path = bare(url).slice(WSS.length), invite = /^\/invite\/[a-z0-9-]+\/([a-f0-9]{32})$/.exec(path), plain = /^\/[a-z0-9-]{1,48}\/([A-Za-z]{4})$/.exec(path), host = /[?&]role=host/.test(url);
    socks[sid] = { url: path, get readyState() { return ws.readyState; } }; setTimeout(tell, 0);
    ws.addEventListener('open', function () {
      was = true; gone = false; var o = invite ? { url: location.pathname + '#invite=' + invite[1] } : plain && host ? { url: location.pathname + '?room=' + plain[1].toUpperCase() + (location.pathname.indexOf('/zeliard/') === 0 ? '&nointro=1' : '') } : null;
      if (o) { o.id = path; o.title = title(); o.for = now.host && chosen() || undefined; made[sid] = o; if (up) wire('a|' + sid + '|' + JSON.stringify(o)); } tell();
    });
    ws.addEventListener('close', function (e) { if (e.code === 4410 || e.code === 4404 || e.code === 4000) gone = true; delete socks[sid]; if (made[sid]) { delete made[sid]; wire('d|' + sid); } setTimeout(tell, 1200); });
    return ws;
  }
  // A new chess game waits until the one who joins has picked White or Black, because the first one in the game's room is White.
  var seatWait = {};
  function ChessSocket(url, protocols) {
    var me = this, t = document.createElement('i'), ws = null, id = bare(url).slice(WSS.length), early = /[?&]host=1/.test(url), side = mem('tg.side'), sid = sidNow();
    me.url = String(url); me.readyState = 0; me.binaryType = 'blob'; me.protocol = 'tg-invite'; me.onopen = me.onmessage = me.onclose = me.onerror = null;
    me.addEventListener = t.addEventListener.bind(t); me.removeEventListener = t.removeEventListener.bind(t);
    me.dispatchEvent = function (e) { var f = me['on' + e.type]; if (typeof f === 'function') f.call(me, e); t.dispatchEvent(e); return true; };
    me.send = function (d) { if (ws) ws.send(d); }; me.close = function (c, w) { delete seatWait[id]; withdraw(); if (ws) ws.close(c, w); else if (me.readyState < 2) { me.readyState = 3; setTimeout(function () { me.dispatchEvent(new CloseEvent('close', { code: 1000, wasClean: true })); }, 0); } };
    Object.defineProperty(me, 'bufferedAmount', { get: function () { return ws ? ws.bufferedAmount : 0; } });
    var withdraw = function () { if (made[sid]) { delete made[sid]; delete socks[sid]; wire('d|' + sid); } };
    var go = function (first, then) {
      withdraw(); if (me.readyState > 1) return; ws = watch(new Old(bare(url) + (first ? '?host=1' : ''), protocols), bare(url)); ws.binaryType = me.binaryType;
      ws.onopen = function (e) { me.readyState = 1; me.dispatchEvent(new Event('open')); if (then) then(); }; ws.onmessage = function (e) { me.dispatchEvent(new MessageEvent('message', { data: e.data })); };
      ws.onclose = function (e) { me.readyState = 3; me.dispatchEvent(new CloseEvent('close', { code: e.code, reason: e.reason, wasClean: e.wasClean })); };
    };
    if (early) {   // the host: shown to the others now, opened when somebody has picked
      made[sid] = { url: location.pathname + '#invite=' + id.split('/').pop(), id: id, title: title(), for: now.host && chosen() || undefined, fresh: true }; socks[sid] = { url: id, readyState: 0 }; if (up) wire('a|' + sid + '|' + JSON.stringify(made[sid]));
      seatWait[id] = function (m, from) { if (m.side === 'b') go(true, function () { wire('m|' + from + '|' + JSON.stringify({ chess: id, go: 1 })); }); else if (m.side === 'w') { delete made[sid]; delete socks[sid]; wire('d|' + sid); seatWait[id] = function (n) { if (n.go) go(false); }; wire('m|' + from + '|' + JSON.stringify({ chess: id, first: 1 })); } };
    } else if (side && !now.host) {
      mem('tg.side', null); seatWait[id] = function (m, from) { if (m.first) go(true, function () { wire('m|' + from + '|' + JSON.stringify({ chess: id, go: 1 })); }); else if (m.go) go(false); }; wire('m|h|' + JSON.stringify({ chess: id, side: side }));
    } else go(false);
  }
  function RoomSocket(url, protocols) {
    var u = String(url); if (!linked() || u.indexOf(WSS + '/') !== 0) return protocols === undefined ? new Old(url) : new Old(url, protocols);
    if (u.indexOf(WSS + '/pair/') === 0) return new PairSocket(u); if (mem('tg.together') === '1' && u.indexOf(WSS + '/invite/chess/') === 0) return new ChessSocket(u, protocols);
    return watch(protocols === undefined ? new Old(url) : new Old(url, protocols), u);
  }
  RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; RoomSocket.prototype = Old.prototype;
  if (room) window.WebSocket = RoomSocket;

  // Beliard's co-op finds players through PeerJS, a library from the web. In a room this does the same few things
  // through the website's own relay, with the code of the host's game.
  function Emit() { this.on = function (k, f) { (this['_' + k] = this['_' + k] || []).push(f); return this; }; this.emit = function (k, v) { (this['_' + k] || []).forEach(function (f) { f(v); }); }; }
  function keep(ws) { var t = setInterval(function () { if (ws.readyState === 1) ws.send('~'); }, 25000); ws.addEventListener('close', function () { clearInterval(t); }); return ws; }
  function Peer(id) {
    var me = this, conns = {}, room = function (x, role) { return keep(new RoomSocket(WSS + '/zeliard/' + x.slice(-4).toUpperCase() + '?role=' + role)); }, ws;
    Emit.call(me); me.id = id || 'guest-' + pid;
    var bad = function (type) { var e = new Error(type); e.type = type; me.emit('error', e); };
    function conn(peer, send, close) { var c = { peer: peer, open: false, send: function (d) { send(JSON.stringify(d)); }, close: close }; Emit.call(c); return c; }
    if (id) {
      ws = room(id, 'host');
      ws.onopen = function () { me.emit('open', id); };
      ws.onclose = function (e) { Object.keys(conns).forEach(function (n) { conns[n].open = false; conns[n].emit('close'); }); conns = {}; bad(e.code === 4409 ? 'unavailable-id' : 'network'); };
      ws.onmessage = function (e) {
        var m = e.data; if (m === '~') return; var n = m[0] === '+' || m[0] === '-' ? m.slice(1) : m.slice(0, m.indexOf('|')), c = conns[n];
        if (m[0] === '+') { c = conns[n] = conn('guest' + n, function (d) { if (ws.readyState === 1) ws.send(JSON.stringify([[+n, d]])); }, function () { ws.send('x|' + n); }); me.emit('connection', c); c.open = true; c.emit('open'); }
        else if (m[0] === '-') { if (c) { delete conns[n]; c.open = false; c.emit('close'); } }
        else if (c) c.emit('data', JSON.parse(m.slice(m.indexOf('|') + 1)));
      };
    } else setTimeout(function () { me.emit('open', me.id); }, 0);
    me.connect = function (to) {
      ws = room(to, 'guest'); var c = conn(to, function (d) { if (ws.readyState === 1) ws.send(d); }, function () { ws.close(); });
      ws.onopen = function () { c.open = true; c.emit('open'); }; ws.onmessage = function (e) { if (e.data !== '~') c.emit('data', JSON.parse(e.data)); };
      ws.onclose = function () { if (c.open) { c.open = false; c.emit('close'); } else bad('peer-unavailable'); }; return c;
    };
    me.destroy = me.disconnect = function () { if (ws) { ws.onclose = null; ws.close(); } };
  }
  if (room && mem('tg.together') === '1' && location.pathname.indexOf('/zeliard/') === 0) window.Peer = Peer;

  // What each of the other players has on the screen, by seat ('h' is the host): { by, tier, title, at, note, for }. To somebody who joined,
  // the host's is the one that counts; to the host, those it picked the game for.
  var tabs = (room && parse(mem('tg.tabs'))) || {}, seat = room ? room.seat : '', partner = null;   // as they were on the page before, until the room answers
  function chosen() { var f = mem('tg.for'); return f ? f.split(',') : null; }
  function mates() {
    var f = now.host ? chosen() : null, out = []; if (!linked()) return out;
    Object.keys(tabs).sort().forEach(function (k) { var t = tabs[k]; if (t.note && t.note.alone) return; if (now.host ? !f || f.indexOf(k) >= 0 : k === 'h' || !tabs.h || !tabs.h.for || tabs.h.for.indexOf(k) >= 0) out.push(t); }); return out;
  }
  function inGame() { return !!(now.host || !tabs.h || !tabs.h.for || tabs.h.for.indexOf(seat) >= 0); }   // did the host pick its game for this device too?
  function names(list) { var n = (list || mates()).map(function (t) { return t.by; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || (now.host ? 'the others' : 'the host'); }
  function can(t, need) { return need !== 'account' && need !== 'full' || (!t.twin && t.tier !== 'guest' && (need !== 'full' || t.tier === 'full')); }   // may this player's account open such a game? twin: the same profile as somebody else here
  function look() { var m = mates(); partner = now.host ? m.filter(function (t) { return t.at === spot; })[0] || m[0] || null : tabs.h || null; }
  function take(lines) { lines.forEach(function (l) {
    var a = l.indexOf('|', 2), id = a < 0 ? l.slice(2) : l.slice(2, a), rest = a < 0 ? '' : l.slice(a + 1), s = socks[id];
    if (l[0] === 'n') { offers = JSON.parse(l.slice(2)).filter(function (o) { return /^\/(?!\/)[\w\-/]*(\?[\w=&-]*)?(#[\w=&-]*)?$/.test(o.url); }); if (offers.some(mine)) was = true; tell(); }
    else if (l[0] === 'w') { if (rest) { var is = !tabs[id]; tabs[id] = JSON.parse(rest); tabs[id].seat = id; if (is) hello(id); } else delete tabs[id]; mem('tg.tabs', JSON.stringify(tabs)); look(); state(); }
    else if (l[0] === 'i') { seat = id; tabs = {}; up = true; clearTimeout(slowTimer); here(); Object.keys(made).forEach(function (k) { wire('a|' + k + '|' + JSON.stringify(made[k])); }); later.splice(0).forEach(wire); setTimeout(state, 0); }
    else if (l[0] === 'm') { var m = parse(rest); if (m && m.chess && seatWait[m.chess]) seatWait[m.chess](m, id); }
    else if (!s) return;
    else if (l[0] === 'o') { s.readyState = 1; was = true; s.dispatchEvent(new Event('open')); }
    else if (l[0] === 't') s.got(rest);
    else if (l[0] === 'c') { var k = rest.indexOf('|'); s.end(+rest.slice(0, k), rest.slice(k + 1)); }
  }); }
  // Somebody came while a game is on: the host is told, once. They are in for the next one.
  function hello(id) {
    var crew = mem('tg.crew'), told = mem('tg.hello') || ''; if (!now.host || location.pathname === '/' || crew === null || crew.split(',').indexOf(id) >= 0 || told.indexOf(id) >= 0 || !document.body) return; mem('tg.hello', told + id);
    var d = document.createElement('div'); d.className = 'tg-offer tg-next tg-hello'; d.style.cssText = 'bottom:auto;top:14px'; d.textContent = tabs[id].by + ' has joined, and can play in the next game.'; document.body.append(d); setTimeout(function () { d.remove(); }, 6000);
  }
  // Each seat has its own colour, on every screen.
  var COLOUR = { h: '#ffb43b', 1: '#4fc3f2', 2: '#77d67f', 3: '#ff8db4' };
  function state() {
    var n = Object.keys(tabs).length, off = !room, was = now.state; now = { state: off ? 'off' : up || !tries ? room.seat === 'h' ? n ? 'linked' : 'hosting' : 'linked' : 'joining', host: !off && room.seat === 'h', detail: '', code: room ? room.code : '', ended: mem('tg.ended') || '' };
    if (room) window.WebSocket = RoomSocket; root.classList.toggle('tg-linked', !off); look(); tell();
  }
  /** The room ended while this player was in a game: say so there. The home page has its own words for it. */
  function farewell(code) { if (location.pathname === '/' || !document.body || now.host) return; var d = document.createElement('div'); d.className = 'tg-offer tg-next'; d.textContent = code === 4003 ? 'The host has taken you out of the room.' : 'The host has closed the room.'; document.body.append(d); setTimeout(function () { d.remove(); }, 7000); }

  // "Ann started Chess. Join" on whatever page the others have open.
  var bar, css = document.createElement('style');
  css.textContent = 'html:not(.tg-linked) .tg-linked-only{display:none!important}.tg-linked :is(#copylink,#l-copy,[data-a=share],#l-chat,.chat-log){display:none!important}.tg-online-chess .tg-invite :is(h2,[data-note],[data-roster]){display:none}.tg-linked .tg-invite :is([data-copy],[data-share],[data-link-label]){display:none!important}.tg-linked .tg-online-chess .tg-invite:has([data-reconnect][hidden]){display:none}.tg-linked .tg-online-chess .board-host{max-width:min(650px,max(300px,calc(100dvh - 150px)))}.tg-offer{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;display:flex;gap:12px;align-items:center;max-width:94vw;box-sizing:border-box;padding:10px 12px 10px 20px;border-radius:999px;background:#2b2250;color:#fff;font:600 18px Fredoka,system-ui,sans-serif;box-shadow:0 6px 24px #0008;border:2px solid #ffce54}.tg-next{pointer-events:none}.tg-next:not(.tg-act){padding:12px 24px}.tg-next button{pointer-events:auto}.tg-next button+button{background:#ffce54;color:#13102a;padding:10px 24px}body[data-tg-game=battle-bots]:has(#l-start,.waiting) #tg-pause-toggle{top:auto!important;bottom:8px}.tg-offer button{font:inherit;border:0;border-radius:999px;padding:10px 24px;background:#ffce54;color:#13102a;min-height:48px}.tg-offer button+button{background:none;color:#b9b0de;padding:10px}.tg-gate{bottom:auto;top:8px;font-size:17px}.tg-sides{position:fixed;inset:0;z-index:2147483600;background:#13102af2;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font:600 20px Fredoka,system-ui,sans-serif;text-align:center}.tg-sides b{font-size:32px}.tg-sides div{display:flex;gap:18px}.tg-sides button{font:inherit;border:3px solid #0000;border-radius:22px;padding:10px 26px;min-height:56px;background:#3a2f6b;color:#fff}.tg-sides button.w,.tg-sides button.b{background:#e9dcc2;color:#222}.tg-sides button.b{background:#8a7460}.tg-sides img{display:block;width:96px;height:96px;margin:0 auto}.tg-sides small{display:block;font-size:17px;margin-top:8px;color:#222}.tg-sides .b small{color:#fff}.tg-sides button.on{border-color:#ffce54;box-shadow:0 0 0 4px #ffce54}.tg-sides .ok{background:#ffce54;color:#13102a;font-size:26px;border-radius:999px;padding:12px 44px}.tg-sides .ok:disabled{opacity:.35}';
  root.appendChild(css);
  var hidden = {}, came = location.search;   // as it was opened: Battle Bots takes the room out of its address at once
  function mine(o) { if (Object.keys(socks).some(function (k) { return bare(socks[k].url).slice(-o.id.length) === o.id; })) return true; var id = o.id.split('/').pop().toUpperCase(), here = came.toUpperCase() + location.hash.toUpperCase(); return o.url.split(/[?#]/)[0] === location.pathname && here.indexOf(id) >= 0 && (performance.now() < 15000 || (!!MENU && !seen(MENU))); }   // after that, a lost game gets its Join button back
  // Most of these games connect two players directly, so a player who joined has no socket here to go by. In the game is then: the host
  // still offers the room this page was opened for, and the game doesn't show its own menu.
  var MENU = { 'arcane-arena': '#join', 'hammerguys-party': '#join', 'battle-bots': '#m-join', 'mission-mars': '#join', 'ninja-nab': '[data-a=go]', 'fling-forts': '#btn-online' }[location.pathname.split('/')[1]];
  function playing() { return (Object.keys(socks).length > 0 && !gone) || (!now.host && !!MENU && offers.some(mine)); }
  // The host picks the game. The others wait, and open the same game by themselves ('tg.together' is '1' until one of
  // them chooses to play alone). Nobody leaves a game that the host is still in.
  var note = {};   // what else the others should know: in the lobby, ready, picking a side, playing alone
  function tellThem(o) { var was = JSON.stringify(note); Object.assign(note, o); if (JSON.stringify(note) !== was) here(); }
  function here() { if (up) wire('w|' + JSON.stringify({ for: now.host && spot !== '/' && chosen() || undefined, note: Object.assign({ alone: mem('tg.together') === '0' }, note), title: title(), at: spot })); }
  function open(o) {
    if (o.fresh && asked !== o.id) return side(o);
    mem('tg.tried', o.id); mem('tg.auto', o.url.split(/[?#]/)[0]);
    var same = o.url.split(/[?#]/)[0] === location.pathname && o.url.indexOf('#') > 0; location.href = o.url; if (same) location.reload();
  }
  // Is the host still in the game that this player is in?
  function ours() { return offers.some(mine); }
  function follow(o) {
    if (now.host || !linked() || mem('tg.together') !== '1' || mem('tg.tried') === o.id ) return false;
    // Still in a game with the host: stay. A kept game (chess, Metal Slug) stays open after the host has left it, but the host no
    // longer offers it then. Out of a Heroes turn, which may be half played, nobody is ever taken.
    if ((Object.keys(socks).some(function (k) { return socks[k].readyState === 1; }) ? !gone : playing()) && (slow || (ours() && !(partner && partner.at !== spot)))) return false;
    if (location.pathname !== '/' && mem('tg.auto') !== location.pathname) return false;
    open(o); return true;
  }
  // A new chess game: the one who joins picks White or Black first, and the host gets the other (ChessSocket sees to that).
  var sides = null, asked = '';
  function side(o) {
    if (sides && sides.dataset.id === o.id) return; if (sides) sides.remove(); tellThem({ picking: true });
    sides = document.createElement('div'); sides.className = 'tg-sides'; sides.dataset.id = o.id; var pick = '', add = function (tag, t, to, cls) { var e = document.createElement(tag); e.textContent = t; if (cls) e.className = cls; (to || sides).append(e); return e; };
    add('b', o.by + ' wants to play chess'); add('span', 'Pick your side.'); var row = add('div', ''), ok;
    [['w', '/pieces/wK.svg', 'White', 'starts'], ['b', '/pieces/bK.svg', 'Black', 'goes second']].forEach(function (x) { var b = add('button', '', row, x[0]); b.append(Object.assign(new Image(), { src: x[1], alt: '' })); add('small', x[2] + ', ' + x[3], b); b.onclick = function () { pick = x[0]; row.querySelectorAll('button').forEach(function (y) { y.classList.toggle('on', y === b); }); ok.disabled = false; }; });
    ok = add('button', 'Confirm', sides, 'ok'); ok.disabled = true; ok.onclick = function () { asked = o.id; mem('tg.side', pick); tellThem({ picking: false }); sides.remove(); sides = null; open(o); };
    document.body.append(sides);
  }
  function tell() {
    var o = offers.filter(function (x) { return !hidden[x.id] && !mine(x); }).pop();
    if (o && document.body && follow(o)) o = null;
    if (bar) { bar.remove(); bar = null; }
    if (sides && !offers.some(function (x) { return x.id === sides.dataset.id; })) { sides.remove(); sides = null; tellThem({ picking: false }); }
    if (sides) o = null;
    if (o && document.body) {
      bar = document.createElement('div'); bar.className = 'tg-offer'; var text = document.createElement('span'), go = document.createElement('button'), no = document.createElement('button');
      text.textContent = o.by + ' started ' + o.title; go.textContent = 'Join'; no.textContent = 'Not now'; bar.append(text, go, no);
      go.onclick = function () { open(o); };
      no.onclick = function () { hidden[o.id] = true; tell(); }; document.body.append(bar);
    }
    else if (document.body) between();
    heard.forEach(function (f) { f(now); });
  }
  // Between two games everybody stays in the room and the host leads: once its game is over or left, the host is offered the
  // games list, and the others are told, then go back to the waiting screen when the host is there.
  /** The same game again, with whoever has come since, if it has room for them. */
  function widen() {
    if (!chosen()) return; var all = Object.keys(tabs).filter(function (k) { var t = tabs[k].note || {}; return !t.alone && can(tabs[k], mem('tg.need')); }).sort();
    if (all.length + 1 <= +mem('tg.most') && all.length > chosen().length) { mem('tg.for', all.join(',')); mem('tg.crew', all.join(',')); }
  }
  var going = 0, paired = false;   // paired: a game that waits for the others on its own screen
  function between() {
    var open = playing(), auto = mem('tg.together') === '1';
    if (!linked() || location.pathname === '/' || !auto) return;
    var say = '', act = [];
    if (now.host) { if (was && !open) { say = 'Next?'; act = [['Pick another game', function () { location.href = '/'; }]]; if (location.pathname !== '/fling-forts/') act.unshift(['Play this again', function () { widen(); mem('tg.start', location.pathname); location.reload(); }]); } }
    else if (partner && inGame() && mem('tg.auto') === location.pathname) {
      if (partner.at === '/') {
        say = partner.by + ' is picking the next game…'; if (slow) act = [['Go back too', function () { location.href = '/'; }]];
        else if (!going) going = setTimeout(function () { going = 0; if (linked() && partner && partner.at === '/' && mem('tg.together') === '1') location.href = '/'; }, 2500);
      } else if (partner.at === spot && was && !slow && !paired && !ours()) say = partner.by + ' is getting the next game ready…';
    }
    if (!say) return;
    bar = document.createElement('div'); bar.className = 'tg-offer tg-next'; var t = document.createElement('span'); t.textContent = say; bar.append(t);
    act.forEach(function (a) { var b = document.createElement('button'); b.textContent = a[0]; b.onclick = a[1]; bar.append(b); bar.classList.add('tg-act'); });
    document.body.append(bar);
  }
  // Both confirm before a game starts. In these the host's own Start button begins it, so it waits until the other player has
  // tapped Ready (and, where there is a hero to pick, has picked one). If the host taps it first, the game starts by itself then.
  var GATE = { 'mission-mars': { go: '#start', lobby: '#waithost', need: '.char.mine', say: 'Pick your hero, then tap Ready.' }, 'arcane-arena': { go: '#start', lobby: '#waithost' }, 'hammerguys-party': { go: '#start', lobby: '#waithost' },
    'battle-bots': { go: '#l-start,#p-again', lobby: '.lobby-buttons .waiting,.pod-buttons .waiting' }, 'ninja-nab': { go: '[data-a=start],#results [data-a=again],.dim [data-a=again]', lobby: '#lobbyHint,#resWait' } }[location.pathname.split('/')[1]];
  var gbar = null, pressedGo = null, ready = '', through = false;
  function seen(css) { return Array.prototype.filter.call(document.querySelectorAll(css), function (e) { return e.getClientRects().length && e.textContent.trim(); })[0]; }
  function isReady(t) { return !!(t.at === spot && t.note && t.note.ready); }
  function gate() {
    var list = now.host ? mates() : partner && inGame() && !(partner.note && partner.note.alone) ? [partner] : [], say = '', act = null, both = linked() && mem('tg.together') === '1' && list.length > 0;
    if (both && location.pathname === '/chess/' && now.host && partner.note && partner.note.picking) say = partner.by + ' is picking White or Black…';
    if (both && GATE && now.host) {
      var go = seen(GATE.go), wait = list.filter(function (t) { return !isReady(t); }), lobby = list.some(function (t) { return t.at === spot && t.note && t.note.lobby; });
      if (!go) pressedGo = null;
      else if (pressedGo && !wait.length) { var b = pressedGo; pressedGo = null; if (!b.isConnected) b = go; if (!b.disabled) { through = true; b.click(); through = false; } }
      else if (lobby || pressedGo) say = !wait.length ? names(list) + (list.length > 1 ? ' are' : ' is') + ' ready. You can start!' : pressedGo ? 'Waiting for ' + names(wait) + ' to tap Ready. It starts by itself.' : names(wait) + (wait.length > 1 ? (GATE.need ? ' are picking…' : ' aren’t ready yet…') : GATE.need ? ' is picking a hero…' : ' isn’t ready yet…');
    } else if (both && GATE && !now.host) {
      var at = seen(GATE.lobby); if (at && !/host/i.test(at.textContent)) at = null;
      var need = at && GATE.need && seen(GATE.need), key = at ? need ? need.dataset.char || 'x' : GATE.need ? '' : 'x' : ''; if (ready && ready !== key) ready = '';   // another hero, or a new round: say so again
      if (at) { say = ready ? 'You are ready. Waiting for ' + partner.by + ' to start…' : GATE.say || 'Ready to play?'; if (!ready && key) act = ['Ready', function () { ready = key; gate(); }]; }
      tellThem({ lobby: !!at, ready: !!ready });
    }
    var want = JSON.stringify([say, !!act]); if (gate.was === want) return; gate.was = want; if (gbar) { gbar.remove(); gbar = null; } if (!say) return;
    gbar = document.createElement('div'); gbar.className = 'tg-offer tg-next tg-gate' + (act ? ' tg-act' : ''); var t = document.createElement('span'); t.textContent = say; gbar.append(t);
    if (act) { var r = document.createElement('button'); r.textContent = act[0]; r.onclick = act[1]; gbar.append(r); } document.body.append(gbar);
  }
  if (GATE) window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(GATE.go); if (!b || through || !now.host || !linked() || mem('tg.together') !== '1' || !mates().length || mates().every(isReady)) return; e.stopImmediatePropagation(); e.preventDefault(); pressedGo = b; gate();
  }, true);
  setInterval(gate, 300);
  // The button to join goes as soon as this player is in, also when the game took long to open.
  if (room && MENU) { var inside = null; setInterval(function () { var x = !now.host && offers.length > 0 && ours(); if (x !== inside) { inside = x; tell(); } }, 1000); }
  // Picked by the host: this opens the game's own side for more players, as far as the others can join.
  var begin = mem('tg.start') === location.pathname && linked(); if (location.pathname !== '/') mem('tg.start', null);
  function press(steps, done) {
    var tries = 0; (function next() {
      if (!steps.length) return done && done(); if (++tries > 400) return;
      var b = document.querySelector(steps[0]), name = document.querySelector('#name,#m-name,#nameInput');
      if (!b || b.disabled || tries < 4 || (!b.offsetParent && !/^\.tg-/.test(steps[0]))) return setTimeout(next, 150);
      if (name && !name.dataset.tg) { name.dataset.tg = 1; name.value = get('evonline.user') || name.value; name.dispatchEvent(new Event('input', { bubbles: true })); name.dispatchEvent(new Event('change', { bubbles: true })); }
      steps.shift(); b.click(); setTimeout(next, 300);
    })();
  }
  function start() {
    if (location.pathname === '/fling-forts/' && now.host && linked()) return forts();
    if (!begin) return; var g = location.pathname.replace('/retro/web/', '/').split('/')[1];
    var turns = { chess: ['[data-go=friend]', '.btn.online'], heroes2: [], heroes3: [] }[g] || (g.indexOf('metal-slug') === 0 ? ['.tg-friends'] : null);
    if (!turns) return press({ 'arcane-arena': ['#create'], 'hammerguys-party': ['#create'], 'battle-bots': ['#m-host'], 'mission-mars': ['#host'], 'ninja-nab': ['[data-a=host]'] }[g] || []);
    // These keep their games: an unfinished one is offered first, and the child chooses.
    press(turns.concat('.tg-invite'), function () { setTimeout(function () {
      var box = document.querySelector('.tg-invite'); box.scrollIntoView({ block: 'center' });
      var many = box.querySelector('[data-count]'); if (many && /heroes/.test(g)) many.value = String(mates().length + 1);   // a seat for everyone who is linked
      if (!box.querySelector('.tg-saved-games button')) press(['.tg-invite [data-create]']);
    }, 1200); });
  }
  function forts() {
    var go = document.querySelector('#btn-online'), about = document.querySelector('#mode-about'); if (!go) return; setInterval(function () { var t = 'Play with ' + names(); if (go.textContent !== t) go.textContent = t; }, 400);
    ['#btn-2p', '.solo'].forEach(function (x) { var e = document.querySelector(x); if (e) e.style.display = 'none'; });
    document.querySelector('#menu .tag').textContent = 'You pick the game mode. Each of you picks a race.';
    var modes = document.querySelector('.modes'), row = go.parentNode; if (modes) row.before(modes); go.style.gridColumn = '1 / -1';
    go.addEventListener('click', function () { press(['#btn-host']); });
  }
  // A game opened from a Join button joins by itself, with the player's own name.
  function enter() {
    start(); here();
    if (!linked() || mem('tg.auto') !== location.pathname || !/[?&]room=/.test(came)) return;
    var steps = { 'arcane-arena': ['#join'], 'hammerguys-party': ['#join'], 'battle-bots': ['#m-join', '#m-go'], 'mission-mars': ['#join'], 'ninja-nab': ['[data-a=go]'] }[location.pathname.split('/')[1]] || [];
    press(steps);
  }
  // Heroes II keeps its two-player box below the game, where nobody would look.
  document.addEventListener('DOMContentLoaded', function () {
    var start = document.querySelector('#welcome #start'), b; if (!start || location.pathname !== '/retro/web/heroes2/') return;
    b = document.createElement('button'); b.type = 'button'; b.textContent = 'Play with friends'; b.className = 'tg-linked-only'; b.style.marginTop = '14px';
    b.onclick = function () { var box = document.querySelector('.tg-invite'); if (box) box.scrollIntoView({ behavior: 'smooth' }); }; start.after(b);
  });
  window.addEventListener('load', enter);
  document.addEventListener('DOMContentLoaded', tell); setTimeout(tell, 15500);
  // The same page of one game open for everybody, with a line through the room: the host's page decides, the others show it.
  // Gives nothing outside a room, and then the game is for one.
  function pair(game, on, max) {
    var q = /[?&]room=([A-Z]{4})/.exec(came), host = !!now.host, code = host ? '' : q && q[1], ws, me;
    if (!linked() || mem('tg.together') !== '1' || (!host && !code)) return null;
    paired = true; for (var i = 0; host && i < 4; i++) code += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)];
    var up = function (x) { if (me.up === x) return; me.up = x; on.up(x); };
    me = { host: host, up: false, seats: {}, seat: function () { return seat; }, name: function (k) { return k && tabs[k] ? tabs[k].by : names(); }, waiting: function () { return ws ? ws.bufferedAmount : 0; }, send: function (o, to) { if (ws && ws.readyState === 1 && me.up) ws.send((to ? '@' + to + '|' : '') + JSON.stringify(o)); } };
    (function dial() {
      if (!linked()) return;
      ws = new PairSocket(WSS + '/pair/' + game + '/' + code + '?role=' + (host ? 'host' : 'guest') + '&max=' + (max || 2));
      ws.onopen = function () { if (!host) up(true); }; ws.onmessage = function (e) { var at = e.data[0] === '@', from = at ? e.data[1] : '', m = JSON.parse(at ? e.data.slice(3) : e.data); if (m.k === 'peer') { if (m.on) me.seats[m.id] = true; else delete me.seats[m.id]; if (on.seat) on.seat(m.id, m.on); up(Object.keys(me.seats).length > 0); } else on.message(m, from); };
      ws.onclose = function (e) { me.seats = {}; up(false); if (e.code !== 4410) setTimeout(dial, 1000); };   // 4410: the host left the game
    })();
    return me;
  }
  window.__socks = function () { return Object.keys(socks).filter(function (k) { return socks[k].readyState === 1; }).length; };
  window.TGLan = { colour: function (k) { return COLOUR[k] || '#b9b0de'; }, crowd: function () { return Object.keys(tabs).length; }, mates: mates, names: names, tabs: function () { return tabs; }, seat: function () { return seat; }, inGame: inGame, pair: pair, mem: mem, press: press, tell: tellThem, partner: function () { return partner; }, zeliard: function () { var x = begin ? 'host' : linked() && mem('tg.auto') === location.pathname && /[?&]room=/.test(came) ? 'join' : ''; begin = false; if (x === 'join') history.replaceState(null, '', location.pathname); return x; }, code: function (game) { var o = offers.filter(function (x) { return x.id.indexOf('/' + game + '/') === 0; }).pop(); return o ? o.id.slice(-4) : ''; }, can: can, take: take, now: function () { return now; }, linked: linked, on: function (f) { heard.push(f); f(now); }, host: function () { return enterRoom(''); }, join: enterRoom, stop: exit, remove: function (k) { wire('k|' + k); } };
  // Metal Slug's own button for playing with a friend, so that the host's pick can press it.
  if (room && location.pathname.indexOf('/retro/web/metal-slug') === 0) { var find = new MutationObserver(function () { document.querySelectorAll('#menu-panel>button').forEach(function (b) { if (b.textContent === 'Friends') { b.classList.add('tg-friends'); find.disconnect(); } }); }); find.observe(root, { childList: true, subtree: true }); }
  state(); dial();
})();

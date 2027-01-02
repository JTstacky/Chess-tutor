// "Play together" on the website: one person hosts, up to three more join with a code, and the host picks the games.
//
//   POST /party            host: makes a room            -> { code, seat: 'h', pass }
//   POST /party/<CODE>     join it                       -> { code, seat: '1'..'3', pass }
//   wss  /party/<CODE>     every page of a player in the room keeps one line open (the pass is its seat)
//
// Rooms are found by their code only: there is no list of them, and wrong codes are counted per address (PartyDoor).
// There is no chat either. Names come from the accounts service, not from the page, and only the people in the room get them.
// Everybody needs a picked profile or a guest's, as for the rest of the site.
//
// The line carries the same short text lines as the tablets' app (shim/lan/rooms.js there), so that both use the same page code:
//   page -> room   w|{…}      what this player has on the screen        o|sid|{…}  open a pass-through line for a game's own page (/pair/)
//                  t|sid|…    a message on it                           c|sid      close it
//                  a|sid|{…}  a game that the others can join           d|sid      it is over
//                  m|seat|{…} a few words to one other page             k|seat     the host takes somebody out
//                  l|         leave (the host: end the room)
//   room -> page   i|seat|{code}  w|seat|{…} (nothing after it: gone)   n|[…] games to join   o| t| c|sid|code|why   m|seat|{…}
// Close codes: 4001 open on a newer page, 4003 taken out, 4404 no such room or seat, 4410 the room has ended.
import { DurableObject } from 'cloudflare:workers';

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';                // no vowels, so a code never spells a word
const PATH = /^\/party(?:\/([A-Za-z]{5}))?\/?$/, PASS = /^tg-pass\.([a-f0-9]{32})$/;
const SEATS = ['h', '1', '2', '3'];
const AWAY = 8000, HOST_GONE = 3 * 60000, SEAT_KEPT = 30 * 60000, SILENT = 80000, LOOK = 60000;
const PAGE = /^\/(?!\/)[\w\-/]{0,80}$/, LINK = /^\/(?!\/)[\w\-/]{0,80}(?:\?[\w=&-]{0,120})?(?:#[\w=&-]{0,80})?$/, SID = /^[\w.]{1,24}$/;
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

export async function partyRequest(req, env) {
  const url = new URL(req.url), code = PATH.exec(url.pathname)?.[1]?.toUpperCase();
  const origin = req.headers.get('Origin'), origins = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
  if (!PATH.test(url.pathname)) return new Response('Not found', { status: 404 });
  if (!origin || !origins.some(o => origin === o || (/^http:\/\/(localhost|127\.0\.0\.1)$/.test(o) && origin.startsWith(o + ':')))) return new Response('Origin not allowed', { status: 403 });
  const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin', 'Cache-Control': 'no-store' };
  const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', ...cors } });
  const room = c => env.PARTY_ROOMS.get(env.PARTY_ROOMS.idFromName(c));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
    const offered = (req.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(s => s.trim());
    if (!code || !offered.includes('tg-party') || !offered.some(p => PASS.test(p))) return new Response('Bad line', { status: 400 });
    return room(code).fetch(req);
  }
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);

  const who = await player(req, env); if (who.error) return json({ error: who.error }, who.status);
  const door = env.PARTY_DOORS.get(env.PARTY_DOORS.idFromName(req.headers.get('CF-Connecting-IP') || 'here'));
  if (!code) {
    if (!await door.allow('host')) return json({ error: 'That’s a lot of new rooms. Wait a few minutes and try again.' }, 429);
    for (let i = 0; i < 6; i++) {
      const c = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % LETTERS.length]).join('');
      const made = await room(c).open(c, who); if (made) { await door.count('host'); return json(made); }
    }
    return json({ error: 'No free code just now. Try again.' }, 503);
  }
  if (!await door.allow('miss')) return json({ error: 'Too many wrong codes. Wait a few minutes and try again.' }, 429);
  const got = await room(code).join(who);
  if (got.status === 404) await door.count('miss');
  return got.error ? json({ error: got.error }, got.status) : json(got);
}

/** The profile behind a session: { key, name, tier }. The key only tells two players apart; it is never sent to anybody. */
async function player(req, env) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!token || !/^[a-zA-Z0-9._-]{20,300}$/.test(token)) return { error: 'Pick a profile first.', status: 401 };
  let me;
  try {
    const ask = new Request((env.ACCOUNTS_API || 'https://ev-online-api.justintengyz.workers.dev') + '/api/me', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(10000) });
    const r = env.ACCOUNTS && !env.ACCOUNTS_API ? await env.ACCOUNTS.fetch(ask) : await fetch(ask);
    if (!r.ok) return { error: 'Sign in again.', status: 401 };
    me = await r.json();
  } catch { return { error: 'The sign-in service isn’t answering. Try again.', status: 503 }; }
  if (me.stage !== 'profile') return { error: 'Pick a profile first.', status: 403 };
  const guest = me.kind === 'guest' || me.tier === 'guest', tier = guest ? 'guest' : me.tier === 'full' ? 'full' : 'basic';
  const key = guest ? 'g' + Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('') : 'p' + me.id;
  return { key, tier, name: text(me.username, 18) || (guest ? 'Guest' : 'Player') };
}

/** One per internet address: how many wrong codes and new rooms in the last ten minutes. A home shares an address, so it is generous. */
export class PartyDoor extends DurableObject {
  async recent(what) { return ((await this.ctx.storage.get(what)) || []).filter(t => t > Date.now() - 600000); }
  async allow(what) { return (await this.recent(what)).length < { miss: 15, host: 30 }[what]; }
  async count(what) { const l = await this.recent(what); l.push(Date.now()); await this.ctx.storage.put(what, l); await this.ctx.storage.setAlarm(Date.now() + 660000); }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

export class PartyRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Heartbeats are answered without waking the room (and cost nothing).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('~', '~'));
    this.rates = new Map(); this.due = 0;
    // What each open page told the room is kept with its line, so nothing is lost when the room sleeps.
    this.pages = new Map(); for (const ws of ctx.getWebSockets()) { const p = ws.deserializeAttachment(); if (p && ws.readyState === 1) this.pages.set(ws, p); }
    ctx.blockConcurrencyWhile(async () => { this.room = (await ctx.storage.get('room')) || null; this.due = (await ctx.storage.getAlarm()) || 0; });
  }
  save() { return this.ctx.storage.put('room', this.room); }
  async wake(at) { if (this.due && this.due <= at && this.due > Date.now()) return; this.due = at; await this.ctx.storage.setAlarm(at); }

  // ---- getting a seat
  async open(code, who) {
    if (this.room) return null;
    this.room = { code, seats: { h: { ...who, pass: hex(16), left: Date.now() } }, out: [] };
    await this.save(); await this.wake(Date.now() + HOST_GONE);
    return { code, seat: 'h', pass: this.room.seats.h.pass };
  }
  async join(who) {
    const r = this.room, now = Date.now(); if (!r) return { error: 'No room has that code. Check it with the host.', status: 404 };
    if (r.out.includes(who.key)) return { error: 'The host has taken you out of this room.', status: 403 };
    const here = k => this.page(k), away = k => r.seats[k] && !here(k) ? now - r.seats[k].left : 0;
    // The same player on a new page or device gets the old seat back, once that one is really gone. Then a free seat, then one left long ago.
    const seat = SEATS.find(k => r.seats[k]?.key === who.key && away(k) > AWAY) || SEATS.find(k => !r.seats[k]) || SEATS.slice(1).filter(k => away(k) > 30000).sort((a, b) => r.seats[a].left - r.seats[b].left)[0];
    if (!seat) return { error: 'That room is full: four can play together.', status: 409 };
    const taken = SEATS.filter(k => k !== seat && r.seats[k]).map(k => r.seats[k].name); let name = who.name; for (let i = 2; taken.includes(name); i++) name = who.name + ' ' + i;
    r.seats[seat] = { ...who, name, pass: hex(16), left: now }; await this.save();
    return { code: r.code, seat, pass: r.seats[seat].pass };
  }
  async fetch(req) {
    const pass = (req.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(s => PASS.exec(s.trim())?.[1]).find(Boolean), r = this.room;
    const seat = r && SEATS.find(k => r.seats[k]?.pass === pass), [client, server] = Object.values(new WebSocketPair()), answer = { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': 'tg-party' } };
    if (!seat) { server.accept(); server.close(4404, 'no such room'); return new Response(null, answer); }
    for (const [ws, p] of [...this.pages]) if (p.seat === seat) { await this.gone(ws, true); ws.close(4001, 'open on a newer page'); }
    this.ctx.acceptWebSocket(server); this.pages.set(server, { seat, at: Date.now(), shown: null, offers: {}, pairs: {} }); this.keep(server);
    if (r.seats[seat].left) { r.seats[seat].left = 0; await this.save(); }
    await this.wake(Date.now() + LOOK);
    this.send(server, ['i|' + seat + '|' + JSON.stringify({ code: r.code }), ...SEATS.filter(k => k !== seat && this.seen(k)).map(k => this.seen(k)), this.offersFor(seat)].join('\n'));
    this.tellSeen(seat);
    return new Response(null, answer);
  }

  // ---- who is here
  page(seat) { for (const [ws, p] of this.pages) if (p.seat === seat) return ws; return null; }
  keep(ws) { ws.serializeAttachment(this.pages.get(ws)); }
  send(ws, line) { try { ws?.send(line); } catch { } }
  /** What the others get about a seat. Who plays where comes from the page; the name and the account from here. */
  seen(k) {
    const s = this.room.seats[k], ws = this.page(k); if (!s || (!ws && !(s.left && Date.now() - s.left < AWAY && s.shown))) return '';
    const first = SEATS.find(x => this.room.seats[x]?.key === s.key);
    return 'w|' + k + '|' + JSON.stringify({ title: '', at: '/', ...((ws ? this.pages.get(ws).shown : s.shown) || {}), by: s.name, tier: s.tier, twin: first !== k ? first : undefined });
  }
  tellSeen(seat) { const line = this.seen(seat) || 'w|' + seat + '|'; for (const [ws, p] of this.pages) if (p.seat !== seat) this.send(ws, line); }
  offersFor(seat) { const l = []; for (const p of this.pages.values()) if (p.seat !== seat) for (const [sid, o] of Object.entries(p.offers)) if ((!o.for || o.for.includes(seat)) && !(p.pairs[sid] && this.pairOf(o.id, 'guest').length >= p.pairs[sid].max - 1)) l.push({ ...o, by: this.room.seats[p.seat].name }); return 'n|' + JSON.stringify(l); }
  tellOffers(from) { for (const [ws, p] of this.pages) if (p.seat !== from) this.send(ws, this.offersFor(p.seat)); }

  // ---- what the pages say
  async webSocketMessage(ws, raw) {
    const p = this.pages.get(ws); if (!p || !this.room || typeof raw !== 'string') return;
    const now = Date.now(), rate = this.rates.get(ws) || { at: now, n: 0, size: 0 }; if (now - rate.at > 1000) Object.assign(rate, { at: now, n: 0, size: 0 }); rate.n++; rate.size += raw.length; this.rates.set(ws, rate);
    if (rate.n > 200 || rate.size > 3e6) { ws.close(1008, 'too much'); return this.gone(ws); }
    const kind = raw[0], a = raw.indexOf('|', 2), id = a < 0 ? raw.slice(2) : raw.slice(2, a), rest = a < 0 ? '' : raw.slice(a + 1); if (raw[1] !== '|') return;
    if (kind === 't') return this.pass(p, id, rest);
    if (raw.length > 2000) return;
    const read = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch { return null; } }, forWhom = v => Array.isArray(v) ? v.filter(k => SEATS.includes(k)) : undefined;
    if (kind === 'w') {
      const v = read(raw.slice(2)); if (!v) return; const note = {}; for (const k of ['alone', 'lobby', 'ready', 'picking']) if (v.note?.[k]) note[k] = true;
      p.shown = { at: PAGE.test(v.at) ? v.at : '/', title: text(v.title, 40), note, for: forWhom(v.for) }; this.keep(ws); this.tellSeen(p.seat);
    } else if (kind === 'o') this.openPair(ws, p, id, read(rest));
    else if (kind === 'c') this.closePair(ws, p, id);
    else if (kind === 'a') {
      const v = read(rest); if (!v || !SID.test(id) || !LINK.test(v.url) || !LINK.test(v.id) || (!p.offers[id] && Object.keys(p.offers).length >= 3)) return;
      // Whoever joins a kept game (chess, Heroes) offers it too: to nobody that the host left out.
      let only = forWhom(v.for); for (const q of this.pages.values()) for (const o of Object.values(q.offers)) if (o.id === v.id && o.for && !only) only = o.for;
      p.offers[id] = { url: v.url, id: v.id, title: text(v.title, 40), for: only, fresh: v.fresh ? true : undefined }; this.keep(ws); this.tellOffers(p.seat);
    } else if (kind === 'd') { if (p.offers[id]) { delete p.offers[id]; this.keep(ws); this.tellOffers(p.seat); } }
    else if (kind === 'm') { const v = read(rest); if (v && SEATS.includes(id) && id !== p.seat) this.send(this.page(id), 'm|' + p.seat + '|' + JSON.stringify(v)); }
    else if (kind === 'k') { if (p.seat === 'h' && id !== 'h' && this.room.seats[id]) { this.room.out.push(this.room.seats[id].key); await this.leave(id, 4003, 'taken out'); } }
    else if (kind === 'l') { if (p.seat === 'h') await this.end(); else await this.leave(p.seat, 1000, 'left'); }
  }

  // ---- the same page of one game open on every device, in a line that only passes their messages on: the host's page decides
  pairOf(id, role) { const l = []; for (const [ws, p] of this.pages) for (const [sid, c] of Object.entries(p.pairs)) if (c.id === id && c.role === role) l.push({ ws, p, sid, c }); return l; }
  openPair(ws, p, sid, v) {
    const u = v && /^\/pair\/([a-z0-9-]{1,40})\/([A-Z]{4})\?role=(host|guest)&max=([2-4])$/.exec(v.url || ''); if (!u || !SID.test(sid) || !PAGE.test(v.page) || (!p.pairs[sid] && Object.keys(p.pairs).length >= 3)) return;
    const role = u[3], max = +u[4], id = '/pair/' + u[1] + '/' + u[2], host = this.pairOf(id, 'host')[0], guests = this.pairOf(id, 'guest'), no = (code, why) => this.send(ws, 'c|' + sid + '|' + code + '|' + why);
    if ((role === 'host') !== (p.seat === 'h')) return no(4410, 'no host');
    if (role === 'guest' && !host) return no(4410, 'no host');
    if (role === 'guest' && guests.length >= host.c.max - 1 && !guests.some(g => g.p === p)) return no(4409, 'full');
    for (const old of role === 'host' ? [host] : guests.filter(g => g.p === p)) if (old) { delete old.p.pairs[old.sid]; this.send(old.ws, 'c|' + old.sid + '|4001|again'); }
    p.pairs[sid] = { id, role, max }; if (role === 'host') p.offers[sid] = { url: v.page + '?room=' + u[2], id, title: text(v.title, 40), for: Array.isArray(v.for) ? v.for.filter(k => SEATS.includes(k)) : undefined };
    this.keep(ws); this.send(ws, 'o|' + sid);
    const peer = (k, on) => this.send(this.pairOf(id, 'host')[0].ws, 't|' + this.pairOf(id, 'host')[0].sid + '|' + JSON.stringify({ k: 'peer', on, id: k }));
    if (role === 'host') { for (const g of guests) peer(g.p.seat, true); this.tellOffers('h'); } else { peer(p.seat, true); this.tellOffers('h'); }
  }
  closePair(ws, p, sid) {
    const c = p.pairs[sid]; if (!c) return; delete p.pairs[sid]; if (this.pages.has(ws)) this.keep(ws);
    if (c.role === 'host') { delete p.offers[sid]; if (this.pages.has(ws)) this.keep(ws); for (const g of this.pairOf(c.id, 'guest')) { delete g.p.pairs[g.sid]; this.keep(g.ws); this.send(g.ws, 'c|' + g.sid + '|4410|the host left'); } this.tellOffers('h'); }
    else { const h = this.pairOf(c.id, 'host')[0]; if (h) { this.send(h.ws, 't|' + h.sid + '|' + JSON.stringify({ k: 'peer', on: false, id: p.seat })); this.tellOffers('h'); } }
  }
  /** Each message to or from a guest carries who it is: @1|… */
  pass(p, sid, data) {
    const c = p.pairs[sid]; if (!c || data.length > 262144) return;
    if (c.role === 'guest') { const h = this.pairOf(c.id, 'host')[0]; if (h) this.send(h.ws, 't|' + h.sid + '|@' + p.seat + '|' + data); return; }
    const to = /^@([123])\|/.exec(data)?.[1]; for (const g of this.pairOf(c.id, 'guest')) if (!to || g.p.seat === to) this.send(g.ws, 't|' + g.sid + '|' + (to ? data.slice(3) : data));
  }

  // ---- going
  async webSocketClose(ws, code, why) { await this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, why); } catch { } }
  async webSocketError(ws) { await this.gone(ws); }
  /** A page closed. The player usually only went to the next page, so the others hear of it a few seconds later, if nobody comes. */
  async gone(ws, next) {
    const p = this.pages.get(ws); if (!p) return; this.pages.delete(ws); this.rates.delete(ws);
    const offered = Object.keys(p.offers).length > 0; for (const sid of Object.keys(p.pairs)) this.closePair(ws, p, sid); if (offered) this.tellOffers(p.seat);
    const s = this.room?.seats[p.seat]; if (!s || next) return;
    s.left = Date.now(); s.shown = p.shown || {}; await this.save(); await this.wake(Date.now() + AWAY + 200);
  }
  /** For good: the seat is free again. */
  async leave(seat, code, why) {
    const ws = this.page(seat); if (ws) { await this.gone(ws, true); ws.close(code, why); }
    delete this.room.seats[seat]; await this.save(); this.tellSeen(seat);
  }
  async end() {
    for (const ws of this.pages.keys()) try { ws.close(4410, 'the room has ended'); } catch { }
    this.pages.clear(); this.room = null; this.due = 0; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
  async alarm() {
    this.due = 0; if (!this.room) return this.ctx.storage.deleteAll();
    const now = Date.now(), r = this.room; let next = now + LOOK, changed = false;
    // A device that went to sleep or lost its connection says nothing any more: its heartbeat stops.
    for (const [ws, p] of [...this.pages]) { const last = Math.max(p.at, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)); if (now - last > SILENT) { await this.gone(ws); try { ws.close(1001, 'silent'); } catch { } } }
    if (!this.page('h') && now - r.seats.h.left > HOST_GONE) return this.end();
    for (const k of SEATS) {
      const s = r.seats[k]; if (!s || this.page(k) || !s.left) continue;
      if (now - s.left >= AWAY) { if (s.shown) { delete s.shown; changed = true; this.tellSeen(k); } } else next = Math.min(next, s.left + AWAY + 200);
      if (k !== 'h' && now - s.left > SEAT_KEPT) { delete r.seats[k]; changed = true; }
    }
    if (changed) await this.save(); await this.wake(next);
  }
}

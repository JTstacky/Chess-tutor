// Keep TGTable's lobby, reconnect, stand-in and rematch behaviour. Frame only
// this room. Per-tab passes and per-connection numbers never identify a card.
(function () {
  'use strict';
  const nonce = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('.');
  function returnPass() {
    // A disconnected device's physical seat can later go to a different tablet.
    // A reload of the original tab keeps its pass. No hands go into storage.
    const key = 'tg.old-maid.return';
    try {
      if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, nonce());
      return sessionStorage.getItem(key);
    } catch { return nonce(); }
  }

  function room(pair, on, id, max) {
    const joined = new Map(), players = new Map(), waiting = new Set(), closed = new Set();
    let socket, channel, sent = 0, last = 0, frame = 0, fresh = true, inGame = false;
    const pass = returnPass();
    function left(k) {
      waiting.delete(k);
      const peer = joined.get(k);
      if (peer) {
        closed.add(peer.channel);
        joined.delete(k);
        on.seat(peer.seat, false);
      }
      if (!inGame) players.delete(k);
    }
    function welcome(k, m) {
      if (m.k !== 'me' || (m.order !== 1 && m.order !== undefined) || !m.pass || closed.has(m.channel)) return;
      // Keep the transport slot separate from the runner's seat. If another
      // tab inherits the slot, TGTable treats it as a late arrival, with no
      // view until the next game. The original tab can still come back.
      if (!players.has(k)) players.set(k, new Map());
      const passes = players.get(k);
      if (!passes.has(m.pass)) passes.set(m.pass, passes.size ? k + '.' + passes.size : k);
      const seat = passes.get(m.pass);
      waiting.delete(k);
      joined.set(k, { seat, channel: m.channel, ordered: m.order !== undefined, next: 1, pending: new Map() });
      on.seat(seat, true);
    }
    function receive(m, k) {
      if (!socket.host) {
        // A view is a complete snapshot. Later snapshots carry the ordered
        // gesture list, so a delayed view must never roll a tablet back.
        if (!socket.up || m.channel !== channel || !Number.isSafeInteger(m.frame) || m.frame <= last) return;
        last = m.frame;
        if (m.view && fresh) m.view.resume = true;
        fresh = false;
        on.message(m, k);
        return;
      }
      if (typeof m.channel !== 'string' || !m.channel) return;
      if (waiting.has(k)) welcome(k, m);
      const peer = joined.get(k);
      if (!peer || m.channel !== peer.channel) return;
      // The first six-second version uses this same pass, channel, turn
      // and action schema over an ordered LAN socket, without envelope numbers.
      if (!peer.ordered) {
        if (m.order === undefined) on.message(m, peer.seat);
        return;
      }
      if (!Number.isSafeInteger(m.order) || m.order < peer.next || m.order > peer.next + 32) return;
      // Commands use the positions left by the preceding command. Keep
      // out-of-order arrivals briefly, then validate each at application time.
      // Even a delayed Done cannot bypass the host clock.
      if (!peer.pending.has(m.order)) peer.pending.set(m.order, m);
      while (peer.pending.has(peer.next)) {
        const command = peer.pending.get(peer.next);
        peer.pending.delete(peer.next++);
        on.message(command, peer.seat);
      }
    }
    socket = pair(id, {
      up(up) {
        if (!socket.host) {
          if (up) { channel = nonce(); sent = last = 0; fresh = true; }
          else window.dispatchEvent(new Event('maid-offline'));
        } else if (!up) {
          for (const k of [...joined.keys()]) left(k);
        }
        on.up(up);
      },
      seat(k, up) {
        if (!up) return left(k);
        if (joined.has(k)) left(k);
        waiting.add(k);
      },
      message: receive,
    }, max);
    if (!socket) return null;
    const link = Object.create(socket);
    Object.defineProperty(link, 'up', { get: () => socket.up && (!socket.host || joined.size > 0) });
    const physical = seat => String(seat).split('.')[0];
    link.name = seat => socket.name(seat && physical(seat));
    link.send = (m, to) => {
      if (!socket.host) {
        if (socket.up) socket.send({ ...m, channel, order: ++sent, ...(m.k === 'me' ? { pass } : {}) });
      } else {
        const k = physical(to), peer = joined.get(k);
        if (!peer || peer.seat !== to) return;
        inGame = m.stage === 'play';
        if (!inGame) for (const old of players.keys()) if (!joined.has(old)) players.delete(old);
        socket.send({ ...m, channel: peer.channel, frame: ++frame }, k);
      }
    };
    return link;
  }
  window.runMaid = function (game) {
    const lan = window.TGLan;
    if (!lan) return TGTable.run(game);
    // run() acquires its link synchronously. Restore the original factory
    // immediately so the page's other consumers always use the usual API.
    const pair = lan.pair;
    lan.pair = (id, on, max) => room(pair.bind(lan), on, id, max);
    try { TGTable.run(game); } finally { lan.pair = pair; }
  };
})();

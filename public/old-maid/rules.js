// The host is the only page that deals, permutes, locks or transfers cards.
// The two copies have different numbers on the host. A view contains artwork
// keys for its owner's hand only. A position is always in the current order.
(function () {
  'use strict';
  const random = n => Math.floor(Math.random() * n);
  const kind = card => card === -1 ? 'maid' : 'p:' + (card >> 1);
  const twin = (hand, card) => card < 0 ? -1 : hand.indexOf(card ^ 1);
  const paired = hand => hand.some(card => twin(hand, card) >= 0);
  const slot = (hand, i) => Number.isInteger(i) && i >= 0 && i < hand.length;
  function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = random(i + 1);
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function next(s, player) {
    for (let i = 1; i <= s.hands.length; i++) {
      const k = (player + i) % s.hands.length;
      if (s.hands[k].length) return k;
    }
    return -1;
  }
  const windowMs = 6000;
  let deal = 0;
  function beginTurn(s, turn) {
    s.stage = 'draw';
    s.lift = -1;
    s.ops = [];
    s.turn = turn;
    s.from = next(s, turn);
    if (s.from === turn) {
      s.turn = s.from = -1;
      s.phase = 'over';
    } else {
      s.phase = 'mix';
      s.until = Date.now() + windowMs;
      s.tickUntil = performance.now() + windowMs;
    }
  }
  // Wall time advances during tablet sleep. The monotonic bound also stops
  // a backward wall-clock correction from extending a turn.
  const remaining = s => s.phase === 'mix' ? Math.max(0, Math.ceil(Math.min(windowMs,
    s.until - Date.now(), s.tickUntil - performance.now()))) : 0;
  function lock(s) {
    s.phase = 'pick';
    s.rev++;
    return true;
  }

  const opening = { rise: 220, hold: 560, land: 260 };
  const drawn = { rise: 370, hold: 1920, land: 500 };
  const timing = stage => stage === 'pairs' ? opening : drawn;
  const showLeft = s => Math.max(0, Math.ceil(Math.min(s.showUntil - Date.now(),
    s.showTick - performance.now(), s.showDuration)));

  // A pair is public only once both cards are out of play. The host owns a
  // separate clock for the reveal. Nobody can pick, mix or start a turn here.
  function present(s, by, card) {
    s.downs[by]++;
    s.last = { by, got: true, kind: kind(card) };
    s.n++;
    s.rev++;
    s.phase = 'show';
    s.turn = s.from = s.lift = -1;
    s.ops = [];
    s.until = s.tickUntil = 0;
    const { rise, hold, land } = timing(s.stage);
    s.showDuration = rise + hold + land;
    s.showUntil = Date.now() + s.showDuration;
    s.showTick = performance.now() + s.showDuration;
  }
  function layDown(s, me, i, j) {
    const h = s.hands[me];
    s.hands[me] = h.filter((_, k) => k !== i && k !== j);
    present(s, me, h[i]);
  }
  function land(s) {
    s.pile = s.last.kind;
    if (s.stage === 'draw') beginTurn(s, next(s, s.last.by));
    else if (s.pending.length) {
      const { me, i, j } = s.pending.shift();
      layDown(s, me, i, j);
    } else if (s.hands.some(paired)) s.phase = 'pairs';
    else beginTurn(s, next(s, random(s.hands.length)));
    return true;
  }

  window.MaidRules = {
    timing,
    make(opts, count) {
      const pairs = shuffle(Array.from({ length: TGArt.pairs }, (_, i) => i)).slice(0, +opts.size);
      const deck = shuffle(pairs.flatMap(p => [p * 2, p * 2 + 1]).concat(-1));
      const hands = Array.from({ length: count }, () => []), first = random(count);
      deck.forEach((c, i) => hands[(first + i) % count].push(c));
      const s = { hands, downs: hands.map(() => 0), stage: 'pairs', phase: 'pairs', turn: -1,
        from: -1, lift: -1, last: null, pile: null, pending: [], deal: ++deal, n: 0, rev: 0, until: 0, tickUntil: 0, ops: [] };
      if (!hands.some(paired)) beginTurn(s, first);
      return s;
    },
    view(s, me) {
      return {
        deal: s.deal, rev: s.rev, n: s.n, stage: s.stage, phase: s.phase,
        turn: s.turn, from: s.from, lift: s.lift, ms: remaining(s),
        counts: s.hands.map(h => h.length), busy: s.hands.map(paired), downs: s.downs.slice(),
        hand: s.hands[me].map(kind), last: s.last, pile: s.pile,
        ...(s.phase === 'show' ? { showMs: showLeft(s) } : {}),
        // Cumulative for this turn only. A newer view includes any missed
        // gestures, in order. A riffle has no seed, positions or permutation.
        ops: s.ops.slice(),
      };
    },
    act(s, me, a) {
      if (!a || a.deal !== s.deal) return false;
      const h = s.hands[me];
      if (s.stage === 'pairs' && a.t === 'pair') {
        if (!h || a.down !== s.downs[me] || !slot(h, a.i) || !slot(h, a.j) || twin(h, h[a.i]) !== a.j) return false;
        if (s.phase === 'show') {
          // Opening choices can cross on the link. Reserve at most one per
          // seat. That hand cannot change before its own reveal starts.
          if (s.pending.some(p => p.me === me)) return false;
          s.pending.push({ me, i: a.i, j: a.j });
        } else layDown(s, me, a.i, a.j);
        return true;
      }
      if (a.n !== s.n) return false;
      if (s.phase === 'show') {
        if (me === -1 && a.t === 'land') return showLeft(s) > 0 || land(s);
        return !!h && a.t === 'skip' && land(s);
      }
      if (s.phase === 'mix') {
        // A late message must fail even if the browser has delayed the timer.
        if (me === -1 && a.t === 'lock') return remaining(s) ? true : lock(s);
        if (me !== s.from || !remaining(s) || a.seq !== s.ops.length) return false;
        if (a.t === 'done') return lock(s);
        if (h.length < 2) return false;
        if (a.t === 'mix') {
          shuffle(h);
          s.ops.push({ t: 'mix' });
        } else if (a.t === 'move' && slot(h, a.from) && slot(h, a.to) && a.from !== a.to) {
          h.splice(a.to, 0, h.splice(a.from, 1)[0]);
          s.ops.push({ t: 'move', from: a.from, to: a.to });
        } else return false;
        s.rev++;
        return true;
      }
      if (s.phase !== 'pick' || s.turn !== me || a.t !== 'pick' || a.rev !== s.rev) return false;
      const source = s.hands[s.from];
      if (!slot(source, a.i)) return false;
      s.rev++;
      if (s.lift !== a.i) {
        s.lift = a.i;
        return true;
      }
      const card = source.splice(a.i, 1)[0], match = twin(h, card);
      if (match >= 0) {
        h.splice(match, 1);
        present(s, me, card);
        return true;
      }
      h.splice(random(h.length + 1), 0, card);
      s.last = { by: me, got: false };
      s.n++;
      beginTurn(s, next(s, me));
      return true;
    },
    sys(s) {
      // TGTable keeps the original timeout while the key is unchanged.
      if (s.phase === 'show') {
        return { key: `show:${s.deal}:${s.n}`, in: showLeft(s), a: { t: 'land', deal: s.deal, n: s.n } };
      }
      if (s.phase !== 'mix') return null;
      return { key: `lock:${s.deal}:${s.n}`, in: remaining(s), a: { t: 'lock', deal: s.deal, n: s.n } };
    },
    bot(s, me) {
      if (s.phase === 'show') return null;
      const h = s.hands[me], { deal, n, rev } = s;
      if (s.stage === 'pairs') {
        const i = h.findIndex(c => twin(h, c) >= 0);
        if (i < 0) return null;
        return { key: 'pair:' + s.downs[me], in: s.pile ? 270 : 950, a: { t: 'pair', deal, down: s.downs[me], i, j: twin(h, h[i]) } };
      }
      if (s.phase === 'mix' && s.from === me) {
        const seq = s.ops.length, riffle = !seq && h.length > 1;
        return { key: `bot:${n}:${seq}`, in: riffle ? 250 : seq ? 650 : 540, a: { t: riffle ? 'mix' : 'done', deal, n, seq } };
      }
      if (s.phase !== 'pick' || s.turn !== me) return null;
      return { key: 'pick:' + rev, in: s.lift < 0 ? 1050 : 780,
        a: { t: 'pick', i: s.lift < 0 ? random(s.hands[s.from].length) : s.lift, deal, n, rev } };
    },
    score: v => v.downs,
    over(s) {
      if (s.phase !== 'over') return null;
      const lost = s.hands.findIndex(h => h.length);
      const safe = s.hands.map((_, i) => i).filter(i => i !== lost);
      return { win: safe.length > 1 ? safe : safe[0], lost, show: 'maid', wait: 1800,
        text: safe.length > 1 ? 'Everyone else is safe.' : 'The other player is safe and wins.' };
    },
  };
})();

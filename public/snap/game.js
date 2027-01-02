// Snap. The players turn over a card in turn; when two of the top cards match, the first to press SNAP wins those heaps. A
// match can't be covered up by the next card for three seconds. Each tablet times its own player from the moment the card
// shows there, so the hosting tablet has no head start. Whoever presses SNAP at no match is out for three seconds: no flips and
// no snaps, and the turns go round without them. That and the half second between two flips go by the host's own clock.
(function () {
  'use strict';
  const { best } = TGTable, A = SnapPress.design.cards, rnd = n => Math.floor(Math.random() * n), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, top = a => a[a.length - 1];
  const match = S => { const t = S.up.map(u => u.length ? top(u) : null), k = t.find((x, i) => x && t.indexOf(x) !== i); return k ? t.map((x, i) => x === k ? i : -1).filter(i => i >= 0) : null; };   // the heaps that match
  const after = (S, i) => { for (let k = 1; k <= S.piles.length; k++) { const j = (i + k) % S.piles.length; if (S.piles[j].length) return j; } return i; };
  const OUT = 3000, GAP = 500, now = () => performance.now(), shut = (S, i) => S.lock[i] > now();
  const whose = S => { for (let k = 0; k < S.piles.length; k++) { const j = (S.turn + k) % S.piles.length; if (S.piles[j].length && !shut(S, j)) return j; } return -1; };   // whose flip it is now: nobody's, if all who have cards are out
  CardStage.run({
    players: [2, 4], id: 'snap', title: 'Snap', about: 'Take turns flipping cards. When two heroes match, hit SNAP first to grab their piles! No match? You’re out for 3 seconds.',
    options: [{ k: 'size', label: 'Deck', values: [['24', '24 cards'], ['48', '48 cards']], def: '24' }, { k: 'kinds', label: 'Heroes', values: [['4', '4 • Fast'], ['6', '6'], ['8', '8 • Tricky']], def: '4' }],
    seats: (o, two, people) => two ? people || 2 : 2,
    make(o, n) { const k = mix(A.kinds.slice()).slice(0, +o.kinds), deck = mix(Array.from({ length: +o.size }, (_, i) => k[i % k.length])), each = deck.length / n; return { piles: Array.from({ length: n }, (_, i) => deck.slice(i * each, (i + 1) * each)), up: Array.from({ length: n }, () => []), won: Array(n).fill(0), turn: rnd(n), lock: Array(n).fill(0), id: Array(n).fill(0), at: -1e9, freed: 0, flip: 0, claim: null, last: null, n: 0 }; },
    view: S => ({ left: S.piles.map(p => p.length), top: S.up.map(u => top(u) || null), won: S.won, turn: whose(S), lock: S.lock.map((t, i) => [S.id[i], Math.max(0, Math.ceil(t - now()))]), freed: S.freed, by: S.by, flip: S.flip, last: S.last, n: S.n }),
    act(S, i, a) {
      if (a.t === 'flip') { const gone = now() - S.at; if (S.claim || whose(S) !== i || gone < GAP || (match(S) && gone < 3000)) return false; S.at = now(); S.up[i].push(S.piles[i].pop()); S.by = i; S.flip++; S.turn = after(S, i); S.last = null; return true; }
      if (a.t === 'snap') {
        if (a.flip !== S.flip || shut(S, i)) return false; const ms = Math.max(0, Math.min(60000, +a.ms || 0));
        if (!match(S)) { S.lock[i] = now() + OUT; S.id[i]++; S.last = { oops: i }; S.n++; return true; }
        if (S.claim) { if (S.claim.i === i) return false; if (ms < S.claim.ms) S.claim = { i, ms }; S.claim.both = true; return true; }
        S.claim = { i, ms }; return true;
      }
      if (a.t === 'win' && i < 0 && S.claim) { const w = S.claim.i, heaps = match(S); let c = 0; for (const h of heaps) { c += S.up[h].length; S.up[h] = []; } S.last = { snap: w, count: c, both: !!S.claim.both }; S.won[w] += c; S.claim = null; S.flip++; S.n++; return true; }
      if (a.t === 'free' && i < 0) { S.lock = S.lock.map(t => t > now() + 40 ? t : 0); S.freed++; return true; }
      if (a.t === 'end' && i < 0) { S.done = true; return true; } return false;
    },
    sys: S => S.claim ? { key: 'w' + S.flip, in: 260, a: { t: 'win' } } : S.piles.every(p => !p.length) && !S.done ? { key: 'e' + S.flip, in: match(S) ? 7000 : 2200, a: { t: 'end' } } : S.lock.some(Boolean) ? (t => ({ key: 'l' + t, in: Math.max(0, t - now()) + 10, a: { t: 'free' } }))(Math.min(...S.lock.filter(Boolean))) : null,
    over: S => S.done ? { win: best(S.won), text: 'Cards won: ' + S.won.slice().sort((a, b) => b - a).join(' to '), wait: 300 } : null,
    bot(S, i, level) {
      if (S.claim || shut(S, i)) return null; if (match(S)) { const [a, b] = [[2000, 1400], [1150, 800], [600, 500]][level], ms = Math.round(a + Math.random() * b); return { key: 's' + S.flip, in: ms, a: { t: 'snap', flip: S.flip, ms } }; }
      return whose(S) === i ? { key: 'f' + S.flip, in: S.lock.some((t, k) => shut(S, k)) ? 800 : 1300, a: { t: 'flip' } } : null;
    },
    draw: SnapPress.draw,
  }, SnapPress.design);
})();

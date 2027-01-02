// Memory Pairs. Only an exposed card's key may leave the hosting tablet.
(function () {
  'use strict';
  const { run, best } = TGTable, A = TGArt;
  const rnd = n => Math.floor(Math.random() * n);
  function mix(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  run({
    players: [2, 4], id: 'memory-pairs', title: 'Memory Pairs', bg: '#541338',
    about: 'Flip two cards. Find a pair and take another turn!',
    sounds: PaperSound.sounds,
    options: [
      { k: 'size', label: 'Cards', values: [['4','8'], ['6','12'], ['10','20'], ['15','30']], def: '4' },
      { k: 'mode', label: 'How to play', values: [['turns','Take turns'], ['together','Find them all']], def: 'turns' },
      { k: 'peek', label: 'Peek at the start?', values: [['1','Quick look'], ['0','No peek']], def: '1' },
      { k: 'solo', label: 'Computer players', values: [['1','1'], ['2','2'], ['3','3']], def: '1', only: linked => !linked },
      { k: 'friends', label: 'Computer players', values: [['0','None'], ['1','1'], ['2','2']], def: '0', only: linked => linked }
    ],
    alone: o => o.mode === 'together',
    seats(o, linked, people) {
      const humans = linked ? people || 2 : 1;
      if (o.mode === 'together') return humans;
      return Math.min(4, humans + (linked ? +o.friends || 0 : +o.solo || 1));
    },
    make(o, n) { const k = mix(A.kinds.slice()).slice(0, +o.size); return { cards: mix(k.concat(k)).map(x => ({ k: x, by: -1 })), open: [], turn: o.mode === 'together' ? -1 : rnd(n), won: Array(n).fill(0), peek: o.peek === '1', seen: {}, tries: 0, n: 0, mode: o.mode, last: null }; },
    view: S => ({ cards: S.cards.map((c, i) => ({ k: S.peek || c.by >= 0 || S.open.includes(i) ? c.k : null, by: c.by })), open: S.open, turn: S.turn, won: S.won, peek: S.peek, tries: S.tries, n: S.n, mode: S.mode, last: S.last }),
    act(S, i, a) {
      if (i < 0) { if (a.t === 'hide') { S.peek = false; if (S.open.length === 2) { S.open = []; if (S.mode === 'turns') S.turn = (S.turn + 1) % S.won.length; } S.n++; return true; } return false; }
      const c = S.cards[a.i]; if (a.t !== 'flip' || !c || S.peek || c.by >= 0 || S.open.length > 1 || S.open.includes(a.i) || (S.turn >= 0 && S.turn !== i)) return false;
      S.open.push(a.i); S.n++; S.last = null; S.seen[a.i] = S.n;
      if (S.open.length === 2) { S.tries++; const [x, y] = S.open.map(j => S.cards[j]); if (x.k === y.k) { x.by = y.by = i; S.won[i]++; S.last = { by: i, cards: S.open.slice(), k: x.k }; S.open = []; } } return true;
    },
    sys: S => S.peek ? { key: 'peek', in: 1800 + S.cards.length * 220, a: { t: 'hide' } } : S.open.length === 2 ? { key: 'h' + S.n, in: 1500, a: { t: 'hide' } } : null,
    over(S) { if (S.cards.some(c => c.by < 0)) return null; const t = 'All ' + S.cards.length / 2 + ' pairs in ' + S.tries + ' tries.'; return S.mode === 'together' ? { win: 'all', text: t, show: S.last.k } : { win: best(S.won), text: 'Pairs: ' + S.won.slice().sort((a, b) => b - a).join(' to ') }; },
    bot(S, i, level) {
      if (S.peek || S.turn !== i || S.open.length > 1) return null; const free = S.cards.map((c, j) => j).filter(j => S.cards[j].by < 0 && !S.open.includes(j)), keep = [.3, .6, .94][level], knows = j => S.seen[j] && Math.random() < keep; let pick;
      if (S.open.length) { const k = S.cards[S.open[0]].k; pick = free.find(j => S.cards[j].k === k && knows(j)); } else { const m = free.filter(knows); pick = m.find(j => m.some(x => x !== j && S.cards[x].k === S.cards[j].k)); }
      if (pick === undefined) { const fresh = free.filter(j => !S.seen[j]); pick = (fresh.length ? fresh : free)[rnd((fresh.length ? fresh : free).length)]; } return { key: 'b' + S.n, in: S.open.length ? 1000 : 1200, a: { t: 'flip', i: pick } };
    },
    score: v => v.won,
    draw: PaperStage.draw
  });
  PaperStage.install();
  PaperSound.install();
})();

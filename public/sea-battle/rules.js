// Sea Battle rules. A linked match has exactly one local fleet per tablet.
// All public state can be rebuilt from the first turn and a list of resolved shots.
(function () {
  'use strict';
  const sizes = { small: [6, [3, 2, 2]], medium: [8, [4, 3, 3, 2]], big: [10, [5, 4, 3, 3, 2]] };
  const names = { 5: 'ferry', 4: 'sailing ship', 3: 'fishing boat', 2: 'tugboat' };
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const cells = s => Array.from({ length: s.len }, (_, k) => [s.x + (s.up ? 0 : k), s.y + (s.up ? k : 0)]);
  const number = (x, y, n) => y * n + x;
  const square = (p, n) => [p % n, Math.floor(p / n)];
  const valid = (p, n) => Number.isInteger(p) && p >= 0 && p < n;
  const inside = (s, n) => valid(s.x, n) && valid(s.y, n) && (s.up ? s.y : s.x) + s.len <= n;
  const keys = s => cells(s).map(c => c.join());
  const clear = (s, fleet) => {
    const occupied = new Set(fleet.filter(b => b.id !== s.id).flatMap(keys));
    return !keys(s).some(k => occupied.has(k));
  };
  function fleet(size, lens) {
    const boats = [];
    lens.forEach((len, id) => {
      for (;;) {
        const s = { id, len, up: Math.random() < .5, x: rnd(size), y: rnd(size), hits: 0 };
        if (inside(s, size) && clear(s, boats)) { boats.push(s); break; }
      }
    });
    return boats;
  }
  function make(o, local = null) {
    const [size, lens] = sizes[o.size];
    return { size, lens, more: o.more === '1', stage: 'place', ready: [false, false], first: -1, turn: -1,
      ships: [0, 1].map(i => local === null || i === local ? fleet(size, lens) : null),
      shots: [{}, {}], index: [{}, {}], wrecks: [[], []], log: [], pending: null, n: 0, last: null };
  }
  function start(S, first) {
    S.stage = 'fire';
    S.first = S.turn = first;
    S.n = 1;
  }
  function place(S, i, a) {
    if (S.ready[i]) {
      if (a.t !== 'wait') return false;
      S.ready[i] = false;
      return true;
    }
    if (a.t === 'ready') {
      S.ready[i] = true;
      if (S.ready.every(Boolean)) start(S, rnd(2));
      return true;
    }
    const f = S.ships[i];
    if (!f) return false;
    if (a.t === 'mix') { S.ships[i] = fleet(S.size, S.lens); return true; }
    if (!valid(a.id, f.length)) return false;
    const s = f[a.id];
    if (a.t === 'move') {
      const b = { ...s, x: a.x, y: a.y };
      if (!inside(b, S.size) || !clear(b, f)) return false;
      Object.assign(s, b);
      return true;
    }
    if (a.t !== 'turn') return false;
    // As before, turn in place or as close to it as the boat fits.
    let best = null, distance = 4;
    for (let y = 0; y < S.size; y++) for (let x = 0; x < S.size; x++) {
      const b = { ...s, up: !s.up, x, y };
      const d = Math.hypot(x - s.x, y - s.y);
      if (d < distance && inside(b, S.size) && clear(b, f)) { best = b; distance = d; }
    }
    if (!best) return false;
    Object.assign(s, best);
    return true;
  }
  function over(S) {
    const lost = S.wrecks.findIndex(a => a.length === S.lens.length);
    return lost < 0 ? null : { win: 1 - lost, text: 'Every boat is found.', wait: 2600 };
  }
  function view(S, me) {
    const them = 1 - me;
    return { size: S.size, lens: S.lens, stage: S.stage, ready: S.ready, turn: S.turn, last: S.last,
      n: S.n, mine: S.ships[me], atMe: S.shots[me], atThem: S.shots[them], theirs: S.wrecks[them],
      left: S.wrecks.map(list => S.lens.map((_, id) => list.some(b => b.id === id))) };
  }
  function canFire(S, i, p) {
    return S.stage === 'fire' && S.turn === i && valid(i, 2) && valid(p, S.size * S.size) &&
      S.shots[1 - i][square(p, S.size).join()] === undefined;
  }

  // Answer exactly one shot. 0 = water, 1 = hit. Only on the final hit of a
  // ship may its id and the log indices of its earlier hits leave this device.
  // Never send a ship, orientation, seed, or the id of a partially hit boat.
  function answer(S, defender, p) {
    if (!S.ships[defender] || !canFire(S, 1 - defender, p)) return null;
    const target = square(p, S.size).join();
    const boat = S.ships[defender].find(s => keys(s).includes(target));
    if (!boat) return [0];
    const earlier = keys(boat).filter(k => k !== target).map(k => S.index[defender][k]);
    return earlier.includes(undefined) ? [1] : [boat.id + 2, ...earlier.sort((a, b) => a - b)];
  }
  function wreck(S, defender, p, reply) {
    const id = reply[0] - 2, len = S.lens[id];
    if (!valid(id, S.lens.length) || reply.length !== len || S.wrecks[defender].some(s => s.id === id)) return;
    const positions = [p];
    for (const i of reply.slice(1)) {
      if (!valid(i, S.log.length)) return;
      const k = square(S.log[i][0], S.size).join();
      if (S.index[defender][k] !== i || S.shots[defender][k] !== 1) return;
      positions.push(S.log[i][0]);
    }
    positions.sort((a, b) => a - b);
    const [x, y] = square(positions[0], S.size);
    const boat = { id, x, y, len, up: positions[1] - positions[0] === S.size, hits: len };
    if (inside(boat, S.size) && cells(boat).every(([a, b], i) => number(a, b, S.size) === positions[i])) return boat;
  }
  function resolve(S, p, reply) {
    if (!canFire(S, S.turn, p) || !Array.isArray(reply) || !valid(reply[0], S.lens.length + 2)) return false;
    const by = S.turn, defender = 1 - by, [x, y] = square(p, S.size), k = x + ',' + y;
    const hit = reply[0] !== 0, sunk = reply[0] >= 2 ? wreck(S, defender, p, reply) : null;
    if (reply[0] >= 2 ? !sunk : reply.length !== 1) return false;
    S.index[defender][k] = S.log.length;
    S.log.push([p, ...reply]);
    S.shots[defender][k] = hit ? 1 : 0;
    if (sunk) {
      S.wrecks[defender].push(sunk);
      for (const cell of keys(sunk)) S.shots[defender][cell] = 2;
    }
    if (hit && S.ships[defender]) {
      const b = S.ships[defender].find(s => keys(s).includes(k));
      if (b) b.hits++;
    }
    S.pending = null;
    S.n++;
    S.last = { by, x, y, hit, sunk: sunk ? names[sunk.len] : '' };
    if (!hit || !S.more) S.turn = defender;
    if (over(S)) S.turn = -1;
    return true;
  }
  function accept(S, sequence, reply) {
    return S.pending !== null && S.n === sequence && S.turn === 0 && resolve(S, S.pending, reply);
  }
  function act(S, i, a) {
    if (!valid(i, 2) || !a) return false;
    if (S.stage === 'place') return place(S, i, a);
    if (a.t !== 'fire' || S.pending !== null || !valid(a.x, S.size) || !valid(a.y, S.size)) return false;
    const p = number(a.x, a.y, S.size);
    if (!canFire(S, i, p)) return false;
    if (S.ships[1 - i]) return resolve(S, p, answer(S, 1 - i, p));
    S.pending = p;
    return true;
  }

  // Only the public record crosses the link. On reconnect a shot in flight
  // is answered again against the same local fleet, without counting it twice.
  function record(S) {
    return { ready: S.ready.slice(), first: S.first, log: S.log.map(a => a.slice()), pending: S.pending };
  }
  function replay(opts, record) {
    const S = make(opts, -1);
    if (!record || !Array.isArray(record.log) || record.log.length > S.size ** 2 * 2 ||
        !Array.isArray(record.ready) || record.ready.length !== 2) return null;
    S.ready = record.ready.map(Boolean);
    if (S.ready.every(Boolean)) {
      if (!valid(record.first, 2)) return null;
      start(S, record.first);
    }
    for (const a of record.log) if (!Array.isArray(a) || !resolve(S, a[0], a.slice(1))) return null;
    if (record.pending !== null) {
      if (!canFire(S, 0, record.pending)) return null;
      S.pending = record.pending;
    }
    return S;
  }

  // Only needed for an explicit "carry on without" or a lost local tab.
  // Find a legal stand-in for the absent fleet using *public hits only*.
  // A normal rejoin keeps the exact original ships. A returning player after
  // a stand-in keeps every placement still compatible with the shot history.
  function restore(S, seat, original) {
    const { size, lens } = S, shots = S.shots[seat], results = Object.entries(shots);
    const afloat = results.filter(([, h]) => h === 1).map(([k]) => k);
    const fixed = S.wrecks[seat].map(b => ({ ...b }));
    const fixedIds = new Set(fixed.map(s => s.id));
    const remaining = lens.map((_, i) => i).filter(id => !fixedIds.has(id));
    const permitted = b => {
      if (!inside(b, size)) return false;
      let hits = 0;
      for (const k of keys(b)) {
        if (shots[k] === 1) hits++;
        else if (shots[k] !== undefined) return false;
      }
      b.hits = hits;
      return hits < b.len;
    };
    const validOld = Array.isArray(original) && original.length === lens.length && original.every((s, i) =>
      s && s.id === i && s.len === lens[i] && typeof s.up === 'boolean' && inside(s, size)) && original.every(s => clear(s, original));
    const reuse = validOld && remaining.map(id => ({ ...original[id] }));
    const byId = boats => [...fixed, ...boats].sort((a, b) => a.id - b.id);
    if (reuse && reuse.every(permitted) && reuse.reduce((n, b) => n + b.hits, 0) === afloat.length) return byId(reuse);
    if (!results.length) return fleet(size, lens);

    const candidates = [];
    for (const id of remaining) {
      const choices = [];
      for (const up of [false, true]) for (let y = 0; y < size; ++y) for (let x = 0; x < size; ++x) {
        const b = { id, len: lens[id], up, x, y };
        if (permitted(b)) choices.push({ b, places: keys(b), rank: randRank(b) });
      }
      function randRank(b) {
        const old = validOld && original[id];
        return old && old.x === b.x && old.y === b.y && old.up === b.up ? -1 : Math.random();
      }
      candidates[id] = choices.sort((a, b) => a.rank - b.rank);
    }
    function fit(ids, needed, occupied, placed) {
      if (ids.length === 0) return needed.length ? null : byId(placed);
      if (needed.length > ids.reduce((n, i) => n + lens[i] - 1, 0)) return null;
      const options = (needed.length ? ids : [ids[0]]).flatMap(id => candidates[id]).filter(q =>
        (!needed.length || q.places.includes(needed[0])) && !q.places.some(k => occupied.has(k)));
      for (const q of options) {
        const next = new Set([...occupied, ...q.places]);
        const ok = fit(ids.filter(i => i !== q.b.id), needed.filter(k => !next.has(k)), next, placed.concat(q.b));
        if (ok) return ok;
      }
      return null;
    }
    return fit(remaining, afloat, new Set(), []);
  }
  // Same timing, adjacent-hit search and long-run preference as the original.
  // The captain only sees its own shots and the lengths that have not sunk.
  function bot(S, i, level) {
    if (S.stage === 'place') return S.ready[i] ? null : { key: 'r', in: 600, a: { t: 'ready' } };
    if (S.turn !== i || S.pending !== null) return null;
    const n = S.size, t = 1 - i, seen = S.shots[t], free = [];
    const at = (x, y) => !valid(x, n) || !valid(y, n) ? -1 : seen[x + ',' + y];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(x, y) === undefined) free.push([x, y]);
    const hot = Object.keys(seen).filter(k => seen[k] === 1).map(k => k.split(',').map(Number));
    let aim;
    if (level > 0 || Math.random() < .5) {
      const near = hot.flatMap(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([a, b]) => ({ c: [x + a, y + b], line: at(x - a, y - b) === 1 }))).filter(q => at(...q.c) === undefined);
      const best = near.filter(q => q.line);
      if (near.length) aim = pick(best.length ? best : near).c;
    }
    if (!aim) {
      let from = free;
      if (level === 2) {
        const len = Math.max(...S.lens.filter((_, id) => !S.wrecks[t].some(b => b.id === id)));
        const run = Array.from({ length: len }, (_, j) => j);
        const fit = ([x, y]) => run.reduce((c, k) => c +
          run.every(j => at(x - k + j, y) === undefined) + run.every(j => at(x, y - k + j) === undefined), 0);
        const weights = free.map(fit), m = Math.max(...weights);
        from = free.filter((_, j) => weights[j] >= m * .8);
      }
      aim = pick(from);
    }
    return { key: 'f' + S.n, in: 1700, a: { t: 'fire', x: aim[0], y: aim[1] } };
  }
  const rules = { make, view, act, bot, over, cells, clear, inside, record, replay, restore, answer, accept, canFire, sizes };
  if (typeof module !== 'undefined') module.exports = rules;
  else window.SeaRules = rules;
})();

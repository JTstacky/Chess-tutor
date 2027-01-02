// Position-only choreography. A deliberate move retains one button through
// the trip. A shuffle destroys the old row and uses an anonymous paper prop.
(function () {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const riffleMs = 640;
  const cards = fan => Array.from(fan.children);
  const cancel = b => b.getAnimations().forEach(a => a.cancel());

  function travel(fan, op, ms, position, owner) {
    const row = cards(fan), lifted = row[op.from];
    const before = new Map(row.map(b => [b, owner ? b.getBoundingClientRect() : { x: b.offsetLeft, y: b.offsetTop }]));
    row.forEach(cancel);
    lifted.classList.remove('moving');
    lifted.style.transform = '';
    fan.insertBefore(lifted, row[op.to + (op.to > op.from ? 1 : 0)] || null);
    position();
    if (reduced.matches) return;
    const box = owner && fan.getBoundingClientRect();
    for (const b of row) {
      const was = before.get(b), up = b === lifted;
      const dx = was.x - b.offsetLeft - (owner ? box.x : 0);
      const dy = was.y - b.offsetTop - (owner ? box.y : 0);
      if (!up && Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      const frames = [{ transform: `translate(${dx}px,${dy}px)` }];
      if (up && !owner) {
        // Hold above the source briefly, then cross the row and settle.
        frames.push(
          { transform: `translate(${dx * .97}px,${dy - 14}px) scale(1.07) rotate(-4deg)`, offset: .19 },
          { transform: `translate(${dx * .5}px,${dy * .5 - 24}px) scale(1.09) rotate(-5deg)`, offset: .5 },
          { transform: `translate(${dx * .04}px,${dy * .04 - 12}px) scale(1.05)`, offset: .83 });
      }
      frames.push({ transform: 'none' });
      if (up) for (const frame of frames) frame.zIndex = 40;
      b.animate(frames, { duration: ms, easing: owner ? 'ease-out' : 'ease-in-out' });
    }
  }

  function packets(fan, ms) {
    const cover = TGTable.el('div', { className: 'packets' }, fan.parentElement);
    cover.setAttribute('aria-hidden', 'true');
    const w = parseFloat(fan.style.getPropertyValue('--w'));
    cover.style.setProperty('--w', w + 'px');
    const rects = cards(fan).map(b => [b.offsetLeft, b.offsetTop, b.style.getPropertyValue('--angle')]);
    const cx = (fan.clientWidth - w) / 2, cy = (fan.clientHeight - w * 1.4) / 2;
    // The covers close into two packets. Nothing here reads a face, a random
    // value, a deck permutation, or even an index in the shuffled hand.
    fan.style.opacity = '0';
    rects.forEach(([x, y, angle], j) => {
      const c = TGTable.el('div', { className: 'card', innerHTML: TGArt.back() }, cover);
      c.style.left = x + 'px';
      c.style.top = y + 'px';
      const side = j % 2 ? 1 : -1, dx = cx - x, dy = cy - y;
      const half = Math.min(cx + 6, w * .63);
      const home = `rotate(${angle || '0deg'})`;
      c.animate([{ transform: home },
        { transform: `translate(${dx + side * half}px,${dy - j}px) rotate(${side * 11}deg)`, offset: .27 },
        { transform: `translate(${dx + side * half * .79}px,${dy - 12}px) rotate(${side * -7}deg)`, offset: .32 + j * .012 },
        { transform: `translate(${dx + side * 4}px,${dy - j * .56}px) rotate(${side * 2}deg)`, offset: .52 + j * .013 },
        { transform: `translate(${dx}px,${dy}px)`, offset: .745 },
        { transform: home }], { duration: ms, easing: 'ease-in-out' });
    });
  }
  function uncover(fan) {
    fan.parentElement.querySelector('.packets')?.remove();
    fan.style.opacity = '';
  }

  // Only a local hand can supply a matching slot. From across the table the
  // cards rise from the fan as a whole, never from a private hand index.
  function origins(fans, me, old, v) {
    if (!old || v.resume || old.deal !== v.deal) return [];
    const by = v.last.by, fan = fans[by], group = fan.getBoundingClientRect();
    const width = fan.firstElementChild?.offsetWidth || 70;
    const opening = v.stage === 'pairs';
    const own = by === me ? old.hand.flatMap((k, i) => k === v.last.kind ? [i] : []) : [];
    return [-1, 1].map((sign, i) => {
      const b = !opening && i === 1 ? fans[old.from]?.children[old.lift] : fan.children[own[i]];
      if (b) return b.getBoundingClientRect();
      return { x: group.x + group.width / 2 - width / 2 + (opening ? sign * width * .42 : 0),
        y: group.y + group.height / 2 - width * .7, width, height: width * 1.4 };
    });
  }
  function showPair(table, v, name, docks, start, skip) {
    const { el } = TGTable, art = TGArt.face(v.last.kind);
    const text = name + ' paired ' + TGArt.name(v.last.kind) + '!';
    const veil = el('button', { className: 'pair-show', ariaLabel: text + ' Tap to skip.', onclick: skip }, table);
    const shade = el('span', { className: 'shade' }, veil);
    const title = el('strong', { textContent: text }, veil);
    const row = el('span', { className: 'twins' }, veil);
    const cards = docks.map(() => el('span', { className: 'card', innerHTML: art }, row));
    const prompt = el('span', { className: 'skip', textContent: 'Tap to skip' }, veil);
    const { rise, hold, land } = MaidRules.timing(v.stage);
    const duration = rise + hold + land, up = rise / duration, down = (rise + hold) / duration;
    const opts = { duration, delay: Math.min(0, v.showMs - duration), fill: 'both' };
    // Lay out at full size, then shrink into the starting and ending slots.
    // On reconnect seek into the host's reveal instead of restarting it.
    if (!reduced.matches) {
      const rest = cards.map(c => c.getBoundingClientRect());
      const targets = docks.map(d => d.getBoundingClientRect());
      for (let i = 0; i < 2; i++) {
        const r = rest[i], sign = i ? 1 : -1;
        const at = (b, a) => {
          const x = b.x - r.x + (b.width - r.width) / 2;
          const y = b.y - r.y + (b.height - r.height) / 2;
          return `translate(${x}px,${y}px) rotate(${a}deg) scale(${Math.min(1,b.width/r.width)})`;
        };
        const centre = 'translate(0px,0px) rotate(0deg) scale(1)';
        cards[i].animate([
          { transform: start[i] ? at(start[i], sign * 8) : centre, easing: 'cubic-bezier(.16,.68,.24,1)' },
          { transform: centre, offset: up },
          { transform: centre, offset: down, easing: 'ease-in' },
          { transform: `translate(${-sign * 41}%,-3%) rotate(${sign * 7}deg) scale(.87)`,
            offset: down + (1 - down) * .38, easing: 'cubic-bezier(.24,.46,.29,1)' },
          { transform: at(targets[i], sign * 5) },
        ], opts);
      }
      for (const node of [shade, title, prompt]) node.animate([
        { opacity: 0 }, { opacity: 1, offset: up * .9 }, { opacity: 1, offset: down },
        { opacity: 0, offset: down + (1 - down) * .85 },
      ], opts);
    }
    return veil;
  }

  window.MaidMotion = function (fans, me, paint, position) {
    let ownerTimer, pending = false, playing = false, watchTimer;
    const queue = [];
    function release() {
      if (!ownerTimer && !pending) uncover(fans[me]);
    }
    function shuffle() {
      clearTimeout(ownerTimer);
      uncover(fans[me]);
      pending = true;
      MaidSound.riffle();
      const ms = reduced.matches ? 1 : riffleMs;
      packets(fans[me], ms);
      ownerTimer = setTimeout(() => { ownerTimer = null; release(); }, ms);
    }
    function acknowledge() {
      paint(me);
      pending = false;
      release();
    }
    function move(op) {
      TGTable.SND.card();
      travel(fans[me], op, 145, () => position(me), true);
    }
    function watch(i, ops) {
      queue.push(...ops);
      if (playing || !queue.length) return;
      const op = queue.shift(), fan = fans[i];
      // Keep one-slot bluffs quick. Give the eye more time across a long
      // row, but catch up when multiple gestures arrive in one packet.
      const duration = op.t === 'move' ? Math.min(660, 410 + 30 * Math.abs(op.to - op.from)) : riffleMs;
      const ms = reduced.matches ? 1 : Math.max(105, duration / (1 + queue.length * .7));
      playing = true;
      if (op.t === 'mix') {
        MaidSound.riffle();
        packets(fan, ms);
        paint(i);
      } else {
        TGTable.SND.card();
        travel(fan, op, ms, () => position(i), false);
      }
      watchTimer = setTimeout(() => {
        uncover(fan);
        playing = false;
        watch(i, []);
      }, ms);
    }
    function stop() {
      clearTimeout(ownerTimer);
      clearTimeout(watchTimer);
      ownerTimer = null;
      pending = playing = false;
      queue.length = 0;
      for (const fan of fans) {
        uncover(fan);
        cards(fan).forEach(cancel);
      }
    }
    // A legal pick takes priority over any motion still in flight. A slow
    // observer may even receive the lift together with queued gestures.
    function settle(i) {
      if (!playing && !pending && !ownerTimer) return;
      const waiting = queue.length;
      stop();
      if (waiting) paint(i);
    }
    return { move, shuffle, acknowledge, watch, settle, stop, showPair,
      origins: (old, v) => origins(fans, me, old, v), busy: () => pending || !!ownerTimer };
  };
})();

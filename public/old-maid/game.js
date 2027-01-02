// Old Maid. TGTable owns the seats and timers. Keep the layout mounted so a
// shuffle, clock update or drag never replays the last pair.
(function () {
  'use strict';
  const { el, SND } = TGTable, A = TGArt;
  const div = (to, className) => el('div', { className }, to);
  let ui;
  function board(ctx) {
    const { root, me, send } = ctx;
    let seats = ctx.seats;
    const table = div(root, 'om'), rivals = div(table, 'rivals'), strip = div(table, 'strip');
    const last = div(strip, 'last'), info = div(strip, 'info'), clock = div(info, 'clock');
    const docks = [div(last, 'dock'), div(last, 'dock')];
    let pile = null, reveal;
    const message = div(info, 'message'), title = div(message, 'headline'), sub = div(message, 'detail');
    const actions = div(strip, 'actions'), hand = div(table, 'palm');
    const mix = el('button', { textContent: 'Mix', className: 'mix' }, actions);
    const done = el('button', { textContent: 'Done', className: 'done' }, actions);
    mix.insertAdjacentHTML('afterbegin', BayLook.icon('mix'));
    done.insertAdjacentHTML('afterbegin', BayLook.icon('tick'));
    info.setAttribute('role', 'status');
    clock.setAttribute('role', 'timer');
    const fans = [], labels = [];
    for (let j = 1; j < seats.length; j++) {
      const i = (me + j) % seats.length;
      const other = div(rivals, 'other');
      labels[i] = div(other, 'player');
      fans[i] = div(other, 'spread');
    }
    fans[me] = div(hand, 'spread');
    let v, deadline, tickDeadline, timer, selected = -1, drag, hint, closing, offline = false;
    const motion = MaidMotion(fans, me, paint, position);
    let seen = 0, sent = 0, shuffleAt = 0, previousSize = '';
    const left = () => Math.max(0, Math.ceil(Math.min(6000, deadline - Date.now(), tickDeadline - performance.now())));
    const active = () => v.phase === 'mix' && !closing && !offline && left() > 0;
    const canMove = () => active() && v.from === me && v.hand.length > 1;
    const emit = a => send({ ...a, deal: v.deal, n: v.n });
    function action(a) {
      if (!active() || me !== v.from) return;
      if (a.t === 'move') motion.move(a);
      if (a.t === 'mix') {
        shuffleAt = sent + 1;
        motion.shuffle();
      }
      cancelDrag();
      const seq = sent;
      if (a.t === 'done') closing = true;
      else sent++;
      emit({ ...a, seq });
      controls();
    }
    mix.onclick = () => action({ t: 'mix' });
    done.onclick = () => action({ t: 'done' });
    function controls() {
      const mine = v.phase === 'mix' && v.from === me;
      mix.hidden = done.hidden = !mine;
      mix.disabled = !canMove();
      done.disabled = !active();
      if (!active()) cancelDrag();
    }
    function tick() {
      clearTimeout(timer);
      if (!root.isConnected || v.phase !== 'mix') return;
      const ms = left();
      const seconds = String(Math.ceil(ms / 1000));
      if (clock.textContent !== seconds) clock.textContent = seconds;
      clock.style.setProperty('--left', ms / 6000);
      if (ms) timer = setTimeout(tick, (ms - 1) % 1000 + 1);
      else controls();
    }
    function say() {
      const mine = v.from === me, pick = v.turn === me;
      const names = seats.map((s, i) => i === me ? 'you' : s.name);
      let top = '', detail = '';
      if (v.phase === 'show') {
        top = (v.last.by === me ? 'You' : names[v.last.by]) + ' paired ' + A.name(v.last.kind) + '!';
      } else if (v.phase === 'pairs') {
        top = v.busy[me] ? 'Find your pairs' : 'Your pairs are down';
        detail = !v.busy[me] ? 'Waiting for the other players.' :
          selected < 0 ? 'Tap two cards that match.' : 'Find the other ' + A.name(v.hand[selected]) + '.';
      } else if (v.phase === 'mix') {
        top = mine ? v.hand.length === 1 ? 'One card left' : 'Mix your hand' : `${names[v.from]} is mixing`;
        detail = mine ? v.hand.length === 1 ? 'Tap Done when ready.' : 'Drag a card or tap Mix.' :
          pick ? 'You pick next.' : `${names[v.turn]} picks next.`;
      } else if (v.phase === 'pick') {
        top = pick ? v.lift < 0 ? 'Pick a card' : 'Take this one?' : `${names[v.turn]} is picking`;
        detail = pick ? v.lift < 0 ? `Choose from ${names[v.from]}’s hand.` : 'Tap it again to take it.' :
          mine ? 'Your cards are locked.' : `From ${names[v.from]}’s hand.`;
      } else top = 'All pairs found';
      title.textContent = top;
      title.classList.toggle('long', top.length > 20);
      sub.textContent = detail;
      sub.classList.toggle('long', detail.length > 31);
      clock.hidden = v.phase !== 'mix';
      controls();
    }
    function click(i, b) {
      const index = [...fans[i].children].indexOf(b);
      if (i !== me) {
        if (v.phase === 'pick' && v.turn === me && i === v.from && !offline) {
          SND.card();
          emit({ t: 'pick', i: index, rev: v.rev });
        }
      } else if (v.phase === 'pairs') {
        if (selected >= 0 && selected !== index && v.hand[selected] === v.hand[index]) {
          const first = selected;
          selected = -1;
          emit({ t: 'pair', i: first, j: index, down: v.downs[me] });
        } else {
          SND.card();
          selected = selected === index ? -1 : index;
          mark();
          say();
        }
      }
    }
    function card(i, key) {
      const face = i === me;
      const b = el('button', {
        className: 'card', innerHTML: face ? A.face(key) : A.back(),
        disabled: !face && !(v.phase === 'pick' && v.turn === me && i === v.from),
      });
      if (face) {
        b.setAttribute('aria-label', A.name(key));
        b.onpointerdown = e => startDrag(e, b);
        b.onkeydown = e => {
          if (!canMove() || motion.busy() || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
          const from = [...fans[me].children].indexOf(b), to = from + (e.key === 'ArrowLeft' ? -1 : 1);
          if (to < 0 || to >= v.hand.length) return;
          e.preventDefault();
          action({ t: 'move', from, to });
          b.focus({ preventScroll: true });
        };
        b.onpointermove = e => moveDrag(e);
        b.onpointerup = e => drop(e);
        b.onpointercancel = b.onlostpointercapture = e => { if (drag?.id === e.pointerId) cancelDrag(); };
      }
      b.onclick = () => click(i, b);
      return b;
    }
    function paint(i) {
      const fan = fans[i];
      fan.replaceChildren(...Array.from({ length: v.counts[i] }, (_, j) => card(i, i === me ? v.hand[j] : null)));
      position(i);
    }
    function position(i) {
      const fan = fans[i], local = i === me, count = fan.children.length;
      if (!count) return;
      const w = fan.clientWidth, h = fan.clientHeight;
      const big = local && table.classList.contains('big');
      const tall = !local && i === v.from && w < 480 && count > 8 && h >= 130;
      const cols = big || tall ? Math.ceil(count / (big && w < 520 && count >= 10 ? 3 : 2)) : count;
      const rows = Math.ceil(count / cols);
      const available = local ? w / cols - 6 : count > 1 ? w * .55 : w;
      const width = Math.max(1, Math.floor(Math.min((h / rows - (local ? 10 : 19)) / 1.4,
        available, local ? 166 : 110)));
      fan.style.setProperty('--w', width + 'px');
      [...fan.children].forEach((b, j) => {
        const row = Math.floor(j / cols), n = Math.min(count - row * cols, cols);
        const stride = Math.min(width + (local ? 9 : 3), (w - width) / Math.max(1, n - 1));
        const lean = local ? 0 : (j % cols - (n - 1) / 2) / Math.max(1, (n - 1) / 2);
        b.style.setProperty('--angle', lean * 4 + 'deg');
        b.style.left = Math.round((w - width) / 2 + (j % cols - (n - 1) / 2) * stride) + 'px';
        b.style.top = Math.round(h / rows * (row + .5) - width * .7 + lean * lean * 6) + 'px';
        if (!local) b.setAttribute('aria-label', 'Card ' + (j + 1));
      });
    }
    function layout() {
      table.classList.toggle('big', v.hand.length > Math.max(5, Math.floor(root.clientWidth / 110)));
      const split = root.clientHeight > root.clientWidth && root.clientWidth < 740 &&
        seats.length > 2 && v.from >= 0 && v.from !== me;
      table.classList.toggle('split', split);
      fans.forEach((fan, i) => {
        if (i === me) return;
        const group = fan.parentElement;
        group.classList.toggle('featured', i === v.from);
        group.style.flex = Math.max(2, v.counts[i]) + ' 1 0';
        // Reserve a finger-width strip for each legal target in crowded games.
        group.style.minWidth = v.from === i && v.turn === me ?
          Math.min(rivals.clientWidth * .7, 92 + (v.counts[i] - 1) * 47) + 'px' : '0';
      });
    }
    function labelsForSeats() {
      labels.forEach((label, i) => {
        const s = seats[i];
        const words = s.name + (v.counts[i] ? s.bot ? ' · Computer' : '' : ' is safe');
        if (label.textContent !== words) label.textContent = words;
      });
    }
    function mark() {
      fans.forEach((fan, i) => {
        const pick = v.phase === 'pick' && i === v.from && v.turn === me;
        fan.classList.toggle('pick', pick);
        [...fan.children].forEach((b, j) => {
          b.disabled = i !== me && !pick;
          b.classList.toggle('lift', v.from === i && v.lift === j);
          b.classList.toggle('sel', i === me && j === selected);
        });
      });
    }
    function cancelDrag() {
      if (!drag) return;
      const { b, id } = drag;
      drag.target?.classList.remove('target');
      drag = null;
      b.classList.remove('moving');
      b.style.transform = '';
      if (b.hasPointerCapture(id)) b.releasePointerCapture(id);
    }
    function startDrag(e, b) {
      if (!canMove() || drag || !e.isPrimary || e.button !== 0 || motion.busy()) return;
      const cards = [...fans[me].children], from = cards.indexOf(b);
      const box = fans[me].getBoundingClientRect();
      const slots = cards.map(c => ({
        x: box.x + c.offsetLeft + c.offsetWidth / 2,
        y: box.y + c.offsetTop + c.offsetHeight / 2,
      }));
      b.getAnimations().forEach(a => a.cancel());
      drag = { b, from, id: e.pointerId, x: e.clientX, y: e.clientY, slots };
      b.setPointerCapture(e.pointerId);
      b.classList.add('moving');
    }
    function nearest(e) {
      const { slots, from } = drag;
      const x = slots[from].x + e.clientX - drag.x, y = slots[from].y + e.clientY - drag.y;
      const distance = r => Math.hypot(r.x - x, r.y - y);
      return slots.indexOf(slots.reduce((a, b) => distance(a) < distance(b) ? a : b));
    }
    function moveDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!canMove()) return cancelDrag();
      const to = nearest(e);
      drag.target?.classList.remove('target');
      drag.target = to === drag.from ? null : fans[me].children[to];
      drag.target?.classList.add('target');
      drag.b.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y - 12}px) rotate(-4deg) scale(1.04)`;
    }
    function drop(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { from } = drag, to = nearest(e);
      if (canMove() && to !== from) action({ t: 'move', from, to });
      else cancelDrag();
    }
    function reset() {
      motion.stop();
      cancelDrag();
      clearTimeout(hint);
    }
    function update(next) {
      seats = ctx.seats;
      BayLook.scores(ctx.seats, me, next);
      const old = v, size = `${root.clientWidth}/${root.clientHeight}`;
      const landed = old?.phase === 'show' && next.phase !== 'show';
      const turn = !old || next.deal !== old.deal || next.n !== old.n || landed;
      const resume = next.resume && old !== next;
      const sync = turn || resume || size !== previousSize;
      const phase = old?.phase !== next.phase;
      const show = next.phase === 'show' && sync;
      const start = show && turn ? motion.origins(old, next) : [];
      previousSize = size;
      v = next;
      labelsForSeats();
      if (sync) {
        reset();
        if (turn || resume) offline = closing = false;
        // A slow observer may see a gesture before the turn-opening packet.
        // A reconnect instead begins at the authoritative snapshot.
        seen = turn && old && !resume && v.from !== me ? 0 : v.ops.length;
        sent = v.ops.length;
        shuffleAt = 0;
        if (turn && (!old || old.downs[me] !== v.downs[me] || v.stage !== 'pairs')) selected = -1;
        layout();
        fans.forEach((_, i) => paint(i));
        if (v.phase === 'pairs' && v.busy[me]) hint = setTimeout(() => {
          [...fans[me].children].forEach((b, i) => b.classList.toggle('hint', v.hand.indexOf(v.hand[i]) !== v.hand.lastIndexOf(v.hand[i])));
        }, 6000);
      }
      if (sync) {
        reveal?.remove();
        reveal = null;
        // Keep the last public pair, even through an unmatched draw. An
        // older host has only the last action, so retain its visible pair.
        const key = v.pile !== undefined ? v.pile : v.last?.got ? v.last.kind : pile;
        if (key !== pile) {
          pile = key;
          for (const dock of docks) {
            dock.replaceChildren();
            if (key) el('div', { className: 'card', innerHTML: A.face(key) }, dock);
          }
          last.setAttribute('aria-label', key ? 'Last pair: ' + A.name(key) : '');
        }
        if (show) {
          const name = v.last.by === me ? 'You' : seats[v.last.by].name;
          const n = v.n, deal = v.deal;
          reveal = motion.showPair(table, v, name, docks, start, () => {
            if (!offline && v.phase === 'show' && v.n === n && v.deal === deal) emit({ t: 'skip' });
          });
          if (old && turn && !resume) SND.good();
        } else if (old && turn && !landed && v.last) {
          if (v.last.got) SND.good();
          else MaidSound.flip();
        }
      }
      if (v.phase === 'mix') {
        const end = Date.now() + v.ms, ticks = performance.now() + v.ms;
        deadline = turn ? end : Math.min(deadline, end);
        tickDeadline = turn ? ticks : Math.min(tickDeadline, ticks);
        tick();
      } else clearTimeout(timer);
      if (phase && old && v.phase === 'pick' && v.turn === me) SND.turn();
      if (v.from === me && !sync) {
        if (v.phase === 'pick' && (sent > v.ops.length || shuffleAt)) {
          // An optimistic drag reached the host too late. Restore this hand only.
          motion.stop();
          paint(me);
          sent = v.ops.length;
          shuffleAt = 0;
        } else if (shuffleAt && v.ops.length >= shuffleAt) {
          motion.acknowledge();
          shuffleAt = 0;
        } else if (!shuffleAt && sent < v.ops.length) {
          paint(me);
          sent = v.ops.length;
        }
      }
      if (v.ops.length > seen) {
        if (v.from !== me) {
          if (v.lift >= 0) paint(v.from);
          else motion.watch(v.from, v.ops.slice(seen));
        }
        seen = v.ops.length;
      }
      if (sync || phase || old?.lift !== v.lift) {
        if (v.lift >= 0) motion.settle(v.from);
        mark();
        say();
      }
    }
    function lost() { offline = true; cancelDrag(); controls(); }
    window.addEventListener('maid-offline', lost);
    return { root, update, close() { reset(); clearTimeout(timer); window.removeEventListener('maid-offline', lost); } };
  }

  runMaid({
    ...MaidRules, sounds: MaidSound.sounds, players: [2, 4], id: 'old-maid', title: 'Old Maid',
    bg: 'linear-gradient(#197674,#12545d)',
    about: 'Put down your pairs. Mix your hand before a friend picks. Who will be left with the Old Maid?',
    options: [
      { k: 'size', label: 'How many cards?', values: [['6', 'A few'], ['9', 'Some'], ['12', 'Lots']], def: '9' },
      { k: 'friends', label: 'Who plays?', values: [['0', 'Just us'], ['1', '+ 1 computer'], ['2', '+ 2 computers']], def: '0', only: two => two },
      { k: 'solo', label: 'Who plays?', values: [['1', '1 computer'], ['2', '2 computers']], def: '1', only: two => !two },
    ],
    alone: () => true,
    seats: (o, two, people) => two ? Math.min(4, (people || 2) + +o.friends) : 1 + +o.solo,
    draw(ctx, v) {
      for (const s of ctx.seats) {
        if (s.bot && !s.stand) {
          const name = ({ owl: 'Pip', frog: 'Sunny', mouse: 'Kit' })[s.pal] || s.name;
          s.name = ctx.seats.some(other => other !== s && other.name === name) ? name + ' CPU' : name;
        }
      }
      if (ui?.root !== ctx.root) { ui?.close(); ui = board(ctx); }
      ui.update(v);
    },
  });
  BayLook.install();
})();

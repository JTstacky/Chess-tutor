// The chart is a persistent surface. A shot changes its square and the order
// flag, not the two boards, so an incoming frame cannot restart a broadside.
(function () {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  function el(tag, cls, parent, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  }
  const div = (cls, parent, text) => el('div', cls, parent, text);
  function art(name, parent, cls = name) {
    const i = el('img', cls, parent);
    i.alt = '';
    i.draggable = false;
    i.src = 'ink/' + name + '.webp';
    return i;
  }
  function button(parent, cls, label, action, sound = 'tap') {
    const b = el('button', 'plank ' + cls, parent);
    el('span', '', b, label);
    b.onclick = () => {
      if (sound) SeaSound.play(sound);
      action();
    };
    return b;
  }
  function outline(parent) {
    for (const corner of ['nw', 'ne', 'sw', 'se']) art('corner', parent, 'corner ' + corner);
  }
  const drawings = {
    back: '<path d="M28 5 13 13 2 20 14 26 28 35 22 24H45V16H22Z" fill="#ffd478"/><path d="M4 20H39L19 23 26 32Z" fill="#c77936"/><path d="m8 19 16-10-6 8Z" fill="#fff3c4"/>',
    horn: '<path d="M3 15H10L23 5V35L10 26H3Z" fill="#f5b64f" stroke="#ffdf8b" stroke-width="2"/><path d="M5 17V21L13 20 21 11V8L11 16Z" fill="#fff6c7"/>',
    muted: '<path d="M30 13 43 27M43 13 30 27" fill="none" stroke="#fff2c4" stroke-width="4"/>',
    sound: '<path d="M30 12Q38 20 30 28M36 6Q51 20 36 34" fill="none" stroke="#fff2c4" stroke-width="4"/>',
    check: '<path d="M4 21 18 35 44 5 37 3 17 23 10 16Z" fill="#052133"/>',
    swap: '<path d="M3 11H12Q17 11 22 20T35 29H42M34 21 43 29 34 37M3 30H11Q16 30 18 25M26 15Q29 10 36 10H42M34 3 43 10 34 17" stroke="currentColor" stroke-width="4" fill="none"/>',
    sail: '<path d="M3 29H44L37 36H11ZM22 3V25H5Q17 17 22 3ZM26 2 43 25H26Z" fill="currentColor"/>',
    turn: '<path d="M8 25A15 15 0 1 0 13 8L6 16M5 6 6 17 17 15" fill="none" stroke="currentColor" stroke-width="4"/>',
    slide: '<path d="M3 20H43M12 11 3 20 12 29M34 11 43 20 34 29" stroke="currentColor" stroke-width="4" fill="none"/>'
  };
  function sign(name) {
    const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    d.setAttribute('viewBox', '0 0 47 40');
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = (name === 'muted' || name === 'sound' ? drawings.horn : '') + drawings[name];
    return d;
  }
  const main = $('#main'), orders = $('#orders'), mute = $('#mute');
  const soundButton = () => {
    const quiet = SeaSound.muted();
    mute.replaceChildren(sign(quiet ? 'muted' : 'sound'));
    mute.setAttribute('aria-pressed', String(quiet));
    mute.setAttribute('aria-label', quiet ? 'Turn sound on' : 'Mute sound');
  };
  $('.back').append(sign('back'), el('span', '', null, 'Teng Games'));
  mute.onclick = () => { SeaSound.toggle(); soundButton(); };
  soundButton();

  function flag(parent, seat, name = seat.name) {
    const who = el('span', 'name' + (name.length > 11 ? ' long' : ''), parent);
    who.style.setProperty('--flag', seat.colour);
    el('i', 'swallow', who);
    el('span', 'letters', who, name);
    return who;
  }
  function duel(parent, state) {
    const names = div('duel', parent);
    const [a, b] = state.seats;
    flag(names, a || { name: state.opponent, colour: '#8ed6f5' });
    el('b', '', names, 'VS');
    flag(names, b || { name: state.opponent, colour: state.linked ? '#8ed6f5' : '#b6a5f2' });
  }
  function painting(parent) {
    const frame = div('plate', parent), print = div('print', frame);
    for (const name of ['sky', 'kraken', 'flagship', 'foam']) art(name, print);
    for (let i = 0; i < 4; i++) el('i', 'glimmer', print).style.setProperty('--i', i);
    const title = el('h1', 'title', print);
    art('masthead', title).alt = 'Sea Battle';
    outline(frame);
    return print;
  }
  function heading(parent, text) {
    const h = el('h2', 'legend', parent);
    el('span', '', h, text);
    return h;
  }
  const choices = [
    ['size', 'Sea size', [['small', 'Small', '3 ships'], ['medium', 'Medium', '4 ships'], ['big', 'Big', '5 ships']]],
    ['more', 'After a hit', [['1', 'Go again'], ['0', 'Swap turns']]],
    ['level', 'Computer', [['0', 'Easy'], ['1', 'Medium'], ['2', 'Clever']]]
  ];
  function lobby(state) {
    const key = state.host ? 'host' : 'guest';
    let root = $('.lobby', main);
    if (!root || root.dataset.role !== key) {
      root = div('lobby');
      root.dataset.role = key;
      painting(root);
      div('settings', root);
      main.replaceChildren(root);
    }
    orders.replaceChildren();
    duel(orders, state);
    const panel = $('.settings', root), me = state.seats[state.seat];
    panel.replaceChildren();
    div('intro', panel, 'Hide your ships. Sink their fleet!');
    heading(panel, 'Your colour');
    const row = div('colours', panel);
    const colours = SeaRoom.colours.slice();
    if (!colours.includes(me.colour)) colours[0] = me.colour;
    colours.forEach((c, i) => {
      const swatch = el('button', 'colour', row);
      swatch.setAttribute('aria-label', i === 0 && c !== SeaRoom.colours[0] ? 'Saved colour' :
        ['Amber', 'Sky blue', 'Green', 'Coral', 'Lilac', 'Pink', 'Sea glass', 'Yellow'][i]);
      swatch.style.setProperty('--flag', c);
      swatch.setAttribute('aria-pressed', String(c === me.colour));
      el('i', 'swallow', swatch);
      if (c === me.colour) swatch.append(sign('check'));
      swatch.onclick = () => { SeaSound.play('tap'); room.choose('colour', c); };
    });
    for (const [key, label, values] of choices) {
      if (key === 'level' && state.linked) continue;
      heading(panel, label);
      const row = div('opts ' + key, panel);
      for (const [value, text, info] of values) {
        const on = state.opts[key] === value;
        const b = button(row, on ? 'amber on' : '', text, () => room.choose(key, value));
        if (info) el('small', '', b, info);
        b.disabled = !state.host;
        b.setAttribute('aria-pressed', String(on));
      }
    }
    let action = 'Play';
    if (state.linked) {
      let note = state.host ? (state.ready ? state.opponent + ' is ready' : 'Waiting for ' + state.opponent) :
        (state.ready ? 'Waiting for ' + state.opponent : state.opponent + ' picks the rules');
      if (state.incompatible) note = 'Use the same Sea Battle version on both devices.';
      if (state.late) note = 'You can join the next game.';
      div('link-note', panel, note);
      action = state.host ? 'Start' : (state.ready ? 'Cancel ready' : 'I’m ready!');
    }
    const go = button(panel, 'go amber', action, () => room.play(), 'ready');
    go.prepend(sign('sail'));
    go.disabled = state.linked && (!state.up || state.late || (state.host && !state.ready));
  }

  const styles = { 3: ['marlin', 'brassjack', 'cinder'], 4: ['corsair', 'marlin', 'tempest', 'brassjack'],
    5: ['empress', 'corsair', 'marlin', 'tempest', 'brassjack'] };
  let scene = '', shown = -1, finale, bell, drag, orderTimer, previousOrder = '';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function ordersFor(label, kind, colour) {
    const key = [label, kind, colour].join('|');
    if (key === previousOrder && $('.banner', orders)) return;
    previousOrder = key;
    const banner = div('banner ' + kind);
    const icon = kind === 'wait' ? 'wait' : kind === 'prepare' ? 'corsair' : 'cannon';
    art(icon, banner, 'device');
    const caption = el('strong', '', banner, label);
    if (colour) caption.style.color = colour;
    if (kind === 'mine') art('aim', banner, 'sight');
    orders.replaceChildren(banner);
    caption.dataset.label = label;
    fitBanner();
  }
  function fitBanner() {
    const caption = $('.banner strong', orders);
    if (!caption) return;
    caption.style.fontSize = '';
    caption.textContent = caption.dataset.label;
    const room = caption.clientWidth;
    if (!room || caption.scrollWidth <= room) return;
    const limit = parseFloat(getComputedStyle(caption).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize);
    caption.style.fontSize = Math.max(1.8, limit * .96 * room / caption.scrollWidth) + 'rem';
    if (caption.scrollWidth > caption.clientWidth + 1 && caption.closest('.wait')) {
      caption.textContent = 'Their turn';
      caption.style.fontSize = '3.6rem';
    }
  }
  addEventListener('resize', fitBanner);
  document.fonts?.ready.then(fitBanner);
  function board(parent, n, cls) {
    const wrap = div('map ' + cls, parent);
    const sea = div('sea', wrap);
    sea.style.setProperty('--n', n);
    const grid = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    grid.setAttribute('viewBox', '0 0 ' + (n * 100) + ' ' + (n * 100));
    grid.setAttribute('class', 'grid');
    grid.setAttribute('aria-hidden', 'true');
    let d = '', diamonds = '';
    for (let j = 1; j < n; j++) {
      d += 'M0 ' + j * 100 + 'H' + n * 100 + 'M' + j * 100 + ' 0V' + n * 100;
      for (let k = 1; k < n; k++) diamonds += 'M' + k * 100 + ' ' + (j * 100 - 4.6) + 'l4.6 4.6-4.6 4.6-4.6-4.6Z';
    }
    grid.innerHTML = '<path d="' + d + '" fill="none" stroke="#032f45" stroke-width="5"/>' +
      '<path d="' + d + '" fill="none" stroke="#9edbd2" stroke-width="2.6"/>' +
      '<path d="' + diamonds + '" fill="#e6f9da"/>';
    sea.append(grid);
    outline(wrap);
    return sea;
  }
  function locate(node, x, y) {
    node.style.left = 'calc(var(--cell) * ' + x + ')';
    node.style.top = 'calc(var(--cell) * ' + y + ')';
  }
  function fleet(sea, v, ships, latest) {
    const held = drag && drag.sea === sea;
    for (const boat of ships) {
      const name = styles[v.lens.length][boat.id];
      let slot = $('.boat[data-id="' + boat.id + '"]', sea);
      if (!slot) {
        slot = div('boat', sea);
        slot.dataset.id = boat.id;
        slot.style.setProperty('--len', boat.len);
        art(name, slot, 'vessel');
      }
      if (held && drag.node === slot) continue;
      const sunk = boat.hits >= boat.len;
      slot.setAttribute('aria-label', name + (sunk ? ' sunk' : ', ' + boat.len + ' squares'));
      slot.classList.toggle('wreck', sunk);
      slot.classList.toggle('up', boat.up);
      locate(slot, boat.x, boat.y);
      if (latest?.sunk && SeaRules.cells(boat).some(([x, y]) => x === latest.x && y === latest.y)) {
        slot.classList.add('found');
      }
    }
  }
  function animateShot(sea, mark, shot) {
    if (reduced.matches) return;
    const splash = !shot.hit;
    // The ball flies from one chart to the other. Its origin is always the
    // edge of the firing chart and is independent of actual ship locations.
    const deck = $('#desk'), from = $(sea.closest('.enemy') ? '.home' : '.enemy', main);
    const src = from.getBoundingClientRect(), dest = mark.getBoundingClientRect();
    const r = deck.getBoundingClientRect();
    const sx = (sea.closest('.enemy') ? src.left : src.right) - r.left;
    const sy = src.top + src.height * .4 - r.top;
    const dx = dest.left + dest.width / 2 - r.left - sx;
    const dy = dest.top + dest.height / 2 - r.top - sy;
    const ball = div('roundshot', deck);
    ball.style.left = sx + 'px';
    ball.style.top = sy + 'px';
    ball.animate([
      { transform: 'translate(0,0) scale(.6)' },
      { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 56) + 'px) scale(1.4)' },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.85)' }
    ], { duration: 192, easing: 'ease-in' }).onfinish = () => ball.remove();
    const effect = div('effect ' + (splash ? 'spray' : 'burst'), sea);
    if (shot.y === 0) effect.classList.add('high');
    locate(effect, shot.x, shot.y);
    art(splash ? 'splash' : 'hit', effect, 'impact');
    const count = splash ? 10 : 13;
    for (let i = 0; i < count; i++) {
      const particle = el('i', '', effect);
      const angle = i * Math.PI * 2 / count;
      particle.style.cssText = '--dx:' + (Math.cos(angle) * (600 + i % 3 * 190)) + '%;--dy:' +
        (Math.sin(angle) * 490 - 430) + '%;--delay:' + i % 4 * .02 + 's;--angle:' + i * 43 + 'deg';
    }
    setTimeout(() => effect.remove(), 1260);
    if (shot.hit) {
      sea.parentElement.animate([
        { transform: 'translate(0,0)' }, { transform: 'translate(-4px,3px)' },
        { transform: 'translate(3px,-2px)' }, { transform: 'translate(-1px,1px)' },
        { transform: 'translate(0,0)' }
      ], { duration: 255, delay: 174, easing: 'ease-out' });
    }
    mark.classList.add('new');
  }
  function fireMap(sea, v, ships, shots, last, fresh) {
    fleet(sea, v, ships, fresh && last);
    const now = last && [last.x, last.y].join();
    $('.latest', sea)?.classList.remove('latest');
    for (const [key, h] of Object.entries(shots)) {
      const [x, y] = key.split(',').map(Number);
      let mark = sea.marks[key];
      if (!mark) {
        mark = sea.marks[key] = div('shot', sea);
        locate(mark, x, y);
        mark.setAttribute('aria-hidden', 'true');
      }
      if (mark.kind !== h) {
        mark.kind = h;
        mark.className = 'shot ' + ['miss', 'hit', 'hit sunk'][h];
        mark.replaceChildren();
        art(['miss', 'hit', 'wreck'][h], mark, 'mark');
        const square = sea.cells?.[y * v.size + x];
        if (square) {
          square.disabled = true;
          square.setAttribute('aria-label', square.getAttribute('aria-label').split(',')[0] + ', ' + ['miss', 'hit', 'sunk'][h]);
        }
      }
      if (key === now) {
        mark.classList.add('latest');
        if (fresh) animateShot(sea, mark, last);
      }
    }
  }
  function label(parent, state, seat, own) {
    const v = state.view, line = div('map-label', parent);
    flag(line, state.seats[seat]);
    el('span', 'whose', line, own ? 'Your sea' : 'Target');
    const list = div('fleet', line);
    const lost = v.left[seat];
    list.dataset.count = v.lens.length;
    v.lens.forEach((len, id) => {
      const miniature = div('model' + (lost[id] ? ' gone' : ''), list);
      const model = ['empress', 'corsair', 'marlin', 'tempest', 'brassjack', 'cinder'].indexOf(styles[v.lens.length][id]);
      miniature.style.setProperty('--frame', model * 20 + '%');
      miniature.setAttribute('aria-label', len + ' squares' + (lost[id] ? ', sunk' : ''));
    });
    const remaining = lost.filter(sunk => !sunk).length;
    el('span', 'remain', line, remaining + ' left');
    list.setAttribute('aria-label', remaining + ' of ' + v.lens.length + ' ships left');
    return line;
  }
  function hold(sea) {
    sea.onpointerdown = e => {
      const v = room.state().view;
      if (drag || v.ready[room.state().seat] || e.button !== 0 || !e.isPrimary) return;
      const r = sea.getBoundingClientRect(), side = r.width / v.size;
      const x = (e.clientX - r.left) / side, y = (e.clientY - r.top) / side;
      const b = v.mine.find(q => SeaRules.cells(q).some(([i, j]) => Math.floor(x) === i && Math.floor(y) === j));
      if (!b) return;
      sea.setPointerCapture(e.pointerId);
      const node = $('.boat[data-id="' + b.id + '"]', sea);
      const origin = { x: b.x, y: b.y }, ghost = div('ghost', sea);
      ghost.style.width = 'calc(var(--cell) * ' + (b.up ? 1 : b.len) + ')';
      ghost.style.height = 'calc(var(--cell) * ' + (b.up ? b.len : 1) + ')';
      locate(ghost, b.x, b.y);
      const data = drag = { sea, node, id: e.pointerId };
      let moved = false, to = origin, legal = true;
      node.classList.add('held');
      SeaSound.play('tap');
      sea.onpointermove = m => {
        if (m.pointerId !== data.id) return;
        const dx = (m.clientX - e.clientX) / side, dy = (m.clientY - e.clientY) / side;
        if (Math.hypot(dx, dy) > .35) moved = true;
        if (!moved) return;
        const px = origin.x + dx, py = origin.y + dy;
        // Normalise negative zero at the top and left edges.
        to = { x: Math.round(px) + 0, y: Math.round(py) + 0 };
        const dest = { ...b, ...to };
        legal = SeaRules.inside(dest, v.size) && SeaRules.clear(dest, v.mine);
        locate(node, px, py);
        locate(ghost, to.x, to.y);
        ghost.classList.toggle('bad', !legal);
      };
      function release(event) {
        if (drag !== data || event.pointerId !== data.id) return;
        drag = null;
        sea.onpointermove = sea.onpointerup = sea.onpointercancel = sea.onlostpointercapture = null;
        node.classList.remove('held');
        ghost.remove();
        locate(node, origin.x, origin.y);
        if (event.type !== 'pointerup' || !legal) return;
        const ok = room.act(moved ? { t: 'move', id: b.id, ...to } : { t: 'turn', id: b.id });
        SeaSound.play(ok ? 'move' : 'tap');
      }
      sea.onpointerup = sea.onpointercancel = sea.onlostpointercapture = release;
    };
  }
  function placement(state, fresh) {
    const v = state.view, set = v.ready[state.seat];
    ordersFor(set ? 'Fleet hidden' : 'Hide your ships', set ? 'wait' : 'prepare');
    if (fresh) {
      const root = div('sb placement'), left = div('zone large', root);
      const sea = board(left, v.size, 'harbour');
      sea.setAttribute('aria-label', 'Your sea. Slide a ship to move it or tap to turn it.');
      hold(sea);
      div('guides', root);
      main.replaceChildren(root);
    }
    const sea = $('.sea', main), tools = $('.guides', main);
    $('.map-label', main)?.remove();
    $('.zone', main).prepend(label(null, state, state.seat, true));
    sea.classList.toggle('movable', !set);
    fleet(sea, v, v.mine);
    if (tools.dataset.set === String(set)) return;
    tools.dataset.set = String(set);
    tools.replaceChildren();
    const lookout = div('lookout', tools);
    art('sky', lookout);
    art('kraken', lookout);
    art('foam', lookout);
    outline(lookout);
    if (set) {
      heading(tools, 'Fleet hidden');
      div('hint', tools, 'Waiting for ' + state.opponent + ' to hide their ships…');
      button(tools, 'change', 'Move ships', () => room.act({ t: 'wait' }));
    } else {
      for (const [symbol, words] of [['slide', 'Drag to move'], ['turn', 'Tap to turn']]) {
        const line = div('lesson', tools);
        line.append(sign(symbol), el('span', '', null, words));
      }
      div('hint', tools, 'Only you can see your fleet.');
      const row = div('actions', tools);
      button(row, 'mixb', 'Mix', () => room.act({ t: 'mix' }), 'mix').prepend(sign('swap'));
      button(row, 'go red', 'Ready!', () => room.act({ t: 'ready' }), 'ready').prepend(sign('sail'));
    }
  }
  function aim(sea, v) {
    sea.cells = [];
    const layer = div('squares', sea);
    for (let p = 0; p < v.size ** 2; p++) {
      const b = el('button', 'square', layer);
      const x = p % v.size, y = Math.floor(p / v.size);
      b.setAttribute('aria-label', 'Fire at ' + String.fromCharCode(65 + x) + (y + 1));
      b.onclick = () => {
        if (sea.classList.contains('on') && room.act({ t: 'fire', x, y })) {
          if (room.state().locked) sea.classList.remove('on');
        }
      };
      sea.cells.push(b);
    }
  }

  function report(state, fresh) {
    const v = state.view, last = v.last, mine = v.turn === state.seat;
    const byMe = last && last.by === state.seat;
    const symbol = !last ? (mine ? 'aim' : 'wait') : last.sunk ? 'wreck' : last.hit ? 'hit' : 'splash';
    const call = !last ? (mine ? 'Take aim!' : 'Stand by') : last.sunk ? 'Sunk!' : last.hit ? 'Hit!' : 'Miss!';
    const caption = !last ? (mine ? 'Tap their sea' : state.opponent + ' goes first') :
      (byMe ? (mine ? 'Go again!' : 'Your shot') : state.opponent + '’s shot');
    const box = $('.report', main);
    const key = [v.n, symbol, caption].join();
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.replaceChildren();
    const flash = div('result ' + symbol + (fresh && last ? ' incoming' : ''), box);
    art(symbol, flash, 'result-ink');
    const words = div('message', flash);
    el('b', '', words, call);
    el('span', '', words, caption);
    const spy = div('spy', box);
    art('kraken', spy);
    if (last && fresh) {
      SeaSound.play(last.sunk ? 'sink' : last.hit ? 'hit' : 'miss');
    }
    clearTimeout(bell);
    if (mine && (!last || !byMe)) bell = setTimeout(() => SeaSound.play('turn'), last ? 720 : 120);
    $('#notice').textContent = caption + '. ' + call;
  }
  function firing(state, fresh) {
    const v = state.view, me = state.seat, them = 1 - me, my = v.turn === me;
    const newShot = shown >= 0 && v.n > shown;
    if (fresh) {
      const root = div('sb firing'), left = div('zone large', root), right = div('side', root);
      const target = board(left, v.size, 'enemy');
      target.marks = {};
      target.setAttribute('role', 'group');
      target.setAttribute('aria-label', state.opponent + '’s sea');
      aim(target, v);
      div('report', right);
      const home = div('zone small', right);
      const own = board(home, v.size, 'home');
      own.marks = {};
      own.setAttribute('aria-label', 'Your sea');
      main.replaceChildren(root);
    }
    const target = $('.enemy .sea', main), own = $('.home .sea', main);
    const on = my && !state.locked && (!state.linked || state.up || state.seats[them].bot);
    target.classList.toggle('on', !!on);
    target.parentNode.classList.toggle('lit', my);
    own.parentNode.classList.toggle('defend', v.turn === them);
    $('.squares', target).inert = !on;
    const order = () => {
      if (state.over) ordersFor('Fleet sunk!', 'prepare');
      else if (my) ordersFor('Your turn', 'mine');
      else ordersFor(state.opponent.length > 12 ? 'Their turn' : state.opponent + '’s turn', 'wait', state.seats[them].colour);
    };
    clearTimeout(orderTimer);
    // Kick the firing cannon back before handing the flag to the other captain.
    const gun = newShot && v.last?.by === me && !reduced.matches && $('.banner.mine .device', orders);
    if (gun) {
      gun.animate([
        { transform: 'translateX(0)' }, { transform: 'translateX(-13%) rotate(-8deg)', offset: .21 },
        { transform: 'translateX(3%) rotate(3deg)', offset: .62 }, { transform: 'translateX(0)' }
      ], { duration: 410, easing: 'ease-out' });
      const flash = div('broadside', gun.parentElement);
      setTimeout(() => flash.remove(), 230);
      if (!my) orderTimer = setTimeout(order, 192);
    }
    if (!gun || my) order();
    for (const node of main.querySelectorAll('.map-label')) node.remove();
    $('.large', main).prepend(label(null, state, them, false));
    $('.small', main).prepend(label(null, state, me, true));
    fireMap(target, v, v.theirs, v.atThem, v.last?.by === me && v.last, newShot);
    fireMap(own, v, v.mine, v.atMe, v.last?.by === them && v.last, newShot);
    report(state, newShot);
  }
  function finish(state) {
    const won = state.seat === state.over.win;
    const winner = state.seats[state.over.win];
    clearTimeout(bell);
    if (!$('.over', main)) {
      const root = div('over ' + (won ? 'victory' : 'defeat'));
      const stage = div('parade', root);
      art('sky', stage);
      art('kraken', stage);
      if (won) {
        const sparks = div('salute', stage);
        for (let i = 0; i < 3; i++) {
          const star = div('firework', sparks);
          for (let k = 0; k < 19; k++) {
            const ray = el('i', '', star);
            ray.style.setProperty('--angle', k * 137.51 + 'deg');
            ray.style.setProperty('--reach', (4.6 + (k * 11 % 8) * .5) + 'rem');
          }
        }
      }
      art('flagship', stage);
      art('empress', stage, 'escort far');
      art('brassjack', stage, 'escort near');
      art('foam', stage);
      if (won) art('bunting', stage);
      const dock = div('prize', root);
      if (won) art('medal', dock);
      el('h2', '', dock, won ? 'Victory!' : 'Good game!');
      flag(dock, winner, winner.name + ' wins!');
      const score = div('tally', dock);
      state.seats.forEach((s, i) => {
        const row = div('total', score);
        flag(row, s);
        el('strong', '', row, state.wins[i]);
      });
      div('repeat', dock);
      outline(dock);
      main.replaceChildren(root);
      orders.replaceChildren();
      art('masthead', orders, 'seal');
      SeaSound.play(won ? 'win' : 'loss');
    }
    const box = $('.repeat', main);
    box.replaceChildren();
    const waiting = state.again[state.seat];
    const action = button(box, 'go amber', waiting ? 'Waiting…' : 'Play again', room.rematch);
    action.disabled = waiting || (state.linked && !state.up);
    if (state.host) button(box, 'quiet', 'Change how to play', room.lobby);
    if (state.again[1 - state.seat] && !waiting) div('request', box, state.opponent + ' wants to play again.');
  }
  function lost(state) {
    $('.lost')?.remove();
    if (!state.waiting || state.over) return;
    const shade = div('lost', $('#desk'));
    const note = div('rescue', shade);
    outline(note);
    art('wait', note);
    el('h2', '', note, 'Link lost');
    div('hint', note, 'Waiting for ' + state.opponent + '’s device…');
    if (state.host) button(note, 'go amber', 'Carry on with computer', room.carryOn);
  }
  function draw(state) {
    const key = state.round + '/' + (state.view?.stage || 'lobby');
    const fresh = key !== scene;
    if (fresh) {
      clearTimeout(finale);
      clearTimeout(bell);
      clearTimeout(orderTimer);
      finale = null;
      scene = key;
      drag = null;
      shown = -1;
    }
    if (state.stage !== 'play') lobby(state);
    else if (state.view.stage === 'place') placement(state, fresh);
    else if (state.over && $('.over', main)) finish(state);
    else {
      firing(state, fresh);
      if (state.over && !finale) {
        finale = setTimeout(() => {
          const current = room.state();
          if (current.over && current.round === state.round) finish(current);
        }, reduced.matches ? 500 : state.over.wait);
      }
    }
    shown = state.view?.n ?? -1;
    lost(state);
  }
  const room = SeaRoom.open(draw);
})();

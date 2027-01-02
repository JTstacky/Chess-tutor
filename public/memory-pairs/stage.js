// Only the stage changes. The table owns link messages, actual seats,
// buttons and their handlers, ready state, saves and the end of the game.
(() => {
  'use strict';
  const { el, SND } = TGTable, { word } = Paper, A = TGArt;
  const $ = (selector, root = document) => root.querySelector(selector);
  const GRID = { 4:[4,2], 6:[4,3], 10:[5,4], 15:[6,5] };
  const COLOURS = ['#ffba43','#66d9ed','#9de36a','#ff96ba'];
  const title = word('Memory Pairs', true);
  const icons = {
    back: 'M2 16L16 3 17 11 30 10 29 21 16 20 16 29Z',
    sound: 'M2 12L8 11 16 4 16 28 8 21 2 21ZM20 10Q28 16 20 22L18 19Q22 16 18 13ZM25 5Q38 16 25 27L22 24Q33 16 22 8Z',
    muted: 'M2 12L8 11 16 4 16 28 8 21 2 21ZM19 12L22 10 25 13 29 9 31 12 28 16 31 20 29 23 25 19 21 23 19 20 22 16Z',
    tick: 'M1 15L7 11 13 18 27 3 31 8 13 29Z'
  };
  const sign = key => `<svg viewBox="0 0 32 32" class="sign" aria-hidden="true"><path fill="currentColor" d="${icons[key]}"/></svg>`;
  const me = () => window.TGOffline?.playing?.()?.name || 'You';
  function colour(i, from) {
    if (from != null && window.TGLan?.colour) return TGLan.colour(from);
    return COLOURS[i];
  }
  // A guest can be in slot 3 even when slots 1 or 2 are empty. Respect
  // the room's colour and give computers only the remaining colours.
  function coloursFor(seats) {
    const ids = seats.map((s,i) => i === 0 ? 'h' : s.from == null ? null : String(s.from));
    const spare = ['1','2','3'].filter(id => !ids.includes(id));
    return ids.map((id,i) => colour(i, id ?? spare.shift()));
  }
  let board;

  function scoreboard(ctx, view) {
    const head = $('#seats'), { seats, me } = ctx;
    head.dataset.count = seats.length;
    const tags = head.querySelectorAll('.seat');
    seats.forEach((s,i) => {
      const d = tags[i];
      if (!d) return;
      const mark = view.won[i], mine = i === me;
      d.style.setProperty('--player',board.colours[i]);
      d.classList.toggle('mine',mine);
      const name = $('span',d);
      name.textContent = s.name;
      name.title = s.name;
      const label = s.name + (mine ? ' (you)' : '') + ', ' + mark + (mark === 1 ? ' pair' : ' pairs');
      d.setAttribute('aria-label',label + (d.classList.contains('on') ? ', playing' : ''));
      const score = $('em',d) || el('em', {}, d);
      score.textContent = mark;
      if (board.scores[i] !== undefined && board.scores[i] !== mark) score.classList.add('score-up');
    });
    if (!$('.marquee',head) && seats.length <= 2) {
      const brand = el('div',{className:'marquee',innerHTML:title,ariaLabel:'Memory Pairs'});
      head.insertBefore(brand,head.children[seats.length === 2 ? 1 : 0]);
    }
    board.scores = view.won.slice();
  }

  function deal(ctx, view) {
    const grid = el('div',{className:'mp', role:'group', ariaLabel:'Memory cards'});
    ctx.root.replaceChildren(grid);
    const cells = view.cards.map((_,i) => {
      const b = el('button',{className:'card', innerHTML:'<span class="in">' + A.back() + '</span>'},grid);
      b.style.setProperty('--deal', Math.min(320,i * (view.cards.length > 12 ? 10 : 27)) + 'ms');
      b.onclick = () => {
        if (b.getAttribute('aria-disabled') !== 'true') ctx.send({ t:'flip', i });
      };
      return b;
    });
    return {grid,cells,scores:[],n:view.n,turn:view.turn,visible:''};
  }

  function size() {
    const {grid,cells} = board, count = cells.length;
    const W = grid.clientWidth, H = grid.clientHeight;
    let [cols,rows] = GRID[count / 2];
    if (H > W) [cols,rows] = [rows,cols];
    const ratio = count === 30 ? 1.01 : count === 20 ? 1.07 : 1.12;
    const gap = Math.max(4, Math.floor(Math.min(17, W / cols * .085, H / rows * .085)));
    const margin = W > H ? Math.min(W * .08, H * .14) : 5;
    const w = Math.floor(Math.min((W - margin * 2 - gap * (cols-1))/cols,
      (H - Math.min(18,H*.04) - gap * (rows-1))/rows/ratio));
    grid.style.setProperty('--w',w+'px');
    grid.style.setProperty('--h',Math.floor(w * ratio)+'px');
    grid.style.setProperty('--gap',gap+'px');
    grid.style.gridTemplateColumns = `repeat(${cols},${w}px)`;
  }

  function cue(ctx,v,done) {
    const myTurn = v.turn < 0 || ctx.me === v.turn;
    const who = i => i === ctx.me ? 'You' : ctx.seats[i].name;
    const picked = v.open.length, last = v.last;
    let message;
    if (done) message = 'Every pair is awake!';
    else if (v.peek) message = 'Remember where they are!';
    else if (last) message = who(last.by) + ' woke ' + A.name(last.k) + '!' +
      (last.by === v.turn && myTurn ? ' Go again!' : '');
    else if (picked === 2) message = 'Different creatures. Remember those two!';
    else if (!myTurn) message = who(v.turn) + '’s turn';
    else if (picked) message = 'Find the other ' + A.name(v.cards[v.open[0]].k) + '!';
    else message = v.turn < 0 ? 'Find all the pairs!' : 'Your turn. Pick a card!';
    ctx.say(message,myTurn);
    const ribbon = $('.say');
    ribbon.setAttribute('role','status');
    ribbon.style.setProperty('--accent',v.turn < 0 ? '#ffd883' : board.colours[v.turn]);
    if (v.peek) {
      const bar = el('span',{className:'countdown'},ribbon);
      bar.style.animationDuration = ctx.opts?.peek === '1' ? (1800 + v.cards.length * 220)+'ms' : '0s';
    }
  }

  function draw(ctx,v) {
    if (!board || !ctx.root.contains(board.grid) || board.cells.length !== v.cards.length) board = deal(ctx,v);
    const {cells,n,turn} = board;
    board.colours = coloursFor(ctx.seats);
    size();
    scoreboard(ctx,v);
    const visible = v.cards.map(c => c.k ? 1 : 0).join('');
    if (board.visible && visible !== board.visible) SND.card();
    board.visible = visible;
    const canPlay = !v.peek && v.open.length < 2 && (v.turn < 0 || v.turn === ctx.me);
    v.cards.forEach((card,i) => {
      const b = cells[i], seen = !!card.k, matched = card.by >= 0;
      // Only mount a face when the host has exposed it. Keep the old face
      // through the visible half of its return swing, then discard it.
      if (seen && b.dataset.k !== card.k) {
        $('.face',b)?.remove();
        b.firstChild.insertAdjacentHTML('beforeend', A.face(card.k,cells.length < 30));
        b.dataset.k = card.k;
      } else if (!seen && b.classList.contains('open')) {
        const key = b.dataset.k;
        setTimeout(() => {
          if (!b.classList.contains('open') && b.dataset.k === key) {
            $('.face',b)?.remove(); delete b.dataset.k;
          }
        }, 460);
      }
      b.classList.toggle('open',seen);
      b.classList.toggle('got',matched);
      if (matched) b.style.setProperty('--own',board.colours[card.by]);
      b.setAttribute('aria-disabled',String(seen || !canPlay));
      b.setAttribute('aria-label','Card ' + (i+1) + (seen ? ', ' + A.name(card.k) : '') +
        (matched ? ', matched by ' + ctx.seats[card.by].name : ''));
    });

    if (v.n !== n) {
      board.n = v.n;
      board.turn = v.turn;
      if (v.last) {
        SND.good();
        for (const j of v.last.cards) cells[j].classList.add('awake');
      } else if (v.open.length === 2) SND.oops();
      if (turn !== v.turn && v.turn === ctx.me) SND.turn();
    }
    if (board.messageAt !== v.n) {
      board.messageAt = v.n;
      const done = v.cards.every(c => c.by >= 0);
      if (done) {
        // Build the curtain call from the same public view on both tablets.
        board.ending = {
          keys:[...new Set([v.last.k, ...v.cards.map(c=>c.k)])].slice(0,3),
          winner:v.mode === 'together' ? 'all' : TGTable.best(v.won),
          seat:ctx.me
        };
      }
      cue(ctx,v,done);
    }
  }

  // The lobby is rebuilt on every settings or ready change. Keep the real
  // options and buttons, and decorate each new instance only once.
  function lobby(box) {
    const [poster, settings] = box.children;
    const h = $('h1',poster), pals = $('.pals',poster);
    // Older runners build the picker even when the game sets A.plain.
    if (pals) {
      pals.previousElementSibling?.remove();
      pals.remove();
    }
    h.ariaLabel = 'Memory Pairs';
    h.innerHTML = word('Memory',true) + word('Pairs',true);
    h.insertAdjacentHTML('beforebegin',`<div aria-hidden="true" class="poster-art">
      <div class="hero flier">${A.puppet('cat')}</div>
      <div class="hero scout">${A.puppet('dog')}</div>
      <div class="hero friend">${A.puppet('bear')}</div></div>`);
    const crowd = $('.crowd',poster), linked = !!crowd;
    const players = linked ? Array.from(crowd.children) : [];
    const ids = linked ? window.TGLan?.mates?.().map(t=>t.seat).filter(k=>k !== 'h') || [] : [];
    if (linked && window.TGLan?.seat?.() && TGLan.seat() !== 'h') ids.push(TGLan.seat());
    ids.sort();
    const rows = Array.from(settings.querySelectorAll('.opts'));
    const guest = rows[0].firstChild.disabled;
    const head = $('#seats');
    delete head.dataset.count;
    if (linked) {
      head.append(crowd);
    } else {
      const local = el('span',{className:'local-name', textContent:me()},head);
      local.style.setProperty('--player',colour(0,'h'));
    }
    players.forEach((tag,i) => {
      tag.style.setProperty('--player',colour(i,i ? ids[i-1] : 'h'));
      if (!i && !guest) tag.textContent = me();
      if (tag.classList.contains('on')) {
        const text = tag.textContent.replace(/^\u2713 /,'');
        tag.innerHTML = sign('tick'); tag.append(text);
      }
    });
    const team = rows[1].lastChild.classList.contains('on');
    if (team) $('p',poster).textContent = linked ?
      'Work together. Find every pair in as few tries as you can!' :
      'Play on your own. Find every pair in as few tries as you can!';
    const cap = Math.max(0, 4 - players.length);
    const computers = rows[3];
    function hideRow(r) {
      if (!r) return;
      r.previousElementSibling.remove();
      r.remove();
    }
    if (team || (linked && !cap)) {
      hideRow(computers); hideRow(rows[4]);
    } else {
      if (linked) {
        const buttons = Array.from(computers.children);
        const chosen = Math.min(cap,buttons.indexOf($('.on',computers)));
        buttons.forEach((button,i) => {
          if (i > cap) button.remove(); else button.classList.toggle('on',i === chosen);
        });
      }
      if (rows[4]) rows[4].previousElementSibling.textContent = 'Computer skill';
    }
    for (const row of rows) {
      if (!row.isConnected) continue;
      row.setAttribute('role','group');
      row.setAttribute('aria-label',row.previousElementSibling.textContent);
      for (const b of row.children) b.setAttribute('aria-pressed',String(b.classList.contains('on')));
    }
    const go = $('.go',settings);
    if (go.classList.contains('done')) {
      const label = go.textContent.replace(/^\u2713 /,'');
      go.innerHTML = sign('tick'); go.append(label);
    }
  }

  function finish(d) {
    const table = $('.table');
    if (!board?.ending || !table) return;
    const {keys,winner,seat} = board.ending;
    const first = !table.dataset.celebrated;
    table.dataset.celebrated = 'yes';
    d.classList.toggle('encore',!first);
    const players = keys.map(k=>'<div class="bow">' + A.puppet(k) + '</div>').join('');
    const win = [].concat(winner).includes(seat);
    const message = winner === 'all' ? 'You did it!' : winner === -1 ? 'A draw!' :
      Array.isArray(winner) ? 'Shared win!' : win ? 'You win!' : 'Curtain call';
    const b = $('b',d);
    if (b.textContent === message || (winner === -1 && b.textContent === 'It’s a draw!')) b.remove();
    const burst = el('div',{className:'finale',role:'heading',ariaLabel:message,innerHTML:
      `<div class="cast-call">${players}</div>${word(message,true)}`});
    burst.setAttribute('aria-level','1');
    d.prepend(burst);
    if (first && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const leaves = el('div',{className:'shower',ariaHidden:'true'},d);
      for (let i=0;i<28;i++) {
        const s = el('i',{},leaves);
        s.style.cssText = `left:${(i*37)%99}%;--fall:${2.7+(i%6)*.34}s;--wait:${i%10*.15}s;--spin:${i%2?1:-1}`;
      }
      setTimeout(()=>leaves.remove(),6200);
    }
  }

  function install() {
    Paper.fibre();
    document.body.insertAdjacentHTML('afterbegin',A.definitions + '<div class="house" aria-hidden="true"></div>');
    const home = $('header a'), mute = $('#mute');
    home.innerHTML = sign('back') + '<span class="long">Games</span>';
    home.ariaLabel = 'Back to Teng Games';
    const icon = () => { mute.innerHTML = sign(mute.getAttribute('aria-pressed') === 'true' ? 'muted' : 'sound'); };
    mute.addEventListener('click',icon);
    icon();
    const main = $('#main'), decorate = () => {
      for (const node of main.querySelectorAll('.lobby:not([data-cut]),.over:not([data-cut])')) {
        node.dataset.cut = '1';
        if (node.classList.contains('lobby')) {
          board = null;
          lobby(node);
        } else finish(node);
      }
    };
    new MutationObserver(decorate).observe(main,{childList:true});
    decorate();
  }
  window.PaperStage = { draw, install };
})();

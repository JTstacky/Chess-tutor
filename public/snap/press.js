// The comic panels know only the exposed cards. Timing starts on the frame
// displayed on this tablet, exactly as in the original reaction game.
(function () {
  'use strict';
  const {cards, cutout, svg, stamp, letters, at, rot, p, l, rep, circle, burst, shine, ink, K,W,Y,P,C,R} = SnapInk;
  const {el, SND, best} = TGTable;
  const screen = '<defs><pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><circle cx="3" cy="3" r="2" fill="#760d45"/></pattern></defs>';
  const word = (text, col=Y) => svg(242,56, at(121,24, Math.min(1.22, 211/(text.length*23)), col===K ? letters(text,K) : stamp(text,col)));
  const logo = () => svg(260,113, rot(-6,130,57,
    p(P,'M-5 59L203 4L186 18L265 23L205 64L231 67L32 105L57 88L-6 96L47 58Z') +
    at(131,54,2.10, stamp('SNAP!',Y)) + p(W,'M13 102L189 83L113 98Z')));
  const home = svg(42,40,l(W,5,'M21 6L5 20L16 33M7 20L38 17')) + logo();
  const slap = svg(320,310, screen + rot(-5,160,155,
    burst(15,160,150,.91,Y,6) + burst(15,160,150,.81,P,4) +
    circle(K,159,164,117,6) + circle('#663269',160,160,109,6) +
    circle(K,158,153,109) + circle('#a0113d',161,148,103) +
    circle(R,160,137,100,5) +
    p('url(#dots)','M64 139Q106 194 177 184Q231 178 259 117Q262 235 164 236Q75 235 64 139Z') +
    p('#ff8059','M71 121Q78 55 150 44Q210 39 234 83Q143 29 71 121Z') +
    p(W,'M75 105Q81 79 120 65L86 93ZM211 208Q232 199 245 168L238 189Z') +
    at(159,138,2.38,stamp('SNAP!',W)) + ink('M72 195L197 177L109 200Z') +
    p(Y,'M84 188L230 174L124 192Z') + shine(234,70,1.34) + shine(85,205,.85)));
  function lobby(root) {
    const title = root.querySelector('h1');
    title.innerHTML = `<div class="cover">${cards.face(cards.kinds[1])}${cards.back()}${cards.face(cards.kinds[0])}</div>` + logo();
    title.setAttribute('aria-label', 'Snap');
    const go = root.querySelector('.go');
    if (go.disabled || go.classList.contains('done')) return;
    const name = root.querySelector('.opts button').disabled ? 'READY' : 'PLAY';
    go.innerHTML = word(name,K);
    go.setAttribute('aria-label', name);
  }
  function finish(end, ctx, v) {
    const w = best(v.won), won = [].concat(w).includes(ctx.me), draw = w === -1;
    const result = draw ? 'DRAW' : won ? 'VICTORY' : 'FINISH';
    const col = won ? Y : C;
    const title = end.querySelector('b');
    const poster = el('div', {className:'finale'});
    poster.innerHTML = `<div class="impact">${blast(lastHero)}</div><div class="verdict">${word(result,col)}</div>`;
    end.prepend(poster);
    const card = el('div', {className:'result'});
    for (const child of [...end.children]) if (child !== poster) card.append(child);
    end.append(card);
    if (draw) title.textContent = 'A dead heat!';
    const again = card.querySelector('.go');
    if (again && !again.disabled) {
      again.setAttribute('aria-label','Play again');
      again.innerHTML = word('REMATCH',K);
    }
  }
  const tilt = i => i%2 ? 5 : -5;
  function blast(i) {
    return svg(450,450,burst(16,225,224,1.2,K) + burst(16,225,224,1.09,Y,6) + burst(12,225,225,.88,P,4)) +
      cutout(i) + svg(450,450,rep(15,j => rot(24*j,225,225, p([Y,W,C][j%3],'M193 75L213 87L194 20Z',3))));
  }
  let lastHero = 0, frame = -1, started = 0, shown = -1, pressed = -1;
  // Who is out for a wrong snap, and until when on this tablet's own clock. The host decides; this only counts it down.
  let outs = [], freed = 0;
  const left = i => outs[i] ? Math.max(0, outs[i].end - performance.now()) : 0;
  function hear(v) {
    outs = (v.lock || []).map(([id,ms],i) => outs[i] && outs[i].id === id ? outs[i] : {id, end: performance.now() + ms});
  }
  function count(root, me) {
    if (!root.isConnected) return;
    let busy = false;
    root.querySelectorAll('.heap,.snap').forEach(x => {
      const i = x.dataset.seat === undefined ? me : +x.dataset.seat, n = Math.ceil(left(i) / 1000), mine = x.classList.contains('snap');
      busy ||= n > 0;
      if (+(x.dataset.out || 0) === n) return;
      x.dataset.out = n;
      x.classList.toggle('out', n > 0);
      if (mine) { x.disabled = n > 0; x.setAttribute('aria-label', n ? `Wrong snap. ${n} to go` : 'Snap!'); if (!n) pressed = -1; }
      x.querySelector('.wait')?.remove();
      if (n) el('b', {className:'wait', textContent:n, ariaHidden:'true'}, x);
    });
    if (busy) requestAnimationFrame(() => count(root, me));
  }
  function press(b, action) {
    b.onpointerdown = e => {
      if (!b.disabled && e.button === 0) action();
    };
    b.onclick = e => { if (e.detail === 0 && !e.pointerType) action(); };
  }
  function heap(ctx,v,i) {
    const isMe = ctx.me === i, ready = isMe && v.turn === i;
    const h = el('section', {className:'heap' + (isMe ? ' mine':'') + (ready?' ready':'')});
    h.dataset.seat = i;
    const paint = CardStage.colour(ctx,i);
    if (paint) h.style.setProperty('--seat',paint);
    h.style.setProperty('--angle', tilt(i)+'deg');
    const top = el('div',{className:'exposed'},h);
    if (v.top[i]) {
      top.innerHTML = cards.face(v.top[i]);
      top.setAttribute('aria-label',cards.name(v.top[i]));
      if (frame !== v.flip && v.by === i && !v.last) top.classList.add('fly');
    } else {
      top.innerHTML = svg(300,414, p('rgba(9,6,25,.74)','M22 4H278L296 23V391L278 410H22L4 391V23Z') +
        l('var(--seat)',4,'M12 75V29L29 12H91M209 12H271L288 29V75M288 339V385L271 402H209M91 402H29L12 385V339') +
        p('#645392','M172 97L68 224L141 212L118 319L238 176L167 187Z'));
      top.classList.add('empty');
    }
    const pile = el('button',{className:'pile', disabled:!ready, ariaLabel:`Turn over a card. ${v.left[i]} left`},h);
    if (v.left[i]) {
      pile.innerHTML = cards.back();
      el('i',{textContent:v.left[i]},pile);
      if (ready) el('strong',{innerHTML:word('FLIP',Y)},pile);
    } else pile.classList.add('spent');
    press(pile, () => ctx.send({t:'flip'}));
    el('div',{className:'owner', textContent:isMe?'Your pile':ctx.seats[i].name},h);
    return h;
  }
  function draw(ctx,v,fresh) {
    const {root,me,seats,send}=ctx, many=seats.length>2;
    if (fresh) { frame = pressed = -1; shown = v.n; lastHero = 0; outs = []; freed = v.freed; }
    hear(v);
    const turn = v.turn === me, changed = frame !== v.flip, event = shown !== v.n;
    const hit = v.last?.snap !== undefined, others = seats.map((_,i)=>(me+i+1)%seats.length).slice(0,-1);
    if (!fresh && !changed && !event && freed === v.freed) return;
    freed = v.freed;
    const board = el('div',{className:'roof' + (many?' many':'')});
    if (many) {
      const row = el('div',{className:'top'}, board);
      for (const i of others) row.append(heap(ctx,v,i));
    }
    board.append(heap(ctx,v,me));
    const b = el('button',{className:'snap',innerHTML:slap,ariaLabel:'Snap!'},board);
    press(b, () => {
      if (!v.top.some(Boolean) || pressed === v.flip) return;
      pressed = v.flip;
      const ms = Math.round(performance.now() - started);
      SND.tap();
      send({t:'snap',flip:v.flip,ms});
    });
    if (!many) board.append(heap(ctx,v,others[0]));
    root.replaceChildren(board);
    count(board, me);
    if (changed) {
      if (v.top.some(Boolean) && !hit) {
        SND.card();
        const hero = v.top.find((k,i) => k && v.top.indexOf(k) !== i) || v.top[v.by];
        if (hero) lastHero = cards.index(hero);
      }
      frame = v.flip;
      pressed = -1;
      started = performance.now();
      requestAnimationFrame(() => { if (frame === v.flip) started = performance.now(); });
    }
    const name = i => i===me ? 'You' : seats[i].name;
    const title = turn ? 'Your flip' : v.turn < 0 ? 'Last cards' : `${name(v.turn)} to flip`;
    let msg = title;
    if (hit) {
      const winner = v.last.snap;
      const n = v.last.count;
      msg = `${name(winner)} ${winner===me?'take':'takes'} ${n} cards!`;
      if (event) {
        (winner===me?SND.good:SND.oops)();
        const pop = el('div',{className:'impact pop',innerHTML:blast(lastHero)},root.parentNode);
        pop.setAttribute('aria-hidden','true');
        setTimeout(()=>pop.remove(),830);
      }
    } else {
      const out = seats.map((_,i)=>i).filter(i=>left(i) > 0);
      if (v.last && event) SND.oops();
      if (out.includes(me)) msg = 'No match! You’re out';
      else if (out.length && turn) msg = 'Keep flipping!';
      else if (v.last && out.includes(v.last.oops)) msg = `No match! ${name(v.last.oops)} is out`;
      else if (v.turn < 0 && v.left.some(Boolean)) msg = 'Wait for it…';
    }
    shown = v.n;
    ctx.say(msg,turn);
    ctx.root.parentNode.querySelector('.say').setAttribute('role','status');
  }
  window.SnapPress = {draw, design:{home, cards, lobby, finish, audio:SnapBass, unit:n=>n===1?'card':'cards'}};
})();

(function (A, R, T) {
  'use strict';
  const { $ } = T, SND = MugAudio.sounds, { names, labels, dyes } = A;
  const line = d => A.line(d, 3.4, 'currentColor');
  const solid = d => A.p(d, 'currentColor');
  const glyphs = {
    tick: line('M3 12L10 19L22 4'), undo: line('M3 9L9 3M3 9L9 14M4 9H14C24 9 24 21 12 21H9'),
    trash: line('M3 6H21M10 3H14M6 7L7 21H17L19 7M12 10V17'),
    camera: solid('M1 6H7L9 3H16L18 6H23V21H1Z') + '<circle cx="12" cy="13" r="5" fill="#fff4d6"/><circle cx="12" cy="13" r="2.5" fill="#211831"/>',
    hide: line('M2 12Q12 -1 22 12Q12 25 2 12M4 3L21 21'),
    swap: line('M3 7H21L16 2M21 17H3L8 22'), next: line('M2 12H21M14 4L22 12L14 20'),
    up: line('M12 22V3M4 10L12 2L20 10'), down: line('M12 2V21M4 14L12 22L20 14'),
    left: line('M22 12H3M10 4L2 12L10 20'), right: line('M2 12H21M14 4L22 12L14 20'),
    centre: '<circle cx="12" cy="12" r="7" fill="currentColor"/>',
    small: solid('M7 7H17V17H7Z'), normal: solid('M5 5H19V19H5Z'), big: solid('M2 2H22V22H2Z'),
    leanL: line('M6 4L18 20'), straight: line('M12 3V21'), leanR: line('M18 4L6 20'),
    sound: solid('M1 8H5L12 2V22L5 16H1Z') + line('M16 8Q20 12 16 16M20 4Q26 12 20 20'),
    muted: solid('M1 8H5L12 2V22L5 16H1Z') + line('M16 9L22 15M16 15L22 9')
  };
  const icon = key => A.svg('-1 -1 26 26', glyphs[key]);
  const button = (cmd, text, body, cls = '', on, off = false) =>
    `<button data-cmd="${cmd}" aria-label="${text}" class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}${off ? ' disabled' : ''}>${body}</button>`;
  const picture = (head, face, label, id) =>
    `<figure class="photo" data-photo="${id}"><div class="print">${A.portrait(head,face,true,view.skin)}</div><figcaption>${label}</figcaption></figure>`;
  const round = v => `<span class="number">Round ${v.round} / ${v.rounds}</span>`;
  const stages = (k, q) => {
    const pos = R.position(k,q), list = [pos];
    if (q.size !== 100) list.push(q.size < 100 ? 'Small' : 'Big');
    if (q.tilt !== 0) list.push(q.tilt < 0 ? 'Leans left' : 'Leans right');
    return list.join(' · ');
  };

  // One local pocket per tab and round. The host also uses this path. Nothing
  // about a face goes to the shared table during preparation or construction.
  const store = 'tg.monster-mugshots.pocket';
  let pocket, ctx, view, drag, highlight, selected, clock, watch, undo = [];
  const style = v => (v.mode==='mega' ? 'wild mega' : v.mode) + (v.names ? '' : ' pictures') + (v.align ? '' : ' free');
  const alone = v => v.active.length === 1;
  const save = () => { try { sessionStorage.setItem(store, JSON.stringify(pocket)); } catch {} };
  function forget() {
    pocket = undefined;
    undo = [];
    try { sessionStorage.removeItem(store); } catch {}
  }
  function openPocket(v, telling) {
    const same = q => q?.id === v.id && q.seat === ctx.me && q.telling === telling;
    if (same(pocket)) return v.locked[ctx.me] && !v.expired && !pocket.submitted ? null : pocket;
    undo = [];
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(store)); } catch {}
    const cfg = R.config(R.variant(v));
    const inks = Object.fromEntries(cfg.slots.map((k,i) => [k,i%cfg.colours]));
    if (same(saved) && cfg.slots.includes(saved.key)) {
      const face = R.readFace(R.variant(v),saved.face,telling);
      const memory = alone(v) ? R.readFace(R.variant(v),saved.memory,true) : undefined;
      if (face && (!alone(v) || memory) && (!v.locked[ctx.me] || v.expired || saved.submitted)) {
        for (const k of cfg.slots) {
          const dye = saved.inks?.[k];
          if (Number.isInteger(dye) && dye >= 0 && dye < cfg.colours) inks[k] = dye;
        }
        if (saved.submitted) R.lockFace(face);
        return { ...saved, face, memory, inks, checked:saved.checked || {} };
      }
    }
    if ((telling && v.phase !== 'prepare') || v.locked[ctx.me] || (alone(v) && v.phase !== 'study')) return null;
    const q = { id:v.id, seat:ctx.me, telling, face:telling ? R.deal(R.variant(v),undefined,v.skin) : {}, key:'eyes',
      inks, checked:{}, covered:false, confirm:false, submitted:false };
    if (alone(v)) {
      q.memory = R.deal(R.variant(v),undefined,v.skin);
      q.until = R.now() + v.left;
    }
    return q;
  }

  // Queue replies after the table has finished drawing. Replayed state after
  // a dropped connection retries only outstanding actions for this round.
  function respond(t) {
    const seen = view, a = {t, id:view.id};
    if (t === 'open') {
      if (!R.canOpen(view) || (!pocket.telling && !pocket.submitted)) return;
      a.face = pocket.face;
      if (alone(view)) a.memory = pocket.memory;
    }
    queueMicrotask(() => { if (view === seen) ctx.send(a); });
  }
  function seats(v) {
    const list = $('#seats');
    list.dataset.count = v.active.length;
    const means = R.score(v);
    list.querySelectorAll('.seat').forEach((el,i) => {
      const tells = i === v.teller && (v.phase === 'prepare' || v.phase === 'build');
      el.classList.toggle('telling',tells);
      el.classList.toggle('fixed',v.phase === 'build' && v.locked[i]);
      el.classList.toggle('away',!v.active[i]);
      el.title = (tells ? 'Describing. ' : '') + 'Building average ' + means[i] + ' / 100';
    });
  }
  function cancelDrag() {
    clearTimeout(drag?.hold);
    drag = null;
  }
  function freeze() {
    // Include the last valid position under a finger even if it is still down.
    if (!pocket || pocket.telling || pocket.submitted) return;
    if (drag?.moving && drag.inside) pocket.face[drag.key] = drag.next;
    cancelDrag();
    pocket.confirm = false;
    pocket.submitted = true;
    R.lockFace(pocket.face);
    save();
  }
  function expire() {
    if (view?.phase!=='build' || !pocket || pocket.id!==view.id) return;
    freeze();
    wait('Time’s up!');
    if (!pocket.telling && !view.locked[ctx.me]) respond('lock');
  }
  // A decorative shuffle only on the describing page. Always the very same
  // silhouettes and timing, with no reference to the deal or the public head.
  function shuffle() {
    const reels=['eyes','nose','mouth'].map((k,i)=>
      `<i><span>${[2,0,1].map(j=>A.thumb(k,j,(j+i)%6)).join('')}<b>?</b></span></i>`).join('');
    return `<div class="shuffle" aria-hidden="true">${reels}</div>`;
  }
  function draw(context, v) {
    const current = view?.id === v.id && ctx?.root === context.root;
    ctx = context;
    view = v;
    clearInterval(clock);
    seats(v);
    document.body.classList.add('inround');
    if (!current) { selected = null; highlight = null; cancelDrag(); }
    if (v.phase !== 'build') {
      watch.track(ctx,v);
      MugAudio.change(v.phase==='results' && v.target ? 'photo' :
        ['prepare','study'].includes(v.phase) ? 'lobby' : 'quiet');
    }
    if (v.phase === 'closed' || !v.active[ctx.me]) {
      forget();
      wait('Thanks for playing!');
      return;
    }
    if (v.phase === 'results' || v.phase === 'done') {
      cancelDrag();
      const first = !!pocket;
      if (first) SND.good();
      forget();
      results();
      if (first) $('.points',ctx.root)?.classList.add('stamp');
      return;
    }
    if (v.phase === 'reveal' && v.received[ctx.me]) {
      wait('Opening all the photos…');
      return;
    }
    const telling = ctx.me === v.teller;
    pocket = openPocket(v,telling);
    if (!pocket) {
      wait('Let’s try this round again.');
      respond('missing');
      return;
    }
    save();
    if (v.phase === 'build') {
      watch.track(ctx,v);
      if (watch.expired()) return;
    }
    if (v.phase === 'study') { study(); return; }
    if (v.phase === 'prepare') {
      if (telling && !pocket.opened) {
        if (current && $('.invitation',ctx.root)) return;
        ctx.root.innerHTML = `<div class="hold invitation">${round(v)}${shuffle()}
          <b>A new random monster!</b>
          ${button('show-secret','Open my monster',icon('camera') + 'Open my monster','action')}
          <span>${MugPanel.fmt(v.seconds)} to build · Keep it secret</span></div>`;
      } else if (telling) { wait('Opening your monster…'); respond('set'); }
      else wait('Waiting for the secret to open…');
    } else if (v.phase === 'reveal') {
      if (v.expired) freeze();
      wait(v.expired ? 'Time’s up! Opening the photos…' : 'Opening all the photos…');
      respond('open');
    } else if (!telling && pocket.submitted) {
      drag = null;
      if (!v.locked[ctx.me]) {
        wait('Locking your photo…');
        respond('lock');
      } else {
        const n = R.builders(v).filter(i => !v.locked[i]).length;
        ctx.root.innerHTML = `<section class="play waiting">
          ${picture(v.head,pocket.face,round(v) + '<b>Locked in!</b>', 'builder')}
          <div class="sheet"><h1>Photo ready!</h1><p>${n} more ${n === 1 ? 'player is' : 'players are'} building.</p></div></section>`;
      }
    } else {
      // A different child locking in must not cancel a drag or close a dialog.
      if (current && $('.play.build,.play.tell,.covered',ctx.root)) return;
      drag = null;
      paint();
    }
  }
  function study() {
    ctx.root.innerHTML = `<section class="play study">
      ${picture(view.head,pocket.memory,round(view) + '<b>Random monster!</b>', 'study')}
      <div class="sheet"><h1>Remember it!</h1><p>Look at the shapes and colours. Build it when the picture disappears.</p>
      <div class="timer"><b></b><progress max="${R.studyMs(view.mode)}" aria-label="Look time left"></progress></div>
      ${button('remember','Start building',icon('next') + 'Start building','action')}</div></section>`;
    const tick = () => {
      const left = Math.max(0,pocket.until - performance.now());
      $('.timer b',ctx.root).textContent = Math.ceil(left/1000);
      $('.timer progress',ctx.root).value = left;
    };
    tick();
    clock = setInterval(tick,200);
  }
  function wait(text) {
    ctx.root.innerHTML = `<div class="hold">${icon('camera')}<b>${text}</b></div>`;
  }
  function paint() {
    if (!pocket || view.phase !== 'build' || pocket.submitted) return;
    if (pocket.telling) describe();
    else builder();
  }

  function describe() {
    const v = view, { face, checked, covered } = pocket;
    if (covered) {
      ctx.root.innerHTML = `<div class="hold covered">${icon('hide')}<b>Secret safe!</b>${button('cover','Show my monster','Show my monster','action')}</div>`;
      return;
    }
    const clues = R.config(R.variant(v)).slots.map(k => {
      const q = face[k], label = labels[k][q.id] + ' · ' + dyes[q.dye][0];
      const what = v.mode === 'easy' ? names[k] : names[k] + ' · ' + stages(k,q);
      const words = v.names ? `<span><small>${what}</small><b>${label}</b></span>` : '';
      return button('said-' + k, 'Said ' + what + ', ' + label, `<i class="sample">${A.thumb(k,q.id,q.dye)}</i>
        ${words}<i class="box">${checked[k] ? icon('tick') : ''}</i>`, 'clue', !!checked[k]);
    }).join('');
    ctx.root.innerHTML = `<section class="play tell ${style(v)}">
      ${picture(v.head,face,round(v) + (v.restarted ? '<b>New secret face</b>' : '<b>Only you can see this</b>'), 'secret')}
      <div class="sheet guide">
        <div class="heading"><h1>Describe it!</h1>${button('cover','Hide my monster',icon('hide') + 'Hide','cover')}</div>
        <p>Keep it hidden. Tick each part as you say it.</p>
        <div class="clues">${clues}</div>
      </div></section>`;
  }

  function adjust(key, q) {
    if (!view.align) {
      if (!R.adjustable(R.variant(view),key)) return '';
      return '<div class="gestures">Tap to resize &nbsp; · &nbsp; Hold to turn</div>';
    }
    if (view.mode === 'easy') return '';
    const vertical = key === 'ears' || key === 'horns', two = key === 'extra';
    function strip(field, title, marks, meanings, index) {
      return `<div class="strip" role="group" aria-label="${title}">${view.names ? '<b>'+title+'</b>' : ''}<div>${marks.map((m,i) =>
        button(field + '-' + i, meanings[i], icon(m) + (view.names ? '<span>' + meanings[i] + '</span>' : ''), '', i === index, !q)).join('')}</div></div>`;
    }
    const where = strip('position','Move',vertical ? ['up','centre','down'] : two ? ['left','right'] : ['left','centre','right'],
      vertical ? ['High','Middle','Low'] : two ? ['Left','Right'] : ['Left','Middle','Right'],
      q ? R.homes(key).findIndex(([x,y]) => x === q.x && y === q.y) : -1);
    const fine = R.adjustable(R.variant(view),key);
    return `<div class="adjust ${fine ? 'fine' : ''}">${where}${fine ?
      strip('size','Size',['small','normal','big'],['Small','Normal','Big'],R.sizes.indexOf(q?.size)) +
      strip('tilt','Tilt',['leanL','straight','leanR'],['Lean left','Straight','Lean right'],R.tilts.indexOf(q?.tilt)) : ''}</div>`;
  }

  function builder() {
    const v = view, { face, key, inks, confirm } = pocket, cfg = R.config(R.variant(v));
    const together = R.builders(v).length > 1;
    const finish = together ? 'Lock face' : 'Show faces';
    const count = Object.keys(face).length, q = face[key], dye = q?.dye ?? inks[key] ?? 0;
    const word = text => v.names ? '<span>' + text + '</span>' : '';
    const tabs = cfg.slots.map(k => {
      const f = face[k];
      return button('tab-' + k,names[k],A.thumb(k,f?.id ?? 0,f?.dye ?? inks[k]) + word(names[k]) +
        (f ? `<i class="badge">${icon('tick')}</i>` : ''), 'tab', key === k);
    }).join('');
    const parts = labels[key].slice(0,cfg.choices).map((name,i) =>
      button('pick-' + i,name,A.thumb(key,i,dye) + word(name), 'choice', (q?.id ?? pocket.pending) === i)).join('');
    const paints = dyes.slice(0,cfg.colours).map(([name,c],i) =>
      button('colour-' + i,name,`<i style="background:${c}">${dye === i ? icon('tick') : ''}</i>${word(name)}`,'paint', dye === i)).join('');
    const help = !v.align ? (pocket.pending != null ? 'Now tap the face!' : 'Drag pieces onto the face.') :
      v.restarted && !alone(v) ? 'New face! Listen again.' : v.mode === 'easy' ? 'Tap a piece to put it on.' : 'Tap to add. Drag to move.';
    const progress = `<b>${count} / ${cfg.slots.length} parts</b>`;
    ctx.root.innerHTML = `<section class="play build ${style(v)}">
      ${picture(v.head,face,round(v) + progress, 'builder')}
      <div class="sheet tray">
        <div class="heading"><h1>Build it!</h1><span>${help}</span></div>
        <div class="tabs" role="group" aria-label="Face parts">${tabs}</div>
        <div class="choices${cfg.choices<=4 ? ' short' : ''}" role="group" aria-label="${names[key]}">${parts}</div>
        <div class="paints" role="group" aria-label="Colour">${paints}</div>
        ${adjust(key,q)}
        <div class="actions">
          ${button('undo','Undo',icon('undo') + '<span>Undo</span>','tool',undefined,!undo.length)}
          ${button('remove','Remove ' + names[key],icon('trash') + '<span>Remove</span>','tool',undefined,!q)}
          ${button('finish',finish,icon('camera') + finish,'action')}
        </div>
      </div>
    </section>`;
    if (confirm) {
      const n = cfg.slots.length - count;
      const d = document.createElement('dialog');
      d.className = 'confirm';
      const confirmLabel = together ? 'Lock it in' : 'Show now';
      d.innerHTML = `<b class="remaining"></b><h2>Lock in your face?</h2><p>${n ? `${n} ${n === 1 ? 'part is' : 'parts are'} still missing.` : 'Your picture will be locked in.'}${together ? ' All the photos open when everyone is ready.' : ''}</p>
        <div>${button('cancel','Keep building','Keep building','tool')}${button('lock',confirmLabel,icon('camera') + confirmLabel,'action')}</div>`;
      d.oncancel = e => { e.preventDefault(); command('cancel'); };
      ctx.root.append(d);
      d.showModal();
      watch.tick();
    }
  }

  function results() {
    const v = view;
    if (!v.target) {
      const ready = v.seen[ctx.me];
      ctx.root.innerHTML = `<div class="hold">${round(v)}<b>The secret didn’t arrive</b>
        <span>No points counted this round.</span>
        ${button('seen','Continue',ready ? 'Waiting…' : 'Continue','action',undefined,ready)}</div>`;
      return;
    }
    const built = v.builds.flatMap((q,i) => q ? [i] : []);
    if (!built.includes(selected)) selected = built.includes(ctx.me) ? ctx.me : built[0];
    const marks = v.totals[v.totals.length-1], many = built.length > 1;
    const {rows,total} = R.scoreFace(R.variant(v), v.target, v.builds[selected], v.align);
    const heads = ['Part','Shape','Colour','Place', ...(R.adjustable(R.variant(v),'eyes') ? ['Size','Tilt'] : []), 'Pts'];
    const details = rows.map(({ key, max, fields, points }) => {
      const cells = fields.map((p,i) =>
        `<td class="${p === max[i] ? 'full' : p ? 'some' : 'none'}">${p}<small>/${max[i]}</small></td>`).join('');
      const blanks = R.adjustable(R.variant(v),'eyes') && fields.length === 3 ? '<td>–</td><td>–</td>' : '';
      const q = v.target[key];
      const label = A.thumb(key,q.id,q.dye) + '<span>' + names[key] + '</span>';
      return `<tr data-cmd="look-${key}"><th scope="row">${button('look-' + key,'Compare ' + names[key],label,'inspect',false)}</th>${cells}${blanks}<td>${points}</td></tr>`;
    }).join('');
    const last = v.round === v.rounds, ready = v.seen[ctx.me];
    const title = many ? 'Lineup!' : total === 100 ? 'Twins!' : total >= 80 ? 'So close!' : 'Compare!';
    const next = last ? (alone(v) ? 'My score' : 'Final scores') : alone(v) ? 'Next face' : 'Swap roles';
    const status = ready ? (alone(v) ? 'Ready!' : 'Waiting for the others…') : next;
    const thumbnails = built.map(i => {
      const pick = button('check-' + i,'Compare picture ' + (i+1),
        `<span class="player" data-player="${i}"></span><b>${marks[i]}</b>`,'pick-face',selected===i);
      return picture(v.head,v.builds[i],many ? pick : '<b>Built</b>', 'built');
    }).join('');
    const board = v.absent[selected] ? 'No photo received' : many ? 'Tap a face for points' : 'Building average &nbsp; ' + R.score(v)[selected] + ' / 100';
    ctx.root.innerHTML = `<section class="compare ${style(v)}${many ? ' group' : ''}">
      <div class="lineup">
        <div class="headline">${round(v)}<h1>${title}</h1></div>
        <div class="pair" data-count="${built.length+1}">
          ${picture(v.head, v.target, '<b>Secret</b>', 'secret')}${thumbnails}
        </div>
        <div class="running">${icon('camera')} ${board}</div>
      </div>
      <div class="sheet ledger">
        <div class="heading"><h1${many ? ' data-player="' + selected + '"' : ''}>Match</h1><strong class="points">${total}<small> / 100</small></strong></div>
        <table aria-label="Points earned for each part"><thead><tr>${heads.map(h => '<th scope="col">'+h+'</th>').join('')}</tr></thead>
        <tbody>${details}</tbody></table>
        <p class="hint" aria-live="polite"></p>
        ${button('seen',status,ready ? status : icon(last || alone(v) ? 'next' : 'swap') + next,'action',undefined,ready)}
      </div></section>`;
    // Profile names are text, including on a guest that names itself with markup.
    ctx.root.querySelectorAll('[data-player]').forEach(el => {
      const i = Number(el.dataset.player);
      const name = i === ctx.me ? 'You' : ctx.seats[i]?.name || 'Player ' + (i+1);
      el.textContent = name;
      const pick = el.closest('button');
      if (pick) {
        pick.setAttribute('aria-label',name + ' scored ' + marks[i] + '. Compare this face');
        pick.closest('figure').classList.toggle('picked',i === selected);
      }
    });
    focusPart(highlight);
  }

  function focusPart(key) {
    highlight = key;
    const root = ctx.root;
    for (const el of root.querySelectorAll('.pair [data-piece]'))
      el.classList.toggle('faded', !!key && el.dataset.piece !== key);
    for (const row of root.querySelectorAll('tbody tr')) {
      const on = row.dataset.cmd === 'look-' + key;
      row.classList.toggle('chosen',on);
      $('button',row).setAttribute('aria-pressed', String(on));
    }
    const name = q => q ? labels[key][q.id] + ' · ' + dyes[q.dye][0] : 'Missing';
    $('.hint',root).textContent = key ? name(view.target[key]) + '  →  ' + name(view.builds[selected][key]) :
      (view.builds.filter(Boolean).length > 1 ? 'Tap a face, then a part to compare.' : 'Tap a row to compare each part.');
  }

  function change(k, value) {
    undo.push({ key: k, face: { ...pocket.face }, inks: { ...pocket.inks } });
    if (undo.length > 30) undo.shift();
    pocket.key = k;
    if (value) {
      pocket.face[k] = value;
      pocket.inks[k] = value.dye;
    } else delete pocket.face[k];
    SND.card();
  }

  function command(cmd) {
    if (!view) return;
    if (cmd === 'show-secret' && view.phase==='prepare' && pocket?.telling) {
      pocket.opened=true;
      save();
      wait('Opening your monster…');
      respond('set');
      return;
    }
    if (watch.expired()) return;
    if (cmd === 'remember' && view.phase === 'study') {
      ctx.send({t:'remember', id:view.id});
      return;
    }
    if (cmd.startsWith('check-') && view.phase === 'results') {
      const i = Number(cmd.slice(6));
      if (view.builds[i]) { selected = i; results(); SND.tap(); }
      return;
    }
    if (cmd.startsWith('look-') && view.phase === 'results') {
      const key = cmd.slice(5);
      focusPart(highlight === key ? null : key);
      SND.tap();
      return;
    }
    if (cmd === 'seen') {
      if (view.phase === 'results' && !view.seen[ctx.me]) ctx.send({ t:'seen', id:view.id });
      return;
    }
    if (!pocket || view.phase !== 'build' || pocket.submitted) return;
    const [op,arg] = cmd.split('-'), { key, face, inks } = pocket, item = face[key];
    if (!view.align && ['position','size','tilt'].includes(op)) return;
    if (op!=='colour') delete pocket.pending;
    if (pocket.telling) {
      if (op === 'cover') pocket.covered = !pocket.covered;
      if (op === 'said') pocket.checked[arg] = !pocket.checked[arg];
      SND.tap();
    } else {
      switch (op) {
        case 'tab': pocket.key = arg; SND.tap(); break;
        case 'pick':
          if (!view.align && !item) {
            pocket.pending = +arg;
            SND.tap();
          } else {
            const here = (view.mode !== 'easy' || !view.align) && item;
            change(key, { ...(here || R.rest(key,0,inks[key])), id:+arg });
          }
          break;
        case 'colour':
          if (item) change(key, { ...item, dye:+arg });
          else { inks[key] = +arg; SND.tap(); }
          break;
        case 'position': {
          const [x,y] = R.homes(key)[+arg];
          change(key, { ...item, x, y });
          break;
        }
        case 'size': change(key, { ...item, size:R.sizes[+arg] }); break;
        case 'tilt': change(key, { ...item, tilt:R.tilts[+arg] }); break;
        case 'remove': change(key, null); break;
        case 'undo': if (undo.length) Object.assign(pocket, undo.pop()); SND.tap(); break;
        case 'finish': pocket.confirm = true; SND.tap(); break;
        case 'cancel': pocket.confirm = false; SND.tap(); break;
        case 'lock':
          if (!pocket.confirm) return;
          freeze();
          wait('Locking your photo…');
          respond('lock');
          return;
        default: return;
      }
    }
    save();
    paint();
  }

  // All fingers use the same portrait coordinates, including a tap to place
  // an armed piece. A short tap cycles sizes. Holding still cycles angles.
  function cycle(d,field,steps) {
    const next = steps[(steps.indexOf(d.item[field])+1)%steps.length];
    change(d.key,{...d.item,[field]:next});
    save();
    paint();
  }
  function beginDrag(e) {
    if (!e.isPrimary || e.button !== 0 || drag || !pocket || pocket.telling ||
        view.phase !== 'build' || pocket.confirm || pocket.submitted || watch.expired()) return;
    const choice = e.target.closest('.choice'), held = e.target.closest('.build .print [data-piece]');
    if (!view.align && pocket.pending!=null && e.target.closest('.build .print')) {
      const {key,pending,inks}=pocket, box=$('.build .print svg',ctx.root).getBoundingClientRect();
      const x=400*(e.clientX-box.left)/box.width, y=400*(e.clientY-box.top)/box.height;
      change(key,R.move(view.mode,key,R.rest(key,pending,inks[key]),x,y,false));
      delete pocket.pending;
      save();
      paint();
      return;
    }
    if (!choice && !held) return;
    const key = held ? held.dataset.piece : pocket.key;
    const from = pocket.face[key] || R.rest(key,0,pocket.inks[key]);
    const item = choice ? { ...from, id:+choice.dataset.cmd.split('-')[1] } : from;
    const print = $('.print',ctx.root), box = $('svg',print).getBoundingClientRect();
    drag = { key, item, print, box, choice, x:e.clientX, y:e.clientY, pointer:e.pointerId, moving:false };
    (choice || print).setPointerCapture(e.pointerId);
    if (held && !view.align && R.adjustable(R.variant(view),key)) {
      const d = drag;
      d.hold = setTimeout(()=>{
        if (drag!==d || d.moving || watch.expired()) return;
        cancelDrag();
        cycle(d,'tilt',R.tilts);
      },450);
    }
  }
  function moveDrag(e) {
    const d = drag;
    if (!d || e.pointerId !== d.pointer || watch.expired()) return;
    const { box, item, key, choice, print } = d;
    if (!d.moving) {
      if (Math.hypot(e.clientX - d.x,e.clientY - d.y) < 7) return;
      clearTimeout(d.hold);
      d.moving = true;
      if (choice) {
        print.innerHTML = A.portrait(view.head, { ...pocket.face, [key]:item },true,view.skin);
        d.ghost = T.el('div',{ className:'floating', innerHTML:A.thumb(key,item.id,item.dye) },ctx.root);
      }
      d.group = $('[data-piece="' + key + '"]',print);
    }
    const scale = 400 / box.width;
    const x = choice ? (e.clientX-box.left)*scale : item.x+(e.clientX-d.x)*scale;
    const y = choice ? (e.clientY-box.top)*scale : item.y+(e.clientY-d.y)*scale;
    d.inside = !choice || (x >= -15 && x <= 415 && y >= -15 && y <= 415);
    if (d.ghost) {
      d.ghost.hidden = d.inside;
      d.ghost.style.transform = `translate(${e.clientX-40}px,${e.clientY-74}px)`;
    }
    d.next = R.move(view.mode,key,item,x,y,view.align);
    d.group.style.visibility = d.inside ? '' : 'hidden';
    d.group.setAttribute('transform', `translate(${d.next.x} ${d.next.y}) rotate(${item.tilt}) scale(${item.size/100})`);
  }
  function finishDrag(e) {
    const d = drag;
    if (!d || e.pointerId !== d.pointer || watch.expired()) return;
    cancelDrag();
    if (e.type === 'pointercancel') {
      if (d.moving) paint();
      return;
    }
    if (!d.moving && d.choice) return; // a regular tap
    if (!d.moving && d.hold) { cycle(d,'size',R.sizes); return; }
    if (d.moving && d.inside) {
      delete pocket.pending;
      change(d.key,d.next);
    }
    else if (!d.choice) pocket.key = d.key;
    save();
    paint();
  }

  // Some touch browsers suppress the next synthetic click just after a drag.
  // Accept an actual finger lift on the same button, never the follow-up click.
  let press;
  document.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.pointerType === 'touch') press = e.target.closest('[data-cmd]');
    beginDrag(e);
  });
  document.addEventListener('pointermove', moveDrag);
  document.addEventListener('contextmenu', e => {
    if (e.target.closest('.free .print')) e.preventDefault();
  });
  document.addEventListener('pointerup', e => {
    const moved = drag?.moving;
    finishDrag(e);
    if (!e.isPrimary || e.pointerType !== 'touch') return;
    const b = press;
    press = null;
    if (moved || !b?.isConnected || b.disabled || drag) return;
    const box = (b.classList.contains('pick-face') ? b.closest('figure') : b).getBoundingClientRect();
    if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom)
      command(b.dataset.cmd);
  });
  document.addEventListener('pointercancel', e => {
    if (e.isPrimary) press = null;
    finishDrag(e);
  });
  document.addEventListener('click', e => {
    if (e.pointerType === 'touch' || (e.detail && e.sourceCapabilities?.firesTouchEvents)) return;
    const b = e.target.closest('[data-cmd]');
    if (b && !b.disabled && !drag) command(b.dataset.cmd);
  });

  let memory = false;
  const soloAbout = 'Look at a face for a few seconds. Can you build it from memory?';
  T.run({
    id:'monster-mugshots', title:'Monster Mugshots', bg:A.ink, players: [2, 4],
    get about() { return memory ? soloAbout : 'Keep screens apart. One describes the monster. Everyone else builds it. Then swap!'; },
    options:MugPanel.defaults(), pick:MugPanel.pick, sounds:SND, seats:R.seats, alone:() => true,
    make:R.make, act:(s,who,a)=>R.act(s,who,a,R.now(),!!ctx?.seats[s.teller]?.away),
    view:R.view, over:R.over, score:R.score, leave:R.leave, sys:R.sys, draw
  });
  watch = MugPanel.attach(expire);
  memory = window.__table?.state().up === null;
  if (memory) {
    document.body.classList.add('memory');
    const intro = $('.lobby .panel p');
    if (intro) intro.textContent = soloAbout;
  }
  const wordmark = document.createElement('div');
  wordmark.innerHTML = A.logo();
  [...wordmark.children].forEach((word,i) => document.body.style.setProperty('--word' + i,
    'url("data:image/svg+xml,' + encodeURIComponent(word.outerHTML) + '")'));
  const mute = $('#mute');
  const sound = () => {
    const off = mute.hasAttribute('aria-pressed') ? mute.getAttribute('aria-pressed')==='true' :
      mute.textContent.codePointAt(0)===0x1f507;
    MugAudio.muted(off);
    mute.replaceChildren();
    mute.style.backgroundImage = 'url("data:image/svg+xml,' +
      encodeURIComponent(icon(off ? 'muted' : 'sound').replaceAll('currentColor', A.milk)) + '")';
    mute.setAttribute('aria-label', off ? 'Turn sound on' : 'Mute sound');
  };
  mute.addEventListener('click', sound);
  sound();
  MugAudio.attach();
})(MugArt, MugRules, TGTable);

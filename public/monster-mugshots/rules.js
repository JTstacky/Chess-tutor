// The table owns the book of rounds. It never deals the secret.
// Each describing tablet draws its own pieces independently of the public round ID.
(function (out, A) {
  'use strict';
  const modes = {
    easy:   { slots: ['eyes', 'nose', 'mouth', 'horns'], choices: 3, colours: 3 },
    tricky: { slots: ['eyes', 'nose', 'mouth', 'horns', 'ears', 'hair'], choices: 4, colours: 4 },
    wild:   { slots: ['eyes', 'nose', 'mouth', 'horns', 'ears', 'hair', 'extra'], choices: 6, colours: 6 },
    mega:   { slots: ['eyes', 'nose', 'mouth', 'horns', 'ears', 'hair', 'extra'], choices: 8, colours: 6 }
  };
  const presets = {
    easy:   {time:'180', names:'on',  align:'on',  kinds:'4', choices:'3', colours:'3', fine:'off'},
    tricky: {time:'120', names:'on',  align:'on',  kinds:'6', choices:'4', colours:'4', fine:'off'},
    wild:   {time:'90',  names:'off', align:'on',  kinds:'7', choices:'6', colours:'6', fine:'on'},
    mega:   {time:'60',  names:'off', align:'off', kinds:'7', choices:'8', colours:'6', fine:'on'}
  };
  const durations = [['30','0:30'],['60','1:00'],['90','1:30'],['120','2:00'],['180','3:00'],['300','5:00']];
  const toggle = [['on','On'],['off','Off']];
  const counts = (min,max) => Array.from({length:max-min+1},(_,i)=>[String(i+min),String(i+min)]);
  const options = [
    { k:'mode', label:'Pick a level', values:[['easy','Easy'],['tricky','Tricky'],['wild','Wild'],['mega','Mega'],['custom','Custom']], def:'easy', is:levelFor },
    { k:'time', label:'Time per face', values:durations, def:'180' },
    { k:'names', label:'Feature names', values:toggle, def:'on' },
    { k:'align', label:'Alignment help', values:toggle, def:'on' },
    { k:'rounds', label:'Rounds', values:[['2','2'],['3','3'],['4','4'],['6','6']], def:'2' },
    { k:'kinds', label:'Parts per face', values:counts(2,7), def:'4' },
    { k:'choices', label:'Choices per part', values:counts(2,8), def:'3' },
    { k:'colours', label:'Colours', values:counts(3,6), def:'3' },
    { k:'fine', label:'Size & tilt', values:toggle, def:'off' }
  ];
  function settings(o) {
    const mode = Object.hasOwn(presets,o.mode) || o.mode==='custom' ? o.mode : 'easy';
    const data = {mode};
    for (const key of options.slice(1)) {
      const value = String(o[key.k]);
      data[key.k] = key.values.some(([v])=>v===value) ? value : presets[mode]?.[key.k] ?? key.def;
    }
    return data;
  }
  function levelFor(o) {
    const cfg=settings(o);
    return Object.keys(presets).find(m=>Object.keys(presets[m]).every(k=>cfg[k]===presets[m][k])) || 'custom';
  }
  // A compact recipe travels only for custom combinations. A different clock
  // or a word toggle doesn't affect the shapes, snapping radius or scoring.
  function recipe(cfg) {
    const {kinds,choices,colours,fine}=cfg;
    const same=Object.keys(presets).find(m=>['kinds','choices','colours','fine'].every(k=>presets[m][k]===cfg[k]));
    if (same) return {mode:same};
    const mode=+choices>6 ? 'mega' : fine==='on' || +choices>4 || +kinds>6 || +colours>4 ? 'wild' :
      +kinds<=4 && +choices<=3 && +colours===3 ? 'easy' : 'tricky';
    return {mode,recipe:{mode,kinds:+kinds,choices:+choices,colours:+colours,fine:fine==='on'}};
  }
  const variant = v => v.recipe || v.mode;
  const scaleOf = spec => typeof spec==='string' ? spec : spec.mode;
  const config = spec => typeof spec==='string' ? modes[spec] :
    {slots:spec.kinds===2 ? ['eyes','mouth'] : modes.mega.slots.slice(0,spec.kinds),choices:spec.choices,colours:spec.colours};
  const sizes = [80, 100, 116], tilts = [-12, 0, 12];
  const paired = k => k === 'ears' || k === 'horns';
  const adjustable = (mode, k) => (typeof mode==='string' ? mode==='wild' || mode==='mega' : mode.fine) && !paired(k);
  // Bounds of the pin, in portrait units. Paired pieces stay together.
  const limits = {
    eyes: [120, 280, 99, 268], nose: [96, 304, 124, 304], mouth: [121, 279, 146, 322],
    ears: [194, 206, 132, 263], horns: [189, 211, 84, 122],
    hair: [124, 276, 86, 160], extra: [83, 317, 128, 307]
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
  function homes(k) {
    const [x,y] = A.pins[k];
    if (k === 'extra') return [[x,y], [400-x,y]];
    if (k === 'ears') return [[x,y-28],[x,y],[x,y+28]];
    if (k === 'horns') return [[x,84],[x,y],[x,109]];
    const step = k === 'hair' ? 32 : 21;
    return [[x-step,y],[x,y],[x+step,y]];
  }
  const rest = (k, id = 0, dye = 0) => ({ id, dye, x: A.pins[k][0], y: A.pins[k][1], size: 100, tilt: 0 });
  function move(mode, key, item, x, y, snap = true) {
    const [x1,x2,y1,y2] = limits[key];
    const px = clamp(x,x1,x2), py = clamp(y,y1,y2);
    const home = scaleOf(mode) === 'easy' ? [A.pins[key]] : homes(key);
    const r = { easy: 90, tricky: 13, wild: 7, mega: 7 }[mode];
    const close = (a,b) => Math.hypot(a-px,b-py);
    const near = home.reduce((best, q) => close(...q) < close(...best) ? q : best);
    const [u,v] = snap && close(...near) <= r ? near : [px,py];
    return { ...item, x: u, y: v };
  }
  function position(k, item) {
    const i = homes(k).findIndex(([x,y]) => item.x === x && item.y === y);
    return i < 0 ? 'Free' : (k === 'extra' ? ['Left','Right'] : paired(k) ? ['High','Middle','Low'] : ['Left','Middle','Right'])[i];
  }

  function random(n) {
    return Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * n);
  }
  function deal(mode, pick = random, skin) {
    const cfg = config(mode), face = {};
    for (const k of cfg.slots) {
      // Draw from all the other inks without a retry loop.
      const avoid = skin>=0 && skin<cfg.colours;
      const shape = pick(cfg.choices), dye = pick(cfg.colours-Number(avoid));
      const q = rest(k, shape, avoid && dye>=skin ? dye+1 : dye);
      if (scaleOf(mode) !== 'easy') {
        const points = homes(k);
        [q.x, q.y] = points[pick(points.length)];
      }
      if (adjustable(mode,k)) {
        q.size = sizes[pick(3)];
        q.tilt = tilts[pick(3)];
        // Leave a little breathing room between adjacent large cutouts.
        if ((k === 'hair' || k === 'nose') && face.eyes.size > 100) q.size = Math.min(100,q.size);
        if (k === 'mouth' && face.nose?.size > 100) q.size = Math.min(100,q.size);
        if (k === 'extra' && Math.abs(q.x-face.mouth.x) < 85) q.size = 80;
      }
      face[k] = q;
    }
    return face;
  }

  // Copy just known, playable values off the wire. Even an empty build is valid.
  function readFace(mode, face, complete = false) {
    if (!face || typeof face !== 'object' || Array.isArray(face)) return null;
    const cfg = config(mode), valid = {};
    if (Object.keys(face).some(k => !cfg.slots.includes(k))) return null;
    for (const k of cfg.slots) {
      if (!Object.hasOwn(face, k)) { if (complete) return null; continue; }
      const f = face[k];
      if (!f || typeof f !== 'object') return null;
      const { id, dye, x, y, size, tilt } = f, [minX,maxX,minY,maxY] = limits[k];
      if (![id,dye,x,y,size,tilt].every(Number.isInteger) ||
          id < 0 || id >= cfg.choices || dye < 0 || dye >= cfg.colours ||
          x < minX || x > maxX || y < minY || y > maxY ||
          !sizes.includes(size) || !tilts.includes(tilt) ||
          (!adjustable(mode,k) && (size !== 100 || tilt))) return null;
      valid[k] = { id, dye, x, y, size, tilt };
    }
    return valid;
  }

  // One hundred points per part. Round score is their mean, rounded once.
  // A tiny difference may cost one point but can never round back up to perfect.
  function percent(sum, n) {
    if (!n) return 0;
    return sum === n*100 ? 100 : Math.min(99,Math.round(sum/n));
  }
  function scoreFace(mode, target, build, align = scaleOf(mode) !== 'mega') {
    const rows = config(mode).slots.map(key => {
      const a = target[key], b = build[key], fine = adjustable(mode, key);
      const max = fine ? [40,20,20,10,10] : [50,25,25];
      const fields = max.map(() => 0);
      if (b) {
        if (a.id === b.id) fields[0] = max[0];
        if (a.dye === b.dye) fields[1] = max[1];
        // Integer comparisons keep points identical at exact distance thresholds.
        const dist2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        const span = key === 'horns' ? 31 : scaleOf(mode) === 'easy' ? 115 : 72;
        // A fingertip may miss the pin slightly. This tolerance changes points
        // only, never the artwork's coordinates. Paired horns have a shorter run.
        const tolerance = align ? 0 : key === 'horns' ? 4 : scaleOf(mode) === 'easy' ? 16 : 10;
        let cost = 0;
        while (cost < max[2] && (tolerance*max[2]+cost*span)**2 < dist2*max[2]**2) cost++;
        fields[2] = max[2] - cost;
        if (fine) {
          fields[3] = 10 - 5 * Math.abs(sizes.indexOf(a.size) - sizes.indexOf(b.size));
          fields[4] = 10 - 5 * Math.abs(tilts.indexOf(a.tilt) - tilts.indexOf(b.tilt));
        }
      }
      return { key, max, fields, points: fields.reduce((a,b) => a+b, 0) };
    });
    const sum = rows.reduce((n, r) => n + r.points, 0);
    return { rows, total: percent(sum,rows.length) };
  }

  function lockFace(face) {
    for (const piece of Object.values(face)) Object.freeze(piece);
    return Object.freeze(face);
  }
  // A table has a stable seat index for each human. Solo is a memory game.
  // The old table supplies only "two". New tables pass the number of people.
  function seats(opts, two, people) { return people || (two ? 2 : 1); }
  const flags = s => s.active.map(() => false);
  const players = s => s.active.flatMap((here,i) => here ? [i] : []);
  const builders = s => players(s).filter(i => i !== s.teller);
  const next = s => {
    const live = players(s);
    return live.find(i => i > s.teller) ?? live[0];
  };
  const solo = s => s.active.length === 1;
  const studyMs = mode => ({ easy:10000, tricky:8000, wild:7000, mega:6000 })[mode];
  const id = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), x => x.toString(36)).join('-');

  // The table runs sys on the host only. Use one monotonic deadline, even if
  // the WebView delays a callback. Clock messages carry no information about art.
  const now = () => Math.floor(performance.now());
  const deliveryMs = 8000;
  function start(s, again = false, at = now(), carry = 0) {
    s.id = id();
    s.phase = solo(s) ? 'study' : 'prepare';
    s.restarted = again;
    s.locked = flags(s);
    s.absent = flags(s);
    s.expired = false;
    s.probes = {};
    s.until = carry;
    // A guest invitation only checks for a disconnected describer. A child
    // still reading the prompt has not started the round.
    s.due = solo(s) ? at + studyMs(s.mode) : carry || (s.teller>0 ? at+60000 : 0);
    delete s.pictures;
    delete s.target;
    delete s.seen;
    return s;
  }
  function newBlank(s) {
    // The public blank is unique even if two private deals happen to coincide.
    const unused = [0,1,2,3,4,5].filter(i=>!s.usedHeads.includes(i));
    s.head = unused[random(unused.length)];
    s.usedHeads.push(s.head);
    s.skin = random(A.dyes.length);
    return s;
  }
  function make(o, n = 2, at = now()) {
    if (!Number.isInteger(n) || n < 1 || n > 4) throw RangeError('Expected one to four seats');
    const cfg = settings(o);
    return start(newBlank({...recipe(cfg), seconds:Number(cfg.time), names:cfg.names==='on', align:cfg.align==='on',
      rounds:Number(cfg.rounds), round:1, usedHeads:[], active:Array(n).fill(true), teller:n===1?-1:0, totals:[]}),false,at);
  }
  function build(s,at) {
    s.phase = 'build';
    s.until = s.until || at + s.seconds*1000;
    s.due = s.until;
  }
  function canOpen(s) {
    return s.phase === 'reveal' && builders(s).every(i => s.locked[i]);
  }
  function beginReveal(s,at) {
    if (s.phase !== 'build' || !builders(s).every(i => s.locked[i])) return;
    s.phase = 'reveal';
    s.due = at + deliveryMs;
    s.pictures = s.active.map(() => null);
  }
  function finishReveal(s, force = false) {
    if (!force && (!canOpen(s) || !s.target || !builders(s).every(i => s.pictures[i]))) return;
    // No client holds a spare copy of another child's picture. If the private
    // source never returns, show what happened rather than inventing a result.
    s.phase = 'results';
    s.due = 0;
    s.seen = flags(s);
    s.pictures ||= s.active.map(() => null);
    for (const i of players(s)) {
      if (i === s.teller ? !s.target : !s.pictures[i]) s.absent[i] = true;
    }
    if (!s.target) {
      s.pictures.fill(null);
      s.totals.push(s.active.map(()=>null));
      return;
    }
    for (const i of builders(s)) if (s.absent[i]) s.pictures[i] = lockFace({});
    s.totals.push(s.pictures.map(face => face ? scoreFace(variant(s),s.target,face,s.align).total : null));
  }
  function advance(s,at) {
    if (!players(s).every(i => s.seen[i] || (i !== 0 && s.absent[i]))) return;
    if (s.round === s.rounds) { s.phase = 'done'; s.due = 0; return; }
    s.round++;
    newBlank(s);
    if (!solo(s)) s.teller = next(s);
    start(s,false,at);
  }
  function view(s, seat=0, at=now()) {
    const {id,mode,rounds,round,phase,head,skin,teller,restarted,names,align,expired} = s;
    const seconds = phase==='prepare' && s.until ? Math.max(0,Math.ceil((s.until-at)/1000)) : s.seconds;
    const drawing = builders(s);
    const turn = phase === 'prepare' ? teller : phase === 'build' && drawing.length === 1 ? drawing[0] : -1;
    const v = {id,mode,rounds,round,phase,head,skin,teller,restarted,turn,seconds,names,align,expired,
      active:[...s.active],locked:[...s.locked],totals:s.totals.map(row=>[...row])};
    if (s.recipe) v.recipe={...s.recipe};
    if (phase === 'build' || phase === 'study') {
      v.left = Math.max(0,s.due-at);
      if (s.probes[seat] !== undefined) v.echo = s.probes[seat];
    }
    if (phase === 'reveal') v.received = s.active.map((_,i)=>!!(i === teller ? s.target : s.pictures[i]));
    if (phase === 'results' || phase === 'done') {
      if (s.target) { v.target = s.target; v.builds = [...s.pictures]; }
      v.absent = [...s.absent];
      v.seen = [...s.seen];
    }
    return v;
  }

  function timeout(s,at) {
    switch(s.phase) {
      case 'study': build(s,at); break;
      case 'prepare': finishReveal(s,true); break;
      case 'build':
        s.expired = true;
        for (const i of builders(s)) s.locked[i] = true;
        beginReveal(s,at);
        break;
      case 'reveal': finishReveal(s,true); break;
      case 'results':
        s.seen.fill(true);
        advance(s,at);
        break;
      default: return false;
    }
    return true;
  }
  function act(s, who, a, at = now(), tellerAway = false) {
    if (!a || a.id !== s.id || !Number.isInteger(who)) return false;
    if (who === -1) {
      if (a.t !== 'alarm' || a.phase !== s.phase || a.due !== s.due || !s.due) return false;
      if (at>=s.due && s.phase==='prepare' && !s.until && !tellerAway) {
        s.due=at+60000;
        return true;
      }
      // An early firing reschedules the same absolute alarm.
      return at < s.due || timeout(s,at);
    }
    if (!s.active[who]) return false;
    if (s.due && at>=s.due && (s.phase!=='prepare' || s.until)) return timeout(s,at);
    if (a.t === 'sync') {
      if (s.phase !== 'build' || who===0 || !Number.isSafeInteger(a.sent) || a.sent<0 ||
          Object.keys(a).length!==3 || s.probes[who]===a.sent) return false;
      s.probes[who] = a.sent;
      return true;
    }
    if (a.t !== 'open' && Object.keys(a).some(k => k !== 't' && k !== 'id')) return false;
    const telling = who === s.teller;
    switch (a.t) {
      case 'remember':
        if (s.phase !== 'study' || who !== 0) return false;
        build(s,at);
        return true;
      case 'set':
        if (!telling || s.phase !== 'prepare') return false;
        build(s,at);
        return true;
      case 'lock':
        if (telling || s.phase !== 'build' || s.locked[who]) return false;
        s.locked[who] = true;
        beginReveal(s,at);
        return true;
      case 'open': {
        if (!canOpen(s) || (telling ? s.target : s.pictures[who])) return false;
        const face = readFace(variant(s), a.face, telling);
        if (!face) return false;
        if (solo(s)) {
          const memory = readFace(variant(s), a.memory, true);
          if (!memory) return false;
          s.target = lockFace(memory);
        } else if (Object.hasOwn(a,'memory')) return false;
        if (telling) s.target = lockFace(face);
        else s.pictures[who] = lockFace(face);
        finishReveal(s);
        return true;
      }
      case 'seen':
        if (s.phase !== 'results' || s.seen[who]) return false;
        s.seen[who] = true;
        if (who === 0) s.due = at+15000;
        advance(s,at);
        return true;
      case 'missing':
        if (!['build','reveal'].includes(s.phase) || (!telling && !s.locked[who] && !solo(s))) return false;
        if (s.phase === 'reveal' && (telling ? s.target : s.pictures[who])) return false;
        // A fresh picture after storage loss cannot buy another time allowance.
        if (s.expired || s.until<=at) return false;
        start(s,true,at,s.until);
        return true;
      default: return false;
    }
  }

  // A brief absence is a rejoin, a permanent departure is a table decision.
  function leave(s,seat,at=now()) {
    if (s.phase === 'closed' || solo(s)) return false;
    if (!Number.isInteger(seat) || !s.active[seat] || s.phase === 'done') return true;
    s.active[seat] = false;
    if (players(s).length<2) {
      s.phase='closed'; s.due=0;
      delete s.target;
      delete s.pictures;
      return false;
    }
    if (s.phase==='results') advance(s,at);
    else if (seat===s.teller) {
      // A replacement describer uses only the remaining time. Once the bell
      // has rung, keep any delivered secret, otherwise void this round.
      if (s.expired || (s.until && at>=s.until)) {
        if (s.target) finishReveal(s);
        else finishReveal(s,true);
      } else {
        s.teller=next(s);
        start(s,true,at,s.until);
      }
    } else {
      s.locked[seat]=false;
      if (s.phase==='reveal') s.pictures[seat]=null;
      if (s.phase==='build' && at>=s.due) return timeout(s,at);
      beginReveal(s,at);
      finishReveal(s);
    }
    return true;
  }
  function sys(s,at=now()) {
    if (!s.due) return;
    const {id,phase,due}=s;
    return {key:[id,phase,due].join('/'),in:Math.max(0,due-at),a:{t:'alarm',id,phase,due}};
  }
  // Average only the rounds that person built. A turn describing earns no zero.
  function score(v, n = v.active.length) {
    return Array.from({length:n}, (_,i) => {
      const marks = v.totals.map(row => row[i]).filter(Number.isInteger);
      return percent(marks.reduce((a,b) => a+b,0),marks.length);
    });
  }
  function over(s) {
    if (s.phase === 'closed') return {win:-1, text:'The other players have left.', wait:0};
    if (s.phase !== 'done') return null;
    const avg = score(s);
    if (solo(s)) return {win:'all', text:`Memory score  ${avg[0]} / 100  ·  ${s.rounds} faces`, wait:0};
    const live = players(s), top = Math.max(...live.map(i => avg[i]));
    const best = live.filter(i => avg[i] === top);
    return {win:best.length === 1 ? best[0] : -1, text:`Best building average  ${top} / 100`, wait:0};
  }
  const api = { modes, presets, settings, recipe, variant, config, levelFor, now, deliveryMs, options, sizes, tilts, adjustable, homes, rest, move, position, deal, readFace, scoreFace,
    lockFace, players, builders, canOpen, studyMs, seats, make, act, view, leave, sys, score, over };
  out.MugRules = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis, globalThis.MugArt || require('./art.js'));

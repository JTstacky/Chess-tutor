// The browser and the Node replay tests use exactly the same 120 Hz simulation.
(function (root) {
  "use strict";
  const DT = 1 / 120, G = 1840, JUMP = 710, BOOST = 585, GLIDE = 1290;
  const COYOTE = 0.105, BUFFER = 0.12;
  const HALF = 17, SOLE = 11;
  const ramp = t => Math.max(0, Math.min(50, t - 15));
  const speed = t => 240 + 3.4 * ramp(t);
  const position = t => 240*t + 3.4*ramp(t)*(t - 15 - ramp(t)/2);

  // All times are seconds on the course clock. The quiet head and tail
  // belong to the chunk. The sequencer never inserts individual obstacles.
  const opener = ["welcome", "hops", "bounce", "flight", "tempo"];
  const patterns = {
    welcome: {span:8.5,  beats:[[3.5,"B"],[7,"U"]], power:"shield"},
    hops:    {span:8.25, beats:[[3,"G"],[6.25,"C"]], power:"shield"},
    bounce:  {span:12,   beats:[[3.25,"D"],[6.25,"G"],[9.75,"H"]], power:"magnet"},
    flight:  {span:8.5,  beats:[[3.75,"R"],[6.5,"W"]], power:"extra"},
    tempo:   {span:8.5,  beats:[[3.25,"M"],[5,"B"],[6.75,"G"]], power:"slow"},
    steps:   {span:8,    beats:[[3,"B"],[4.5,"B"],[6.25,"G"]]},
    bob:     {span:7.5,  beats:[[3,"M"],[4.5,"B"],[6,"V"]]},
    islands: {span:8,    beats:[[3,"G"],[4.75,"G"],[6.5,"J"]]},
    runway:  {span:8.75, beats:[[3,"B"],[4.75,"R"],[7.25,"B"]]},
    relay:   {span:7.5,  beats:[[3,"V"],[4.5,"G"],[6,"B"]]},
    lift:    {span:9,    beats:[[3,"G"],[5,"R"],[7.5,"F"]]},
    parade:  {span:9,    beats:[[3,"B"],[4.5,"J"],[6,"B"],[7.5,"G"]]},
    launch:  {span:9,    beats:[[3,"J"],[4.75,"G"],[6.5,"R"]]},
    tunnel:  {span:8.5, beats:[[3,"C"],[4.75,"U"],[6.75,"W"]]},
    canopy:  {span:9, beats:[[3,"U"],[5,"G"],[7,"U"]]},
    switch:  {span:9.5, beats:[[3,"U"],[5,"R"],[7.5,"U"]]},
    convoy:  {span:9.75, beats:[[3,"W"],[4.5,"W"],[6.25,"U"],[8,"C"]]},
    arches:  {span:9, beats:[[3,"U"],[5,"U"],[7,"M"]]},
    freight: {span:9.5, beats:[[3,"C"],[4.75,"G"],[6.5,"U"],[8,"B"]]},
    hangar:  {span:9.75, beats:[[3,"F"],[5,"U"],[7,"R"]]},
    rally:   {span:9, beats:[[3,"W"],[4.75,"C"],[6.5,"U"]]}
  };
  // Interleave a special set piece with two ordinary chunks. Each deck
  // empties in one 24-chunk tour, with a predictable first lesson.
  const specials = {
    express: {span:9,    beats:[[3,"T"],[5.25,"O"],[7.5,"U"]]},
    slalom:  {span:8.5,  beats:[[3,"O"],[5,"U"],[7,"O"]]},
    depot:   {span:9,    beats:[[3,"T"],[4.75,"T"],[7,"G"]]},
    circuit: {span:9.5,  beats:[[3,"G"],[4.75,"O"],[6.5,"F"],[8,"W"]]},
    shuttle: {span:9.5,  beats:[[3,"R"],[5.5,"U"],[7.5,"T"]]},
    orbit:   {span:9,    beats:[[3,"O"],[4.75,"W"],[6.5,"R"]]},
    yard:    {span:9.75, beats:[[3,"C"],[4.75,"T"],[6.5,"U"],[8.25,"J"]]},
    finale:  {span:9.5,  beats:[[3,"V"],[4.75,"T"],[6.5,"O"],[8,"B"]]}
  };
  const ordinary = Object.keys(patterns).filter(name => !opener.includes(name));
  const featured = Object.keys(specials);
  const repeat = [...ordinary,...featured];
  Object.assign(patterns,specials);
  const worlds=["Windmill Way","Balloon Bluff","Star Station","Frosty Peaks","Coral Cove"];
  const gate={bottom:68,top:277};
  const kinds={B:"barrier", G:"gap", R:"gap", U:"overhead", C:"cargo", W:"wheel", T:"train", O:"gate"};
  // Centre heights above ground. The wide approach sweeps narrow smoothly
  // into a guaranteed crossing lane; the sine wave never stops or resets.
  const profiles={
    D:{under:false, omega:2.6, sweep:[26,48],  lane:[26,48]},
    H:{under:true,  omega:3.6, sweep:[138,209],lane:[166,205]},
    M:{under:false, omega:4.5, sweep:[26,116], lane:[26,58]},
    V:{under:true,  omega:5.0, sweep:[95,214], lane:[168,210]},
    J:{under:false, omega:5.6, sweep:[26,152], lane:[28,61]},
    F:{under:true,  omega:6.2, sweep:[64,220], lane:[164,215]}
  };
  const radius=24;
  for (const [code,p] of Object.entries(profiles)) {
    const [lo,hi]=p.lane;
    if (!(radius<=p.sweep[0] && p.sweep[0]<=lo && lo<hi && hi<=p.sweep[1] && p.omega>0) ||
        (p.under ? lo-radius<140 || hi-radius>191 : hi+radius>85))
      throw Error("Unsafe mover profile "+code);
    kinds[code]="mover";
  }
  const spikes={bottom:146, housing:225};
  const powers = ["shield","extra","magnet","slow"];
  const duration = {extra:6, magnet:6, slow:3.75};
  const rate = s => s.power === "slow" ? .625 : 1;
  const stepDuration = s => DT / rate(s);

  // Exit contract: on solid ground with a fresh rocket, at least 0.5 s
  // before the chunk ends. Validate every chunk before it can enter a bag.
  function validate(chunk) {
    if (!chunk.beats.length || !Number.isInteger(chunk.span*120)) throw Error("Bad span");
    let ready = 3;
    for (const [beat,code] of chunk.beats) {
      if (!Number.isInteger(beat*120) || beat < ready || !Object.hasOwn(kinds,code))
        throw Error("Unsafe beat");
      ready = beat + (code === "R" ? 2.25 : 1.5);
    }
    if (chunk.span < ready) throw Error("Missing recovery");
  }
  Object.values(patterns).forEach(validate);

  function chunk(name, start, id, phase, power, order=0) {
    const pattern = patterns[name];
    const items = [];
    const add = (kind, when, y) => items.push({kind, at:start+when, x:position(start+when), y});
    add(pattern.power || power, name === "welcome" ? 1.25 : .5, 56);
    if (name !== "welcome") {
      // Short arcs, a rising line or a full five-star rainbow. Even the
      // highest star is within reach of a single ordinary jump.
      const arcs=[[140,175,140],[125,152,178,198],[130,168,189,168,130]];
      const arc=arcs[start<30 ? 0 : order%3];
      const first=arc.length===3 ? 1.15 : 1.05;
      arc.forEach((y,i)=>add("star",first+i*(1.55-first)/(arc.length-1),y));
    }
    return pattern.beats.map(([beat, code], i) => {
      const at = start + beat, easy = at < 30;
      const motion=profiles[code];
      // Cap single ground obstacles at 0.20 seconds, including low-speed wheels.
      const span = {T:.34, O:.16, U:.34, C:.19, W:Math.min(.20,64/speed(at)),
        G:easy ? .30 : .48, R:1.035, B:easy ? .175 : .20}[code];
      const x = position(at);
      return {
        id:id+i, group:name, start, at, x, w:motion ? 2*radius : position(at+span)-x,
        kind:kinds[code], profile:motion ? code : null, under:!!motion?.under,
        rocket:code==="R", phase:phase + i*Math.PI/2,
        height:code==="T" ? 42 : code==="O" ? gate.bottom : code==="C" ? (easy ? 56 : 80) : code==="W" ? span*speed(at) :
          easy ? 46 : Math.min(70, 54 + Math.floor((at-30)/2)),
        items:i===0 ? items : []
      };
    });
  }

  function course(seed) {
    let state=seed>>>0, index=0, start=0, id=0, queue=[], bag=[], shows=featured.slice(1), gifts=[];
    function random() {
      state = (Math.imul(state,1664525)+1013904223)>>>0;
      return state/4294967296;
    }
    function take(list, options) {
      if (!list.length) list.push(...options);
      return list.splice(Math.floor(random()*list.length),1)[0];
    }
    return function next() {
      if (!queue.length) {
        const n=index++, turn=n-opener.length;
        const name = opener[n] || (turn===0 ? "express" :
          turn%3===0 ? take(shows,featured) : take(bag,ordinary));
        const phase = Math.floor(random()*16)*Math.PI/8;
        queue = chunk(name,start,id,phase,patterns[name].power || take(gifts,powers),n);
        // Change scene only in the quiet approach before a chunk.
        if(n===2 || (n>=3 && n%2===1)) {
          queue[0].stage=n===2 ? 1 : (n+1)/2;
        }
        start += patterns[name].span;
        id += queue.length;
      }
      return queue.shift();
    };
  }

  function moverBody(o,t) {
    const p=profiles[o.profile];
    function centre(dt) {
      const k=Math.max(0,Math.min(1,(dt+1.55)/.70));
      const blend=k*k*(3-2*k);
      const u=.5+.5*Math.sin(dt*p.omega+o.phase);
      const approach=p.sweep[0]+(p.sweep[1]-p.sweep[0])*u;
      const lane=p.lane[0]+(p.lane[1]-p.lane[0])*u;
      return approach+(lane-approach)*blend;
    }
    const dt=t-o.at, y=centre(dt);
    return {x:o.x+radius,y,radius,top:y+radius,bottom:y-radius,
      up:centre(dt+.10)>y, min:p.sweep[0],max:p.sweep[1]};
  }

  function heightAt(o,t) {
    return o.kind==="mover" ? moverBody(o,t).top : o.height;
  }
  function touches(o,s) {
    if (o.kind==="mover") {
      // Nearest point of the robot's box to the actual moving circle.
      const b=moverBody(o,s.time);
      const dx=Math.max(0,Math.abs(s.x-b.x)-HALF);
      const dy=Math.max(0,s.y+6-b.y,b.y-(s.y+96));
      return dx*dx+dy*dy<=b.radius*b.radius;
    }
    if (o.kind==="gate") return s.y+6<gate.bottom || s.y+96>=gate.top;
    // The housing continues to the ceiling. Only the space below is open.
    if (o.kind==="overhead") return s.y + 96 >= spikes.bottom;
    return o.kind!=="gap" && s.y + 6 < heightAt(o,s.time);
  }

  function create(seed, collect = true) {
    const game = {
      seed, stage:0, stageStart:0, next: course(seed), obstacles: [], time: 0, ticks: 0, x: 0, y: 0, vy: 0,
      ground: true, grace: COYOTE, buffer: 0, jumped: false, boosted: false,
      collect, items:[], shield:false, stars:0, power:null, until:0,
      dead: false, score: 0, cleared: 0, events: []
    };
    extend(game);
    return game;
  }
  function extend(s) {
    const list = s.obstacles;
    while (list.length && list[0].x + list[0].w < s.x - 1600) list.shift();
    while (!list.length || list[list.length - 1].x < s.x + 3200) {
      const o=s.next();
      list.push(o);
      if (s.collect) for (const item of o.items) s.items.push({...item});
    }
  }

  function pickups(s) {
    if (s.power && s.ticks >= s.until) {
      s.power=null;
      s.until=0;
      s.events.push("expired");
    }
    for (let i=s.items.length-1;i>=0;i--) {
      const item=s.items[i];
      const star=item.kind==="star";
      const dx=s.x-item.x, dy=s.y+55-item.y;
      if (star && s.power==="magnet" && Math.hypot(dx,dy)<265) {
        item.x+=dx*.14;
        item.y+=dy*.14;
      }
      if (Math.abs(s.x-item.x)<(star ? 30 : 43) && Math.abs(s.y+55-item.y)<(star ? 54 : 68)) {
        if (star) s.stars++;
        else if (item.kind==="shield") s.shield=true;
        else {
          s.power=item.kind;
          s.until=s.ticks+duration[s.power]*120;
        }
        s.events.push(item.kind);
        s.items.splice(i,1);
      } else if (dx>70) s.items.splice(i,1);
    }
  }
  function protect(s,o) {
    o.saved=true;
    s.shield=false;
    s.events.push("saved");
  }
  function launch(s) {
    s.ground = false;
    s.grace = s.buffer = 0;
    s.jumped = true;
    s.vy = JUMP;
    s.events.push("jump");
  }
  function press(s) {
    if (s.dead) return;
    if (s.ground || s.grace > 0) launch(s);
    else if (s.jumped && (!s.boosted || s.power==="extra") && s.y >= 0) {
      if (s.boosted) {
        s.power=null;
        s.until=0;
        s.events.push("extraUsed");
      }
      s.boosted = true;
      // Keep even a third ignition clear of the HUD.
      s.vy = Math.min(BOOST, Math.sqrt(2*GLIDE*Math.max(0,275-s.y)));
      s.events.push("boost");
    } else if (s.vy < 0) s.buffer = BUFFER;
  }
  function step(s) {
    if (s.dead) return;
    s.time = ++s.ticks * DT;
    s.x = position(s.time);
    s.score = Math.floor(s.x / 10);
    extend(s);
    let pit = null;
    for (const o of s.obstacles) {
      if (o.stage>s.stage && s.time>=o.start) {
        s.stage=o.stage;
        s.stageStart=o.start;
        s.events.push("stage");
      }
      if (o.x > s.x + HALF) break;
      if (o.kind === "gap" && !o.saved && s.x > o.x + SOLE && s.x < o.x + o.w - SOLE) pit=o;
    }
    if (pit && s.ground) s.ground = false;
    if (!s.ground) {
      s.grace = Math.max(0, s.grace - DT);
      const oldY = s.y;
      // A longer, flatter rocket arc forgives an early second tap and
      // keeps the robot below the score display on short screens.
      const gravity = s.boosted ? GLIDE : G;
      s.y += s.vy * DT - gravity * DT * DT / 2;
      s.vy -= gravity * DT;
      const rescue = pit && s.shield && !s.grace && s.y <= 0 && s.vy < 0;
      if (rescue) protect(s,pit);
      if (rescue || (!pit && s.y <= 0 && oldY >= 0)) {
        s.y = s.vy = 0;
        s.ground = true;
        s.grace = COYOTE;
        s.jumped = s.boosted = false;
        s.events.push("land");
        if (s.buffer > 0) launch(s);
      }
    }
    s.buffer = Math.max(0, s.buffer - DT);
    if (s.collect) pickups(s);
    if (s.y < -100) s.dead = "gap";
    for (const o of s.obstacles) {
      if (o.x > s.x + HALF) break;
      if (o.x + o.w < s.x - HALF) {
        if (o.id === s.cleared && s.y >= 0) {
          s.cleared++;
          s.events.push("pass");
        }
      } else if (!o.saved && touches(o,s)) {
        if (s.shield) protect(s,o);
        else s.dead = o.kind;
      }
    }
    if (s.dead) s.events.push("crash");
  }
  const api = { create, course, step, press, speed, heightAt, patterns, DT, COYOTE, BUFFER,
    gate, worlds, featured, spikes, profiles, moverBody, opener, repeat, validate, chunk, powers, duration, rate, stepDuration };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Runner = api;
})(globalThis);

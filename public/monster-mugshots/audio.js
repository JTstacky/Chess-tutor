// The Case of the Missing Chin. Original swung detective score for four
// small synthesized voices. Public phases and time are the only musical cues.
(function (out,T,A) {
  'use strict';
  // Each bar has eight swung pulses. Negative numbers scoop up into a note.
  // The reed asks a question and the wooden keys answer on the offbeats.
  const lobby = [
    [45,52,[0,0,64,0,-72,69,0,0]],
    [48,55,[0,64,0,63,62,0,0,0]],
    [50,57,[0,0,65,69,0,62,0,0]],
    [52,47,[0,0,0,59,-68,0,0,0]],
    [45,52,[0,0,64,0,-72,69,0,76]],
    [42,49,[0,0,73,0,69,0,0,0]],
    [47,53,[0,65,0,64,0,62,0,59]],
    [52,44,[-68,0,0,0,0,0,0,0]]
  ];
  const hunt = [
    [45,52,[69,0,0,72,-75,76,0,0]],
    [45,48,[0,0,71,0,69,0,64,0]],
    [50,57,[65,0,0,-69,74,0,72,69]],
    [52,47,[68,0,64,0,0,0,0,63]],
    [45,52,[64,69,0,72,0,-76,0,79]],
    [48,55,[0,0,76,0,74,72,0,0]],
    [47,53,[71,0,0,65,0,62,65,0]],
    [52,44,[-68,0,0,0,0,0,64,68]],
    [50,57,[0,69,74,0,0,0,-77,76]],
    [55,50,[74,0,0,71,0,67,0,0]],
    [48,55,[0,64,0,67,0,76,72,0]],
    [42,49,[-73,0,0,0,69,0,66,0]],
    [47,53,[65,0,0,62,71,0,0,0]],
    [52,47,[0,-68,71,0,76,0,0,64]],
    [45,52,[69,0,0,72,-75,76,0,0]],
    [52,44,[0,65,0,64,0,59,0,68]]
  ];
  const key='monster-mugshots.music';
  let music=true, host=false, asleep=false, live=false, fxOff=false;
  let context, track, output, timer, step=0, next=0, scene='lobby', button;
  const timbres={reed:[1,.12,.41,.04,.1], wood:[1,.27,.035,.21], bass:[1,.39,.16,.05], glass:[1,.03,.04,.18,.02,.06]};
  const waves={};
  try { music=localStorage.getItem(key)!=='off'; } catch {}
  function hidden() { return document.hidden || asleep; }
  function wake() {
    if (hidden()) return false;
    try {
      if (!context) {
        context=T.ears?.() || new (out.AudioContext || out.webkitAudioContext)();
        for(const [name,partials] of Object.entries(timbres))
          waves[name]=context.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]));
        output=context.createGain();
        output.connect(context.destination);
      }
      if (context.state==='suspended' || context.state==='interrupted') context.resume().catch(()=>{});
      return !!output;
    } catch { return false; }
  }
  // Every voice reaches silence before it stops, including at a bar wrap.
  function note(bus,at,voice,midi,length,level,slide=0) {
    const osc=context.createOscillator(), env=context.createGain();
    const hz=440*2**((Math.abs(midi)-69)/12);
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.setValueAtTime(hz*(midi<0 ? .84 : 1),at);
    if (midi<0) osc.frequency.exponentialRampToValueAtTime(hz,at+.042);
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz*slide,at+length*.86);
    const attack=Math.min(length*.21,voice==='reed' ? .027 : .006);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(level,at+attack);
    env.gain.exponentialRampToValueAtTime(.00004,at+length);
    env.gain.linearRampToValueAtTime(0,at+length+.009);
    osc.connect(env).connect(bus);
    osc.start(at);
    osc.stop(at+length+.012);
  }
  function pulse(at) {
    const quiet=scene==='lobby', tense=scene==='hurry';
    const bars=quiet ? lobby : hunt, bar=Math.floor(step/8)%bars.length, i=step%8;
    const [low,high,melody]=bars[bar], pitch=melody[i];
    const beat=60/(quiet?82:tense?132:109);
    const play=(voice,n,len,gain)=>note(track,at,voice,n,beat*len,gain);
    if (i===0 || i===4) play('bass',i===0?low:high,1.14,.071);
    if (!quiet && (i===3 || (i===7 && bar%2))) play('wood',i===3?high:low+12,.4,.026);
    if (pitch) play(bar%4===1 ? 'wood' : 'reed',pitch,melody[i+1] ? .6 : 1.14,.04);
    if (!pitch && (i===3 || (i===6 && bar%2))) {
      play('glass',high+24,.67,.025);
      if (!quiet) play('wood',low+24,.58,.023);
    }
    if (tense && i%2===0) play('wood',i===0 ? 87 : 82,.2,.019);
    step=(step+1)%(bars.length*8);
    next+=beat*(i%2 ? .405 : .595);
  }
  function schedule() {
    if (!track || hidden()) return;
    const now=context.currentTime;
    // Do not catch up a backlog after the browser suspends its timers.
    if (next<now) next=now+.01;
    if (next<now+.145) { try { pulse(next); } catch { fade(); return; } }
    timer=setTimeout(schedule,72);
  }
  function fade() {
    clearTimeout(timer);
    if (!track) return;
    const old=track, t=context.currentTime;
    track=null;
    old.gain.cancelScheduledValues(t);
    old.gain.setTargetAtTime(0,t,.009);
    setTimeout(()=>old.disconnect(),110);
  }
  function playTrack() {
    if (track || !live || !music || !host || hidden() || !context || !output || scene==='quiet') return;
    track=context.createGain();
    track.gain.value=scene==='lobby' ? .79 : .52;
    track.connect(output);
    step=0;
    next=context.currentTime+.025;
    if (scene==='photo') {
      [64,-72,69,76,81].forEach((n,i)=>note(track,next+[0,.08,.19,.24,.38][i],
        i%2 ? 'reed' : 'glass',n,i===4 ? .84 : .34,.076));
      note(track,next+.38,'bass',45,.63,.09);
    } else schedule();
  }
  // A revoked or unavailable audio device must never interrupt the game.
  function start() {
    try { playTrack(); } catch { clearTimeout(timer); track=null; }
  }
  function change(to) {
    if (scene===to) return;
    const speedUp=scene==='hunt' && to==='hurry';
    scene=to;
    if (speedUp && track) return;
    fade();
    start();
  }
  function gesture(e) {
    if (e.target.closest?.('#music') || hidden()) return;
    if ((host && music || !fxOff) && wake()) { live=true; start(); }
  }
  function sleep() {
    asleep=true;
    fade();
    if (output) output.gain.setTargetAtTime(0,context.currentTime,.005);
    if (scene==='photo') scene='quiet';
  }
  function resume() {
    asleep=false;
    if (output) output.gain.setTargetAtTime(1,context.currentTime,.005);
    if (live && !hidden() && wake()) start();
  }
  // Rubber stamp, paper flick, latch, and a pair of hollow wood knocks.
  // The effects channel is local to each screen and does not select notes
  // by part, colour, face, score or gesture location.
  const effects={
    tap:  [['wood',68,.079,.075,.56],['glass',85,.035,.019,1,.023]],
    card: [['wood',57,.11,.073,1.37],['reed',80,.075,.047,.54,.023]],
    good: [['wood',53,.15,.098,.63],['glass',82,.18,.051,.8,.063]],
    oops: [['bass',55,.24,.088,.48]],
    win:  [['reed',-62,.23,.069],['wood',74,.27,.081,1,.112],['glass',81,.41,.055,1,.28]],
    lose: [['reed',62,.28,.069,.63],['wood',55,.18,.04,.8,.185]],
    turn: [['wood',70,.11,.069],['wood',77,.14,.055,1,.083]]
  };
  const sounds=Object.fromEntries(Object.entries(effects).map(([k,pattern])=>[k,()=>{
    if (fxOff || hidden() || !wake()) return;
    try {
      const t=context.currentTime+.004;
      for(const [v,n,d,level,bend,offset] of pattern) note(output,t+(offset||0),v,n,d,level,bend);
    } catch {}
  }]));
  const mark=A.p('M7 6L24 2V20H21V9L10 12V23H7Z',A.milk)+
    A.p('M10 20C5 16 -2 23 2 26Q9 29 10 23Z M24 17C18 14 12 20 17 23Q24 25 24 19Z',A.milk);
  function paint() {
    button.setAttribute('aria-label',music?'Turn music off':'Turn music on');
    button.setAttribute('aria-pressed',String(music));
    button.innerHTML=A.svg('-2 -2 32 32',mark+(music?'':A.line('M2 2L26 26',7,A.ink)+A.line('M2 2L26 26',4,'#ff805d')));
  }
  function attach() {
    const state=out.__table.state();
    host=state.host ?? (state.up===null || out.TGLan?.now?.().host===true);
    if (host) {
      document.body.classList.add('band');
      button=document.createElement('button');
      button.id='music';
      paint();
      document.getElementById('mute').before(button);
      button.onclick=()=>{
        music=!music;
        try { localStorage.setItem(key,music?'on':'off'); } catch {}
        if (music && wake()) { live=true; start(); } else fade();
        paint();
      };
    }
    document.addEventListener('pointerdown',gesture,true);
    document.addEventListener('keydown',gesture,true);
    document.addEventListener('visibilitychange',()=>document.hidden ? sleep() : resume());
    out.addEventListener('pagehide',sleep);
    out.addEventListener('pageshow',resume);
  }
  // Older table builds read their effects directly from the shared object.
  if (!T.ears && T.SND && !Object.isFrozen(T.SND)) Object.assign(T.SND,sounds);
  out.MugAudio={sounds,attach,muted:off=>{fxOff=off;},change};
})(window,TGTable,MugArt);

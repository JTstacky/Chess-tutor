(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const game = $("game"), field = $("field"), action = $("action");
  const sound = $("sound"), pause = $("pause");
  const art = Studio($("scene"));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const how = matchMedia("(pointer: coarse)").matches ? "Tap to jump" : "Tap or Space to jump";
  const read = key => {
    try { return localStorage.getItem("rocket-stumpy." + key); }
    catch { return null; }
  };
  const write = (key, value) => {
    try { localStorage.setItem("rocket-stumpy." + key, String(value)); }
    catch { /* Keep the session playable in private or restricted windows. */ }
  };
  let muted = read("muted") === "true";
  let best = Number(read("best")) || 0;
  let ctx, gain;
  const sounds = {
    star: [[1050,.11],[1568,.08,.03]],
    pickup: [[495,.105],[660,.11,.07],[990,.19,.14]],
    saved: [[880,.13,0,540],[580,.2,.06,1060]],
    start: [[392, .095], [523, .11, .08], [784, .16, .16]],
    jump: [[350, .13, 0, 760]], boost: [[180, .2, 0, 980], [520,.18,.075,1300]],
    land: [[145,.065,0,82]], pass: [[825,.085],[1100,.095,.055]],
    medal: [[523,.13],[659,.13,.09],[784,.22,.18]],
    crash: [[392,.14,0,315],[294,.14,.12,250],[196,.28,.23,147]]
  };
  function enableSound() {
    if (muted) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        gain = ctx.createGain();
        gain.connect(ctx.destination);
      }
      gain.gain.value = .075;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch { ctx = null; }
  }
  function play(name) {
    if (!ctx || muted) return;
    for (const [frequency, duration, after = 0, to = frequency] of sounds[name]) {
      const at = ctx.currentTime + after;
      const oscillator = ctx.createOscillator(), volume = ctx.createGain();
      oscillator.type = name === "pass" ? "sine" : "triangle";
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(1, at + .008);
      volume.gain.exponentialRampToValueAtTime(.001, at + duration);
      oscillator.connect(volume).connect(gain);
      oscillator.start(at); oscillator.stop(at + duration);
    }
  }
  function toggleSound() {
    muted = !muted;
    if (muted && gain) gain.gain.value = 0;
    write("muted", muted);
    sound.setAttribute("aria-pressed", String(!muted));
    if (!muted) { enableSound(); play("pass"); }
  }

  let mode = "ready", run, last, accumulator = 0, lockedUntil = 0, lastScore;
  let dirty = true, painted = -Infinity;
  const anim = {time:0, reduced:motion.matches, bits:[], jump:0, boost:0, land:0, award:0, notice:0};
  const feedback = {shield:"Shield on!", extra:"Extra boost!", magnet:"Star magnet!",
    slow:"Slow motion!", saved:"Shield save!", extraUsed:"Bonus boost!", expired:"Back to normal"};
  function reset() {
    run = Runner.create(Math.floor(Math.random() * 4294967296));
    anim.bits.length = 0;
    anim.pitch = anim.jump = anim.boost = anim.land = anim.award = anim.notice = 0;
    lastScore = 0;
    $("score").textContent = "0";
    $("stars").textContent = "0";
  }
  function burst(n, x, y, hot = false) {
    if (anim.reduced) return;
    for (let i=0;i<n;i++) {
      const life = .22 + Math.random() * .31;
      anim.bits.push({
        x:run.x+x, y, vx:(Math.random()-.66)*127, vy:(hot?130:-28)-Math.random()*81,
        life,max:life,size:4+Math.random()*10,star:hot && i%3===0,
        color:hot ? ["#fff796","#ff862e","#fffde3"][i%3] : "#fffde3cd"
      });
    }
  }
  function animate(dt) {
    anim.time += dt;
    anim.pitch += (Math.tanh(run.vy/340)-anim.pitch)*(1-Math.exp(-dt/.055));
    for(const [key,duration] of [["jump",.16],["land",.15],["boost",.34],["award",1.15],["notice",1.2]]) {
      anim[key] = Math.max(0,anim[key]-dt/duration);
    }
    for(const p of anim.bits) {
      p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 180*dt;
    }
    if (anim.bits.length) anim.bits = anim.bits.filter(p => p.life>0);
  }
  function record() {
    if (run.score > best) {
      best = run.score;
      $("best").textContent = best;
      write("best",best);
    }
  }
  function setMode(next) {
    mode = next;
    dirty = true;
    game.dataset.mode = next;
    last = performance.now();
    accumulator = 0;
    const playing = next === "running";
    field.hidden = pause.hidden = !playing;
    $("menu").hidden = playing;
    if (playing) {
      field.focus({preventScroll:true});
      $("status").textContent = "Running. Tap or press Space to jump. Again to boost! Run under purple spikes.";
      return;
    }
    const lost = next === "over";
    const headline = lost ? (run.score > best ? "New best!" : "Nice try!") : "Paused";
    record();
    $("result").hidden = false;
    $("headline").textContent = headline;
    $("summary").textContent = run.score + " m  ·  Best " + best + " m";
    $("label").textContent = lost ? "Play again" : "Resume";
    const spikes=run.dead==="overhead";
    const flier=run.dead==="mover" && run.obstacles.find(o=>o.id===run.cleared);
    const hint=spikes ? ["Purple spikes","Run under them!"] :
      flier ? ["Spiky bot",flier.under ? "Run under it!" : "Jump over it!"] :
      run.dead==="gate" ? ["Star gate","Jump once!"] :
      run.dead==="train" ? ["Toy train","Jump over it!"] : null;
    $("how").textContent=hint ? hint[0] : how;
    $("tip").textContent=hint ? hint[1] : "Again to boost!";
    $("status").textContent=headline+" "+$("summary").textContent+(hint ? " "+hint.join(". ") : "");
    action.focus({preventScroll:true});
    if (lost) lockedUntil = last + 350;
  }
  function activate() {
    if (performance.now() < lockedUntil) return;
    enableSound();
    if (mode === "running") {
      Runner.press(run);
      return;
    }
    if (mode === "over") reset();
    if (mode !== "paused") play("start");
    setMode("running");
  }
  function pauseGame() {
    if (mode === "running") setMode("paused");
  }
  function step() {
    Runner.step(run);
    if (run.score !== lastScore) {
      lastScore = run.score;
      $("score").textContent = run.score;
      if (run.score % 100 === 0 && !run.dead) {
        play("medal");
        anim.award = 1;
        anim.awardText = run.score + " m!";
      }
    }
    for (const e of run.events) {
      if (e==="stage") $("status").textContent=Runner.worlds[run.stage%Runner.worlds.length];
      if (feedback[e]) {
        anim.notice=1;
        anim.message=feedback[e];
        anim.symbol=e==="saved" ? "shield" : e==="extraUsed" ? "extra" : e;
        $("status").textContent=feedback[e];
        if (Runner.powers.includes(e)) play("pickup");
      }
      if (sounds[e]) play(e);
      if (e === "star") {
        $("stars").textContent = run.stars;
        burst(4,0,-run.y-68,true);
        if(run.stars%5===0 && run.stars<=15) {
          anim.award=1;
          anim.awardText=run.stars===5 ? "Star trail!" : run.stars===10 ? "Twin trail!" : "Triple trail!";
          $("status").textContent=anim.awardText;
        }
      }
      if (e === "jump") { anim.jump=1; anim.land=0; burst(6,0,0); }
      if (e === "land") { anim.land=1; burst(9,0,-3); }
      if (e === "boost") { anim.boost=1; anim.jump=1; burst(16,-36,-run.y-18,true); }
      if (e === "crash") { anim.boost=0; setMode("over"); }
    }
    run.events.length = 0;
    // A puff at toe-off every half-cycle, tied to distance even during slow motion.
    if (run.ground && (run.x+56-20.16)%56 < Runner.speed(run.time)*Runner.DT) burst(2,-23,-3);
    if (anim.boost>0 && run.ticks%4===0) burst(2,-40,-run.y+3,true);
  }
  function frame(now) {
    const elapsed = Math.min(.1, Math.max(0,(now-last)/1000));
    last = now;
    if (mode === "running") {
      accumulator += elapsed;
      while (mode==="running" && accumulator >= Runner.stepDuration(run)) {
        accumulator -= Runner.stepDuration(run);
        animate(Runner.DT);
        step();
      }
    } else if (mode==="ready") animate(elapsed);
    // Leave static screens alone, and let the attract screen idle at 30 fps.
    if (dirty || mode === "running" ||
        (mode === "ready" && !anim.reduced && now-painted >= 32)) {
      art.render(run, mode, anim);
      painted = now;
      dirty = false;
    }
    requestAnimationFrame(frame);
  }

  // Gameplay uses primary pointer down only. Menu controls use native click
  // only, so the compatibility click after a touch never becomes a boost.
  game.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest("#pause,#sound,#action")) return;
    if (mode === "paused") return;
    e.preventDefault();
    activate();
  });
  field.addEventListener("click", e => { if (e.detail === 0 && mode === "running") activate(); });
  action.addEventListener("click", () => { if (mode !== "running") activate(); });
  pause.addEventListener("click", pauseGame);
  sound.addEventListener("click", e => {
    toggleSound();
    if (e.detail) (mode==="running" ? field : action).focus({preventScroll:true});
  });
  window.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!["Space","ArrowUp","KeyW","Enter","KeyP","Escape","KeyM"].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code==="KeyM") { toggleSound(); return; }
    if (e.code==="KeyP" || e.code==="Escape") {
      if (mode==="paused") activate();
      else pauseGame();
      return;
    }
    if (e.code==="Enter" || e.code==="Space") {
      if (e.target === pause) { pauseGame(); return; }
      if (e.target === sound) { toggleSound(); return; }
    }
    activate();
  });
  window.addEventListener("blur",pauseGame);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseGame(); });
  window.addEventListener("pagehide", record);
  window.addEventListener("resize", () => {
    art.resize();
    dirty = true;
  });
  motion.addEventListener("change", () => {
    anim.reduced = motion.matches;
    dirty = true;
    anim.bits.length = 0;
  });
  $("how").textContent = how;
  sound.setAttribute("aria-pressed", String(!muted));
  $("best").textContent = best;
  reset();
  art.resize();
  last = performance.now();
  requestAnimationFrame(frame);
})();

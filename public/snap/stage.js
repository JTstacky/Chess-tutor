// Local presentation for Snap. TGTable still owns turns,
// seats, readiness, preferences, link traffic, winners and rematch buttons.
(function () {
  'use strict';
  const $ = q => document.querySelector(q);
  // Retain the original wire vocabulary so a tablet on the prior build can
  // display every key dealt here. A legacy host can send any of its 23 keys.
  const keys = 'cat dog bear panda rabbit fox pig frog mouse koala lion tiger monkey elephant owl penguin chick cow octopus whale turtle unicorn dino'.split(' ');
  window.TGArt = { svg: () => '', tint: () => '', name: () => '' };
  function deck(names, face, back) {
    const kinds = keys.slice(0, names.length), assigned = new Map();
    function index(k) {
      if (!assigned.has(k)) {
        const own = kinds.indexOf(k), used = new Set(assigned.values());
        assigned.set(k, own >= 0 && !used.has(own) ? own : kinds.findIndex((_, i) => !used.has(i)));
      }
      return assigned.get(k);
    }
    return { kinds, back, reset: () => assigned.clear(), index,
      name: k => names[index(k)], face: (k, label = true) => face(index(k), label) };
  }

  // A short cue bank lives in this page's single runner audio context.
  // Synthesis, envelopes, timbre and mixing levels are in bass.js.
  function voiceBank(synth) {
    const buffers = new Map(), active = new Set();
    let bus;
    function play(key) {
      if (TGTable.quiet() || document.hidden || active.size >= 8) return;
      try {
        const ctx = TGTable.ears();
        if (!bus) {
          bus = ctx.createGain();
          bus.connect(ctx.destination);
        }
        if (!buffers.has(key)) {
          const samples = synth(key, ctx.sampleRate);
          const b = ctx.createBuffer(1, samples.length, ctx.sampleRate);
          b.getChannelData(0).set(samples);
          buffers.set(key, b);
        }
        const sound = ctx.createBufferSource();
        sound.buffer = buffers.get(key);
        sound.connect(bus);
        sound.onended = () => { active.delete(sound); sound.disconnect(); };
        active.add(sound);
        sound.start();
      } catch { /* A silent tablet can still play. */ }
    }
    function hush() {
      if (!bus) return;
      const t = bus.context.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + .008);
      for (const source of active) source.stop(t + .009);
      active.clear();
      bus.gain.setValueAtTime(1, t + .011);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
    addEventListener('pointerdown', () => {
      if (!TGTable.quiet()) try { TGTable.ears(); } catch { /* optional */ }
    }, { passive: true });
    const sounds = {};
    for (const key of ['tap', 'card', 'good', 'oops', 'win', 'lose', 'turn']) sounds[key] = () => play(key);
    return { sounds, play, hush };
  }

  // Recent waiting rooms colour linked players by their tablet's seat.
  // Solo play keeps the rooftop palette for both seats.
  function colour(ctx, i) {
    const id = ctx.seats[i].from || (i === 0 && ctx.seats.some(s => s.from) ? 'h' : '');
    return id && window.TGLan?.colour?.(id);
  }
  function run(game, design) {
    const { cards, audio } = design;
    let current, snapshot;
    function draw(ctx, v) {
      const fresh = ctx.root !== current?.root;
      if (fresh) cards.reset();
      current = ctx;
      snapshot = v;
      const line = $('#seats');
      line.dataset.count = ctx.seats.length;
      ctx.seats.forEach((seat, i) => {
        const tag = line.children[i], n = v.won[i];
        const paint = colour(ctx, i);
        if (paint) tag.style.setProperty('--seat', paint);
        tag.querySelector('span').textContent = seat.name;
        tag.classList.toggle('me', i === ctx.me && seat.name !== 'You');
        tag.classList.toggle('away', !!seat.away);
        tag.setAttribute('aria-label', seat.name + (i === ctx.me ? ', you' : '') + ', ' + n + ' ' + design.unit(n));
      });
      game.draw(ctx, v, fresh);
    }
    TGTable.run({ ...game, sounds: audio.sounds, score: v => v.won, draw });
    const home = $('header a'), mute = $('#mute');
    home.innerHTML = design.home;
    home.setAttribute('aria-label', 'Back to Teng Games');
    mute.addEventListener('click', () => { if (TGTable.quiet()) audio.hush(); });
    const main = $('#main');
    function decorate() {
      const lobby = main.querySelector('.lobby:not([data-art])');
      if (lobby) {
        lobby.dataset.art = 'ready';
        const pals = lobby.querySelector('.pals');
        pals.previousElementSibling.remove();
        pals.remove();
        lobby.querySelectorAll('.crowd span').forEach((s,i) => {
          const paint = window.TGLan?.colour?.(i || 'h');
          if (paint) s.style.color = paint;
        });
        design.lobby(lobby);
      }
      const end = main.querySelector('.over:not([data-art])');
      if (end && current) {
        end.dataset.art = 'done';
        // Retain the runner's result copy, including ties, shared wins and
        // other players' rematch requests. Keep real names as text.
        design.finish(end, current, snapshot);
      }
    }
    new MutationObserver(decorate).observe(main, { childList: true });
    decorate();
  }
  window.CardStage = { run, deck, voiceBank, colour };
})();

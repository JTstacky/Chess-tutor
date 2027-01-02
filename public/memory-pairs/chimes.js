// A rubbed edge, a soft impact and a resonant block, all made at play time.
// Share the table context so the app's background/suspend and mute still apply.
(() => {
  'use strict';
  let context, output, paper;
  const muted = () => TGTable.quiet ? TGTable.quiet() :
    document.querySelector('#mute')?.getAttribute('aria-pressed') === 'true';
  function soundLevel() {
    if (!output) return;
    const t = context.currentTime;
    output.gain.cancelScheduledValues(t);
    output.gain.setTargetAtTime(muted() ? 0 : .68, t, .008);
  }
  function begin() {
    if (muted()) return false;
    if (!context) {
      context = TGTable.ears ? TGTable.ears() : new AudioContext();
      output = context.createGain();
      output.gain.value = .68;
      output.connect(context.destination);
    }
    // Live audio can be suspended by the webview. Offline rendering has its own clock.
    if (context.state === 'suspended' && !context.startRendering) context.resume().catch(() => {});
    return true;
  }

  function envelope(voice, at, attack, peak, decay) {
    const volume = context.createGain(), level = volume.gain;
    level.setValueAtTime(0, at);
    level.linearRampToValueAtTime(peak, at + attack);
    level.exponentialRampToValueAtTime(.00002, at + attack + decay);
    voice.connect(volume).connect(output);
  }

  function rustle(delay, frequency, duration, volume) {
    if (!paper) {
      paper = context.createBuffer(1, Math.ceil(context.sampleRate * .34), context.sampleRate);
      const data = paper.getChannelData(0);
      let seed = 81;
      for (let i=0; i<data.length; i++) {
        seed = Math.imul(seed, 16807) >>> 0;
        data[i] = seed / 2147483648 - 1;
      }
    }
    const source = context.createBufferSource(), filter = context.createBiquadFilter();
    const t = context.currentTime + delay;
    source.buffer = paper;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(frequency * .42, t + duration);
    filter.Q.value = .82;
    source.connect(filter);
    envelope(filter, t, duration * .2, volume, duration * .8);
    source.start(t); source.stop(t + duration + .01);
  }

  function block(hz, delay, strength, length) {
    const t = context.currentTime + delay;
    // The wood's bending modes are inharmonic. The high ones fade first.
    for (const [ratio, amplitude, life] of [[1,1,1],[2.73,.22,.45],[5.44,.09,.19],[.51,.15,.14]]) {
      const tone = context.createOscillator();
      tone.frequency.setValueAtTime(hz * ratio * 1.036, t);
      tone.frequency.exponentialRampToValueAtTime(hz * ratio, t + .019);
      envelope(tone, t, .004, strength * amplitude, length * life);
      tone.start(t); tone.stop(t + length * life + .012);
    }
    rustle(delay, hz * 2.2, .036, strength * .43);
  }
  const sounds = {
    tap()  { block(412, 0, .076, .18); },
    card() { rustle(0,2840,.16,.10); rustle(.071,1470,.115,.081); block(186,.16,.055,.14); },
    turn() { block(516,.08,.091,.37); },
    good() { block(594,.13,.132,.64); block(893,.24,.092,.78); },
    oops() { rustle(.24,1270,.19,.09); block(224,.28,.082,.38); },
    win() {
      if (!document.querySelector('.over:empty')) {
        rustle(0,1860,.27,.095); block(358,.06,.092,.38); return;
      }
      block(448,0,.128,1.25); block(674,.052,.099,1.36);
      block(902,.14,.085,1.4); rustle(.08,2910,.32,.075);
    },
    lose() { block(342,.015,.113,.82); block(512,.085,.082,.96); }
  };
  for (const [name, play] of Object.entries(sounds)) {
    sounds[name] = () => {
      try { if (begin()) play(); } catch { /* Silent play on webviews without audio. */ }
    };
  }
  function install() {
    const mute = document.getElementById('mute');
    mute.addEventListener('click', soundLevel);
    // Tables before the sounds hook use their page's SND object directly.
    if (!TGTable.ears) Object.assign(TGTable.SND, sounds);
  }
  window.PaperSound = { sounds, install };
})();

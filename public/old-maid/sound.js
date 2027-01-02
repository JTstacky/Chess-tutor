// All sounds are made here from friction, a flexing edge and short resonances.
// Each cue is printed into a mono buffer on first use at the device sample rate.
(function () {
  'use strict';
  const table = TGTable;
  const durations = { tap: .11, slide: .17, flip: .26, riffle: .54, pair: .55,
    wait: .18, turn: .36, win: .78, finish: .63 };
  function render(cue, sampleRate) {
    const data = new Float32Array(Math.ceil(durations[cue] * sampleRate));
    const tau = Math.PI * 2;
    let seed = 0x216d;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    // The difference of two smoothed noise bands. As the card travels the
    // pressure increases, catches briefly on the cloth, and falls away.
    function brush(at, duration, high, low, gain, bend) {
      const n = Math.ceil(duration * sampleRate), start = Math.round(at * sampleRate);
      let a = 0, b = 0;
      const q = 1 - Math.exp(-tau * low / sampleRate);
      for (let i = 0; i < n; i++) {
        const u = i / n, f = high * (1 + bend * u);
        a += (random() - a) * (1 - Math.exp(-tau * f / sampleRate));
        b += (a - b) * q;
        const pressure = Math.sin(Math.PI * u) * (.86 + .14 * Math.cos(34 * u + u * u * 19));
        data[start + i] += (a - b) * gain * pressure * (1 - .38 * u);
      }
    }
    function ring(at, hz, duration, gain, drift = 0, rise = .003) {
      const n = Math.ceil(duration * sampleRate), start = Math.round(at * sampleRate);
      for (let i = 0; i < n; i++) {
        const t = i / sampleRate, u = i / n;
        const env = Math.min(t / rise, 1) * Math.exp(-6.7 * u) * (1 - u);
        data[start + i] += gain * env * Math.sin(tau * t * (hz + drift * u));
      }
    }
    function edge(at, size, strength) {
      brush(at, .029 * size, 4100, 1200, .125 * strength, -.67);
      ring(at, 560 / size, .061 * size, .048 * strength, -172, .0015);
      ring(at + .002, 1490 / size, .032 * size, .019 * strength, -320, .001);
    }
    function land(at, gain) {
      ring(at, 171, .118, .085 * gain, -53);
      ring(at + .004, 304, .071, .037 * gain, -36);
      brush(at, .048, 2230, 320, .16 * gain, -.6);
    }
    // A padded wooden key. Its overtones decay well before the fundamental.
    function note(at, hz, gain, duration) {
      ring(at, hz, duration, gain, -.8, .006);
      ring(at, hz * 2.015, duration * .55, gain * .21, -1.1, .004);
      ring(at, hz * 4.18, duration * .23, gain * .13, -3, .002);
      brush(at, .018, 1500, 500, gain * .48, -.24);
    }
    switch (cue) {
      case 'tap':
        edge(0, 1.23, .65);
        ring(.001, 339, .1, .047);
        break;
      case 'slide':
        brush(0, .124, 1380, 420, .14, .92);
        brush(.048, .108, 3150, 1380, .089, -.62);
        edge(.096, .91, .36);
        break;
      case 'flip':
        brush(0, .095, 1200, 390, .135, 1.52);
        edge(.049, .74, .88);
        ring(.056, 460, .079, .046, -257);
        brush(.081, .094, 3600, 890, .11, -.72);
        land(.132, .72);
        break;
      case 'riffle':
        brush(0, .089, 1320, 420, .088, .7);
        for (let i = 0; i < 13; i++) {
          const u = i / 12;
          edge(.053 + .321 * (1.39 * u - .39 * u * u) + random() * .003,
            1.16 - u * .36 + random() * .086, .43 + .27 * Math.sin(Math.PI * u));
        }
        land(.41, .86);
        break;
      case 'pair':
        land(0, .84);
        land(.076, 1.03);
        note(.099, 587.33, .072, .29);
        note(.193, 879.99, .058, .35);
        break;
      case 'wait':
        brush(.015, .149, 1480, 360, .085, -.35);
        break;
      case 'turn':
        note(0, 440, .049, .24);
        note(.068, 659.25, .038, .28);
        break;
      case 'win':
        note(0, 293.66, .06, .46);
        note(.067, 739.99, .049, .34);
        note(.192, 554.37, .059, .43);
        note(.276, 880, .044, .49);
        break;
      case 'finish':
        note(0, 329.63, .053, .36);
        note(.108, 493.88, .042, .4);
        note(.185, 587.33, .036, .41);
        break;
    }
    return data;
  }

  let audio, master, muted = false;
  try { muted = !!JSON.parse(localStorage.getItem('tg.table.mute')); } catch { /* optional storage */ }
  const quiet = () => table.quiet ? table.quiet() : muted;
  const active = new Set(), buffers = new Map();
  function context() {
    if (!audio) {
      audio = table.ears ? table.ears() : new (window.AudioContext || window.webkitAudioContext)();
      master = audio.createGain();
      master.gain.value = .78;
      master.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }
  function play(cue) {
    if (quiet() || document.hidden || active.size >= 5) return;
    try {
      const ctx = context();
      if (!buffers.has(cue)) {
        const samples = render(cue, ctx.sampleRate);
        const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
        buffer.getChannelData(0).set(samples);
        buffers.set(cue, buffer);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffers.get(cue);
      source.connect(master);
      source.onended = () => { active.delete(source); source.disconnect(); };
      source.start();
      active.add(source);
    } catch { /* Cards and timers also work on a silent device. */ }
  }
  function silence() {
    if (!audio) return;
    const t = audio.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + .008);
    for (const source of active) source.stop(t + .009);
    active.clear();
    master.gain.setValueAtTime(.78, t + .011);
  }
  function toggle() {
    // In the original runner the mute flag is private. Mirror its toggle
    // before the runner plays the button cue, even without localStorage.
    if (!table.quiet) muted = !muted;
    if (!table.quiet ? muted : !table.quiet()) silence();
  }
  addEventListener('pointerdown', () => {
    if (!quiet()) try { context(); } catch { /* audio unavailable */ }
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });

  const sounds = {
    tap: () => play('tap'), card: () => play('slide'), good: () => play('pair'),
    oops: () => play('wait'), turn: () => play('turn'), win: () => play('win'), lose: () => play('finish'),
  };
  // Build 11 closes over this page's SND object. Later runners install
  // the same callbacks through run({ sounds }) and own the audio context.
  if (!table.ears) Object.assign(table.SND, sounds);
  window.MaidSound = { sounds, quiet, toggle, flip: () => play('flip'), riffle: () => play('riffle') };
})();

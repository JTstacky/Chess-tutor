// Hand-built foley. Modal resonators for wood, brass and air, filtered noise
// for canvas, powder and surf. One short mono buffer per effect, no samples.
(function () {
  'use strict';
  const rate = 24000, tau = 2 * Math.PI;
  const duration = { tap: .17, move: .31, mix: .55, ready: .59, turn: .85,
    miss: 1.12, hit: .98, sink: 1.94, win: 2.38, loss: 1.79 };
  function synth(name, variant = 0) {
    let seed = 452281 + variant * 13391;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const wave = new Float32Array(Math.ceil(rate * duration[name]));
    const offset = t => Math.floor(t * rate);
    function mode(time, hz, volume, length, bend = 0, rise = .003) {
      let phase = 0;
      const start = offset(time), count = Math.min(wave.length - start, offset(length));
      const fall = Math.exp(-6 / count), attack = rise * rate;
      for (let i = 0, a = volume; i < count; ++i, a *= fall) {
        phase += tau * (hz + bend * i / count) / rate;
        wave[start + i] += Math.sin(phase) * a * Math.min(1, i / attack);
      }
    }
    function air(t, len, low, high, volume, rise = .005) {
      const lp = 1 - Math.exp(-tau * low / rate), hp = 1 - Math.exp(-tau * high / rate);
      const start = offset(t), count = Math.min(wave.length - start, offset(len)), attack = rise * rate;
      let slow = 0, fast = 0;
      for (let i = 0; i < count; i++) {
        const n = random() * 2 - 1;
        slow += (n - slow) * lp;
        fast += (n - fast) * hp;
        wave[start + i] += (fast - slow) * volume * Math.min(i / attack, 1) * (1 - i / count) ** 2;
      }
    }
    function block(t, f, gain) {
      air(t, .051, 210, 2500, gain * .45);
      mode(t, f, gain, .147, -f * .13);
      mode(t, f * 2.63, gain * .38, .08, -7);
      mode(t, f * 4.08, gain * .15, .055);
    }
    function bell(t, gain) {
      for (const [f, a, d] of [[580, 1, .75], [587, .35, .69], [1167, .22, .61], [1536, .16, .4], [2518, .056, .24]]) {
        mode(t, f, gain * a, d, -1, .006);
      }
      air(t, .045, 750, 4100, gain * .22);
    }
    function water(t, gain) {
      air(t, .46, 65, 820, gain * 1.5, .018);
      air(t + .038, .67, 335, 3400, gain * .7, .096);
      air(t + .16, .54, 1400, 6300, gain * .28, .145);
      for (let i = 0; i < 11; i++) {
        const f = 310 + random() * 910;
        mode(t + .03 + random() * .65, f, gain * (145 / f), .055 + random() * .12, f * .78, .004);
      }
    }
    function gun() {
      block(0, 172, .11);
      air(.012, .54, 28, 570, .57);
      mode(.013, 117, .155, .27, -91);
      mode(.014, 63, .088, .54, -29);
      air(.028, .165, 500, 2800, .105);
      air(.12, .39, 160, 610, .21, .07);
    }
    switch (name) {
      case 'tap': block(0, 358 + variant * 28, .112); break;
      case 'move': air(0, .21, 300, 1900, .14, .038); block(.101, 205, .124); break;
      case 'mix':
        for (let i = 0; i < 3; i++) {
          air(.12 * i, .258, 95, 1370, .25, .042);
          block(.102 + .12 * i, 182 + random() * 70, .085);
        }
        break;
      case 'ready': block(0, 192, .125); air(.025, .51, 135, 1365, .24, .065); block(.23, 364, .069); break;
      case 'turn': bell(.032, .074); break;
      case 'miss': gun(); water(.191, .26); break;
      case 'hit':
      case 'sink':
        gun();
        block(.188, 142, .19);
        air(.189, .39, 117, 1033, .48);
        mode(.2, 88, .111, .62, -42);
        for (let i = 0; i < 5; i++) block(.21 + random() * .3, 214 + random() * 306, .054);
        if (name === 'sink') {
          mode(.36, 243, .064, .78, -114, .1);
          mode(.358, 151, .08, .96, -54, .121);
          water(.57, .236);
          water(1.02, .18);
        }
        break;
      case 'win':
        // Steam whistle opening over the water, then the ship's bell.
        water(0, .17);
        air(.12, 1.56, 200, 1200, .13, .26);
        for (const f of [185, 188, 277]) for (const h of [1, 2, 3, 5]) {
          mode(.14, f * h, .141 / h, 1.89, 3 * h, .156);
        }
        bell(1.31, .069);
        break;
      case 'loss': water(.03, .18); mode(.12, 126, .097, 1.42, -28, .11); water(.74, .132); break;
    }
    for (let i = 0; i < wave.length; i++) {
      const v = wave[i] * Math.min(1, (wave.length - i) / 420);
      wave[i] = v / (1 + 1.7 * Math.abs(v));
    }
    return wave;
  }
  if (typeof module !== 'undefined') { module.exports = { synth, duration, rate }; return; }
  const bank = new Map(), playing = new Set();
  let ctx, mute = false, variation = 0;
  try { mute = !!JSON.parse(localStorage.getItem('tg.table.mute')); } catch { /* defaults */ }
  function quiet() {
    for (const source of playing) { try { source.stop(); } catch { /* finished */ } }
    playing.clear();
  }
  function unlock() {
    if (mute || document.hidden) return;
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { /* The game can run silently. */ }
  }
  function play(name) {
    if (mute || document.hidden || !duration[name]) return;
    unlock();
    if (!ctx) return;
    try {
      const alt = name === 'tap' ? variation++ % 2 : 0, key = name + alt;
      if (!bank.has(key)) {
        const pcm = synth(name, alt), buffer = ctx.createBuffer(1, pcm.length, rate);
        buffer.getChannelData(0).set(pcm);
        bank.set(key, buffer);
      }
      if (playing.size >= 5) playing.values().next().value.stop();
      const s = ctx.createBufferSource();
      s.buffer = bank.get(key);
      s.connect(ctx.destination);
      s.onended = () => { playing.delete(s); s.disconnect(); };
      playing.add(s);
      s.start();
    } catch { /* Device audio may be unavailable. */ }
  }
  function toggle() {
    mute = !mute;
    try { localStorage.setItem('tg.table.mute', JSON.stringify(mute)); } catch { /* session only */ }
    if (mute) quiet();
    else play('tap');
  }
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('pagehide', quiet);
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  window.SeaSound = { play, muted: () => mute, toggle };
})();

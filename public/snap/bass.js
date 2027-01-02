// Rooftop percussion. Bend a short membrane down to its resting pitch and
// mix in a separate band of scuffed vinyl. No samples or external audio.
window.SnapBass = CardStage.voiceBank((key, rate) => {
  const count = t => Math.round(t * rate);
  const duration = { tap:.083, card:.145, turn:.18, good:.47, oops:.28, win:.88, lose:.54 };
  const out = new Float32Array(count(duration[key]));
  const tau = 2 * Math.PI;
  let seed = 1911;
  function hit(at, len, pitch, thump, grit, slide = 0) {
    let fast = 0, slow = 0, phase = 0;
    const n = count(len), start = count(at);
    for (let i = 0; i < n && start+i < out.length; i++) {
      const u = i/n, t = i/rate;
      const env = Math.min(t * 630, 1, (len-t) * 96) * Math.exp(-4.3 * u);
      phase += tau / rate * (pitch * (1 + 1.7 * Math.exp(-t*95)) + u * slide);
      const skin = Math.sin(phase) + .53*Math.sin(phase*2.027) + .16*Math.sin(phase*3.9);
      seed = (1664525 * seed + 1013904223) >>> 0;
      const fuzz = seed/2147483648 - 1;
      fast += Math.min(1, (16000 + slide*u*28) / rate) * (fuzz - fast);
      slow += 2600/rate * (fast - slow);
      out[start+i] += env * (skin * thump + (fast-slow) * grit);
    }
  }
  const kick = (t, a = 1) => hit(t,.29,87,.15*a,.12*a);
  function clap(t, level) {
    for (let i=0; i<3; i++) hit(t+i*.011, i===2?.16:.037, 214,.026*level,.32*level);
  }
  switch (key) {
    case 'tap': hit(0,.08,193,.073,.21); break;
    case 'card':
      hit(0,.111,209,.019,.29,610);
      hit(.053,.09,126,.082,.13);
      break;
    case 'turn': hit(0,.08,288,.042,.038); hit(.072,.104,476,.048,.05); break;
    case 'oops': hit(0,.26,151,.083,.21,-94); hit(.052,.112,95,.04,.11); break;
    case 'good': kick(0); clap(.029,.9); hit(.117,.26,175,.073,.21,280); break;
    case 'lose': hit(0,.27,179,.058,.14,-74); kick(.21,.57); break;
    case 'win':
      kick(0,.73); hit(.105,.09,376,.035,.17); clap(.21,.75);
      kick(.32,.52); hit(.424,.13,198,.054,.16,334);
      kick(.565,.92); clap(.576,.82);
      break;
  }
  return out;
});

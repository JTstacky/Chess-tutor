// shot-feel.js — how hard a fling shot feels (2026-12-02). View and sound only: it reads what the rules already did and
// never changes the game, so balance and online lockstep are untouched. Both players see and feel the same thing.

/** Shake (added to ui.shake, 0..1) and hit-stop seconds for a fling shot that took `n` off the other side. */
export function shotFeel(n, on, ammo) {
  const heavy = ammo === 'boulder' ? 1.35 : 1;
  if (!(n >= 1)) return { shake: ammo === 'boulder' ? 0.12 : 0.04, stop: 0 };     // a miss still thuds a little
  const shake = Math.min(0.75, (0.1 + Math.min(0.5, n / 150)) * heavy);
  let stop = n >= 90 ? 0.075 : n >= 45 ? 0.055 : n >= 20 ? 0.035 : 0;
  if (on === 'king') stop = Math.max(stop, 0.085);                                 // straight onto the chief: the hardest freeze
  return { shake, stop };
}

/** Screen-shake offset in CSS pixels. Grows faster than linear, so small knocks stay small and big hits are big. */
export function shakeOffset(shake, t) {
  if (!(shake > 0)) return [0, 0];
  const amp = shake * (5 + 7 * shake);
  return [Math.sin(t * 90) * amp, Math.cos(t * 70) * amp * 0.8];
}

/** The callout for one shot (or a scatter shot's shards together), or null if it was ordinary. */
export function calloutText(c) {
  if (c.king) return 'Bullseye!';
  if (c.kills >= 4) return 'Mega hit!';
  if (c.kills === 3) return 'Triple!';
  if (c.wreck) return 'Smashed!';
  if (c.kills === 2) return 'Double!';
  if (c.n >= 80) return 'Huge hit!';
  return null;
}

/** A building's own picture breaking into pieces that fly apart, tumble and land. q runs 0..1.
 *  im: the building sprite, (x, h): its foot and drawn height, away: the way the blow pushes (+1 right). */
export function drawShatter(g, im, x, h, flip, away, q, seed) {
  const w = h * im.width / im.height, cols = 2, rows = Math.max(2, Math.min(4, Math.round(h / w * 1.6)));
  const pw = w / cols, ph = h / rows, sw = im.width / cols, sh = im.height / rows, t = q * 1.1;
  const rnd = (i, k) => { const v = Math.sin((seed + i) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  g.save();
  g.globalAlpha = q < 0.7 ? 1 : (1 - q) / 0.3;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, cx = (c + 0.5) * pw - w / 2, cy = h - (r + 0.5) * ph;   // piece centre, from the foot
    const vx = cx * 3.2 + away * (40 + rnd(i, 1) * 90), vy = 60 + rnd(i, 2) * 150 + (cy / h) * 70;
    const rest = Math.min(pw, ph) * 0.45;
    let y = cy + vy * t - 760 * t * t, x0 = x + cx + vx * t, spin = (rnd(i, 3) - 0.5) * 9 * t;
    if (y < rest) { y = rest; spin *= 0.6; }                                        // lies where it lands
    g.save(); g.translate(x0, -y); g.rotate(spin); if (flip) g.scale(-1, 1);
    const srcC = flip ? cols - 1 - c : c;                                           // a flipped picture keeps each piece in its place
    g.drawImage(im, srcC * sw, (rows - 1 - r) * sh, sw, sh, -pw / 2 - 0.5, -ph / 2 - 0.5, pw + 1, ph + 1);
    g.restore();
  }
  g.restore();
}

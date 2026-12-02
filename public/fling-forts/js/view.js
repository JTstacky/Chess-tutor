// view.js — sprite loading and all drawing (art and game-feel lane, see docs/COORDINATION.md). Side view: left fort v
// right fort. Layout and touch geometry live in layout.js and are re-exported here for existing imports.
import * as S from './sim.js';
import {hasRotorRig,paintRotorCraft,rotorPhase} from './rotor-animation.js';
import { victoryDance, slingFall } from './celebration.js';
import { MONSTER_FLIGHT, TRACKED_FACING, monsterFacing, attackFacing, shotShooter, DEFENCE_SHOT, drawUltimateStrike, dropBombStyle, ultimatePayload } from './animation-fixes.js';
import {reactionKick,beginPoseFrame,rememberPose,takeDeathPose} from './animation-reactions.js';
import {drawTroopDeath} from './animation-deaths.js';
import {drawChiefRecovery} from './animation-chief-recovery.js';
import {prepareBomberFrame,drawBomberCue} from './animation-bomber-prep.js';
import {drawMeleeStructureChips,boltStructureContact} from './animation-impacts.js';
import {victoryFlightY,terminalTroopPose} from './animation-victory-flight.js';
import {attackFrameIndex,holdCombatFrame} from './animation-release.js';
import { chiefAim, drawChiefAim } from './chief-effects.js';
import { drawCastleSmoke } from './castle-smoke.js';
import { CONTRAST_KINDS, prepareTroopContrast, drawTroopContrast, rotorContrastSource } from './troop-contrast.js';
import { filteredSprite } from './sprite-filter.js';
import { transformSprite, transformStamp } from './sprite-transform.js';
import { drawCachedControl } from './control-cache.js';
import { drawGroundMarker, drawVictoryMarker, drawAirMarker, drawHealthBar } from './shape-cache.js';
import { drawCachedBackdrop } from './backdrop-cache.js';
import { liveFilteredSprite } from './live-filter-cache.js';
import { portraitHud } from './portrait-hud.js';
import { drawDebris } from './particle-draw.js';
import {createFortImpactQueue,trimDecorativeChips} from './fort-impact-queue.js';
import { shotFeel, shakeOffset, calloutText, drawShatter } from './shot-feel.js';
import { HUD_H, SKY_MIN, PHONE_H, PHONE_BTN, PHONE_GAP, BTN_KEYS, BH, computeLayout, worldToScreen, screenToWorld, buttons, buttonAt, keyFor, PAUSE, PICK, pickHit, pickStack, pickPoint, pickToScreen } from './layout.js';
export { HUD_H, SKY_MIN, PHONE_H, PHONE_BTN, PHONE_GAP, BTN_KEYS, computeLayout, worldToScreen, screenToWorld, buttons, buttonAt, keyFor, PAUSE, PICK, pickHit, pickPoint, pickToScreen };

const { W, CELL, FORT, AMMO, BUILD, UNIT, RACES } = S;
export const COLORS = [
  { main: '#e8563a', dark: '#8f2a1b', light: '#ffb199', name: 'Red' },
  { main: '#2f8fd6', dark: '#174a7c', light: '#a8d8ff', name: 'Blue' },
];
const INK = '#3a2412';
const FONT = (px, w = 800) => `${w} ${px}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;

// ---------- sprites ----------
// Sprites load in groups so a phone does not fetch every race before the menu shows: "core" (background, blocks,
// shots, effects, buttons, the first three races) loads at start; each of the ten races loads the first time
// anything of it is drawn (its card in the race picker, or the match starting), all its sprites together.
export const art = { ready: false, img: {}, meta: null, base: 'assets/', groups: {}, groupOf: {}, state: {} };
// chiefs stay in core: the race picker shows all ten of them at once
// a race loads in two steps: its base sheets (group '<race>'), then the in-between animation frames (u2_, king2_:
// group '<race>+') in the background, so a match can start on the base sheets alone. Knockout frames (kingko_) and
// ultimate effects (ultfx_, group 'ult+') are background too: neither can happen in the first seconds of a round
// castle_, fortblk_ and the chief's own sheets (king2_, kingatk_, kingfx_) of a race: group '<race>#', so the menu can draw two
// castles and chiefs without fetching two troop libraries.
// The first three races' old sheets (t_<old unit>, king_/fortblk_ forge, reed, moss) are fallbacks only: group 'legacy',
// fetched the first time something actually asks for one (Codex art review L02/L03)
const LEGACY = /^(t_(netter|caller|spore|slinger|skimmer|anvil|bark|keg|sprout)|(king|fortblk)_(forge|reed|moss))(_|$)/;
const raceGroup = (name) => { if (name === 'anim_robots_spark') return 'robots#'; if (LEGACY.test(name)) return 'legacy'; const cm = /^(castle|fortblk|king2|kingatk|kingair|kingairfx|kingfx)_([a-z]+)(?:_|$)/.exec(name); if (cm && RACE_DATA_KEYS.has(cm[2])) return cm[2] + '#'; if (name.startsWith('ultfx_')) return 'ult+'; const m = /^(t|u2|w|f|a|h|w2|f2|fortblk|castle|kingatk|kingfx|king2|kingko)_([a-z]+)(?:_|$)/.exec(name); return m && RACE_DATA_KEYS.has(m[2]) ? m[2] + (m[1] === 'u2' || m[1] === 'king2' || m[1] === 'w' || m[1] === 'f' || m[1] === 'a' || m[1] === 'h' || m[1] === 'w2' || m[1] === 'f2' || m[1] === 'kingko' ? '+' : '') : 'core'; };
let RACE_DATA_KEYS = new Set();
let manifestIn; const manifest = new Promise((ok) => { manifestIn = ok; });   // settles once sprites.json is read and every sprite has its group
let PREVIEW = true;
const IMAGE_FILES = new Map(), IMAGE_LOADS = new Map();
function loadSprite(key) {
  const file = IMAGE_FILES.get(key);
  if (!file) return Promise.resolve(null);
  if (!IMAGE_LOADS.has(file)) IMAGE_LOADS.set(file, new Promise((ok) => {
    let tries = 0;
    const go = () => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { if (++tries > 2) { (art.failed ||= []).push(key); ok(null); } else setTimeout(go, 500 * tries); }; im.src = art.base + file + (tries ? `?r=${tries}` : ''); };
    go();
  }));
  return IMAGE_LOADS.get(file).then((im) => {
    if (im) {
      if (!art.img[key]) art.revision = (art.revision || 0) + 1;
      art.img[key] = im;
      const kind = key.replace(/^(t|u2|w2?|f2?|a|h)_/, '').replace(/_\d+$/, '');
      if (CONTRAST_KINDS.has(kind)) prepareTroopContrast(im);
      if (kind === 'steampunk_gyro') rotorContrastSource(im);
    }
    return im;
  });
}
/** Load one group of sprites; returns a promise that settles when all of them are in (or failed). */
export function loadGroup(name) {
  if (art.state[name]) return art.state[name].done;
  const st = art.state[name] = { ready: false, done: null };
  const castles = RACE_DATA_KEYS.has(name) ? loadGroup(name + '#') : null;   // a race's castles come with its troops
  st.done = manifest.then(() => Promise.all((art.groups[name] || []).map(([key]) => loadSprite(key)))).then(() => { st.ready = true; if (RACE_DATA_KEYS.has(name)) loadGroup(name + '+'); });
  if (castles) st.done = Promise.all([st.done, castles]);
  return st.done;
}
export async function loadArt(base = 'assets/') {
  art.base = base;
  art.meta = await (await fetch(base + 'sprites.json')).json();
  try { art.tips = await (await fetch(base + 'tips.json')).json(); } catch { art.tips = {}; }      // weapon tips of attack pictures (tools/art_tips.py)
  RACE_DATA_KEYS = new Set(S.RACE_KEYS.filter((r) => art.meta[`king_${r}`] && !['forge', 'reed', 'moss'].includes(r)));
  for (const [name, m] of Object.entries(art.meta)) {
    if (m.off) continue;                                          // switched-off in-between sheets: both players check .off first, never fetched
    const grp = raceGroup(name), add = (key, file) => { (art.groups[grp] ||= []).push([key, file]); art.groupOf[key] = grp; IMAGE_FILES.set(key, file); };
    if (m.file) add(name, m.file);
    else m.frames.forEach((f, i) => { add(`${name}_${i}`, f.file); if (f.r) (art.reg ||= {})[`${name}_${i}`] = f.r; });   // r: the frame's own small scale and shift that holds its body steady in its cycle (tools/art_register.py)
  }
  manifestIn();
  await loadGroup('core');
  art.ready = true;
}
/** The loaded image for a key, or null. Asking for a sprite of a race that has not loaded yet starts its load. */
const FULL = new Map();                               // in-between sheet -> did all its frames load
const FULL_KEYS = new Map();                          // same settled answer per pose; avoid a regex on every troop frame
const spr = (key) => {
  // Menu/picker portraits are individual images, never a request for a whole race library.
  // A match explicitly preloads just its two races below; shared fallback references decode once.
  if (PREVIEW) { const im = art.img[key]; if (im) return im; if (IMAGE_FILES.has(key)) loadSprite(key); return null; }
  const grp = art.groupOf[key];
  if (grp && grp.endsWith('+')) {                     // in-between frames: used only once the whole set is in, so a sequence never plays with holes
    if (art.state[grp]?.ready) {
      let ok=FULL_KEYS.get(key);
      if(ok===undefined){
        const sheet = key.replace(/_\d+$/, ''); ok = FULL.get(sheet);
        if (ok === undefined) { ok = (art.meta[sheet]?.frames || []).every((_, i) => !!art.img[`${sheet}_${i}`]); FULL.set(sheet, ok); }
        FULL_KEYS.set(key,ok);
      }
      return ok ? art.img[key] : null;       // one frame failed to load: the whole sheet stays off and the four base poses play
    }
    if (!art.state[grp.slice(0, -1)]) loadGroup(grp.slice(0, -1));
    return null;
  }
  const im = art.img[key]; if (im) return im; if (grp && !art.state[grp]) loadGroup(grp); return null;
};
/** True while a sprite exists but its race is still loading: draw nothing for a moment instead of a stand-in. */
const coming = (key) => { const grp = art.groupOf[key]; return !!grp && !art.state[grp]?.ready; };
// ---- sprite lookups with fallbacks, so a race plays before its own art has arrived ----
const OLD_KINGS = ['king_forge_0', 'king_reed_0', 'king_moss_0'];
export const unitKey = (kind, frame) => {
  const own = `t_${kind}_${frame}`;
  if (spr(own) || coming(own)) return own;
  // its picture did not arrive: show another of its own poses (the first troops' art stands in only if it has none at
  // all; one lost download used to put a different creature, a bark golem, into the middle of the animation)
  for (const f of [0, 1, 2, 3]) if (f !== frame && art.img[`t_${kind}_${f}`]) return `t_${kind}_${f}`;
  const alt = UNIT[kind].art;
  if (alt && !art.img[`t_${alt}_${frame}`]) for (const f of [0, 1, 2, 3]) if (art.img[`t_${alt}_${f}`]) return `t_${alt}_${f}`;
  return `t_${alt}_${frame}`;
};
export const kingKey = (race) => (spr(`king_${race}_0`) || coming(`king_${race}_0`) ? `king_${race}_0` : OLD_KINGS[S.RACE_KEYS.indexOf(race) % 3]);
const BLK = { wood: 0, stone: 1, iron: 2 };
// The picture of a fling shot. The Explosive (a fused bomb) and the Rolling shot (a spiked stone wheel) have their own on
// the shots2 sheet (tools/art_shots2_manifest.py); the old boulder stands in until that has loaded.
const SHOT_IDX = { stone: 0, scatter: 1, fire: 2, boulder: 3, roll: 3 }, SHOT2 = { roll: 0, boulder: 1 };
const shotKey = (ammo) => (SHOT2[ammo] != null && spr(`shots2_${SHOT2[ammo]}`) ? `shots2_${SHOT2[ammo]}` : `shots_${SHOT_IDX[ammo] ?? 0}`);
// A race's own wall, tower and gold mine (art review A12): sheet fortblk_<race>_b, frames 0 wall, 1 tower, 2 mine, which
// loads with the race's castle. Until it is in (or for a race without one) the shared builds sheet stands in.
const BLD = { wall: 0, tower: 1, mine: 2 };
function buildKey(race, kind) {
  const k = `fortblk_${race}_b_${BLD[kind]}`;
  return spr(k) ? k : kind === 'mine' && !spr('builds_2') ? 'bonus_crate_2' : `builds_${BLD[kind]}`;
}
function blockKey(race, kind, worn) {
  if (kind === 'vault') return spr('builds_3') ? 'builds_3' : 'bonus_crate_3';
  const k = `fortblk_${race}_${BLK[kind] + (worn ? 3 : 0)}`;
  return spr(k) || coming(k) ? k : kind === 'wood' ? (worn ? 'blocks_1' : 'blocks_0') : worn ? 'blocks_3' : 'blocks_2';
}

// ---------- drawing helpers ----------
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
/** Draw a sprite with its bottom-centre at world (x, y), `h` world units tall. flip mirrors it; rot spins about its centre. */
function sprite(g, key, x, y, h, { flip = false, rot = 0, alpha = 1, sx = 1, sy = 1, anchorY = 1, rotor = null, contrast = false, basis = null } = {}) {
  const im = spr(key);
  if (!im) return false;
  const w = h * im.width / im.height;
  const oldAlpha=alpha!==1?g.globalAlpha:1;
  if(!basis)g.save();
  transformSprite(g, x, y, h, flip, rot, sx, sy, anchorY, basis);
  if (alpha !== 1) g.globalAlpha *= alpha;
  const ink = contrast && art.contrast !== false;
  const filter = g.filter; if (filter !== 'none') g.filter = 'none';
  const tintPixels = Math.max(32, Math.ceil(h * (DRAW_LAY?.s || 1) * (DRAW_LAY?.dpr || 1) * 2 / 16) * 16);
  const tint = source => filteredSprite(source, filter, tintPixels);
  const rotorSpr = key => { const source = spr(key); return source && tint(ink ? rotorContrastSource(source) : source); };
  if (!rotor || !paintRotorCraft(g,rotor.kind,rotor.now,rotor.id,tint(ink ? rotorContrastSource(im) : im),w,h,anchorY,rotorSpr)) {
    if (ink && filter !== 'none') {
      const f = prepareTroopContrast(im), px = f.pad * w / f.w, py = f.pad * h / f.h;
      g.drawImage(tint(f.canvas), -w / 2 - px, -h * anchorY - py, w + px * 2, h + py * 2);
    } else if (ink) drawTroopContrast(g, im, w, h, anchorY);
    else g.drawImage(tint(im), -w / 2, -h * anchorY, w, h);
  }
  if(basis){
    g.setTransform(basis.a,basis.b,basis.c,basis.d,basis.e,basis.f);
    if(filter!=='none')g.filter=filter;
    if(alpha!==1)g.globalAlpha=oldAlpha;
  }else g.restore();
  return true;
}
function bar(g, x, y, w, h, frac, col, back = 'rgba(40,24,10,0.75)') {
  drawHealthBar(g, x, y, w, h, frac, col, back, (DRAW_LAY?.s || 1) * (DRAW_LAY?.dpr || 1));
}
/** Break a sprite into six pieces (a 3 by 2 cut of its picture) flying out from world (x, y). k runs 0..1.
 *  Returns false if the sprite is not loaded. */
function chunks(g, key, x, y, k, seed) {
  const im = spr(key);
  if (!im) return false;
  const cw = im.width / 3, ch = im.height / 2, size = CELL * 0.4;
  for (let i = 0; i < 6; i++) {
    const r1 = Math.abs(Math.sin(seed * 12.9898 + i * 78.233)) % 1, r2 = Math.abs(Math.sin(seed * 39.3468 + i * 11.135)) % 1;
    const a = (i / 6) * Math.PI * 2 + r1 * 0.9, sp = 60 + r2 * 70;
    const dx = Math.cos(a) * sp * k * 1.15, dy = (Math.sin(a) * 0.5 + 0.7) * sp * 1.5 * k - 230 * k * k;
    g.save();
    g.translate(x + dx, -Math.max(4, y + dy));                       // pieces stop at the ground
    g.rotate(a + k * (5 + r2 * 6) * (i % 2 ? 1 : -1));
    g.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
    g.drawImage(im, (i % 3) * cw, Math.floor(i / 3) * ch, cw, ch, -size / 2, -size / 2, size, size);
    g.restore();
  }
  return true;
}

function text(g, str, x, y, px, col = '#fff', align = 'center', stroke = INK) {
  g.font = FONT(px); g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = Math.max(3, px * 0.22); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(str, x, -y); }
  g.fillStyle = col; g.fillText(str, x, -y);
}

// ---------- scene ----------
function drawBackdrop(g, lay) {
  drawCachedBackdrop(g, lay, spr('bg'), spr('ground'), c => paintBackdrop(c, lay));
}
function paintBackdrop(g, lay) {
  const bg = spr('bg');
  g.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0);
  g.fillStyle = '#3b3229'; g.fillRect(0, 0, lay.w, lay.h); // clear the narrow margins below compact HUDs too
  if (bg) {
    // cover the whole canvas; the meadow at the bottom of the picture sits just above the ground line
    const k = Math.max(lay.w / bg.width, (lay.gy + 20) / (bg.height * 0.93));
    const bw = bg.width * k, bh = bg.height * k;
    g.drawImage(bg, (lay.w - bw) / 2, lay.gy + 20 - bh * 0.93, bw, bh);
  } else { const gr = g.createLinearGradient(0, 0, 0, lay.gy); gr.addColorStop(0, '#6ec1f2'); gr.addColorStop(1, '#d9f2c4'); g.fillStyle = gr; g.fillRect(0, 0, lay.w, lay.h); }
  const gd = spr('ground');
  if (gd) {
    const th = Math.max((HUD_H + 40) * lay.s, lay.h - lay.gy + 40 * lay.s), tw = th * gd.width / gd.height, top = lay.gy - th * 0.14;
    for (let x = ((lay.ox % tw) - tw); x < lay.w; x += tw) g.drawImage(gd, x, top, tw + 1, th);
  } else { g.fillStyle = '#6b4a2b'; g.fillRect(0, lay.gy, lay.w, lay.h - lay.gy); }
}

// Each chief has his own attack: his own weapon pose (kingatk_<race>_0) and his own effect picture (kingfx_<race>_0),
// moved in its own way. Compact packets fly from the weapon; shots fly out and pop; waves roll forward
// and grows; ground bursts up from the floor in front; slash pops and twists; arc sweeps a crescent round him; puff
// billows out. len is how far past the weapon's tip the effect reaches (the rules' range follows it: KING_ATK in
// js/tuning.js) and h its height, for a chief CHIEF_H tall; ground effects take their size from len alone.
const KING_FX = {
  fantasy: { style: 'ground', h: 62, len: 58 },      // warhammer: rock shockwave
  aliens: { style: 'packet', h: 26, len: 150 },      // a compact plasma seed
  robots: { style: 'packet', key: 'proj_d_0', h: 24, len: 140 }, // a thrown capacitor
  monsters: { style: 'slash', h: 60, len: 52 },      // claws: three slash marks
  military: { style: 'shot', h: 26, len: 130, burst: 50 },      // bazooka: rocket
  undead: { style: 'shot', h: 46, len: 120, burst: 40, pop: false },   // staff: ghost-fire skull
  pirates: { style: 'arc', h: 78, len: 50 },         // cutlass: crescent slash
  elementals: { style: 'wave', h: 54, len: 120 },    // fire wave
  beastfolk: { style: 'ground', h: 66, len: 62 },    // bone axe: dirt and stones
  steampunk: { style: 'puff', h: 44, len: 60 },      // piston fist: steam blast
};
const KING_FX_T = 0.42;                          // seconds an attack effect plays
/** Draw an image centred on world (cx, cy), w by h, turned and mirrored. */
function stamp(g, im, cx, cy, w, h, { rot = 0, flipX = false, flipY = false, alpha = 1 } = {}) {
  if (alpha <= 0) return;
  g.save(); transformStamp(g,cx,cy,rot,flipX,flipY); g.globalAlpha = alpha;
  const filter = g.filter; if(filter!=='none')g.filter = 'none';
  const pixels = Math.max(32, Math.ceil(h * (DRAW_LAY?.s || 1) * (DRAW_LAY?.dpr || 1) * 2 / 16) * 16);
  g.drawImage(filteredSprite(im, filter, pixels), -w / 2, -h / 2, w, h); g.restore();
}
/** A chief's attack effect, t running 0..1 from the moment he strikes. tip is the world point where his weapon ends
 *  in the attack picture (measured per picture: assets/tips.json), so the projectile leaves the weapon.
 *  x is his centre, H his height, face +1/-1. */
function drawKingFx(g, race, tip, x, H, face, t, now, aim = null) {
  const base = KING_FX[race], F = aim?.len ? {...base, len: Math.max(10, aim.len - (tip.x-x)*face) / (H/CHIEF_H)} : base, im = F && spr(F.key || `kingfx_${race}_0`);
  if (!im) return;
  const k = H / CHIEF_H, h = F.h * k, w = h * im.width / im.height, len = F.len * k, fl = face < 0;
  const ox = tip.x, oy = tip.y, ease = 1 - (1 - t) * (1 - t), fade = t < 0.6 ? 1 : (1 - t) / 0.4;
  if (F.style === 'packet') {
    const q = Math.min(1, t / .65), size = Math.min(w, 38 * k);
    if (q < 1) stamp(g, im, ox + face * len * q, oy, size, size*im.height/im.width, { flipX: fl, alpha: fade, rot: Math.sin(t*14)*.08 });
    else sprite(g, 'fx_0', ox + face * len, oy - h / 2, h, { alpha: fade });
  } else if (F.style === 'shot') {
    // leaves the tip nose first (the picture's own tail trails back over the weapon for the first moment)
    // and angles down to land on a troop: it ends at troop height (not at the weapon's height) and bursts there
    const fly = Math.min(1, t / 0.7), px = ox + face * (w * 0.5 + (len - w * 0.5) * fly), ey = 20 * k, drop = fly * fly;
    const py = oy + (ey - oy) * drop, tilt = Math.atan2((oy - ey) * 2 * fly, Math.max(1, len - w * 0.5));     // nose follows the path
    if (t < 0.7) stamp(g, im, px, py, w, h, { flipX: fl, rot: tilt + Math.sin(now * 30) * 0.03 });
    else {
      // the burst is as wide as the rules' blast (F.burst is its radius): the painted explosion for the rocket, the
      // skull itself swelling for the ghost fire
      const q = (t - 0.7) / 0.3, d = 2 * F.burst * k * (0.55 + 0.45 * q), bx = ox + face * len;
      if (F.pop !== false) sprite(g, `fx_${Math.min(3, Math.floor(q * 4))}`, bx, Math.max(0, ey - d * 0.4), d * 1.15, { alpha: 1 - q * q });
      else stamp(g, im, bx, Math.max(d / 2, ey), d * im.width / im.height, d, { flipX: fl, alpha: 1 - q });
    }
  } else if (F.style === 'wave') {
    // pours out of his palms, drops to roll along the ground, and its front stops at the end of his reach
    const z = 0.5 + 0.5 * ease, front = w * 0.5 + (len - w * 0.5) * ease, drop = Math.min(1, t * 2.5);
    stamp(g, im, ox + face * (front - w * z / 2), Math.max(h * z / 2, oy * (1 - drop) + h * z / 2 * drop), w * z, h * z, { flipX: fl, alpha: fade });
  } else if (F.style === 'ground') {
    // bursts up from the floor where the weapon's head lands and spreads forward to the end of his reach
    const wd = len * 1.2 * (0.35 + 0.65 * Math.min(1, t * 3.5)), hd = wd * im.height / im.width * (1.7 + 0.25 * Math.sin(t * Math.PI));   // taller than the picture's own shape, so a short reach still reads as a big hit
    stamp(g, im, ox + face * wd * 0.38, hd / 2 - 2, wd, hd, { flipX: fl, alpha: fade });
  } else if (F.style === 'slash') {
    // the marks open just in front of the claws and carry forward to the end of his reach
    const z = 0.7 + 0.45 * ease, c0 = w * z * 0.3, c1 = Math.max(c0, len - w * z * 0.4);
    stamp(g, im, ox + face * (c0 + (c1 - c0) * ease), oy - h * 0.05, w * z, h * z, { flipX: fl, rot: -0.35 + 0.5 * ease, alpha: fade });
  } else if (F.style === 'arc') {
    // the crescent starts on the blade's tip and sweeps down round his shoulder to the ground in front
    const px = x, py = H * 0.55, dx = (ox - px) * face, dy = oy - py, r = Math.hypot(dx, dy) + len * 0.2, a0 = Math.atan2(dy, dx), a = a0 + 0.25 - 1.5 * ease;
    stamp(g, im, px + face * Math.cos(a) * r, py + Math.sin(a) * r, w, h, { flipX: fl, rot: -a, alpha: fade });
  } else if (F.style === 'puff') {
    // billows out of the fist to the end of his reach
    const z = 0.45 + 0.55 * ease, front = w * 0.45 + (len * 1.2 - w * 0.45) * ease;
    stamp(g, im, ox + face * (front - w * z / 2), oy + 4 * k * ease, w * z, h * z, { flipX: fl, alpha: t < 0.4 ? 1 : (1 - t) / 0.6 });
    // the blast shoves troops back: a puff of dust skids along the ground past the end of the steam
    if (t > 0.25) { const q = (t - 0.25) / 0.75; sprite(g, 'fx_3', ox + face * (len + 24 * k * q), -4, 34 * k * (0.6 + 0.6 * q), { flip: fl, alpha: 0.8 * (1 - q) }); }
  }
}
const CHIEF_H = 90;                              // the chief's height at home, in world units
const CHIEF = [{ x: null, walk: 0, act: 0, hit: -9, step: 0, flash: 0, hurtAt: -9 }, { x: null, walk: 0, act: 0, hit: -9, step: 0, flash: 0, hurtAt: -9 }];     // last drawn x and how recently he moved, per player
/** The chief (he fights now): walks out with a stepping bob, swings while pl.kingAct > 0 (his own attack picture
 *  kingatk_<race>_0 when it exists, a lunge of the standing picture until then), heals at home with rising green
 *  plus signs, and shows an HP bar whenever he is out of the fort or hurt. */
function drawChief(g, s, p, now) {
  const pl = s.players[p], k = S.kingPos(p, s), home = S.kingPos(p).x, st = CHIEF[p];
  if (st.player !== pl) { Object.assign(st, {player:pl, x:null, act:0, hit:-9, aim:null, walk:-9, hurtAt:-9}); }
  const hurt = pl.kingFlash > 0, out = Math.abs(k.x - home) >= 1;
  if (st.x != null && Math.abs(k.x - st.x) > 0.05) { st.walk = now; st.step += Math.min(8, Math.abs(k.x - st.x)) / (11 * S.kingScale(p, s)); }   // one walk frame every 11 units of ground at home size
  st.x = k.x;
  if ((pl.kingFlash || 0) > st.flash + 0.05) st.hurtAt = now;                // kingFlash jumped up: a new hit
  st.flash = pl.kingFlash || 0;
  if ((pl.kingAct || 0) > st.act + 0.05) { st.hit = now; st.aim = chiefAim(pl.kingAim); st.face = st.aim ? Math.sign(st.aim.x-k.x) || pl.kingFace || S.dir(p) : pl.kingFace || S.dir(p); }                     // kingAct jumped up: a new strike starts
  st.act = pl.kingAct || 0;
  // one strike = KING_FX_T seconds from the moment kingAct jumps: the weapon pose is held for all of it, so the
  // effect never plays over a chief who has already gone back to standing
  const ft = (now - st.hit) / KING_FX_T, striking = ft >= 0 && ft < 1;
  const face = striking ? st.face : pl.kingFace || S.dir(p), flip = face < 0;
  const walking = now - st.walk < 0.12 && !striking, sw = striking ? Math.sin(Math.PI * Math.min(1, ft * 1.6)) : 0;
  const bob = walking ? Math.abs(Math.sin(now * 11)) * 5 : Math.sin(now * 2.2 + p * 2) * 1.5;
  const sequence = `kingair_${pl.race}`, seq = art.meta?.[sequence];
  const animatedStrike = striking && st.aim?.air && seq?.frames.every((_, i) => !!spr(`${sequence}_${i}`));
  const strikeFrame = ft < .12 ? 0 : ft < (st.aim?.air ? .9 : .55) ? 1 : 2;
  const atk = animatedStrike ? `${sequence}_${strikeFrame}` : `kingatk_${pl.race}_0`, useAtk = striking && !!spr(atk);
  // size: CHIEF_H at home (as tall as the two-block hollow under his roof allows) times the rules' own scale
  // (S.kingScale: 1 at home, growing once he is out), so the picture matches what shots hit
  const big = S.kingScale(p, s), H = CHIEF_H * big;
  const ko = s.ko && (s.phase === 'roundOver' || s.phase === 'over') ? s.ko : null;
  if (drawChiefRecovery(g, pl, {x:k.x, height:H, face, age:s.time-(pl.koAt ?? s.time), terminal:!!ko}, {spr, sprite, meta:art.meta, standing:kingKey(pl.race), trace:art.trace})) return;
  if (pl.down > 0 || (ko && ko.loser === p && pl.kingHp <= 0)) {   // knocked out: topples back over half a second, bounces once, lies stunned
    const a = s.time - (pl.koAt ?? s.time), fall = Math.min(1, a / 0.5), bounce = a > 0.5 && a < 0.8 ? Math.sin(Math.PI * (a - 0.5) / 0.3) * 0.08 : 0;
    const back = -face, rot = back * (Math.PI / 2) * (fall * fall) * (1 - bounce);
    g.save(); g.translate(k.x - back * H * 0.12 * fall, 0); g.filter = 'saturate(0.6) brightness(0.92)';
    const ko2 = `kingko_${pl.race}_${a < 0.22 ? 0 : a < 0.5 ? 1 : 2}`, km = art.meta?.[`kingko_${pl.race}`];
    if (spr(ko2)) sprite(g, ko2, a < 0.5 ? 0 : -back * H * 0.1, a >= 0.5 ? H * bounce * 0.6 : 0, H * (km?.k || 1), { flip });
    else sprite(g, kingKey(pl.race), 0, -H * 0.4 * fall * fall, H, { flip, rot });   // lowered as he tips so he lies on the ground
    g.restore();
    return;
  }
  if (ko && ko.winner === p) {
    const dance = victoryDance(s.time - ko.at, p), walk = `king2_${pl.race}`, cheer = `kingko_${pl.race}_3`;
    const key = dance.step < 4 && spr(`${walk}_0`) ? `${walk}_${Math.floor(dance.stride * 12) % 4}` : spr(cheer) ? cheer : kingKey(pl.race);
    const km = art.meta?.[key.replace(/_\d+$/, '')], facing = face * (dance.turn ? -1 : 1);
    sprite(g, key, k.x + face * dance.x * H, dance.y * H, H * (km?.k || 1), { flip: facing < 0, rot: face * dance.rot, sx: dance.sx, sy: dance.sy });
    return;
  }
  // he stands out at all times: a soft gold glow behind him and a gold ring in his side's colour under his feet
  const pulse = 0.5 + 0.5 * Math.sin(now * 3 + p), gl = g.createRadialGradient(k.x, -H * 0.5, H * 0.1, k.x, -H * 0.5, H * 0.75);
  gl.addColorStop(0, `rgba(255,226,110,${0.5 + 0.15 * pulse})`); gl.addColorStop(1, 'rgba(255,226,110,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(k.x, -H * 0.5, H * 0.75, 0, 7); g.fill();
  g.beginPath(); g.ellipse(k.x, -5, H * 0.5, H * 0.12, 0, 0, 7); g.fillStyle = 'rgba(255,210,63,0.4)'; g.fill(); g.lineWidth = 3; g.strokeStyle = COLORS[p].main; g.stroke();
  g.save(); if (hurt) g.filter = 'brightness(1.9) saturate(0.4)';
  const x = k.x + (hurt ? Math.sin(now * 60) * 2 : 0) + face * sw * (useAtk ? 8 : 16);
  let tip = { x: x + face * H * 0.42, y: H * 0.5 };                        // where the effect starts when there is no measured tip
  if (useAtk) {
    const ia = spr(atk), ii = spr(kingKey(pl.race)), ha = H * (ii ? ia.height / ii.height : 1), wa = ha * ia.width / ia.height, tp = art.tips?.[atk];   // cut at the standing picture's scale
    const anchor = animatedStrike ? seq.frames[strikeFrame].anchor : null;
    const ax = anchor ? x + face * (.5 - anchor[0]) * wa : x, ay = anchor ? (anchor[1] - 1) * ha : 0;
    sprite(g, atk, ax, ay, ha, { flip });
    if (art.trace) art.trace.push(['k', p, pl.race, atk, true, +ha.toFixed(1), 0, +x.toFixed(1), 0, +(pl.kingAct || 0).toFixed(3)]);
    if (tp) tip = { x: ax + face * (tp[0] - 0.5) * wa, y: ay + (1 - tp[1]) * ha };
  }
  else {
    // his own walk cycle (four frames) and hit frames (flinch, then knocked back) from sheet king2_<race>; until that
    // sheet is in, the standing picture bobs and tilts as before
    const m2 = art.meta?.[`king2_${pl.race}`], has2 = !!m2 && !!spr(`king2_${pl.race}_0`), he = now - st.hurtAt;
    const f2 = !has2 ? -1 : he >= 0 && he < 0.3 ? (he < 0.07 ? 4 : 5) : walking ? Math.floor(st.step) % 4 : -1;
    if (art.trace) art.trace.push(['k', p, pl.race, f2 >= 0 ? `king2_${pl.race}_${f2}` : kingKey(pl.race), true, +(H * (f2 >= 0 ? m2.k || 1 : 1)).toFixed(1), 0, +x.toFixed(1), +Math.max(0, 0.3 - he).toFixed(3), +(pl.kingAct || 0).toFixed(3)]);
    if (f2 >= 0) {
      const back = f2 >= 4 ? Math.sin(Math.PI * Math.min(1, he / 0.3)) : 0;       // eased knock-back and return
      sprite(g, `king2_${pl.race}_${f2}`, x - face * back * H * 0.07, 0, H * (m2.k || 1), { flip, rot: -face * back * 0.06 });
    } else sprite(g, kingKey(pl.race), x, walking ? bob : 0, walking ? H : H + bob, { flip, rot: face * (sw * 0.28 + (walking ? Math.sin(now * 11) * 0.05 : 0)) });
  }
  g.restore();
  if (striking && (!animatedStrike || ft >= .12)) {
    const effectT = animatedStrike ? (ft - .12) / .88 : ft;
    if (st.aim && (st.aim.air || st.aim.kind !== 'area' || pl.race === 'military')) {
      if (art.trace) art.trace.push(['ka', p, pl.race, st.aim.air, st.aim.kind, st.aim.x, st.aim.y, face]);
      drawChiefAim(g, pl.race, tip, st.aim, effectT, now, big, {spr, stamp, sprite});
    } else drawKingFx(g, pl.race, tip, x, H, face, effectT, now, st.aim);
  }
  // a twinkle on his crown
  { const tw = (now * 0.9 + p * 0.5) % 1, z = Math.sin(Math.PI * tw); if (z > 0.05) sprite(g, 'fx_0', k.x + face * H * 0.04, H * 0.92 - H * 0.11 * z, H * 0.22 * z, { rot: now * 2, alpha: 0.9 * z }); }
  if (pl.kingHeal) {
    g.beginPath(); g.ellipse(k.x, -6, H * 0.5, H * 0.13, 0, 0, 7); g.fillStyle = `rgba(120,255,170,${0.22 + 0.1 * Math.sin(now * 4)})`; g.fill();
    for (let i = 0; i < 4; i++) { const q = (now * 0.7 + i / 4) % 1; text(g, '+', k.x + Math.sin(i * 2.4 + p) * 26, 14 + q * H, 22 - q * 6, `rgba(140,255,160,${1 - q})`, 'center', `rgba(20,70,30,${0.8 * (1 - q)})`); }
  }
  if (pl.down <= 0) {                             // his health over his head (he guards the castle)
    const f = pl.kingHp / pl.kingMax;
    const by = H + 16;
    rrect(g, k.x - 33, -(by + 12), 66, 12, 6); g.fillStyle = INK; g.fill();
    bar(g, k.x, by + 1, 62, 10, f, f > 0.35 ? '#6fd45a' : '#ff5a4a');
    sprite(g, 'ui_2', k.x - 36, by - 2, 16);
  }
}
/** The castle: race art castle_<race>_0..3 by damage when present; until then a keep built from the race's fort
 *  blocks with battlements, darkening and losing height as it is damaged. Flashes when hit; sparks show the guard. */
const castleSmokeMask = (race, stage) => art.meta?.[`castle_${race}`]?.frames[stage]?.smoke;
function drawCastle(g, s, p, now) {
  const pl = s.players[p], [a, b] = S.fortSpan(p), H = S.FORT.h, w = b - a, cx = (a + b) / 2;
  const f = pl ? Math.max(0, pl.fortHp / pl.fortMax) : 1, stage = f <= 0 ? 3 : f < 0.34 ? 2 : f < 0.67 ? 1 : 0;
  const art = pl && spr(`castle_${pl.race}_${stage}`);
  g.save(); if (pl && pl.fortFlash > 0) g.filter = 'brightness(1.6)';
  const fell = stage === 3 && DOWN_AT[p] != null ? (now - DOWN_AT[p]) / 0.7 : 9;
  if (art && fell < 1 && spr(`castle_${pl.race}_2`)) {         // coming down: the broken castle shudders and sinks as the rubble appears
    const im2 = spr(`castle_${pl.race}_2`), hh = w * im2.height / im2.width, e = fell * fell;
    sprite(g, `castle_${pl.race}_3`, cx, 0, w * art.height / art.width, { flip: p === 1, alpha: Math.min(1, fell * 1.6) });
    sprite(g, `castle_${pl.race}_2`, cx + Math.sin(now * 70) * 5 * (1 - fell), -hh * 0.1 * e, hh, { flip: p === 1, alpha: 1 - e, sy: 1 - 0.55 * e });
    g.restore(); return;
  }
  if (art) {
    const mask = castleSmokeMask(pl.race, stage);
    if (!drawCastleSmoke(g, art, mask, cx, w, p === 1, now, p)) sprite(g, `castle_${pl.race}_${stage}`, cx, 0, w * art.height / art.width, { flip: p === 1 });
    g.restore(); return;
  }
  const race = pl ? pl.race : S.RACE_KEYS[0], keep = (kind, worn) => blockKey(race, kind, worn);
  const top = stage === 3 ? CELL : H - stage * 22;                 // ruins are low
  for (let y = 0; y < top - 1; y += CELL) for (let x = a; x < b - 1; x += CELL) {
    const tower = x === a || x + CELL >= b - 1, kind = tower ? 'stone' : 'wood';
    sprite(g, keep(tower ? 'stone' : 'stone', stage >= 1 && ((x + y) / CELL) % 3 === 0), x + CELL / 2, y, CELL + 1);
  }
  if (stage < 3) for (let x = a; x < b - 1; x += CELL) if (((x - a) / CELL) % 2 === 0) sprite(g, keep('stone', stage >= 2), x + CELL / 2, top, CELL * 0.62);   // battlements
  // a gate in the front face (gone once the castle is rubble)
  if (stage < 3) { const gx = p === 0 ? b - CELL : a + CELL;
  g.beginPath(); g.moveTo(gx - 22, 0); g.lineTo(gx - 22, -46); g.quadraticCurveTo(gx, -70, gx + 22, -46); g.lineTo(gx + 22, 0); g.closePath(); g.fillStyle = '#2b1d12'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  g.restore();
}
const SLING_DIR = [null, null];                  // the last aim direction per player, for the snap after a shot
function drawBrokenSling(g, c, SL, p, age) {
  const f = slingFall(age), d = S.dir(p), base = c.y - SL.drop, im = spr('sling_0');
  if (!im) return;
  const h = SL.h, w = h * im.width / im.height;
  if (!f.broken) {
    g.save(); g.translate(c.x, -base); g.rotate(d * f.fall * Math.PI / 2);
    sprite(g, 'sling_0', 0, 0, h, { flip: p === 1 });
    sprite(g, 'sling_1', 0, h * 0.7, 18, { flip: p === 1 });
    // The slack bands stay attached until the fork strikes the roof.
    for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * 25 * h / 118, -h * 0.84); g.quadraticCurveTo(side * 12, -h * 0.64, 0, -h * 0.76); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#d59a55'; g.lineWidth = 3; g.stroke(); }
    g.restore();
    return;
  }
  // Three non-overlapping pieces of the existing painted frame: both fork arms and the stock.
  // They begin exactly where the tipped frame ended, then tumble down and remain on the grass.
  const pieces = [[0, 0, .5, .54], [.5, 0, .5, .54], [0, .54, 1, .46]];
  pieces.forEach(([rx, ry, rw, rh], i) => {
    const cx = (rx + rw / 2 - .5) * w * (p === 1 ? -1 : 1), cy = (ry + rh / 2) * h;
    const fromX = c.x + d * (h - cy), fromY = base - d * cx;
    const q = f.scatter, x = fromX + d * (i - 1) * 52 * q;
    const y = fromY * (1 - q) + (rw * w / 2 + 2) * q + Math.sin(q * Math.PI) * (22 + i * 8);
    g.save(); g.translate(x, -y); g.rotate(d * Math.PI / 2 + d * (i - 1) * Math.PI * 2 * q); g.scale(p === 1 ? -1 : 1, 1);
    g.drawImage(im, rx * im.width, ry * im.height, rw * im.width, rh * im.height, -rw * w / 2, -rh * h / 2, rw * w, rh * h); g.restore();
  });
  sprite(g, 'sling_1', c.x + d * (h * .7 + 38 * f.scatter), base * (1 - f.scatter) + 8, 18, { rot: d * f.scatter * 5 });
  if (f.dust > 0) sprite(g, 'fx_3', c.x + d * h * .5, base, h * (.5 + (1 - f.dust) * .6), { alpha: f.dust * .8 });
}
function drawFort(g, s, p, ui, now, wrecks) {
  const col = COLORS[p], pl = s.players[p], flip = p === 1;
  const fallen = !!pl && pl.fortHp <= 0 && !ui.menu && !ui.pick, drop = fallen ? S.FORT.h - CELL : 0;   // a fallen castle brings its slingshot and flag down onto the rubble
  const c0 = S.catPos(p), c = { x: c0.x, y: c0.y - drop };
  // the slingshot stands ON the castle picture: its foot at the roof height measured from the art (castle_<race>.seat,
  // tools/art_castle_seat.py), not at one height for every castle; on a fallen castle it rides the rubble down
  // The fork stays at the rules' launch point (shots leave from it), so on a lower roof the frame is drawn a little
  // bigger to reach down to it.
  const seat = pl && art.meta?.[`castle_${pl.race}`]?.seat; let slK = 1;
  if (seat && spr(`castle_${pl.race}_0`)) {
    const fell = fallen ? (DOWN_AT[p] != null ? Math.min(1, (now - DOWN_AT[p]) / 0.7) : 1) : 0, e = fell * fell;
    slK = Math.max(1, Math.min(1.3, (c0.y - seat[0]) / 99));
    c.y = seat[0] + (seat[3] - seat[0]) * e + 99 * slK;
  }
  drawCastle(g, s, p, now);                                          // the castle; the slingshot stands on its top
  // slingshot: a Y frame on the tower; two bands run from the prong tips to a leather pouch that is pulled back
  // along the aim while a finger drags, and snaps forward and wobbles after a shot. The launch point (S.catPos) is the
  // middle of the fork, so the physics is untouched.
  const aim = ui.aimOf?.[p], kick = Math.max(0, (ui.kick?.[p] || 0)), d = S.dir(p);
  const SL = { h: 118 * slK, drop: 99 * slK, back: { x: -25 * slK, y: 0 }, front: { x: 25 * slK, y: 0 } };      // frame size and where the bands tie on, from the fork middle
  // 2026-12-02: on release the frame jolts forward for a moment (q < 0.25 of the kick), then settles
  const kq = 1 - kick, jx = kick > 0 && kq < 0.25 ? d * Math.sin(kq / 0.25 * Math.PI) * 5 * slK : 0;
  const tipB = { x: c.x + jx + d * SL.back.x, y: c.y + SL.back.y }, tipF = { x: c.x + jx + d * SL.front.x, y: c.y + SL.front.y };
  let pouch, ang = 0;
  const tense = aim ? Math.min(1, aim.power) : 0;
  if (aim) {
    const v = S.launch(p, aim.dx, aim.dy, aim.power), n = v ? Math.hypot(v.vx, v.vy) || 1 : 1, ux = v ? v.vx / n : d, uy = v ? v.vy / n : 0.4, pull = 22 + aim.power * 62;
    const shiver = tense > 0.75 ? (tense - 0.75) * 7 * Math.sin(now * 57 + p * 2) : 0;      // 2026-12-02: a near-full pull trembles across the bands
    pouch = { x: c.x - ux * pull - uy * shiver, y: c.y - uy * pull + ux * shiver }; ang = Math.atan2(-uy, ux);
    SLING_DIR[p] = { ux, uy };
  } else if (kick > 0) {
    const u = SLING_DIR[p] || { ux: d, uy: 0.4 }, q = 1 - kick, swing = Math.cos(q * 16) * kick * 34 * (q < 0.12 ? -1 : 1);   // forward snap, then a dying wobble
    pouch = { x: c.x + u.ux * (q < 0.12 ? 30 * (q / 0.12) : swing), y: c.y + u.uy * (q < 0.12 ? 30 * (q / 0.12) : swing) - 6 * q }; ang = Math.atan2(-u.uy, u.ux);
  } else pouch = { x: c.x + d * 1, y: c.y - 14 + Math.sin(now * 2 + p) * 1.2 };
  // 2026-12-02: the bands thin and warm toward gold as they stretch, the power bar's gold at a full pull
  const bandCol = !aim ? '#d59a55' : tense > 0.92 ? '#ffd23f' : `rgb(233,${Math.round(176 - 60 * tense)},${Math.round(106 - 50 * tense)})`;
  const band = (tip) => { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6.5 - 1.6 * tense; g.beginPath(); g.moveTo(tip.x, -tip.y); g.lineTo(pouch.x, -pouch.y); g.stroke(); g.strokeStyle = bandCol; g.lineWidth = 3.5 - 1.1 * tense; g.beginPath(); g.moveTo(tip.x, -tip.y); g.lineTo(pouch.x, -pouch.y); g.stroke(); };
  const hasSling = !!spr('sling_0');
  const defeated = !ui.menu && !ui.pick && s.ko?.loser === p && (s.phase === 'roundOver' || s.phase === 'over');
  if (defeated) wrecks.push(() => drawBrokenSling(g, c, SL, p, s.time - s.ko.at));
  else if (hasSling) {
    band(tipB);                                                          // the far band goes behind the frame
    sprite(g, 'sling_0', c.x + jx, c.y - SL.drop, SL.h, { flip });
    const loaded = aim || (pl.reload <= 0 && kick <= 0);
    if (loaded) { sprite(g, shotKey(pl.ammo), pouch.x + Math.cos(ang) * 3 * d * 0, pouch.y - 10, 20, { anchorY: 1 }); }
    sprite(g, 'sling_1', pouch.x, pouch.y - 9, 18, { flip, rot: flip ? -ang + Math.PI : ang });
    band(tipF);                                                          // the near band in front of everything
    if (kick > 0 && kq < 0.4) { const u = SLING_DIR[p] || { ux: d, uy: 0.4 }; sprite(g, 'fx_3', c.x + u.ux * (30 + 50 * kq), c.y + u.uy * (30 + 50 * kq) - 18, 34 + 30 * kq, { flip: u.ux < 0, alpha: 0.85 * (1 - kq / 0.4) }); }   // 2026-12-02: a puff of air off the snap
  } else sprite(g, 'catapult_0', c.x, c.y - 14, 62, { flip });
  // flag in the side colour
  const fx = S.mx(p, S.FORT.back - 6), fy = S.FORT.h + 46 - drop;
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx, -fy - 46); g.stroke();   // the pole stands on the ground behind the castle
  const wave = Math.sin(now * 3 + p) * 4;
  g.beginPath(); g.moveTo(fx, -fy - 46); g.quadraticCurveTo(fx + d * 20, -fy - 50 + wave, fx + d * 38, -fy - 38); g.quadraticCurveTo(fx + d * 20, -fy - 30 - wave, fx, -fy - 24); g.closePath();
  g.fillStyle = col.main; g.fill(); g.stroke();
  // the chief: behind his blocks while he is at home, drawn again in front of the troops when he is out fighting
  if (ui.menu || ui.pick) drawChief(g, s, p, now);
}

/** Each side's building spots (owner, 2026-11-26; 3, or 4 / 2 by race trait): a numbered stone pad in the team colour. An empty pad
 *  shows a pulsing "+"; a built one keeps its number in the dirt below, so players always see they have exactly three. */
function drawSlots(g, s, now, top = false) {
  for (const p of [0, 1]) for (let i = 0; i < S.slotCount(s, p); i++) {
    const x = S.slotX(s, p, i), used = !!S.inSlot(s, p, i), col = COLORS[p], n = String(i + 1);   // numbered from the castle outwards on both sides
    if (used !== top) continue;
    if (used) {                                                    // a small number badge by the building's foot (drawn over it)
      g.beginPath(); g.arc(x + 30, -12, 10, 0, 7); g.fillStyle = col.main; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      text(g, n, x + 30, 12, 13, '#fff');
      continue;
    }
    const pulse = 0.5 + 0.5 * Math.sin(now * 3.5 + i);
    g.save();                                                      // an empty pad on the grass, dashed in the team colour
    g.beginPath(); g.ellipse(x, -6, 38, 11, 0, 0, 7); g.fillStyle = 'rgba(255,248,225,' + (0.35 + 0.15 * pulse) + ')'; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = col.main; g.setLineDash([9, 6]); g.lineDashOffset = -now * 12; g.stroke();
    g.restore();
    g.beginPath(); g.arc(x, -42, 15, 0, 7); g.fillStyle = col.main; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();   // the spot's number above it
    text(g, n, x, 42, 18, '#fff');
    g.globalAlpha = 0.6 + 0.4 * pulse; text(g, '+', x, 14, 26, '#fff'); g.globalAlpha = 1;
  }
}

function drawBuildings(g, s, now) {
  for (const b of s.buildings) {
    if (b.dead) continue;
    const col = COLORS[b.owner];
    if (b.kind === 'shield') {
      const left = Math.max(0, 1 - b.age / b.life), pulse = 0.5 + 0.08 * Math.sin(now * 5);
      g.save();
      const gr = g.createRadialGradient(b.x, 0, FORT.domeR * 0.55, b.x, 0, FORT.domeR);
      gr.addColorStop(0, 'rgba(160,220,255,0.05)'); gr.addColorStop(0.85, `rgba(150,215,255,${0.28 * pulse + 0.1})`); gr.addColorStop(1, 'rgba(255,255,255,0.75)');
      g.beginPath(); g.arc(b.x, 0, FORT.domeR, Math.PI, 0); g.closePath(); g.fillStyle = gr; g.fill();
      g.lineWidth = 4; g.strokeStyle = col.light; g.setLineDash([left * 400, 4000]); g.beginPath(); g.arc(b.x, 0, FORT.domeR, Math.PI, 0); g.stroke(); g.setLineDash([]);
      g.restore();
      bar(g, b.x, FORT.domeR + 46, 70, 9, b.hp / b.maxHp, '#8fd8ff');      // above the flingshot's fork, which stands through the top of the dome now that the dome is centred on the castle
      continue;
    }
    const bk = buildKey(s.players[b.owner].race, b.kind), bi = spr(bk);
    const gap = S.slotCount(s, b.owner) > 1 ? Math.abs(S.slotX(s, b.owner, 1) - S.slotX(s, b.owner, 0)) : 100;
    const h = Math.min(S.GEOM[b.kind].h + 10, bi ? Math.min(100, gap + 16) * bi.height / bi.width : 999);      // a wide picture is held to its spot's width (spots are 60 to 100 apart by race), so neighbours do not swallow each other
    // whose it is (art review A12): the same outlined team-colour disc the troops stand on, under the building's foot
    { const rw = Math.max(24, (bi ? h * bi.width / bi.height : 48) * 0.5); g.beginPath(); g.ellipse(b.x, 1, rw, 8, 0, 0, 7); g.fillStyle = col.main; g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1; g.lineWidth = 2; g.strokeStyle = col.dark; g.stroke(); }
    g.save(); if (b.flash > 0) g.filter = 'brightness(1.7)';
    sprite(g, bk, b.x, -4, h, { flip: b.owner === 1 });
    if (b.kind === 'mine') text(g, `+${BUILD.mine.income}`, b.x, h + 14 + Math.sin(now * 3 + b.id) * 2, 14, '#ffe36b');
    g.restore();
    if (b.hp < b.maxHp) bar(g, b.x, h + 6, 44, 7, b.hp / b.maxHp, col.main);
  }
}

// A troop's class (UNIT[k].cls, set by the balance lane) as a coloured chip: one colour per job, a short code where
// there is no room for the word, and a leading wing mark for the flying ones.
export const CLS = {
  'Melee': ['#c8553a', 'MEL'], 'Ranged': ['#3f8fd6', 'RNG'], 'Anti-air': ['#2bb3c4', 'AA'], 'Anti-ground': ['#8a6a2e', 'AG'],
  'Siege': ['#7d6f66', 'SIEGE'], 'Bomber': ['#e08a1e', 'BOMB'], 'Support': ['#4caf50', 'SUP'],
};
/** { col, short, full } for a class name; flying classes take the colour of what they do. */
function clsOf(cls) {
  if (!cls) return null;
  const fly = cls.startsWith('Flying '), base = fly ? cls.slice(7) : cls, key = Object.keys(CLS).find((k) => k.toLowerCase() === base.toLowerCase()) || 'Melee';
  return { col: CLS[key][0], short: (fly ? '\u2191' : '') + CLS[key][1], full: cls, fly };
}
/** A class chip centred on (cx, y is its top edge, y-up). */
function clsChip(g, c, cx, top, size, label, maxW = 1e9) {
  g.font = FONT(size); let tw = g.measureText(label).width;
  if (tw + size * 0.9 > maxW) { size = Math.max(6, size * (maxW - size * 0.9) / tw); g.font = FONT(size); tw = g.measureText(label).width; }   // whole words, shrunk to fit
  const w = tw + size * 0.9, h = size * 1.35;
  rrect(g, cx - w / 2, -top, w, h, h / 2); g.fillStyle = c.col; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(30,16,4,0.7)'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(label, cx, -(top - h / 2) + 0.5);
  return w;
}

// A troop's animation. The original sheet t_<unit> has four frames (move A, move B, attack, hurt); the extra sheet
// u2_<unit> adds six in-betweens (move A>B, move B>A, attack mid-swing, attack recover, hurt flinch, hurt recover), so
// a walk is 4 frames, an attack 3 and a hit 3. Until a troop's extra sheet is loaded it plays the original four.
const MACHINE = new Set(['aliens_saucer', 'aliens_mothership', 'robots_drone', 'robots_gunship', 'military_chopper', 'military_bomber', 'pirates_sloop', 'steampunk_gyro', 'steampunk_zeppelin']);   // flyers that never flap
// melee troops whose blow is a cut (a slash arc), by full key; every other melee blow is a thump (an impact burst):
// the Steam Knight's lance thrust and the Thorn Elemental's vines land as a burst, not a sword crescent (art review A07)
const BLADE = new Set(['fantasy_shieldbearer', 'fantasy_dancer', 'undead_skeleton', 'pirates_deckhand', 'pirates_bosun', 'beastfolk_goblin', 'robots_scrap', 'elementals_imp', 'steampunk_clockwork']);
const ROTOR = new Set(['military_chopper', 'robots_drone', 'robots_gunship', 'steampunk_gyro']);      // flyers held up by blades that must never stop
const REG0 = [1, 0, 0];
// Where a ground troop's feet are drawn for its lane (the rules' u.lane, 0 back .. 1 front). The lanes are drawn shallow
// so the front row's feet and team discs stay on the grass, clear of the first button row (art review A15).
const LANE_Y = (u) => 2 - u.lane * 5;
// How each kind of shot moves (docs/ANIMATION-RESEARCH.md): straight and instant-looking, tumbling, or glowing with a tail
const SHOT_STRAIGHT = new Set(['bullet', 'tracer', 'rivet', 'ray', 'laser', 'dart', 'ring', 'zap', 'screech', 'wail', 'gust', 'shotball', 'shell']);
const SHOT_SPIN = new Set(['rock', 'coconut', 'keg', 'bomb', 'grenade', 'ball', 'shotball']);
const SHOT_GLOW = new Set(['fire', 'gfire', 'magma', 'orb', 'wisp', 'skull', 'wail', 'ice', 'acid']);
const SHOT_GUN = new Set(['bullet', 'tracer', 'rivet', 'shotball', 'shell', 'grenade', 'ball']);
const ACT_T = 0.28, HURT_T = 0.25;               // how long the rules keep u.act and u.hurt up after a strike or a hit
/** Which picture a troop shows now: { key, k (height multiplier), dy (lift, as a share of the height) }. */
function unitFrame(u, spec, now, hit) {
  // Preserve propulsion through every live state; recoil, squash and hit tint are
  // applied to this same rig below. All rigs reuse the accepted original flight art.
  if(hasRotorRig(u.kind) && spr(`f_${u.kind}_0`)) {
    const m=art.meta[`f_${u.kind}`];return {key:`f_${u.kind}_0`,k:m.k||1,dy:m.dy||0,rotor:{kind:u.kind,now,id:u.id}};
  }
  const base = (i) => ({ key: unitKey(u.kind, i), k: 1, dy: 0 });
  const xm = art.meta?.[`u2_${u.kind}`], has = !!xm && !!spr(`u2_${u.kind}_0`);
  const extra = (i) => ({ key: `u2_${u.kind}_${i}`, k: xm.k || 1, dy: xm.dy || 0 });
  // a hit plays flinch, knocked back, recover. Under rapid fire the rules restart u.hurt every few frames: the flinch
  // then shows only for the first blow of the run, and the troop stays knocked back until the blows stop
  // a troop with its own hurt sheet (h_<unit>: flinch, knocked back, recover, drawn on its flight model) plays that
  const hm = art.meta?.[`h_${u.kind}`];
  if (u.hurt > 0 && hm && spr(`h_${u.kind}_0`)) return { key: `h_${u.kind}_${hit && now - hit.t0 < 0.05 ? 0 : u.hurt > 0.09 ? 1 : 2}`, k: hm.k || 1, dy: hm.dy || 0 };
  if (u.hurt > 0) return !has ? base(3) : hit && now - hit.t0 < 0.05 ? extra(4) : u.hurt > 0.09 ? base(3) : extra(5);
  // rotor craft keep flying while they shoot (art review A10): their attack sheet holds the blades at one angle, so it
  // shows only for the instant of the shot (its muzzle flash) and the flight cycle, blades turning, plays around it
  const spin = ROTOR.has(u.kind) && !!spr(`f_${u.kind}_0`) && !(ACT_T - u.act >= 0.035 && ACT_T - u.act < 0.12);
  if (u.act > 0 && !spin) {
    const e = Math.max(0, ACT_T - u.act);
    // Ranged shots begin on their release picture; melee keeps its short wind-up.
    // Both then follow through and recover using their original painted frames.
    const am = art.meta?.[`a_${u.kind}`];
    if (am && spr(`a_${u.kind}_0`)) return { key: `a_${u.kind}_${attackFrameIndex(e,!!spec.range)}`, k: am.k || 1, dy: am.dy || 0 };
    if (!has) return base(2);
    // a shooter is already at full draw when its shot leaves; a fighter is caught mid-swing first
    return spec.range ? (e < 0.14 ? base(2) : extra(3)) : e < 0.05 ? extra(2) : e < 0.18 ? base(2) : extra(3);
  }
  // ground troops walk on their own six-frame cycle (sheet w_<unit>, drawn as one picture so the body holds still and
  // the legs stride and swap). One cycle covers about 0.85 of the troop's height in ground, so the feet do not slide;
  // squad mates start on different frames.
  const wk = spec.air ? null : `w_${art.meta?.[`w_${u.kind}`] ? u.kind : spec.art}`, wm = wk && art.meta?.[wk];
  if (wm && spr(`${wk}_0`)) {
    // with the in-between sheet (w2_) the cycle plays as twelve frames: 1 A 2 B 3 C 4 D 5 E 6 F
    const w2 = `w2_${wk.slice(2)}`, m2 = art.meta?.[w2], twelve = !!m2 && !m2.off && !!spr(`${w2}_0`), ph = u.walk / 0.09 / (spec.r * 3.5 * 0.85);
    if (twelve) { const j = (Math.floor(ph * 12) + u.id * 4) % 12, i = j >> 1; return j % 2 ? { key: `${w2}_${i}`, k: m2.k || 1, dy: 0, walk: true } : { key: `${wk}_${i}`, k: wm.k || 1, dy: 0, walk: true }; }
    const i = (Math.floor(ph * 6) + u.id * 2) % 6; return { key: `${wk}_${i}`, k: wm.k || 1, dy: 0, walk: true };
  }
  // flyers have a six-frame flying cycle (sheet f_<unit>): creatures flap, machines hold their wings and hull rigid
  // and only spin rotors and propellers, ghosts and clouds ripple
  const fm = spec.air && art.meta?.[`f_${u.kind}`];
  if (fm && spr(`f_${u.kind}_0`)) {
    const f2 = art.meta?.[`f2_${u.kind}`], rate = MACHINE.has(u.kind) ? 18 : 9;
    // These two f2 sheets redraw the body rather than interpolate it; keep the registered six-frame model.
    if (!MONSTER_FLIGHT.has(u.kind) && f2 && !f2.off && spr(`f2_${u.kind}_0`)) { const j = Math.floor(now * rate * 2 + u.id * 3.4) % 12, i = j >> 1; return j % 2 ? { key: `f2_${u.kind}_${i}`, k: f2.k || 1, dy: f2.dy || 0 } : { key: `f_${u.kind}_${i}`, k: fm.k || 1, dy: fm.dy || 0 }; }
    return { key: `f_${u.kind}_${Math.floor(now * rate + u.id * 1.7) % 6}`, k: fm.k || 1, dy: fm.dy || 0 };
  }
  if (!has) return base(spec.air ? Math.floor(now * 5 + u.id) % 2 : Math.floor(u.walk) % 2);
  const i = spec.air ? Math.floor(now * 10 + u.id * 1.7) % 4 : Math.floor(u.walk * 2) % 4;
  return i === 0 ? base(0) : i === 1 ? extra(0) : i === 2 ? base(1) : extra(1);
}

const HELD = new Map();                               // troop id -> { key, fr, t }: the pose it is showing and since when
const HITS = new Map();                               // troop id -> { t0, seen, kick }: the run of blows it is taking
function drawUnits(g, s, now) {
  beginPoseFrame();
  const basis=g.getTransform();
  if (HITS.size > 400) HITS.clear();
  if (HELD.size > 600) HELD.clear();
  const us = s.units.slice().sort((a, b) => (UNIT[a.kind].air ? 1 : 0) - (UNIT[b.kind].air ? 1 : 0) || b.lane - a.lane);
  for (const liveUnit of us) {
    const u = terminalTroopPose(liveUnit,s);
    const spec = UNIT[u.kind], col = COLORS[u.owner], h = spec.r * 3.5, air = !!spec.air;
    if (u.kind === 'military_bomber') loadSprite('ultfx_a_1'); // its painted olive/yellow payload, before release
    const y = air ? (u !== liveUnit && s.ko.loser === u.owner ? victoryFlightY(u.kind,u.y,h,{y:0},false,DRAW_LAY,art.meta) : u.y + Math.sin(now * 2.4 + u.id) * 6) : LANE_Y(u);
    const victory = s.ko && s.ko.loser >= 0 && s.ko.winner === u.owner && (s.phase === 'roundOver' || s.phase === 'over');
    if (victory) {
      const machine = MACHINE.has(u.kind) || u.kind === 'military_tank' || u.kind === 'robots_tread';
      const dance = victoryDance(s.time - s.ko.at, u.id, air, machine), face = S.dir(u.owner) * (dance.turn ? -1 : 1);
      // Advance the painted feet/wings even though combat has stopped. Never retain a frozen attack,
      // muzzle flash or hurt tint on the winner, and never move the actual collision body.
      const footTime = air || dance.step < 4 ? dance.stride : dance.step < 6 ? .32 : 0;
      const pose = { ...u, hurt: 0, act: 0, walk: footTime * 0.09 * h * 0.85 };
      const fr = unitFrame(pose, spec, s.time - s.ko.at, null), rg = art.reg?.[fr.key] || REG0, hk = h * fr.k;
      const x = u.x + S.dir(u.owner) * dance.x * h, yy = air ? victoryFlightY(u.kind,u.y,h,dance,machine,DRAW_LAY,art.meta) : y + dance.y * h;
      g.globalAlpha = 1; drawVictoryMarker(g, x, air ? 0 : -y + 1, spec.r, air, col.main, DRAW_LAY.s * DRAW_LAY.dpr);
      sprite(g, fr.key, x + face * rg[1] * hk, yy + fr.dy * h + rg[2] * hk, hk * rg[0], { basis, contrast: CONTRAST_KINDS.has(u.kind), rotor: fr.rotor, flip: face < 0, rot: S.dir(u.owner) * dance.rot, sx: dance.sx, sy: dance.sy });
      if (art.trace) art.trace.push(['victory', u.id, u.kind, fr.key, !!spr(fr.key), dance.step, x, yy, face]);
      continue;
    }
    let hit = u !== liveUnit ? null : HITS.get(u.id);
    if (u.hurt > 0) { if (!hit || now - hit.seen > 0.1) { HITS.set(u.id, hit = { t0: now, seen: now, kick: 0 }); art.onSound?.('hit', u.x); } hit.seen = now; }
    let fr = prepareBomberFrame(u, s, unitFrame(u, spec, now, hit), {spr, meta:art.meta});
    const dirU = attackFacing(u, now, s.hits, s.fx, s.units);
    if (art.trace) { art.trace.push(['face', u.id, u.kind, dirU]); if(fr.rotor)art.trace.push(['rotor',u.id,u.kind,rotorPhase(now,u.id)]); }
    // Hold ordinary combat pictures briefly to prevent rapid-hit flicker. A new
    // ranged release bypasses a completed flinch so it matches the real projectile.
    fr = holdCombatFrame(HELD,u,fr,now,!!spec.range,spr);
    if (art.trace) art.trace.push(['u', u.id, u.kind, fr.key, !!spr(fr.key), +(spec.r * 3.5 * fr.k).toFixed(1), +fr.dy.toFixed(3), +u.x.toFixed(1), +(u.hurt || 0).toFixed(3), +(u.act || 0).toFixed(3)]);     // test hook: tools/art_battle_record.mjs
    const koS = s.ko && s.ko.loser >= 0 && (s.phase === 'roundOver' || s.phase === 'over') ? s.ko : null;
    const lose = koS && u.owner === koS.loser;
    let hop = air || u.act > 0 || u.hurt > 0 || lose ? 0 : Math.abs(Math.sin(u.walk * Math.PI)) * spec.r * 0.22;
    if (fr.walk) hop = 0;                           // the walk cycle has its own bob drawn in
    if (lose) { g.save(); g.filter = 'saturate(0.35) brightness(0.85)'; }
    // team-colour disc on the ground (a fainter shadow under flyers)
    g.globalAlpha = 1;
    drawGroundMarker(g, u.x, air ? 0 : -y + 1, spec.r, air, col, DRAW_LAY.s * DRAW_LAY.dpr);
    // eased body motion on top of the frames: a hit knocks the troop back and it springs upright again, a strike
    // lunges forward and settles; both ease in and out so nothing snaps
    const he = u.hurt > 0 ? 1 - u.hurt / HURT_T : -1, ae = u.act > 0 && u.hurt <= 0 ? Math.max(0, 1 - u.act / ACT_T) : -1;
    // knock-back eases toward where the hit has got to (out while the blows land, home as it recovers) instead of
    // being read straight off u.hurt, so a second blow mid-recovery does not snap the troop back to upright first
    let kick = 0;
    if (hit) { kick = reactionKick(hit,u.hurt,now); if (u.hurt <= 0 && kick < 0.02) HITS.delete(u.id); }
    const lunge = ae >= 0 ? Math.sin(Math.PI * Math.min(1, ae * 1.3)) : 0;
    const lean = (lunge * 0.1 - kick * 0.14 + (fr.prep?.lean||0)) * dirU, dx = (lunge * spec.r * 0.28 - kick * spec.r * 0.38) * dirU;
    const hc = hit ? (now - hit.t0) / 0.075 : 9, sq = (hc >= 0 && hc < 1 ? 1 - 0.08 * Math.sin(Math.PI * hc) : 1)*(fr.prep?.sy||1);                 // a quick squash as the blow lands
    g.save();
    const fl = he >= 0 && he < 0.22 ? `brightness(${1.9 - he * 4})` : '';
    if (u.slow > 0 || fl) g.filter = `${u.slow > 0 ? 'hue-rotate(160deg) saturate(0.7) ' : ''}${fl}`.trim();                      // white flash on the hit
    const rg = art.reg?.[fr.key] || REG0, hk = h * fr.k;         // the frame's registration: holds the body steady through its cycle
    if (!sprite(g, fr.key, u.x + dx + dirU * rg[1] * hk, y + hop + fr.dy * h + rg[2] * hk, hk * rg[0], { basis, contrast: CONTRAST_KINDS.has(u.kind), rotor: fr.rotor, flip: dirU < 0, rot: lean + (lose ? -dirU * (0.22 + 0.04 * Math.sin(now * 2 + u.id)) : 0), sx: 2 - sq, sy: lose ? sq * 0.92 : sq }) && !coming(fr.key)) { g.beginPath(); g.arc(u.x, -y - spec.r, spec.r, 0, 7); g.fillStyle = col.main; g.fill(); }
    rememberPose(u,{key:fr.key,x:u.x+dx+dirU*rg[1]*hk,y:y+hop+fr.dy*h+rg[2]*hk,h:hk*rg[0],flip:dirU<0,rot:lean,sx:2-sq,sy:sq,rotor:fr.rotor,contrast:CONTRAST_KINDS.has(u.kind),ground:air?0:y});
    g.restore();
    drawBomberCue(g,fr,{x:u.x+dx+dirU*rg[1]*hk,y:y+hop+fr.dy*h+rg[2]*hk,h:hk*rg[0],face:dirU,now,seed:u.id},{sprite,trace:art.trace});
    if (!spec.range && !spec.heal && ae >= 0.1 && ae < 0.62) {       // a melee blow: a blade leaves a slash arc, anything else an impact burst, where it lands
      const blade = BLADE.has(u.kind), fxi = spr(blade ? 'proj_f_4' : 'proj_f_5'), q = (ae - 0.1) / 0.52;
      if (fxi) { const sz = h * (blade ? 0.8 : 0.55) * (0.75 + 0.45 * q); stamp(g, fxi, u.x + dirU * (spec.r * 1.25 + (blade ? 4 : 8) * q), y + h * 0.5, sz * fxi.width / fxi.height, sz, { flipX: dirU < 0, alpha: 1 - q * q, rot: blade ? (q - 0.5) * 0.5 : 0 }); }
    }
    if (spec.siege && !spec.range && ae >= 0.15) {                 // painted fragments only when the blow reaches masonry
      const tp = art.tips?.[unitKey(u.kind, 2)], im2 = spr(unitKey(u.kind, 2)), w2 = im2 ? h * im2.width / im2.height : h;
      const ox = u.x + dirU * ((tp ? tp[0] - 0.5 : 0.4) * w2), oy = y + (tp ? 1 - tp[1] : 0.5) * h, q = (ae - 0.15) / 0.85;
      drawMeleeStructureChips(g,u,s,ox,oy,q,dirU,debris);
      g.globalAlpha = 1;
    }
    if (air) drawAirMarker(g, u.x, -(y + h + 12), col.main, DRAW_LAY.s * DRAW_LAY.dpr);
    if (u.hp < u.maxHp && !koS) bar(g, u.x, y + h + 4, Math.max(22, spec.r * 2), 6, u.hp / u.maxHp, col.main);
    if (lose) g.restore();
  }
}

function drawBonuses(g, s, now) {
  for (const b of s.bonuses) {
    const y = S.bonusY(b);
    if (b.state === 'fly') {
      sprite(g, 'bonus_crate_2', b.x, y - 56, 112, { rot: Math.sin(now * 1.6 + b.bob) * 0.05 });
      text(g, S.BONUS[b.kind].name, b.x, y + 58, 13, '#fff6c8');
    } else {
      const blink = b.state === 'ground' && b.t > S.CRATE_LIFE - 5 && Math.floor(now * 6) % 2;
      if (!blink) {
        const rot = b.state === 'fall' ? Math.sin(now * 9) * 0.15 : 0;
        sprite(g, 'bonus_crate_3', b.x, y - 2, 46, { rot });
      }
      if (b.state === 'ground') text(g, S.BONUS[b.kind].name + ' - hit to claim', b.x, 62 + Math.sin(now * 4) * 3, 15, '#fff6c8');
    }
  }
}

function drawShots(g, s) {
  for (const pr of s.projectiles) {
    const a = AMMO[pr.ammo], size = (pr.shard ? 14 : a.size * 2.5);
    if (pr.ult) {                                 // an ultimate's barrage: the caster's own shell, bomb or flaming ball, nose down
      const uk = ultimatePayload(s.players[pr.owner]?.race), ui2 = spr(uk);
      if (ui2) {
        const h = 66 + 4 * Math.sin(pr.t * 16);
        for (let i=2;i>=1;i--) stamp(g,ui2,pr.x,pr.y+30+i*24,h*ui2.width/ui2.height*.8,h*.8,{alpha:.18/i});
        stamp(g, ui2, pr.x, pr.y + 30, h * ui2.width / ui2.height, h);
        continue;
      }
    }
    if (pr.rolling != null) {                     // rolling along the ground: the wheel turns the way it travels and kicks up dust behind it
      const d = Math.sign(pr.vx) || 1;
      for (let i = 0; i < 4; i++) { const q = ((pr.t * 3.2 + i / 4) % 1); sprite(g, 'fx_3', pr.x - d * (size * 0.5 + q * 46), 2 + q * 10, 12 + q * 22, { alpha: 0.5 * (1 - q) }); }
      sprite(g, shotKey(pr.ammo), pr.x, pr.y - size / 2 + Math.abs(Math.sin(pr.t * 23)) * 1.5, size, { rot: pr.spin, anchorY: 1 });
      continue;
    }
    // motion streak
    g.strokeStyle = pr.ammo === 'fire' ? 'rgba(255,170,60,0.55)' : 'rgba(255,255,255,0.45)'; g.lineWidth = size * 0.45; g.lineCap = 'round';
    g.beginPath(); g.moveTo(pr.x, -pr.y); g.lineTo(pr.x - pr.vx * 0.035, -(pr.y - pr.vy * 0.035)); g.stroke();
    sprite(g, pr.shard ? 'shots_0' : shotKey(pr.ammo), pr.x, pr.y - size / 2, size, { rot: pr.spin * (pr.vx > 0 ? 1 : -1), anchorY: 1 });
  }
}

/** Where the troop that fired bolt f holds the tip of its weapon, in world coords (null if it cannot be found).
 *  Uses the same size and place drawUnits gives the troop. */
// What each shooting troop fires, so the shot matches the weapon in its attack picture. Sprite shots are frames of the
// Original projectile sprites, including compact energy packets; never stretch them across a firing lane.
const PROJ = {
  arrow: ['proj_a_0', 26], bullet: ['proj_a_1', 16], ball: ['proj_a_2', 17], rock: ['proj_a_3', 17], grenade: ['proj_a_4', 13], fire: ['proj_a_5', 28],
  gfire: ['proj_b_0', 28], ray: ['proj_b_1', 18], acid: ['proj_b_2', 20], web: ['proj_b_3', 20], skull: ['proj_b_4', 26], ice: ['proj_b_5', 22],
  gust: ['proj_c_0', 26], claw: ['proj_c_1', 26], wisp: ['proj_c_2', 22], bomb: ['proj_c_3', 16],
  laser: ['proj_d_0', 15], zap: ['proj_d_1', 30], shotball: ['proj_d_2', 20], tracer: ['proj_d_3', 24], rivet: ['proj_d_4', 20], ring: ['proj_d_5', 18],
  javelin: ['proj_e_0', 30], screech: ['proj_e_1', 22], spike: ['proj_e_2', 22], coconut: ['proj_e_3', 15], wail: ['proj_e_4', 26], magma: ['proj_e_5', 24],
  orb: ['proj_f_0', 20], dart: ['proj_f_1', 18], shell: ['proj_f_2', 22], keg: ['proj_f_3', 17],
};
const SHOT = {
  // one thing per shooter: within a race no two troops fire the same projectile
  archer: 'arrow', gryphon: 'javelin', dragon: 'fire', trooper: 'ray', walker: 'zap', spitter: 'acid', saucer: 'ring', mothership: 'orb',
  laser: 'laser', drone: 'dart', gunship: 'tracer', spider: 'web', cyclops: 'rock', bats: 'screech', gargoyle: 'spike',
  rifles: 'bullet', grenadier: 'grenade', tank: 'shell', chopper: 'tracer', necro: 'skull', ghost: 'wail', bonedrake: 'gfire',
  buccaneer: 'shotball', cannoneer: 'ball', parrots: 'coconut', sloop: 'keg', frost: 'ice', gale: 'gust', storm: 'zap',
  shaman: 'wisp', wyvern: 'magma', tesla: 'zap', gyro: 'rivet', zeppelin: 'bomb', bomber: 'bomb', vultures: 'bomb',
};
const SHOT_HIT = { magma: '#ff8a3c', laser: '#8fd0ff', zap: '#fff6a0', ring: '#8fd0ff', orb: '#9dff6a', dart: '#8fd0ff', wail: '#b6e3ff', fire: '#ffb347', gfire: '#9dff6a', acid: '#9dff6a', ray: '#b6f6ff', ice: '#d6f3ff', skull: '#b6e3ff', wisp: '#b9ffb0', web: '#ffffff', gust: '#ffffff' };
const BOLT = new WeakMap();                           // bolt effect -> { sp, m, flyer }, fixed at first draw
function shooterOf(s, f) {
  return shotShooter(s.units,f);
}
function muzzleOf(s, f, now) {
  const u = shooterOf(s, f);
  if (!u) return null;
  const spec = UNIT[u.kind], ak = `a_${u.kind}_1`, own = !!spr(ak) && !!art.tips?.[ak], key = own ? ak : unitKey(u.kind, 2), im = spr(key), tp = art.tips?.[key];
  if (!im || !tp) return null;
  const h = spec.r * 3.5 * (own ? art.meta[`a_${u.kind}`].k || 1 : 1), w = h * im.width / im.height, y = spec.air ? u.y + Math.sin(now * 2.4 + u.id) * 6 : LANE_Y(u);
  return { x: u.x + (TRACKED_FACING.has(u.kind) ? Math.sign(f.tx-u.x) || monsterFacing(u, now) : S.dir(u.owner)) * (tp[0] - 0.5) * w, y: y + (1 - tp[1]) * h };
}

// ---- cartoon dust: things that break go up in a puffy cloud (sheet dust2, five frames of one burst) and throw out
// stones, bricks and planks (sheet rubble2). tools/art_dust_manifest.py; owner 2026-11-26. ----
const DUST_AT = [0, 0.1, 0.26, 0.6, 0.84, 1.001];      // when each frame of the burst starts, as a share of its life
/** One dust burst at world (x, y = its foot), q running 0..1. size is the height of its biggest frame. False until the sheet is in. */
function cloud(g, x, y, size, q, { flip = false, alpha = 1 } = {}) {
  let i = 0; while (i < 4 && q >= DUST_AT[i + 1]) i++;
  const im = spr(`dust2_${i}`), ref = spr('dust2_2');
  if (!im || !ref) return false;
  const loc = (q - DUST_AT[i]) / (DUST_AT[i + 1] - DUST_AT[i]);                 // how far through this frame
  const pop = i === 0 ? 0.7 + 0.5 * loc : 1 + 0.1 * loc, h = size * im.height / ref.height * pop, w = h * im.width / im.height;
  const squash = i === 2 ? 1 + 0.07 * Math.sin(loc * Math.PI) : 1;               // the big cloud swells once
  stamp(g, im, x, y + h * 0.36 + (i > 2 ? size * 0.12 * (i - 3 + loc) : 0), w * squash, h / squash, { flipX: flip, alpha: alpha * (i === 4 ? 1 - loc : 1) });
  return true;
}
/** n pieces of rubble thrown from world (x, y), q running 0..1: they arc out, spin, drop to the ground and fade. */
function debris(g, x, y, q, n, seed, { size = 14, away = 0, speed = 1, set = [0, 1, 2, 3, 4] } = {}) {
  return drawDebris(g,x,y,q,n,seed,{size,away,speed,set},spr,DRAW_LAY.s*DRAW_LAY.dpr);
}
// ---- fling shot damage numbers. The rules do not say how much a shot took off, so main.js calls preStep before each
// step of the rules while shots are flying, and the number is what the struck side lost over that step. ----
let SNAP = null;
const CHIP_AT = [0, 0], FORT_IMPACTS=createFortImpactQueue({tracked:true});
const hpOf = (s) => ({ f: s.players.map((p) => p.fortHp), k: s.players.map((p) => p.kingHp), u: new Map(s.units.map((u) => [u.id, [u.hp, u.x, u.owner, u.y + (UNIT[u.kind]?.r || 12)]])), b: new Map(s.buildings.map((b) => [b, b.dead ? 0 : b.hp])),
  roll: s.projectiles.filter((q) => q.rolling != null).map((q) => q.owner) });
export function preStep(s) { SNAP = s.projectiles.length ? hpOf(s) : null; }
/** What side `foe` lost since the last preStep, near world x. Each loss is counted once (a second shot in the same step gets the rest). */
function shotDamage(s, foe, x) {
  if (!SNAP) return 0;
  const now = hpOf(s), lost = (a, b) => Math.max(0, (a || 0) - Math.max(0, b || 0));
  let n = lost(SNAP.f[foe], now.f[foe]) + lost(SNAP.k[foe], now.k[foe]);
  SNAP.f[foe] = now.f[foe]; SNAP.k[foe] = now.k[foe];
  for (const [id, was] of SNAP.u) if (was[2] === foe && Math.abs(was[1] - x) < 170) { n += lost(was[0], now.u.get(id)?.[0]); was[0] = now.u.get(id)?.[0] || 0; }
  for (const [b, was] of SNAP.b) if (b.owner === foe && Math.abs(b.x - x) < 170) { const h = b.dead ? 0 : b.hp; n += lost(was, h); SNAP.b.set(b, h); }
  return n;
}
/** After the step: a Rolling shot crushing troops makes no event of its own, so its numbers are read off here. */
export function postStep(s) {
  if (!SNAP || !SNAP.roll.length) return;
  for (const [id, was] of SNAP.u) {
    if (!SNAP.roll.includes(1 - was[2])) continue;
    const u = s.units.find((q) => q.id === id), n = was[0] - Math.max(0, u ? u.hp : 0);
    if (n >= 3 && s.projectiles.some((q) => q.rolling != null && q.owner !== was[2] && Math.abs(q.x - was[1]) < 60)) addDmg(was[1], was[3] + 22, n, 1 - was[2]);
  }
}
/** 2026-12-02: a number for damage near one that just popped (scatter shards, a rolling run) adds to it and pops again. */
function addDmg(x, y, n, p) {
  const t = performance.now(), near = VFX.find((f) => f.type === 'dmg' && f.p === p && t - f.born < 450 && Math.abs(f.x - x) < 120);
  if (near) { near.n += Math.round(n); near.born = t; near.bump = true; return near; }
  const f = { type: 'dmg', x, y, n: Math.round(n), p, dur: 1.05, born: t }; VFX.push(f); return f;
}
/** 2026-12-02: callouts for notable shots. A shot's troop kills and wrecked buildings arrive as their own events in the
 *  same step, so the callout waits a moment (CALL_WAIT ms) before it decides what to say. */
const CALL_WAIT = 130, CALL_AT = [0, 0];
function noteCall(p, x, y, n, king) {
  const t = performance.now(), open = VFX.find((f) => f.type === 'callout' && f.p === p && f.t0 == null && t - f.born < 250);
  if (open) { open.n += n; open.king ||= king; open.x = (open.x + x) / 2; return; }
  if (t - CALL_AT[p] < 700) return;                    // one at a time per player
  CALL_AT[p] = t;
  VFX.push({ type: 'callout', p, x, y, n, king, kills: 0, wreck: false, born: t, dur: 0.95 });
}
function callFor(p, x) { const t = performance.now(); return VFX.find((f) => f.type === 'callout' && f.p === p && f.t0 == null && t - f.born < 260 && Math.abs(f.x - x) < 170); }
export const debugVfx = () => VFX;                    // test hook (tools/art_collapse_shots.mjs)
// ---- one-off effects set off by rule events: main.js hands every event to noteEvent ----
const VFX = [];                                       // { type, x, y, p, dur, t0 } in wall-clock seconds, t0 set at first draw
const DOWN_AT = [null, null];                         // when each castle started to fall (wall clock), for the collapse
const ULT_WAVE = { robots: 0, monsters: 1, elementals: 2 }, ULT_RISE = { undead: 0, beastfolk: 1 };
const BEAMS = new WeakMap();                          // queued beam -> { fireAt } in wall-clock seconds
export function noteEvent(e, s) {
  if (e.type === 'fort-hit') {
    // The burst belongs on the castle. The rules report where the attacker was (a troop at the gate, a blast on the
    // ground in front), which is where a knocked-out chief lies: rubble seemed to come out of him (owner, 2026-11-26).
    // So the point is moved onto the castle's own wall, and small steady damage (fire, a troop's jabs) is thinned out.
    const [x0, x1] = S.fortSpan(e.p), front = e.p === 0 ? x1 : x0, t = performance.now(), small = (e.dmg || 0) < 4;
    if (small && t - (CHIP_AT[e.p] || 0) < 260) return;
    CHIP_AT[e.p] = t;
    const inside = e.x > x0 + 16 && e.x < x1 - 16, x = inside ? e.x : front - S.dir(e.p) * (14 + Math.random() * 26);
    const effect=FORT_IMPACTS.add(e.p,inside?e.x:front,Math.max(34,Math.min(FORT.h-6,(e.y??90)+(inside?0:45))),t,(e.dmg||0)>=14,()=>({ type: 'chips', x, y: Math.max(34, Math.min(FORT.h - 6, (e.y ?? 90) + (inside ? 0 : 20 + Math.random() * 50))), p: e.p, big: (e.dmg || 0) >= 14, dur: 0.75 }));
    if(effect)VFX.push(effect);
  }
  else if (e.type === 'impact' || e.type === 'shield-hit') {                     // a fling shot lands: what it took off, as a number that pops and floats up
    const n = shotDamage(s, e.type === 'impact' ? 1 - e.p : e.p, e.x);
    if (n >= 1) addDmg(e.x, Math.max(26, (e.y ?? 0) + 26), n, e.type === 'impact' ? e.p : 1 - e.p);
    if (e.type === 'impact') {                                                    // 2026-12-02: how hard it felt, a flash on a direct chief hit, a callout
      const king = e.on === 'king' && n >= 1;
      if (king && VFX.reduce((k, v) => k + (v.type === 'chiefhit'), 0) < 3) VFX.push({ type: 'chiefhit', x: e.x, y: e.y ?? 60, p: e.p, dur: 0.34 });
      if (n >= 1) noteCall(e.p, e.x, Math.max(150, (e.y ?? 0) + 120), n, king);
      trimDecorativeChips(VFX,70,FORT_IMPACTS.remove);
      return shotFeel(n, e.on, e.ammo);
    }
  }
  else if (e.type === 'destroyed' && e.kind !== 'shield' && S.GEOM[e.kind]) {   // 2026-12-02: the building's own picture flies apart
    const c = callFor(1 - e.p, e.x); if (c && e.kind !== 'mine') c.wreck = true;      // a mine has its own "Mine smashed!" toast
    if (VFX.reduce((k, v) => k + (v.type === 'shatter'), 0) < 6) VFX.push({ type: 'shatter', kind: e.kind, x: e.x, p: e.p, race: s.players[e.p].race, dur: 1.1 });
  }
  else if (e.type === 'fort-guarded') VFX.push({ type: 'guard', x: e.x, y: e.y ?? 90, p: e.p, dur: 0.5 });
  else if (e.type === 'fort-down') VFX.push({ type: 'collapse', p: e.p, x: e.x, dur: 1.9 });
  else if (e.type === 'chief-down') VFX.push({ type: 'dizzy', p: e.p, dur: 2.4 });
  else if (e.type === 'chief-up') VFX.push({ type: 'rise', p: e.p, dur: 0.8 });
  else if (e.type === 'power') VFX.push({ type: 'power', p: e.p, level: e.level, dur: 0.9 });
  else if (e.type === 'ult' && e.shape === 'summon') VFX.push({ type: 'summon', p: e.p, x: S.gateX(e.p) + S.dir(e.p) * 185, race: s.players[e.p].race, dur: 2.4 });
  if (e.type === 'bounty') { const c = callFor(e.p, e.x); if (c) c.kills++; }     // 2026-12-02: troops a callout's shot beat
  if (e.type === 'bounty' && UNIT[e.kind] && e.y != null && VFX.reduce((n, v) => n + (v.type === 'death'), 0) < 24) VFX.push({ type: 'death', pose: takeDeathPose(e), kind: e.kind, x: e.x, y: e.y, p: 1 - e.p, dur: UNIT[e.kind].air ? 1 : 0.75 });
  else if (e.type === 'round-start') { beginPoseFrame(); HITS.clear(); HELD.clear(); FORT_IMPACTS.clear(); VFX.length = 0; DOWN_AT[0] = DOWN_AT[1] = null; }
  trimDecorativeChips(VFX,70,FORT_IMPACTS.remove);
}
const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };      // steady pseudo-random per particle
// Death motion continues the last rendered pose; the simulation remains untouched.
function drawDeath(g,f,a,q) {
  const spec=UNIT[f.kind],key=unitKey(f.kind,3),h=spec.r*3.5;
  drawTroopDeath(g,f,a,q,{spec,sprite,spr,machine:MACHINE.has(f.kind),fallback:{key,x:f.x,y:f.y-spec.r,h,flip:f.p===1}});
}
function drawVfx(g, s, now) {
  for (const f of VFX) {
    if (f.type === 'callout' && f.t0 == null) {        // 2026-12-02: waits for the shot's kills and wrecks, then says the best one (or nothing)
      if (performance.now() - f.born < CALL_WAIT) continue;
      f.text = calloutText(f); if (!f.text) f.dur = 0;
    }
    if (f.t0 == null) { f.t0 = now; if (f.type === 'collapse') DOWN_AT[f.p] = now; }
    if (f.bump) { f.bump = false; f.popAt = now; f.dur = Math.max(f.dur, now - f.t0 + 0.85); }      // a merged number pops again and lives on
    const a = now - f.t0, q = Math.max(0, Math.min(1, a / f.dur));
    if (f.type === 'death') { drawDeath(g, f, a, q); continue; }
    if (f.type === 'dmg') {                           // a fling shot's damage: pops, floats up and fades; bigger hits are bigger and hotter
      const pq = Math.min(1, (now - (f.popAt ?? f.t0)) / 1.05);
      const pop = pq < 0.12 ? 0.5 + pq / 0.12 * 0.8 : pq < 0.22 ? 1.3 - (pq - 0.12) * 3 : 1, px = (f.n >= 60 ? 30 : f.n >= 25 ? 25 : 20) * pop;
      g.globalAlpha = q < 0.7 ? 1 : (1 - q) / 0.3;
      text(g, `-${f.n}`, f.x, f.y + 46 * (1 - (1 - q) * (1 - q)), px, f.n >= 60 ? '#ff7a3c' : f.n >= 25 ? '#ffd23c' : '#ffffff');
      g.globalAlpha = 1; continue;
    }
    if (f.type === 'chiefhit') {                      // 2026-12-02: a fling shot straight onto the chief: a star flash and a ring
      const st = spr('proj_f_5'), fl = spr('fx_0'), r = 18 + 62 * q;
      g.globalAlpha = (1 - q) * 0.9; g.lineWidth = 7 * (1 - q) + 1; g.strokeStyle = '#fff6c4'; g.beginPath(); g.arc(f.x, -f.y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
      if (st) stamp(g, st, f.x, f.y, 96 * (0.55 + 0.7 * q), 96 * (0.55 + 0.7 * q) * st.height / st.width, { rot: (f.p ? -1 : 1) * q * 0.5, alpha: 1 - q * q });
      if (fl && q < 0.6) stamp(g, fl, f.x, f.y, 64 * (0.6 + q), 64 * (0.6 + q) * fl.height / fl.width, { alpha: 1 - q / 0.6 });
      continue;
    }
    if (f.type === 'callout') continue;               // drawn last, over every effect (drawCallouts)
    if (f.type === 'shatter') {                       // 2026-12-02: a destroyed building's own picture breaks apart
      const key = buildKey(f.race, f.kind), im = spr(key);
      if (im) {
        const gap = S.slotCount(s, f.p) > 1 ? Math.abs(S.slotX(s, f.p, 1) - S.slotX(s, f.p, 0)) : 100;
        const h = Math.min(S.GEOM[f.kind].h + 10, Math.min(100, gap + 16) * im.height / im.width);      // as drawBuildings sizes it
        drawShatter(g, filteredSprite(im, 'none', Math.max(32, Math.ceil(h * DRAW_LAY.s * DRAW_LAY.dpr / 16) * 16)), f.x, h, f.p === 1, -S.dir(f.p), q, f.x | 0);
      }
      continue;
    }
    if (f.type === 'chips') {                         // the castle really hurt: a puff of dust bursts from its wall and bits of it fly back toward the attacker
      const away = -S.dir(f.p);
      if (!cloud(g, f.x, f.y, f.big ? 74 : 52, q)) { g.globalAlpha = (1 - q) * 0.55; g.fillStyle = '#d9cfc2'; g.beginPath(); g.arc(f.x, -f.y, 10 + 26 * q, 0, 7); g.fill(); g.globalAlpha = 1; }
      debris(g, f.x, f.y, q, f.big ? 6 : 4, f.x * 0.7 + f.y, { size: f.big ? 17 : 13, away, speed: 0.8 });
    } else if (f.type === 'guard') {                  // the chief still stands: the shot rings off a shield of light
      const c = COLORS[f.p].light, r = 16 + 34 * q;
      g.globalAlpha = (1 - q) * 0.9; g.lineWidth = 5 * (1 - q) + 1; g.strokeStyle = c; g.beginPath(); g.arc(f.x, -f.y, r, 0, 7); g.stroke();
      g.strokeStyle = '#fff6c4'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.4; g.moveTo(f.x + Math.cos(an) * r * 0.55, -f.y + Math.sin(an) * r * 0.55); g.lineTo(f.x + Math.cos(an) * r * 1.3, -f.y + Math.sin(an) * r * 1.3); }
      g.stroke();
    } else if (f.type === 'collapse') {               // the castle comes down: cartoon dust clouds burst out of it one after another while its stones and beams fly
      const [x0, x1] = S.fortSpan(f.p), w = x1 - x0;
      f.from = [x0 + w * 0.1, x1 - w * 0.1];
      for (let i = 0; i < 20; i++) {                   // pieces first, so the clouds roll over them
        const st = rnd(i, 6) * 0.55, dq = Math.max(0, Math.min(1, (a - st) / 1.25)); if (dq <= 0 || dq >= 1) continue;
        const bx = x0 + w * (0.1 + rnd(i, 7) * 0.8), by = 30 + rnd(i, 8) * (FORT.h - 20), vx = (rnd(i, 9) - 0.5) * 300, vy = 150 + rnd(i, 10) * 240, d = 15 + rnd(i, 11) * 15;
        let y = by + vy * dq - 640 * dq * dq, x = bx + vx * dq; if (y < d * 0.4) y = d * 0.4 + Math.abs(Math.sin(dq * 9 + i)) * 10 * (1 - dq);      // a little bounce where it lands
        const im = spr(`rubble2_${i % 5}`);
        if (im) stamp(g, im, x, y, d * im.width / im.height, d, { rot: dq * (rnd(i, 12) - 0.5) * 14, alpha: 1 - dq * dq * dq });
      }
      for (let i = 0; i < 8; i++) {                    // eight bursts: the first in the middle, then up the walls and along the foot
        const st = i * 0.11, dq = Math.max(0, Math.min(1, (a - st) / 1.05)); if (dq <= 0 || dq >= 1) continue;
        const cx = x0 + w * (i === 0 ? 0.5 : 0.1 + rnd(i, 4) * 0.8), cy = i === 0 ? FORT.h * 0.45 : i > 4 ? 26 + rnd(i, 5) * 20 : 50 + rnd(i, 5) * (FORT.h - 40), size = i === 0 ? 150 : 88 + rnd(i, 3) * 46;
        if (!cloud(g, cx, cy, size, dq, { flip: i % 2 === 1 })) { g.globalAlpha = (1 - dq) * 0.7; g.fillStyle = i % 2 ? '#e3d9cb' : '#cbbfae'; g.beginPath(); g.arc(cx, -cy, 26 + 70 * dq, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
    } else if (f.type === 'dizzy' && s.players[f.p]?.down > 0) {    // a chief out cold: stars circle his head
      const k = S.kingPos(f.p, s), im = spr('proj_f_5'), H = CHIEF_H * S.kingScale(f.p, s);
      if (im && a > 0.5) for (let i = 0; i < 3; i++) { const an = now * 4 + i * 2.094, sx = k.x - S.dir(f.p) * H * 0.45 + Math.cos(an) * 20, sy = H * 0.42 + Math.sin(an) * 6; stamp(g, im, sx, sy, 15, 15 * im.height / im.width, { alpha: Math.min(1, (a - 0.5) * 3) * (0.65 + 0.35 * Math.sin(an)), rot: an }); }
    } else if (f.type === 'power') {                  // a fling shot power level bought: gold rings burst from the sling on the castle roof, one spark per level
      const sp = S.fortSpan(f.p), x = (sp[0] + sp[1]) / 2, y = FORT.h + 45;
      g.save();
      for (let i = 0; i < 2; i++) { const c = Math.max(0, Math.min(1, q * 1.3 - i * 0.25)); if (c <= 0 || c >= 1) continue; g.beginPath(); g.arc(x, -y, 14 + c * 62, 0, 7); g.lineWidth = 9 * (1 - c) + 2; g.strokeStyle = `rgba(120,70,10,${0.5 * (1 - c)})`; g.stroke(); g.lineWidth = 6 * (1 - c) + 1; g.strokeStyle = `rgba(255,205,60,${1 - c})`; g.stroke(); }
      for (let i = 0; i < (f.level || 1); i++) { const an = -Math.PI / 2 + (i - ((f.level || 1) - 1) / 2) * 0.5, r = 22 + q * 58; g.beginPath(); g.arc(x + Math.cos(an) * r, -y + Math.sin(an) * r, 5 * (1 - q) + 1, 0, 7); g.fillStyle = `rgba(255,240,170,${1 - q})`; g.fill(); }
      g.restore();
    } else if (f.type === 'rise') {                   // back on his feet: a ring of light climbs him
      const k = S.kingPos(f.p, s), H = CHIEF_H * S.kingScale(f.p, s);
      g.globalAlpha = 1 - q; g.strokeStyle = '#fff1a8'; g.lineWidth = 4; g.beginPath(); g.ellipse(k.x, -(H * q), 30 * (1 - q * 0.4), 9, 0, 0, 7); g.stroke();
      g.strokeStyle = COLORS[f.p].light; g.lineWidth = 2; g.beginPath(); g.ellipse(k.x, -(H * q * 0.7), 36 * (1 - q * 0.4), 11, 0, 0, 7); g.stroke();
    } else if (f.type === 'bombdrop') {               // a bomb let go by a bomber: falls nose down, picks up speed, bursts on the ground
      const a = f.sim != null ? f.sim + (now - f.simAt) : now - f.t0, T = f.fall || 0.3;                          // the rules' drop time: the blast and the damage arrive together
      if (a < T) {
        const c = a / T, x = f.x + (f.tx - f.x) * c, y = f.y + (f.ty - f.y) * c * c, style = dropBombStyle(f.kind, f.big), im = art.img[style.key] || spr(style.key);
        if (im) { const h = style.height; g.globalAlpha = 0.4; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 5, -(y + h * 0.6)); g.lineTo(x - 5, -(y + h * 0.6 + 26 * c)); g.moveTo(x + 5, -(y + h * 0.6)); g.lineTo(x + 5, -(y + h * 0.6 + 20 * c)); g.stroke(); g.globalAlpha = 1; stamp(g, im, x, y, h * im.width / im.height, h, { rot: style.finned ? Math.sin(a * 14) * 0.08 * (1 - c) : a * 7 }); }      // the big bomb wobbles on its fins as it steadies; the round one tumbles
      } else {
        if (!f.hit) { f.hit = true; art.onSound?.('boom', f.tx); }
        const c = Math.min(1, (a - T) / (f.dur - T)), h = f.splash * 1.9;
        g.strokeStyle = `rgba(255,244,200,${0.85 * (1 - c)})`; g.lineWidth = 6 * (1 - c) + 1; g.beginPath(); g.ellipse(f.tx, -f.ty + 4, f.splash * (0.3 + 0.8 * c), f.splash * (0.3 + 0.8 * c) * 0.35, 0, 0, 7); g.stroke();
        sprite(g, `fx_${Math.min(3, Math.floor(c * 4))}`, f.tx, f.ty - h * 0.2, h, { alpha: 1 - c * c });
      }
    } else if (f.type === 'summon') {                 // a summon: the thing they come from rises out of the ground, holds, sinks
      const im = spr(`ultfx_c_${ULT_RISE[f.race] ?? 0}`);
      for(let i=0;i<3;i++) {
        const key=f.race==='undead'?'proj_b_4':'proj_c_2',phase=(a*.7+i/3)%1;
        sprite(g,key,f.x+(i-1)*42,phase*90,22+phase*8,{alpha:(1-phase)*.7,rot:Math.sin(a*3+i)*.2});
      }
      if (im) { const up = a < 0.35 ? a / 0.35 : a > f.dur - 0.5 ? Math.max(0, (f.dur - a) / 0.5) : 1, h = 150, e = up * up * (3 - 2 * up); g.globalAlpha = Math.min(1, up * 1.5); sprite(g, `ultfx_c_${ULT_RISE[f.race] ?? 0}`, f.x, -h * (1 - e) * 0.5, h, { flip: f.p === 1, sy: 0.5 + 0.5 * e }); }
    }
    g.globalAlpha = 1;
  }
  for (let i = VFX.length - 1; i >= 0; i--) if (VFX[i].t0 != null && now - VFX[i].t0 > VFX[i].dur) {
    const effect=VFX.splice(i,1)[0];if(effect.type==='chips')FORT_IMPACTS.remove(effect);
  }
  // Race-specific fronts remain pinned to the simulated wave. Painted echoes stay behind it.
  for (const w of s.waves || []) {
    const race=s.players[w.owner].race,key=`ultfx_b_${ULT_WAVE[race]??0}`,d=S.dir(w.owner),h=170;
    if(race==='robots') for(let i=2;i>=1;i--)sprite(g,key,w.x-d*(h*.25+i*28),0,h*(1-i*.12),{flip:d<0,alpha:.22/i});
    if(race==='elementals')for(let i=0;i<4;i++)sprite(g,`fire_${(Math.floor(now*10)+i)%3}`,w.x-d*(35+i*30),0,55+20*Math.sin(now*9+i)**2,{flip:d<0,alpha:.65});
    const bounce=race==='monsters'?Math.abs(Math.sin(now*16))*12:Math.sin(now*8)*3;
    sprite(g,key,w.x-d*h*.25,bounce,h,{flip:d<0,sx:1+.025*Math.sin(now*15),sy:1+.035*Math.cos(now*16)});
  }
  // Render the rule's queued orbital/tesla strike as converging charges and a painted blast.
  for (const q of s.ultq || []) {
    if(q.kind!=='beam')continue;
    if(!BEAMS.has(q)) {
      BEAMS.set(q,true);
      VFX.push({type:'beam',x:q.x,p:q.owner,race:s.players[q.owner].race,radius:S.raceOf(s,q.owner).ult.r,
        dur:Math.max(0,q.t)+.55,charge:Math.max(0,q.t),t0:now});
    }
  }
  for(const f of VFX)if(f.type==='beam')drawUltimateStrike(g,f,now-f.t0,{spr,stamp,sprite,ceiling:(DRAW_LAY.gy-68)/DRAW_LAY.s});
  drawCallouts(g, now);

}

/** 2026-12-02: "Bullseye!", "Triple!"...: pops well above the hit, drifts up, gone in under a second. At least ~26 css px on a phone. */
function drawCallouts(g, now) {
  for (const f of VFX) {
    if (f.type !== 'callout' || !f.text || f.t0 == null) continue;
    const q = Math.max(0, Math.min(1, (now - f.t0) / f.dur));
    const pop = q < 0.14 ? 0.4 + q / 0.14 * 0.85 : q < 0.26 ? 1.25 - (q - 0.14) * 2.1 : 1;
    const top = DRAW_LAY.gy / DRAW_LAY.s - 120, x = Math.max(130, Math.min(W - 130, f.x)), y = Math.min(top, f.y + 26 * q);
    g.save(); g.globalAlpha = q < 0.75 ? 1 : (1 - q) / 0.25; g.translate(x, -y); g.rotate((f.p ? 1 : -1) * 0.07);
    const px = Math.max(40, 26 / DRAW_LAY.s) * pop, star = spr('fx_0');
    if (star && f.king) for (const sd of [-1, 1]) stamp(g, star, sd * (f.text.length * px * 0.3 + 16), 0, px * 0.9, px * 0.9 * star.height / star.width, { rot: sd * now * 3 });
    text(g, f.text, 0, 0, px, f.king ? '#ffd23f' : '#fff1a8');
    g.restore();
  }
}
function drawFx(g, s, now) {
  for (const f of s.fires) {
    const n = Math.max(2, Math.round(f.r / 28)), a = Math.min(1, f.t / 0.8);
    for (let i = 0; i < n; i++) {
      const x = f.x + (i - (n - 1) / 2) * (f.r * 1.6 / n);
      if (f.kind === 'spore') { g.beginPath(); g.arc(x, -(22 + Math.sin(now * 2 + i) * 6), 24, 0, 7); g.fillStyle = `rgba(150,200,90,${0.35 * a})`; g.fill(); }
      else sprite(g, `fire_${(Math.floor(now * 9) + i) % 3}`, x, -3, 44 + (i % 2) * 8, { alpha: a });
    }
  }
  for (const f of s.fx) {
    const k = Math.max(0, Math.min(1, f.t / f.ttl));
    if (f.kind === 'boom') { const fr = Math.min(3, Math.floor(k * 4)), h = (f.r || 40) * (f.big ? 2.4 : 1.9);
      if (k < 0.5) { const q = k / 0.5; g.strokeStyle = `rgba(255,244,200,${0.8 * (1 - q)})`; g.lineWidth = (f.big ? 10 : 6) * (1 - q) + 1; g.beginPath(); g.arc(f.x, -f.y, (f.r || 40) * (0.3 + q * (f.big ? 1.5 : 1.1)), 0, 7); g.stroke(); } if (f.spore) g.filter = 'hue-rotate(70deg)'; sprite(g, `fx_${fr}`, f.x, f.y - h * 0.45, h, { alpha: 1 - k * k }); g.filter = 'none'; }
    else if (f.kind === 'burst' || f.kind === 'pop') sprite(g, 'fx_0', f.x, f.y - 30, 60 * (1 + k), { alpha: 1 - k });
    else if (f.kind === 'rubble') {
      // something built is smashed: a cartoon dust cloud bursts where it stood and bits of it fly out, spin and fall
      const who = f.owner ?? (f.x < S.MID ? 0 : 1), big = f.y > 20;                  // buildings (y 40) burst bigger than a single block
      if (!cloud(g, f.x, f.y - 4, big ? 118 : 84, k)) sprite(g, 'fx_3', f.x, f.y - 26, 70 * (0.6 + k), { alpha: 0.75 * (1 - k) });
      if (!debris(g, f.x, f.y, k, big ? 7 : 5, f.x * 0.37 + f.y, { size: big ? 19 : 15, set: f.mat === 'stone' || f.mat === 'iron' ? [0, 1, 4, 2] : [3, 0, 3, 2, 1, 4] }))
        chunks(g, blockKey(s.players[who].race, BLK[f.mat] == null ? 'wood' : f.mat, true), f.x, f.y, k, f.x * 0.37 + f.y);
    }
    else if (f.kind === 'coin') { const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15) * 0.8), cy = f.y + 20 + (1 - (1 - k) * (1 - k)) * 52; g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; sprite(g, 'ui_0', f.x - 16 * pop, cy - 9 * pop, 18 * pop); text(g, `+${f.gold}`, f.x + 8 * pop, cy, 18 * pop, '#ffe36b'); g.globalAlpha = 1; }
    else if (f.kind === 'poof') { if (!VFX.some((v) => v.type === 'death' && Math.abs(v.x - f.x) < 0.5 && Math.abs(v.y - f.y) < 0.5)) sprite(g, 'fx_3', f.x, f.y - 10, 50 * (1 + k), { alpha: 1 - k }); }      // a troop with its own exit (drawDeath) does not also get the puff
    else if (f.kind === 'bolt') {
      // a troop's shot starts at the tip of its weapon in the attack picture (assets/tips.json), not at a guessed
      // point on its body; fort and tower bolts keep the point the rules give
      let bx = f.x, by = f.y, info = BOLT.get(f);
      if (!info) {                                                  // first draw: the shooter is still standing where it fired from
        const sh0 = f.thin ? shooterOf(s, f) : null, m = sh0 ? muzzleOf(s, f, now) : null;
        const flyer = !!sh0 && s.units.some((e) => e.owner !== f.owner && UNIT[e.kind].air && Math.abs(e.x - f.tx) < 8 && Math.abs(e.y - f.ty) < 40);
        BOLT.set(f, info = { sp: sh0 ? UNIT[sh0.kind] : null, m, flyer, structure:boltStructureContact(f,s), drop: !!sh0 && !!UNIT[sh0.kind].drop });
        // a bomber (drop: true) lets a bomb fall straight down from its belly; it bursts on the ground as wide as its splash
        if (info.drop) VFX.push(info.vfx = { type: 'bombdrop', kind: sh0.kind, x: sh0.x, y: sh0.y + UNIT[sh0.kind].r * 0.4, tx: f.tx, ty: Math.max(8, f.ty - 20), big: UNIT[sh0.kind].r >= 20, splash: UNIT[sh0.kind].splash || 40, fall: f.fly || 0.6, dur: (f.fly || 0.6) + 0.5 });
        if (sh0) { const k0 = sh0.kind.split('_').slice(1).join('_'); art.onSound?.('shot_' + (SHOT[k0] || SHOT[String(UNIT[sh0.kind].art || '').split('_').slice(1).join('_')] || 'bullet'), f.x); }
      }
      // The rules' shot follows its target (the damage lands on the troop wherever it has got to by then), so the drawn
      // shot does too: it is matched to its pending hit in s.hits (same shooter, same arrival time) and its far end rides
      // the target until it arrives or the target falls; castles, buildings and chiefs stay where the rules aimed.
      if (info.hit === undefined) info.hit = (f.fly && s.hits.find((h) => h.tkind === 'unit' && h.by?.id === f.by && h.owner === f.owner && Math.abs(h.t + f.t - f.fly) < 0.05)) || null;
      const tg = info.hit?.target;
      if (tg && tg.hp > 0 && f.t < f.fly && !info.drop) info.aim = [tg.x, tg.y + UNIT[tg.kind].r];
      const ftx = info.aim ? info.aim[0] : f.tx, fty = info.aim ? info.aim[1] : f.ty;
      if (art.trace) art.trace.push(['b', f.by, +f.t.toFixed(3), +ftx.toFixed(1), +fty.toFixed(1), tg ? +tg.x.toFixed(1) : null, f.tx, f.fly]);     // test hook: tools/art_track_check.mjs
      if (info.drop) { if (info.vfx) { info.vfx.sim = f.t; info.vfx.simAt = now; } continue; }      // the bomb keeps the rules' clock while its shot lives
      if (false) continue;                                      // drawn by drawVfx: the bomb takes longer to fall than the rules' flash lasts
      if (info.m) { bx = info.m.x; by = info.m.y; }
      // what the shooter is decides the look: armour-piercing shots go clean through and spark out the far side,
      // anti-air shots that reach a flyer are brighter and burst on it
      const sp = info.sp, aa = !!sp && (sp.vsAir || 1) > 1 && info.flyer, pierce = !!sp?.pierce;      // the burst is for flyers only, not for roof blocks
      const shot = sp ? SHOT[sp.key?.split('_').slice(1).join('_')] || SHOT[String(sp.art || '').split('_').slice(1).join('_')] || 'bullet' : DEFENCE_SHOT[s.players[f.owner]?.race] || 'arrow';
      const lob = !!sp?.noAir && !pierce, pr = PROJ[shot] || PROJ.bullet, pim = spr(pr[0]) || spr('shots_0');
      // The path is a real throw (docs/ANIMATION-RESEARCH.md): steady across, and up and down under gravity for the
      // rules' flight time fl, so a slow lobbed shot climbs high and a quick one stays flat (peak = g * fl^2 / 8).
      // Lobbed things feel the world's full gravity; arrows, spears and spells a third of it; bullets and rays none.
      const fl = f.fly || f.ttl * 0.45, grav = lob ? S.G : SHOT_STRAIGHT.has(shot) ? 0 : S.G * 0.33, peak = Math.min(150, grav * fl * fl / 8);
      const at = (q) => [bx + (ftx - bx) * q, by + (fty - by) * q + peak * 4 * q * (1 - q)];
      const left = ftx < bx;
      if (shot === 'claw') {                                 // a bite, peck or claw: slash marks on the target, nothing flies
        if (pim) stamp(g, pim, ftx, fty, 26 * (0.7 + 0.5 * k), 26 * (0.7 + 0.5 * k) * pim.height / pim.width, { flipX: left, alpha: 1 - k * k });
      } else if (pim) {
        // the thing the weapon fires flies from its tip to the target (in an arc if it is lobbed), nose first, then a
        // puff where it lands; the rules give a shot a sixth of a second, so it is quick
        const q = Math.min(1, f.t / fl);                                      // flies for the rules' flight time; the damage lands as it arrives
        if (f.t < 0.05 && SHOT_GUN.has(shot)) {                               // muzzle flash: two frames of light at the barrel
          const r = (shot === 'shell' || shot === 'shotball' ? 15 : 9) * (1 - f.t / 0.05 * 0.4); g.globalAlpha = 0.95; g.fillStyle = '#fff6c8'; g.beginPath();
          for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? r * 0.38 : r; g.lineTo(bx + Math.cos(an) * rr * (i % 4 === 0 ? 1.5 : 1), -(by + Math.sin(an) * rr)); } g.closePath(); g.fill(); g.globalAlpha = 1;
        }
        if (q < 1) {
          const dq = 0.03 / fl, [px, py] = at(q), [qx, qy] = at(Math.min(1, q + dq)), vx = (qx - px) || (ftx - bx) * 1e-3, vy = qy - py;
          const spin = SHOT_SPIN.has(shot), stretch = spin ? 1 : 1 + 0.22 * Math.max(0, 1 - q / 0.18), len = pr[1] * 1.4 * stretch;      // stretched as it leaves, true size in flight
          if (SHOT_GLOW.has(shot)) for (let i = 3; i >= 1; i--) {             // fire and magic leave a short fading tail of themselves
            const [ax, ay] = at(Math.max(0, q - dq * 1.6 * i)), sz = pr[1] * 1.4 * (1 - i * 0.17);
            stamp(g, pim, ax, ay, sz, sz * pim.height / pim.width, { flipX: left, rot: left ? Math.atan2(-vy, -vx) : Math.atan2(-vy, vx), alpha: 0.34 - i * 0.09 });
          }
          if (shot === 'bullet' || shot === 'tracer' || shot === 'rivet' || shot === 'ray' || shot === 'laser' || shot === 'dart') { const trail = Math.min(.06 / fl, 18 / Math.max(1, Math.hypot(ftx-bx, fty-by))), [sx, sy] = at(Math.max(0, q - trail)); g.globalAlpha = 0.45; g.strokeStyle = shot === 'ray' || shot === 'dart' ? '#8ff3ff' : shot === 'laser' ? '#8fd0ff' : '#ffe9a8'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, -sy); g.lineTo(px, -py); g.stroke(); g.globalAlpha = 1; }
          // thrown round things tumble (about a turn and a half a second, forwards); everything else flies nose first
          const rot = spin ? (left ? 1 : -1) * f.t * 9.5 : left ? Math.atan2(-vy, -vx) : Math.atan2(-vy, vx);
          stamp(g, pim, px, py, len, pr[1] * 1.4 * (spin ? 1 : 2 - stretch) * pim.height / pim.width, { flipX: left, rot });
        } else {
          if (lob && f.t - fl < 0.05) stamp(g, pim, ftx, fty - 2, pr[1] * 1.4 * 1.35, pr[1] * 1.4 * 0.6 * pim.height / pim.width, { flipX: left });      // two frames flattened on the ground before it bursts
          const e = Math.min(1, (f.t - fl) / Math.max(0.05, f.ttl - fl)), r = (lob ? 8 : 5) + (lob ? 16 : 9) * e; g.globalAlpha = 1 - e; g.beginPath(); g.arc(ftx, -fty, r, 0, 7); g.fillStyle = SHOT_HIT[shot] || '#ffe9a8'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(60,30,8,0.7)'; g.stroke();
          if (sp?.siege && info.structure) debris(g,ftx,fty,e,5,f.by||ftx,{size:6,away:left?1:-1,speed:.35,set:[0,1,4]});
        }
        g.globalAlpha = 1 - k;
      }
      g.globalAlpha = 1 - k;
      if (aa) {                                                     // the bonus hit on a flyer: a star burst with a ring
        const r = 9 + 16 * k; g.lineWidth = 3; g.strokeStyle = '#ffe36b'; g.beginPath(); g.arc(ftx, -fty, r, 0, 7); g.stroke();
        g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; g.moveTo(ftx + Math.cos(a) * r * 0.5, -fty + Math.sin(a) * r * 0.5); g.lineTo(ftx + Math.cos(a) * r * 1.35, -fty + Math.sin(a) * r * 1.35); } g.stroke();
      }
      if (pierce) {                                                 // through and through
        const dx = ftx - bx, dy = fty - by, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, ex = ftx + ux * 26, ey = fty + uy * 26;
        g.lineWidth = 2.5; g.strokeStyle = '#ffd23f'; g.beginPath();
        for (const a of [-0.7, 0, 0.7]) { const ca = Math.cos(a), sa = Math.sin(a), vx = ux * ca - uy * sa, vy = ux * sa + uy * ca, r0 = 4 + 10 * k, r1 = 10 + 22 * k; g.moveTo(ex + vx * r0, -(ey + vy * r0)); g.lineTo(ex + vx * r1, -(ey + vy * r1)); }
        g.stroke();
      }
      if (f.thin && (!sp || ['bullet', 'ball', 'ray', 'laser', 'zap'].includes(shot))) { g.beginPath(); g.arc(bx, -by, 4.5 * (1 - k) + 1.5, 0, 7); g.fillStyle = '#fff'; g.fill(); }      // a flash at the muzzle of a gun
      g.globalAlpha = 1;
    }
    else if (f.kind === 'heal') { g.strokeStyle = `rgba(120,255,170,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.ellipse(f.x, -8, f.r * k, f.r * k * 0.25, 0, 0, 7); g.stroke(); }
    else if (f.kind === 'ripple') { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 5; g.beginPath(); g.arc(f.x, -f.y, 14 + k * 40, 0, 7); g.stroke(); }
    else if (f.kind === 'sparkle') { for (let i = 0; i < 8; i++) { const a = i * 0.785 + k * 2, d = 20 + k * 60, z = 26 * (1 - k) + 8; if (!sprite(g, 'fx_0', f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - z / 2, z, { rot: a + k * 3, alpha: 1 - k * k })) text(g, '✦', f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 22 * (1 - k) + 6, '#ffe36b', 'center', null); } }
  }
}

/** Shots and flying bonuses that are above the top of the screen: an arrow at the top edge at their x, with a small
 *  picture of the thing, shrinking the higher it is. */
function drawAbove(g, s, ui, now) {
  const lay = DRAW_LAY, edge = lay.gy / lay.s, IDX = SHOT_IDX;
  const mark = (x, y, key, col, size) => {
    const over = y - edge; if (over <= 0) return;
    if (Math.abs(x - W / 2) < 100) x = W / 2 + (x < W / 2 ? -100 : 100);          // beside the clock, never on it
    const portrait = portraitHud(lay);
    const panelH = portrait ? portrait.clock.h / lay.s : DRAW_LAY?.compact ? 40 : 78, underPanel = Math.abs(x - W / 2) > 250; // score panels sit in the top corners
    const z = Math.max(0.55, 1 - over / 900), yy = underPanel ? Math.min(edge - 18, (ui.topY || edge) - panelH - 16) : edge - 18, bob = Math.sin(now * 8) * 2;
    g.save(); g.translate(Math.max(20, Math.min(W - 20, x)), -(yy + bob)); g.scale(z * 1.5, z * 1.5);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(13, 9); g.lineTo(-13, 9); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    g.restore();
    sprite(g, key, Math.max(20, Math.min(W - 20, x)), yy - 20 - size * 1.5 * z, size * 1.5 * z, { alpha: 0.95 });
  };
  for (const pr of s.projectiles) mark(pr.x, pr.y, pr.ult ? ultimatePayload(s.players[pr.owner]?.race) : pr.shard ? 'shots_0' : shotKey(pr.ammo), COLORS[pr.owner]?.main || '#fff', pr.shard ? 14 : 24);
  for (const b of s.bonuses) if (b.state === 'fly') mark(b.x, S.bonusY(b), 'bonus_crate_2', '#ffd23f', 30);
}

function drawAim(g, s, ui) {
  for (const a of ui.aims.values()) {
    if (a.kind !== 'field' || !a.aim) continue;
    const p = a.p, col = COLORS[p], vel = S.launch(p, a.aim.dx, a.aim.dy, a.aim.power);
    // the pull itself, as a rubber band from the finger back to where it went down
    g.strokeStyle = col.dark; g.lineWidth = 7; g.lineCap = 'round'; g.globalAlpha = 0.55;
    g.beginPath(); g.moveTo(a.sx, -a.sy); g.lineTo(a.x, -a.y); g.stroke(); g.globalAlpha = 1;
    g.beginPath(); g.arc(a.x, -a.y, 16, 0, 7); g.fillStyle = col.main; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    if (!vel) { text(g, '✕', a.x, a.y + 40, 30, '#ff5a4a'); continue; }
    // only the first part of the flight is shown: judging the rest is the skill
    for (let i = 1; i <= 9; i++) { const q = S.arcAt(p, vel, i * 0.055); if (q.y < 0) break; g.beginPath(); g.arc(q.x, -q.y, 7.5 - i * 0.5, 0, 7); g.fillStyle = '#fff'; g.globalAlpha = 0.95 - i * 0.07; g.fill(); g.lineWidth = 2; g.strokeStyle = col.dark; g.stroke(); }
    g.globalAlpha = 1;
    const c = S.catPos(p);
    if (DRAW_LAY?.compact) bar(g, c.x + S.dir(p) * 96, c.y - 46, 84, 14, a.aim.power, a.aim.power > 0.92 ? '#ffd23f' : col.main);
    else bar(g, c.x, c.y + 78, 70, 10, a.aim.power, a.aim.power > 0.92 ? '#ffd23f' : col.main);
  }
}

function drawZones(g, s, ui, now) {
  for (const p of [0, 1]) {
    const k = ui.armed[p];
    if (!k || !BUILD[k]) continue;
    const x0 = S.mx(p, FORT.zone[0]), x1 = S.mx(p, FORT.zone[1]);
    g.fillStyle = COLORS[p].light; g.globalAlpha = 0.28 + 0.12 * Math.sin(now * 6);
    rrect(g, Math.min(x0, x1), -150, Math.abs(x1 - x0), 150, 14); g.fill(); g.globalAlpha = 1;
    text(g, `Tap here to build the ${BUILD[k].name}`, (x0 + x1) / 2, 176, 20, '#fff');
  }
}

/** The fling shot power button (owner, 2026-11-26): five pips for the levels, the price of the next one. */
function drawPowerButton(g, s, p, real, k, b, narrow, ai, col) {
  const pl = s.players[p], lv = pl.power || 0, cost = S.powerCost(s, p), can = cost != null && pl.gold >= cost;
  g.save(); g.globalAlpha = ai ? 0.45 : can || cost == null ? 1 : 0.5;
  g.translate(real.x, -real.y); g.scale(k, k);
  rrect(g, b.x, -b.y + 3, b.w, b.h, 12); g.fillStyle = 'rgba(40,22,8,0.55)'; g.fill();
  rrect(g, b.x, -b.y, b.w, b.h - 3, 12); g.fillStyle = '#f6e7c8'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  const cx = narrow ? b.w / 2 : b.x + 24;
  if (spr('shots2_2')) sprite(g, 'shots2_2', cx, b.y - b.h + (narrow ? 15 : 8), narrow ? 32 : 38);      // its own icon: a glowing stone in a drawn sling
  else sprite(g, 'shots_0', cx, b.y - b.h + (narrow ? 22 : 12), narrow ? 20 : 28);
  text(g, '▲', cx + (narrow ? 15 : 17), b.y - b.h + (narrow ? 26 : 30), narrow ? 12 : 14, '#3fbf4a', 'center', INK);
  if (!narrow) { g.font = FONT(13); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('Power', b.x + 48 + (b.w - 54) / 2, -(b.y - 19), b.w - 54); }
  for (let i = 0; i < 5; i++) { const px = (narrow ? b.w / 2 - 26 : b.x + 10) + i * (narrow ? 13 : 9), py = narrow ? b.y - 8 : b.y - 50; g.beginPath(); g.arc(px, -py, narrow ? 4.5 : 3.5, 0, 7); g.fillStyle = i < lv ? col.main : 'rgba(60,40,20,0.25)'; g.fill(); }
  const tx = narrow ? b.w / 2 : b.x + 70;
  if (cost == null) text(g, 'MAX', tx, b.y - (narrow ? 50 : 41), narrow ? 14 : 16, '#7a4a12', 'center', null);
  else { sprite(g, 'ui_0', tx - (narrow ? 13 : 15), b.y - (narrow ? 58 : 50), narrow ? 14 : 16); text(g, String(cost), tx + 8, b.y - (narrow ? 50 : 41), narrow ? 15 : 16, '#7a4a12', 'center', null); }
  g.restore();
}

/** The ultimate button: the race's ultimate name over a meter that fills; glows when ready. */
const ULT_ORDER = ['fantasy', 'aliens', 'robots', 'monsters', 'military', 'undead', 'pirates', 'elementals', 'beastfolk', 'steampunk'];   // the order of the badges in ulticon_a and ulticon_b
function drawUltButton(g, s, p, real, k, b, narrow, ai, col) {
  const pl = s.players[p], U = S.raceOf(s, p).ult, ready = S.ultReady(s, p);
  g.save(); g.globalAlpha = ai ? 0.45 : pl.ultUsed ? 0.45 : 1;
  g.translate(real.x, -real.y); g.scale(k, k);
  rrect(g, b.x, -b.y + 3, b.w, b.h, 12); g.fillStyle = 'rgba(40,22,8,0.55)'; g.fill();
  rrect(g, b.x, -b.y, b.w, b.h - 3, 12); g.fillStyle = '#3a2a4a'; g.fill();
  g.save(); rrect(g, b.x, -b.y, b.w, b.h - 3, 12); g.clip();
  g.fillStyle = ready ? '#ffcc33' : col.main; g.fillRect(b.x, -b.y + (b.h - 3) * (1 - pl.ult), b.w, (b.h - 3) * pl.ult);
  g.restore();
  rrect(g, b.x, -b.y, b.w, b.h - 3, 12); g.lineWidth = ready ? 4 : 3; g.strokeStyle = ready ? '#fff' : INK; g.stroke();
  const label = pl.ultUsed ? 'Used' : ready ? 'GO!' : `${Math.floor(pl.ult * 100)}%`, head = ready && !narrow ? U.name : 'Ultimate';   // ready: its name on top, a big GO! below
  // the race's own ultimate badge: dim while it charges, bright and pulsing when it is ready
  const ri = ULT_ORDER.indexOf(pl.race), ik = ri < 0 ? null : `ulticon_${ri < 5 ? 'a' : 'b'}_${ri % 5}`, ic = ik && spr(ik);
  let tx = b.w / 2;
  if (ic) {
    const beat = ready ? 1 + 0.07 * Math.sin(performance.now() / 110) : 1, d = (b.h - 3) * (narrow ? 0.62 : 0.8) * beat, cx = narrow ? b.w / 2 : b.x + (b.h - 3) * 0.5 + 2, cy = (b.h - 3) * (narrow ? 0.4 : 0.5);
    g.save(); if (!ready) { g.globalAlpha *= 0.55 + 0.35 * pl.ult; g.filter = `saturate(${0.25 + 0.75 * pl.ult})`; }
    if (ready) { const gl = g.createRadialGradient(cx, cy, d * 0.3, cx, cy, d * 0.75); gl.addColorStop(0, 'rgba(255,240,150,0.9)'); gl.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = gl; g.fillRect(cx - d, cy - d, d * 2, d * 2); }
    const tint = g.filter; g.filter = 'none';
    const pixels = Math.max(32, Math.ceil(d * k * DRAW_LAY.s * DRAW_LAY.dpr * 2 / 16) * 16);
    g.drawImage(liveFilteredSprite(`ultimate:${p}`, ic, tint, pixels), cx - d / 2, cy - d / 2, d, d); g.restore();
    if (!narrow) tx = b.x + (b.h - 3) + (b.w - (b.h - 3)) / 2;
  }
  if (narrow && ic) text(g, label, tx, -(b.h - 14), 12, '#fff', 'center', INK);
  else {
    { const room0 = ic && !narrow ? b.w - (b.h - 3) - 8 : b.w - 10; let hs = narrow ? 12 : 13; g.font = FONT(hs); const hw = g.measureText(narrow ? 'ULT' : head).width; if (hw > room0) hs = Math.max(9, hs * room0 / hw);
      text(g, narrow ? 'ULT' : head, tx, -b.h + 16, hs, '#fff', 'center', INK); }
    const room = ic && !narrow ? b.w - (b.h - 3) - 8 : b.w - 10; let fs = narrow ? 14 : ready ? 20 : 15;
    g.font = FONT(fs); const lw = g.measureText(label).width; if (lw > room) fs = Math.max(8, fs * room / lw);   // long names shrink to fit
    text(g, label, tx, -b.h / 2 + 8, fs, '#fff', 'center', INK);
  }
  g.restore();
}
function drawPortraitScore(g, s, p, hud) {
  const pl = s.players[p], panel = hud.panels[p];
  const at = x => p ? panel.x + panel.w - x : panel.x + x;
  const hp = pl.fortHp / pl.fortMax, hpWidth = panel.w - 76;
  g.save(); g.setTransform(DRAW_LAY.dpr, 0, 0, DRAW_LAY.dpr, 0, 0);
  rrect(g, panel.x, panel.y, panel.w, panel.h, 12); g.fillStyle = 'rgba(40,24,10,0.72)'; g.fill();
  sprite(g, 'ui_2', at(14), -(panel.y + 22), 16);
  drawHealthBar(g, at(28 + hpWidth / 2), -(panel.y + 20), hpWidth, 14, hp,
    hp > .35 ? '#6fd45a' : '#ff5a4a', 'rgba(40,24,10,0.75)', DRAW_LAY.dpr);
  text(g, String(Math.ceil(pl.fortHp)), at(28 + hpWidth / 2), -(panel.y + 13), hud.hpFont, '#fff');
  sprite(g, 'ui_0', at(14), -(panel.y + 40), 18);
  text(g, String(Math.floor(pl.gold)), at(28), -(panel.y + 31), hud.goldFont, '#ffe36b', p ? 'right' : 'left');
  for (let i = 0; i < S.ROUNDS_TO_WIN; i++) {
    g.beginPath(); g.arc(at(panel.w - 13 - i * 13), panel.y + 13, 4.5, 0, 7);
    g.fillStyle = i < s.roundsWon[p] ? '#ffd23f' : 'rgba(255,255,255,0.25)'; g.fill();
  }
  if (pl.rapid > 0) {
    const b = hud.rapid[p], label = `rapid ${Math.ceil(pl.rapid)}s`;
    rrect(g, b.x, b.y, b.w, b.h, 8); g.fillStyle = 'rgba(40,24,10,0.72)'; g.fill();
    text(g, label, b.x + b.w / 2, -(b.y + b.h / 2), hud.rapidFont, '#9fe0ff');
    if (art.trace) art.trace.push(['portraitRapid',p,b,hud.rapidFont,label]);
  }
  g.restore();
  if (art.trace) art.trace.push(['portraitScore', p, panel, hud.hpFont, hud.goldFont]);
}

function drawHud(g, s, ui, now) {
  const portrait = portraitHud(DRAW_LAY);
  for (const p of [0, 1]) {
    const pl = s.players[p], col = COLORS[p], ai = s.mode === 'solo' && p === 1;
    // ---- control strip ----
    for (const real of buttons(p)) {
      const key = keyFor(s, p, real);
      if (!key) continue;
      // every button is drawn in a frame 60 units high; on phones the frame is scaled to the pixel-sized box, and
      // narrow boxes drop the name and stack picture over price
      const k = real.h / BH, b = { ...real, x: 0, y: 0, w: real.w / k, h: BH }, narrow = b.w < 96;
      if (b.kind === 'ult') { drawUltButton(g, s, p, real, k, b, narrow, ai, col); continue; }
      if (b.kind === 'power') {
        const cost=S.powerCost(s,p), state=[pl.race,pl.power,cost,cost==null||pl.gold>=cost,ai,art.revision].join(':');
        drawCachedControl(g,DRAW_LAY,real,`${p}:power`,state,c=>drawPowerButton(c,s,p,real,k,b,narrow,ai,col));continue;
      }
      const cost = S.costFor(s, p, key);
      const shut = !S.isOpen(s, p, key), wait = shut ? Math.max(0, S.unlockAt(s, p, key) - (s.roundT || 0)) : 0;
      const free = b.kind === 'ammo' && key !== 'stone' && pl.freeShots > 0;
      const can = free || pl.gold >= cost, on = (b.kind === 'ammo' && pl.ammo === key) || ui.armed[p] === key;
      const locked = (key === 'shield' && (s.phase === 'sudden' || pl.shieldCd > 0 || s.buildings.some((q) => q.owner === p && q.kind === 'shield')))
        || (key === 'vault' && !S.placeOk(s, p, 'vault', 0))
        || ((key === 'wall' || key === 'tower' || key === 'mine') && !S.freeSlots(s, p))   // all building spots taken
        || shut || (b.kind === 'hero' && !S.heroOk(s, p));
      const cacheKey = [pl.race, key, ai, can, locked, on, free, pl.freeShots, cost, Math.ceil(wait), pl.heroCd, key === 'shield' ? Math.ceil((pl.shieldCd || 0) * 4) : 0, art.revision].join(':');
      drawCachedControl(g, DRAW_LAY, real, `${p}:${b.key}`, cacheKey, (g) => {
      g.save(); g.globalAlpha = ai ? 0.45 : can && !locked ? 1 : 0.5;
      g.translate(real.x, -real.y); g.scale(k, k);
      rrect(g, b.x, -b.y + 3, b.w, b.h, 12); g.fillStyle = 'rgba(40,22,8,0.55)'; g.fill();
      rrect(g, b.x, -b.y, b.w, b.h - 3, 12); g.fillStyle = on ? col.main : '#f6e7c8'; g.fill(); g.lineWidth = 3; g.strokeStyle = on ? '#fff' : INK; g.stroke();
      const chipped = narrow && !!UNIT[key]?.cls;
      const cx = narrow ? b.w / 2 : b.x + 24, iy = b.y - b.h + (narrow ? (chipped ? 20 : 22) : 8), tx = narrow ? b.w / 2 : b.x + 70, z = narrow ? (chipped ? 0.66 : 0.74) : 1;
      const fitH = (k2, h, maxW) => { const im = spr(k2); return im ? Math.min(h, maxW * im.height / im.width) : h; };   // height that keeps a wide picture inside its slot
      if (b.kind === 'ammo') sprite(g, shotKey(key), cx, iy + 4 * z, 36 * z);
      else if (key === 'wall' || key === 'tower') { const bk = buildKey(s.players[p].race, key), bh = fitH(bk, 45 * z, 44 * z); sprite(g, bk, cx, iy + (45 * z - bh) / 2, bh, { flip: p === 1 }); }
      else if (key === 'shield') sprite(g, 'ui_1', cx, iy + 3 * z, 38 * z);
      else if (key === 'mine') { const mk = buildKey(s.players[p].race, 'mine'), mh = fitH(mk, 42 * z, 44 * z); sprite(g, mk, cx, iy + (42 * z - mh) / 2, mh); }
      else if (key === 'vault') sprite(g, spr('builds_3') ? 'builds_3' : 'bonus_crate_3', cx, iy + 2 * z, 38 * z);
      else { const uk = unitKey(key, 0), uh = fitH(uk, 44 * z, 44 * z); sprite(g, uk, cx, iy + (44 * z - uh) / 2, uh, { flip: p === 1 }); }
      const name = AMMO[key]?.name || BUILD[key]?.name || UNIT[key].short;
      const cl = b.kind === 'unit' || UNIT[key] ? clsOf(UNIT[key]?.cls) : null;      // troops carry a class chip; with one, name and price move up to make room
      if (!narrow) { const nx = b.x + 48, room = b.w - 54; g.font = FONT(name.length > 8 ? 11 : 13); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#fff' : INK; g.fillText(name, nx + room / 2, -(b.y - (cl ? 13 : 19)), room); }
      const label = free ? (narrow ? `x${pl.freeShots}` : `free x${pl.freeShots}`) : cost ? `${cost}` : 'free';
      const up = cl && !narrow ? 11 : 0;
      if (cost && !free) sprite(g, 'ui_0', tx - (narrow ? 13 : 15), b.y - (narrow ? 55 : 50) + up, narrow ? 14 : 16);
      text(g, label, tx + (cost && !free ? 8 : 0), b.y - (narrow ? 47 : 41) + up, narrow ? 15 : 16, on ? '#fff' : '#7a4a12', 'center', null);
      if (cl) {
        if (narrow) clsChip(g, cl, b.w / 2, b.y - 3, 9, cl.full, b.w - 6);   // full words, never abbreviations
        else { const room = b.w - 54; clsChip(g, cl, b.x + 48 + room / 2, b.y - 41, 9.5, cl.full, room); }
      }
      if (shut) {                                                      // not unlocked yet: dark cover with the time left
        g.fillStyle = 'rgba(30,16,4,0.62)'; rrect(g, b.x, -b.y, b.w, b.h - 3, 13); g.fill();
        text(g, `${Math.floor(Math.ceil(wait) / 60)}:${String(Math.ceil(wait) % 60).padStart(2, '0')}`, b.w / 2, -b.h / 2 - 1, narrow ? 16 : 19, '#fff', 'center', INK);
      } else if (key === 'shield' && pl.shieldCd > 0 && !s.buildings.some((q) => q.owner === p && q.kind === 'shield')) {   // cooldown after the dome ends
        g.fillStyle = 'rgba(30,16,4,0.55)'; rrect(g, b.x, -b.y, b.w * pl.shieldCd / BUILD.shield.cd, b.h - 3, 13); g.fill();
        text(g, `${Math.ceil(pl.shieldCd)}`, b.w / 2, -b.h / 2 - 1, narrow ? 16 : 19, '#fff', 'center', INK);
      } else if (b.kind === 'hero' && pl.heroCd > 0) {
        g.fillStyle = 'rgba(30,16,4,0.55)'; rrect(g, b.x, -b.y, b.w * pl.heroCd / S.HERO_CD, b.h - 3, 13); g.fill();
      }
      g.restore();
      });
      if (b.kind === 'ammo' && on && pl.reload > 0) {
        g.save(); g.globalAlpha = ai ? .45 : can && !locked ? 1 : .5;
        g.translate(real.x, -real.y); g.scale(k, k);
        g.fillStyle = 'rgba(30,16,4,0.5)'; rrect(g, b.x, -b.y, b.w * Math.min(1, pl.reload / AMMO[key].reload), b.h - 3, 13); g.fill(); g.restore();
      }
    }
    // a finger resting on a button (ui.held, set by input.js) shows its full name in a tag above it
    const held = ui.held && ui.held.p === p ? buttons(p).find((q) => keyFor(s, p, q) === ui.held.key) : null;
    if (held) {
      const key = ui.held.key, nm = AMMO[key]?.name || BUILD[key]?.name || UNIT[key]?.name || UNIT[key]?.short || key, k = DRAW_LAY?.compact ? held.h / 60 * 1.5 : 1;
      const hc = clsOf(UNIT[key]?.cls), role = hc ? UNIT[key].role || '' : '';
      g.font = FONT(12 * k); const rw = role ? g.measureText(role).width : 0, cw = hc ? g.measureText(hc.full).width + 14 * k : 0;
      g.font = FONT(18 * k); const tw = Math.max(g.measureText(nm).width, rw, cw) + 24 * k, th = (hc ? 30 + 20 + (role ? 17 : 0) : 30) * k;
      const cx = Math.max(DRAW_LAY ? -DRAW_LAY.ox / DRAW_LAY.s + tw / 2 + 4 : tw / 2, Math.min((DRAW_LAY ? (DRAW_LAY.w - DRAW_LAY.ox) / DRAW_LAY.s : W) - tw / 2 - 4, held.x + held.w / 2)), top = held.y + th + 8 * k;
      rrect(g, cx - tw / 2, -top, tw, th, 9 * k); g.fillStyle = 'rgba(40,24,10,0.9)'; g.fill(); g.lineWidth = 2.5 * k; g.strokeStyle = col.light; g.stroke();
      g.beginPath(); g.moveTo(held.x + held.w / 2 - 7 * k, -(top - th)); g.lineTo(held.x + held.w / 2 + 7 * k, -(top - th)); g.lineTo(held.x + held.w / 2, -(top - th - 8 * k)); g.closePath(); g.fillStyle = 'rgba(40,24,10,0.9)'; g.fill();
      text(g, nm, cx, top - 15 * k, 18 * k, '#fff', 'center', null);
      if (hc) { clsChip(g, hc, cx, top - 28 * k, 12 * k, hc.full); if (role) text(g, role, cx, top - 28 * k - 16 * k - 12 * k, 12 * k, '#f3e3c2', 'center', null); }
    }
    // ---- top panel: chief HP, gold, rounds ----
    const x = S.mx(p, 210), top = ui.topY, d = p === 0 ? 1 : -1, al = p === 0 ? 'left' : 'right', slim = !!DRAW_LAY?.compact;
    const hpK = pl.fortHp / pl.fortMax, hpCol = hpK > 0.35 ? '#6fd45a' : '#ff5a4a';   // castle health: the objective
    if (portrait) {
      drawPortraitScore(g, s, p, portrait);
    } else if (slim) {
      // phones: one row (heart, HP, gold, rounds), starting clear of the slingshot on the back tower
      const left = S.mx(p, 122);
      rrect(g, Math.min(left, left + d * 318), -top, 318, 40, 14); g.fillStyle = 'rgba(40,24,10,0.62)'; g.fill();
      sprite(g, 'ui_2', left + d * 20, top - 31, 22);
      bar(g, left + d * 100, top - 28, 120, 16, hpK, hpCol);
      text(g, `${Math.ceil(pl.fortHp)}`, left + d * 100, top - 20, 13, '#fff', 'center');
      sprite(g, 'ui_0', left + d * 184, top - 32, 24);
      text(g, `${Math.floor(pl.gold)}`, left + d * 200, top - 20, 22, '#ffe36b', al);
      for (let i = 0; i < S.ROUNDS_TO_WIN; i++) { g.beginPath(); g.arc(left + d * (302 - i * 18), -(top - 20), 6, 0, 7); g.fillStyle = i < s.roundsWon[p] ? '#ffd23f' : 'rgba(255,255,255,0.25)'; g.fill(); }
    } else {
      const left = S.mx(p, 24);
      rrect(g, Math.min(left, left + d * 390), -top, 390, 78, 16); g.fillStyle = 'rgba(40,24,10,0.62)'; g.fill();
      g.font = FONT(20); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col.light; g.fillText(ai ? `Computer · ${String(ui.aiLevel)[0].toUpperCase()}${String(ui.aiLevel).slice(1)}` : RACES[pl.race].name, left + d * 14, -(top - 20), 200);
      // income sits in the top row beside the round dots, so it can never run into the gold number
      text(g, `+${S.incomeOf(s, p).toFixed(1).replace('.0', '')}/s`, left + d * (350 - S.ROUNDS_TO_WIN * 24), top - 20, 14, '#fff6c8', p === 0 ? 'right' : 'left', null);
      for (let i = 0; i < S.ROUNDS_TO_WIN; i++) { g.beginPath(); g.arc(left + d * (360 - i * 24), -(top - 20), 8, 0, 7); g.fillStyle = i < s.roundsWon[p] ? '#ffd23f' : 'rgba(255,255,255,0.25)'; g.fill(); }
      sprite(g, 'ui_2', left + d * 26, top - 68, 24);
      bar(g, left + d * 135, top - 66, 180, 18, hpK, hpCol);
      text(g, `${Math.ceil(pl.fortHp)}`, left + d * 135, top - 57, 14, '#fff', 'center');
      sprite(g, 'ui_0', left + d * 262, top - 70, 28);
      text(g, `${Math.floor(pl.gold)}`, left + d * 282, top - 56, 24, '#ffe36b', al);
    }
    if (pl.rapid > 0 && !portrait) text(g, `rapid ${Math.ceil(pl.rapid)}s`, x, top - (slim ? 58 : 96), 16, '#9fe0ff');
    const t = ui.toast[p];
    if (t && t.until > now) text(g, t.text, S.mx(p, 330), 330, 22, '#fff');
  }
  // ---- clock ----
  const sud = s.phase === 'sudden', secs = Math.max(0, Math.ceil(s.clock));
  const clockText = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  if (portrait) {
    const c = portrait.clock;
    g.save(); g.setTransform(DRAW_LAY.dpr, 0, 0, DRAW_LAY.dpr, 0, 0);
    rrect(g, c.x, c.y, c.w, c.h, 12); g.fillStyle = sud ? 'rgba(170,30,20,0.85)' : 'rgba(40,24,10,0.72)'; g.fill();
    text(g, clockText, c.x + c.w / 2, -(c.y + c.h / 2), portrait.clockFont, sud && Math.floor(now * 3) % 2 ? '#ffd23f' : '#fff');
    if (sud) text(g, 'SUDDEN DEATH · 2× damage', DRAW_LAY.w / 2, -portrait.noticeY, 13, '#ffd23f');
    g.restore();
  } else {
    rrect(g, W / 2 - 74, -ui.topY, 148, 56, 16); g.fillStyle = sud ? 'rgba(170,30,20,0.85)' : 'rgba(40,24,10,0.62)'; g.fill();
    text(g, clockText, W / 2, ui.topY - 30, 30, sud && Math.floor(now * 3) % 2 ? '#ffd23f' : '#fff');
    if (sud) text(g, 'SUDDEN DEATH · 2× damage', W / 2, ui.topY - 76, 18, '#ffd23f');
  }
  g.beginPath(); g.arc(PAUSE.x, -PAUSE.y, PAUSE.r, 0, 7); g.fillStyle = 'rgba(40,24,10,0.62)'; g.fill();
  const pauseInk = portrait ? 1 / DRAW_LAY.s : 1;
  g.fillStyle = '#fff'; g.fillRect(PAUSE.x - 9 * pauseInk, -PAUSE.y - 10 * pauseInk, 6 * pauseInk, 20 * pauseInk); g.fillRect(PAUSE.x + 3 * pauseInk, -PAUSE.y - 10 * pauseInk, 6 * pauseInk, 20 * pauseInk);
  // ---- banners ----
  const BY = Math.min(400, (ui.topY || 880) - 205);                  // mid-sky banners sit below the pause button on short screens
  const camOn = ui.cam && performance.now() / 1000 - ui.cam.at < ui.cam.dur - 0.4;   // the knockout zoom plays first, then the banner
  if ((s.phase === 'roundOver' || s.phase === 'over') && !camOn) {
    const w = s.phase === 'over' ? s.winner : s.roundWinner;
    const msg = w < 0 ? (s.phase === 'over' ? 'Match drawn' : 'Round drawn') : `${RACES[s.players[w].race].name} ${s.phase === 'over' ? 'win the match!' : 'win the round'}`;
    if (BY < 400) {                                                   // short screens (phones): the result takes the clock's place in the top bar, so the whole sky stays clear for the victory laps
      const line = `${msg}  ${s.roundsWon[0]}–${s.roundsWon[1]}`, maxW = 410;   // the gap between the two players' top panels on a phone
      g.font = FONT(30); const px = Math.max(18, Math.min(30, 30 * (maxW - 28) / g.measureText(line).width));
      g.font = FONT(px); const bw = Math.min(maxW, g.measureText(line).width + 28);
      rrect(g, W / 2 - bw / 2, -ui.topY, bw, 56, 16); g.fillStyle = 'rgb(40,24,10)'; g.fill();
      text(g, line, W / 2, ui.topY - 30, px, w < 0 ? '#fff' : COLORS[w].light);
    } else {
      const yB = Math.min(386, BY + 20);
      rrect(g, W / 2 - 380, -(yB + 44), 760, 110, 24); g.fillStyle = 'rgba(40,24,10,0.8)'; g.fill();
      text(g, msg, W / 2, yB, 44, w < 0 ? '#fff' : COLORS[w].light);
      text(g, `${s.roundsWon[0]} – ${s.roundsWon[1]}`, W / 2, yB - 44, 24, '#fff');
    }
  } else if (camOn) {
    // nothing over the knockout
  } else if (false) {
  } else if (s.ultShow && s.time - s.ultShow.at < 2.0) {                // an ultimate: its name across the sky in the caster's colour
    const a = s.time - s.ultShow.at;
    text(g, s.ultShow.name + '!', W / 2, BY, 58 * Math.min(1, a * 4), COLORS[s.ultShow.p].light);
  } else if (s.tier > 1 && (s.roundT || 0) - S.tierAt(s, s.tier) < 2.4 && !s.open) {   // a new tier
    const a = s.roundT - S.tierAt(s, s.tier), TN = ['', 'Skirmish', 'Battle!', 'War!'];
    const z = Math.min(1, a * 3), pop = z < 1 ? z * (1.25 - 0.25 * z) : 1, bn = spr('tierbanner_0');
    if (bn) { const bw = 500 * pop; stamp(g, bn, W / 2, BY, bw, bw * bn.height / bn.width, { alpha: Math.min(1, (2.4 - a) * 3) }); text(g, `Tier ${s.tier}: ${TN[s.tier]}`, W / 2, BY + 3, 32 * pop, '#6a3a10', 'center', '#fff3c4'); }
    else text(g, `Tier ${s.tier}: ${TN[s.tier]}`, W / 2, BY, 50 * z, '#ffd23f');
  } else if ((s.roundT || 0) < 2.2 && s.phase === 'play') {
    text(g, s.round === 1 ? 'Fling!' : `Round ${s.round}`, W / 2, BY, 64 * Math.min(1, (s.roundT || 0) * 3), '#fff');
  }
}

function drawPick(g, s, ui, now) {
  const pk = ui.pick;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(30,18,8,0.6)'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
  for (const p of [0, 1]) {
    const st = pickStack(DRAW_LAY, p);   // portrait: this player's half fills half the screen
    if (st) g.setTransform(DRAW_LAY.dpr * st.s, 0, 0, DRAW_LAY.dpr * st.s, DRAW_LAY.dpr * st.ox, DRAW_LAY.dpr * st.gy);
    const col = COLORS[p], ai = pk.mode === 'solo' && p === 1;
    text(g, ai ? 'Computer' : p === 0 ? 'Left player: choose a race' : 'Right player: choose a race', S.mx(p, 325), 592, 24, col.light);
    for (const c of PICK.cards) {
      const x = p === 0 ? c.x : W - c.x - c.w, r = RACES[c.key], on = pk.race[p] === c.key;
      rrect(g, x, -c.y, c.w, c.h, 14); g.fillStyle = on ? '#fff3d6' : 'rgba(246,231,200,0.9)'; g.fill(); g.lineWidth = on ? 6 : 3; g.strokeStyle = on ? col.main : INK; g.stroke();
      sprite(g, kingKey(c.key), x + c.w / 2, c.y - 112, 88, { flip: p === 1 });
      g.font = FONT(15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(r.name, x + c.w / 2, -(c.y - 128), c.w - 10);
    }
    // details of the chosen people
    const r = RACES[pk.race[p]], x0 = p === 0 ? 14 : W - 636;
    rrect(g, x0, -262, 622, 160, 14); g.fillStyle = 'rgba(40,24,10,0.72)'; g.fill();
    g.textAlign = 'left'; g.textBaseline = 'middle';
    if (r) {
      g.font = FONT(20); g.fillStyle = col.light; g.fillText(`${r.name} · ${r.theme.split(':')[0]}`, x0 + 14, -244, 594);
      g.font = FONT(14, 600); g.fillStyle = '#fff'; g.fillText(r.tag, x0 + 14, -222, r.leanLine ? 340 : 594);
      if (r.leanLine) { g.textAlign = 'right'; g.font = FONT(13, 800); g.fillStyle = '#ffe36b'; g.fillText(r.leanLine.plain, x0 + 608, -222, 240); g.textAlign = 'left'; }   // the race's building leaning (races.js lean)
      // two strengths left, two weaknesses right: the trait's name, then what it does in words (js/traits.js plainText)
      for (const [list, xx, colr, mark] of [[r.traitLines.plus, x0 + 14, '#9be88a', '+ '], [r.traitLines.minus, x0 + 318, '#ffab96', '– ']]) list.forEach((l, i) => {
        g.fillStyle = colr; g.font = FONT(15, 800); g.fillText(mark + l.plain, xx, -(196 - i * 24), 292);   // what it does, in words (owner: no numbers); the Guidebook has names and numbers
      });
      // One chief sentence, from the same tuning text as the Guidebook. The bottom strip holds two
      // readable lines instead of squeezing a long sentence to subpixel text on a landscape phone.
      const chief = S.KING_ATK[pk.race[p]];
      if (chief?.what && chief?.weak) {
        const what = chief.what[0].toLowerCase() + chief.what.slice(1);
        const summary = `Chief: ${what}. Weak to ${chief.weak}.`;
        g.font = FONT(20, 600); g.fillStyle = '#fff3cf';
        const lines = []; let line = '';
        for (const word of summary.split(/\s+/)) {
          const next = line ? line + ' ' + word : word;
          if (line && g.measureText(next).width > 594) { lines.push(line); line = word; } else line = next;
        }
        if (line) lines.push(line);
        lines.forEach((line, i) => g.fillText(line, x0 + 14, -(lines.length === 1 ? 128 : 140 - i * 22)));
        if (art.trace) art.trace.push(['pickChief', p, pk.race[p], summary, lines, 20]);
      }
    } else { g.font = FONT(18, 600); g.fillStyle = '#fff'; g.fillText('Tap a card to see its strengths', x0 + 14, -182, 594); }
    const rd = PICK.ready, rx = p === 0 ? rd.x : W - rd.x - rd.w, ready = pk.ready[p], can = !!pk.race[p];
    rrect(g, rx, -rd.y, rd.w, rd.h, 20); g.fillStyle = ready ? '#6fd45a' : can ? col.main : 'rgba(120,110,100,0.8)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    text(g, ready ? 'Ready!' : can ? 'Tap when ready' : 'Choose a card', rx + rd.w / 2, rd.y - rd.h / 2, 24, '#fff');
  }
  void now;
}

let DRAW_LAY = null;                              // the layout of the frame being drawn
export function draw(g, lay, s, ui, now) {
  DRAW_LAY = lay;
  PREVIEW = !!(ui.menu || ui.pick);
  if (!PREVIEW) for (const p of s.players) if (RACE_DATA_KEYS.has(p.race)) loadGroup(p.race);
  // ult+ is a standalone group, not a race's second-stage library. Warm before activation.
  if (!PREVIEW && s.players.some(p => p.ult >= .5 || p.ultUsed)) loadGroup('ult+');
  for (const v of VFX) if (v.type === 'collapse' && v.t0 == null) { v.t0 = now; DOWN_AT[v.p] = now; }      // before the castle is drawn, or it shows one frame as finished rubble
  drawBackdrop(g, lay);
  ui.topY = (lay.gy - (lay.safe?.t || 0) - 8) / lay.s;
  const [shX, shY] = shakeOffset(ui.shake, performance.now() / 1000);      // 2026-12-02: wall clock, so it still shudders through a hit-stop
  const cam = camera(lay, ui);
  const worldT = () => g.setTransform(lay.dpr * lay.s * cam.z, 0, 0, lay.dpr * lay.s * cam.z, lay.dpr * (cam.ox + shX), lay.dpr * (cam.oy + shY));
  const flatT = () => g.setTransform(lay.dpr * lay.s, 0, 0, lay.dpr * lay.s, lay.dpr * lay.ox, lay.dpr * lay.gy);
  worldT();
  PAUSE.r = Math.max(26, 22 / lay.s); // at least a 44px touch target, including small phones
  const portrait = portraitHud(lay);
  PAUSE.y = portrait ? (lay.gy - portrait.pauseY) / lay.s : ui.topY - Math.max(100, 56 + (22 + 6) / lay.s);
  const wrecks = [];                            // the losing sling must remain readable in front of castle dust
  drawFort(g, s, 0, ui, now, wrecks); drawFort(g, s, 1, ui, now, wrecks);
  if (ui.menu) return;
  if (ui.pick) { drawPick(g, s, ui, now); return; }
  drawZones(g, s, ui, now);
  drawSlots(g, s, now);
  drawBuildings(g, s, now);
  drawSlots(g, s, now, true);
  drawUnits(g, s, now);
  for (const p of [0, 1]) drawChief(g, s, p, now);                // chiefs guard in front of their castles
  drawBonuses(g, s, now);
  drawShots(g, s);
  drawFx(g, s, now);
  drawVfx(g, s, now);
  for (const drawWreck of wrecks) drawWreck();
  drawAim(g, s, ui);
  drawKo(g, s, now);
  if (cam.z > 1.001) flatT();                     // the control strip, clock and banners do not zoom
  drawHud(g, s, ui, now);
  drawAbove(g, s, ui, now);
}
/** The knockout camera: eases in onto the beaten chief, holds, eases back out. Returns zoom and screen offset. */
function camera(lay, ui) {
  const c = ui.cam, flat = { z: 1, ox: lay.ox, oy: lay.gy };
  if (!c) return flat;
  const t = performance.now() / 1000 - c.at;
  if (t < 0 || t > c.dur) return flat;
  const ease = (q) => q * q * (3 - 2 * q), k = t < 0.45 ? ease(t / 0.45) : t > c.dur - 0.7 ? ease((c.dur - t) / 0.7) : 1;
  const z = 1 + (c.zoom - 1) * k;
  // keep the chief (a little above his feet) at the middle of the playing area while zooming
  const fx = lay.ox + c.x * lay.s, fy = lay.gy - (c.y + 20) * lay.s, tx = lay.w / 2, ty = Math.min(lay.gy * 0.62, lay.h * 0.45);
  const sx = fx + (tx - fx) * k, sy = fy + (ty - fy) * k;            // where the chief sits on screen this frame
  return { z, ox: sx - c.x * lay.s * z, oy: sy + (c.y + 20) * lay.s * z - (lay.gy - lay.gy) };
}
/** Stars circling the knocked-out chief's head and a "K.O.!" pop. */
function drawKo(g, s, now) {
  for (const p of [0, 1]) if (s.players[p].down > 0) drawKoOne(g, s, p, now);
}
function drawKoOne(g, s, p, now) {
  const ko = { loser: p, at: s.players[p].koAt ?? s.time };
  const a = s.time - ko.at, k = S.kingPos(ko.loser, s), H = CHIEF_H * S.kingScale(ko.loser, s);
  if (a > 2.2 && (s.phase === 'play' || s.phase === 'sudden')) text(g, `${Math.ceil(s.players[p].down)}`, k.x, H * 0.85, 22, '#fff');   // seconds until he gets up
  if (a > 0.35) for (let i = 0; i < 4; i++) {
    const t = now * 3 + i * Math.PI / 2, hx = k.x - S.dir(ko.loser) * H * 0.55;
    sprite(g, 'fx_0', hx + Math.cos(t) * H * 0.32, H * 0.22 + Math.sin(t) * H * 0.08, H * 0.2, { rot: now * 4, alpha: 0.95 });
  }
  if (a < 2.2) { const z = Math.min(1, a * 5); text(g, 'K.O.!', k.x + S.dir(ko.loser) * H * 1.05, H * 0.75 + 12 * z, 38 * z, '#ffd23f'); }   // beside him, out over the field (clear of the clock when zoomed)
}

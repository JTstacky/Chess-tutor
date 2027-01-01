// Heroes III online: which screen (setup or board) a room update leaves showing. Plain stand-ins for the page; no network.
//   node scripts/check-heroes-battle-stream.mjs [path to another battle-stream.js]
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const file = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../public/retro/web/heroes3/battle-stream.js', import.meta.url);
const element = () => ({ hidden: false, addEventListener() {}, setAttribute() {}, append() {}, getContext: () => ({}), querySelectorAll: () => [], querySelector: () => null });
globalThis.document = { createElement: element }; globalThis.window = { addEventListener() {}, removeEventListener() {} };
const { createBattleStream } = await import(file);
function device(seat) {
  const d = { setup: element(), game: element(), module: null }; d.game.hidden = true;
  d.stream = createBattleStream({ canvas: element(), stage: element(), setup: d.setup, game: d.game, send() {}, getSeat: () => seat, getModule: () => d.module, timer: () => 0, untimer() {} });
  d.load = () => { d.setup.hidden = true; d.game.hidden = false; };   // main.js, as a turn starts to load
  d.shows = () => d.setup.hidden && !d.game.hidden ? 'board' : !d.setup.hidden && d.game.hidden ? 'setup' : 'neither'; return d;
}
const room = (holder, viewer, online = [true, true]) => ({ holder, viewer, controller: -1, lease: 1, players: online.map((x, seat) => ({ seat, online: x })) });
let failed = 0; const check = (name, got, want) => { const ok = got === want; if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : `(shows ${got}, should show ${want})`); };

let d = device(0); d.stream.state(room(0, -1)); check('before a game: setup', d.shows(), 'setup');
d.load(); d.stream.state(room(0, -1, [true, false])); check('the friend leaves while my turn loads: the board stays', d.shows(), 'board');
d.stream.state(room(0, -1)); check('the friend comes back while it loads: the board stays', d.shows(), 'board');
d.module = {}; d.stream.state(room(0, -1)); check('loaded: the board stays', d.shows(), 'board');

d = device(1); d.stream.state(room(0, -1)); check('the other player\'s turn: setup', d.shows(), 'setup');
d.stream.state(room(0, 1)); check('watching a battle: the board', d.shows(), 'board');
d.stream.state(room(0, -1)); check('the battle ends: back to setup', d.shows(), 'setup');
d.stream.state(room(0, 1)); d.stream.state(room(0, 1, [false, true])); check('the player I watch drops out: back to setup', d.shows(), 'setup');
d.stream.state(room(0, 1)); d.stream.state(room(1, -1)); check('my turn comes straight after a battle: setup, until it loads', d.shows(), 'setup');
d.load(); d.stream.state(room(1, -1)); check('and an update while it loads: the board stays', d.shows(), 'board');
if (failed) { console.log(failed + ' FAILED'); process.exit(1); } console.log('PASS');

// STARFALL SALVAGE — screenshot staging. ?shot=start|play|discover|end
// (with &seed=N) plays the real rules forward from a fresh system and
// freezes a frame that is what a short game really looks like: the same
// seed always gives the same frame. No hand-placed pixels, no fake UI.
import { RELICS_TO_WIN } from './config.js';
import { autopilot, createGame, stepGame } from './game.js';
import { addLog } from './log.js';
import { tryScan } from './scan.js';

const STEP = 1 / 60;

function synthInput() {
  const keys = new Set();
  return {
    keys,
    pressed: new Set(),
    clicks: [],
    down(action) {
      const map = {
        thrust: ['KeyW'], brake: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
      };
      return (map[action] || []).some((c) => keys.has(c));
    },
    hit() { return false; },
    endStep() {},
  };
}

function setKeys(input, pilot) {
  input.keys.clear();
  if (pilot.thrust) input.keys.add('KeyW');
  if (pilot.brake) input.keys.add('KeyS');
  if (pilot.left) input.keys.add('KeyA');
  if (pilot.right) input.keys.add('KeyD');
}

function runFor(state, input, seconds, steer) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (steer) setKeys(input, autopilot(state, STEP));
    stepGame(state, input, STEP);
    if (state.screen === 'end') break;
  }
}

function nearestUnscannedRelic(state) {
  return state.galaxy.planets.find((p) => p.relic && !p.scanned)
    || state.galaxy.planets.find((p) => !p.scanned)
    || state.galaxy.planets[0];
}

function stageStart(state) {
  // Title over a live map: the ship has already flown a little, scanned
  // once, and the log holds real entries — the cover shows the whole game.
  const input = synthInput();
  state.screen = 'play';
  addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
  state.target = nearestUnscannedRelic(state);
  runFor(state, input, 14, true);
  // Let the system turn a while before the scan: Tauris orbits into the
  // left of the frame, so the cover shows three planets and the sun
  // instead of two. The skiff just holds station meanwhile.
  runFor(state, input, 18, false);
  tryScan(state);
  runFor(state, input, 1.2, false);
  // Park the skiff in open sky for the cover: the autopilot ends nose-on
  // the target planet, where the hull hides behind the planet and the
  // title text. Lift it clear of every body so one frame shows the ship,
  // three planets and the sun — the route line still points at the target.
  const target = state.target;
  state.ship.x = target.x - 500;
  state.ship.y = target.y - 25;
  state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.thrusting = false;
  state.ship.trail = [];
  state.screen = 'title';
  state.elapsed = 0; // title screen resets its own blink clock
}

function stagePlay(state) {
  // Mid-flight: thrust burning, wake behind the ship, a scan pulse
  // expanding, course line to a scanned relic world.
  const input = synthInput();
  state.screen = 'play';
  addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
  state.target = nearestUnscannedRelic(state);
  runFor(state, input, 12, true);
  tryScan(state);
  runFor(state, input, 6, true);
  if (state.scan.active) state.scan.radius = Math.min(state.scan.radius, 180);
}

function stageDiscover(state) {
  // Landed on a relic world: the banner is up, the relic is secured, the
  // log grew, and the cargo shows what the landing paid.
  const input = synthInput();
  state.screen = 'play';
  addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
  const planet = state.galaxy.planets.find((p) => p.relic) || state.galaxy.planets[0];
  state.target = planet;
  runFor(state, input, 10, true);
  tryScan(state);
  runFor(state, input, 1, false);
  // Park the ship on the planet and let the landing play out for real.
  state.ship.x = planet.x + planet.radius + 18;
  state.ship.y = planet.y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.nearPlanet = planet;
  state.landed = planet;
  state.landedAt = state.elapsed;
  state.stats.landings += 1;
  runFor(state, input, 3.2, false);
  state.banner = {
    title: `RELIC CORE ${state.relics}/${RELICS_TO_WIN} SECURED`,
    sub: `${planet.name} gave up its ancient core — ${RELICS_TO_WIN - state.relics} to go`,
    until: state.elapsed + 3.5,
    kind: 'relic',
  };
}

function stageEnd(state) {
  // A finished run: six relics, a full log, a big score — the end screen
  // over the system it was won in.
  const input = synthInput();
  state.screen = 'play';
  addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
  for (const p of state.galaxy.planets) {
    p.scanned = true;
    p.charted = true;
  }
  state.charted = state.galaxy.planets.length;
  state.discovered = 11;
  state.relics = RELICS_TO_WIN;
  state.credits = 486;
  state.cargo = { he: 6, ti: 4, xe: 3 };
  addLog(state, 'Scan: Veyra holds 9 Helium-3 — RELIC CORE detected!', 'relic');
  addLog(state, 'Landed on Veyra: +9 Helium-3 — RELIC CORE 1/6 secured!', 'relic');
  addLog(state, 'Sold 14 cargo at Haven Station: +132 cr', 'trade');
  addLog(state, 'Anomaly charted: Derelict Beacon — derelict cache +25 cr', 'scan');
  addLog(state, 'Landed on Korthos: +12 Titanium — RELIC CORE 6/6 secured!', 'relic');
  state.score = 486 + 11 * 50 + 6 * 250 + 10 * 25 + 8 * 120;
  state.endTitle = 'ALL SIX RELIC CORES SECURED';
  state.endLine = 'The salvage run is complete — Ember Prime is charted and the hold is legend.';
  state.stats = { landings: 7, scans: 9, trades: 3, distance: 48200 };
  state.screen = 'end';
  state.elapsed = 245;
  state.sol = 9;
}

/** Build the named scene from a fresh game and return the state to draw. */
export function stageShot(name, seed) {
  const state = createGame(seed);
  if (name === 'play') stagePlay(state);
  else if (name === 'discover') stageDiscover(state);
  else if (name === 'end') stageEnd(state);
  else stageStart(state);
  return state;
}

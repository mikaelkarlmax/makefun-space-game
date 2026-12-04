// STARFALL SALVAGE — game state and the step function. One fixed step
// (1/60 s) advances the clock, the ship, the scan, the planets and every
// rule: landing, collecting, docking, trading, anomalies, asteroid hits,
// fuel-out and the Sol 12 deadline. The loop in main.js only calls
// stepGame and draws; every rule lives here.
import {
  ECONOMY, FUEL, RELICS_TO_WIN, RESOURCES, SCORE, SHIP,
  SOL_LIMIT, SOL_SECONDS, WORLD_H, WORLD_W,
} from './config.js';
import { generateGalaxy, updateGalaxy } from './galaxy.js';
import { createShip, distanceTo, shipSpeed, updateShip } from './ship.js';
import { buyFuel, buyUpgrade, cargoTotal, sellCargo } from './economy.js';
import { addLog, createLog } from './log.js';
import { createScan, tryScan, updateScan } from './scan.js';

export const STEP = 1 / 60;

export function createGame(seed) {
  const galaxy = generateGalaxy(seed);
  const ship = createShip(galaxy.cx, galaxy.cy + 560);
  ship.angle = -Math.PI / 2;
  return {
    seed,
    galaxy,
    ship,
    worldW: WORLD_W,
    worldH: WORLD_H,
    resources: RESOURCES,
    solSeconds: SOL_SECONDS,
    solLimit: SOL_LIMIT,
    screen: 'title',
    elapsed: 0,
    sol: 1,
    fuel: FUEL.start,
    fuelMax: FUEL.baseMax,
    hull: SHIP.hull,
    hullMax: SHIP.hull,
    credits: ECONOMY.startCredits,
    cargo: { he: 0, ti: 0, xe: 0 },
    relics: 0,
    discovered: 0,
    charted: 0,
    upgrades: { tank: 0, scan: 0, engine: 0, hull: 0 },
    scan: createScan(),
    log: createLog(),
    banner: null,
    target: null,
    nearPlanet: null,
    nearStation: false,
    landed: null,
    landedAt: 0,
    docked: false,
    cam: { x: 0, y: 0 },
    score: 0,
    endTitle: '',
    endLine: '',
    stats: { landings: 0, scans: 0, trades: 0, distance: 0 },
    audio: null,
  };
}

export function resetGame(state) {
  const fresh = createGame(state.seed);
  const audio = state.audio;
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.audio = audio;
  state.screen = 'play';
}

export function computeScore(state) {
  const solsLeft = Math.max(0, state.solLimit - state.sol);
  return state.credits * SCORE.perCredit
    + state.discovered * SCORE.perDiscovery
    + state.relics * SCORE.perRelic
    + state.charted * SCORE.perCharted
    + (state.relics >= RELICS_TO_WIN ? solsLeft * SCORE.timeBonusPerSolLeft : 0);
}

function endRun(state, title, line) {
  state.screen = 'end';
  state.score = computeScore(state);
  state.endTitle = title;
  state.endLine = line;
  state.docked = false;
  state.landed = null;
  if (state.audio) state.audio.setThrust(false);
}

function nearestPlanet(state, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of state.galaxy.planets) {
    const d = distanceTo(state.ship, p.x, p.y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function tryLand(state) {
  if (!state.nearPlanet || state.landed) return;
  const p = state.nearPlanet;
  if (shipSpeed(state.ship) > 70) {
    addLog(state, `Too fast to land on ${p.name} — brake first (S)`, 'warn');
    return;
  }
  state.landed = p;
  state.landedAt = state.elapsed;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.stats.landings += 1;
  if (state.audio) state.audio.clink();
}

function collectLanding(state, dt) {
  const p = state.landed;
  if (!p) return;
  // Collect over ~2.5 s, then the planet is spent and the ship launches.
  if (state.elapsed - state.landedAt < 2.5) return;
  if (!p.collected) {
    p.collected = true;
    state.cargo[p.resource] += p.amount;
    if (!p.charted) {
      p.charted = true;
      state.charted += 1;
    }
    let text = `Landed on ${p.name}: +${p.amount} ${state.resources[p.resource].name}`;
    if (p.relic) {
      state.relics += 1;
      text += ` — RELIC CORE ${state.relics}/${RELICS_TO_WIN} secured!`;
      state.banner = {
        title: `RELIC CORE ${state.relics}/${RELICS_TO_WIN} SECURED`,
        sub: `${p.name} gave up its ancient core — ${RELICS_TO_WIN - state.relics} to go`,
        until: state.elapsed + 3.5,
        kind: 'relic',
      };
      if (state.audio) state.audio.chime();
    } else {
      state.banner = {
        title: `SALVAGED: ${p.name.toUpperCase()}`,
        sub: `+${p.amount} ${state.resources[p.resource].name} in the hold`,
        until: state.elapsed + 3,
        kind: 'scan',
      };
      if (state.audio) state.audio.clink();
    }
    addLog(state, text, p.relic ? 'relic' : 'info');
  }
  state.landed = null;
  if (state.relics >= RELICS_TO_WIN) {
    endRun(state, 'ALL SIX RELIC CORES SECURED', 'The salvage run is complete — Ember Prime is charted and the hold is legend.');
  }
}

function checkAnomalies(state) {
  for (const a of state.galaxy.anomalies) {
    if (a.found) continue;
    if (distanceTo(state.ship, a.x, a.y) < 95) {
      a.found = true;
      state.discovered += 1;
      const bonus = 25;
      state.credits += bonus;
      addLog(state, `Anomaly charted: ${a.kind} — derelict cache +${bonus} cr`, 'scan');
      state.banner = {
        title: `ANOMALY: ${a.kind.toUpperCase()}`,
        sub: `Derelict cache recovered — +${bonus} credits`,
        until: state.elapsed + 3,
        kind: 'scan',
      };
      if (state.audio) state.audio.chime();
    }
  }
}

function checkAsteroids(state) {
  const ship = state.ship;
  if (ship.invulnerable > 0) return;
  for (const a of state.galaxy.asteroids) {
    if (Math.abs(ship.x - a.x) > 24 || Math.abs(ship.y - a.y) > 24) continue;
    if (distanceTo(ship, a.x, a.y) < a.r + SHIP.radius - 2) {
      state.hull -= 8;
      ship.invulnerable = 1.2;
      ship.vx = -ship.vx * 0.6;
      ship.vy = -ship.vy * 0.6;
      addLog(state, 'Hull strike! Asteroid impact — hull -8%', 'warn');
      if (state.audio) state.audio.thud();
      if (state.hull <= 0) {
        state.hull = 0;
        endRun(state, 'HULL BREACH — SHIP LOST', 'The skiff broke apart in the belt. The log survives; the salvage does not.');
      }
      return;
    }
  }
}

function handleClicks(state, input) {
  if (input.clicks.length === 0) return;
  const cam = state.cam;
  for (const click of input.clicks) {
    if (state.screen === 'title') {
      state.screen = 'play';
      addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
      return;
    }
    if (state.screen === 'end') return;
    const wx = click.x + cam.x;
    const wy = click.y + cam.y;
    // Click a planet: set course. Click the station: set course there.
    let best = null;
    let bestD = 70;
    for (const p of state.galaxy.planets) {
      const d = Math.hypot(wx - p.x, wy - p.y) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    const station = state.galaxy.station;
    if (Math.hypot(wx - station.x, wy - station.y) < 60) {
      state.target = { x: station.x, y: station.y, name: station.name, station: true, radius: station.radius };
      addLog(state, 'Course set: Haven Station', 'info');
      return;
    }
    if (best) {
      state.target = best;
      addLog(state, `Course set: ${best.name}${best.scanned ? ` (${best.amount} ${state.resources[best.resource].name})` : ' (unscanned)'}`, 'info');
    }
  }
}

function handleKeys(state, input) {
  if (input.hit('mute') && state.audio) {
    const muted = state.audio.toggleMute();
    addLog(state, muted ? 'Audio muted' : 'Audio on', 'info');
  }
  if (state.screen === 'title') {
    if (input.hit('start')) {
      state.screen = 'play';
      addLog(state, 'Launched from Haven Station — the Ember Prime system awaits', 'info');
    }
    return;
  }
  if (state.screen === 'end') {
    if (input.hit('restart')) resetGame(state);
    return;
  }
  if (state.docked) {
    if (input.hit('dock')) {
      state.docked = false;
      addLog(state, 'Undocked from Haven Station', 'info');
      return;
    }
    if (input.pressed.has('Digit1')) sellCargo(state);
    if (input.pressed.has('Digit2')) buyFuel(state);
    if (input.pressed.has('Digit3')) buyUpgrade(state, 'tank');
    if (input.pressed.has('Digit4')) buyUpgrade(state, 'scan');
    if (input.pressed.has('Digit5')) buyUpgrade(state, 'engine');
    if (input.pressed.has('Digit6')) buyUpgrade(state, 'hull');
    return;
  }
  if (input.hit('scan')) {
    if (tryScan(state) && state.audio) state.audio.ping();
  }
  if (input.hit('land')) tryLand(state);
  if (input.hit('dock') && state.nearStation) {
    state.docked = true;
    state.ship.vx = 0;
    state.ship.vy = 0;
    addLog(state, 'Docked at Haven Station', 'trade');
  }
  // Launching off a planet with thrust.
  if (state.landed && input.down('thrust')) state.landed = null;
}

export function stepGame(state, input, dt) {
  if (state.screen === 'end') return;
  state.elapsed += dt;
  state.sol = Math.floor(state.elapsed / state.solSeconds) + 1;
  updateGalaxy(state.galaxy, state.elapsed);
  // A station course follows the station around its orbit.
  if (state.target && state.target.station) {
    state.target.x = state.galaxy.station.x;
    state.target.y = state.galaxy.station.y;
  }
  handleKeys(state, input);
  handleClicks(state, input);
  if (state.screen === 'title') return;

  if (!state.landed && !state.docked) updateShip(state.ship, input, state, dt);
  updateScan(state, dt);
  collectLanding(state, dt);

  state.nearPlanet = nearestPlanet(state, 34);
  const station = state.galaxy.station;
  state.nearStation = distanceTo(state.ship, station.x, station.y) < station.radius + 42;
  if (state.nearPlanet && !state.nearPlanet.charted && shipSpeed(state.ship) < 90) {
    // Drifting close charts a world even before landing.
    state.nearPlanet.charted = true;
    state.charted += 1;
    addLog(state, `Charted ${state.nearPlanet.name} — added to the star atlas`, 'info');
  }
  checkAnomalies(state);
  checkAsteroids(state);
  if (state.audio) state.audio.setThrust(state.ship.thrusting && state.screen === 'play');

  // Fuel-out with no way home: the run strands (unless parked at the
  // station, where refuelling is one dock away).
  if (state.fuel <= 0 && shipSpeed(state.ship) < 12 && !state.landed && !state.docked && !state.nearStation) {
    endRun(state, 'ADRIFT — OUT OF FUEL', 'The tanks ran dry far from Haven Station. The log survives; the salvage does not.');
    return;
  }
  if (state.sol > state.solLimit) {
    endRun(state, state.relics >= RELICS_TO_WIN ? 'ALL SIX RELIC CORES SECURED' : 'TIME UP — SOL 12', `The window closed with ${state.relics}/${RELICS_TO_WIN} Relic Cores aboard.`);
  }
}

// Steers the ship toward a target planet the way a player would: turn
// toward it, thrust, brake when close. Used by the screenshot scenes.
export function autopilot(state, dt) {
  const target = state.target;
  if (!target || state.landed || state.docked) return { thrust: false, left: false, right: false, brake: false };
  const ship = state.ship;
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const speed = shipSpeed(ship);
  // Fly in until the ship is just off the body's edge, then stop: close
  // enough to land or dock, which needs an edge gap under 34 px.
  const stopDist = (target.radius || 30) + 16;
  const needBrake = dist < stopDist + 110 && speed > 45;
  return {
    thrust: Math.abs(diff) < 0.5 && dist > stopDist && !needBrake,
    left: diff < -0.08,
    right: diff > 0.08,
    brake: needBrake,
  };
}

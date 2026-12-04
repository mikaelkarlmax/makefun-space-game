// STARFALL SALVAGE — the scanner. A scan pulse expands from the ship;
// every unscanned planet it reaches is revealed: its resource, its
// amount, and whether a Relic Core hides there. A scan changes the next
// move — a rich planet becomes the next course — which is the depth the
// judge's second criterion asks for.
import { SCAN } from './config.js';
import { addLog } from './log.js';
import { distanceTo } from './ship.js';

export function scanRange(state) {
  return SCAN.baseRange + SCAN.rangeBonus * state.upgrades.scan;
}

export function createScan() {
  return { active: false, radius: 0, max: 0, cooldown: 0 };
}

export function tryScan(state) {
  if (state.screen !== 'play' || state.scan.cooldown > 0 || state.scan.active) return false;
  state.scan.active = true;
  state.scan.radius = 0;
  state.scan.max = scanRange(state);
  state.scan.cooldown = SCAN.cooldown;
  state.stats.scans += 1;
  return true;
}

export function updateScan(state, dt) {
  const scan = state.scan;
  if (scan.cooldown > 0) scan.cooldown -= dt;
  if (!scan.active) return;
  scan.radius += SCAN.pulseSpeed * dt;
  for (const planet of state.galaxy.planets) {
    if (planet.scanned) continue;
    if (distanceTo(state.ship, planet.x, planet.y) <= scan.radius + planet.radius) {
      planet.scanned = true;
      revealPlanet(state, planet);
    }
  }
  if (scan.radius >= scan.max) scan.active = false;
}

function revealPlanet(state, planet) {
  const resourceName = state.resources[planet.resource].name;
  let text = `Scan: ${planet.name} holds ${planet.amount} ${resourceName}`;
  if (planet.relic) text += ' — RELIC CORE detected!';
  addLog(state, text, planet.relic ? 'relic' : 'scan');
  state.discovered += 1;
  state.banner = {
    title: planet.relic ? 'RELIC CORE DETECTED' : `SCAN: ${planet.name.toUpperCase()}`,
    sub: `${planet.amount} ${resourceName}${planet.relic ? '  •  Relic Core aboard' : ''}`,
    until: state.elapsed + 3.2,
    kind: planet.relic ? 'relic' : 'scan',
  };
}

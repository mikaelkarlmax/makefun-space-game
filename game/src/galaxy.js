// STARFALL SALVAGE — the star system generator. One seeded system: a
// central star, 10 named planets on slow orbits (each with one resource,
// an amount, and sometimes a hidden Relic Core), a trade station, an
// asteroid belt and 3 anomalies. Names are invented, never borrowed.
import { ANOMALY_COUNT, PLANET_COUNT, WORLD_H, WORLD_W } from './config.js';
import { makeRng } from './random.js';

const PLANET_NAMES = [
  'Veyra', 'Korthos', 'Ilmira', 'Zendar', 'Pellune',
  'Noctis', 'Ashenmar', 'Tauris', 'Lumen', 'Ostrov',
  'Kalypso', 'Drenvar', 'Sable', 'Ithaca', 'Morvain',
];

const PLANET_STYLES = [
  { base: '#c96f3f', land: '#8a4a26', atmo: '#e8a06a', ring: false }, // rust desert
  { base: '#4f8fd0', land: '#2f6db0', atmo: '#9fd0ff', ring: false }, // ocean
  { base: '#7fb069', land: '#4e7d3a', atmo: '#b5e39a', ring: false }, // jungle
  { base: '#d8d3c3', land: '#a8a28c', atmo: '#f0ead8', ring: false }, // pale rock
  { base: '#b45fd0', land: '#7d3a9e', atmo: '#d9a5f0', ring: true }, // violet ringed
  { base: '#e0a53c', land: '#b57a1e', atmo: '#f5cd7d', ring: true }, // amber ringed
  { base: '#5fc4c0', land: '#37908c', atmo: '#a5e8e4', ring: false }, // teal ice
  { base: '#d05f5f', land: '#9e3535', atmo: '#f09a9a', ring: false }, // ember
  { base: '#8f7fd0', land: '#6350a8', atmo: '#c2b2f0', ring: false }, // dusk
  { base: '#9aa5ad', land: '#6d7880', atmo: '#d5dde2', ring: false }, // grey metal
  { base: '#c2a15f', land: '#96742f', atmo: '#e8cd8d', ring: false }, // dune gold
  { base: '#6fae8f', land: '#477a5f', atmo: '#a5d8bd', ring: false }, // moss ocean
  { base: '#a06fd0', land: '#7448a8', atmo: '#c9a5f0', ring: true }, // lilac ringed
  { base: '#d07f4f', land: '#a85a2c', atmo: '#f0b184', ring: false }, // copper
  { base: '#4f9fd0', land: '#2f6d9e', atmo: '#8fc8f0', ring: false }, // deep blue
];

const RESOURCE_KEYS = ['he', 'ti', 'xe'];

function planetPosition(planet, time) {
  const a = planet.angle + planet.orbitSpeed * time;
  return {
    x: planet.cx + Math.cos(a) * planet.orbitR,
    y: planet.cy + Math.sin(a) * planet.orbitR * 0.72,
  };
}

export function generateGalaxy(seed) {
  const rng = makeRng(seed);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  const star = { x: cx, y: cy, radius: 64, name: 'Ember Prime' };

  const names = [...PLANET_NAMES];
  const styles = [...PLANET_STYLES];
  // Shuffle both lists with the seeded rng so names and looks vary per seed.
  for (let i = names.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
    [styles[i], styles[j]] = [styles[j], styles[i]];
  }

  const planets = [];
  const relicSlots = new Set();
  while (relicSlots.size < 6) relicSlots.add(rng.int(0, PLANET_COUNT - 1));

  for (let i = 0; i < PLANET_COUNT; i += 1) {
    const orbitR = 260 + i * 150 + rng.range(-30, 30);
    const resource = RESOURCE_KEYS[i % RESOURCE_KEYS.length];
    const rich = rng.chance(0.3);
    planets.push({
      id: i,
      name: names[i],
      style: styles[i],
      cx, cy,
      orbitR,
      angle: rng.range(0, Math.PI * 2),
      orbitSpeed: (rng.chance(0.5) ? 1 : -1) * rng.range(0.008, 0.02),
      radius: rng.range(26, 46),
      resource,
      amount: resource === 'xe' ? rng.int(2, 4) : rng.int(4, rich ? 14 : 8),
      relic: relicSlots.has(i),
      scanned: false,
      charted: false,
      collected: false,
      x: 0, y: 0,
    });
  }
  for (const p of planets) {
    const pos = planetPosition(p, 0);
    p.x = pos.x;
    p.y = pos.y;
  }

  const stationAngle = rng.range(0, Math.PI * 2);
  const station = {
    name: 'Haven Station',
    cx, cy,
    orbitR: 420,
    angle: stationAngle,
    orbitSpeed: 0.012,
    radius: 22,
    x: cx + Math.cos(stationAngle) * 420,
    y: cy + Math.sin(stationAngle) * 420 * 0.72,
  };

  const asteroids = [];
  for (let i = 0; i < 90; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(1450, 1620);
    asteroids.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.72,
      r: rng.range(4, 11),
      spin: rng.range(0, Math.PI * 2),
    });
  }

  const anomalies = [];
  for (let i = 0; i < ANOMALY_COUNT; i += 1) {
    anomalies.push({
      id: i,
      x: rng.range(500, WORLD_W - 500),
      y: rng.range(400, WORLD_H - 400),
      kind: ['Signal Echo', 'Derelict Beacon', 'Void Bloom'][i],
      found: false,
      pulse: rng.range(0, Math.PI * 2),
    });
  }

  // A fixed starfield, seeded once so the backdrop never flickers.
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      warm: rng.chance(0.25),
    });
  }

  return { star, planets, station, asteroids, anomalies, stars, cx, cy };
}

export function updateGalaxy(galaxy, time) {
  for (const p of galaxy.planets) {
    const pos = planetPosition(p, time);
    p.x = pos.x;
    p.y = pos.y;
  }
  const s = galaxy.station;
  s.x = s.cx + Math.cos(s.angle + s.orbitSpeed * time) * s.orbitR;
  s.y = s.cy + Math.sin(s.angle + s.orbitSpeed * time) * s.orbitR * 0.72;
}

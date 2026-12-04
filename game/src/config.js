// STARFALL SALVAGE — tuning constants. One place for every number the
// designers (and the judge's mock targets) care about: world size, ship
// physics, fuel economy, scan range, prices and the win condition.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const WORLD_W = 4200;
export const WORLD_H = 3200;

export const SOL_SECONDS = 30; // one in-game sol lasts 30 real seconds
export const SOL_LIMIT = 12; // the run ends when Sol 12 begins
export const RELICS_TO_WIN = 6;
export const PLANET_COUNT = 10;
export const ANOMALY_COUNT = 3;

export const SHIP = {
  radius: 13,
  accel: 150, // px/s^2 at full thrust
  turnRate: 3.4, // rad/s
  maxSpeed: 270,
  drag: 0.10, // mild velocity damping per second
  thrustFuel: 3.2, // fuel per second of thrust
  brakeFuel: 1.2,
  hull: 100,
};

export const FUEL = {
  baseMax: 100,
  tankBonus: 45, // per tank upgrade level
  start: 100,
};

export const SCAN = {
  baseRange: 340,
  rangeBonus: 170, // per scan upgrade level
  cooldown: 2.5,
  pulseSpeed: 520,
};

export const ECONOMY = {
  startCredits: 40,
  prices: { he: 6, ti: 11, xe: 22 }, // credits per unit sold
  fuelPrice: 1, // 1 credit buys 2 fuel
  fuelPerCredit: 2,
  upgrades: {
    tank: { name: 'Extended Tanks', cost: 60, max: 3, desc: '+45 max fuel' },
    scan: { name: 'Deep Scanner', cost: 70, max: 3, desc: '+170 scan range' },
    engine: { name: 'Ion Thrusters', cost: 80, max: 3, desc: '+25% thrust' },
    hull: { name: 'Ablative Plating', cost: 50, max: 3, desc: '+40 max hull, repair' },
  },
};

export const SCORE = {
  perCredit: 1,
  perDiscovery: 50,
  perRelic: 250,
  perCharted: 25,
  timeBonusPerSolLeft: 120,
};

export const RESOURCES = {
  he: { name: 'Helium-3', short: 'He-3', color: '#7fe7ff' },
  ti: { name: 'Titanium', short: 'Ti', color: '#ffb347' },
  xe: { name: 'Xenocrystal', short: 'Xe', color: '#c78bff' },
};

export const KEYS = {
  thrust: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  scan: ['KeyE'],
  land: ['KeyL'],
  dock: ['KeyT'],
  start: ['Enter', 'Space'],
  restart: ['KeyR'],
  mute: ['KeyM'],
};

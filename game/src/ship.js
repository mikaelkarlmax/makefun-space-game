// STARFALL SALVAGE — the salvage ship. Newtonian thrust: the ship turns,
// burns fuel to accelerate, keeps drifting when the engine cuts, and a
// brake burn kills velocity. Speed, drift and the thrust trail are what
// make the flight feel like space instead of a top-down car.
import { SHIP, WORLD_H, WORLD_W } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    thrusting: false,
    braking: false,
    trail: [], // recent positions, drawn as the engine wake
    invulnerable: 0,
  };
}

export function shipMaxFuel(state) {
  return state.fuelMax;
}

export function thrustPower(state) {
  return SHIP.accel * (1 + 0.25 * state.upgrades.engine);
}

export function updateShip(ship, input, state, dt) {
  const left = input.down('left');
  const right = input.down('right');
  if (left) ship.angle -= SHIP.turnRate * dt;
  if (right) ship.angle += SHIP.turnRate * dt;

  ship.thrusting = false;
  ship.braking = false;
  const wantThrust = input.down('thrust') && state.fuel > 0 && !state.landed && !state.docked;
  const wantBrake = input.down('brake') && state.fuel > 0 && !state.landed && !state.docked;

  if (wantThrust) {
    const power = thrustPower(state);
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.thrustFuel * dt);
    ship.thrusting = true;
    state.stats.distance += Math.hypot(ship.vx, ship.vy) * dt;
  } else if (wantBrake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const kill = Math.min(speed, 190 * dt);
      ship.vx -= (ship.vx / speed) * kill;
      ship.vy -= (ship.vy / speed) * kill;
      state.fuel = Math.max(0, state.fuel - SHIP.brakeFuel * dt);
      ship.braking = true;
    }
  }

  // Mild drag so the ship eventually settles, but drift stays visible.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft world edge: bounce back in instead of leaving the map.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function distanceTo(ship, x, y) {
  return Math.hypot(ship.x - x, ship.y - y);
}

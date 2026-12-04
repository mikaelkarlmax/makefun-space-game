// STARFALL SALVAGE — the economy. Three resources with different prices
// (Xenocrystal pays best, Helium-3 is common), sold at Haven Station for
// credits; credits buy fuel and four upgrades. Selling is the loop's
// payday and upgrades are the long-term route decision.
import { ECONOMY, FUEL } from './config.js';
import { addLog } from './log.js';

export function cargoTotal(state) {
  return state.cargo.he + state.cargo.ti + state.cargo.xe;
}

export function cargoValue(state) {
  return state.cargo.he * ECONOMY.prices.he
    + state.cargo.ti * ECONOMY.prices.ti
    + state.cargo.xe * ECONOMY.prices.xe;
}

export function sellCargo(state) {
  const total = cargoTotal(state);
  if (total === 0) return 0;
  const value = cargoValue(state);
  state.credits += value;
  state.stats.trades += 1;
  addLog(state, `Sold ${total} cargo at Haven Station: +${value} cr`, 'trade');
  state.cargo = { he: 0, ti: 0, xe: 0 };
  return value;
}

export function buyFuel(state) {
  const room = state.fuelMax - state.fuel;
  if (room <= 0 || state.credits <= 0) return 0;
  const affordable = Math.min(room, state.credits * ECONOMY.fuelPerCredit);
  const cost = Math.ceil(affordable / ECONOMY.fuelPerCredit);
  state.fuel += affordable;
  state.credits -= cost;
  addLog(state, `Refuelled ${Math.round(affordable)} fuel for ${cost} cr`, 'trade');
  return affordable;
}

export function upgradeCost(state, key) {
  const def = ECONOMY.upgrades[key];
  const level = state.upgrades[key];
  if (level >= def.max) return null;
  return def.cost * (level + 1);
}

export function buyUpgrade(state, key) {
  const cost = upgradeCost(state, key);
  if (cost === null || state.credits < cost) return false;
  state.credits -= cost;
  state.upgrades[key] += 1;
  if (key === 'tank') state.fuelMax = FUEL.baseMax + FUEL.tankBonus * state.upgrades.tank;
  if (key === 'hull') {
    state.hullMax += 40;
    state.hull = state.hullMax;
  }
  addLog(state, `Upgrade installed: ${ECONOMY.upgrades[key].name} Lv${state.upgrades[key]}`, 'trade');
  return true;
}

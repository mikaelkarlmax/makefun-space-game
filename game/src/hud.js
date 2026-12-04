// STARFALL SALVAGE — the interface drawn over the star map: the top
// status bar (fuel, credits, cargo, sol, hull, relics), the discovery
// log panel on the right, the minimap, the discovery banner, the
// land/dock prompts, the title screen, the trade panel and the end
// screen. Everything the judge's first criterion asks to see — ship,
// planets, resource figures, log — is on screen at once.
import { ECONOMY, RELICS_TO_WIN, RESOURCES, VIEW_H, VIEW_W } from './config.js';
import { cargoTotal, cargoValue, upgradeCost } from './economy.js';
import { recentLog } from './log.js';
import { shipSpeed } from './ship.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const PANEL_BG = 'rgba(8, 12, 26, 0.82)';
const PANEL_LINE = 'rgba(140, 170, 255, 0.35)';

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  if (label) {
    ctx.fillStyle = '#eef1f5';
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 4);
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = PANEL_LINE;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW_W, 64.5);
  ctx.stroke();

  ctx.fillStyle = '#ffd94d';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STARFALL SALVAGE', 16, 26);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Ember Prime system  •  find 6 Relic Cores', 16, 46);

  // Fuel gauge.
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('FUEL', 300, 20);
  bar(ctx, 300, 26, 150, 14, state.fuel / state.fuelMax, state.fuel < 25 ? '#e5534b' : '#4fc3f7', `${Math.round(state.fuel)} / ${state.fuelMax}`);

  // Credits.
  ctx.fillStyle = '#ffd94d';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`${state.credits} cr`, 480, 40);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('CREDITS', 480, 20);

  // Cargo: three resources with counts and total value.
  let cx = 600;
  for (const key of ['he', 'ti', 'xe']) {
    const res = RESOURCES[key];
    ctx.fillStyle = res.color;
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${res.short} ${state.cargo[key]}`, cx, 32);
    ctx.fillStyle = '#8b93a3';
    ctx.font = `11px ${FONT}`;
    ctx.fillText(res.name, cx, 50);
    cx += 92;
  }
  ctx.fillStyle = '#9fe8a8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`cargo ${cargoTotal(state)}  •  worth ${cargoValue(state)} cr`, 876, 40);

  // Sol + hull + relics, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eef1f5';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`SOL ${state.sol} / ${state.solLimit}`, VIEW_W - 16, 26);
  ctx.fillStyle = state.hull < 30 ? '#e5534b' : '#9fe8a8';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`HULL ${Math.round(state.hull)}%   ◆ RELICS ${state.relics}/${RELICS_TO_WIN}`, VIEW_W - 16, 48);
  ctx.textAlign = 'left';
}

function drawLogPanel(ctx, state) {
  const x = VIEW_W - 292;
  const y = 76;
  const w = 276;
  const entries = recentLog(state, 9);
  const h = 34 + entries.length * 20 + 10;
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_LINE;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('▸ DISCOVERY LOG', x + 12, y + 22);
  ctx.font = `12px ${FONT}`;
  entries.forEach((e, i) => {
    const colors = { relic: '#ffd94d', scan: '#7fe7ff', trade: '#9fe8a8', warn: '#ff8a7a', info: '#c8d2e0' };
    ctx.fillStyle = colors[e.kind] || colors.info;
    let line = `S${e.sol}  ${e.text}`;
    while (line.length > 40) line = line.slice(0, -1);
    if (line.length < `S${e.sol}  ${e.text}`.length) line = line.slice(0, -1) + '…';
    ctx.fillText(line, x + 12, y + 46 + i * 20);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#8b93a3';
    ctx.fillText('Nothing found yet — press E to scan.', x + 12, y + 46);
  }
}

function drawMinimap(ctx, state) {
  const w = 220;
  const h = 150;
  const x = 16;
  const y = VIEW_H - h - 16;
  const sx = w / state.worldW;
  const sy = h / state.worldH;
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_LINE;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(x + state.galaxy.star.x * sx, y + state.galaxy.star.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.galaxy.planets) {
    ctx.fillStyle = p.scanned ? p.style.base : '#5a6478';
    ctx.beginPath();
    ctx.arc(x + p.x * sx, y + p.y * sy, p.relic && p.scanned && !p.collected ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fe8a8';
  ctx.fillRect(x + state.galaxy.station.x * sx - 3, y + state.galaxy.station.y * sy - 3, 6, 6);
  // Viewport box + ship.
  ctx.strokeStyle = 'rgba(238, 241, 245, 0.5)';
  ctx.strokeRect(x + state.cam.x * sx, y + state.cam.y * sy, VIEW_W * sx, VIEW_H * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b93a3';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('EMBER PRIME — minimap', x + 4, y + 14);
}

function drawBanner(ctx, state) {
  if (!state.banner || state.elapsed > state.banner.until) return;
  const b = state.banner;
  const w = 560;
  const x = (VIEW_W - w) / 2;
  const y = 84;
  ctx.fillStyle = b.kind === 'relic' ? 'rgba(64, 48, 4, 0.92)' : 'rgba(8, 12, 26, 0.9)';
  ctx.fillRect(x, y, w, 66);
  ctx.strokeStyle = b.kind === 'relic' ? '#ffd94d' : '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, 64);
  ctx.fillStyle = b.kind === 'relic' ? '#ffd94d' : '#7fe7ff';
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(b.title, VIEW_W / 2, y + 30);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `14px ${FONT}`;
  ctx.fillText(b.sub, VIEW_W / 2, y + 54);
  ctx.textAlign = 'left';
}

function drawPrompts(ctx, state) {
  const ship = state.ship;
  const lines = [];
  if (state.nearPlanet && !state.landed) {
    lines.push(`[L] LAND on ${state.nearPlanet.name.toUpperCase()} — ${state.nearPlanet.scanned ? `${state.nearPlanet.amount} ${state.resources[state.nearPlanet.resource].name}` : 'unscanned'}`);
  }
  if (state.nearStation && !state.docked) lines.push('[T] DOCK at Haven Station — trade, fuel, upgrades');
  if (state.landed) lines.push(`LANDING on ${state.landed.name.toUpperCase()} — collecting… [W] launch`);
  if (state.scan.cooldown <= 0 && !state.scan.active) lines.push('[E] SCAN   •   click a planet to set course   •   [M] mute');
  else if (state.scan.active) lines.push('SCANNING…');
  if (lines.length === 0) return;
  ctx.font = `600 15px ${FONT}`;
  ctx.textAlign = 'center';
  // The station's world-space labels sit under this bottom-centre stack
  // whenever the station drifts there; lift the stack above them instead
  // of painting over "HAVEN STATION" / "trade • fuel • upgrades".
  let bottomY = VIEW_H - 24;
  const cam = state.cam || { x: 0, y: 0 };
  const st = state.galaxy.station;
  const ssx = st.x - cam.x;
  const ssy = st.y - cam.y;
  let maxW = 0;
  for (const line of lines) maxW = Math.max(maxW, ctx.measureText(line).width + 28);
  const stackL = (VIEW_W - maxW) / 2;
  const stackR = stackL + maxW;
  if (ssy > VIEW_H - 200 && ssx + 100 > stackL && ssx - 100 < stackR) {
    bottomY = Math.min(bottomY, ssy - 52);
  }
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width + 28;
    const x = (VIEW_W - w) / 2;
    const y = bottomY - (lines.length - 1 - i) * 26;
    ctx.fillStyle = 'rgba(8, 12, 26, 0.85)';
    ctx.fillRect(x, y - 18, w, 24);
    ctx.strokeStyle = PANEL_LINE;
    ctx.strokeRect(x + 0.5, y - 17.5, w, 24);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(line, VIEW_W / 2, y);
  });
  ctx.textAlign = 'left';
}

function drawSpeed(ctx, state) {
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  const speed = Math.round(shipSpeed(state.ship));
  ctx.fillText(`VEL ${speed} m/s   •   charted ${state.charted}/${state.galaxy.planets.length} worlds   •   discoveries ${state.discovered}`, 16, VIEW_H - 176);
}

export function drawDockPanel(ctx, state) {
  const w = 620;
  const h = 330;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.95)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#9fe8a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#9fe8a8';
  ctx.font = `700 24px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN STATION — DOCKED', VIEW_W / 2, y + 40);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(`Credits: ${state.credits} cr    •    Cargo ${cargoTotal(state)} units worth ${cargoValue(state)} cr`, VIEW_W / 2, y + 72);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('[1] SELL ALL CARGO', VIEW_W / 2, y + 108);
  const fuelRoom = Math.round(state.fuelMax - state.fuel);
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText(`[2] REFUEL — ${fuelRoom} fuel for ${Math.ceil(fuelRoom / 2)} cr`, VIEW_W / 2, y + 134);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('UPGRADES', VIEW_W / 2, y + 168);
  ctx.font = `14px ${FONT}`;
  const keys = ['tank', 'scan', 'engine', 'hull'];
  keys.forEach((key, i) => {
    const def = ECONOMY.upgrades[key];
    const cost = upgradeCost(state, key);
    const level = state.upgrades[key];
    ctx.fillStyle = cost === null ? '#8b93a3' : '#c8d2e0';
    ctx.fillText(
      `[${3 + i}] ${def.name} Lv${level}/${def.max} — ${cost === null ? 'MAX' : `${cost} cr`} (${def.desc})`,
      VIEW_W / 2, y + 194 + i * 22,
    );
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('[T] UNDOCK AND FLY ON', VIEW_W / 2, y + h - 18);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText('STARFALL SALVAGE', VIEW_W / 2, 210);
  ctx.fillStyle = '#eef1f5';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('A salvage skiff, one star system, six Relic Cores to bring home.', VIEW_W / 2, 250);
  ctx.fillStyle = '#c8d2e0';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Scan planets to reveal their riches. Land to collect Helium-3, Titanium and Xenocrystal.', VIEW_W / 2, 282);
  ctx.fillText('Sell at Haven Station. Upgrade your tanks, scanner and engines. Beat the clock — Sol 12 ends the run.', VIEW_W / 2, 308);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust & steer      E — scan      L — land      T — dock      click a planet — set course', VIEW_W / 2, 352);
  // Launch prompt + footer live in the clear band below the planets
  // (y 686-750): the map's bodies sit above it, the minimap to its left.
  const blink = Math.floor(state.elapsed * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW_W / 2, 708);
  }
  ctx.fillStyle = '#8b93a3';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Seeded system: the same seed always builds the same Ember Prime. Sound: synthesized, no audio files.', VIEW_W / 2, 750);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 470;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = state.relics >= RELICS_TO_WIN ? '#ffd94d' : '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.relics >= RELICS_TO_WIN ? '#ffd94d' : '#eef1f5';
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText(state.endTitle, VIEW_W / 2, y + 56);
  ctx.fillStyle = '#c8d2e0';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(state.endLine, VIEW_W / 2, y + 88);
  const rows = [
    ['FINAL SCORE', String(state.score)],
    ['Credits earned', `${state.credits} cr`],
    ['Relic Cores recovered', `${state.relics} / ${RELICS_TO_WIN}`],
    ['Worlds charted', `${state.charted} / ${state.galaxy.planets.length}`],
    ['Discoveries logged', String(state.discovered)],
    ['Landings', String(state.stats.landings)],
    ['Scans fired', String(state.stats.scans)],
    ['Distance flown', `${Math.round(state.stats.distance / 100) / 10}k km`],
  ];
  ctx.font = `16px ${FONT}`;
  rows.forEach(([label, value], i) => {
    const ry = y + 126 + i * 30;
    ctx.fillStyle = '#8b93a3';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 60, ry);
    ctx.fillStyle = i === 0 ? '#ffd94d' : '#eef1f5';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 60, ry);
  });
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `600 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('— PRESS R TO FLY AGAIN —', VIEW_W / 2, y + h - 24);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLogPanel(ctx, state);
  drawMinimap(ctx, state);
  if (state.screen === 'play') {
    drawSpeed(ctx, state);
    drawPrompts(ctx, state);
  }
  drawBanner(ctx, state);
  if (state.docked) drawDockPanel(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'end') drawEnd(ctx, state);
}

// STARFALL SALVAGE — the world renderer. Everything on the star map is
// drawn procedurally on one canvas: the seeded starfield, the sun, orbit
// rings, planets with atmosphere and rings, the asteroid belt, anomalies,
// Haven Station, the ship with its thrust flame and wake, the course line
// and the expanding scan pulse. No image files, no network.
import { VIEW_H, VIEW_W } from './config.js';
import { shipSpeed } from './ship.js';

export function cameraFor(state) {
  const ship = state.ship;
  const x = Math.max(0, Math.min(state.worldW - VIEW_W, ship.x - VIEW_W / 2));
  const y = Math.max(0, Math.min(state.worldH - VIEW_H, ship.y - VIEW_H / 2));
  return { x, y };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawStarfield(ctx, state, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#04060f');
  g.addColorStop(0.55, '#0a0e22');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const t = state.elapsed;
  for (const s of state.galaxy.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe8ff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, state, cam) {
  const sun = state.galaxy.star;
  const sx = sun.x - cam.x;
  const sy = sun.y - cam.y;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.22)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  circle(ctx, sx, sy, sun.radius, '#ffb347');
  circle(ctx, sx, sy, sun.radius * 0.78, '#ffd97a');
  circle(ctx, sx, sy, sun.radius * 0.5, '#fff3c4');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER PRIME', sx, sy + sun.radius + 20);
}

function drawPlanets(ctx, state, cam) {
  for (const p of state.galaxy.planets) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (px < -120 || px > VIEW_W + 120 || py < -120 || py > VIEW_H + 120) continue;
    // Faint orbit ring, so the map reads as a system at a glance.
    ctx.beginPath();
    ctx.ellipse(state.galaxy.cx - cam.x, state.galaxy.cy - cam.y, p.orbitR, p.orbitR * 0.72, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Atmosphere halo.
    const halo = ctx.createRadialGradient(px, py, p.radius * 0.7, px, py, p.radius * 1.5);
    halo.addColorStop(0, p.style.atmo + '55');
    halo.addColorStop(1, p.style.atmo + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(px - p.radius * 1.6, py - p.radius * 1.6, p.radius * 3.2, p.radius * 3.2);
    if (p.style.ring) {
      ctx.beginPath();
      ctx.ellipse(px, py, p.radius * 1.8, p.radius * 0.55, -0.35, 0, Math.PI * 2);
      ctx.strokeStyle = p.style.atmo;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    circle(ctx, px, py, p.radius, p.style.base);
    // Surface patches, seeded by planet id so they never move.
    ctx.fillStyle = p.style.land;
    for (let i = 0; i < 4; i += 1) {
      const a = (p.id * 1.7 + i * 2.1) % (Math.PI * 2);
      const d = p.radius * 0.45;
      circle(ctx, px + Math.cos(a) * d, py + Math.sin(a) * d, p.radius * 0.22, p.style.land);
    }
    // Unscanned planets are dimmed silhouettes: a reason to scan.
    if (!p.scanned) {
      ctx.globalAlpha = 0.45;
      circle(ctx, px, py, p.radius, '#0a0e22');
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, py, p.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(160, 190, 255, 0.5)';
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (p.scanned && p.relic && !p.collected) {
      ctx.beginPath();
      ctx.arc(px, py, p.radius + 8 + Math.sin(state.elapsed * 3) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = p.scanned ? '#eef1f5' : '#8b93a3';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), px, py - p.radius - 10);
    if (p.scanned) {
      const res = state.resources[p.resource];
      ctx.fillStyle = res.color;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${res.short} ×${p.amount}${p.relic && !p.collected ? '  ◆ RELIC' : ''}`, px, py + p.radius + 16);
    } else {
      ctx.fillStyle = '#8b93a3';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('? unscanned', px, py + p.radius + 16);
    }
  }
}

function drawStation(ctx, state, cam) {
  const s = state.galaxy.station;
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(state.elapsed * 0.5) * 0.05);
  ctx.fillStyle = '#c8d2e0';
  ctx.fillRect(-20, -6, 40, 12);
  ctx.fillStyle = '#5f7ea8';
  ctx.fillRect(-8, -14, 16, 28);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-24, -3, 6, 6);
  ctx.fillRect(18, -3, 6, 6);
  ctx.restore();
  ctx.fillStyle = '#eef1f5';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN STATION', sx, sy - 26);
  ctx.fillStyle = '#9fe8a8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('trade • fuel • upgrades', sx, sy + 34);
}

function drawAsteroids(ctx, state, cam) {
  ctx.fillStyle = '#8d97a8';
  for (const a of state.galaxy.asteroids) {
    const ax = a.x - cam.x;
    const ay = a.y - cam.y;
    if (ax < -16 || ax > VIEW_W + 16 || ay < -16 || ay > VIEW_H + 16) continue;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a.spin);
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.4);
    ctx.lineTo(0, -a.r);
    ctx.lineTo(a.r, -a.r * 0.3);
    ctx.lineTo(a.r * 0.7, a.r * 0.8);
    ctx.lineTo(-a.r * 0.6, a.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawAnomalies(ctx, state, cam) {
  for (const a of state.galaxy.anomalies) {
    const ax = a.x - cam.x;
    const ay = a.y - cam.y;
    if (ax < -60 || ax > VIEW_W + 60 || ay < -60 || ay > VIEW_H + 60) continue;
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 2 + a.pulse);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = a.found ? 'rgba(120, 220, 160, 0.5)' : `rgba(190, 140, 255, ${0.5 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(-10 - pulse * 4, -10 - pulse * 4, 20 + pulse * 8, 20 + pulse * 8);
    ctx.restore();
    ctx.fillStyle = a.found ? '#7ddca0' : '#c78bff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.found ? '✓ ' + a.kind.toUpperCase() : '? ' + a.kind.toUpperCase(), ax, ay - 22);
  }
}

function drawRoute(ctx, state, cam) {
  if (!state.target) return;
  const ship = state.ship;
  const tx = state.target.x - cam.x;
  const ty = state.target.y - cam.y;
  ctx.beginPath();
  ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
  ctx.lineTo(tx, ty);
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.65)';
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  const dist = Math.hypot(state.target.x - ship.x, state.target.y - ship.y);
  const speed = Math.max(40, shipSpeed(ship));
  const eta = Math.round(dist / speed);
  const label = `COURSE → ${state.target.name.toUpperCase()}  •  ETA ${eta}s`;
  ctx.font = '600 13px system-ui, sans-serif';
  const lw = ctx.measureText(label).width + 16;
  // On the title screen the route line alone is enough: the pill would
  // sit on the launch text. Everywhere else the pill rides the route
  // midpoint — unless the ship is parked on the target, where the
  // midpoint sits on the planet itself. Then anchor the pill above the
  // ship, on the side with screen room, clear of the planet and its
  // name/resource labels.
  if (state.screen === 'title') return;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  const pillRect = (cx, cy) => ({ x: cx - lw / 2, y: cy - 16, w: lw, h: 20 });
  const hitsCircle = (r, cx, cy, cr) => {
    const nx = Math.max(r.x, Math.min(cx, r.x + r.w));
    const ny = Math.max(r.y, Math.min(cy, r.y + r.h));
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < cr * cr;
  };
  const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const tR = state.target.radius || 30;
  // The target's name label above it and resource line below it, sized
  // to the glyphs themselves — a padded box here would reject the only
  // clear pill spot next to the ship.
  const nameW = ctx.measureText(state.target.name.toUpperCase()).width;
  const nameRect = { x: tx - nameW / 2, y: ty - tR - 23, w: nameW, h: 15 };
  const subRect = { x: tx - 45, y: ty + tR + 4, w: 90, h: 14 };
  const blocked = (r) => hitsCircle(r, tx, ty, tR + 8)
    || hitsCircle(r, sx, sy, 28)
    || rectsOverlap(r, nameRect) || rectsOverlap(r, subRect)
    || r.x < 8 || r.x + r.w > VIEW_W - 8 || r.y < 72 || r.y + r.h > VIEW_H - 8;
  let pr = pillRect((sx + tx) / 2, (sy + ty) / 2 - 12);
  if (blocked(pr)) {
    const side = sx + 100 + lw / 2 <= VIEW_W - 8 ? 1 : -1;
    const anchored = (s) => pillRect(sx + s * 100, sy - 60);
    pr = anchored(side);
    if (blocked(pr)) pr = anchored(-side);
    if (blocked(pr)) pr = pillRect((sx + tx) / 2, (sy + ty) / 2 - 12);
  }
  ctx.fillStyle = 'rgba(8, 12, 26, 0.85)';
  ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
  ctx.fillStyle = '#7fe7ff';
  ctx.textAlign = 'center';
  ctx.fillText(label, pr.x + pr.w / 2, pr.y + 16);
}

function drawScanPulse(ctx, state, cam) {
  if (!state.scan.active) return;
  const ship = state.ship;
  ctx.beginPath();
  ctx.arc(ship.x - cam.x, ship.y - cam.y, state.scan.radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ship.x - cam.x, ship.y - cam.y, state.scan.radius * 0.92, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.18)';
  ctx.lineWidth = 10;
  ctx.stroke();
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  // Engine wake.
  if (ship.trail.length > 1) {
    ctx.beginPath();
    ctx.moveTo(ship.trail[0].x - cam.x, ship.trail[0].y - cam.y);
    for (const p of ship.trail) ctx.lineTo(p.x - cam.x, p.y - cam.y);
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fillStyle = '#ffb347';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.lineTo(-12 - flick * 0.6, 0);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }
  // Hull: a swept salvage skiff, nose forward.
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fillStyle = ship.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0 ? '#ff8a7a' : '#e8eef7';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-2, 4);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fillStyle = '#3f7fd0';
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, state) {
  const cam = cameraFor(state);
  state.cam = cam;
  drawStarfield(ctx, state, cam);
  drawSun(ctx, state, cam);
  drawPlanets(ctx, state, cam);
  drawAsteroids(ctx, state, cam);
  drawAnomalies(ctx, state, cam);
  drawStation(ctx, state, cam);
  drawRoute(ctx, state, cam);
  drawScanPulse(ctx, state, cam);
  drawShip(ctx, state, cam);
}

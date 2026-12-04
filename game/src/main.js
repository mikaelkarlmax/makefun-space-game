// STARFALL SALVAGE — boot and the one loop. Input is read every frame,
// the world advances in fixed 1/60 s steps, and the renderers paint what
// is there. Screens: title, play (with the dock panel as an overlay) and
// end. ?seed=N fixes the system. ?shot=start|play|discover|end stages
// that scene instead of running the loop and sets window.__shotReady.
import { STEP, createGame, resetGame, stepGame } from './game.js';
import { createInput } from './input.js';
import { drawHud } from './hud.js';
import { drawWorld } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { VIEW_H, VIEW_W } from './config.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function announce(message) {
  status.textContent = message;
}

function paint(state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawWorld(ctx, state);
  drawHud(ctx, state);
}

function runShot(name) {
  const state = stageShot(name, seed);
  let painted = 0;
  function frame() {
    paint(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const state = createGame(seed);
  state.audio = createAudio();
  const input = createInput();
  input.attach(canvas);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (state.screen === 'title' || state.screen === 'play') {
      let guard = 0;
      while (accumulator >= STEP && guard < 8) {
        stepGame(state, input, STEP);
        input.endStep();
        accumulator -= STEP;
        guard += 1;
      }
      if (guard === 8) accumulator = 0;
    } else {
      accumulator = 0;
      input.endStep();
    }
    if (input.hit('start') && state.screen === 'title') state.audio.ensure();
    paint(state);
    if (state.screen === 'end' && state.score > 0) {
      announce(`Run over. Score ${state.score}. Press R to fly again.`);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.audio) state.audio.setThrust(false);
  });

  announce('Starfall Salvage. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

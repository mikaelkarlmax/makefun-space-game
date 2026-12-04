// STARFALL SALVAGE — keyboard and mouse input. Keys are grouped by
// action (thrust, turn, scan, land, dock...) so the game logic asks for
// an action, never a raw key code. Clicks are queued with their world
// position so a click on a planet can set a course.
import { KEYS } from './config.js';

export function createInput() {
  const input = {
    keys: new Set(),
    pressed: new Set(), // edge-triggered: cleared after each step
    clicks: [], // {x, y} in canvas pixels, consumed by the game step
    mouse: { x: 0, y: 0 },
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        if (!e.repeat) input.pressed.add(e.code);
        input.keys.add(e.code);
      });
      window.addEventListener('keyup', (e) => input.keys.delete(e.code));
      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
        input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      });
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        input.clicks.push({
          x: (e.clientX - rect.left) * (canvas.width / rect.width),
          y: (e.clientY - rect.top) * (canvas.height / rect.height),
        });
      });
      window.addEventListener('blur', () => input.keys.clear());
    },
    down(action) {
      return KEYS[action].some((code) => input.keys.has(code));
    },
    hit(action) {
      return KEYS[action].some((code) => input.pressed.has(code));
    },
    endStep() {
      input.pressed.clear();
      input.clicks.length = 0;
    },
  };
  return input;
}

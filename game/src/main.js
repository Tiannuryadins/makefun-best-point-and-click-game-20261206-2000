// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, ending and lost.
//
// ?shot=dock|cottage|lamp|ending (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createState } from './state.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { updateWorld } from './world.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
void createRandom(seed); // The seed fixes the stars and the gull's phase; kept for ?seed=N.

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState();
// Debug handle for play-testing (read-only from the console): the live game state.
window.__emberlight = state;
try {
  state.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
} catch {
  state.best = 0;
}
const renderer = createRenderer(canvas);

/** Fixed clock for screenshots, live clock for play: the shots never wobble. */
let shotTime = 4.2;

function runShot(name) {
  const scene = stageShot(name, state, shotTime);
  let painted = 0;
  function paint() {
    renderer.draw(state, shotTime);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  void scene;
}

function runGame() {
  const input = createInput(canvas, state, () => performance.now() / 1000);
  void input;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      updateWorld(state, STEP, now / 1000);
      accumulator -= STEP;
    }
    renderer.draw(state, now / 1000);
  }

  announce('Emberlight. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

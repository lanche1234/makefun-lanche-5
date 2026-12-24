// Boot and the one loop. A seeded world is grown, the renderer is made, and either a
// screenshot scene is staged (?shot=...) or the evening is played: title, play, pause,
// the island atlas and the festival screen.

import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261224;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const loading = document.getElementById('loading');

const game = createGame(seed);
const renderer = createRenderer(canvas);
window.__game = game;
window.__renderer = renderer;
if (loading !== null) loading.classList.add('hidden');

function announce(message) {
  if (statusEl !== null) statusEl.textContent = message;
}

function runShot() {
  stageShot(shot, game);
  // A viewport change clears the canvas; keep the staged frame painted after it.
  window.addEventListener('resize', () => renderer.draw(game));
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let last = performance.now();
  announce('Kitefall Coast. Press Enter or click to begin.');

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;

    if (game.screen === 'title') {
      if (input.press('Enter') || input.press('Space') || input.press('Pointer')) {
        game.start();
        announce('Playing. Follow the gold chevrons.');
      } else {
        game.updateTitle(dt);
      }
    } else if (game.screen === 'play') {
      if (game.mapOpen) {
        if (input.press('KeyM') || input.press('Escape') || input.press('Pointer')) game.mapOpen = false;
        game.update(dt, {});
      } else if (game.dialogue !== null) {
        const advance = input.press('KeyE') || input.press('Space') || input.press('Enter') || input.press('Pointer');
        game.update(dt, { advance });
      } else if (input.press('KeyM')) {
        game.mapOpen = true;
      } else if (input.press('Escape')) {
        game.screen = 'paused';
        announce('Paused.');
      } else {
        const axis = input.axis();
        game.update(dt, {
          x: axis.x,
          y: axis.y,
          bike: input.press('KeyF'),
          interact: input.press('KeyE'),
        });
      }
    } else if (game.screen === 'paused') {
      if (input.press('Escape') || input.press('Enter') || input.press('Pointer')) {
        game.screen = 'play';
        announce('Playing.');
      }
    } else if (game.screen === 'complete') {
      if (input.press('Enter') || input.press('Space') || input.press('Pointer')) {
        game.closeCompletion();
        announce('The festival is underway.');
      }
    }

    renderer.draw(game);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}

if (shot !== null) runShot();
else runGame();

// Duskline Harbor — boot and the frame loop. Sizes the canvas to the
// window (keeping the 1280×720 stage), advances the day clock a breath
// at a time, updates the fishing, and paints scene then HUD each frame.

import { VIEW } from './config-species.js';
import { S } from './state-day.js';
import { updateGame } from './cast-and-reel.js';
import { drawScene } from './scene-water.js';
import { drawHud } from './hud-panels.js';
import { attachInput } from './input-keys-mouse.js';
import { applyShotScene } from './shot-scenes.js';

const canvas = document.getElementById('harbor');
const ctx = canvas.getContext('2d');

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();
attachInput(canvas);

// Exposed for play-testing and debugging in the console.
window.dusklineHarbor = S;

// Screenshot scenes for the maker's shots; absent in normal play.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShotScene(shot);

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (!S.frozen) {
    S.t += dt;
    updateGame(dt);
  }
  drawScene(ctx);
  drawHud(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

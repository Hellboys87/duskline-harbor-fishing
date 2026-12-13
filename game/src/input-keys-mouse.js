// Duskline Harbor — keyboard and mouse, both first-class: mouse aims and
// holds, Space mirrors the mouse button, 1–4 pick spots, B/L/? open panels,
// arrows nudge the aim. Clicks land on the zones hud-panels registered.

import { VIEW } from './config-species.js';
import { S, buyGear, startNextDay } from './state-day.js';
import { chooseSpot, pressAction, releaseAction } from './cast-and-reel.js';
import { soundCoin } from './sound-tones.js';
import { ANGLER } from './scene-water.js';

function toGameCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function runZone(action) {
  if (action.startsWith('spot:')) chooseSpot(Number(action.slice(5)));
  else if (action.startsWith('buy:')) { if (buyGear(action.slice(4))) soundCoin(); }
  else if (action === 'shop' || action === 'log' || action === 'help') {
    S.overlay = S.overlay === action ? null : action;
  } else if (action === 'continue') pressAction();
  else if (action === 'nextday') startNextDay();
}

export function attachInput(canvas) {
  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(canvas, event);
    // Aim the rod toward the pointer, clamped to a sensible cast arc.
    const ang = Math.atan2(p.y - ANGLER.handY, p.x - ANGLER.handX);
    S.aimAngle = Math.max(-1.15, Math.min(-0.12, ang));
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(canvas, event);
    const hit = [...S.clickZones].reverse().find(
      (z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h,
    );
    if (hit) { runZone(hit.action); return; }
    if (S.overlay) { S.overlay = null; return; }
    S.holding = true;
    pressAction();
  });

  const release = () => {
    if (S.holding) releaseAction();
    S.holding = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (S.phase === 'dayend') { startNextDay(); return; }
      S.holding = true;
      pressAction();
    } else if (key >= '1' && key <= '4') {
      chooseSpot(Number(key) - 1);
    } else if (key === 'b') {
      S.overlay = S.overlay === 'shop' ? null : 'shop';
    } else if (key === 'l') {
      S.overlay = S.overlay === 'log' ? null : 'log';
    } else if (key === 'h' || key === '?') {
      S.overlay = S.overlay === 'help' ? null : 'help';
    } else if (key === 'escape') {
      S.overlay = null;
    } else if (key === 'arrowup') {
      S.aimAngle = Math.max(-1.15, S.aimAngle - 0.06);
    } else if (key === 'arrowdown') {
      S.aimAngle = Math.min(-0.12, S.aimAngle + 0.06);
    } else if (key === 'arrowleft') {
      chooseSpot((S.spotIndex + 3) % 4);
    } else if (key === 'arrowright') {
      chooseSpot((S.spotIndex + 1) % 4);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      release();
    }
  });
}

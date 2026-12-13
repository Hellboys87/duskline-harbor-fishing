// Duskline Harbor — the painted harbor: sky that blends through the day,
// layered hills, a lighthouse, animated water with a sun/moon reflection,
// the pier and angler, per-spot props, bobber, line and fish shadows.
// HUD panels live in hud-panels.js; this file is only the world.

import { SKY, VIEW } from './config-species.js';
import { S, currentPhase, currentSpot } from './state-day.js';
import { drawFish } from './fish-art.js';

const W = VIEW.width, H = VIEW.height, HORIZON = VIEW.horizonY;
export const ANGLER = { x: 238, feetY: 458, handX: 262, handY: 402 };

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixColor(a, b, f) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Palette stops across the day; the sky is always between two of them.
const STOPS = [
  [330, 'dawn'], [510, 'morning'], [730, 'noon'],
  [960, 'afternoon'], [1125, 'dusk'], [1240, 'night'], [1290, 'night'],
];
export function paletteNow() {
  const m = S.minute;
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [m0, p0] = STOPS[i], [m1, p1] = STOPS[i + 1];
    if (m >= m0 && m <= m1) {
      const f = m1 === m0 ? 0 : (m - m0) / (m1 - m0);
      const out = {};
      for (const k of Object.keys(SKY[p0])) out[k] = mixColor(SKY[p0][k], SKY[p1][k], f);
      return out;
    }
  }
  return { ...SKY.night };
}

// Sun arcs left->right by day; the moon takes the same road at night.
export function sunPosition() {
  if (currentPhase() === 'night') return { x: 648, y: 104, isMoon: true };
  const dayFrac = Math.min(1, Math.max(0, (S.minute - 330) / (1185 - 330)));
  const x = 180 + dayFrac * 920;
  const y = HORIZON - 26 - Math.sin(dayFrac * Math.PI) * 190;
  return { x, y, isMoon: currentPhase() === 'night' };
}

function drawSky(ctx, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  const phase = currentPhase();
  if (phase === 'night' || phase === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    let seed = 4242;
    for (let i = 0; i < 90; i++) {
      seed = (seed * 48271) % 2147483647;
      const x = seed % W;
      seed = (seed * 48271) % 2147483647;
      const y = (seed % 210) + 8;
      const tw = 0.5 + 0.5 * Math.sin(S.t * 2 + i);
      ctx.globalAlpha = (phase === 'night' ? 0.9 : 0.35) * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPosition();
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,190,110,0.35)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 160, sun.y - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.isMoon ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sun.isMoon) {
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(sun.x + 13, sun.y - 7, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slow clouds, tinted by the hour.
  ctx.fillStyle = phase === 'night' ? 'rgba(160,180,220,0.10)' : 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + S.t * (4 + i)) % (W + 320)) - 160;
    const cy = 44 + (i % 3) * 42;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function hillPath(ctx, baseY, amp, seedStart) {
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 4);
  let seed = seedStart;
  for (let x = 0; x <= W; x += 80) {
    seed = (seed * 48271) % 2147483647;
    const y = baseY - amp * (0.4 + (seed % 100) / 130);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 4);
  ctx.closePath();
}

function drawHillsAndTown(ctx, pal) {
  ctx.fillStyle = pal.hillFar;
  hillPath(ctx, HORIZON - 46, 74, 12345);
  ctx.fill();
  ctx.fillStyle = pal.hillNear;
  hillPath(ctx, HORIZON - 8, 46, 777);
  ctx.fill();

  // Harbor town silhouettes on the left hill, windows lit after dusk.
  const lit = currentPhase() === 'dusk' || currentPhase() === 'night' || currentPhase() === 'dawn';
  let seed = 99;
  for (let i = 0; i < 14; i++) {
    seed = (seed * 48271) % 2147483647;
    const x = 24 + i * 34 + (seed % 12);
    const hgt = 20 + (seed % 26);
    const y = HORIZON - 34 - (i % 3) * 9;
    ctx.fillStyle = pal.hillNear;
    ctx.fillRect(x, y - hgt, 24, hgt);
    ctx.beginPath();
    ctx.moveTo(x - 3, y - hgt);
    ctx.lineTo(x + 12, y - hgt - 11);
    ctx.lineTo(x + 27, y - hgt);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,205,110,0.95)';
      ctx.fillRect(x + 5, y - hgt + 7, 4, 5);
      ctx.fillRect(x + 14, y - hgt + 15, 4, 5);
    }
  }

  // Lighthouse on the right headland, beam sweeping after dusk.
  const lx = 1152, ly = HORIZON - 62;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly + 62);
  ctx.lineTo(lx - 8, ly);
  ctx.lineTo(lx + 8, ly);
  ctx.lineTo(lx + 13, ly + 62);
  ctx.fill();
  ctx.fillStyle = '#c2493f';
  ctx.fillRect(lx - 10.5, ly + 16, 21, 12);
  ctx.fillRect(lx - 12, ly + 40, 24, 12);
  ctx.fillStyle = '#2c3247';
  ctx.fillRect(lx - 9, ly - 12, 18, 12);
  ctx.beginPath();
  ctx.moveTo(lx - 12, ly - 12);
  ctx.lineTo(lx, ly - 24);
  ctx.lineTo(lx + 12, ly - 12);
  ctx.fill();
  const phase = currentPhase();
  if (phase === 'dusk' || phase === 'night' || phase === 'dawn') {
    const ang = Math.sin(S.t * 0.45) * 0.5 + 2.85;
    const beam = ctx.createLinearGradient(lx, ly - 6, lx + Math.cos(ang) * 420, ly - 6 + Math.sin(ang) * 420);
    beam.addColorStop(0, 'rgba(255,232,160,0.5)');
    beam.addColorStop(1, 'rgba(255,232,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 6);
    ctx.lineTo(lx + Math.cos(ang - 0.09) * 430, ly - 6 + Math.sin(ang - 0.09) * 430);
    ctx.lineTo(lx + Math.cos(ang + 0.09) * 430, ly - 6 + Math.sin(ang + 0.09) * 430);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(lx, ly - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun/moon glitter column.
  const sun = sunPosition();
  let seed = 31337;
  for (let i = 0; i < 130; i++) {
    seed = (seed * 48271) % 2147483647;
    const fy = (seed % 1000) / 1000;
    seed = (seed * 48271) % 2147483647;
    const spread = 26 + fy * 150;
    const x = sun.x + ((seed % 1000) / 1000 - 0.5) * 2 * spread + Math.sin(S.t * 1.6 + i * 1.7) * 7;
    const y = HORIZON + 8 + fy * (H - HORIZON - 30);
    const wdt = 10 + fy * 46;
    ctx.fillStyle = pal.sun;
    ctx.globalAlpha = 0.10 + 0.22 * (0.5 + 0.5 * Math.sin(S.t * 2.4 + i * 2.3));
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes across the whole surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 26 + row * 44;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + S.t * 1.3 + row * 1.9) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // A distant sailboat drifting the horizon.
  const bx = 880 + Math.sin(S.t * 0.05) * 60;
  ctx.fillStyle = 'rgba(24,30,52,0.75)';
  ctx.beginPath();
  ctx.moveTo(bx - 26, HORIZON - 2);
  ctx.lineTo(bx + 30, HORIZON - 2);
  ctx.lineTo(bx + 18, HORIZON + 7);
  ctx.lineTo(bx - 16, HORIZON + 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(245,240,228,0.9)';
  ctx.beginPath();
  ctx.moveTo(bx, HORIZON - 4);
  ctx.lineTo(bx, HORIZON - 46);
  ctx.lineTo(bx + 24, HORIZON - 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bx - 3, HORIZON - 4);
  ctx.lineTo(bx - 3, HORIZON - 36);
  ctx.lineTo(bx - 20, HORIZON - 4);
  ctx.fill();
}

function drawSpotProps(ctx) {
  const spot = currentSpot().id;
  if (spot === 'reeds') {
    for (let i = 0; i < 46; i++) {
      const x = 940 + (i * 37) % 330;
      const baseY = 640 + (i * 53) % 70;
      const hgt = 90 + (i * 29) % 90;
      const sway = Math.sin(S.t * 1.4 + i) * 6;
      ctx.strokeStyle = i % 3 ? '#3f6b3a' : '#57834a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.fillRect(x + sway - 3, baseY - hgt - 16, 7, 22);
      }
    }
  } else if (spot === 'rocks') {
    ctx.fillStyle = '#2e3448';
    for (const [x, y, wdt, hgt] of [[1010, 700, 300, 120], [1130, 660, 220, 110], [930, 712, 190, 80]]) {
      ctx.beginPath();
      ctx.moveTo(x - wdt / 2, y);
      ctx.lineTo(x - wdt * 0.28, y - hgt);
      ctx.lineTo(x + wdt * 0.1, y - hgt * 1.12);
      ctx.lineTo(x + wdt / 2, y);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(1130, 588, 70, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // The namesake lantern on the rocks: post, capped glass, a live flame,
    // and its warm spill pooling on the stone below.
    const lx = 1086, ly = 560;
    ctx.strokeStyle = '#1d2233';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lx, ly + 46); ctx.lineTo(lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly - 12, 2, lx, ly - 12, 84);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 90, ly - 102, 180, 180);
    // Light pooling on the rock face under the lantern.
    ctx.fillStyle = 'rgba(255,196,107,0.20)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 34, 58, 13, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // Glass body, brighter at the flame's heart.
    const glass = ctx.createRadialGradient(lx, ly - 12, 1, lx, ly - 12, 20);
    glass.addColorStop(0, '#fff3c4');
    glass.addColorStop(1, '#f2b04e');
    ctx.fillStyle = glass;
    ctx.fillRect(lx - 10, ly - 26, 20, 26);
    // Flame, leaning and breathing with the night air.
    const flicker = Math.sin(S.t * 9) * 1.6 + Math.sin(S.t * 23) * 0.7;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.ellipse(lx + flicker * 0.4, ly - 13, 3.4, 7 + flicker, flicker * 0.04, 0, Math.PI * 2);
    ctx.fill();
    // Frame: corner bars, a cross brace, base tray and a peaked cap.
    ctx.strokeStyle = '#1d2233';
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 10, ly - 26, 20, 26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 26); ctx.lineTo(lx, ly);
    ctx.moveTo(lx - 10, ly - 13); ctx.lineTo(lx + 10, ly - 13);
    ctx.stroke();
    ctx.fillStyle = '#1d2233';
    ctx.fillRect(lx - 13, ly, 26, 4);
    ctx.beginPath();
    ctx.moveTo(lx - 15, ly - 26);
    ctx.lineTo(lx, ly - 38);
    ctx.lineTo(lx + 15, ly - 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.arc(lx, ly - 41, 3.5, 0, Math.PI * 2); ctx.stroke();
  } else if (spot === 'channel') {
    for (const [x, y, c] of [[640, 392, '#c2493f'], [880, 356, '#3f7d5a'], [1090, 338, '#c2493f']]) {
      const bob = Math.sin(S.t * 1.8 + x) * 3;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + bob);
      ctx.lineTo(x, y - 26 + bob);
      ctx.lineTo(x + 13, y + bob);
      ctx.lineTo(x + 8, y + 10 + bob);
      ctx.lineTo(x - 8, y + 10 + bob);
      ctx.fill();
      ctx.fillStyle = '#f4ecd8';
      ctx.fillRect(x - 10, y - 8 + bob, 20, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 14 + bob, 30 + Math.sin(S.t * 2 + x) * 5, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawPierAndAngler(ctx) {
  // Pier deck from the left edge, posts dropping into the water.
  ctx.fillStyle = '#5d4433';
  ctx.fillRect(0, ANGLER.feetY, 392, 16);
  ctx.fillStyle = '#6f5340';
  for (let x = 4; x < 392; x += 46) ctx.fillRect(x, ANGLER.feetY, 40, 5);
  ctx.fillStyle = '#463325';
  for (const x of [36, 150, 262, 366]) ctx.fillRect(x, ANGLER.feetY + 12, 15, 118);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (const x of [43, 157, 269, 373]) {
    ctx.beginPath();
    ctx.ellipse(x, ANGLER.feetY + 118, 26 + Math.sin(S.t * 2 + x) * 4, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Crates, a bucket, and a coiled rope: a working pier.
  ctx.fillStyle = '#7a5c40';
  ctx.fillRect(58, ANGLER.feetY - 42, 46, 42);
  ctx.fillRect(96, ANGLER.feetY - 30, 36, 30);
  ctx.strokeStyle = '#54402c';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, ANGLER.feetY - 42, 46, 42);
  ctx.beginPath(); ctx.moveTo(58, ANGLER.feetY - 42); ctx.lineTo(104, ANGLER.feetY); ctx.stroke();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath();
  ctx.moveTo(318, ANGLER.feetY - 30);
  ctx.lineTo(352, ANGLER.feetY - 30);
  ctx.lineTo(347, ANGLER.feetY);
  ctx.lineTo(323, ANGLER.feetY);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(160, ANGLER.feetY - 4, 24, 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  // The angler: oilskin coat, hat, boots — a harbor silhouette with colour.
  const ax = ANGLER.x, fy = ANGLER.feetY;
  const lean = S.phase === 'reeling' ? -7 : S.phase === 'charging' ? 4 : 0;
  ctx.strokeStyle = '#2c3247';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, fy - 52); ctx.lineTo(ax - 12, fy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, fy - 52); ctx.lineTo(ax + 18, fy - 2); ctx.stroke();
  ctx.fillStyle = '#1d2233';
  ctx.fillRect(ax - 20, fy - 7, 18, 7);
  ctx.fillRect(ax + 12, fy - 7, 18, 7);
  // Coat.
  ctx.fillStyle = '#d98a2b';
  ctx.beginPath();
  ctx.moveTo(ax - 17 + lean, fy - 108);
  ctx.quadraticCurveTo(ax + 2 + lean, fy - 118, ax + 19 + lean, fy - 106);
  ctx.lineTo(ax + 15, fy - 46);
  ctx.lineTo(ax - 14, fy - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b56f1d';
  ctx.fillRect(ax - 14, fy - 62, 29, 7);
  // Head and sou'wester hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(ax + 3 + lean, fy - 122, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8c4a2f';
  ctx.beginPath();
  ctx.ellipse(ax + 3 + lean, fy - 132, 21, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax + 3 + lean, fy - 134, 12, Math.PI, 0);
  ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c97a24';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ax + 12 + lean, fy - 100);
  ctx.lineTo(ANGLER.handX, ANGLER.handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + 10 + lean, fy - 92);
  ctx.lineTo(ANGLER.handX - 16, ANGLER.handY + 14);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(ANGLER.handX, ANGLER.handY, 6, 0, Math.PI * 2);
  ctx.fill();
}

export function rodBend() {
  if (S.phase === 'reeling' && S.reel) return Math.min(1, S.reel.tension / 100);
  if (S.phase === 'charging') return S.power / 160;
  if (S.phase === 'bite') return 0.45;
  return 0.08;
}

export function rodTipPosition() {
  const len = 235;
  const bend = rodBend();
  const ang = S.aimAngle + bend * 0.38;
  return {
    x: ANGLER.handX + Math.cos(ang) * len,
    y: ANGLER.handY + Math.sin(ang) * len + bend * 34,
  };
}

function drawRodAndLine(ctx) {
  const tip = rodTipPosition();
  const bend = rodBend();
  const midX = ANGLER.handX + Math.cos(S.aimAngle) * 130;
  const midY = ANGLER.handY + Math.sin(S.aimAngle) * 130 + bend * 16;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX - 22, ANGLER.handY + 18);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo((midX + tip.x) / 2, (midY + tip.y) / 2, tip.x, tip.y);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#2c3247';
  ctx.beginPath();
  ctx.arc(ANGLER.handX + 6, ANGLER.handY + 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9ccd6';
  ctx.beginPath();
  ctx.arc(ANGLER.handX + 6, ANGLER.handY + 14, 4, 0, Math.PI * 2);
  ctx.fill();

  // The line itself, to whatever is on the end of it.
  let end = null, sag = 26;
  if (S.phase === 'casting' && S.lure) { end = S.lure; sag = 8; }
  else if ((S.phase === 'waiting' || S.phase === 'bite') && S.bobber) { end = S.bobber; sag = 34; }
  else if (S.phase === 'reeling' && S.reel && S.hooked) {
    // Tie the line to the fish's mouth: nose offset, flipped and rotated
    // exactly as drawHookedFish paints it.
    const size = 74 + S.hooked.kg * 9;
    const nose = (size * S.hooked.species.length) / 2;
    const ang = -0.5 + Math.sin(S.t * 7) * 0.35 * (0.4 + S.reel.thrash);
    end = {
      x: S.reel.fishX - Math.cos(ang) * nose,
      y: S.reel.fishY - Math.sin(ang) * nose,
    };
    sag = Math.max(0, 14 - S.reel.tension * 0.16);
  } else if (S.phase === 'aim' || S.phase === 'charging') {
    end = { x: tip.x + 6, y: tip.y + 44 + Math.sin(S.t * 2) * 3 };
    sag = 2;
  }
  if (end) {
    const vib = S.phase === 'reeling' && S.reel ? Math.sin(S.t * 46) * S.reel.tension * 0.02 : 0;
    ctx.strokeStyle = 'rgba(245,248,255,0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag + vib, end.x, end.y);
    ctx.stroke();
  }
  if (S.phase === 'casting' && S.lure) {
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath();
    ctx.arc(S.lure.x, S.lure.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c2493f';
    ctx.beginPath();
    ctx.arc(S.lure.x, S.lure.y - 3, 5, Math.PI, 0);
    ctx.fill();
  }
}

function drawBobberAndShadows(ctx) {
  for (const sh of S.shadows) {
    drawFish(ctx, sh.species, sh.x, sh.y, sh.size, sh.dir > 0 ? 0.04 : Math.PI - 0.04, {
      silhouette: true, wiggle: Math.sin(S.t * 5 + sh.phase), alpha: 0.75,
    });
  }
  if (S.bobber && (S.phase === 'waiting' || S.phase === 'bite')) {
    const b = S.bobber;
    const bobY = b.y + Math.sin(S.t * 2.6) * 2.4 + b.dip * 13;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 16 + i * 15 + Math.sin(S.t * 2.2 - i) * 3 + b.dip * 26;
      ctx.globalAlpha = 0.55 - i * 0.15;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 5, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(b.x - 1.5, bobY - 20, 3, 12);
    if (S.phase === 'bite') {
      const pop = 1 + Math.sin(S.t * 14) * 0.12;
      ctx.save();
      ctx.translate(b.x, bobY - 58);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#7a4a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a2e12';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
  }
}

function drawRipples(ctx) {
  for (const r of S.splash) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.6, r.r * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHookedFish(ctx) {
  if (S.phase !== 'reeling' || !S.reel || !S.hooked) return;
  const r = S.reel;
  const size = 74 + S.hooked.kg * 9;
  const angle = -0.5 + Math.sin(S.t * 7) * 0.35 * (0.4 + r.thrash);
  // Spray where the fish breaks the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const d = 26 + ((i * 37) % 40) * (0.5 + r.thrash);
    ctx.beginPath();
    ctx.arc(r.fishX + Math.cos(a) * d, r.fishY + 26 + Math.sin(a) * d * 0.45, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFish(ctx, S.hooked.species, r.fishX, r.fishY, size, angle, {
    flip: true, wiggle: Math.sin(S.t * 11) * (0.5 + r.thrash),
  });
}

export function drawScene(ctx) {
  const pal = paletteNow();
  drawSky(ctx, pal);
  drawHillsAndTown(ctx, pal);
  drawWater(ctx, pal);
  drawSpotProps(ctx);
  drawBobberAndShadows(ctx);
  drawHookedFish(ctx);
  drawRipples(ctx);
  drawPierAndAngler(ctx);
  drawRodAndLine(ctx);
  // Vignette to seat the scene.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,10,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

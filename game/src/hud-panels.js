// Duskline Harbor — every panel and meter: the top bar (day, clock, coins,
// catch count, the day's worth), spot tabs, cast-power and line-tension
// meters, the always-visible mini day-log, catch card, shop, full log,
// help and the end-of-day summary. Text is big on purpose: it must read
// at a glance, and the interface stays out of the water.

import { GEAR, PHASE_LABEL, SPOTS, VIEW } from './config-species.js';
import { S, clockLabel, currentPhase, currentSpot, gearOf, nextTier } from './state-day.js';
import { drawFish, rarityStars } from './fish-art.js';

const W = VIEW.width, H = VIEW.height;
const INK = '#f6efdd';
const DIM = '#cbbfa5';
const GOLD = '#ffd23e';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16,20,38,${alpha})`;
  ctx.strokeStyle = 'rgba(255,210,110,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function zone(x, y, w, h, action) { S.clickZones.push({ x, y, w, h, action }); }

function pill(ctx, x, y, label, value, accent) {
  const w = 168;
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 44, 10);
  ctx.fill();
  text(ctx, label, x + 12, y + 13, 13, DIM, 'left', 800);
  text(ctx, value, x + 12, y + 32, 22, accent, 'left', 900);
  return w;
}

function drawTopBar(ctx) {
  ctx.fillStyle = 'rgba(13,17,34,0.88)';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = 'rgba(255,210,110,0.5)';
  ctx.fillRect(0, 66, W, 2);
  text(ctx, 'DUSKLINE HARBOR', 22, 24, 27, GOLD, 'left', 900);
  text(ctx, 'a golden-hour fishing day', 23, 50, 14, DIM, 'left', 600);
  text(ctx, `Day ${S.day} · ${clockLabel()} · ${PHASE_LABEL[currentPhase()]}`, 392, 24, 23, INK, 'left', 800);
  text(ctx, `Spot: ${currentSpot().name} (${currentSpot().depthLabel} water)`, 392, 50, 15, DIM, 'left', 600);
  pill(ctx, 742, 11, 'COINS', `${S.coins}`, GOLD);
  pill(ctx, 920, 11, 'CAUGHT TODAY', `${S.dayCatches} fish`, '#9fe8b0');
  pill(ctx, 1098, 11, "DAY'S WORTH", `${S.dayCoins} coins`, '#ffb37a');
}

function drawSpotTabs(ctx) {
  const y = H - 56;
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 196;
    const active = i === S.spotIndex;
    ctx.fillStyle = active ? 'rgba(217,138,43,0.95)' : 'rgba(16,20,38,0.82)';
    ctx.strokeStyle = active ? GOLD : 'rgba(255,210,110,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 186, 42, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, y + 21, 17, active ? '#241708' : INK, 'center', 900);
    zone(x, y, 186, 42, `spot:${i}`);
  });
  // Shop / log / help buttons, bottom right.
  const buttons = [['B  Gear Shop', 'shop'], ['L  Catch Log', 'log'], ['?  Help', 'help']];
  buttons.forEach(([label, action], i) => {
    const x = 830 + i * 148;
    ctx.fillStyle = S.overlay === action ? 'rgba(217,138,43,0.95)' : 'rgba(16,20,38,0.82)';
    ctx.strokeStyle = 'rgba(255,210,110,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 138, 42, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x + 69, y + 21, 16, S.overlay === action ? '#241708' : INK, 'center', 900);
    zone(x, y, 138, 42, action);
  });
}

function drawMessage(ctx) {
  if (S.t > S.messageUntil && S.phase !== 'aim') return;
  const msg = S.t <= S.messageUntil ? S.message
    : 'Hold mouse / Space to charge the cast — release to throw. 1–4 change spot.';
  ctx.font = '800 21px system-ui, sans-serif';
  const w = Math.min(880, ctx.measureText(msg).width + 44);
  panel(ctx, (W - w) / 2, H - 112, w, 44, 0.78);
  text(ctx, msg, W / 2, H - 90, 21, INK, 'center', 800);
}

function drawPowerMeter(ctx) {
  if (S.overlay) return;
  if (S.phase !== 'charging' && S.phase !== 'aim') return;
  const x = 430, y = 548, w = 430, h = 26;
  if (S.phase === 'aim') {
    text(ctx, 'CAST POWER — hold to charge', x + w / 2, y + 12, 15, 'rgba(246,239,221,0.75)', 'center', 800);
    return;
  }
  panel(ctx, x - 14, y - 40, w + 28, 86, 0.8);
  text(ctx, `CAST POWER ${Math.round(S.power)}% — release to throw`, x + w / 2, y - 20, 19, GOLD, 'center', 900);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b96a');
  grad.addColorStop(0.55, '#ffd23e');
  grad.addColorStop(1, '#e0523d');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, (w * S.power) / 100, h, 8); ctx.fill();
  text(ctx, 'near · perch', x + 52, y + h + 14, 14, DIM, 'center', 700);
  text(ctx, 'mid-water', x + w / 2, y + h + 14, 14, DIM, 'center', 700);
  text(ctx, 'far · channel fish', x + w - 66, y + h + 14, 14, DIM, 'center', 700);
  // Landing ring preview where this power would drop the bobber.
  const dist = Math.min(1, (S.power / 100) * gearOf('rod').reach);
  const lx = 515 + dist * 655, ly = 628 - dist * 272;
  ctx.strokeStyle = 'rgba(255,210,62,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 30, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTensionMeter(ctx) {
  if (S.phase !== 'reeling' || !S.reel || !S.hooked) return;
  const r = S.reel;
  const limit = gearOf('line').tensionLimit;
  const x = 330, y = 124, w = 620, h = 30;
  panel(ctx, x - 18, y - 46, w + 36, 128, 0.85);
  const surgeLabel = r.surge === 'surge' ? 'SURGE — EASE OFF!' : r.surge === 'warning' ? 'It is about to run…' : 'Reel it in — hold!';
  const surgeColor = r.surge === 'surge' ? '#ff6b57' : r.surge === 'warning' ? GOLD : '#9fe8b0';
  text(ctx, `${S.hooked.species.name} on the line!`, x, y - 26, 24, INK, 'left', 900);
  text(ctx, surgeLabel, x + w, y - 26, 24, surgeColor, 'right', 900);
  // Tension bar: green safe, amber straining, red past the line's limit.
  const scale = 125;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  const zones = [[0, limit * 0.62, '#57b96a'], [limit * 0.62, limit, '#ffd23e'], [limit, scale, '#e0523d']];
  for (const [a, b, c] of zones) {
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + (w * a) / scale, y, (w * (b - a)) / scale, h);
  }
  ctx.globalAlpha = 1;
  const fill = Math.min(1, r.tension / scale);
  ctx.fillStyle = r.tension >= limit ? '#ff4030' : r.tension > limit * 0.62 ? '#ffb02e' : '#57d977';
  ctx.beginPath(); ctx.roundRect(x, y, w * fill, h, 8); ctx.fill();
  // Bright cap on the fill's leading edge, so the gap to the snap mark
  // reads at a glance even mid-surge.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(x + w * fill - 2, y + 3, 4, h - 6);
  // Limit marker.
  const lx = x + (w * limit) / scale;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(lx - 2, y - 6, 4, h + 12);
  text(ctx, `LINE TENSION · ${gearOf('line').name} snaps past the white mark`, x, y + h + 18, 15, DIM, 'left', 800);
  // Headroom in numbers, escalating to a flashing strain warning once the
  // line is past its limit and the snap clock is running.
  if (r.tension >= limit) {
    if (Math.sin(S.t * 16) > -0.35) {
      text(ctx, 'STRAINING — EASE OFF!', x + w, y + h + 18, 16, '#ff6b57', 'right', 900);
    }
  } else if (r.tension > limit * 0.82) {
    text(ctx, `tension ${Math.round(r.tension)} / ${limit} — near the snap point`,
      x + w, y + h + 18, 15, '#ffb02e', 'right', 900);
  } else {
    text(ctx, `tension ${Math.round(r.tension)} / ${limit}`, x + w, y + h + 18, 15, DIM, 'right', 800);
  }
  // Progress: fish to pier, label on a dark backing so it stays readable
  // wherever the blue fill happens to end.
  const py = y + h + 34;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, py, w, 16, 7); ctx.fill();
  ctx.fillStyle = '#6fc3e8';
  ctx.beginPath(); ctx.roundRect(x, py, (w * r.progress) / 100, 16, 7); ctx.fill();
  const progressLabel = `fish to pier ${Math.round(r.progress)}%`;
  ctx.font = '800 15px system-ui, "Segoe UI", sans-serif';
  const labelW = ctx.measureText(progressLabel).width + 18;
  ctx.fillStyle = 'rgba(13,17,34,0.72)';
  ctx.beginPath(); ctx.roundRect(x + w - labelW, py - 3, labelW, 22, 8); ctx.fill();
  text(ctx, progressLabel, x + w - 9, py + 8, 15, '#bfe6f7', 'right', 800);
}

function drawMiniLog(ctx) {
  const x = 1002, y = 84, w = 262;
  const rows = Math.max(1, Math.min(4, S.log.length));
  const h = 64 + rows * 34;
  panel(ctx, x, y, w, h, 0.8);
  text(ctx, 'CATCH LOG', x + 16, y + 22, 16, GOLD, 'left', 900);
  text(ctx, `${S.dayCatches} fish · ${S.dayCoins}c`, x + w - 14, y + 22, 15, '#9fe8b0', 'right', 900);
  ctx.fillStyle = 'rgba(255,210,110,0.4)';
  ctx.fillRect(x + 14, y + 36, w - 28, 2);
  if (S.log.length === 0) {
    text(ctx, 'Nothing yet — first cast!', x + 16, y + 62, 16, DIM, 'left', 700);
    return;
  }
  S.log.slice(0, 4).forEach((entry, i) => {
    const ry = y + 62 + i * 34;
    // Scale long species down so tail fins stay inside the panel.
    const iconSize = Math.min(34, 44 / entry.species.length);
    drawFish(ctx, entry.species, x + 37, ry, iconSize, 0, {});
    text(ctx, entry.species.name, x + 68, ry - 7, 15.5, INK, 'left', 800);
    text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.clock}`, x + 68, ry + 11, 13, DIM, 'left', 600);
    text(ctx, `+${entry.coins}c`, x + w - 14, ry, 17, GOLD, 'right', 900);
  });
}

function drawCatchCard(ctx) {
  if (S.phase !== 'caught' || !S.lastCatch) return;
  const c = S.lastCatch;
  const x = 340, y = 150, w = 600, h = 380;
  panel(ctx, x, y, w, h, 0.93);
  text(ctx, 'CAUGHT!', x + w / 2, y + 42, 40, GOLD, 'center', 900);
  // Watery backdrop disc behind the fish.
  const disc = ctx.createRadialGradient(x + w / 2, y + 168, 10, x + w / 2, y + 168, 190);
  disc.addColorStop(0, 'rgba(111,195,232,0.5)');
  disc.addColorStop(1, 'rgba(111,195,232,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 168, 230, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFish(ctx, c.species, x + w / 2, y + 168, 240, -0.06, { wiggle: Math.sin(S.t * 6) * 0.5 });
  text(ctx, c.species.name, x + w / 2, y + 272, 34, INK, 'center', 900);
  text(ctx, rarityStars(c.species.rarity), x + w / 2, y + 302, 24, GOLD, 'center', 900);
  text(ctx, `${c.kg.toFixed(1)} kg · worth ${c.coins} coins · ${c.spotName} at ${c.clock}`,
    x + w / 2, y + 334, 20, DIM, 'center', 700);
  text(ctx, `Today: ${S.dayCatches} fish · ${S.dayCoins} coins · purse ${S.coins}`,
    x + w / 2, y + 362, 18, '#9fe8b0', 'center', 800);
  zone(x, y, w, h, 'continue');
}

function drawShop(ctx) {
  if (S.overlay !== 'shop') return;
  const x = 150, y = 104, w = 980, h = 500;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'HARBOR GEAR SHOP', x + 34, y + 44, 34, GOLD, 'left', 900);
  text(ctx, `Purse: ${S.coins} coins · Today: ${S.dayCatches} fish worth ${S.dayCoins} coins`,
    x + w - 34, y + 44, 20, '#9fe8b0', 'right', 900);
  text(ctx, 'Better gear changes the fishing: rods cast further, line survives surges, bait draws rare fish.',
    x + 34, y + 78, 17, DIM, 'left', 600);
  const kinds = ['rod', 'line', 'bait'];
  kinds.forEach((kind, i) => {
    const cx = x + 34 + i * 316, cw = 292, cy = y + 108;
    const cur = gearOf(kind);
    const next = nextTier(kind);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = 'rgba(255,210,110,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, 300, 14);
    ctx.fill();
    ctx.stroke();
    text(ctx, GEAR[kind].label.toUpperCase(), cx + 20, cy + 34, 20, GOLD, 'left', 900);
    text(ctx, cur.name, cx + 20, cy + 68, 24, INK, 'left', 900);
    // Tier and note on separate lines: joined, the longest notes ran past
    // the card's right edge.
    text(ctx, `Tier ${S.gearTier[kind] + 1} of 3`, cx + 20, cy + 94, 14, GOLD, 'left', 900);
    text(ctx, cur.note, cx + 20, cy + 114, 15, DIM, 'left', 600);
    const stat = kind === 'rod' ? `Cast reach ${Math.round(cur.reach * 100)}%`
      : kind === 'line' ? `Tension limit ${cur.tensionLimit}` : `Bite rate ×${cur.biteRate}`;
    text(ctx, stat, cx + 20, cy + 140, 18, '#bfe6f7', 'left', 800);
    if (next) {
      text(ctx, 'UPGRADE', cx + 20, cy + 176, 15, DIM, 'left', 900);
      text(ctx, next.name, cx + 20, cy + 204, 21, INK, 'left', 900);
      text(ctx, next.note, cx + 20, cy + 230, 15, DIM, 'left', 600);
      const afford = S.coins >= next.price;
      ctx.fillStyle = afford ? '#d98a2b' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.roundRect(cx + 20, cy + 246, cw - 40, 42, 10);
      ctx.fill();
      text(ctx, `Buy for ${next.price} coins`, cx + cw / 2, cy + 267, 19,
        afford ? '#241708' : DIM, 'center', 900);
      zone(cx + 20, cy + 246, cw - 40, 42, `buy:${kind}`);
    } else {
      text(ctx, 'Best in the harbor ✓', cx + 20, cy + 196, 20, '#9fe8b0', 'left', 900);
    }
  });
  text(ctx, 'Press B or click Gear Shop to close · Earn coins by landing fish, spend them here between casts.',
    x + w / 2, y + h - 30, 16, DIM, 'center', 700);
}

function drawFullLog(ctx) {
  if (S.overlay !== 'log') return;
  const x = 290, y = 96, w = 700, h = 520;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, `CATCH LOG — DAY ${S.day}`, x + 34, y + 42, 30, GOLD, 'left', 900);
  text(ctx, `${S.dayCatches} fish · ${S.dayCoins} coins`, x + w - 34, y + 42, 21, '#9fe8b0', 'right', 900);
  if (S.log.length === 0) {
    text(ctx, 'No fish yet today. The harbor is waiting.', x + w / 2, y + 140, 21, DIM, 'center', 700);
  }
  S.log.slice(0, 9).forEach((entry, i) => {
    const ry = y + 96 + i * 44;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x + 20, ry - 20, w - 40, 40);
    }
    // Same containment as the mini log: long species scale down.
    drawFish(ctx, entry.species, x + 68, ry, Math.min(44, 58 / entry.species.length), 0, {});
    text(ctx, entry.species.name, x + 112, ry, 20, INK, 'left', 800);
    text(ctx, rarityStars(entry.species.rarity), x + 330, ry, 16, GOLD, 'left', 900);
    text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.clock}`, x + 448, ry, 18, DIM, 'left', 700);
    text(ctx, `+${entry.coins}c`, x + w - 34, ry, 20, GOLD, 'right', 900);
  });
  text(ctx, 'Press L to close', x + w / 2, y + h - 28, 16, DIM, 'center', 700);
}

function drawHelp(ctx) {
  if (S.overlay !== 'help') return;
  const x = 240, y = 96, w = 800, h = 520;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'HOW TO FISH DUSKLINE HARBOR', x + w / 2, y + 42, 28, GOLD, 'center', 900);
  const lines = [
    ['1–4 / click tabs', 'Choose a spot — species change by spot and hour'],
    ['Hold mouse / Space', 'Charge the cast; the ring shows where it lands'],
    ['Release', 'Throw. Far casts reach deep, rare fish'],
    ['Watch the bobber', 'Small dip = nibble. Big dip + ! = strike now!'],
    ['Press on the bite', 'Set the hook before the window closes'],
    ['Hold to reel', 'Tension climbs; green is safe, past white snaps'],
    ['SURGE warning', 'Ease off! Reeling through a surge breaks line'],
    ['B / L', 'Gear shop and catch log — spend the day\'s worth'],
    ['Each cast', 'Burns ~55 minutes of light, dawn to lantern night'],
  ];
  lines.forEach(([k, v], i) => {
    const ry = y + 96 + i * 42;
    text(ctx, k, x + 44, ry, 19, GOLD, 'left', 900);
    text(ctx, v, x + 320, ry, 19, INK, 'left', 600);
  });
  text(ctx, 'Press ? or H to close', x + w / 2, y + h - 28, 16, DIM, 'center', 700);
}

function drawDayEnd(ctx) {
  if (S.phase !== 'dayend') return;
  const x = 330, y = 140, w = 620, h = 420;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, `DAY ${S.day} — THE DAY'S WORTH`, x + w / 2, y + 48, 32, GOLD, 'center', 900);
  const best = S.log.reduce((a, e) => (e.kg > (a?.kg ?? 0) ? e : a), null);
  if (best) drawFish(ctx, best.species, x + w / 2, y + 140, 200, -0.05, { wiggle: 0.4 });
  const rows = [
    ['Fish caught', `${S.dayCatches}`],
    ['Coins earned today', `${S.dayCoins}`],
    ['Best fish', best ? `${best.species.name} · ${best.kg.toFixed(1)} kg` : '—'],
    ['Purse for the shop', `${S.coins} coins`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 222 + i * 38;
    text(ctx, k, x + 70, ry, 20, DIM, 'left', 700);
    text(ctx, v, x + w - 70, ry, 22, INK, 'right', 900);
  });
  ctx.fillStyle = '#d98a2b';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 170, y + h - 66, 340, 48, 12);
  ctx.fill();
  text(ctx, `Start day ${S.day + 1} at dawn`, x + w / 2, y + h - 42, 21, '#241708', 'center', 900);
  zone(x + w / 2 - 170, y + h - 66, 340, 48, 'nextday');
}

export function drawHud(ctx) {
  S.clickZones = [];
  if (!S.overlay) drawMiniLog(ctx);
  drawTensionMeter(ctx);
  drawPowerMeter(ctx);
  drawCatchCard(ctx);
  drawShop(ctx);
  drawFullLog(ctx);
  drawHelp(ctx);
  drawDayEnd(ctx);
  drawTopBar(ctx);
  drawSpotTabs(ctx);
  if (!S.overlay && S.phase !== 'caught' && S.phase !== 'dayend') drawMessage(ctx);
}

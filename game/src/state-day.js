// Duskline Harbor — one mutable day-state object the whole game shares,
// plus the bookkeeping around it: the clock, the catch log, the day's
// earnings, and buying gear. Rendering and the cast/reel fight read and
// write this state; nothing here draws.

import { DAY, GEAR, SPOTS, timePhaseOf } from './config-species.js';

// Deterministic little RNG so screenshot scenes (?shot=) render the same
// harbor every time, while normal play seeds from the clock.
let rngState = (Date.now() % 2147483646) + 1;
export function seedRandom(seed) { rngState = seed % 2147483646 + 1; }
export function random() {
  rngState = (rngState * 48271) % 2147483647;
  return (rngState - 1) / 2147483646;
}
export function randomBetween(low, high) { return low + random() * (high - low); }
export function pickWeighted(entries) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = random() * total;
  for (const e of entries) { roll -= e.weight; if (roll <= 0) return e.value; }
  return entries[entries.length - 1].value;
}

export const S = {
  t: 0,                 // seconds since boot (frozen in shot scenes)
  frozen: false,
  phase: 'aim',         // aim | charging | casting | waiting | bite | reeling | caught | dayend
  overlay: null,        // null | 'log' | 'shop' | 'help'
  day: 1,
  minute: DAY.startMinute + 40,
  spotIndex: 0,
  coins: 120,
  gearTier: { rod: 0, line: 0, bait: 0 },
  log: [],              // { species, kg, coins, spotName, clock }
  dayCoins: 0,
  dayCatches: 0,
  bestKg: 0,
  message: 'Hold to charge a cast, release to throw.',
  messageUntil: 0,
  aimAngle: -0.62,      // rod aim, radians (mouse or arrow keys)
  power: 0,             // cast charge 0..100
  powerDir: 1,
  lure: null,           // { x, y, vx, vy, targetX, targetY } while flying
  bobber: null,         // { x, y, dip } once landed
  castDistance: 0,      // 0 near .. 1 far, from power and rod reach
  waitTimer: 0,
  nibbleAt: 0,
  biteWindow: 0,
  shadows: [],          // fish silhouettes circling the bobber
  hooked: null,         // { species, kg, coins } during the fight
  reel: null,           // { progress, tension, surge, surgeTimer, fishX, fishY, thrash }
  lastCatch: null,
  splash: [],           // { x, y, r, alpha } ripple rings
  clickZones: [],       // rebuilt by hud-panels each frame: { x,y,w,h,action }
  holding: false,
};

export function currentSpot() { return SPOTS[S.spotIndex]; }
export function currentPhase() { return timePhaseOf(S.minute); }
export function gearOf(kind) { return GEAR[kind].tiers[S.gearTier[kind]]; }

export function clockLabel(minute = S.minute) {
  const h = Math.floor(minute / 60), m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function say(text, seconds = 3.2) {
  S.message = text;
  S.messageUntil = S.t + seconds;
}

// A cast costs light: the clock jumps, and past the end the day closes.
export function spendCastTime() {
  S.minute += DAY.minutesPerCast;
  if (S.minute >= DAY.endMinute) {
    S.minute = DAY.endMinute;
    return true; // that was the last cast of the day
  }
  return false;
}

export function recordCatch(species, kg, coins) {
  const entry = {
    species, kg, coins,
    spotName: currentSpot().name,
    clock: clockLabel(),
  };
  S.log.unshift(entry);
  S.dayCoins += coins;
  S.dayCatches += 1;
  S.coins += coins;
  if (kg > S.bestKg) S.bestKg = kg;
  S.lastCatch = entry;
  return entry;
}

export function nextTier(kind) {
  const tiers = GEAR[kind].tiers;
  const next = S.gearTier[kind] + 1;
  return next < tiers.length ? tiers[next] : null;
}

export function buyGear(kind) {
  const next = nextTier(kind);
  if (!next) { say(`Your ${GEAR[kind].label.toLowerCase()} is already the best in the harbor.`); return false; }
  if (S.coins < next.price) {
    say(`Need ${next.price} coins for the ${next.name} — you have ${S.coins}.`);
    return false;
  }
  S.coins -= next.price;
  S.gearTier[kind] += 1;
  say(`${next.name} bought. ${next.note}.`, 4);
  return true;
}

export function startNextDay() {
  S.day += 1;
  S.minute = DAY.startMinute + 40;
  S.dayCoins = 0;
  S.dayCatches = 0;
  S.log = [];
  S.phase = 'aim';
  S.overlay = null;
  S.bobber = null;
  S.hooked = null;
  S.reel = null;
  say(`Day ${S.day} on the harbor. The light is fresh — cast away.`, 4);
}

export function addRipple(x, y, strength = 1) {
  S.splash.push({ x, y, r: 4, alpha: 0.75, strength });
}

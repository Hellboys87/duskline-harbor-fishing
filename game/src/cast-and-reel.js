// Duskline Harbor — the fishing itself: charging and throwing the cast,
// reading nibbles and the bite, hooking, and the reel fight where the fish
// surges and you must ease off or the line snaps. Species are chosen by
// spot, time of day, cast distance and bait — where and when you fish is
// the strategy; the fight is reading, not mashing.

import { SPECIES } from './config-species.js';
import {
  S, addRipple, currentPhase, currentSpot, gearOf, pickWeighted,
  random, randomBetween, recordCatch, say, spendCastTime,
} from './state-day.js';
import {
  soundBite, soundCatch, soundHook, soundNibble, soundSnap, soundSplash, soundCast,
} from './sound-tones.js';

export function chooseSpot(index) {
  if (S.phase !== 'aim') { say('Finish this cast first, then move spots.'); return; }
  S.spotIndex = index;
  const spot = currentSpot();
  say(`${spot.name} — ${spot.blurb}`, 3.6);
}

function speciesWeights() {
  const spot = currentSpot().id;
  const phase = currentPhase();
  const bait = gearOf('bait');
  return SPECIES.map((sp) => {
    let w = (sp.spots[spot] ?? 0.4) * (sp.times[phase] ?? 0.4);
    // Deep fish want a far cast; minnows hug the pier.
    if (sp.rarity >= 3) w *= 0.25 + S.castDistance * 1.5;
    if (sp.rarity === 1) w *= 1.5 - S.castDistance * 0.8;
    if (spot === 'channel' && S.castDistance < 0.42 && sp.rarity >= 3) w *= 0.15;
    if (sp.rarity >= 4) w *= bait.rareBoost;
    return { value: sp, weight: Math.max(0.001, w) };
  });
}

function rollFish() {
  const species = pickWeighted(speciesWeights());
  const skew = Math.pow(random(), 1.6); // most fish modest, a few whoppers
  const kg = species.kg[0] + skew * (species.kg[1] - species.kg[0]);
  const coins = Math.max(4, Math.round(kg * species.coinsPerKg));
  return { species, kg: Math.round(kg * 10) / 10, coins };
}

function spawnShadows() {
  S.shadows = [];
  for (let i = 0; i < 3; i++) {
    const sp = pickWeighted(speciesWeights());
    S.shadows.push({
      species: sp,
      x: S.bobber.x + randomBetween(-190, 190),
      y: S.bobber.y + randomBetween(46, 120),
      dir: random() > 0.5 ? 1 : -1,
      speed: randomBetween(14, 30),
      size: 44 + sp.length * 26,
      phase: randomBetween(0, 6),
    });
  }
}

export function pressAction() {
  if (S.overlay) return;
  if (S.phase === 'aim') {
    S.phase = 'charging';
    S.power = 0;
    S.powerDir = 1;
  } else if (S.phase === 'waiting') {
    // Striking at shadows: the fish scatter and the cast is wasted.
    say('Too soon — you lifted the bait away from them.');
    endCast('aim');
  } else if (S.phase === 'bite') {
    hookFish();
  } else if (S.phase === 'caught') {
    dismissCatch();
  } else if (S.phase === 'dayend') {
    // Handled by input (button / Enter) so a stray click never skips a day.
  }
}

export function releaseAction() {
  if (S.phase === 'charging') throwCast();
}

function throwCast() {
  const reach = gearOf('rod').reach;
  S.castDistance = Math.min(1, (S.power / 100) * reach);
  const targetX = 515 + S.castDistance * 655;
  const targetY = 628 - S.castDistance * 272;
  S.lure = {
    x: 470, y: 300, t: 0, flight: 0.8,
    fromX: 470, fromY: 300, targetX, targetY,
  };
  S.phase = 'casting';
  S.lastCastOfDay = spendCastTime();
  soundCast();
  const zone = S.castDistance < 0.34 ? 'short, by the pier' : S.castDistance < 0.68 ? 'mid-water' : 'far out';
  say(`Cast ${zone} at ${currentSpot().name}. Watch the bobber…`, 2.6);
}

function landCast() {
  S.bobber = { x: S.lure.targetX, y: S.lure.targetY, dip: 0 };
  S.lure = null;
  S.phase = 'waiting';
  const bait = gearOf('bait');
  const pace = bait.biteRate * currentSpot().biteSpeed;
  S.waitTimer = randomBetween(2.4, 6.8) / pace;
  S.nibbleAt = S.waitTimer * randomBetween(0.35, 0.7);
  S.pendingFish = rollFish();
  spawnShadows();
  addRipple(S.bobber.x, S.bobber.y + 6, 1.4);
  soundSplash();
  if (currentSpot().id === 'channel' && S.castDistance < 0.42) {
    say('Short of the channel — the big fish hold further out. A stronger rod helps.', 3.6);
  }
}

function hookFish() {
  S.hooked = S.pendingFish;
  S.phase = 'reeling';
  S.reel = {
    progress: 14,
    tension: 26,
    surge: 'calm',           // calm | warning | surge
    surgeTimer: randomBetween(1.6, 2.8),
    strain: 0,
    fishX: S.bobber.x,
    fishY: S.bobber.y - 10,
    startX: S.bobber.x,
    startY: S.bobber.y - 10,
    thrash: 0.3,
  };
  addRipple(S.bobber.x, S.bobber.y + 4, 2);
  soundHook();
  say(`Hooked — a ${S.hooked.species.name}! Hold to reel, ease off when it surges.`, 3.4);
}

function endCast(nextPhase) {
  S.bobber = null;
  S.lure = null;
  S.hooked = null;
  S.reel = null;
  S.shadows = [];
  S.power = 0;
  S.phase = S.lastCastOfDay && nextPhase === 'aim' ? 'dayend' : nextPhase;
  if (S.phase === 'dayend') say('The lanterns are lit. That is the day — count it up.', 5);
}

function dismissCatch() {
  endCast('aim');
}

function landCatch() {
  const { species, kg, coins } = S.hooked;
  recordCatch(species, kg, coins);
  S.phase = 'caught';
  S.bobber = null;
  S.shadows = [];
  soundCatch(species.rarity);
  say(`Landed! ${species.name}, ${kg.toFixed(1)} kg — worth ${coins} coins.`, 5);
}

export function updateGame(dt) {
  // Ripples always breathe.
  for (const r of S.splash) { r.r += 46 * dt * r.strength; r.alpha -= 0.55 * dt; }
  S.splash = S.splash.filter((r) => r.alpha > 0);

  if (S.phase === 'charging') {
    S.power += S.powerDir * 105 * dt;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'casting' && S.lure) {
    const l = S.lure;
    l.t += dt / l.flight;
    if (l.t >= 1) landCast();
    else {
      l.x = l.fromX + (l.targetX - l.fromX) * l.t;
      const arc = Math.sin(l.t * Math.PI) * 150;
      l.y = l.fromY + (l.targetY - l.fromY) * l.t - arc;
    }
  } else if (S.phase === 'waiting') {
    updateShadows(dt);
    S.waitTimer -= dt;
    if (S.bobber) {
      // A nibble: the bobber kisses the water but it is not the bite yet.
      const nibbling = S.waitTimer < S.nibbleAt && S.waitTimer > S.nibbleAt - 0.55;
      S.bobber.dip += ((nibbling ? 0.45 : 0) - S.bobber.dip) * Math.min(1, dt * 10);
      if (nibbling && !S.nibbleSounded) { soundNibble(); S.nibbleSounded = true; }
    }
    if (S.waitTimer <= 0) {
      S.phase = 'bite';
      S.biteWindow = 1.05;
      if (S.bobber) S.bobber.dip = 1;
      addRipple(S.bobber.x, S.bobber.y + 5, 1.8);
      soundBite();
      say('BITE! Press now to set the hook!', 1.4);
    }
  } else if (S.phase === 'bite') {
    updateShadows(dt);
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) {
      say('Gone. It tasted the bait and left — strike on the dip next time.');
      endCast('aim');
    }
  } else if (S.phase === 'reeling' && S.reel && S.hooked) {
    updateReelFight(dt);
  }
}

function updateShadows(dt) {
  if (!S.bobber) return;
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.y += Math.sin(S.t * 1.7 + sh.phase) * 9 * dt;
    if (sh.x > S.bobber.x + 240) sh.dir = -1;
    if (sh.x < S.bobber.x - 240) sh.dir = 1;
    // One curious shadow drifts toward the bait as the bite nears.
    if (S.phase === 'waiting' && S.waitTimer < 1.2 && sh === S.shadows[0]) {
      sh.x += (S.bobber.x - sh.x) * dt * 0.9;
      sh.y += (S.bobber.y + 34 - sh.y) * dt * 0.9;
    }
  }
}

function updateReelFight(dt) {
  const r = S.reel;
  const fight = S.hooked.species.fight;
  const limit = gearOf('line').tensionLimit;

  // Surge cycle: calm -> warning (thrash rises, read it) -> surge (ease off!).
  r.surgeTimer -= dt;
  if (r.surge === 'calm' && r.surgeTimer <= 0) {
    r.surge = 'warning';
    r.surgeTimer = 0.75;
  } else if (r.surge === 'warning' && r.surgeTimer <= 0) {
    r.surge = 'surge';
    r.surgeTimer = randomBetween(1.0, 1.7) * (0.7 + fight * 0.35);
    addRipple(r.fishX, r.fishY + 30, 2.2);
  } else if (r.surge === 'surge' && r.surgeTimer <= 0) {
    r.surge = 'calm';
    r.surgeTimer = randomBetween(1.8, 3.2) / (0.6 + fight * 0.4);
  }
  const surgeTarget = r.surge === 'surge' ? 1 : r.surge === 'warning' ? 0.65 : 0.25;
  r.thrash += (surgeTarget - r.thrash) * Math.min(1, dt * 5);

  if (S.holding) {
    const load = 16 + fight * 12 + (r.surge === 'surge' ? 38 : r.surge === 'warning' ? 8 : 0);
    r.tension += load * dt;
    const gain = (17.5 - fight * 3.4) * (r.surge === 'surge' ? 0.18 : 1);
    r.progress += Math.max(2.5, gain) * dt;
  } else {
    r.tension -= 66 * dt;
    r.progress -= (1.6 + fight * 1.9 + (r.surge === 'surge' ? 3.4 : 0)) * dt;
  }
  r.tension = Math.max(0, Math.min(125, r.tension));

  // Over the line's limit, the strain clock runs — snap is coming.
  if (r.tension >= limit) {
    r.strain += dt;
    if (r.strain > 0.65) {
      soundSnap();
      say(`SNAP! The ${S.hooked.species.name} took your hook and the story with it. Ease off on surges — or buy stronger line.`, 4.5);
      endCast('aim');
      return;
    }
  } else {
    r.strain = Math.max(0, r.strain - dt * 2);
  }

  if (r.progress >= 100) { landCatch(); return; }
  if (r.progress <= 0) {
    say(`It shook free at the pier. The ${S.hooked.species.name} keeps its coins today.`);
    endCast('aim');
    return;
  }

  // The fish works toward the pier as progress climbs, leaping as it thrashes.
  const f = r.progress / 100;
  r.fishX = r.startX + (448 - r.startX) * f;
  const surfaceY = r.startY + (492 - r.startY) * f;
  r.fishY = surfaceY - Math.abs(Math.sin(S.t * 3.4)) * 34 * r.thrash;
  if (random() < dt * 2.2) addRipple(r.fishX, surfaceY + 34, 1.2);
}

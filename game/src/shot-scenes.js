// Duskline Harbor — deterministic screenshot scenes (?shot=1..4). Each one
// seeds the RNG, freezes the clock at a photogenic moment and pre-populates
// a rich mid-game state, so the maker's screenshots show the complete game:
// water, line, fish on the end, counted catches and the day's worth.
// Normal play (no ?shot=) never touches this file's scenes.

import { SPECIES } from './config-species.js';
import { S, seedRandom } from './state-day.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function logEntry(id, kg, coins, spotName, clock) {
  return { species: species(id), kg, coins, spotName, clock };
}

function seedDay() {
  S.day = 2;
  S.coins = 486;
  S.gearTier = { rod: 1, line: 1, bait: 1 };
  S.log = [
    logEntry('harbor-trout', 3.4, 646, 'Deep Channel', '16:55'),
    logEntry('copper-bream', 2.1, 273, 'Pier Planks', '15:20'),
    logEntry('reed-pikelet', 2.8, 420, 'Reed Shallows', '13:45'),
    logEntry('sunscale-perch', 1.2, 132, 'Pier Planks', '11:30'),
    logEntry('glass-minnow', 0.2, 18, 'Pier Planks', '09:55'),
  ];
  S.dayCatches = 7;
  S.dayCoins = 1489;
  S.bestKg = 3.4;
}

export function applyShotScene(which) {
  seedRandom(20261213);
  S.frozen = true;
  S.t = 12.4;
  seedDay();

  if (which === '1') {
    // Cover: golden dusk, a Gilded Sturgeon on the line mid-fight.
    S.minute = 1125; // 18:45 dusk
    S.spotIndex = 2; // Deep Channel
    S.phase = 'reeling';
    S.aimAngle = -0.72;
    S.hooked = { species: species('gilded-sturgeon'), kg: 11.6, coins: 2784 };
    S.reel = {
      progress: 46, tension: 58, surge: 'warning', surgeTimer: 0.5, strain: 0,
      fishX: 745, fishY: 438, startX: 1060, startY: 392, thrash: 0.8,
    };
    S.bobber = { x: 1060, y: 402, dip: 1 };
    S.holding = true;
    S.message = 'Hold to reel — ease off when it surges!';
    S.messageUntil = 999;
    S.splash = [
      { x: 745, y: 492, r: 52, alpha: 0.6, strength: 1 },
      { x: 745, y: 492, r: 30, alpha: 0.8, strength: 1 },
    ];
  } else if (which === '2') {
    // The catch card landed, mini log and the day's worth beside it.
    S.minute = 1075; // 17:55, light going gold
    S.spotIndex = 2;
    S.phase = 'caught';
    S.aimAngle = -0.55;
    S.lastCatch = logEntry('harbor-trout', 3.4, 646, 'Deep Channel', '17:55');
    S.message = 'Landed! Harbor Trout, 3.4 kg — worth 646 coins. Click to keep fishing.';
    S.messageUntil = 999;
  } else if (which === '3') {
    // The gear shop over dusk water: prices, tiers, the day's worth.
    S.minute = 1140; // 19:00 dusk
    S.spotIndex = 0;
    S.phase = 'aim';
    S.overlay = 'shop';
    S.aimAngle = -0.6;
  } else if (which === '4') {
    // Lantern night at the rocks: the bite moment, Moon Eel under the bobber.
    S.minute = 1245; // 20:45 night
    S.spotIndex = 3; // Lantern Rocks
    S.phase = 'bite';
    S.biteWindow = 0.8;
    S.aimAngle = -0.66;
    S.bobber = { x: 820, y: 470, dip: 1 };
    S.pendingFish = { species: species('moon-eel'), kg: 3.9, coins: 1014 };
    S.shadows = [
      { species: species('moon-eel'), x: 800, y: 522, dir: 1, speed: 0, size: 96, phase: 1.2 },
      { species: species('lantern-catfish'), x: 620, y: 580, dir: -1, speed: 0, size: 78, phase: 3.4 },
      { species: species('moon-eel'), x: 1010, y: 612, dir: -1, speed: 0, size: 70, phase: 5.1 },
    ];
    S.message = 'BITE! Press now to set the hook!';
    S.messageUntil = 999;
    S.splash = [{ x: 820, y: 476, r: 44, alpha: 0.75, strength: 1 }];
  }
}

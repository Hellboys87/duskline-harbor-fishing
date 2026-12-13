// Duskline Harbor — the harbor's cast of characters: fish species, fishing
// spots, shop gear, and the sky palettes that carry the day from dawn to night.
// Everything the other modules need to know about "what lives here" is data
// in this file; behaviour lives elsewhere.

export const VIEW = { width: 1280, height: 720, horizonY: 302 };

// Each species: body shape, paint, pattern, size, price, rarity, fight.
// pattern: 'stripes' | 'spots' | 'bands' | 'speckle' | 'plain'
// spots/times: where and when it feeds best (weights, not hard gates).
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 1, kg: [0.08, 0.3], coinsPerKg: 90,
    body: '#bfe6f2', belly: '#eefaff', fin: '#7fc4dd', pattern: 'plain', patternColor: '#8fd0e8',
    length: 0.55, depth: 0.30, fight: 0.25, spots: { pier: 3, reeds: 4, channel: 1, rocks: 2 },
    times: { dawn: 2, morning: 3, noon: 3, afternoon: 2, dusk: 2, night: 1 } },
  { id: 'sunscale-perch', name: 'Sunscale Perch', rarity: 1, kg: [0.4, 1.4], coinsPerKg: 110,
    body: '#f2a541', belly: '#ffe3ae', fin: '#c96f1e', pattern: 'stripes', patternColor: '#9c4f12',
    length: 0.8, depth: 0.42, fight: 0.45, spots: { pier: 4, reeds: 3, channel: 1, rocks: 2 },
    times: { dawn: 2, morning: 4, noon: 3, afternoon: 3, dusk: 2, night: 0.4 } },
  { id: 'copper-bream', name: 'Copper Bream', rarity: 2, kg: [0.8, 2.6], coinsPerKg: 130,
    body: '#c97b4a', belly: '#f4c99b', fin: '#8f4f28', pattern: 'speckle', patternColor: '#7c3f1c',
    length: 0.9, depth: 0.5, fight: 0.55, spots: { pier: 3, reeds: 2, channel: 3, rocks: 1 },
    times: { dawn: 3, morning: 3, noon: 2, afternoon: 3, dusk: 3, night: 1 } },
  { id: 'reed-pikelet', name: 'Reed Pikelet', rarity: 2, kg: [0.9, 3.2], coinsPerKg: 150,
    body: '#5d8f4e', belly: '#dcebb2', fin: '#3c6132', pattern: 'spots', patternColor: '#2e4d26',
    length: 1.25, depth: 0.30, fight: 0.8, spots: { pier: 1, reeds: 5, channel: 1, rocks: 1 },
    times: { dawn: 4, morning: 3, noon: 1, afternoon: 2, dusk: 4, night: 1 } },
  { id: 'harbor-trout', name: 'Harbor Trout', rarity: 3, kg: [1.2, 4.2], coinsPerKg: 190,
    body: '#7d9fc4', belly: '#f2d7d5', fin: '#4a6d99', pattern: 'spots', patternColor: '#33506e',
    length: 1.1, depth: 0.36, fight: 0.95, spots: { pier: 2, reeds: 1, channel: 4, rocks: 3 },
    times: { dawn: 4, morning: 3, noon: 1, afternoon: 2, dusk: 4, night: 1 } },
  { id: 'lantern-catfish', name: 'Lantern Catfish', rarity: 3, kg: [2.0, 6.5], coinsPerKg: 170,
    body: '#5b5470', belly: '#c9c2d9', fin: '#3b3650', pattern: 'speckle', patternColor: '#ffd97a',
    length: 1.2, depth: 0.38, fight: 1.1, spots: { pier: 1, reeds: 2, channel: 3, rocks: 4 },
    times: { dawn: 1, morning: 0.5, noon: 0.3, afternoon: 1, dusk: 3, night: 5 } },
  { id: 'moon-eel', name: 'Moon Eel', rarity: 4, kg: [1.5, 5.0], coinsPerKg: 260,
    body: '#a8c8e8', belly: '#eaf4ff', fin: '#6d93c4', pattern: 'bands', patternColor: '#4a6ea8',
    length: 1.7, depth: 0.22, fight: 1.25, spots: { pier: 0.5, reeds: 1, channel: 3, rocks: 5 },
    times: { dawn: 1, morning: 0.3, noon: 0.2, afternoon: 0.5, dusk: 3, night: 6 } },
  { id: 'gilded-sturgeon', name: 'Gilded Sturgeon', rarity: 5, kg: [6.0, 18.0], coinsPerKg: 240,
    body: '#d9a441', belly: '#f7e3b0', fin: '#a8761f', pattern: 'bands', patternColor: '#8a5f14',
    length: 1.65, depth: 0.34, fight: 1.6, spots: { pier: 0.4, reeds: 0.6, channel: 5, rocks: 2 },
    times: { dawn: 3, morning: 1, noon: 0.6, afternoon: 1.5, dusk: 5, night: 2 } },
];

export const SPOTS = [
  { id: 'pier', name: 'Pier Planks', key: '1', blurb: 'Easy water off the boards. Perch all day.',
    depthLabel: 'shallow', biteSpeed: 1.0 },
  { id: 'reeds', name: 'Reed Shallows', key: '2', blurb: 'Pikelets ambush at dawn and dusk.',
    depthLabel: 'weedy', biteSpeed: 0.9 },
  { id: 'channel', name: 'Deep Channel', key: '3', blurb: 'Far casts only. Trout and the gilded one.',
    depthLabel: 'deep', biteSpeed: 0.75 },
  { id: 'rocks', name: 'Lantern Rocks', key: '4', blurb: 'Night water. Eels and catfish after dark.',
    depthLabel: 'rocky', biteSpeed: 0.85 },
];

// Gear tiers: buying the next tier replaces the old. Effects are read by
// cast-and-reel.js (cast reach, tension limit) and the bite timer (bait).
export const GEAR = {
  rod: { label: 'Rod', tiers: [
    { name: 'Cane Pole', price: 0, reach: 0.72, note: 'Short, honest casts' },
    { name: 'Split-Bamboo Rod', price: 220, reach: 0.9, note: 'Reaches the channel edge' },
    { name: 'Harbor Master Rod', price: 650, reach: 1.08, note: 'Full channel, soft tip' },
  ] },
  line: { label: 'Line', tiers: [
    { name: 'Twine Line', price: 0, tensionLimit: 62, note: 'Snaps if you bully it' },
    { name: 'Braided Line', price: 180, tensionLimit: 82, note: 'Forgives a hard surge' },
    { name: 'Moonwire Line', price: 540, tensionLimit: 104, note: 'Nearly unbreakable' },
  ] },
  bait: { label: 'Bait', tiers: [
    { name: 'Bread Crumb', price: 0, biteRate: 1.0, rareBoost: 1.0, note: 'The minnows approve' },
    { name: 'Shrimp Paste', price: 150, biteRate: 1.45, rareBoost: 1.25, note: 'Bites come sooner' },
    { name: 'Glow Lure', price: 480, biteRate: 1.8, rareBoost: 1.7, note: 'Rare fish notice it' },
  ] },
};

// The day runs 05:30 -> 21:30. Each cast burns about 55 minutes of light.
export const DAY = { startMinute: 330, endMinute: 1290, minutesPerCast: 55 };

export function timePhaseOf(minute) {
  if (minute < 450) return 'dawn';
  if (minute < 660) return 'morning';
  if (minute < 900) return 'noon';
  if (minute < 1050) return 'afternoon';
  if (minute < 1185) return 'dusk';
  return 'night';
}

export const PHASE_LABEL = {
  dawn: 'Dawn', morning: 'Morning', noon: 'Midday',
  afternoon: 'Afternoon', dusk: 'Golden dusk', night: 'Lantern night',
};

// Sky/water palettes per phase; scene-water.js blends between neighbours.
export const SKY = {
  dawn:      { top: '#3d4a7a', mid: '#c97b8a', low: '#ffb37a', sun: '#ffd9a0', waterTop: '#5a6d9e', waterDeep: '#2c3a63', hillFar: '#4a5578', hillNear: '#333e5e' },
  morning:   { top: '#5f9fd6', mid: '#a8d2ee', low: '#e8f4e2', sun: '#fff3c4', waterTop: '#4d8fb8', waterDeep: '#24506e', hillFar: '#6d94a8', hillNear: '#476a7d' },
  noon:      { top: '#3f8fd2', mid: '#8ecdf0', low: '#dff2f7', sun: '#fffbe0', waterTop: '#2f7fae', waterDeep: '#174a6b', hillFar: '#5d8aa3', hillNear: '#3c6378' },
  afternoon: { top: '#4a86c4', mid: '#b5cfe8', low: '#f7e3b8', sun: '#ffe9b0', waterTop: '#3d7ea6', waterDeep: '#1d4c6e', hillFar: '#637f96', hillNear: '#42566b' },
  dusk:      { top: '#2e2a5e', mid: '#b84a6e', low: '#ff9a4d', sun: '#ffc46b', waterTop: '#6e4a72', waterDeep: '#2a2450', hillFar: '#4a3a63', hillNear: '#2f2749' },
  night:     { top: '#0b1230', mid: '#1c2a52', low: '#33507a', sun: '#e8efff', waterTop: '#1d3358', waterDeep: '#0a1730', hillFar: '#1a2745', hillNear: '#111b33' },
};

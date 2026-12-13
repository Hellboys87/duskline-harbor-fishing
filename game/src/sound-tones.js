// Duskline Harbor — tiny WebAudio tones, no audio files. The context is
// created lazily on the first user gesture so browsers never block it.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function soundCast() { tone(520, 0.28, 'sine', 0.05, 180); }
export function soundSplash() { tone(240, 0.18, 'triangle', 0.07, 90); }
export function soundNibble() { tone(880, 0.07, 'sine', 0.05); }
export function soundBite() { tone(1180, 0.12, 'square', 0.05); tone(1560, 0.16, 'square', 0.05, null, 0.1); }
export function soundHook() { tone(340, 0.2, 'triangle', 0.09, 640); }
export function soundSnap() { tone(1400, 0.3, 'sawtooth', 0.06, 160); }
export function soundCatch(rarity) {
  const base = 523 + rarity * 40;
  tone(base, 0.16, 'triangle', 0.09);
  tone(base * 1.25, 0.16, 'triangle', 0.09, null, 0.12);
  tone(base * 1.5, 0.3, 'triangle', 0.1, null, 0.24);
}
export function soundCoin() { tone(1320, 0.1, 'sine', 0.06); tone(1760, 0.18, 'sine', 0.06, null, 0.08); }

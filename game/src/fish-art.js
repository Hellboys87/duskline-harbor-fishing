// Duskline Harbor — canvas-drawn fish. Every species gets its own silhouette
// (length/depth from config), paint, pattern, fins and eye, so a perch never
// looks like an eel. Used for the hooked fish, the catch card, the log icons
// and the underwater shadows (silhouette mode).

function bodyPath(ctx, len, dep) {
  // Nose at (+len/2, 0), tail joint at (-len/2, 0). Plump middle, tapered ends.
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -dep * 0.62, -len * 0.18, -dep * 0.58, -len * 0.5, -dep * 0.08);
  ctx.lineTo(-len * 0.5, dep * 0.08);
  ctx.bezierCurveTo(-len * 0.18, dep * 0.58, len * 0.28, dep * 0.62, len * 0.5, 0);
  ctx.closePath();
}

function paintPattern(ctx, species, len, dep, wiggle) {
  ctx.save();
  bodyPath(ctx, len, dep);
  ctx.clip();
  ctx.fillStyle = species.patternColor;
  if (species.pattern === 'stripes') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.22 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, dep * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 4; i++) {
      const x = len * (0.18 - i * 0.2);
      ctx.fillRect(x - len * 0.03, -dep * 0.65, len * 0.06, dep * 1.3);
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    const count = species.pattern === 'spots' ? 26 : 60;
    const r = species.pattern === 'spots' ? dep * 0.07 : dep * 0.035;
    ctx.globalAlpha = species.pattern === 'spots' ? 0.65 : 0.8;
    // Fixed pseudo-random scatter so a species always wears the same coat.
    let seed = species.id.length * 977 + species.name.length * 131;
    for (let i = 0; i < count; i++) {
      seed = (seed * 48271) % 2147483647;
      const fx = (seed % 1000) / 1000;
      seed = (seed * 48271) % 2147483647;
      const fy = (seed % 1000) / 1000;
      const x = len * (0.38 - fx * 0.82);
      const y = (fy - 0.5) * dep * 0.95;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.7 + fx * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale sheen: two soft arcs of light along the flank.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(len * 0.05, -dep * 0.22 + wiggle * 2, len * 0.34, dep * 0.16, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

// drawFish(ctx, species, x, y, size, angle, opts)
// size = body length in px before the species' own length factor.
// opts: { flip, silhouette, wiggle (tail beat -1..1), alpha }
export function drawFish(ctx, species, x, y, size, angle = 0, opts = {}) {
  const len = size * species.length;
  const dep = size * species.depth * 1.55;
  const wiggle = opts.wiggle ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const body = opts.silhouette ? 'rgba(16,34,58,0.82)' : species.body;
  const belly = opts.silhouette ? 'rgba(16,34,58,0.82)' : species.belly;
  const fin = opts.silhouette ? 'rgba(12,26,46,0.85)' : species.fin;

  // Tail fin, beating with the wiggle.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.72, -dep * 0.55 + wiggle * dep * 0.3, -len * 0.78, -dep * 0.62 + wiggle * dep * 0.42);
  ctx.quadraticCurveTo(-len * 0.66, wiggle * dep * 0.2, -len * 0.78, dep * 0.62 + wiggle * dep * 0.42);
  ctx.quadraticCurveTo(-len * 0.72, dep * 0.55 + wiggle * dep * 0.3, -len * 0.46, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -dep * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -dep * 0.85, -len * 0.3, -dep * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -dep * 0.3, len * 0.16, -dep * 0.42);
  ctx.fill();

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -dep * 0.6, 0, dep * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, dep);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.silhouette) paintPattern(ctx, species, len, dep, wiggle);

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.2, dep * 0.12);
  ctx.quadraticCurveTo(len * 0.02, dep * 0.5 + wiggle * 3, -len * 0.06, dep * 0.52);
  ctx.quadraticCurveTo(len * 0.08, dep * 0.28, len * 0.2, dep * 0.12);
  ctx.fill();
  ctx.globalAlpha = opts.alpha ?? 1;

  if (!opts.silhouette) {
    // Gill curve and mouth.
    ctx.strokeStyle = 'rgba(30,30,40,0.35)';
    ctx.lineWidth = Math.max(1.2, size * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, dep * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(len * 0.47, dep * 0.05, dep * 0.09, 0.4, 2.4);
    ctx.stroke();
    // Eye with a catch-light.
    const ex = len * 0.36, ey = -dep * 0.14, er = Math.max(2, size * 0.045);
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(ex, ey, er * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c2430';
    ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + er * 0.5, ey - er * 0.35, er * 0.3, 0, Math.PI * 2); ctx.fill();
    // Catfish whiskers / eel glow get a little signature.
    if (species.id === 'lantern-catfish') {
      ctx.strokeStyle = 'rgba(240,230,200,0.8)';
      ctx.lineWidth = Math.max(1, size * 0.014);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, dep * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.62, dep * 0.3 * s, len * 0.72, dep * 0.22 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// Rarity stars as text, e.g. ★★★☆☆ — used on cards and the log.
export function rarityStars(rarity) {
  return '★★★★★'.slice(0, rarity) + '☆☆☆☆☆'.slice(0, 5 - rarity);
}

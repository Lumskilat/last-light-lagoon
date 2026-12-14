// Trophy weight classes and the lagoon species album: heavy fish for
// their species pay a trophy bonus, and collecting all eight species
// in the album pays a completion prize.

import { SPECIES, drawFish } from './fish-species.js';
import { roundRect } from './cast-and-bite.js';

/** Trophy class for a fish, by where its weight sits in the species range. */
export function trophyFor(fish) {
  const [lo, hi] = fish.species.weightKg;
  const frac = (fish.weight - lo) / (hi - lo);
  if (frac >= 0.7) return { id: 'gold', label: '🏆 GOLD TROPHY', bonus: 0.3, colour: '#ffd94d' };
  if (frac >= 0.5) return { id: 'silver', label: '🥈 SILVER TROPHY', bonus: 0.15, colour: '#d8e2ea' };
  if (frac >= 0.32) return { id: 'bronze', label: '🥉 BRONZE TROPHY', bonus: 0.05, colour: '#e0a370' };
  return null;
}

/** Species ids already in the day log (the album collection). */
export function albumIds(state) {
  return new Set(state.log.map((e) => (e.fish && e.fish.species.id) || e.name));
}

/** Album progress as "4/8" for HUD chips. */
export function albumText(state) {
  return albumIds(state).size + '/' + SPECIES.length;
}

/** Twinkling four-point sparkles around a trophy fish. */
export function drawTrophySparkles(ctx, x, y, len, t, colour) {
  ctx.save();
  ctx.fillStyle = colour;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.7;
    const r = len * (0.42 + 0.16 * Math.sin(t * 3 + i * 2.3));
    const sx = x + Math.cos(a) * r;
    const sy = y + Math.sin(a) * r * 0.45;
    const s = 5 + 4 * (0.5 + 0.5 * Math.sin(t * 5 + i * 1.9));
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 5 + i * 1.9);
    ctx.beginPath();
    ctx.moveTo(sx, sy - s);
    ctx.quadraticCurveTo(sx, sy, sx + s, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + s);
    ctx.quadraticCurveTo(sx, sy, sx - s, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - s);
    ctx.fill();
  }
  ctx.restore();
}

/** Album strip for the log panel: all eight species, caught in colour,
 *  still missing as dark silhouettes with a "?". */
export function drawAlbumStrip(ctx, state, x, y, w) {
  const have = albumIds(state);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('📖 Lagoon Album  ' + have.size + '/' + SPECIES.length
    + (have.size === SPECIES.length ? ' — complete! +300' : '  ·  new species +40'), x, y);
  const slot = w / SPECIES.length;
  SPECIES.forEach((sp, i) => {
    const cx = x + slot * i + slot / 2;
    const cy = y + 30;
    const caught = have.has(sp.id);
    ctx.fillStyle = caught ? 'rgba(255,217,77,0.16)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x + slot * i + 2, y + 10, slot - 4, 42, 8);
    ctx.fill();
    if (caught) {
      ctx.strokeStyle = 'rgba(255,217,77,0.65)';
      ctx.lineWidth = 1.4;
      roundRect(ctx, x + slot * i + 2, y + 10, slot - 4, 42, 8);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy);
    const shown = caught ? sp
      : { ...sp, body: '#22303f', belly: '#22303f', fin: '#18242f', pattern: 'none' };
    drawFish(ctx, { species: shown }, 42, state.t + i);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = caught ? '#57c785' : 'rgba(255,255,255,0.45)';
    ctx.fillText(caught ? '✓' : '?', cx, y + 66);
    ctx.textAlign = 'left';
  });
}

// The tackle shop: rods cast farther and forgive tension, lures draw
// faster bites, bait tempts the rare fish. Bought with catch coins.

import { roundRect } from './cast-and-bite.js';
import * as sfx from './sound-synth.js';

export const GEAR = {
  rod: {
    label: 'Rod',
    tiers: [
      { name: 'Bamboo Pole', price: 0, blurb: 'short casts, touchy line' },
      { name: 'Graphite Rod', price: 120, blurb: 'farther casts, wider green zone' },
      { name: 'Lagoon Master', price: 320, blurb: 'longest casts, forgiving line' },
    ],
  },
  lure: {
    label: 'Lure',
    tiers: [
      { name: 'Plain Hook', price: 0, blurb: 'patient fishing' },
      { name: 'Silver Spinner', price: 80, blurb: 'bites come sooner' },
      { name: 'Glow Minnow', price: 210, blurb: 'bites come fast, day or night' },
    ],
  },
  bait: {
    label: 'Bait',
    tiers: [
      { name: 'Bread Crumb', price: 0, blurb: 'the usual crowd' },
      { name: 'Sweet Corn', price: 60, blurb: 'rarer fish take notice' },
      { name: 'Golden Paste', price: 180, blurb: 'arowana cannot resist' },
    ],
  },
};

export const GEAR_KEYS = ['rod', 'lure', 'bait'];

/** Rare-fish bonus from owned bait. */
export function rareBonus(state) {
  return [0, 0.9, 2.2][state.gear.bait] || 0;
}

/** Try to buy the next tier of a gear line. Returns a message. */
export function buyGear(state, key) {
  const line = GEAR[key];
  const tier = state.gear[key];
  if (tier >= line.tiers.length - 1) return 'Already the best ' + line.label.toLowerCase() + '.';
  const next = line.tiers[tier + 1];
  if (state.coins < next.price) return 'Need ' + next.price + ' coins for the ' + next.name + '.';
  state.coins -= next.price;
  state.gear[key] = tier + 1;
  sfx.coinClink();
  return 'Bought the ' + next.name + '!';
}

/** Shop panel (B): three gear lines, owned tier, next price. */
export function drawShopPanel(ctx, state) {
  const w = 560;
  const h = 408;
  const x = 640 - w / 2;
  const y = 120;
  ctx.fillStyle = 'rgba(12,26,40,0.94)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('⚓ Tackle Shop ⚓', 640, y + 46);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('You have ' + state.coins + ' coins · press 1, 2 or 3 to buy · B to close', 640, y + 76);

  GEAR_KEYS.forEach((key, i) => {
    const line = GEAR[key];
    const tier = state.gear[key];
    const owned = line.tiers[tier];
    const next = line.tiers[tier + 1];
    const ry = y + 104 + i * 96;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 24, ry, w - 48, 84, 12);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fd4f2';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText((i + 1) + ' · ' + line.label.toUpperCase(), x + 44, ry + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(owned.name, x + 44, ry + 54);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#cfe8f5';
    ctx.fillText(owned.blurb, x + 44, ry + 76);
    // Tier pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#ffd94d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(x + w - 150 + p * 26, ry + 30, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'right';
    if (next) {
      const afford = state.coins >= next.price;
      ctx.fillStyle = afford ? '#57c785' : '#e4572e';
      ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText(next.price + ' coins', x + w - 44, ry + 62);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = '#cfe8f5';
      ctx.fillText('→ ' + next.name, x + w - 44, ry + 80);
    } else {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('BEST ★', x + w - 44, ry + 60);
    }
  });
}

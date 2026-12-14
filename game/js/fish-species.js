// Fish species of the lagoon: where and when each bites, what it weighs,
// what it pays, how hard it fights, and how it is drawn.

export const SPECIES = [
  {
    id: 'bluegill', depths: [0,1], name: 'Bluegill', spots: ['dock', 'reeds'], times: ['dawn', 'noon', 'dusk'],
    weightKg: [0.2, 0.9], valuePerKg: 14, fight: 0.35, rarity: 30,
    body: '#3e7cb1', belly: '#f2c14e', fin: '#2b5a82', pattern: 'bars',
  },
  {
    id: 'trout', depths: [0,1], name: 'Rainbow Trout', spots: ['reeds', 'channel'], times: ['dawn', 'dusk'],
    weightKg: [0.6, 2.4], valuePerKg: 26, fight: 0.6, rarity: 18,
    body: '#7fa8a0', belly: '#f6d8d8', fin: '#4d7a72', pattern: 'rainbow',
  },
  {
    id: 'bass', depths: [1,2], name: 'Largemouth Bass', spots: ['dock', 'channel'], times: ['noon', 'dusk', 'night'],
    weightKg: [0.8, 4.2], valuePerKg: 30, fight: 0.75, rarity: 15,
    body: '#5d7d3c', belly: '#e8e3c8', fin: '#40582a', pattern: 'stripe',
  },
  {
    id: 'koi', depths: [0,1], name: 'Painted Koi', spots: ['dock', 'reeds'], times: ['noon', 'dawn'],
    weightKg: [1.0, 5.0], valuePerKg: 44, fight: 0.55, rarity: 8,
    body: '#f4ead8', belly: '#ffffff', fin: '#e8d9bd', pattern: 'koi',
  },
  {
    id: 'catfish', depths: [2], name: 'Channel Catfish', spots: ['channel'], times: ['dusk', 'night'],
    weightKg: [1.5, 8.5], valuePerKg: 34, fight: 0.9, rarity: 9,
    body: '#5a6672', belly: '#cfd6da', fin: '#3f4852', pattern: 'whiskers',
  },
  {
    id: 'pike', depths: [1,2], name: 'Northern Pike', spots: ['reeds', 'channel'], times: ['dawn', 'noon', 'dusk'],
    weightKg: [0.9, 6.0], valuePerKg: 36, fight: 0.85, rarity: 10,
    body: '#4d6b35', belly: '#d8e2b8', fin: '#38502a', pattern: 'spots',
  },
  {
    id: 'sturgeon', depths: [2], name: 'Starry Sturgeon', spots: ['channel'], times: ['night', 'dusk'],
    weightKg: [2.5, 11.0], valuePerKg: 52, fight: 0.95, rarity: 4,
    body: '#6b7a8a', belly: '#e6ecf0', fin: '#4c5a68', pattern: 'armor',
  },
  {
    id: 'arowana', depths: [0,2], name: 'Golden Arowana', spots: ['channel', 'reeds'], times: ['night', 'dawn'],
    weightKg: [0.9, 3.6], valuePerKg: 120, fight: 1.0, rarity: 2.5,
    body: '#d9a441', belly: '#f7dd8f', fin: '#b57f26', pattern: 'scales',
  },
];

/** Pick the species that takes the bait at this spot and hour. */
export const DEPTH_LABEL = ['Surface', 'Midwater', 'Deep'];

/** Species biting at this spot, hour and depth, likeliest first. */
export function bitingNow(spot, timeOfDay, depth = 1) {
  return SPECIES
    .filter((s) => s.spots.includes(spot) && s.times.includes(timeOfDay))
    .sort((a, b) => (b.rarity * (b.depths.includes(depth) ? 2.6 : 0.35))
      - (a.rarity * (a.depths.includes(depth) ? 2.6 : 0.35)));
}

/** Pick species; chosen depth strongly favours fish that live there. */
export function pickSpecies(spot, timeOfDay, rareBonus, rng, depth = 1) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot) && s.times.includes(timeOfDay));
  const list = pool.length ? pool : SPECIES;
  let total = 0;
  const weights = list.map((s) => {
    const depthFit = s.depths && s.depths.includes(depth) ? 2.6 : 0.35;
    const w = s.rarity * depthFit * (s.valuePerKg > 60 ? 1 + rareBonus : 1);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return list[i];
  }
  return list[0];
}

/** Roll one fish: species, weight, coin value, and fight strength. */
export function rollFish(spot, timeOfDay, rareBonus, rng, depth = 1) {
  const species = pickSpecies(spot, timeOfDay, rareBonus, rng, depth);
  const [lo, hi] = species.weightKg;
  const weight = lo + Math.pow(rng(), 1.6) * (hi - lo);
  const value = Math.max(3, Math.round(weight * species.valuePerKg));
  return { species, weight, value, fight: species.fight * (0.7 + weight / hi * 0.6) };
}

/** Draw one fish centred at (0,0), facing +x, `len` pixels nose to tail. */
export function drawFish(ctx, fish, len, t) {
  const s = fish.species;
  const h = len * 0.30;
  const wag = Math.sin(t * 9) * len * 0.05;
  ctx.save();
  // Tail fin, wagging.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.75 + wag, -len * 0.58, wag);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.75 + wag, -len * 0.34, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, s.body);
  grad.addColorStop(0.65, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.26, h * 0.36);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.42, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,30,0.35)'; ctx.lineWidth = Math.max(2, len*0.014); ctx.stroke();
  drawPattern(ctx, s, len, h);
  // Wet sheen along the back and faint scale arcs on every species.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.26, h * 0.36);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.42, 0);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.15);
  sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len * 0.5, -h * 0.65, len, h * 0.8);
  ctx.strokeStyle = 'rgba(10,25,35,0.16)';
  ctx.lineWidth = Math.max(1.2, len * 0.008);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
    ctx.beginPath();
    ctx.arc(-len * 0.32 + col * len * 0.13 + (row % 2) * len * 0.06,
      -h * 0.28 + row * h * 0.26, len * 0.065, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  // Dorsal + pectoral fins.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.85, len * 0.18, -h * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.62, len * 0.26, h * 0.34);
  ctx.closePath();
  ctx.fill();
  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = Math.max(2, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.22, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10151c';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.12, Math.max(3, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.375, -h * 0.16, Math.max(1.2, len * 0.016), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = Math.max(2, len * 0.022);
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, len * 0.07, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

/** Species markings: bars, rainbow band, koi patches, whiskers, scales. */
function drawPattern(ctx, s, len, h) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.26, h * 0.36);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.42, 0);
  ctx.clip();
  if (s.pattern === 'bars') {
    ctx.fillStyle = 'rgba(20,40,70,0.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.3 + i * len * 0.15, -h, len * 0.06, h * 2);
  } else if (s.pattern === 'rainbow') {
    const band = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.3);
    band.addColorStop(0, 'rgba(230,120,160,0)');
    band.addColorStop(0.5, 'rgba(230,110,140,0.75)');
    band.addColorStop(1, 'rgba(240,180,90,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-len * 0.5, -h * 0.25, len, h * 0.6);
    ctx.fillStyle = 'rgba(30,50,50,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.4 + (i * 37 % 80) / 80 * len * 0.85;
      const y = -h * 0.4 + (i * 23 % 70) / 70 * h * 0.8;
      ctx.beginPath(); ctx.arc(x, y, len * 0.014, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(35,50,25,0.55)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, -h * 0.05);
    for (let i = 0; i <= 8; i++) ctx.lineTo(-len * 0.45 + i * len * 0.12, (i % 2 ? h * 0.1 : -h * 0.08));
    ctx.lineTo(len * 0.5, h * 0.18);
    ctx.lineTo(-len * 0.45, h * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (s.pattern === 'koi') {
    ctx.fillStyle = '#d9552c';
    const patches = [[-0.25, -0.15, 0.16], [0.02, 0.12, 0.2], [0.3, -0.2, 0.13], [-0.05, -0.3, 0.11]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h, pr * len, pr * h * 0.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(120,80,10,0.45)';
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.beginPath();
        ctx.arc(-len * 0.35 + col * len * 0.13 + (row % 2) * len * 0.06, -h * 0.32 + row * h * 0.2, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(232,240,190,0.75)';
    for (let i = 0; i < 22; i++) {
      const x = -len * 0.4 + (i * 41 % 85) / 85 * len * 0.88;
      const y = -h * 0.42 + (i * 29 % 75) / 75 * h * 0.84;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.028, len * 0.014, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === 'armor') {
    ctx.fillStyle = 'rgba(240,246,250,0.85)';
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.36 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.30); ctx.lineTo(x + len * 0.045, -h * 0.16); ctx.lineTo(x - len * 0.045, -h * 0.16);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x + len * 0.05, h * 0.08, len * 0.016, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  if (s.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(30,36,44,0.8)';
    ctx.lineWidth = Math.max(2, len * 0.018);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08);
      ctx.quadraticCurveTo(len * 0.68, h * 0.08 + side * h * 0.3, len * 0.78, h * 0.2 + side * h * 0.55);
      ctx.stroke();
    }
  }
}

// The lagoon itself: sky, sun and moon, layered hills, animated water
// with ripples and light glitter, dock, reeds and the deep channel.

export const TIMES = ['dawn', 'noon', 'dusk', 'night'];
export const TIME_LABEL = { dawn: 'Dawn', noon: 'Midday', dusk: 'Dusk', night: 'Night' };

const PALETTES = {
  dawn: {
    skyTop: '#7fb2d9', skyMid: '#f6c98b', skyLow: '#ffd9a0', sun: '#fff3c4', sunY: 300,
    hillFar: '#6d8f7a', hillNear: '#476b57', waterTop: '#4d8fa8', waterDeep: '#1d4e63',
    glitter: 'rgba(255,214,150,', dock: '#7a5a3a', dockDark: '#5d4329', reed: '#4e7a4a',
  },
  noon: {
    skyTop: '#4fa8e0', skyMid: '#9fd4f2', skyLow: '#dff3fb', sun: '#fffbe8', sunY: 110,
    hillFar: '#7fae8d', hillNear: '#54825f', waterTop: '#3f9db8', waterDeep: '#17617e',
    glitter: 'rgba(255,255,240,', dock: '#8a6844', dockDark: '#6b4f31', reed: '#5d8a52',
  },
  dusk: {
    skyTop: '#3d3a6e', skyMid: '#b5526e', skyLow: '#f28c5a', sun: '#ffb37a', sunY: 345,
    hillFar: '#4a4a6e', hillNear: '#2f3350', waterTop: '#3a5f7d', waterDeep: '#16283e',
    glitter: 'rgba(255,166,110,', dock: '#5f4630', dockDark: '#453322', reed: '#33503c',
  },
  night: {
    skyTop: '#0a1226', skyMid: '#16264a', skyLow: '#274069', sun: '#e8eef7', sunY: 120,
    hillFar: '#1c2c44', hillNear: '#122036', waterTop: '#1d3d5c', waterDeep: '#0a1c30',
    glitter: 'rgba(200,220,255,', dock: '#4a3826', dockDark: '#362818', reed: '#223d2e',
  },
};

export const WATER_Y = 430;

/** Palette for the current hour. */
export function paletteFor(timeOfDay) {
  return PALETTES[timeOfDay];
}

/** Sky gradient, sun or moon, stars at night, drifting clouds. */
export function drawSky(ctx, W, timeOfDay, t) {
  const p = paletteFor(timeOfDay);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.62, p.skyMid);
  grad.addColorStop(1, p.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % 300;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun (or moon) with a soft halo.
  const sunX = W * 0.74;
  const halo = ctx.createRadialGradient(sunX, p.sunY, 8, sunX, p.sunY, 150);
  halo.addColorStop(0, p.glitter + '0.55)');
  halo.addColorStop(1, p.glitter + '0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, p.sunY - 160, 320, 320);
  ctx.fillStyle = p.sun;
  ctx.beginPath();
  ctx.arc(sunX, p.sunY, timeOfDay === 'night' ? 30 : 40, 0, Math.PI * 2);
  ctx.fill();
  if (timeOfDay === 'night') {
    ctx.fillStyle = p.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 16, p.sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant birds crossing the light.
  if (timeOfDay !== 'night') {
    ctx.strokeStyle = 'rgba(30,35,55,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap='round';
    for (let i=0;i<6;i++){ const bx=((i*230+t*22)%(W+160))-80, by=118+(i%3)*34+Math.sin(t*2+i)*4, f=Math.sin(t*7+i*1.7)*5;
      ctx.beginPath(); ctx.moveTo(bx-13,by-f); ctx.quadraticCurveTo(bx-4,by+3,bx,by); ctx.quadraticCurveTo(bx+4,by+3,bx+13,by-f); ctx.stroke(); }
  }
  // Clouds, tinted by the hour.
  const cloudColour = {
    dawn: 'rgba(255,238,220,0.8)', noon: 'rgba(255,255,255,0.85)',
    dusk: 'rgba(120,80,110,0.75)', night: 'rgba(30,45,75,0.8)',
  }[timeOfDay];
  ctx.fillStyle = cloudColour;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 96 + (i % 3) * 46;
    cloud(ctx, cx, cy, 26 + (i % 3) * 9);
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.12, r * 0.8, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.1, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Two hill ridges with pine silhouettes. */
export function drawHills(ctx, W, timeOfDay) {
  const p = paletteFor(timeOfDay);
  ridge(ctx, W, 352, 46, p.hillFar, 0.9);
  ridge(ctx, W, 392, 34, p.hillNear, 2.3);
  ctx.fillStyle = p.hillNear;
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + (i % 4) * 7;
    const y = 398 - Math.sin(x * 0.004 + 2.3) * 22;
    pine(ctx, x, y, 26 + (i % 5) * 6);
  }
}

function ridge(ctx, W, baseY, amp, colour, phase) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    ctx.lineTo(x, baseY - Math.abs(Math.sin(x * 0.0035 + phase)) * amp - Math.sin(x * 0.011 + phase) * 8);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - h * 0.32, y);
  ctx.lineTo(x + h * 0.32, y);
  ctx.closePath();
  ctx.fill();
}

/** Water body: gradient, sun glitter path, moving ripple strokes. */
export function drawWater(ctx, W, H, timeOfDay, t) {
  const p = paletteFor(timeOfDay);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, p.waterTop);
  grad.addColorStop(1, p.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Glitter under the sun/moon.
  const sunX = W * 0.74;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6.2;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.7 + i) * 7;
    const w = 14 + (i % 5) * 9;
    ctx.fillStyle = p.glitter + (0.34 - i * 0.005) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ripple strokes drifting across the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 14 + ((i * 53) % 250);
    const x = ((i * 211 + t * (14 + (i % 4) * 5)) % (W + 120)) - 60;
    const w = 26 + (i % 4) * 16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    ctx.stroke();
  }
  // Bright surface line.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WATER_Y, W, 2);
}

/** The wooden dock the angler stands on, with posts and a lantern. */
export function drawDock(ctx, timeOfDay, t) {
  const p = paletteFor(timeOfDay);
  const deckY = 468;
  // Posts into the water.
  ctx.fillStyle = p.dockDark;
  for (const x of [70, 170, 270, 352]) ctx.fillRect(x, deckY, 16, 120);
  // Planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? p.dock : p.dockDark;
    ctx.fillRect(28 + i * 42, deckY - 12, 40, 14);
  }
  ctx.fillStyle = p.dockDark;
  ctx.fillRect(24, deckY + 2, 384, 8);
  // Bucket and tackle box props.
  ctx.fillStyle = '#b5522c';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 12);
  ctx.lineTo(102, deckY - 40);
  ctx.lineTo(134, deckY - 40);
  ctx.lineTo(140, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f6d4e';
  ctx.fillRect(150, deckY - 34, 52, 22);
  ctx.fillStyle = '#2e5139';
  ctx.fillRect(150, deckY - 34, 52, 7);
  // Lantern, lit harder as light fades.
  const glow = timeOfDay === 'night' ? 0.85 : timeOfDay === 'dusk' ? 0.55 : 0.15;
  const lx = 372;
  const ly = deckY - 74;
  const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 90);
  halo.addColorStop(0, 'rgba(255,196,110,' + glow + ')');
  halo.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 95, ly - 95, 190, 190);
  ctx.strokeStyle = p.dockDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lx, deckY - 12);
  ctx.lineTo(lx, ly - 16);
  ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(lx - 11, ly - 16, 22, 30);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lx - 7, ly - 11, 14, 20);
  // Gentle reflection shimmer under the dock.
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 7; i++) {
    const y = deckY + 26 + i * 17;
    ctx.beginPath();
    ctx.ellipse(215 + Math.sin(t * 1.3 + i) * 8, y, 190 - i * 14, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Reed beds for the reeds spot; sway with the breeze. */
export function drawReeds(ctx, W, timeOfDay, t, dense) {
  const p = paletteFor(timeOfDay);
  const clumps = dense ? [470, 560, 660, 1010, 1120, 1210] : [1140, 1225];
  for (const baseX of clumps) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 11;
      const h = 92 + ((i * 37) % 56);
      const sway = Math.sin(t * 1.4 + x * 0.05) * 7;
      ctx.strokeStyle = p.reed;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 46 - h * 0.6, x + sway, WATER_Y + 46 - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#6b4a2f';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 40 - h, 5, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** Dark deep-water patch marking the channel spot. */
export function drawDeepChannel(ctx, t) {
  ctx.fillStyle = 'rgba(6,26,44,0.30)';
  ctx.beginPath();
  ctx.ellipse(880, 612, 300, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,240,0.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 18]);
  ctx.lineDashOffset = -t * 22;
  ctx.beginPath();
  ctx.ellipse(880, 612, 300, 70, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Tall foreground reeds framing the bottom corners (depth cue). */
export function drawForegroundReeds(ctx, W, H, timeOfDay, t) {
  const p = paletteFor(timeOfDay);
  ctx.save(); ctx.globalAlpha = 0.9;
  for (const baseX of [6, 34, W - 30, W - 4]) {
    for (let i = 0; i < 6; i++) {
      const x = baseX + (i - 2.5) * 9;
      const h = 150 + ((i * 43) % 90);
      const sway = Math.sin(t * 1.2 + x * 0.08) * 9;
      ctx.strokeStyle = p.reed; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, H + 6);
      ctx.quadraticCurveTo(x + sway * 0.3, H - h * 0.6, x + sway, H - h); ctx.stroke();
    }
  }
  ctx.restore();
}

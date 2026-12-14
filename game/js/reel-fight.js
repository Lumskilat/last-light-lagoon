// The fight: hold to reel, release to give line. Keep tension in the
// green while the fish runs, surges and jumps; land it or snap the line.

import { WATER_Y } from './scene-water.js';
import { drawFish } from './fish-species.js';
import { roundRect } from './cast-and-bite.js';
import * as sfx from './sound-synth.js';
import { trophyFor, drawTrophySparkles } from './trophy-album.js';

/** Hook the fish that bit and start the fight at the bobber. */
export function startFight(state, fish) {
  state.phase = 'fight';
  state.fight = {
    fish,
    x: state.bobber.x,
    y: state.bobber.y + 26,
    vx: 0,
    vy: 0,
    dist: Math.max(0.25, (state.bobber.x - 430) / 760),
    tension: 0.45,
    runTimer: 0.6,
    runDir: 1,
    jumping: 0,
    jumpT: 0,
    angle: 0,
    reelClickT: 0,
    stamina: fish.perfect ? 0.78 : 1,
    behavior: 'Running',
  };
  sfx.hookSnap();
  state.splashes.push({ x: state.bobber.x, y: state.bobber.y + 4, t: 0, big: true });
}

/** Green tension zone widens with a better rod. */
export function tensionZone(rodTier) {
  return [[0.34, 0.72], [0.28, 0.78], [0.22, 0.84]][rodTier] || [0.34, 0.72];
}

/**
 * Advance the fight. `reeling` is hold-to-wind. Returns
 * 'landed' | 'snapped' | 'escaped' | null.
 */
export function updateFight(state, dt, reeling) {
  const f = state.fight;
  const fish = f.fish;
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.runTimer = 0.7 + state.rng() * 1.1;
    f.runDir = state.rng() < 0.62 ? 1 : -1;
    if (state.rng() < 0.3 && f.jumping <= 0) {
      f.jumping = 1;
      f.jumpT = 0;
      sfx.fishSplash(fish.weight > 2.5);
      state.splashes.push({ x: f.x, y: WATER_Y + 34, t: 0, big: fish.weight > 2 });
    }
  }
  f.behavior = f.jumping > 0 ? 'Jumping!' : f.stamina < 0.45 ? 'Tiring' : f.runDir > 0 ? 'Running' : 'Head-shaking';
  const surge = (f.runDir > 0 ? fish.fight : fish.fight * 0.35) * (0.55 + f.stamina * 0.6);
  if (reeling) {
    f.tension += dt * (0.55 + surge * 0.75);
    f.dist -= dt * 0.16 * (1.15 - fish.fight * 0.4);
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) {
      f.reelClickT = 0.09;
      sfx.reelClick();
    }
  } else {
    f.tension -= dt * 0.85;
    f.dist += dt * 0.05 * surge;
  }
  f.tension += dt * surge * 0.22;
  f.tension = Math.max(0, Math.min(1.12, f.tension));
  f.stamina = Math.max(0.18, f.stamina - dt * (reeling && f.tension > 0.3 && f.tension < 0.85 ? 0.085 : 0.035));

  // Fish position follows distance, darting side to side.
  const targetX = 470 + f.dist * 720;
  f.vx += (targetX - f.x) * dt * 3.2;
  f.vx += f.runDir * dt * 260 * fish.fight * f.stamina;
  f.vx *= Math.pow(0.12, dt);
  f.x += f.vx * dt;
  f.x = Math.max(455, Math.min(1225, f.x));

  if (f.jumping > 0) {
    f.jumpT += dt / 0.72;
    const u = f.jumpT;
    f.y = WATER_Y + 30 - Math.sin(Math.min(1, u) * Math.PI) * (95 + fish.weight * 9);
    f.angle = (0.5 - u) * 1.5 * (f.vx >= 0 ? 1 : -1);
    if (u >= 1) {
      f.jumping = 0;
      f.angle = 0;
      sfx.fishSplash(fish.weight > 2.5);
      state.splashes.push({ x: f.x, y: WATER_Y + 34, t: 0, big: true });
    }
  } else {
    f.y = WATER_Y + 34 + Math.sin(state.t * 3.1) * 7;
    f.angle = Math.max(-0.4, Math.min(0.4, f.vx * 0.0012));
    if (state.rng() < dt * 6) {
      state.ripples.push({ x: f.x + (state.rng() - 0.5) * 70, y: WATER_Y + 36, t: 0 });
    }
  }

  if (f.tension >= 1.05) return 'snapped';
  if (f.tension <= 0.02 && f.dist > 0.55) return 'escaped';
  if (f.dist <= 0.04) return 'landed';
  return null;
}

/** The hooked fish, half out of the water, spray around it. */
export function drawFightingFish(ctx, state) {
  const f = state.fight;
  const len = 105 + f.fish.weight * 22;
  const trophy = trophyFor(f.fish);
  if (trophy && f.jumping > 0) drawTrophySparkles(ctx, f.x, f.y, len, state.t, trophy.colour);
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  if (f.vx < -30) ctx.scale(-1, 1);
  drawFish(ctx, f.fish, len, state.t * 1.6);
  ctx.restore();
  // Spray droplets.
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    const r = 34 + Math.sin(state.t * 14 + i * 2.1) * 13;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * r * 1.5, WATER_Y + 30 - Math.abs(Math.sin(a)) * r * 0.75, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Tension meter with the green zone, plus distance-to-dock bar. */
export function drawTensionMeter(ctx, state) {
  const f = state.fight;
  const [lo, hi] = tensionZone(state.gear.rod);
  const x = 390;
  const y = 586;
  const w = 500;
  ctx.fillStyle = 'rgba(10,22,34,0.78)';
  roundRect(ctx, x - 18, y - 44, w + 36, 122, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION — hold to reel, release to give line', x, y - 24);
  // Track with zones.
  ctx.fillStyle = '#7d2d22';
  roundRect(ctx, x, y, w, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#57c785';
  ctx.fillRect(x + lo * w, y, (hi - lo) * w, 22);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x + hi * w, y, (0.94 - hi) * w, 22);
  // Needle.
  const nx = x + Math.min(1, f.tension) * w;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#10151c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, y - 7);
  ctx.lineTo(nx - 8, y - 19);
  ctx.lineTo(nx + 8, y - 19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(nx - 2.5, y, 5, 22);
  // Distance bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x, y + 32, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7fd4f2';
  roundRect(ctx, x, y + 32, w * (1 - Math.max(0, Math.min(1, f.dist))), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#cfe8f5';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('to the dock', x + w - 76, y + 56);
  // Fish stamina: green-zone reeling wears it down.
  ctx.fillStyle = '#cfe8f5'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('FISH STAMINA', x, y + 72);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x + 118, y + 60, w - 118, 10, 5); ctx.fill();
  ctx.fillStyle = f.stamina > 0.5 ? '#e4572e' : '#ffd94d';
  roundRect(ctx, x + 118, y + 60, (w - 118) * f.stamina, 10, 5); ctx.fill();
}

/** World position of the hooked fish's mouth, where the line ties. */
export function fightMouth(state) {
  const f = state.fight;
  const len = 105 + f.fish.weight * 22;
  const dir = f.vx < -30 ? -1 : 1;
  const mx = dir * len * 0.48;
  const my = len * 0.30 * 0.05;
  const cos = Math.cos(f.angle), sin = Math.sin(f.angle);
  return { x: f.x + mx * cos - my * sin, y: f.y + mx * sin + my * cos };
}

/** Nameplate over the fish: species, estimated weight, what it is doing. */
export function drawFightNameplate(ctx, state) {
  const f = state.fight;
  const trophy = trophyFor(f.fish);
  const label = (trophy ? trophy.label.split(' ')[0] + ' ' : '') + f.fish.species.name
    + '  ·  ~' + f.fish.weight.toFixed(1) + ' kg  ·  ' + f.behavior
    + (trophy ? '  ·  +' + Math.round(trophy.bonus * 100) + '%' : '');
  ctx.font = 'bold 21px Georgia, serif';
  const w = ctx.measureText(label).width + 36;
  const x = Math.max(430, Math.min(1280 - w - 16, f.x - w / 2));
  const y = Math.max(92, f.y - 118);
  ctx.fillStyle = 'rgba(10,22,34,0.88)';
  roundRect(ctx, x, y, w, 40, 11); ctx.fill();
  ctx.strokeStyle = trophy ? trophy.colour : f.behavior === 'Jumping!' ? '#ffd94d' : 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2; roundRect(ctx, x, y, w, 40, 11); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 27);
  ctx.textAlign = 'left';
}

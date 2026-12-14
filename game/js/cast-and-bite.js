// Casting and the bite: aim arc, power, bobber flight, nibble cues and
// the short "!" window the player must read to set the hook.

import { WATER_Y } from './scene-water.js';
import { rodTip } from './angler-rod.js';
import * as sfx from './sound-synth.js';
import { isHotspotHit } from './contracts-hotspots.js';

/** Cast range in pixels for the owned rod tier. */
export function castRange(rodTier) {
  return [430, 560, 700][rodTier] || 430;
}

/** Where the bobber will land for this aim and power (0..1). */
export function castTarget(state) {
  const { tipX } = rodTip(state.aimAngle, 0);
  const dist = 130 + state.power * castRange(state.gear.rod);
  const windDrift = (state.wind || 0) * 34 * state.power;
  return { x: Math.max(470, Math.min(1210, tipX + dist * Math.cos(state.aimAngle + 0.5) + windDrift)), y: WATER_Y + 26 + state.power * 120 };
}

/** Dotted aim arc shown while charging the cast. */
export function drawAimArc(ctx, state) {
  const { tipX, tipY } = rodTip(state.aimAngle, 0);
  const target = castTarget(state);
  const peakY = Math.min(tipY, target.y) - 130 - state.power * 130;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 1; i <= 16; i++) {
    const u = i / 17;
    const x = tipX + (target.x - tipX) * u;
    const y = (1 - u) * (1 - u) * tipY + 2 * (1 - u) * u * peakY + u * u * target.y;
    ctx.beginPath();
    ctx.arc(x, y, 5 - u * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Landing ring on the water — green when it sits in the hotspot.
  const inHotspot = isHotspotHit(state, target.x, target.y);
  ctx.strokeStyle = inHotspot ? '#57c785' : 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 26, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  const depthName = inHotspot ? 'HOTSPOT +25%!' : ['SURFACE', 'MIDWATER', 'DEEP'][state.depth || 0] + ' · ↑↓';
  ctx.fillStyle = 'rgba(10,22,34,0.78)';
  roundRect(ctx, target.x - 72, target.y + 16, 144, 26, 8); ctx.fill();
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(depthName, target.x, target.y + 34);
}

/** Power meter beside the angler while charging. */
export function drawPowerMeter(ctx, state) {
  const x = 196;
  const y = 250;
  const h = 170;
  ctx.fillStyle = 'rgba(10,22,34,0.72)';
  roundRect(ctx, x - 12, y - 34, 56, h + 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST', x + 16, y - 12);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#57c785');
  grad.addColorStop(0.7, '#ffd94d');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, 32, h, 8);
  ctx.fill();
  const fillH = h * state.power;
  ctx.fillStyle = grad;
  roundRect(ctx, x, y + h - fillH, 32, fillH, 8);
  ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Start the bobber flight along the aim arc. */
export function launchCast(state) {
  const { tipX, tipY } = rodTip(state.aimAngle, 0.25);
  const target = castTarget(state);
  state.phase = 'casting';
  state.cast = {
    t: 0, dur: 0.75 + state.power * 0.45,
    fromX: tipX, fromY: tipY, toX: target.x, toY: target.y,
    peakY: Math.min(tipY, target.y) - 130 - state.power * 130,
  };
  sfx.castWhoosh();
}

/** Advance the flight; returns true on splashdown. */
export function updateCast(state, dt) {
  const c = state.cast;
  c.t += dt / c.dur;
  const u = Math.min(1, c.t);
  state.bobber.x = c.fromX + (c.toX - c.fromX) * u;
  state.bobber.y = (1 - u) * (1 - u) * c.fromY + 2 * (1 - u) * u * c.peakY + u * u * c.toY;
  if (u >= 1) {
    state.bobber.y = c.toY;
    state.hotspotHit = isHotspotHit(state, c.toX, c.toY);
    beginWaiting(state);
    sfx.bobberPlip();
    state.splashes.push({ x: c.toX, y: c.toY + 4, t: 0, big: false });
    return true;
  }
  return false;
}

/** After splashdown: schedule nibbles, then the real bite. */
export function beginWaiting(state) {
  state.phase = 'waiting';
  const lureSpeed = ([1, 0.75, 0.55][state.gear.lure] || 1) * (state.hotspotHit ? 0.55 : 1);
  state.wait = {
    t: 0,
    biteAt: (2.6 + state.rng() * 4.2) * lureSpeed,
    nibbles: [0.35, 0.62, 0.85].map((f) => f * (2.6 + state.rng() * 4.2) * lureSpeed),
    nibbleIdx: 0,
    dip: 0,
    biting: false,
    biteWindow: 0,
  };
}

/** Waiting update: nibble dips, then the "!" bite window. Returns 'bite'|'missed'|null. */
export function updateWaiting(state, dt) {
  const w = state.wait;
  w.t += dt;
  w.dip = Math.max(0, w.dip - dt * 3.2);
  if (!w.biting) {
    if (w.nibbleIdx < w.nibbles.length && w.t >= w.nibbles[w.nibbleIdx]) {
      w.nibbleIdx++;
      w.dip = 0.55;
      sfx.nibbleTap();
      state.ripples.push({ x: state.bobber.x, y: state.bobber.y + 5, t: 0 });
    }
    if (w.t >= w.biteAt) {
      w.biting = true;
      w.biteWindow = 0.85;
      w.dip = 1;
      sfx.biteChirp();
      state.splashes.push({ x: state.bobber.x, y: state.bobber.y + 4, t: 0, big: false });
      return 'bite';
    }
  } else {
    w.dip = 1;
    w.biteWindow -= dt;
    if (w.biteWindow <= 0) {
      state.message = 'It slipped the hook… cast again.';
      state.phase = 'idle';
      return 'missed';
    }
  }
  return null;
}

/** The big readable bite marker above the bobber. */
export function drawBiteMarker(ctx, state, t) {
  const x = state.bobber.x;
  const y = state.bobber.y - 74 + Math.sin(t * 10) * 4;
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a2d12';
  ctx.font = 'bold 50px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + 2);
  ctx.textBaseline = 'alphabetic';
  // Shrinking window ring.
  const frac = Math.max(0, state.wait.biteWindow / 0.85);
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 42, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(10,22,34,0.88)';
  roundRect(ctx, x - 92, y - 92, 184, 36, 10); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
  roundRect(ctx, x - 92, y - 92, 184, 36, 10); ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('BITE — STRIKE!', x, y - 67);
}

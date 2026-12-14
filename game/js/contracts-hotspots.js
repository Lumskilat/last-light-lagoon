// Daily contracts, the moving hotspot ring and the biting-now forecast:
// reasons to cast *here, now, at this depth* instead of anywhere.
import { WATER_Y } from './scene-water.js';
import { roundRect } from './cast-and-bite.js';

// One hotspot per spot; it drifts with the hour so the sweet cast moves.
const HOTSPOT_BASE = { dock: [760, 520], reeds: [860, 504], channel: [960, 540] };
const HOUR_DRIFT = { dawn: 0, noon: 70, dusk: -60, night: 40 };

/** Current hotspot ring centre and radius for this spot and hour. */
export function hotspotFor(state) {
  const [bx, by] = HOTSPOT_BASE[state.spot] || HOTSPOT_BASE.dock;
  return { x: bx + (HOUR_DRIFT[state.timeOfDay] || 0), y: by, r: 74 };
}

/** True when a landing point sits inside the hotspot ring. */
export function isHotspotHit(state, x, y) {
  const h = hotspotFor(state);
  const dx = (x - h.x) / h.r;
  const dy = (y - h.y) / (h.r * 0.34);
  return dx * dx + dy * dy <= 1;
}

/** Pulsing gold rings on the water: land the bobber here for +25%. */
export function drawHotspot(ctx, state, t) {
  const h = hotspotFor(state);
  const pulse = 1 + Math.sin(t * 3.2) * 0.06;
  for (const [scale, alpha] of [[1, 0.95], [0.66, 0.75], [0.34, 0.9]]) {
    ctx.strokeStyle = 'rgba(255,201,60,' + alpha + ')';
    ctx.lineWidth = scale === 1 ? 4 : 3;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.r * scale * pulse, h.r * 0.34 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,217,77,0.14)';
  ctx.beginPath();
  ctx.ellipse(h.x, h.y, h.r * pulse, h.r * 0.34 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rising sparkles so the ring reads as "fish are feeding here".
  ctx.fillStyle = 'rgba(255,240,180,0.95)';
  for (let i = 0; i < 7; i++) {
    const sx = h.x + Math.sin(i * 2.4 + t * 1.3) * h.r * 0.62;
    const sy = h.y - 8 - ((t * 22 + i * 13) % 34);
    ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  const label = state.hotspotHit && state.phase === 'waiting'
    ? '★ HOTSPOT HIT +25% ★' : '◎ HOTSPOT — land here +25%';
  const w = ctx.measureText(label).width + 24;
  ctx.fillStyle = 'rgba(10,22,34,0.85)';
  roundRect(ctx, h.x - w / 2, h.y + 34, w, 28, 9); ctx.fill();
  ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 2;
  roundRect(ctx, h.x - w / 2, h.y + 34, w, 28, 9); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(label, h.x, h.y + 54);
  ctx.textAlign = 'left';
}

// Three contracts a day: a species, a size, and a streak of clean lands.
export function freshContracts() {
  return [
    { id: 'pike', label: 'Catch a Northern Pike', reward: 80, done: false,
      test: (e) => e.name === 'Northern Pike' },
    { id: 'big', label: 'Land a fish over 3 kg', reward: 90, done: false,
      test: (e) => e.weight > 3 },
    { id: 'perfect', label: 'Land a PERFECT strike', reward: 70, done: false,
      test: (e) => !!e.perfect },
  ];
}

/** Pay out any contracts this catch completes; returns their labels. */
export function checkContracts(state, entry) {
  const completed = [];
  for (const c of state.contracts || []) {
    if (!c.done && c.test(entry)) {
      c.done = true;
      state.coins += c.reward;
      state.dayWorth += c.reward;
      completed.push(c.label + ' +' + c.reward);
    }
  }
  return completed;
}

/** First unfinished contract, for the HUD chip. */
export function nextContract(state) {
  return (state.contracts || []).find((c) => !c.done) || null;
}

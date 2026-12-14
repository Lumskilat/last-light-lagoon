// Last Light Lagoon: cast from the dock, read the bite, keep the line
// in the green, and fill the day log. Spots and hours change the fish;
// coins buy gear that changes the cast.

import {
  TIMES, TIME_LABEL, WATER_Y, drawSky, drawHills, drawWater,
  drawDock, drawReeds, drawDeepChannel, drawForegroundReeds, drawLilyPads,
} from './scene-water.js';
import { drawAngler, drawRod, drawLine, drawBobber, rodTip } from './angler-rod.js';
import { SPECIES, DEPTH_LABEL, rollFish, drawFish, bitingNow } from './fish-species.js';
import { drawHotspot, freshContracts, checkContracts, nextContract } from './contracts-hotspots.js';
import {
  drawAimArc, drawPowerMeter, launchCast, updateCast,
  updateWaiting, drawBiteMarker, roundRect,
} from './cast-and-bite.js';
import { startFight, updateFight, drawFightingFish, drawTensionMeter, fightMouth, drawFightNameplate } from './reel-fight.js';
import { recordCatch, drawCatchCard, drawLogPanel } from './catch-log.js';
import { GEAR_KEYS, rareBonus, buyGear, drawShopPanel } from './shop-gear.js';
import { attachInput } from './input-controls.js';
import * as sfx from './sound-synth.js';
import { albumText } from './trophy-album.js';

const W = 1280;
const H = 720;
const SPOTS = ['dock', 'reeds', 'channel'];
const SPOT_LABEL = { dock: 'Old Dock', reeds: 'Reed Beds', channel: 'Deep Channel' };

const canvas = document.getElementById('lagoon');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7);
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const state = {
  t: 0,
  rng,
  phase: 'idle', // idle | charging | casting | waiting | fight | caught
  spot: 'dock',
  timeOfDay: 'dawn',
  timeTimer: 0,
  aimAngle: -0.62,
  power: 0,
  powerDir: 1,
  mouse: { x: 900, y: 300 },
  holding: false,
  bobber: { x: 820, y: WATER_Y + 60 },
  cast: null,
  wait: null,
  fight: null,
  coins: 40,
  dayWorth: 0,
  log: [],
  lastCatch: null,
  gear: { rod: 0, lure: 0, bait: 0 },
  depth: 1, // 0 surface, 1 midwater, 2 deep — species live at depths
  wind: 1, // -2..2, drifts the cast; changes with spot and hour
  dayGoal: 500,
  contracts: freshContracts(),
  streak: 0, // clean landings in a row; each adds +5% (max +20%)
  hotspotHit: false,
  albumCompletePaid: false,
  showLog: false,
  showShop: false,
  message: 'Hold click or Space to charge your cast — release to let it fly.',
  splashes: [],
  ripples: [],
  shadows: [],
  muted: false,
};

for (let i = 0; i < 7; i++) {
  state.shadows.push({
    x: 520 + rng() * 700,
    y: WATER_Y + 70 + rng() * 190,
    vx: (rng() < 0.5 ? -1 : 1) * (14 + rng() * 22),
    len: 42 + rng() * 52,
  });
}

function say(text) {
  state.message = text;
  statusEl.textContent = text;
}

const actions = {
  press() {
    if (state.showShop || state.showLog) return;
    if (state.phase === 'idle') {
      state.phase = 'charging';
      state.power = 0;
      state.powerDir = 1;
    } else if (state.phase === 'waiting' && state.wait.biting) {
      const fish = rollFish(state.spot, state.timeOfDay, rareBonus(state) + (state.hotspotHit ? 1.2 : 0), rng, state.depth);
      fish.hotspot = state.hotspotHit;
      fish.perfect = state.wait.biteWindow > 0.55; // struck in first third
      startFight(state, fish);
      say(fish.perfect ? 'PERFECT STRIKE! +15% value — hold to reel, stay in the green.'
        : 'Hooked! Hold to reel — keep the needle in the green.');
    } else if (state.phase === 'caught') {
      state.phase = 'idle';
      say('Hold click or Space to charge your cast.');
    }
  },
  release() {
    if (state.phase === 'charging') launchCast(state);
  },
  spot(dir) {
    if (state.phase !== 'idle' && state.phase !== 'caught') return;
    const i = (SPOTS.indexOf(state.spot) + dir + SPOTS.length) % SPOTS.length;
    state.spot = SPOTS[i];
    state.wind = Math.round(rng() * 4) - 2;
    say('Spot: ' + SPOT_LABEL[state.spot] + '. Different water, different fish.');
  },
  numberKey(n) {
    if (state.showShop) {
      say(buyGear(state, GEAR_KEYS[n - 1]));
    } else if (state.phase === 'idle' || state.phase === 'caught') {
      state.spot = SPOTS[n - 1];
      say('Spot: ' + SPOT_LABEL[state.spot] + '.');
    }
  },
  depth(dir) {
    state.depth = Math.max(0, Math.min(2, state.depth + dir));
    say('Fishing ' + DEPTH_LABEL[state.depth].toLowerCase() + ' — different species live at each depth (↑↓).');
  },
  toggleLog() {
    state.showLog = !state.showLog;
    if (state.showLog) state.showShop = false;
  },
  toggleShop() {
    state.showShop = !state.showShop;
    if (state.showShop) state.showLog = false;
  },
  nextTime() {
    const i = (TIMES.indexOf(state.timeOfDay) + 1) % TIMES.length;
    state.timeOfDay = TIMES[i];
    state.timeTimer = 0;
    state.wind = Math.round(rng() * 4) - 2;
    say(TIME_LABEL[state.timeOfDay] + ' over the lagoon. The fish change with the light.');
  },
  toggleMute() {
    state.muted = sfx.toggleMute();
    say(state.muted ? 'Sound off.' : 'Sound on.');
  },
};

attachInput(canvas, state, actions);

/** Screenshot demo states: real game states, set up for the camera. */
function setupShot(name) {
  if (name === 'fight') {
    state.timeOfDay = 'dusk';
    state.spot = 'channel';
    state.coins = 186;
    state.dayWorth = 214;
    state.gear = { rod: 1, lure: 1, bait: 1 };
    seedCatch('bass', 2.84, 85);
    seedCatch('trout', 1.42, 37);
    seedCatch('bluegill', 0.61, 9);
    seedCatch('koi', 2.2, 97);
    const fish = rollFish('channel', 'dusk', 2, () => 0.93);
    fish.species = fish.species.id === 'arowana' ? fish.species : fish.species;
    state.bobber = { x: 905, y: WATER_Y + 52 };
    startFight(state, forceSpecies('catfish', 6.8, 231));
    state.fight.x = 905;
    state.fight.y = WATER_Y - 58;
    state.fight.jumping = 1;
    state.fight.jumpT = 0.42;
    state.fight.angle = 0.34;
    state.streak = 2;
    state.contracts[0].done = true;
    state.splashes.push({ x: 905, y: WATER_Y + 40, t: 0.3, big: true });
    state.fight.tension = 0.63;
    state.fight.stamina = 0.62;
    state.fight.behavior = 'Jumping!';
    state.depth = 2; state.wind = 1;
    state.fight.dist = 0.52;
    state.fight.vx = -120;
    say('Hooked! Hold to reel — keep the needle in the green.');
  } else if (name === 'bite') {
    state.timeOfDay = 'dawn';
    state.spot = 'reeds';
    state.depth = 0; state.wind = -1;
    state.coins = 118; state.dayWorth = 146;
    state.gear = { rod: 1, lure: 1, bait: 1 };
    seedCatch('bluegill', 0.61, 9);
    seedCatch('trout', 1.42, 37);
    seedCatch('koi', 2.2, 97);
    state.phase = 'waiting';
    state.bobber = { x: 860, y: WATER_Y + 74 };
    state.wait = { t: 3, biteAt: 3, nibbles: [], nibbleIdx: 3, dip: 1, biting: true, biteWindow: 0.62 };
    state.hotspotHit = true;
    state.streak = 1;
    state.splashes.push({ x: 860, y: WATER_Y + 78, t: 0.25, big: true });
    say('HOTSPOT HIT! BITE — strike now!');
  } else if (name === 'cast') {
    state.timeOfDay = 'dawn';
    state.spot = 'reeds';
    state.phase = 'charging';
    state.power = 0.72;
    state.aimAngle = -0.78;
    state.coins = 64;
    state.dayWorth = 37;
    seedCatch('bluegill', 0.54, 8);
    seedCatch('trout', 1.1, 29);
    say('Aim with the mouse — release to cast into the reed beds.');
  } else if (name === 'catch') {
    state.timeOfDay = 'noon';
    state.spot = 'dock';
    state.coins = 416;
    state.dayWorth = 452;
    state.streak = 3;
    state.contracts[0].done = true;
    state.contracts[1].done = true;
    seedCatch('pike', 1.84, 66);
    seedCatch('bass', 2.84, 85);
    seedCatch('trout', 1.42, 37);
    seedCatch('koi', 4.06, 174);
    state.lastCatch = state.log[state.log.length - 1];
    state.lastCatch.isPB = true;
    state.lastCatch.perfect = true;
    state.lastCatch.hotspot = true;
    state.lastCatch.streak = 2;
    state.lastCatch.contractsDone = ['Land a fish over 3 kg +90'];
    state.lastCatch.newSpecies = true;
    state.lastCatch.albumCount = 4;
    state.lastCatch.albumBonus = 40;
    state.depth = 0;
    state.phase = 'caught';
    state.showLog = true;
    say('A Painted Koi! The day is adding up.');
  } else if (name === 'shop') {
    state.timeOfDay = 'dusk';
    state.spot = 'dock';
    state.coins = 286;
    state.dayWorth = 342;
    state.gear = { rod: 1, lure: 1, bait: 0 };
    seedCatch('bass', 3.4, 102);
    seedCatch('catfish', 4.9, 167);
    seedCatch('koi', 1.66, 73);
    state.showShop = true;
    say('Spend the day\'s coins on gear that changes the cast.');
  }
}

function forceSpecies(id, weight, value) {
  const species = SPECIES.find((s) => s.id === id) || SPECIES[0];
  return { species, weight, value, fight: species.fight };
}

function seedCatch(id, weight, value) {
  const fish = forceSpecies(id, weight, value);
  state.log.push({ name: fish.species.name, weight, value, spot: state.spot, time: state.timeOfDay, fish });
}

setupShot(params.get('shot') || '');

/** Per-frame update: phases, ambient fish, particles, clock. */
function update(dt) {
  state.t += dt;
  state.timeTimer += dt;
  if (state.timeTimer > 75 && !params.get('shot')) actions.nextTime();

  for (const s of state.shadows) {
    s.x += s.vx * dt;
    if (s.x < 470) s.vx = Math.abs(s.vx);
    if (s.x > 1230) s.vx = -Math.abs(s.vx);
  }
  state.splashes = state.splashes.filter((p) => (p.t += dt) < 0.8);
  state.ripples = state.ripples.filter((p) => (p.t += dt) < 1.6);

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    if (updateCast(state, dt)) say('Bobber down. Watch it — nibbles first, then the bite.');
  } else if (state.phase === 'waiting') {
    const result = updateWaiting(state, dt);
    if (result === 'bite') say('BITE! Click or Space — now!');
  } else if (state.phase === 'fight') {
    const result = updateFight(state, dt, state.holding);
    if (result === 'landed') {
      const entry = recordCatch(state, state.fight.fish);
      entry.contractsDone = checkContracts(state, entry);
      state.streak += 1;
      state.lastCatch = entry;
      state.phase = 'caught';
      sfx.catchChime(entry.value >= 120);
      sfx.fishSplash(true);
      say((entry.trophy ? entry.trophy.label + '! ' : 'Landed a ')
        + entry.name + ', ' + entry.weight.toFixed(2) + ' kg!'
        + (entry.newSpecies ? ' New species for the album +40!' : ''));
    } else if (result === 'snapped') {
      state.streak = 0;
      state.phase = 'idle';
      sfx.lineSnap();
      say('The line snapped! Ease off when the needle runs hot.');
    } else if (result === 'escaped') {
      state.streak = 0;
      state.phase = 'idle';
      say('Too much slack — it shook the hook.');
    }
  }
}

/** Top HUD bar: title, coins, catch count, day worth, spot, hour. */
function drawHud() {
  ctx.fillStyle = 'rgba(10,22,34,0.9)';
  roundRect(ctx, 18, 14, W - 36, 58, 14);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('🌅 Last Light Lagoon', 38, 52);
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  const items = [
    '🪙 ' + state.coins + ' coins',
    '🐟 ' + state.log.length + ' caught',
    'Day ' + state.dayWorth + '/' + state.dayGoal + ' goal',
    '📍 ' + SPOT_LABEL[state.spot],
    '🕐 ' + TIME_LABEL[state.timeOfDay],
  ];
  let x = 430;
  for (const item of items) {
    ctx.fillText(item, x, 52);
    x += ctx.measureText(item).width + 34;
  }
  // Goal progress + depth/wind chips under the HUD bar.
  ctx.fillStyle = 'rgba(10,22,34,0.75)';
  roundRect(ctx, 18, 80, 440, 30, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, 28, 101, 420, 5, 3); ctx.fill();
  ctx.fillStyle = '#57c785';
  roundRect(ctx, 28, 101, 420 * Math.min(1, state.dayWorth / state.dayGoal), 5, 3); ctx.fill();
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 16px Georgia, serif';
  const windTxt = state.wind === 0 ? 'calm' : (state.wind > 0 ? '→'.repeat(state.wind) : '←'.repeat(-state.wind));
  ctx.fillText('🎯 Day goal ' + state.dayGoal + '   ·   Depth: ' + DEPTH_LABEL[state.depth] + ' ↑↓   ·   Wind ' + windTxt, 28, 99);
  // Forecast + contract chips (right): what bites here, what pays extra.
  const biting = bitingNow(state.spot, state.timeOfDay, state.depth).slice(0, 3)
    .map((sp) => sp.name).join(' · ');
  const forecast = state.showLog ? '' : '🐠 Biting now (' + DEPTH_LABEL[state.depth] + '): ' + biting;
  ctx.font = 'bold 15px Georgia, serif';
  const fw = ctx.measureText(forecast).width + 28;
  if (forecast) {
    ctx.fillStyle = 'rgba(10,22,34,0.75)';
    roundRect(ctx, W - 18 - fw, 80, fw, 30, 9); ctx.fill();
    ctx.fillStyle = '#bfe8d8';
    ctx.fillText(forecast, W - 18 - fw + 14, 100);
  }
  const contract = nextContract(state);
  const contractTxt = (contract
    ? '📜 Contract: ' + contract.label + '  +' + contract.reward
    : '📜 All contracts done!  +240')
    + (state.streak ? '   ·   🔥 streak x' + state.streak : '')
    + '   ·   📖 Album ' + albumText(state);
  const cw = ctx.measureText(contractTxt).width + 28;
  if (!state.showShop) {
  ctx.fillStyle = 'rgba(10,22,34,0.75)';
  roundRect(ctx, 18, 116, cw, 30, 9); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(contractTxt, 32, 136);
  }
  // Bottom hint + message.
  ctx.fillStyle = 'rgba(10,22,34,0.72)';
  roundRect(ctx, 18, H - 52, W - 36, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(state.message, 38, H - 25);
  ctx.textAlign = 'right';
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#cfe8f5';
  ctx.fillText('Mouse aim · hold/release cast & reel · 1-3 spot · ↑↓ depth · L log · B shop · T time · M mute', W - 38, H - 25);
  ctx.textAlign = 'left';
}

/** Ambient fish shadows cruising under the surface. */
function drawShadows() {
  for (const s of state.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(state.t * 1.4 + s.len) * 5);
    if (s.vx < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#0d2c40';
    ctx.beginPath();
    ctx.ellipse(0, 0, s.len / 2, s.len * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s.len / 2, 0);
    ctx.lineTo(-s.len * 0.72, -s.len * 0.2);
    ctx.lineTo(-s.len * 0.72, s.len * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** Splash crowns and expanding ripple rings. */
function drawParticles() {
  for (const p of state.splashes) {
    const u = p.t / 0.8;
    ctx.strokeStyle = 'rgba(240,250,255,' + (0.85 * (1 - u)) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 14 + u * (p.big ? 74 : 44), 5 + u * 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240,250,255,' + (0.9 * (1 - u)) + ')';
    for (let i = 0; i < (p.big ? 16 : 9); i++) {
      const a = (i / 16) * Math.PI;
      const r = (p.big ? 58 : 34) * u;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * 1.4, p.y - Math.sin(a) * r * (1 - u * 0.6), 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const p of state.ripples) {
    const u = p.t / 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.4 * (1 - u)) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 10 + u * 52, 4 + u * 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** One full frame. */
function draw() {
  drawSky(ctx, W, state.timeOfDay, state.t);
  drawHills(ctx, W, state.timeOfDay);
  drawWater(ctx, W, H, state.timeOfDay, state.t);
  if (state.spot === 'channel') drawDeepChannel(ctx, state.t);
  drawShadows();
  drawLilyPads(ctx, state.timeOfDay, state.t, state.spot);
  if (!state.showShop && !state.showLog
    && (state.phase === 'idle' || state.phase === 'charging' || state.phase === 'waiting')) {
    drawHotspot(ctx, state, state.t);
  }
  drawReeds(ctx, W, state.timeOfDay, state.t, state.spot === 'reeds');
  drawDock(ctx, state.timeOfDay, state.t);

  const bend = state.phase === 'fight'
    ? 0.25 + state.fight.tension * 0.75
    : state.phase === 'charging' ? state.power * 0.35 : 0.08;
  drawAngler(ctx, state.t, state.phase === 'charging');
  const { tipX, tipY } = drawRod(ctx, state.aimAngle, bend, state.gear.rod);

  if (state.phase === 'charging') {
    drawAimArc(ctx, state);
    drawPowerMeter(ctx, state);
    const { tipX: tx, tipY: ty } = rodTip(state.aimAngle, bend);
    drawLine(ctx, tx, ty, tx + 26, ty + 44, 0.15);
  } else if (state.phase === 'casting') {
    drawLine(ctx, tipX, tipY, state.bobber.x, state.bobber.y, 0.35);
    drawBobber(ctx, state.bobber.x, state.bobber.y, 0, state.t);
  } else if (state.phase === 'waiting') {
    drawLine(ctx, tipX, tipY, state.bobber.x, state.bobber.y - 8, state.wait.biting ? 0.75 : 0.3);
    drawBobber(ctx, state.bobber.x, state.bobber.y, state.wait.dip, state.t);
    if (state.wait.biting) drawBiteMarker(ctx, state, state.t);
  } else if (state.phase === 'fight') {
    drawFightingFish(ctx, state);
    const mouth = fightMouth(state);
    drawLine(ctx, tipX, tipY, mouth.x, mouth.y, state.fight.tension);
    drawFightNameplate(ctx, state);
    drawTensionMeter(ctx, state);
  } else if (state.phase === 'caught' && state.lastCatch) {
    drawCatchCard(ctx, state);
  }

  drawParticles();
  drawForegroundReeds(ctx, W, H, state.timeOfDay, state.t);
  drawHud();
  if (state.showLog) drawLogPanel(ctx, state);
  if (state.showShop) drawShopPanel(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The day's catch: record, log panel with running worth, and the
// catch card that lands with the fish.

import { drawFish } from './fish-species.js';
import { roundRect } from './cast-and-bite.js';
import { trophyFor, albumIds, drawAlbumStrip, drawTrophySparkles } from './trophy-album.js';

/** Add a landed fish to the day log and the coin purse. */
export function recordCatch(state, fish) {
  // Stacked bonuses reward reading the water: perfect strike, hotspot
  // landing, and a clean-landing streak (reset by a snap or escape).
  const trophy = trophyFor(fish);
  const newSpecies = !albumIds(state).has(fish.species.id);
  let bonus = 1;
  if (fish.perfect) bonus += 0.15;
  if (fish.hotspot) bonus += 0.25;
  if (trophy) bonus += trophy.bonus;
  bonus += Math.min(state.streak || 0, 4) * 0.05;
  fish.value = Math.round(fish.value * bonus);
  // Album rewards: first of a species +40, completing all eight +300.
  let albumBonus = newSpecies ? 40 : 0;
  const albumCount = albumIds(state).size + (newSpecies ? 1 : 0);
  if (albumCount >= 8 && !state.albumCompletePaid) {
    albumBonus += 300;
    state.albumCompletePaid = true;
  }
  fish.value += albumBonus;
  const prevBest = Math.max(0, ...state.log.filter((e) => e.name === fish.species.name).map((e) => e.weight));
  const entry = {
    perfect: !!fish.perfect,
    hotspot: !!fish.hotspot,
    trophy,
    newSpecies,
    albumBonus,
    albumCount,
    streak: state.streak || 0,
    isPB: fish.weight > prevBest,
    name: fish.species.name,
    weight: fish.weight,
    value: fish.value,
    spot: state.spot,
    time: state.timeOfDay,
    fish,
  };
  state.log.push(entry);
  state.coins += fish.value;
  state.dayWorth += fish.value;
  return entry;
}

/** Big catch card: species portrait, weight, coins, day total. */
export function drawCatchCard(ctx, state) {
  const entry = state.lastCatch;
  if (!entry) return;
  const w = 470;
  const h = 348;
  const cx = state.showLog ? 452 : 640;
  const x = cx - w / 2;
  const y = 140;
  ctx.fillStyle = 'rgba(12,26,40,0.92)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(entry.isPB ? '★ CAUGHT — NEW PERSONAL BEST! ★' : entry.perfect ? '★ PERFECT STRIKE +15% ★' : '★ CAUGHT ★', cx, y + 38);
  const trophy = entry.trophy !== undefined ? entry.trophy : trophyFor(entry.fish);
  if (trophy) drawTrophySparkles(ctx, cx, y + 118, 250, state.t, trophy.colour);
  ctx.save();
  ctx.translate(cx, y + 118);
  drawFish(ctx, entry.fish, 250, state.t);
  ctx.restore();
  if (trophy) {
    ctx.font = 'bold 16px Georgia, serif';
    const tw = ctx.measureText(trophy.label + ' +' + Math.round(trophy.bonus * 100) + '%').width + 30;
    ctx.fillStyle = 'rgba(10,22,34,0.9)';
    roundRect(ctx, cx - tw / 2, y + 152, tw, 28, 14); ctx.fill();
    ctx.strokeStyle = trophy.colour; ctx.lineWidth = 2;
    roundRect(ctx, cx - tw / 2, y + 152, tw, 28, 14); ctx.stroke();
    ctx.fillStyle = trophy.colour;
    ctx.fillText(trophy.label + ' +' + Math.round(trophy.bonus * 100) + '%', cx, y + 172);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(entry.name, cx, y + 212);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#cfe8f5';
  ctx.fillText(entry.weight.toFixed(2) + ' kg   ·   +' + entry.value + ' coins', cx, y + 242);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('Day so far: ' + state.log.length + ' fish · ' + state.dayWorth + ' coins'
    + '  ·  📖 Album ' + (entry.albumCount || albumIds(state).size) + '/8', cx, y + 270);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const bonuses = [
    entry.perfect ? 'PERFECT+15%' : null,
    entry.hotspot ? 'HOTSPOT+25%' : null,
    entry.streak ? 'STREAK+' + (Math.min(entry.streak, 4) * 5) + '%' : null,
    entry.newSpecies ? 'NEW SPECIES+40' : null,
  ].filter(Boolean).join('  ·  ');
  if (bonuses) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#57c785';
    ctx.fillText('★ ' + bonuses + ' ★', cx, y + 294);
  }
  if (entry.contractsDone && entry.contractsDone.length) {
    ctx.font = 'bold 17px Georgia, serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('📜 CONTRACT: ' + entry.contractsDone.join(' · '), cx, y + 318);
  }
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('click or press Space to cast again', cx, y + 334);
}

/** Log panel (L): every catch today and what the day is worth. */
export function drawLogPanel(ctx, state) {
  const w = 430;
  const x = 1280 - w - 26;
  const y = 86;
  const rows = Math.min(9, state.log.length);
  const h = 128 + rows * 34 + 96 + 88;
  ctx.fillStyle = 'rgba(12,26,40,0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.8)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText("Today's Catch Log", x + 22, y + 38);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cfe8f5';
  if (!state.log.length) {
    ctx.fillText('No fish yet — the lagoon is waiting.', x + 22, y + 74);
  }
  const recent = state.log.slice(-9);
  recent.forEach((entry, i) => {
    const ry = y + 74 + i * 34;
    ctx.save();
    ctx.translate(x + 52, ry - 6);
    drawFish(ctx, entry.fish, 64, state.t + i);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(entry.name + (entry.isPB ? ' ★PB' : ''), x + 96, ry);
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = '#cfe8f5';
    ctx.fillText(entry.weight.toFixed(2) + ' kg', x + 268, ry);
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'right';
    ctx.fillText('+' + entry.value, x + w - 22, ry);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 22, y + h - 228);
  ctx.lineTo(x + w - 22, y + h - 228);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Day total: ' + state.log.length + ' fish · ' + state.dayWorth + ' / 500 goal', x + 22, y + h - 204);
  drawAlbumStrip(ctx, state, x + 22, y + h - 178, w - 44);
  // Daily contracts under the log.
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('📜 Daily Contracts', x + 22, y + h - 84);
  (state.contracts || []).forEach((c, i) => {
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = c.done ? '#57c785' : '#cfe8f5';
    ctx.fillText((c.done ? '✓ ' : '○ ') + c.label, x + 22, y + h - 58 + i * 24);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('+' + c.reward, x + w - 22, y + h - 58 + i * 24);
    ctx.textAlign = 'left';
  });
}

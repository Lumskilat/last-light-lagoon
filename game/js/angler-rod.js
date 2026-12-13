// The angler on the dock, the bending rod, the line and the bobber.

export const ANGLER_X = 300;
export const DECK_Y = 456;

/** Rod tip position for a given aim angle and bend (0..1 under load). */
export function rodTip(aimAngle, bend) {
  const handX = ANGLER_X + 34;
  const handY = DECK_Y - 78;
  const len = 235;
  const angle = aimAngle - bend * 0.55;
  return {
    handX, handY,
    tipX: handX + Math.cos(angle) * len,
    tipY: handY + Math.sin(angle) * len,
    midX: handX + Math.cos(aimAngle - bend * 0.18) * len * 0.55,
    midY: handY + Math.sin(aimAngle - bend * 0.18) * len * 0.55,
  };
}

/** Draw the angler: hat, jacket, arms to the rod handle, boots. */
export function drawAngler(ctx, t, casting) {
  const x = ANGLER_X;
  const y = DECK_Y;
  const bob = Math.sin(t * 1.8) * 1.6;
  const lean = casting ? -6 : 0;
  ctx.save();
  ctx.translate(x + lean, y + bob);
  // Legs and boots.
  ctx.fillStyle = '#33475e';
  ctx.fillRect(-13, -58, 11, 54);
  ctx.fillRect(4, -58, 11, 54);
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(-16, -6, 18, 7);
  ctx.fillRect(2, -6, 18, 7);
  // Jacket torso.
  ctx.fillStyle = '#c65f33';
  ctx.beginPath();
  ctx.moveTo(-19, -58);
  ctx.quadraticCurveTo(-23, -104, -12, -116);
  ctx.lineTo(15, -116);
  ctx.quadraticCurveTo(24, -100, 19, -58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a84e28';
  ctx.fillRect(-3, -116, 6, 58);
  // Vest pockets.
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(-16, -86, 12, 14);
  ctx.fillRect(6, -86, 12, 14);
  // Head, beard, wide-brim hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(2, -130, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e5136';
  ctx.beginPath();
  ctx.arc(8, -120, 10, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#7a6a3f';
  ctx.beginPath();
  ctx.ellipse(2, -141, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -147, 16, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#10151c';
  ctx.beginPath();
  ctx.arc(12, -132, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod handle.
  ctx.strokeStyle = '#c65f33';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(10, -106);
  ctx.quadraticCurveTo(28, -94, 34, -78 + bob * 0.4);
  ctx.stroke();
  ctx.strokeStyle = '#b0522b';
  ctx.beginPath();
  ctx.moveTo(6, -98);
  ctx.quadraticCurveTo(20, -82, 27, -70 + bob * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(34, -78 + bob * 0.4, 6, 0, Math.PI * 2);
  ctx.arc(27, -70 + bob * 0.4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Rod as a tapered curve; bend grows with line tension. */
export function drawRod(ctx, aimAngle, bend, rodTier) {
  const { handX, handY, tipX, tipY, midX, midY } = rodTip(aimAngle, bend);
  const colours = ['#8a6a44', '#5d7a8c', '#3a3f52'];
  ctx.strokeStyle = colours[rodTier] || colours[0];
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(aimAngle) * 26, handY - Math.sin(aimAngle) * 26);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // Guide rings along the rod.
  ctx.fillStyle = '#d8dee6';
  for (const u of [0.45, 0.7, 0.9]) {
    const gx = (1-u)*(1-u)*handX + 2*(1-u)*u*midX + u*u*tipX;
    const gy = (1-u)*(1-u)*handY + 2*(1-u)*u*midY + u*u*tipY;
    ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, Math.PI*2); ctx.fill();
  }
  // Reel spool.
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 12, 4.5, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY };
}

/** Fishing line from rod tip to a point, sagging when slack, taut when loaded. */
export function drawLine(ctx, tipX, tipY, endX, endY, tension) {
  const sag = (1 - tension) * 46;
  const midX = (tipX + endX) / 2;
  const midY = (tipY + endY) / 2 + sag;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = tension > 0.5 ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
}

/** Red-and-white bobber with a ripple ring; dips on a nibble or bite. */
export function drawBobber(ctx, x, y, dip, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((t * 26 + i * 17) % 34);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 80);
    ctx.beginPath();
    ctx.ellipse(x, y + 4, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const by = y + dip * 13 + Math.sin(t * 2.6) * 2;
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(x, by, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath();
  ctx.arc(x, by, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 1.6, by - 20, 3.2, 12);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, by - 21, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

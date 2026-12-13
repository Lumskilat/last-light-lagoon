// Keyboard and mouse: aim with the mouse, hold to charge and reel,
// Space mirrors the mouse, 1-3 spots (or buys in the shop), L log,
// B shop, T time, M mute.

import { unlockAudio } from './sound-synth.js';

/** Wire canvas mouse + window keyboard into the game actions. */
export function attachInput(canvas, state, actions) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    // Aim angle follows the mouse height above the water.
    const handY = 378;
    const dy = handY - p.y;
    state.aimAngle = Math.max(-1.15, Math.min(-0.12, -0.35 - dy / 620));
  });

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const p = toGameCoords(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.holding = true;
    actions.press();
  });

  window.addEventListener('pointerup', () => {
    if (state.holding) {
      state.holding = false;
      actions.release();
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (!event.repeat) {
        unlockAudio();
        state.holding = true;
        actions.press();
      }
    } else if (key === 'arrowup' || key === 'w') {
      event.preventDefault(); actions.depth(-1);
    } else if (key === 'arrowdown' || key === 's') {
      event.preventDefault(); actions.depth(1);
    } else if (key === 'arrowleft' || key === 'a') {
      actions.spot(-1);
    } else if (key === 'arrowright' || key === 'd') {
      actions.spot(1);
    } else if (key === '1' || key === '2' || key === '3') {
      actions.numberKey(Number(key));
    } else if (key === 'l') {
      actions.toggleLog();
    } else if (key === 'b') {
      actions.toggleShop();
    } else if (key === 't') {
      actions.nextTime();
    } else if (key === 'm') {
      actions.toggleMute();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'spacebar') {
      state.holding = false;
      actions.release();
    }
  });
}

// Synthesized sound: every plip, splash and reel click is made with
// WebAudio oscillators and filtered noise. No audio files, no network.

let ctx = null;
let muted = false;

/** Create the audio context on the first user gesture. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
  gain.gain.setValueAtTime(gainPeak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, gainPeak) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

/** Rod whoosh as the cast leaves. */
export function castWhoosh() {
  noiseBurst(0.28, 2400, 0.12);
}

/** Bobber landing: a soft plip. */
export function bobberPlip() {
  tone(620, 240, 0.16, 'sine', 0.16);
}

/** A nibble: two tiny taps. */
export function nibbleTap() {
  tone(900, 700, 0.05, 'triangle', 0.07);
  setTimeout(() => tone(980, 760, 0.05, 'triangle', 0.07), 110);
}

/** The bite: a bright chirp the player reacts to. */
export function biteChirp() {
  tone(1250, 1750, 0.14, 'triangle', 0.2);
}

/** Hook set: line snaps taut. */
export function hookSnap() {
  noiseBurst(0.12, 3600, 0.16);
  tone(300, 520, 0.1, 'square', 0.05);
}

/** One reel click while winding. */
export function reelClick() {
  tone(2100, 1600, 0.03, 'square', 0.045);
}

/** Fish breaking the surface. */
export function fishSplash(big) {
  noiseBurst(big ? 0.5 : 0.3, big ? 1100 : 1500, big ? 0.3 : 0.18);
}

/** Line parting when tension maxes out. */
export function lineSnap() {
  tone(1500, 180, 0.22, 'sawtooth', 0.14);
}

/** Catch landed: a small two-note chime, bigger for rare fish. */
export function catchChime(rare) {
  tone(660, 660, 0.16, 'triangle', 0.16);
  setTimeout(() => tone(990, 990, 0.24, 'triangle', 0.16), 130);
  if (rare) setTimeout(() => tone(1320, 1320, 0.34, 'triangle', 0.16), 280);
}

/** Coin spent or earned in the shop. */
export function coinClink() {
  tone(1900, 2400, 0.09, 'sine', 0.12);
}

// audio.js — small synthesized sound effects; no audio files, no network.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  move() { tone(330, 0.09, 'triangle', 0.04, 120); },
  hit() { tone(160, 0.16, 'sawtooth', 0.09, -90); },
  miss() { tone(880, 0.12, 'sine', 0.05, -420); },
  heal() { tone(523, 0.18, 'sine', 0.06); setTimeout(() => tone(784, 0.22, 'sine', 0.06), 90); },
  zap() { tone(1200, 0.14, 'square', 0.05, -900); },
  slam() { tone(70, 0.4, 'sine', 0.16, -30); },
  death() { tone(220, 0.35, 'triangle', 0.08, -160); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 130)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 160)); },
};

// rng.js — a tiny seeded random source so battles and screenshots are reproducible.
let seed = 1;
export function seedRng(s) { seed = (s >>> 0) || 1; }
export function rand() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return ((seed >>> 0) % 100000) / 100000;
}
export function randInt(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
export function pick(list) { return list[Math.floor(rand() * list.length)]; }
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

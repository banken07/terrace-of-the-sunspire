// board.js — terrain queries, Dijkstra movement ranges, line of sight and attack ranges.
import { COLS, ROWS, TERRAIN } from './config.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const tileAt = (G, x, y) => (inBoard(x, y) ? G.grid[y][x] : '#');
export const terrainAt = (G, x, y) => TERRAIN[tileAt(G, x, y)];
export const unitAt = (G, x, y) => G.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
export const foesOf = (G, u) => G.units.filter(v => v.hp > 0 && v.team !== u.team);
export const alliesOf = (G, u) => G.units.filter(v => v.hp > 0 && v.team === u.team && v !== u);

// Movement range: Dijkstra over terrain costs. Allies can be passed through,
// enemies block, nobody may stop on an occupied tile.
export function moveRange(G, u) {
  const best = new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, from: null }]]);
  const queue = [{ x: u.x, y: u.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const step = terrainAt(G, x, y).move;
      if (step >= 99) continue;
      const occ = unitAt(G, x, y);
      if (occ && occ.team !== u.team) continue;
      const cost = cur.cost + step;
      if (cost > u.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  for (const [k, t] of best) {
    const occ = unitAt(G, t.x, t.y);
    if (occ && occ !== u) best.delete(k);
  }
  return best;
}

export function pathTo(range, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && range.has(k)) {
    const t = range.get(k);
    path.unshift({ x: t.x, y: t.y });
    k = t.from;
  }
  return path;
}

// Bresenham line of sight: walls block, units and trees do not.
export function hasLineOfSight(G, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === b.x && y === b.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === b.x && y === b.y) break;
    if (tileAt(G, x, y) === '#') return false;
  }
  return true;
}

// Effective weapon range, widened by high ground for ranged classes.
export function weaponRange(G, u) {
  let [lo, hi] = u.range;
  if (hi >= 2 && tileAt(G, u.x, u.y) === 'H') hi += 1;
  return [lo, hi];
}

export function canHitFrom(G, u, from, target) {
  const [lo, hi] = weaponRange(G, { ...u, x: from.x, y: from.y });
  const d = Math.abs(from.x - target.x) + Math.abs(from.y - target.y);
  if (d < lo || d > hi) return false;
  if (d > 1 && !hasLineOfSight(G, from, target)) return false;
  return true;
}

export function attackTiles(G, u, from = u) {
  const [lo, hi] = weaponRange(G, { ...u, x: from.x, y: from.y });
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(from.x - x) + Math.abs(from.y - y);
    if (d >= lo && d <= hi && tileAt(G, x, y) !== '#' && (d <= 1 || hasLineOfSight(G, from, { x, y }))) out.push({ x, y });
  }
  return out;
}

// Tiles an enemy could strike next activation: move range union attack range.
export function threatTiles(G, u) {
  const seen = new Set();
  for (const t of moveRange(G, u).values())
    for (const a of attackTiles(G, u, t)) seen.add(key(a.x, a.y));
  return seen;
}

export function flankBonus(G, attacker, target) {
  // +3 damage when an ally of the attacker stands opposite the target.
  const dx = Math.sign(target.x - attacker.x), dy = Math.sign(target.y - attacker.y);
  if (!dx && !dy) return 0;
  const opp = unitAt(G, target.x + dx, target.y + dy);
  return opp && opp.team === attacker.team && opp !== attacker ? 3 : 0;
}

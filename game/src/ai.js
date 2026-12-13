// ai.js — enemy planning: score every reachable tile and shot, take the best.
// Enemies value kills, expected damage, cover and high ground, and avoid
// standing in the boss's telegraphed slam.
import { moveRange, pathTo, canHitFrom, tileAt, terrainAt, dist, key } from './board.js';
import { forecast } from './combat.js';

export function planEnemyActivation(G, u) {
  const heroes = G.units.filter(v => v.team === 'hero' && v.hp > 0);
  if (!heroes.length) return { type: 'wait' };

  // The boss periodically telegraphs an eclipse slam instead of attacking.
  if (u.cls === 'boss' && G.round % 2 === 0 && !G.slamTiles.length) {
    let best = null;
    for (const h of heroes) {
      const tiles = [];
      for (let y = h.y - 1; y <= h.y + 1; y++)
        for (let x = h.x - 1; x <= h.x + 1; x++)
          if (x >= 0 && y >= 0 && x < 12 && y < 9 && tileAt(G, x, y) !== '#') tiles.push({ x, y });
      const caught = heroes.filter(v => tiles.some(t => t.x === v.x && t.y === v.y)).length;
      if (!best || caught > best.caught) best = { tiles, caught };
    }
    if (best && best.caught >= 1) return { type: 'slam-telegraph', tiles: best.tiles };
  }

  const range = moveRange(G, u);
  const slam = new Set(G.slamTiles.map(t => key(t.x, t.y)));
  let best = null;
  for (const tile of range.values()) {
    let score = 0;
    const terr = tileAt(G, tile.x, tile.y);
    score += terrainAt(G, tile.x, tile.y).cover * 0.12;
    if (terr === 'H') score += 3;
    if (terr === 'W') score -= 4;
    if (slam.has(key(tile.x, tile.y))) score -= 30;
    const nearest = Math.min(...heroes.map(h => dist(tile, h)));
    score -= nearest * 1.6;                       // close the distance
    score -= tile.cost * 0.15;                    // prefer not to wander
    let target = null, shot = 0;
    for (const h of heroes) {
      if (!canHitFrom(G, u, tile, h)) continue;
      const ghost = { ...u, x: tile.x, y: tile.y };
      const f = forecast(G, ghost, h, { noCounter: true });
      let value = f.dmg * f.hit / 100;
      if (f.lethal) value += 40;                  // finish wounded heroes
      value += (1 - h.hp / h.maxHp) * 6;          // focus the weak
      if (h.cls === 'cleric') value += 4;          // kill the healer first
      const counterRisk = canHitFrom(G, h, h, ghost)
        ? Math.max(1, h.atk - u.def) * 0.5 : 0;
      value -= counterRisk * 0.35;
      if (value > shot) { shot = value; target = h; }
    }
    score += shot * 2.2;
    if (!best || score > best.score) best = { score, tile, target };
  }
  if (!best) return { type: 'wait' };
  return {
    type: 'act',
    moveTo: { x: best.tile.x, y: best.tile.y },
    path: pathTo(range, best.tile.x, best.tile.y),
    targetId: best.target ? best.target.id : null,
  };
}

// Boss slam resolution at the start of the boss's next activation.
export function resolveSlam(G) {
  const fx = [], log = [];
  for (const t of G.slamTiles) fx.push({ kind: 'slam', x: t.x, y: t.y });
  for (const u of G.units.filter(v => v.hp > 0)) {
    if (G.slamTiles.some(t => t.x === u.x && t.y === u.y)) {
      const dmg = u.team === 'hero' ? 12 : 8;
      u.hp = Math.max(0, u.hp - dmg);
      fx.push({ kind: 'text', x: u.x, y: u.y, text: 'SLAM -' + dmg, color: '#ff7043', big: true });
      log.push(`The eclipse slam crushes ${u.name} for ${dmg}.`);
    }
  }
  G.slamTiles = [];
  return { fx, log };
}

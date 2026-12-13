// state.js — campaign state, map loading and the initiative turn order.
import { HEROES, ENEMIES, MAPS, BOONS } from './config.js';
import { tileAt } from './board.js';
import { shuffle } from './rng.js';

export const G = {
  screen: 'title',        // title | battle | boon | victory | defeat | help
  mapIndex: 0, grid: [], units: [], round: 1,
  queue: [], activeId: null, moved: false, acted: false,
  selected: null, hover: null, mode: 'move', // move | attack | ability
  forecast: null, forecastTarget: null,
  log: [], fx: [], banner: null, boons: [], boonChoices: [],
  stats: { kills: 0, damage: 0, turns: 0, heroesLost: 0 },
  showThreat: false, muted: false, busy: false, undo: null,
  slamTiles: [], message: '',
};

let nextId = 1;
function makeUnit(base, team, x, y, boons) {
  const u = { ...base, id: nextId++, team, x, y, px: x, py: y, ward: 0, cd: 0, hitBonus: 0 };
  if (team === 'hero') {
    for (const b of boons) {
      if (b === 'edge') u.atk += 2;
      if (b === 'boots') u.move += 1;
      if (b === 'heart') u.hp += 8;
      if (b === 'ward') u.def += 2;
      if (b === 'swift') u.spd += 2;
      if (b === 'focus') u.hitBonus += 10;
    }
  }
  u.maxHp = u.hp;
  return u;
}

export function newCampaign() {
  G.mapIndex = 0;
  G.boons = [];
  G.stats = { kills: 0, damage: 0, turns: 0, heroesLost: 0 };
  loadMap(0);
}

export function loadMap(index) {
  const map = MAPS[index];
  G.mapIndex = index;
  G.grid = map.grid.map(row => row.split(''));
  G.units = [];
  map.heroes.forEach(([x, y], i) => G.units.push(makeUnit(HEROES[i], 'hero', x, y, G.boons)));
  const scale = index; // later maps hit a little harder
  for (const [kind, x, y] of map.foes) {
    const base = { ...ENEMIES[kind] };
    if (kind !== 'boss') { base.hp += scale * 2; }
    G.units.push(makeUnit(base, 'foe', x, y, []));
  }
  G.round = 1;
  G.log = [map.intro];
  G.fx = []; G.slamTiles = []; G.undo = null;
  G.screen = 'battle';
  startRound();
  G.banner = { title: map.name, sub: map.objective, until: performance.now() + 2600 };
}

// Initiative: every living unit activates once per round, fastest first.
export function startRound() {
  G.queue = G.units.filter(u => u.hp > 0)
    .sort((a, b) => b.spd - a.spd || (a.team === 'hero' ? -1 : 1))
    .map(u => u.id);
  advanceQueue();
}

export const activeUnit = () => G.units.find(u => u.id === G.activeId) || null;
export const heroesAlive = () => G.units.filter(u => u.team === 'hero' && u.hp > 0);
export const foesAlive = () => G.units.filter(u => u.team === 'foe' && u.hp > 0);

export function advanceQueue() {
  G.moved = false; G.acted = false; G.mode = 'move';
  G.forecast = null; G.forecastTarget = null; G.undo = null;
  while (G.queue.length) {
    const id = G.queue.shift();
    const u = G.units.find(v => v.id === id);
    if (u && u.hp > 0) {
      G.activeId = id;
      G.selected = u;
      if (u.cd > 0) u.cd--;
      if (tileAt(G, u.x, u.y) === 'S' && u.hp < u.maxHp) {
        const healed = Math.min(6, u.maxHp - u.hp);
        u.hp += healed;
        G.fx.push({ kind: 'heal', x: u.x, y: u.y });
        G.fx.push({ kind: 'text', x: u.x, y: u.y, text: 'shrine +' + healed, color: '#8effa1' });
        pushLog(`${u.name} rests at the sun shrine (+${healed} HP).`);
      }
      return u;
    }
  }
  // Round over.
  G.round++;
  G.stats.turns = G.round;
  const map = MAPS[G.mapIndex];
  if (map.turnLimit && G.round > map.turnLimit && foesAlive().some(u => u.cls === 'boss')) {
    G.screen = 'defeat';
    G.message = 'The eclipse completed. Vesskar swallowed the dawn on turn ' + map.turnLimit + '.';
    return null;
  }
  startRound();
  return activeUnit();
}

export function pushLog(line) {
  G.log.unshift(line);
  if (G.log.length > 40) G.log.length = 40;
}

export function checkBattleEnd() {
  if (foesAlive().length === 0) {
    if (G.mapIndex >= MAPS.length - 1) {
      G.screen = 'victory';
      G.message = 'Vesskar shatters like a dropped eclipse. Dawn returns to the Sunspire.';
    } else {
      G.boonChoices = shuffle(BOONS.filter(b => !G.boons.includes(b.id))).slice(0, 3);
      G.screen = 'boon';
    }
    return true;
  }
  if (heroesAlive().length === 0) {
    G.screen = 'defeat';
    G.message = 'The terrace watch has fallen. The husks keep the dawn — this time.';
    return true;
  }
  return false;
}

export function chooseBoon(id) {
  G.boons.push(id);
  loadMap(G.mapIndex + 1);
}

export function saveCampaign() {
  try {
    localStorage.setItem('sunspire-save', JSON.stringify({
      mapIndex: G.mapIndex, boons: G.boons, stats: G.stats,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
export function loadCampaign() {
  try {
    const raw = localStorage.getItem('sunspire-save');
    if (!raw) return false;
    const s = JSON.parse(raw);
    G.boons = s.boons || [];
    G.stats = s.stats || G.stats;
    loadMap(Math.min(s.mapIndex || 0, MAPS.length - 1));
    return true;
  } catch (e) { return false; }
}
export function hasSave() {
  try { return !!localStorage.getItem('sunspire-save'); } catch (e) { return false; }
}

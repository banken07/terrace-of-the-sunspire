// shots.js — staged, real game states for the four dossier screenshots.
// Each scene is built with the game's own map loader and forecast code.
import { G, loadMap } from './state.js';
import { forecast } from './combat.js';
import { BOONS } from './config.js';

function place(name, x, y, hp) {
  const u = G.units.find(v => v.name.startsWith(name));
  if (!u) return null;
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp != null) u.hp = hp;
  return u;
}
function activate(u, actedNames = []) {
  G.activeId = u.id;
  G.selected = u;
  G.moved = false; G.acted = false; G.busy = false; G.banner = null;
  G.queue = G.units.filter(v => v.hp > 0 && v !== u && !actedNames.some(n => v.name.startsWith(n)))
    .sort((a, b) => b.spd - a.spd).map(v => v.id);
}
const fxAt = (list) => list.map(f => ({ ...f, born: performance.now() - 150 }));

export function stageShot(n) {
  if (n === 1) {
    loadMap(0);
    place('Mira', 5, 4, 24); place('Tobin', 6, 5, 35); place('Sef', 8, 1, 24);
    place('Ilya', 4, 6, 19); place('Noor', 5, 6, 26);
    const raider = place('Husk Raider', 10, 2, 17);
    place('Husk Archer', 10, 0, 20);
    G.units.filter(u => u.name === 'Husk Raider')[1] && Object.assign(
      G.units.filter(u => u.name === 'Husk Raider')[1], { x: 9, y: 5, px: 9, py: 5, hp: 21 });
    const sef = G.units.find(u => u.name === 'Sef');
    activate(sef, ['Husk Archer']);
    G.mode = 'attack';
    G.hover = { x: raider.x, y: raider.y }; G.hoverUnit = null;
    G.forecastTarget = raider;
    G.forecast = forecast(G, sef, raider);
    G.round = 3;
    G.log = ['Mira holds the sun shrine and heals at dawn.',
      'Tobin shoved a raider into the pines. Sef has the high terrace.',
      'Forecast first: cover, high ground and counters are all named.'];
  } else if (n === 2) {
    loadMap(1);
    place('Mira', 4, 3, 27); place('Tobin', 5, 4, 38); place('Sef', 2, 2, 22);
    place('Ilya', 4, 5, 23); place('Noor', 3, 6, 24);
    const brute = G.units.find(u => u.cls === 'brute');
    Object.assign(brute, { x: 7, y: 4, px: 7, py: 4, hp: 31 });
    const raider = G.units.find(u => u.name === 'Husk Raider');
    Object.assign(raider, { x: 8, y: 3, px: 8, py: 3, hp: 19 });
    const acolyte = G.units.find(u => u.cls === 'mage' && u.team === 'foe');
    Object.assign(acolyte, { x: 8, y: 5, px: 8, py: 5, hp: 21 });
    const ilya = G.units.find(u => u.name === 'Ilya');
    activate(ilya, ['Husk Archer']);
    G.mode = 'ability';
    G.hover = { x: brute.x, y: brute.y }; G.hoverUnit = null;
    G.forecastTarget = brute;
    const f = forecast(G, ilya, brute, { noCounter: true });
    G.forecast = { ...f, label: f.dmg + ' + arc', hit: 100,
      notes: ['chains to Husk Raider and Ash Acolyte'], counter: null, lethal: false };
    G.fx = fxAt([
      { kind: 'beam', from: ilya, to: brute, color: '#b388ff' },
      { kind: 'beam', from: brute, to: raider, color: '#b388ff' },
      { kind: 'beam', from: raider, to: acolyte, color: '#b388ff' },
      { kind: 'text', x: 7, y: 4, text: '-8', color: '#ffd54f', big: true },
      { kind: 'text', x: 8, y: 3, text: '-6 arc', color: '#d1b3ff' },
      { kind: 'text', x: 8, y: 5, text: 'MISS — pine cover', color: '#ffffff' },
    ]);
    G.round = 4;
    G.log = ['The brute holds the floodgate bridge — a perfect lightning rod.',
      'Chain Lightning arcs to two more foes within 2 tiles.',
      'Wading the floodwater costs 3 move and -10 hit.'];
  } else if (n === 3) {
    loadMap(2);
    place('Mira', 7, 4, 22); place('Tobin', 7, 5, 30); place('Sef', 3, 3, 18);
    place('Ilya', 4, 6, 16); place('Noor', 5, 5, 21);
    const boss = place('Vesskar', 9, 4, 44);
    G.slamTiles = [];
    for (let y = 3; y <= 5; y++) for (let x = 6; x <= 8; x++) G.slamTiles.push({ x, y });
    const mira = G.units.find(u => u.name === 'Mira');
    activate(mira, []);
    G.mode = 'attack';
    G.hover = { x: boss.x, y: boss.y }; G.hoverUnit = null;
    G.forecastTarget = boss;
    G.forecast = forecast(G, mira, boss);
    G.round = 7;
    G.fx = fxAt([{ kind: 'text', x: 7, y: 3, text: 'SLAM INCOMING', color: '#ff7043', big: true }]);
    G.log = ['Vesskar telegraphs his eclipse slam in hatched red.',
      'It lands for 12 at the start of his next activation — move out!',
      'Defeat him before turn 12 or the eclipse completes.'];
    void boss;
  } else if (n === 4) {
    loadMap(0);
    place('Mira', 7, 4, 24); place('Tobin', 8, 5, 33); place('Sef', 8, 1, 20);
    place('Ilya', 6, 6, 19); place('Noor', 7, 6, 26);
    for (const u of G.units.filter(v => v.team === 'foe')) u.hp = 0;
    G.stats = { kills: 6, damage: 148, turns: 5, heroesLost: 0 };
    G.round = 5;
    G.boonChoices = [BOONS[0], BOONS[1], BOONS[3]];
    G.screen = 'boon';
    G.banner = null; G.busy = false;
  }
}

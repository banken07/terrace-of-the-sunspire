// shots.js — staged, real game states for the four dossier screenshots.
// v2: every shot is a packed battle board — grid, all five hero
// silhouettes, foes, range overlays, turn order, objective and a live
// forecast. Each scene is built with the game's own map loader and
// forecast code, deterministically (fixed placements, no RNG).
import { G, loadMap } from './state.js';
import { forecast } from './combat.js';

function place(name, x, y, hp) {
  const u = G.units.find(v => v.name.startsWith(name));
  if (!u) return null;
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp != null) u.hp = hp;
  return u;
}
// Place the i-th foe (spawn order in config) — duplicates share names.
function placeFoe(i, x, y, hp) {
  const u = G.units.filter(v => v.team === 'foe')[i];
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
// FX born in the future stay at full alpha for the screenshot frame.
const fxAt = (list) => list.map(f => ({ ...f, born: performance.now() + 60000 }));

export function stageShot(n) {
  if (n === 1) {
    // Forecast attack: Sef on the high terrace, move range + red attack
    // range + exact forecast with named modifiers, whole squad in frame.
    loadMap(0);
    place('Mira', 5, 4, 24); place('Tobin', 6, 5, 35); place('Sef', 8, 1, 24);
    place('Ilya', 3, 5, 19); place('Noor', 4, 7, 26);
    const raider = placeFoe(0, 10, 2, 17);       // Husk Raider
    placeFoe(1, 9, 5, 21);                        // Husk Raider
    placeFoe(2, 11, 1, 20);                       // Husk Archer
    placeFoe(3, 8, 6, 26);                        // Husk Raider
    placeFoe(4, 11, 5, 21);                       // Ash Acolyte
    placeFoe(5, 9, 7, 15);                        // Husk Archer
    const sef = G.units.find(u => u.name === 'Sef');
    activate(sef, ['Husk Archer']);
    G.mode = 'attack';
    G.hover = { x: raider.x, y: raider.y }; G.hoverUnit = null;
    G.forecastTarget = raider;
    G.forecast = forecast(G, sef, raider);
    G.round = 3;
    G.log = ['Sef takes the high terrace — +2 damage, +1 range.',
      'Forecast first: cover, high ground and counters are all named.'];
  } else if (n === 2) {
    // Chain Lightning across the floodgate bridge, arcs drawn live.
    loadMap(1);
    place('Mira', 4, 4, 27); place('Tobin', 5, 4, 38); place('Sef', 2, 2, 22);
    place('Ilya', 5, 3, 23); place('Noor', 3, 6, 24);
    const brute = placeFoe(0, 7, 4, 31);          // Husk Brute on the choke
    const raider = placeFoe(1, 8, 3, 19);         // Husk Raider
    placeFoe(2, 10, 2, 18);                       // Husk Archer
    const acolyte = placeFoe(3, 8, 5, 21);        // Ash Acolyte
    placeFoe(4, 9, 6, 22);                        // Husk Raider
    placeFoe(5, 11, 6, 20);                       // Husk Archer
    placeFoe(6, 10, 4, 36);                       // Husk Brute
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
      { kind: 'burst', x: brute.x, y: brute.y, color: '#d1b3ff' },
    ]);
    G.round = 4;
    G.log = ['The brute holds the floodgate bridge — a perfect lightning rod.',
      'Chain Lightning arcs to two more foes within 2 tiles.'];
  } else if (n === 3) {
    // Boss slam telegraph: Mira inside the hatched red, move range open,
    // forecast on Vesskar himself — escape or strike?
    loadMap(2);
    place('Mira', 7, 4, 22); place('Tobin', 7, 5, 30); place('Sef', 2, 3, 18);
    place('Ilya', 3, 6, 16); place('Noor', 4, 5, 21);
    const boss = placeFoe(0, 9, 4, 44);           // Vesskar
    placeFoe(1, 10, 2, 19);                       // Ash Acolyte
    placeFoe(2, 10, 6, 21);                       // Ash Acolyte
    placeFoe(3, 8, 3, 20);                        // Husk Raider
    placeFoe(4, 8, 5, 24);                        // Husk Raider
    placeFoe(5, 11, 4, 17);                       // Husk Archer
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
      'It lands for 12 at his next activation — move out or strike first!'];
  } else if (n === 4) {
    // Squad vs the Sun-Eater: Sef's Arrow Volley paints a 3x3 purple
    // zone over Vesskar while his slam telegraph burns beside it.
    loadMap(2);
    place('Mira', 7, 4, 20); place('Tobin', 7, 5, 28); place('Sef', 5, 4, 18);
    place('Ilya', 4, 6, 15); place('Noor', 6, 6, 22);
    const boss = placeFoe(0, 9, 4, 31);           // Vesskar, bloodied
    placeFoe(1, 10, 2, 14);                       // Ash Acolyte
    placeFoe(2, 10, 6, 21);                       // Ash Acolyte
    placeFoe(3, 8, 3, 12);                        // Husk Raider in the volley
    placeFoe(4, 8, 5, 16);                        // Husk Raider in the volley
    placeFoe(5, 11, 4, 17);                       // Husk Archer
    G.slamTiles = [];
    for (let y = 3; y <= 5; y++) for (let x = 6; x <= 8; x++) G.slamTiles.push({ x, y });
    const sef = G.units.find(u => u.name === 'Sef');
    activate(sef, ['Husk Archer']);
    G.mode = 'ability';
    G.hover = { x: boss.x, y: boss.y }; G.hoverUnit = null;
    G.forecastTarget = boss;
    const f = forecast(G, sef, boss, { noCounter: true, half: true });
    G.forecast = { ...f, notes: ['3x3 area around the target', ...f.notes],
      counter: null, lethal: false };
    G.fx = fxAt([
      { kind: 'volley', x: boss.x, y: boss.y },
      { kind: 'burst', x: boss.x, y: boss.y, color: '#ffd54f' },
      { kind: 'text', x: boss.x, y: 3, text: 'ARROW VOLLEY', color: '#ffe082', big: true },
    ]);
    G.round = 9;
    G.log = ['The whole squad converges on the Sun-Eater.',
      'Arrow Volley rains on the 3x3 around Vesskar — no counterattack.'];
  }
}

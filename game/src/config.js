// config.js — every class, terrain rule and campaign map in Sunspire, as data.
// v2 layout: 75px tiles put the 12x9 board at 900px wide — 70% of the
// 1280px frame — with a slim 352px forecast panel beside it.
export const TILE = 75, COLS = 12, ROWS = 9;
export const BOARD_X = 8, BOARD_Y = 66;

export const TERRAIN = {
  '.': { name: 'Terrace grass', move: 1, cover: 0,  desc: 'Open ground. No bonus.' },
  'R': { name: 'Sun road',      move: 1, cover: 0,  desc: 'Fast stone road. +5 hit here.' },
  'F': { name: 'Pine cover',    move: 2, cover: 25, desc: 'Forest: attackers suffer -25 hit. Slow to enter.' },
  'H': { name: 'High terrace',  move: 2, cover: 10, desc: 'High ground: +2 damage, +1 range for bows and magic.' },
  'W': { name: 'Floodwater',    move: 3, cover: 0,  desc: 'Deep water: very slow, -10 hit while standing in it.' },
  'B': { name: 'Bridge',        move: 1, cover: 0,  desc: 'A narrow crossing. Hold the choke point.' },
  'S': { name: 'Sun shrine',    move: 1, cover: 10, desc: 'Shrine: heal 6 HP at the start of your activation.' },
  '#': { name: 'Stone wall',    move: 99, cover: 0, desc: 'Impassable. Blocks line of sight.' },
};

// Hero classes: distinct silhouettes, ranges and one signature ability each.
export const HEROES = [
  { id:'mira', name:'Mira', title:'Sunlancer', cls:'lancer', hp:34, atk:12, def:4, spd:8, move:5,
    range:[1,2], weapon:'Dawn spear', color:'#f2b134', cloak:'#0e7c86',
    ability:{ name:'Piercing Line', cd:3, desc:'Strike every enemy in a straight line up to 3 tiles. No counter.' },
    bio:'Captain of the terrace watch. Her spear reaches over the front line.' },
  { id:'tobin', name:'Tobin', title:'Rampart', cls:'knight', hp:48, atk:11, def:8, spd:4, move:4,
    range:[1,1], weapon:'Gate sword', color:'#c9d6df', cloak:'#34558b',
    ability:{ name:'Rampart Shove', cd:2, desc:'Bash an adjacent enemy 2 tiles back. Walls and water hurt: +6 damage.' },
    bio:'A walking gate. Enemies break on him; friends shelter behind him.' },
  { id:'sef', name:'Sef', title:'Kite Archer', cls:'archer', hp:27, atk:13, def:2, spd:9, move:5,
    range:[2,3], weapon:'Kite bow', color:'#7bd88f', cloak:'#2e7d4f',
    ability:{ name:'Arrow Volley', cd:3, desc:'Rain arrows on a 3x3 area at range 2-4. Half damage, no counter.' },
    bio:'Shoots from rooftops and ridge lines. Deadly from high ground.' },
  { id:'ilya', name:'Ilya', title:'Stormcaller', cls:'mage', hp:26, atk:14, def:1, spd:6, move:4,
    range:[1,2], weapon:'Storm rod', color:'#b388ff', cloak:'#5e35b1',
    ability:{ name:'Chain Lightning', cd:3, desc:'Zap a target; lightning arcs to 2 more enemies within 2 tiles.' },
    bio:'Reads weather like scripture and answers with thunder.' },
  { id:'noor', name:'Noor', title:'Dawnmender', cls:'cleric', hp:29, atk:8, def:3, spd:7, move:5,
    range:[1,2], weapon:'Sun staff', color:'#ffd9a0', cloak:'#c2185b',
    ability:{ name:'Dawn Ward', cd:2, desc:'Heal an ally 12 HP and grant a 8 HP ward that absorbs damage.' },
    bio:'Keeps the squad standing. Her ward has turned whole battles.' },
];

export const ENEMIES = {
  raider:  { name:'Husk Raider',  cls:'raider',  hp:26, atk:10, def:3, spd:7, move:5, range:[1,1], weapon:'Rust axe',    color:'#e05d44', cloak:'#6d2b2b' },
  archer:  { name:'Husk Archer',  cls:'archer',  hp:20, atk:11, def:1, spd:8, move:4, range:[2,3], weapon:'Bone bow',    color:'#e08a44', cloak:'#5d4037' },
  brute:   { name:'Husk Brute',   cls:'brute',   hp:40, atk:12, def:6, spd:3, move:3, range:[1,1], weapon:'Mill hammer', color:'#c62828', cloak:'#4e2727' },
  acolyte: { name:'Ash Acolyte',  cls:'mage',    hp:21, atk:12, def:1, spd:6, move:4, range:[1,2], weapon:'Ash censer',  color:'#ba68c8', cloak:'#45224f' },
  boss:    { name:'Vesskar, the Sun-Eater', cls:'boss', hp:68, atk:14, def:6, spd:5, move:3, range:[1,2], weapon:'Eclipse maul', color:'#ff7043', cloak:'#311b4d' },
};

// Three campaign maps. Letters are TERRAIN keys; spawns are [x, y] tiles.
export const MAPS = [
  { name:'Map 1 — The Lower Terraces', objective:'Rout the husk raiding party', turnLimit:0,
    intro:'Husks have seized the rice terraces at dawn. Take the high ground, use the pines, and drive them off.',
    grid:[
      '....FF...H..',
      '.FF.....HH..',
      '....##......',
      '..F.##..FF..',
      '.....S......',
      '..FF....##..',
      '......F.##..',
      '.H......FF..',
      '.HH....F....',
    ],
    heroes:[[1,7],[2,8],[0,6],[1,5],[2,6]],
    foes:[['raider',9,2],['raider',10,4],['archer',10,1],['raider',8,6],['acolyte',11,5],['archer',9,7]] },
  { name:'Map 2 — The Floodgate', objective:'Rout the gate wardens', turnLimit:0,
    intro:'The floodgate bridge is the only crossing. Brutes hold the choke; the water punishes anyone who wades.',
    grid:[
      '....WW...FF.',
      '.F..WW..H...',
      '....WW......',
      '..F.BB..##..',
      '....BB..#S..',
      '..H.WW......',
      '....WW..F...',
      '.FF.WW....H.',
      '....WW...FF.',
    ],
    heroes:[[1,6],[2,5],[0,4],[1,3],[2,7]],
    foes:[['brute',7,4],['raider',8,3],['archer',10,2],['acolyte',9,5],['raider',8,6],['archer',11,6],['brute',10,4]] },
  { name:'Map 3 — Roof of the Sunspire', objective:'Defeat Vesskar before turn 12', turnLimit:12,
    intro:'Vesskar waits on the shrine roof, drinking the dawn. His eclipse slam is telegraphed in red — never end a turn inside it.',
    grid:[
      '..H......H..',
      '.FF..##..FF.',
      '.....##.....',
      '..F.......F.',
      '....HSSH....',
      '..F.......F.',
      '.....##.....',
      '.FF..##..FF.',
      '..H......H..',
    ],
    heroes:[[1,7],[2,8],[0,6],[1,5],[2,6]],
    foes:[['boss',9,4],['acolyte',10,2],['acolyte',10,6],['raider',8,3],['raider',8,5],['archer',11,4]] },
];

export const BOONS = [
  { id:'edge',  name:'Whetstone of Dawn', desc:'Every hero +2 attack for the rest of the campaign.' },
  { id:'boots', name:'Terrace Boots',     desc:'Every hero +1 movement for the rest of the campaign.' },
  { id:'heart', name:'Shrine Heart',      desc:'Every hero +8 max HP and heal fully now.' },
  { id:'ward',  name:'Sun Ward Charm',    desc:'Every hero +2 defence for the rest of the campaign.' },
  { id:'swift', name:'Kite Feathers',     desc:'Every hero +2 speed — act earlier in the turn order.' },
  { id:'focus', name:'Eagle Focus',       desc:'Every hero +10 hit chance for the rest of the campaign.' },
];

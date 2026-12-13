// render.js — v2 visual overhaul: the board is the star (900px of the
// 1280px frame), terrain is clean and high-contrast, and every class has
// a big, unmistakable silhouette — spear, tower shield, bow, storm hat,
// halo, axe, bone bow, hammer, censer, eclipse maul. Range overlays are
// translucent with icons, so they never hide units or terrain.
import { TILE, COLS, ROWS, BOARD_X, BOARD_Y } from './config.js';

export const tilePx = (x, y) => ({ x: BOARD_X + x * TILE, y: BOARD_Y + y * TILE });
const C = TILE / 2; // tile centre offset
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) >>> 0; return (h % 1000) / 1000; };
const INK = '#16222c'; // thick dark outline on every unit

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function poly(c, pts, fill, lw = 3) {
  c.beginPath();
  pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
  c.fillStyle = fill; c.fill();
  c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
}
function circ(c, x, y, r, fill, lw = 3) {
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.fillStyle = fill; c.fill();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
}
function line(c, x1, y1, x2, y2, col, lw) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

// --- Terrain: flat checker, one bold glyph per terrain type, no speckle.
const TILE_FILL = {
  '.': ['#93d364', '#87c75a'], 'R': ['#ecd9a3', '#e4cd90'], 'F': ['#74b95c', '#6cb254'],
  'H': ['#d3e88f', '#c7de7e'], 'W': ['#35a8dd', '#2b9bd2'], 'B': ['#c09a63', '#b48e57'],
  'S': ['#f6e3a1', '#efdb92'], '#': ['#7d8aa0', '#728198'],
};

function drawTerrain(c, G, x, y, time) {
  const { x: px, y: py } = tilePx(x, y);
  const t = G.grid[y][x];
  c.fillStyle = (TILE_FILL[t] || TILE_FILL['.'])[(x + y) % 2];
  c.fillRect(px, py, TILE, TILE);

  if (t === '.') {
    // one soft terrace contour, nothing else — units own the tile
    c.strokeStyle = 'rgba(255,255,225,0.28)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(px + 6, py + TILE - 16);
    c.quadraticCurveTo(px + C, py + TILE - 26, px + TILE - 6, py + TILE - 16); c.stroke();
  } else if (t === 'R') {
    c.fillStyle = 'rgba(170,135,80,0.45)';
    c.fillRect(px + 10, py + 12, 22, 14); c.fillRect(px + 42, py + 40, 22, 14);
    c.fillRect(px + 44, py + 10, 18, 12); c.fillRect(px + 12, py + 46, 18, 12);
  } else if (t === 'F') {
    // two big pines, readable at thumbnail size
    for (const [ox, oy, s] of [[24, 58, 1], [52, 50, 1.2]]) {
      c.fillStyle = '#5d3d26'; c.fillRect(px + ox - 3.5, py + oy - 8, 7, 12);
      for (let i = 0; i < 3; i++) {
        const w = (40 - i * 9) * s, ty = py + oy - 8 - i * 15 * s;
        poly(c, [[px + ox - w / 2, ty], [px + ox + w / 2, ty], [px + ox, ty - 24 * s]],
          ['#1f6b3d', '#27824a', '#31a05a'][i], 2.5);
      }
    }
  } else if (t === 'H') {
    // raised terrace: bright rim, dark cliff foot, bold up-chevrons
    c.fillStyle = 'rgba(255,255,240,0.55)'; c.fillRect(px + 3, py + 3, TILE - 6, 7);
    c.fillStyle = 'rgba(110,125,55,0.85)'; c.fillRect(px + 3, py + TILE - 11, TILE - 6, 8);
    c.strokeStyle = '#7c8f3e'; c.lineWidth = 3; c.strokeRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9);
    c.strokeStyle = '#5f7429'; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const oy of [26, 44]) {
      c.beginPath(); c.moveTo(px + C - 15, py + oy + 8); c.lineTo(px + C, py + oy - 7);
      c.lineTo(px + C + 15, py + oy + 8); c.stroke();
    }
  } else if (t === 'W') {
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const wy = py + 24 + i * 28, off = Math.sin(time / 700 + x * 1.3 + i * 2) * 3;
      c.beginPath();
      c.moveTo(px + 10 + off, wy); c.quadraticCurveTo(px + 26 + off, wy - 8, px + 42 + off, wy);
      c.quadraticCurveTo(px + 54 + off, wy + 7, px + 66 + off, wy); c.stroke();
    }
  } else if (t === 'B') {
    c.fillStyle = 'rgba(96,64,32,0.65)';
    for (let i = 0; i < 4; i++) c.fillRect(px + 3, py + 8 + i * 17, TILE - 6, 5);
    c.fillStyle = '#7a5527';
    c.fillRect(px + 5, py + 2, 8, TILE - 4); c.fillRect(px + TILE - 13, py + 2, 8, TILE - 4);
    c.strokeStyle = INK; c.lineWidth = 2;
    c.strokeRect(px + 5, py + 2, 8, TILE - 4); c.strokeRect(px + TILE - 13, py + 2, 8, TILE - 4);
  } else if (t === 'S') {
    c.strokeStyle = '#c98f1f'; c.lineWidth = 5;
    c.beginPath(); c.arc(px + C, py + C, 24, 0, 7); c.stroke();
    circ(c, px + C, py + C, 11, '#f5b81e', 2.5);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + time / 5000;
      line(c, px + C + Math.cos(a) * 15, py + C + Math.sin(a) * 15,
        px + C + Math.cos(a) * 21, py + C + Math.sin(a) * 21, '#c98f1f', 4);
    }
  } else if (t === '#') {
    // tall dark wall block with battlements — clearly impassable
    c.fillStyle = '#54637c'; c.fillRect(px + 2, py + 12, TILE - 4, TILE - 14);
    c.fillStyle = '#93a5c0';
    for (let i = 0; i < 3; i++) c.fillRect(px + 4 + i * 25, py + 2, 17, 14);
    c.fillStyle = '#aebfd8'; c.fillRect(px + 2, py + 12, TILE - 4, 9);
    c.strokeStyle = 'rgba(22,34,44,0.75)'; c.lineWidth = 3;
    c.strokeRect(px + 2, py + 12, TILE - 4, TILE - 14);
    line(c, px + 2, py + 42, px + TILE - 2, py + 42, 'rgba(22,34,44,0.6)', 3);
    line(c, px + 26, py + 21, px + 26, py + 42, 'rgba(22,34,44,0.6)', 3);
    line(c, px + 50, py + 42, px + 50, py + TILE - 2, 'rgba(22,34,44,0.6)', 3);
  }
  c.strokeStyle = 'rgba(28,58,34,0.35)'; c.lineWidth = 1.5;
  c.strokeRect(px + 0.75, py + 0.75, TILE - 1.5, TILE - 1.5);
}

function overlayTile(c, x, y, fill, stroke, icon) {
  const { x: px, y: py } = tilePx(x, y);
  c.fillStyle = fill; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7); }
  if (icon === 'dot') circ(c, px + C, py + C, 5, 'rgba(255,255,255,0.9)', 0);
  if (icon === 'target') {
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3;
    c.beginPath(); c.arc(px + TILE - 15, py + 15, 7, 0, 7); c.stroke();
    circ(c, px + TILE - 15, py + 15, 2.5, '#fff', 0);
  }
  if (icon === 'star') {
    c.fillStyle = '#ffe082'; c.font = 'bold 20px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('✦', px + TILE - 15, py + 22);
  }
}

export function drawBoard(c, G, view, time) {
  const bw = COLS * TILE, bh = ROWS * TILE;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 22; c.shadowOffsetY = 7;
  c.fillStyle = '#1f4232';
  rr(c, BOARD_X - 6, BOARD_Y - 6, bw + 12, bh + 12, 12); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(242,177,52,0.7)'; c.lineWidth = 2.5;
  rr(c, BOARD_X - 6, BOARD_Y - 6, bw + 12, bh + 12, 12); c.stroke();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(c, G, x, y, time);

  if (view.threat) for (const k of view.threat) {
    const [x, y] = k.split(',').map(Number);
    const { x: px, y: py } = tilePx(x, y);
    c.fillStyle = 'rgba(230,50,40,0.10)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    c.strokeStyle = 'rgba(230,50,40,0.4)'; c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(px + 8, py + TILE - 8); c.lineTo(px + TILE - 8, py + 8);
    c.moveTo(px + 8, py + 26); c.lineTo(px + 26, py + 8);
    c.moveTo(px + TILE - 26, py + TILE - 8); c.lineTo(px + TILE - 8, py + TILE - 26);
    c.stroke();
  }
  if (view.moveTiles) for (const t of view.moveTiles.values())
    overlayTile(c, t.x, t.y, 'rgba(40,150,255,0.30)', 'rgba(170,225,255,0.95)', 'dot');
  if (view.attackTiles) for (const t of view.attackTiles)
    overlayTile(c, t.x, t.y, 'rgba(255,60,40,0.15)', 'rgba(255,130,105,0.9)', 'target');
  if (view.abilityTiles) for (const t of view.abilityTiles)
    overlayTile(c, t.x, t.y, 'rgba(170,80,255,0.46)', '#ffd54f', 'star');
  // boss slam telegraph: hatched red, impossible to miss
  for (const t of G.slamTiles) {
    overlayTile(c, t.x, t.y, 'rgba(255,35,25,0.42)', '#ff2d20');
    const { x: px, y: py } = tilePx(t.x, t.y);
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(px + 16, py + 16); c.lineTo(px + TILE - 16, py + TILE - 16);
    c.moveTo(px + TILE - 16, py + 16); c.lineTo(px + 16, py + TILE - 16); c.stroke();
  }
  if (view.path && view.path.length > 1) {
    c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.setLineDash([2, 11]); c.lineCap = 'round';
    c.beginPath();
    view.path.forEach((p, i) => {
      const { x: px, y: py } = tilePx(p.x, p.y);
      if (i === 0) c.moveTo(px + C, py + C); else c.lineTo(px + C, py + C);
    });
    c.stroke(); c.setLineDash([]);
  }
  if (G.hover && G.screen === 'battle') {
    const { x: px, y: py } = tilePx(G.hover.x, G.hover.y);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.5;
    rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 8); c.stroke();
  }
  const sorted = [...G.units].filter(u => u.hp > 0).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, G, u, time);
  drawFx(c, G, time);
}

// --- Unit figures. One bespoke silhouette per class, drawn big: the body
// fills most of the 75px tile and weapons/headgear break past the
// shoulders, so classes read apart even in a 256px thumbnail. `u` only
// needs cls/team/color/cloak, so UI portraits reuse the same figure.
function drawFigure(c, u, flash, time) {
  const F = (col) => flash ? '#ffffff' : col;
  const skin = F(u.team === 'hero' ? '#f4c48d' : '#c9b8a6');
  const foe = u.team !== 'hero';
  // boots
  c.fillStyle = F('#33302c');
  c.fillRect(-13, 18, 10, 9); c.fillRect(3, 18, 10, 9);
  c.strokeStyle = INK; c.lineWidth = 2.5;
  c.strokeRect(-13, 18, 10, 9); c.strokeRect(3, 18, 10, 9);

  if (u.cls === 'lancer') {
    // Mira: teal cape, gold cuirass, sun-disc shield, huge diagonal spear
    poly(c, [[-8, -12], [-26, 2], [-20, 26], [-6, 20]], F(u.cloak));
    poly(c, [[-13, -13], [13, -13], [10, 14], [14, 24], [-14, 24], [-10, 14]], F(u.color));
    poly(c, [[-13, -13], [0, -13], [0, 24], [-14, 24], [-10, 14]], F('#d98f16'), 0);
    circ(c, 0, -20, 11, skin);
    c.beginPath(); c.arc(0, -21, 12, Math.PI, 0); c.closePath();
    c.fillStyle = F('#f2b134'); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    poly(c, [[-2, -33], [10, -42], [16, -34], [4, -29]], F('#e23b3b')); // plume
    circ(c, -19, 2, 14, F('#f7c948')); // sun shield
    circ(c, -19, 2, 6.5, F('#e07b1f'), 2.5);
    line(c, 8, 22, 30, -34, F('#6d4c2f'), 5.5); // spear shaft
    poly(c, [[30, -50], [38, -30], [23, -28]], F('#eef3f6'));
    poly(c, [[27, -26], [14, -16], [24, -12]], F('#e23b3b'), 2.5); // pennant
  } else if (u.cls === 'knight') {
    // Tobin: tower shield IS the silhouette, plumed helm, raised sword
    poly(c, [[-16, -10], [-30, 26], [-12, 26]], F(u.cloak));
    poly(c, [[-4, -13], [16, -13], [15, 22], [-3, 22]], F('#8fa9bd'));
    circ(c, 5, -20, 11, skin);
    c.beginPath(); c.arc(5, -21, 12.5, Math.PI, 0); c.lineTo(17.5, -13); c.lineTo(-7.5, -13);
    c.closePath(); c.fillStyle = F('#c9d6df'); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    line(c, 1, -18, 10, -18, INK, 3.5); // visor slit
    poly(c, [[-1, -33], [5, -45], [12, -33], [6, -30]], F('#f2b134')); // plume
    c.fillStyle = F('#34558b'); rr(c, -30, -16, 30, 44, 7); c.fill();
    c.strokeStyle = F('#ffd54f'); c.lineWidth = 4; rr(c, -27, -13, 24, 38, 6); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3; rr(c, -30, -16, 30, 44, 7); c.stroke();
    circ(c, -15, 4, 8, F('#ffd54f'), 2.5); // sun boss
    line(c, -15, -8, -15, 16, F('#ffd54f'), 4);
    line(c, 16, 6, 27, -20, F('#eef3f6'), 6); // sword blade
    poly(c, [[27, -32], [32, -18], [22, -17]], F('#eef3f6'), 2.5);
    line(c, 12, 10, 20, 2, F('#f2b134'), 4.5); // crossguard
  } else if (u.cls === 'archer' && !foe) {
    // Sef: pointed green hood, quiver of arrows, oversized bow
    poly(c, [[-15, -6], [-24, 24], [-8, 24]], F('#256b43'));
    for (let i = 0; i < 3; i++) { // quiver arrows over the left shoulder
      line(c, -14 - i * 4, -8, -22 - i * 4, -26, F('#8a6238'), 3);
      poly(c, [[-22 - i * 4, -26], [-28 - i * 4, -32], [-17 - i * 4, -31]], F('#ffd54f'), 2);
    }
    poly(c, [[-12, -12], [12, -12], [9, 22], [-9, 22]], F(u.cloak));
    poly(c, [[-12, -12], [12, -12], [10, 2], [-10, 2]], F(u.color), 0);
    circ(c, 0, -19, 10.5, skin);
    poly(c, [[-14, -24], [13, -26], [2, -46], [-6, -34]], F('#2e9e5b')); // hood peak
    c.strokeStyle = F('#6d4c2f'); c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.arc(16, -4, 27, -1.3, 1.3); c.stroke(); // bow limbs
    const ex = 16 + Math.cos(1.3) * 27, ey = Math.sin(1.3) * 27;
    line(c, ex, -4 - ey, ex, -4 + ey, F('#f5f5f5'), 2); // string
    line(c, 2, -4, 36, -4, F('#8a6238'), 3.5); // nocked arrow
    poly(c, [[36, -4], [28, -9], [28, 1]], F('#eef3f6'), 2);
  } else if (u.cls === 'mage' && !foe) {
    // Ilya: tall bent storm hat, wide violet robe, orb staff with bolt
    poly(c, [[-11, -12], [11, -12], [19, 25], [-19, 25]], F(u.cloak));
    poly(c, [[-11, -12], [0, -12], [2, 25], [-19, 25]], F('#4a2a8a'), 0);
    circ(c, 0, -19, 10.5, skin);
    poly(c, [[-16, -25], [16, -25], [7, -34], [13, -52], [-4, -40]], F('#7b4fd0')); // hat
    c.fillStyle = F('#ffd54f'); c.font = 'bold 13px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('★', 1, -33);
    line(c, 15, 24, 21, -26, F('#4e342e'), 5.5); // staff
    circ(c, 22, -34, 10, F('#9d6bff'));
    poly(c, [[24, -42], [17, -30], [22, -30], [19, -23], [28, -34], [23, -34]], F('#ffe95e'), 2);
  } else if (u.cls === 'cleric') {
    // Noor: halo ring, cream-and-rose robe, sun-cross staff
    poly(c, [[-11, -12], [11, -12], [18, 25], [-18, 25]], F('#f3e2c7'));
    poly(c, [[-11, -12], [11, -12], [13, 4], [-13, 4]], F(u.cloak), 0);
    line(c, -12, 12, 12, 12, F('#c2185b'), 5); // sash
    circ(c, 0, -19, 10.5, skin);
    c.beginPath(); c.arc(0, -21, 11.5, Math.PI * 1.05, Math.PI * 1.95);
    c.strokeStyle = F('#6d4c2f'); c.lineWidth = 6; c.stroke(); // hair
    circ(c, 0, -34, 5, F('#6d4c2f'), 2.5); // bun
    c.strokeStyle = F('#ffc21f'); c.lineWidth = 5.5;
    c.beginPath(); c.ellipse(0, -44, 17, 6.5, 0, 0, 7); c.stroke(); // halo
    line(c, 16, 24, 20, -24, F('#8a6238'), 5.5);
    circ(c, 21, -33, 8.5, F('#ffd54f'));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      line(c, 21 + Math.cos(a) * 10, -33 + Math.sin(a) * 10,
        21 + Math.cos(a) * 15, -33 + Math.sin(a) * 15, F('#f2a81d'), 3.5);
    }
  } else if (u.cls === 'raider') {
    // Husk Raider: horned helm, fur collar, crescent axe
    poly(c, [[-14, -11], [14, -11], [12, 22], [-12, 22]], F(u.cloak));
    poly(c, [[-15, -14], [15, -14], [12, -4], [-12, -4]], F('#8d6e63'), 2.5); // fur
    circ(c, 0, -20, 11, skin);
    c.beginPath(); c.arc(0, -21, 12, Math.PI, 0); c.closePath();
    c.fillStyle = F('#7a4a3a'); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.strokeStyle = F('#e8dcc3'); c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-10, -27); c.quadraticCurveTo(-24, -34, -25, -18); c.stroke();
    c.beginPath(); c.moveTo(10, -27); c.quadraticCurveTo(24, -34, 25, -18); c.stroke();
    line(c, 12, 20, 24, -18, F('#5d4037'), 5.5); // axe haft
    c.beginPath(); // crescent blade
    c.moveTo(20, -32); c.quadraticCurveTo(42, -22, 36, 2);
    c.quadraticCurveTo(28, -8, 19, -9); c.closePath();
    c.fillStyle = F(u.color); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  } else if (u.cls === 'archer') {
    // Husk Archer: dark hood, pale mask, bone-white bow
    poly(c, [[-12, -12], [12, -12], [10, 22], [-10, 22]], F(u.cloak));
    poly(c, [[-15, -22], [14, -24], [4, -44], [-7, -33]], F('#3e2723')); // hood
    circ(c, 0, -18, 9.5, F('#e8dcc3')); // mask
    circ(c, -3.5, -19, 1.8, INK, 0); circ(c, 3.5, -19, 1.8, INK, 0);
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 9.5;
    c.beginPath(); c.arc(15, -4, 27, -1.3, 1.3); c.stroke();
    c.strokeStyle = F('#e8dcc3'); c.lineWidth = 5.5;
    c.beginPath(); c.arc(15, -4, 27, -1.3, 1.3); c.stroke();
    const ex = 15 + Math.cos(1.3) * 27, ey = Math.sin(1.3) * 27;
    line(c, ex, -4 - ey, ex, -4 + ey, F('#b0a58e'), 2);
    line(c, 2, -4, 35, -4, F('#8a6238'), 3.5);
    poly(c, [[35, -4], [27, -9], [27, 1]], F('#e8dcc3'), 2);
  } else if (u.cls === 'brute') {
    // Husk Brute: barrel body, bare arms, mill hammer overhead
    poly(c, [[-19, -12], [19, -12], [16, 23], [-16, 23]], F(u.cloak));
    poly(c, [[-19, -12], [19, -12], [17, 2], [-17, 2]], F(u.color), 0);
    circ(c, -21, -6, 8, skin); circ(c, 21, -6, 8, skin); // shoulders
    circ(c, 0, -20, 11.5, skin);
    c.fillStyle = F('#4e2727'); c.fillRect(-12, -33, 24, 9);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-12, -33, 24, 9);
    line(c, -7, -19, -2, -19, INK, 3); line(c, 2, -19, 7, -19, INK, 3); // glare
    line(c, 14, 16, 27, -20, F('#5d4037'), 6.5); // hammer haft
    c.fillStyle = F('#90a4ae'); rr(c, 12, -38, 32, 19, 4); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.5; rr(c, 12, -38, 32, 19, 4); c.stroke();
    line(c, 28, -38, 28, -19, F('#607d8b'), 4);
  } else if (u.cls === 'mage') {
    // Ash Acolyte: deep hood, swinging censer trailing smoke
    poly(c, [[-12, -12], [12, -12], [18, 25], [-18, 25]], F(u.cloak));
    poly(c, [[-15, -20], [15, -20], [8, -42], [-8, -42]], F('#2e1a3d')); // hood
    circ(c, 0, -19, 9.5, F('#d8c8e8'));
    circ(c, -3.5, -20, 1.8, F('#7b1fa2'), 0); circ(c, 3.5, -20, 1.8, F('#7b1fa2'), 0);
    const swing = Math.sin(time / 500) * 4;
    line(c, 13, -8, 26 + swing, 8, F('#9e9e9e'), 3); // censer chain
    circ(c, 27 + swing, 15, 9, F('#ba68c8'));
    circ(c, 27 + swing, 15, 4, F('#ff7043'), 0);
    c.fillStyle = 'rgba(200,190,215,0.75)';
    circ(c, 24 + swing, -2, 6, 'rgba(200,190,215,0.75)', 0);
    circ(c, 30 + swing, -13, 8, 'rgba(200,190,215,0.55)', 0);
    circ(c, 25 + swing, -25, 10, 'rgba(200,190,215,0.4)', 0);
  } else { // boss
    // Vesskar: eclipse corona behind the head, huge horns, maul
    circ(c, 0, -26, 24, F('#ff7043'), 0); // corona
    circ(c, 0, -26, 18.5, F('#241536'), 3); // eclipsed disc
    poly(c, [[-20, -8], [-34, 26], [-14, 26]], F('#241536')); // cape
    poly(c, [[-17, -12], [17, -12], [14, 23], [-14, 23]], F(u.cloak));
    poly(c, [[-17, -12], [17, -12], [15, 4], [-15, 4]], F('#4a2a6b'), 0);
    circ(c, 0, -19, 11.5, F('#d8c8e8'));
    c.strokeStyle = F('#e8dcc3'); c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -27); c.quadraticCurveTo(-28, -38, -30, -16); c.stroke();
    c.beginPath(); c.moveTo(9, -27); c.quadraticCurveTo(28, -38, 30, -16); c.stroke();
    circ(c, -4, -20, 2.2, F('#ff5722'), 0); circ(c, 4, -20, 2.2, F('#ff5722'), 0);
    line(c, 14, 18, 28, -22, F('#3e2723'), 7); // maul haft
    c.fillStyle = F('#5e35b1'); rr(c, 13, -42, 34, 21, 5); c.fill();
    c.strokeStyle = F('#ff7043'); c.lineWidth = 3.5; rr(c, 13, -42, 34, 21, 5); c.stroke();
    circ(c, 30, -31.5, 6, F('#ff7043'), 2.5);
  }
}

// Mini portrait for turn-order chips, side panel and title cards: the
// same figure, scaled into a rounded tile.
export function drawUnitPortrait(c, u, cx, cy, s, time = 0) {
  c.save();
  c.translate(cx, cy + 12 * s);
  c.scale(s, s);
  drawFigure(c, u, false, time);
  c.restore();
}

function drawUnit(c, G, u, time) {
  const { x: px, y: py } = tilePx(u.px, u.py);
  const cx = px + C, cy = py + 44;
  const scale = u.cls === 'boss' ? 1.34 : u.cls === 'brute' ? 1.18 : 1;
  const active = u.id === G.activeId && G.screen === 'battle';
  const acted = G.screen === 'battle' && !active && !G.queue.includes(u.id);
  const bob = active ? Math.sin(time / 240) * 2.5 : Math.sin(time / 600 + u.id) * 1;
  c.save();
  if (acted) c.globalAlpha = 0.5;
  // ground shadow + faction ring (teal hero, red foe, gold = acting)
  c.fillStyle = 'rgba(0,0,0,0.30)';
  c.beginPath(); c.ellipse(cx, cy + 27 * scale, 25 * scale, 8 * scale, 0, 0, 7); c.fill();
  if (active) {
    const pulse = 1 + Math.sin(time / 220) * 0.07;
    c.strokeStyle = '#ffd54f'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(cx, cy + 27 * scale, 28 * pulse, 9.5 * pulse, 0, 0, 7); c.stroke();
  }
  c.strokeStyle = u.team === 'hero' ? '#17e6c8' : '#ff4040';
  c.lineWidth = 4;
  c.beginPath(); c.ellipse(cx, cy + 27 * scale, 25 * scale, 8 * scale, 0, 0, 7); c.stroke();
  c.translate(cx, cy + bob); c.scale(scale, scale);
  drawFigure(c, u, !!(u.flashUntil && time < u.flashUntil), time);
  c.restore();
  // HP bar: thick, numbered, readable in a thumbnail
  const bw = Math.min(62, 54 * scale), bx = cx - bw / 2;
  const by = py + 1 - (scale - 1) * 34;
  c.fillStyle = 'rgba(8,16,22,0.88)'; rr(c, bx - 2, by - 2, bw + 4, 14, 5); c.fill();
  c.fillStyle = '#39434e'; c.fillRect(bx, by, bw, 10);
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = u.team === 'hero' ? (frac > 0.35 ? '#3fe07f' : '#ffb020') : (frac > 0.35 ? '#ff5a4d' : '#ff1f1f');
  c.fillRect(bx, by, bw * frac, 10);
  if (u.ward > 0) { c.fillStyle = '#8ecbff'; c.fillRect(bx + bw * frac, by, Math.min(bw * (1 - frac), u.ward * 2), 10); }
  c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center';
  c.lineWidth = 3; c.strokeStyle = 'rgba(8,16,22,0.9)';
  c.strokeText(u.hp + '', cx, by + 9.5);
  c.fillStyle = '#fff'; c.fillText(u.hp + '', cx, by + 9.5);
  if (active) {
    const bounce = Math.abs(Math.sin(time / 260)) * 5;
    const ay = Math.max(by - 17 - bounce, BOARD_Y + 3);
    poly(c, [[cx - 11, ay], [cx + 11, ay], [cx, ay + 13]], '#ffd54f', 2.5);
  }
}

function drawFx(c, G, time) {
  for (const f of G.fx) {
    const age = time - f.born;
    if (f.kind === 'text') {
      const { x: px, y: py } = tilePx(f.x, f.y);
      c.globalAlpha = Math.max(0, Math.min(1, 1 - age / 1500));
      c.font = (f.big ? 'bold 27px' : 'bold 18px') + ' system-ui, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = 'rgba(10,16,22,0.9)';
      const ty = py + 10 - Math.max(0, age) / 28;
      c.strokeText(f.text, px + C, ty);
      c.fillStyle = f.color; c.fillText(f.text, px + C, ty);
      c.globalAlpha = 1;
    } else if (f.kind === 'beam') {
      const a = tilePx(f.from.x, f.from.y), b = tilePx(f.to.x, f.to.y);
      c.globalAlpha = Math.max(0, Math.min(1, 1 - age / 650));
      c.strokeStyle = f.color; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(a.x + C, a.y + 30);
      const mx = (a.x + b.x) / 2 + C + (hash(f.from.x, f.to.y, 7) - 0.5) * 54;
      const my = (a.y + b.y) / 2 + 30 + (hash(f.to.x, f.from.y, 8) - 0.5) * 54;
      c.lineTo(mx, my); c.lineTo(b.x + C, b.y + 30); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
      c.globalAlpha = 1;
    } else if (f.kind === 'strike') {
      const a = tilePx(f.from.px, f.from.py), b = tilePx(f.to.px, f.to.py);
      const t = Math.min(1, Math.max(0, age / 320));
      c.globalAlpha = 1 - t * 0.6;
      c.strokeStyle = f.counter ? '#ffb020' : '#ffffff'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath();
      if (f.ranged) {
        const x = a.x + C + (b.x - a.x) * t, y = a.y + 24 + (b.y - a.y) * t - Math.sin(t * Math.PI) * 52;
        c.moveTo(x - 14, y + 7); c.lineTo(x + 10, y - 5);
      } else {
        c.moveTo(b.x + 14, b.y + 14); c.lineTo(b.x + TILE - 14, b.y + TILE - 14);
      }
      c.stroke(); c.globalAlpha = 1;
    } else if (f.kind === 'volley') {
      const { x: px, y: py } = tilePx(f.x, f.y);
      for (let i = 0; i < 22; i++) {
        const t = Math.min(1, Math.max(0, age / 600 + hash(i, f.x, 3) * 0.25));
        const ax = px - 46 + hash(i, f.y, 4) * 170, ay = py - 150 + t * 190;
        c.strokeStyle = 'rgba(255,240,200,0.95)'; c.lineWidth = 3.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ax - 11, ay - 24); c.lineTo(ax, ay); c.stroke();
        circ(c, ax, ay, 2.5, '#ffe082', 0);
      }
    } else if (f.kind === 'burst' || f.kind === 'heal' || f.kind === 'slam') {
      const { x: px, y: py } = tilePx(f.x, f.y);
      const t = Math.min(1, Math.max(0, age / 750));
      for (let i = 0; i < 18; i++) {
        const ang = hash(i, f.x, 5) * Math.PI * 2, rad = t * (30 + hash(i, f.y, 6) * 36);
        c.globalAlpha = 1 - t;
        c.fillStyle = f.kind === 'heal' ? '#8effa1' : f.kind === 'slam' ? '#ff7043' : (f.color || '#ffd54f');
        c.beginPath();
        c.arc(px + C + Math.cos(ang) * rad, py + C + Math.sin(ang) * rad - (f.kind === 'heal' ? t * 40 : 0), 4, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
}

// render.js — draws the terraced board, terrain, unit silhouettes, range
// overlays that never hide the board, and combat effects.
import { TILE, COLS, ROWS, BOARD_X, BOARD_Y } from './config.js';
import { key } from './board.js';

export const tilePx = (x, y) => ({ x: BOARD_X + x * TILE, y: BOARD_Y + y * TILE });
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) >>> 0; return (h % 1000) / 1000; };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

const TILE_FILL = {
  '.': ['#7cc24e', '#6fb544'], 'R': ['#ecd29b', '#e3c487'], 'F': ['#57a047', '#4d9440'],
  'H': ['#cde88b', '#bede74'], 'W': ['#35a8d8', '#2b9ccb'], 'B': ['#b98a52', '#a97c46'],
  'S': ['#f7e3a1', '#f0d586'], '#': ['#8d99ae', '#7a8699'],
};

function drawTerrain(c, G, x, y, time) {
  const { x: px, y: py } = tilePx(x, y);
  const t = G.grid[y][x];
  const fills = TILE_FILL[t] || TILE_FILL['.'];
  c.fillStyle = fills[(x + y) % 2];
  c.fillRect(px, py, TILE, TILE);
  // terrace contour shading
  c.fillStyle = 'rgba(255,255,255,0.10)';
  c.fillRect(px, py, TILE, 5);
  c.fillStyle = 'rgba(46,80,30,0.16)';
  c.fillRect(px, py + TILE - 5, TILE, 5);
  const r1 = hash(x, y, 1), r2 = hash(x, y, 2), r3 = hash(x, y, 3);
  if (t === '.') {
    c.strokeStyle = 'rgba(255,255,220,0.20)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px + 4, py + 20 + r1 * 10);
    c.quadraticCurveTo(px + 32, py + 14 + r2 * 12, px + TILE - 4, py + 22 + r3 * 10); c.stroke();
  }
  if (t === '.' || t === 'R') {
    c.strokeStyle = t === 'R' ? 'rgba(160,125,70,0.5)' : 'rgba(60,120,45,0.55)';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const gx = px + 8 + hash(x, y, 10 + i) * 48, gy = py + 14 + hash(x, y, 20 + i) * 42;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 8); c.moveTo(gx + 4, gy); c.lineTo(gx + 6, gy - 9); c.stroke();
    }
    if (r1 > 0.72 && t === '.') { // wildflowers
      c.fillStyle = r2 > 0.5 ? '#fff3b0' : '#ffb7d5';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(px + 12 + hash(x, y, 30 + i) * 40, py + 12 + hash(x, y, 40 + i) * 40, 3, 0, 7); c.fill(); }
    }
  } else if (t === 'F') {
    for (const [ox, oy, s] of [[16, 40, 1], [38, 30, 1.25], [50, 46, 0.9]]) {
      c.fillStyle = '#5d4037'; c.fillRect(px + ox - 3, py + oy, 6, 12);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#2e7d4f', '#35955c', '#43b06a'][i];
        c.beginPath();
        const w = (22 - i * 5) * s, ty = py + oy - 6 - i * 11 * s;
        c.moveTo(px + ox - w / 2, ty); c.lineTo(px + ox + w / 2, ty); c.lineTo(px + ox, ty - 16 * s);
        c.closePath(); c.fill();
      }
    }
  } else if (t === 'H') {
    c.strokeStyle = 'rgba(120,140,60,0.8)'; c.lineWidth = 3;
    rr(c, px + 5, py + 5, TILE - 10, TILE - 10, 8); c.stroke();
    c.strokeStyle = 'rgba(255,255,230,0.75)'; c.lineWidth = 2;
    rr(c, px + 11, py + 11, TILE - 22, TILE - 22, 6); c.stroke();
    c.fillStyle = '#8a9a4b';
    c.beginPath(); c.moveTo(px + 26, py + 40); c.lineTo(px + 38, py + 40); c.lineTo(px + 32, py + 28); c.closePath(); c.fill();
  } else if (t === 'W') {
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 17, off = Math.sin(time / 700 + x + i * 2) * 4;
      c.beginPath();
      c.moveTo(px + 8 + off, wy); c.quadraticCurveTo(px + 22 + off, wy - 6, px + 36 + off, wy);
      c.quadraticCurveTo(px + 46 + off, wy + 5, px + 56 + off, wy); c.stroke();
    }
  } else if (t === 'B') {
    c.fillStyle = 'rgba(90,60,30,0.55)';
    for (let i = 0; i < 4; i++) c.fillRect(px + 4, py + 6 + i * 15, TILE - 8, 4);
    c.fillRect(px + 6, py + 2, 6, TILE - 4); c.fillRect(px + TILE - 12, py + 2, 6, TILE - 4);
  } else if (t === 'S') {
    c.strokeStyle = '#d9a441'; c.lineWidth = 4;
    c.beginPath(); c.arc(px + 32, py + 32, 20, 0, 7); c.stroke();
    c.fillStyle = '#f2b134';
    c.beginPath(); c.arc(px + 32, py + 32, 9, 0, 7); c.fill();
    c.strokeStyle = '#d9a441'; c.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + time / 4000;
      c.beginPath();
      c.moveTo(px + 32 + Math.cos(a) * 13, py + 32 + Math.sin(a) * 13);
      c.lineTo(px + 32 + Math.cos(a) * 18, py + 32 + Math.sin(a) * 18); c.stroke();
    }
  } else if (t === '#') {
    c.fillStyle = '#6b7686'; c.fillRect(px + 3, py + 8, TILE - 6, TILE - 12);
    c.fillStyle = '#9aa7ba'; c.fillRect(px + 3, py + 8, TILE - 6, 12);
    c.strokeStyle = 'rgba(40,50,65,0.6)'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(px + 3, py + 32); c.lineTo(px + TILE - 3, py + 32);
    c.moveTo(px + 22, py + 20); c.lineTo(px + 22, py + 32);
    c.moveTo(px + 42, py + 32); c.lineTo(px + 42, py + 46);
    c.moveTo(px + 3, py + 46); c.lineTo(px + TILE - 3, py + 46);
    c.stroke();
  }
  c.strokeStyle = 'rgba(30,60,35,0.28)'; c.lineWidth = 1;
  c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function overlayTile(c, x, y, fill, stroke) {
  const { x: px, y: py } = tilePx(x, y);
  c.fillStyle = fill; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2.5; c.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5); }
}

export function drawBoard(c, G, view, time) {
  // board frame with a dawn gradient rim
  const bw = COLS * TILE, bh = ROWS * TILE;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
  c.fillStyle = '#274b3a';
  rr(c, BOARD_X - 8, BOARD_Y - 8, bw + 16, bh + 16, 14); c.fill();
  c.restore();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(c, G, x, y, time);

  if (view.threat) for (const k of view.threat) {
    const [x, y] = k.split(',').map(Number);
    overlayTile(c, x, y, 'rgba(230,60,60,0.13)');
  }
  if (view.moveTiles) for (const t of view.moveTiles.values())
    overlayTile(c, t.x, t.y, 'rgba(70,160,255,0.16)', 'rgba(140,205,255,0.75)');
  if (view.attackTiles) for (const t of view.attackTiles)
    overlayTile(c, t.x, t.y, 'rgba(255,80,60,0.10)', 'rgba(255,120,95,0.65)');
  if (view.abilityTiles) for (const t of view.abilityTiles)
    overlayTile(c, t.x, t.y, 'rgba(186,104,255,0.28)', 'rgba(220,170,255,0.95)');
  // boss slam telegraph: hatched red, impossible to miss
  for (const t of G.slamTiles) {
    overlayTile(c, t.x, t.y, 'rgba(255,40,30,0.34)', '#ff3b30');
    const { x: px, y: py } = tilePx(t.x, t.y);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(px + 14, py + 14); c.lineTo(px + TILE - 14, py + TILE - 14);
    c.moveTo(px + TILE - 14, py + 14); c.lineTo(px + 14, py + TILE - 14); c.stroke();
  }
  if (view.path && view.path.length > 1) {
    c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.setLineDash([2, 9]); c.lineCap = 'round';
    c.beginPath();
    view.path.forEach((p, i) => {
      const { x: px, y: py } = tilePx(p.x, p.y);
      if (i === 0) c.moveTo(px + 32, py + 32); else c.lineTo(px + 32, py + 32);
    });
    c.stroke(); c.setLineDash([]);
  }
  if (G.hover && G.screen === 'battle') {
    const { x: px, y: py } = tilePx(G.hover.x, G.hover.y);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 7); c.stroke();
  }
  const sorted = [...G.units].filter(u => u.hp > 0).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, G, u, time);
  drawFx(c, G, time);
}

// Distinct silhouettes per class: spear, shield, bow, storm rod, sun staff,
// axe, hammer, censer and the horned eclipse maul.
function drawUnit(c, G, u, time) {
  const { x: px, y: py } = tilePx(u.px, u.py);
  const cx = px + 32, cy = py + 36;
  const scale = u.cls === 'boss' ? 1.5 : u.cls === 'brute' ? 1.3 : u.cls === 'knight' ? 1.18 : 1.12;
  const wide = u.cls === 'knight' || u.cls === 'brute' || u.cls === 'boss' ? 1.35
    : u.cls === 'archer' ? 0.82 : 1;
  const active = u.id === G.activeId && G.screen === 'battle';
  const acted = G.screen === 'battle' && !active && !G.queue.includes(u.id);
  const bob = active ? Math.sin(time / 240) * 2.5 : Math.sin(time / 600 + u.id) * 1;
  c.save();
  if (acted) c.globalAlpha = 0.55;
  // team ring
  c.fillStyle = 'rgba(0,0,0,0.28)';
  c.beginPath(); c.ellipse(cx, cy + 20 * scale, 20 * scale, 7 * scale, 0, 0, 7); c.fill();
  c.strokeStyle = u.team === 'hero' ? '#2ee6c8' : '#ff5252';
  c.lineWidth = active ? 4 : 3;
  c.beginPath(); c.ellipse(cx, cy + 20 * scale, 20 * scale, 7 * scale, 0, 0, 7); c.stroke();
  c.translate(cx, cy + bob); c.scale(scale, scale);
  const flash = u.flashUntil && time < u.flashUntil;
  // boss eclipse disc behind the head — reads at thumbnail size
  if (u.cls === 'boss') {
    c.fillStyle = flash ? '#fff' : '#1d1030';
    c.beginPath(); c.arc(0, -24, 17, 0, 7); c.fill();
    c.strokeStyle = flash ? '#fff' : '#ff7043'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(0, -24, 17, 0, 7); c.stroke();
  }
  // cloak body — width itself is part of the class silhouette
  c.fillStyle = flash ? '#ffffff' : u.cloak;
  c.beginPath();
  c.moveTo(-13 * wide, 20); c.quadraticCurveTo(-15 * wide, -4, -7 * wide, -14);
  c.lineTo(7 * wide, -14); c.quadraticCurveTo(15 * wide, -4, 13 * wide, 20);
  c.quadraticCurveTo(0, 25, -13 * wide, 20); c.closePath(); c.fill();
  // shoulder pads on the heavy classes
  if (wide > 1.2) {
    c.fillStyle = flash ? '#fff' : u.color;
    c.beginPath(); c.arc(-13 * wide, -9, 7, 0, 7); c.arc(13 * wide, -9, 7, 0, 7); c.fill();
  }
  c.fillStyle = flash ? '#fff' : u.color;
  c.beginPath(); c.moveTo(-7, -14); c.lineTo(7, -14); c.lineTo(4, 6); c.lineTo(-4, 6); c.closePath(); c.fill();
  // head with eyes
  c.fillStyle = flash ? '#fff' : (u.team === 'hero' ? '#f2c99a' : '#b8a89a');
  c.beginPath(); c.arc(0, -20, 8.5, 0, 7); c.fill();
  if (!flash) {
    c.fillStyle = u.team === 'hero' ? '#263238' : '#ff5252';
    c.beginPath(); c.arc(-3, -20, 1.6, 0, 7); c.arc(3, -20, 1.6, 0, 7); c.fill();
  }
  // headgear per class — big shapes, thumbnail-first
  c.fillStyle = flash ? '#fff' : u.color;
  if (u.cls === 'knight') { // horned helm + plume
    c.fillRect(-9, -30, 18, 9);
    c.beginPath(); c.moveTo(-9, -28); c.lineTo(-17, -36); c.lineTo(-8, -34); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(9, -28); c.lineTo(17, -36); c.lineTo(8, -34); c.closePath(); c.fill();
    c.fillStyle = flash ? '#fff' : '#e53935'; c.fillRect(-2.5, -40, 5, 11);
  }
  else if (u.cls === 'brute') { c.fillRect(-10, -31, 20, 10); c.fillRect(-3, -38, 6, 8); }
  else if (u.cls === 'archer') { // hood point + kite diamond floating above
    c.beginPath(); c.moveTo(-10, -24); c.lineTo(10, -24); c.lineTo(0, -38); c.closePath(); c.fill();
    if (u.team === 'hero') {
      c.save(); c.translate(-14, -44 + Math.sin(time / 500) * 2); c.rotate(0.6);
      c.fillStyle = flash ? '#fff' : '#ffd54f';
      c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 0); c.lineTo(0, 8); c.lineTo(-6, 0); c.closePath(); c.fill();
      c.restore();
    }
  }
  else if (u.cls === 'mage' || u.cls === 'acolyte') { // tall bent wizard hat / cowl
    c.fillRect(-11, -27, 22, 4);
    c.beginPath(); c.moveTo(-8, -27); c.lineTo(8, -27); c.lineTo(10, -46); c.lineTo(2, -40); c.closePath(); c.fill();
  }
  else if (u.cls === 'cleric') { // golden halo ring
    c.strokeStyle = flash ? '#fff' : '#ffd54f'; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(0, -33, 9, 3.5, 0, 0, 7); c.stroke();
  }
  else if (u.cls === 'lancer') { // sun crest helm
    c.beginPath(); c.arc(0, -25, 9, Math.PI, 0); c.fill();
    c.fillStyle = flash ? '#fff' : '#ffd54f';
    for (let i = -2; i <= 2; i++) { c.save(); c.translate(0, -27); c.rotate(i * 0.45); c.fillRect(-1.5, -13, 3, 9); c.restore(); }
  }
  else if (u.cls === 'raider') { // mohawk
    c.beginPath(); c.moveTo(-3, -27); c.lineTo(0, -40); c.lineTo(4, -27); c.closePath(); c.fill();
  }
  else if (u.cls === 'boss') {
    c.strokeStyle = flash ? '#fff' : '#311b4d'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, -26); c.quadraticCurveTo(-20, -34, -22, -18); c.stroke();
    c.beginPath(); c.moveTo(7, -26); c.quadraticCurveTo(20, -34, 22, -18); c.stroke();
    c.fillStyle = '#ff7043'; c.beginPath(); c.arc(0, -30, 5, 0, 7); c.fill();
  } else { c.beginPath(); c.arc(0, -25, 9, Math.PI, 0); c.fill(); }
  // weapon, held to the right, silhouette-first
  c.strokeStyle = flash ? '#fff' : '#3a2e22'; c.lineCap = 'round';
  const wcol = flash ? '#fff' : u.color;
  if (u.cls === 'lancer') {
    c.lineWidth = 4.5; c.beginPath(); c.moveTo(10, 18); c.lineTo(25, -34); c.stroke();
    c.fillStyle = wcol; c.beginPath(); c.moveTo(25, -48); c.lineTo(31, -30); c.lineTo(19, -31); c.closePath(); c.fill();
    // dawn banner streaming from the spear
    c.fillStyle = flash ? '#fff' : '#e53935';
    c.beginPath(); c.moveTo(23, -30); c.quadraticCurveTo(6, -34, -2, -26);
    c.quadraticCurveTo(8, -22, 21, -20); c.closePath(); c.fill();
  } else if (u.cls === 'knight') {
    c.fillStyle = flash ? '#fff' : u.cloak; rr(c, -27, -13, 18, 32, 6); c.fill();
    c.strokeStyle = flash ? '#fff' : '#ffd54f'; c.lineWidth = 3; rr(c, -27, -13, 18, 32, 6); c.stroke();
    c.fillStyle = flash ? '#fff' : '#ffd54f';
    c.fillRect(-20, -8, 4.5, 22); c.fillRect(-24.5, 0, 13, 4.5);
    c.lineWidth = 4; c.strokeStyle = flash ? '#fff' : '#dfe7ee';
    c.beginPath(); c.moveTo(12, 8); c.lineTo(24, -18); c.stroke();
  } else if (u.cls === 'archer') {
    c.lineWidth = 5; c.strokeStyle = flash ? '#fff' : '#6d4c2f';
    c.beginPath(); c.arc(13, -6, 21, -1.25, 1.25); c.stroke();
    c.lineWidth = 1.8; c.strokeStyle = '#f5f5f5';
    const ex = 13 + Math.cos(1.25) * 21, ey = Math.sin(1.25) * 21;
    c.beginPath(); c.moveTo(ex, -6 - ey); c.lineTo(ex, -6 + ey); c.stroke();
    c.lineWidth = 3; c.strokeStyle = wcol;
    c.beginPath(); c.moveTo(2, -6); c.lineTo(34, -6); c.stroke();
    c.fillStyle = wcol; c.beginPath(); c.moveTo(38, -6); c.lineTo(31, -10); c.lineTo(31, -2); c.closePath(); c.fill();
  } else if (u.cls === 'mage' || u.cls === 'cleric' || u.cls === 'acolyte') {
    c.lineWidth = 4.5; c.beginPath(); c.moveTo(12, 18); c.lineTo(19, -28); c.stroke();
    if (!flash) { c.fillStyle = wcol + '55'; c.beginPath(); c.arc(20, -34, 12, 0, 7); c.fill(); }
    c.fillStyle = wcol; c.beginPath(); c.arc(20, -34, 7.5, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(17.5, -36.5, 2.4, 0, 7); c.fill();
    if (u.cls === 'cleric') { // sun rays around the orb
      c.strokeStyle = flash ? '#fff' : '#ffd54f'; c.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        c.beginPath();
        c.moveTo(20 + Math.cos(a) * 10, -34 + Math.sin(a) * 10);
        c.lineTo(20 + Math.cos(a) * 14, -34 + Math.sin(a) * 14); c.stroke();
      }
    }
  } else if (u.cls === 'brute' || u.cls === 'boss') {
    c.lineWidth = 6; c.beginPath(); c.moveTo(11, 16); c.lineTo(25, -18); c.stroke();
    c.fillStyle = flash ? '#fff' : '#4e342e'; rr(c, 13, -32, 24, 16, 4); c.fill();
    c.fillStyle = wcol; c.fillRect(13, -25, 24, 4);
  } else { // raider axe, oversized
    c.lineWidth = 4.5; c.beginPath(); c.moveTo(11, 16); c.lineTo(23, -16); c.stroke();
    c.fillStyle = wcol;
    c.beginPath(); c.moveTo(23, -28); c.quadraticCurveTo(40, -18, 33, 0); c.quadraticCurveTo(25, -8, 20, -9); c.closePath(); c.fill();
  }
  c.restore();
  // HP bar with ward segment
  const bw = 46 * scale, bx = cx - bw / 2, by = py + 2;
  c.fillStyle = 'rgba(10,18,24,0.78)'; rr(c, bx - 2, by - 2, bw + 4, 11, 4); c.fill();
  c.fillStyle = '#3a4652'; c.fillRect(bx, by, bw, 7);
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = u.team === 'hero' ? (frac > 0.35 ? '#43e08a' : '#ffb020') : (frac > 0.35 ? '#ff6b5e' : '#ff2e2e');
  c.fillRect(bx, by, bw * frac, 7);
  if (u.ward > 0) { c.fillStyle = '#8ecbff'; c.fillRect(bx + bw * frac, by, Math.min(bw * (1 - frac), u.ward * 2), 7); }
  c.fillStyle = '#fff'; c.font = 'bold 10px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText(u.hp + '', cx, by + 7);
  if (active) {
    const bounce = Math.abs(Math.sin(time / 260)) * 5;
    c.fillStyle = '#ffd54f';
    c.beginPath();
    c.moveTo(cx - 9, py - 16 - bounce); c.lineTo(cx + 9, py - 16 - bounce); c.lineTo(cx, py - 4 - bounce);
    c.closePath(); c.fill();
  }
}

function drawFx(c, G, time) {
  for (const f of G.fx) {
    const age = time - f.born;
    if (f.kind === 'text') {
      const { x: px, y: py } = tilePx(f.x, f.y);
      c.globalAlpha = Math.max(0, 1 - age / 1500);
      c.font = (f.big ? 'bold 24px' : 'bold 16px') + ' system-ui, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 5; c.strokeStyle = 'rgba(10,16,22,0.85)';
      const ty = py + 8 - age / 28;
      c.strokeText(f.text, px + 32, ty);
      c.fillStyle = f.color; c.fillText(f.text, px + 32, ty);
      c.globalAlpha = 1;
    } else if (f.kind === 'beam') {
      const a = tilePx(f.from.x, f.from.y), b = tilePx(f.to.x, f.to.y);
      c.globalAlpha = Math.max(0, 1 - age / 650);
      c.strokeStyle = f.color; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(a.x + 32, a.y + 26);
      const mx = (a.x + b.x) / 2 + 32 + (hash(f.from.x, f.to.y, 7) - 0.5) * 46;
      const my = (a.y + b.y) / 2 + 26 + (hash(f.to.x, f.from.y, 8) - 0.5) * 46;
      c.lineTo(mx, my); c.lineTo(b.x + 32, b.y + 26); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      c.globalAlpha = 1;
    } else if (f.kind === 'strike') {
      const a = tilePx(f.from.px, f.from.py), b = tilePx(f.to.px, f.to.py);
      const t = Math.min(1, age / 320);
      c.globalAlpha = 1 - t * 0.6;
      c.strokeStyle = f.counter ? '#ffb020' : '#ffffff'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      if (f.ranged) {
        const x = a.x + 32 + (b.x - a.x) * t, y = a.y + 20 + (b.y - a.y) * t - Math.sin(t * Math.PI) * 44;
        c.moveTo(x - 12, y + 6); c.lineTo(x + 8, y - 4);
      } else {
        c.moveTo(b.x + 12, b.y + 12); c.lineTo(b.x + 52, b.y + 50);
      }
      c.stroke(); c.globalAlpha = 1;
    } else if (f.kind === 'volley') {
      for (let i = 0; i < 14; i++) {
        const t = Math.min(1, age / 600 + hash(i, f.x, 3) * 0.25);
        const { x: px, y: py } = tilePx(f.x, f.y);
        const ax = px - 40 + hash(i, f.y, 4) * 150, ay = py - 130 + t * 165;
        c.strokeStyle = 'rgba(255,240,200,0.95)'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ax - 8, ay - 16); c.lineTo(ax, ay); c.stroke();
      }
    } else if (f.kind === 'burst' || f.kind === 'heal' || f.kind === 'slam') {
      const { x: px, y: py } = tilePx(f.x, f.y);
      const t = Math.min(1, age / 750);
      for (let i = 0; i < 16; i++) {
        const ang = hash(i, f.x, 5) * Math.PI * 2, rad = t * (26 + hash(i, f.y, 6) * 30);
        c.globalAlpha = 1 - t;
        c.fillStyle = f.kind === 'heal' ? '#8effa1' : f.kind === 'slam' ? '#ff7043' : (f.color || '#ffd54f');
        c.beginPath();
        c.arc(px + 32 + Math.cos(ang) * rad, py + 32 + Math.sin(ang) * rad - (f.kind === 'heal' ? t * 34 : 0), 3.5, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
}

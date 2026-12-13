// ui.js — v2: slim 352px forecast panel (27% of frame) so the board owns
// the screen; turn-order chips carry real class portraits + HP numbers;
// objective and overlay legend stay visible without stealing board space.
import { MAPS, TERRAIN, HEROES } from './config.js';
import { tileAt } from './board.js';
import { activeUnit } from './state.js';
import { drawUnitPortrait } from './render.js';

export const W = 1280, H = 800;
const PANEL_X = 920, PANEL_W = 352, PANEL_Y = 66, PANEL_H = 728;
const BTN_Y = 548; // confirm button top; the stack below is fixed

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(14,30,40,0.94)') {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
  c.fillStyle = fill; rr(c, x, y, w, h, 13); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(242,177,52,0.55)'; c.lineWidth = 2;
  rr(c, x, y, w, h, 13); c.stroke();
}
function text(c, s, x, y, size = 16, color = '#eef6f2', bold = false, align = 'left') {
  c.fillStyle = color;
  c.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
  c.textAlign = align;
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size = 15, color = '#cfe3da', lh = 20, maxLines = 99) {
  c.font = size + 'px system-ui, sans-serif';
  const words = s.split(' '); let line = '', yy = y, lines = 0;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) {
      if (++lines >= maxLines) { text(c, line.trim() + '…', x, yy, size, color); return yy + lh; }
      text(c, line.trim(), x, yy, size, color); line = ''; yy += lh;
    }
    line += w + ' ';
  }
  if (line) text(c, line.trim(), x, yy, size, color);
  return yy + lh;
}

export function drawBackdrop(c, time) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#ffe3a3'); sky.addColorStop(0.35, '#ffc98a');
  sky.addColorStop(0.7, '#7fb069'); sky.addColorStop(1, '#2d5a43');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const sx = 1215, sy = 40;
  c.save(); c.translate(sx, sy); c.rotate(time / 30000);
  c.fillStyle = 'rgba(255,214,90,0.45)';
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath(); c.moveTo(0, -12); c.lineTo(105, -4); c.lineTo(105, 4); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(sx, sy, 29, 0, 7); c.fill();
  c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(sx, sy, 23, 0, 7); c.fill();
  for (const [base, col] of [[716, 'rgba(61,110,74,0.5)'], [758, 'rgba(38,84,58,0.65)']]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 80) c.lineTo(x, base + Math.sin(x / 140 + base) * 14);
    c.lineTo(W, H); c.closePath(); c.fill();
  }
}

function drawTurnOrder(c, G, time) {
  panel(c, 8, 6, W - 16, 54, 'rgba(12,30,40,0.95)');
  text(c, 'TERRACE OF THE SUNSPIRE', 22, 30, 19, '#ffd54f', true);
  const map = MAPS[G.mapIndex];
  text(c, map.name.replace(/^Map \d+ — /, '') + '  ·  Round ' + G.round +
    (map.turnLimit ? ' / ' + map.turnLimit : ''), 22, 51, 13.5, '#bfe3d4');
  const order = [];
  const act = activeUnit();
  if (act) order.push(act);
  for (const id of G.queue) { const u = G.units.find(v => v.id === id); if (u && u.hp > 0) order.push(u); }
  for (const u of G.units) if (u.hp > 0 && !order.includes(u)) order.push(u);
  order.slice(0, 12).forEach((u, i) => {
    const x = 318 + i * 54, y = 11;
    const isAct = act && u.id === act.id;
    const acted = !isAct && !G.queue.includes(u.id);
    c.save(); if (acted) c.globalAlpha = 0.42;
    c.fillStyle = u.cloak; rr(c, x, y, 48, 44, 9); c.fill();
    c.save(); rr(c, x, y, 48, 44, 9); c.clip();
    drawUnitPortrait(c, u, x + 24, y + 15, 0.52, time);
    c.restore();
    c.strokeStyle = isAct ? '#ffd54f' : u.team === 'hero' ? '#17e6c8' : '#ff5a4d';
    c.lineWidth = isAct ? 3.5 : 2; rr(c, x, y, 48, 44, 9); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(x + 4, y + 36, 40, 6);
    c.fillStyle = u.team === 'hero' ? '#3fe07f' : '#ff5a4d';
    c.fillRect(x + 4, y + 36, 40 * Math.max(0, u.hp / u.maxHp), 6);
    text(c, u.hp + '', x + 24, y + 41.5, 8.5, '#ffffff', true, 'center');
    c.restore();
  });
  const heroes = G.units.filter(u => u.team === 'hero' && u.hp > 0).length;
  const foes = G.units.filter(u => u.team === 'foe' && u.hp > 0).length;
  text(c, 'Heroes ' + heroes + '  vs  Foes ' + foes, W - 22, 30, 16, '#eef6f2', true, 'right');
  text(c, '🎯 ' + map.objective, W - 22, 51, 13.5, '#ffd9a0', false, 'right');
}

export function layoutButtons(G) {
  const btns = [];
  if (G.screen === 'title') {
    btns.push({ id: 'new', label: '▶  NEW CAMPAIGN', x: 440, y: 560, w: 400, h: 58, primary: true });
    if (G.canContinue) btns.push({ id: 'continue', label: 'CONTINUE CAMPAIGN', x: 440, y: 630, w: 400, h: 48 });
    btns.push({ id: 'help', label: 'HOW TO PLAY', x: 440, y: G.canContinue ? 688 : 630, w: 400, h: 44 });
    return btns;
  }
  if (G.screen === 'help') {
    btns.push({ id: 'back', label: '← BACK', x: 490, y: 700, w: 300, h: 50, primary: true });
    return btns;
  }
  if (G.screen === 'boon') {
    G.boonChoices.forEach((b, i) =>
      btns.push({ id: 'boon:' + b.id, label: b.name, sub: b.desc, x: 150 + i * 345, y: 360, w: 315, h: 210, card: true }));
    return btns;
  }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    btns.push({ id: 'new', label: '▶  PLAY AGAIN', x: 470, y: 600, w: 340, h: 56, primary: true });
    return btns;
  }
  if (G.screen !== 'battle') return btns;
  const act = activeUnit();
  const heroTurn = act && act.team === 'hero' && !G.busy;
  const px = PANEL_X + 14, pw = PANEL_W - 28, half = (pw - 10) / 2;
  let y = BTN_Y;
  if (G.forecast && G.forecastTarget) {
    btns.push({ id: 'confirm', label: G.mode === 'ability' ? '⚡ CONFIRM ABILITY' : '⚔ CONFIRM ATTACK',
      x: px, y, w: pw, h: 50, primary: true, enabled: heroTurn });
    y += 58;
  } else y += 58; // keep the stack anchored whether or not a forecast shows
  btns.push({ id: 'attack', label: '⚔ Attack', x: px, y, w: half, h: 44,
    enabled: heroTurn && !G.acted, active: G.mode === 'attack' });
  const cd = act ? act.cd : 0;
  btns.push({ id: 'ability', label: cd > 0 ? '✦ Ability (' + cd + ')' : '✦ Ability',
    x: px + half + 10, y, w: half, h: 44,
    enabled: heroTurn && !G.acted && cd === 0, active: G.mode === 'ability' });
  y += 52;
  btns.push({ id: 'undo', label: '↩ Undo move', x: px, y, w: half, h: 40,
    enabled: heroTurn && !!G.undo && !G.acted });
  btns.push({ id: 'wait', label: '⏭ End turn', x: px + half + 10, y, w: half, h: 40,
    enabled: heroTurn, primary: true });
  y += 48;
  btns.push({ id: 'threat', label: G.showThreat ? '👁 Threat ON' : '👁 Threat OFF',
    x: px, y, w: half, h: 36, enabled: true, active: G.showThreat });
  btns.push({ id: 'mute', label: G.muted ? '🔇 Sound OFF' : '🔊 Sound ON',
    x: px + half + 10, y, w: half, h: 36, enabled: true });
  return btns;
}

function drawButtons(c, G) {
  for (const b of layoutButtons(G)) {
    const enabled = b.enabled !== false;
    c.save(); if (!enabled) c.globalAlpha = 0.38;
    if (b.card) {
      panel(c, b.x, b.y, b.w, b.h, 'rgba(20,42,54,0.97)');
      text(c, '✦', b.x + b.w / 2, b.y + 58, 40, '#ffd54f', true, 'center');
      text(c, b.label, b.x + b.w / 2, b.y + 104, 21, '#ffd54f', true, 'center');
      wrap(c, b.sub, b.x + 26, b.y + 138, b.w - 52, 16, '#d7ece2', 22);
      text(c, 'CHOOSE', b.x + b.w / 2, b.y + b.h - 20, 14, '#17e6c8', true, 'center');
    } else {
      c.fillStyle = b.primary ? '#e8a020' : b.active ? '#1f7a8c' : 'rgba(38,66,84,0.95)';
      rr(c, b.x, b.y, b.w, b.h, 11); c.fill();
      c.strokeStyle = b.primary ? '#ffe082' : 'rgba(180,220,205,0.5)'; c.lineWidth = 2;
      rr(c, b.x, b.y, b.w, b.h, 11); c.stroke();
      text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 6.5, b.h > 46 ? 19 : 15.5,
        b.primary ? '#2a1a05' : '#eef6f2', true, 'center');
    }
    c.restore();
  }
}

function drawSidePanel(c, G, time) {
  panel(c, PANEL_X, PANEL_Y, PANEL_W, PANEL_H);
  const act = activeUnit();
  const shown = (G.hoverUnit && G.hoverUnit.hp > 0) ? G.hoverUnit : act;
  const ix = PANEL_X + 14, iw = PANEL_W - 28;
  let y = PANEL_Y + 14;
  if (shown) {
    const isAct = act && shown.id === act.id;
    c.fillStyle = shown.cloak; rr(c, ix, y, 62, 62, 12); c.fill();
    c.save(); rr(c, ix, y, 62, 62, 12); c.clip();
    drawUnitPortrait(c, shown, ix + 31, y + 26, 0.72, time);
    c.restore();
    c.strokeStyle = isAct ? '#ffd54f' : shown.team === 'hero' ? '#17e6c8' : '#ff5a4d';
    c.lineWidth = 3; rr(c, ix, y, 62, 62, 12); c.stroke();
    const name = shown.name + (shown.title ? ', ' + shown.title : '');
    text(c, name, ix + 74, y + 24, name.length > 20 ? 17.5 : 20, '#ffffff', true);
    text(c, (shown.team === 'hero' ? 'HERO' : 'FOE') + ' · ' + shown.weapon,
      ix + 74, y + 46, 13.5, '#9fc6b6');
    if (isAct) text(c, '▶ ACTING NOW', ix + 74, y + 62, 13, '#ffd54f', true);
    y += 74;
    // HP bar
    c.fillStyle = 'rgba(0,0,0,0.55)'; rr(c, ix, y, iw, 22, 7); c.fill();
    const frac = Math.max(0, shown.hp / shown.maxHp);
    c.fillStyle = shown.team === 'hero' ? '#3fe07f' : '#ff5a4d';
    if (frac > 0) { rr(c, ix, y, Math.max(14, iw * frac), 22, 7); c.fill(); }
    text(c, 'HP ' + shown.hp + ' / ' + shown.maxHp + (shown.ward ? '   ward ' + shown.ward : ''),
      PANEL_X + PANEL_W / 2, y + 16, 14.5, '#0d1f18', true, 'center');
    y += 32;
    const stats = [
      ['ATK', shown.atk], ['DEF', shown.def], ['MOVE', shown.move],
      ['RANGE', shown.range[0] + '–' + shown.range[1]], ['SPEED', shown.spd],
    ];
    const sw = (iw - 16) / 5;
    stats.forEach(([k, v], i) => {
      const x = ix + i * (sw + 4);
      c.fillStyle = 'rgba(255,255,255,0.08)'; rr(c, x, y, sw, 44, 8); c.fill();
      text(c, k, x + sw / 2, y + 17, 10.5, '#8fb8a8', true, 'center');
      text(c, v + '', x + sw / 2, y + 37, 18, '#ffffff', true, 'center');
    });
    y += 54;
    if (shown.ability) {
      text(c, '✦ ' + shown.ability.name + (shown.cd ? '  (ready in ' + shown.cd + ')' : '  (ready)'),
        ix, y + 14, 15.5, '#ffd54f', true);
      y = wrap(c, shown.ability.desc, ix, y + 34, iw, 13.5, '#cfe3da', 18, 2) + 2;
    } else y += 8;
  }
  // terrain under the cursor (or under the acting unit)
  const hx = G.hover ? G.hover.x : (act ? act.x : 0), hy = G.hover ? G.hover.y : (act ? act.y : 0);
  const terr = TERRAIN[tileAt(G, hx, hy)];
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(ix, y + 4); c.lineTo(ix + iw, y + 4); c.stroke();
  text(c, '⛰ ' + terr.name, ix, y + 28, 15.5, '#ffe082', true);
  y = wrap(c, terr.desc, ix, y + 48, iw, 13.5, '#cfe3da', 18, 2);

  // squad strip: all five heroes, portrait + HP, always visible
  text(c, 'SQUAD', ix, 384, 11.5, '#8fb8a8', true);
  G.units.filter(v => v.team === 'hero').forEach((h, i) => {
    const x = ix + i * ((iw - 16) / 5 + 4), w = (iw - 16) / 5;
    c.save(); if (h.hp <= 0) c.globalAlpha = 0.35;
    c.fillStyle = h.cloak; rr(c, x, 388, w, 28, 8); c.fill();
    c.save(); rr(c, x, 388, w, 28, 8); c.clip();
    drawUnitPortrait(c, h, x + w / 2, 392, 0.38, time);
    c.restore();
    c.strokeStyle = act && h.id === act.id ? '#ffd54f' : 'rgba(23,230,200,0.6)';
    c.lineWidth = act && h.id === act.id ? 2.5 : 1.5; rr(c, x, 388, w, 28, 8); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(x + 4, 410, w - 8, 4);
    c.fillStyle = '#3fe07f'; c.fillRect(x + 4, 410, (w - 8) * Math.max(0, h.hp / h.maxHp), 4);
    c.restore();
  });

  // forecast card — exact damage, hit chance, modifiers, counter
  if (G.forecast && G.forecastTarget && act) {
    const f = G.forecast, t = G.forecastTarget;
    const fy = BTN_Y - 128;
    panel(c, ix, fy, iw, 118, 'rgba(74,28,22,0.97)');
    text(c, '⚔ ' + act.name + '  →  ' + t.name, ix + 14, fy + 28, 16.5, '#ffffff', true);
    text(c, f.label || (f.dmg + ' dmg'), ix + 14, fy + 66, 28, '#ff9a85', true);
    if (f.hit != null)
      text(c, f.hit + '% hit', ix + iw - 14, fy + 66, 28, '#ffd54f', true, 'right');
    if (f.lethal) text(c, '☠ LETHAL', ix + iw - 14, fy + 28, 16, '#ff5252', true, 'right');
    const notes = [];
    if (f.notes.length) notes.push(f.notes.join(' · '));
    if (f.counter) notes.push('counter: ' + f.counter.dmg + ' dmg at ' + f.counter.hit + '%');
    else if (!f.lethal) notes.push('no counterattack');
    wrap(c, notes.join('  ·  '), ix + 14, fy + 92, iw - 28, 13.5, '#f3d9c8', 17, 2);
  } else if (act && act.team === 'hero' && !G.busy) {
    const hint = G.acted ? 'Activation spent — end the turn when ready.'
      : G.mode === 'ability' ? 'Pick a glowing ✦ target for ' + act.ability.name + '.'
      : G.mode === 'attack' ? 'Pick a foe in the red ◎ range to preview damage.'
      : G.moved ? 'Now attack, use an ability, or end the turn.'
      : 'Blue tiles: move. Click a foe in range to preview damage, then confirm.';
    panel(c, ix, BTN_Y - 128, iw, 118, 'rgba(18,44,54,0.97)');
    text(c, 'YOUR MOVE', ix + 14, BTN_Y - 100, 13, '#8fb8a8', true);
    wrap(c, hint, ix + 14, BTN_Y - 74, iw - 28, 15.5, '#e6f2ec', 21, 3);
  } else if (act && act.team === 'foe') {
    panel(c, ix, BTN_Y - 128, iw, 118, 'rgba(74,28,22,0.97)');
    text(c, 'ENEMY ACTIVATION…', ix + 14, BTN_Y - 92, 17, '#ff9e8a', true);
    wrap(c, act.name + ' is hunting for an opening. Threat tiles show where foes can strike.',
      ix + 14, BTN_Y - 64, iw - 28, 14, '#f3d9c8', 19, 3);
  }
  drawButtons(c, G);
  // overlay legend, pinned under the buttons
  const ly = PANEL_Y + PANEL_H - 34;
  const legend = [['rgba(40,150,255,0.85)', 'Move'], ['rgba(255,60,40,0.85)', 'Attack ◎'],
    ['rgba(170,80,255,0.9)', 'Ability ✦'], ['rgba(230,50,40,0.55)', 'Threat']];
  legend.forEach(([col, label], i) => {
    const x = ix + i * (iw / 4);
    c.fillStyle = col; rr(c, x, ly, 16, 16, 4); c.fill();
    text(c, label, x + 21, ly + 13, 12.5, '#cfe3da', true);
  });
}

function drawLog(c, G) {
  panel(c, 8, 748, 900, 46, 'rgba(12,30,40,0.92)');
  G.log.slice(0, 2).forEach((line, i) =>
    text(c, (i === 0 ? '▸ ' : '  ') + (line.length > 112 ? line.slice(0, 111) + '…' : line),
      22, 767 + i * 19, 14, i === 0 ? '#ffffff' : '#a9c8ba'));
}

export function drawBattleUi(c, G, time) {
  drawTurnOrder(c, G, time);
  drawSidePanel(c, G, time);
  drawLog(c, G);
  if (G.banner && time < G.banner.until) {
    const a = Math.min(1, (G.banner.until - time) / 500);
    c.save(); c.globalAlpha = a;
    panel(c, 208, 330, 500, 110, 'rgba(12,30,40,0.95)');
    text(c, G.banner.title, 458, 378, 27, '#ffd54f', true, 'center');
    text(c, G.banner.sub, 458, 410, 17, '#eef6f2', false, 'center');
    c.restore();
  }
  if (G.slamTiles.length) {
    c.save();
    c.globalAlpha = 0.82 + Math.sin(time / 180) * 0.18;
    panel(c, 16, 74, 452, 34, 'rgba(140,22,16,0.96)');
    text(c, '⚠ ECLIPSE SLAM — LEAVE THE RED TILES', 242, 97, 16, '#ffffff', true, 'center');
    c.restore();
  }
}

export function drawTitle(c, G, time) {
  c.fillStyle = 'rgba(10,26,34,0.55)'; c.fillRect(0, 0, W, H);
  text(c, 'TERRACE OF THE', W / 2, 118, 34, '#ffe082', true, 'center');
  text(c, 'SUNSPIRE', W / 2, 196, 92, '#ffd54f', true, 'center');
  text(c, 'A turn-based tactics campaign in three dawns', W / 2, 238, 22, '#eef6f2', false, 'center');
  HEROES.forEach((h, i) => {
    const x = 90 + i * 226, y = 282;
    panel(c, x, y, 206, 196, 'rgba(16,36,48,0.96)');
    c.fillStyle = h.cloak; rr(c, x + 53, y + 14, 100, 92, 16); c.fill();
    c.save(); rr(c, x + 53, y + 14, 100, 92, 16); c.clip();
    drawUnitPortrait(c, { ...h, team: 'hero' }, x + 103, y + 54, 0.95, time);
    c.restore();
    c.strokeStyle = '#17e6c8'; c.lineWidth = 3; rr(c, x + 53, y + 14, 100, 92, 16); c.stroke();
    text(c, h.name, x + 103, y + 134, 21, '#ffffff', true, 'center');
    text(c, h.title, x + 103, y + 156, 15, '#ffd54f', true, 'center');
    text(c, h.ability.name, x + 103, y + 180, 13.5, '#bfe3d4', false, 'center');
  });
  text(c, 'Grid tactics · damage forecasts with reasons · cover, high ground and floodwater · a boss who telegraphs his slam',
    W / 2, 528, 16, '#d7ece2', false, 'center');
  drawButtons(c, G);
}

export function drawHelp(c, G) {
  c.fillStyle = 'rgba(10,26,34,0.78)'; c.fillRect(0, 0, W, H);
  panel(c, 240, 60, 800, 620, 'rgba(16,36,48,0.98)');
  text(c, 'HOW TO PLAY', W / 2, 116, 34, '#ffd54f', true, 'center');
  const lines = [
    ['Turn order', 'Every unit activates once per round, fastest first. The strip at the top is the order; the gold frame is acting now.'],
    ['Move + act', 'On a hero activation: move on the blue tiles, then attack or use the signature ability. Undo works until you act.'],
    ['Forecast first', 'Clicking a foe in range shows exact damage, hit chance, every modifier by name, and the counterattack — before you commit.'],
    ['Terrain matters', 'Pine cover: -25 hit against you. High terrace: +2 damage and +1 range. Floodwater: slow and -10 hit. Shrines heal. Walls block sight.'],
    ['Flanking', 'Attack with an ally standing opposite your target for +3 damage.'],
    ['Abilities', 'Piercing Line, Rampart Shove, Arrow Volley, Chain Lightning and Dawn Ward each run on a cooldown shown on the button.'],
    ['The boss', 'Vesskar telegraphs his eclipse slam in hatched red. It lands at the start of his next activation — be somewhere else.'],
    ['Keys', 'Arrows/WASD move the cursor, Enter confirms, Tab cycles heroes, T toggles enemy threat range, Esc cancels.'],
  ];
  let y = 162;
  for (const [k, v] of lines) {
    text(c, k, 290, y, 17, '#ffd54f', true);
    y = wrap(c, v, 470, y, 520, 15.5, '#e6f2ec', 21) + 14;
  }
  drawButtons(c, G);
}

export function drawBoon(c, G) {
  c.fillStyle = 'rgba(10,26,34,0.62)'; c.fillRect(0, 0, W, H);
  text(c, 'VICTORY!', W / 2, 150, 64, '#ffd54f', true, 'center');
  text(c, MAPS[G.mapIndex].name + ' is yours. Choose one boon for the whole squad before the next dawn.',
    W / 2, 196, 19, '#eef6f2', false, 'center');
  text(c, 'Heroes standing: ' + G.units.filter(u => u.team === 'hero' && u.hp > 0).length +
    ' / 5   ·   Foes defeated: ' + G.stats.kills + '   ·   Rounds fought: ' + G.round,
    W / 2, 232, 16, '#bfe3d4', false, 'center');
  drawButtons(c, G);
  text(c, 'Next: ' + MAPS[G.mapIndex + 1].name + ' — ' + MAPS[G.mapIndex + 1].objective,
    W / 2, 640, 17, '#ffd9a0', true, 'center');
}

export function drawEnd(c, G) {
  c.fillStyle = 'rgba(10,26,34,0.66)'; c.fillRect(0, 0, W, H);
  const win = G.screen === 'victory';
  text(c, win ? '☀ DAWN RESTORED' : '🌑 THE ECLIPSE HOLDS', W / 2, 190, 58,
    win ? '#ffd54f' : '#ff8a75', true, 'center');
  wrap(c, G.message, W / 2 - 330, 244, 660, 19, '#eef6f2', 27);
  panel(c, 400, 330, 480, 220, 'rgba(16,36,48,0.97)');
  const rows = [
    ['Maps cleared', (win ? 3 : G.mapIndex) + ' / 3'],
    ['Foes defeated', G.stats.kills],
    ['Damage dealt', G.stats.damage],
    ['Heroes lost', G.stats.heroesLost],
    ['Boons claimed', G.boons.length],
  ];
  rows.forEach(([k, v], i) => {
    text(c, k, 450, 378 + i * 36, 18, '#bfe3d4');
    text(c, v + '', 830, 378 + i * 36, 18, '#ffffff', true, 'right');
  });
  drawButtons(c, G);
}

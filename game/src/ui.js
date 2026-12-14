// ui.js — dawn backdrop, top turn-order strip, unit and forecast panels,
// action buttons, combat log and the title / boon / end screens.
import { MAPS, TERRAIN, HEROES } from './config.js';
import { tileAt } from './board.js';
import { activeUnit } from './state.js';

export const W = 1280, H = 800;
const PANEL_X = 812, PANEL_W = 444;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(16,30,40,0.92)') {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 16; c.shadowOffsetY = 5;
  c.fillStyle = fill; rr(c, x, y, w, h, 14); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(242,177,52,0.55)'; c.lineWidth = 2;
  rr(c, x, y, w, h, 14); c.stroke();
}
function text(c, s, x, y, size = 16, color = '#eef6f2', bold = false, align = 'left') {
  c.fillStyle = color;
  c.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
  c.textAlign = align;
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size = 15, color = '#cfe3da', lh = 20) {
  c.font = size + 'px system-ui, sans-serif';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) { text(c, line, x, yy, size, color); line = ''; yy += lh; }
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
  // sun with rays, top right
  const sx = 1170, sy = 52;
  c.save(); c.translate(sx, sy); c.rotate(time / 30000);
  c.fillStyle = 'rgba(255,214,90,0.5)';
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath(); c.moveTo(0, -14); c.lineTo(120, -4); c.lineTo(120, 4); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(sx, sy, 34, 0, 7); c.fill();
  c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(sx, sy, 27, 0, 7); c.fill();
  // distant terrace ridges
  for (const [base, col] of [[700, 'rgba(61,110,74,0.55)'], [748, 'rgba(38,84,58,0.7)']]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 80) c.lineTo(x, base + Math.sin(x / 140 + base) * 16);
    c.lineTo(W, H); c.closePath(); c.fill();
  }
}

function drawTurnOrder(c, G) {
  panel(c, 16, 10, W - 32, 70, 'rgba(14,32,42,0.94)');
  text(c, 'TERRACE OF THE SUNSPIRE', 34, 40, 21, '#ffd54f', true);
  const map = MAPS[G.mapIndex];
  text(c, map.name.replace(/^Map \d+ — /, '') + '  ·  Round ' + G.round +
    (map.turnLimit ? ' / ' + map.turnLimit : ''), 34, 64, 14, '#bfe3d4');
  text(c, 'TURN ORDER', 402, 30, 12, '#8fb8a8', true);
  const order = [];
  const act = activeUnit();
  if (act) order.push(act);
  for (const id of G.queue) { const u = G.units.find(v => v.id === id); if (u && u.hp > 0) order.push(u); }
  for (const u of G.units) if (u.hp > 0 && !order.includes(u)) order.push(u);
  order.slice(0, 12).forEach((u, i) => {
    const x = 402 + i * 52, y = 38;
    const isAct = act && u.id === act.id;
    const acted = !isAct && !G.queue.includes(u.id);
    c.save(); if (acted) c.globalAlpha = 0.42;
    c.fillStyle = u.cloak; rr(c, x, y, 44, 34, 9); c.fill();
    c.strokeStyle = isAct ? '#ffd54f' : u.team === 'hero' ? '#2ee6c8' : '#ff6b5e';
    c.lineWidth = isAct ? 3.5 : 2; rr(c, x, y, 44, 34, 9); c.stroke();
    c.fillStyle = u.color; c.beginPath(); c.arc(x + 22, y + 14, 9, 0, 7); c.fill();
    const chip = u.team === 'hero' ? u.name[0]
      : { raider: 'R', archer: 'A', brute: 'B', mage: 'C', boss: 'V' }[u.cls] || u.name[0];
    text(c, chip, x + 22, y + 19, 13, '#12222b', true, 'center');
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x + 5, y + 27, 34, 4);
    c.fillStyle = u.team === 'hero' ? '#43e08a' : '#ff6b5e';
    c.fillRect(x + 5, y + 27, 34 * Math.max(0, u.hp / u.maxHp), 4);
    c.restore();
  });
  const heroes = G.units.filter(u => u.team === 'hero' && u.hp > 0).length;
  const foes = G.units.filter(u => u.team === 'foe' && u.hp > 0).length;
  text(c, 'Heroes ' + heroes + '  vs  Foes ' + foes, W - 34, 40, 17, '#eef6f2', true, 'right');
  text(c, map.objective, W - 34, 64, 14, '#ffd9a0', false, 'right');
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
  let y = 512;
  if (G.forecast && G.forecastTarget) {
    btns.push({ id: 'confirm', label: G.mode === 'ability' ? '⚡ CONFIRM ABILITY' : '⚔ CONFIRM ATTACK',
      x: PANEL_X + 18, y, w: PANEL_W - 36, h: 52, primary: true, enabled: heroTurn });
    y += 62;
  }
  const half = (PANEL_W - 48) / 2;
  btns.push({ id: 'attack', label: '⚔ Attack', x: PANEL_X + 18, y, w: half, h: 46,
    enabled: heroTurn && !G.acted, active: G.mode === 'attack' });
  const cd = act ? act.cd : 0;
  btns.push({ id: 'ability', label: cd > 0 ? '✦ Ability (' + cd + ')' : '✦ Ability',
    x: PANEL_X + 30 + half, y, w: half, h: 46,
    enabled: heroTurn && !G.acted && cd === 0, active: G.mode === 'ability' });
  y += 56;
  btns.push({ id: 'undo', label: '↩ Undo move', x: PANEL_X + 18, y, w: half, h: 42,
    enabled: heroTurn && !!G.undo && !G.acted });
  btns.push({ id: 'wait', label: '⏭ End activation', x: PANEL_X + 30 + half, y, w: half, h: 42,
    enabled: heroTurn, primary: true });
  y += 52;
  btns.push({ id: 'threat', label: G.showThreat ? '👁 Threat: ON' : '👁 Threat: OFF',
    x: PANEL_X + 18, y, w: half, h: 38, enabled: true, active: G.showThreat });
  btns.push({ id: 'mute', label: G.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON',
    x: PANEL_X + 30 + half, y, w: half, h: 38, enabled: true });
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
      text(c, 'CHOOSE', b.x + b.w / 2, b.y + b.h - 20, 14, '#2ee6c8', true, 'center');
    } else {
      c.fillStyle = b.primary ? '#e8a020' : b.active ? '#1f7a8c' : 'rgba(38,66,84,0.95)';
      rr(c, b.x, b.y, b.w, b.h, 11); c.fill();
      c.strokeStyle = b.primary ? '#ffe082' : 'rgba(180,220,205,0.5)'; c.lineWidth = 2;
      rr(c, b.x, b.y, b.w, b.h, 11); c.stroke();
      text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 7, b.h > 50 ? 20 : 16,
        b.primary ? '#2a1a05' : '#eef6f2', true, 'center');
    }
    c.restore();
  }
}

function drawSidePanel(c, G) {
  panel(c, PANEL_X, 92, PANEL_W, 684);
  const act = activeUnit();
  const shown = (G.hoverUnit && G.hoverUnit.hp > 0) ? G.hoverUnit : act;
  let y = 128;
  if (shown) {
    const isAct = act && shown.id === act.id;
    c.fillStyle = shown.cloak; rr(c, PANEL_X + 18, y - 24, 54, 54, 12); c.fill();
    c.strokeStyle = shown.team === 'hero' ? '#2ee6c8' : '#ff6b5e'; c.lineWidth = 3;
    rr(c, PANEL_X + 18, y - 24, 54, 54, 12); c.stroke();
    c.fillStyle = shown.color; c.beginPath(); c.arc(PANEL_X + 45, y + 3, 17, 0, 7); c.fill();
    text(c, shown.name[0], PANEL_X + 45, y + 10, 20, '#12222b', true, 'center');
    text(c, shown.name + (shown.title ? ', ' + shown.title : ''), PANEL_X + 86, y - 2, 22, '#ffffff', true);
    text(c, (shown.team === 'hero' ? 'HERO' : 'FOE') + ' · ' + shown.weapon +
      (isAct ? ' · ACTING NOW' : ''), PANEL_X + 86, y + 22, 14,
      isAct ? '#ffd54f' : '#9fc6b6', isAct);
    y += 52;
    // HP bar
    c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, PANEL_X + 18, y, PANEL_W - 36, 20, 6); c.fill();
    const frac = Math.max(0, shown.hp / shown.maxHp);
    c.fillStyle = shown.team === 'hero' ? '#43e08a' : '#ff6b5e';
    if (frac > 0) { rr(c, PANEL_X + 18, y, (PANEL_W - 36) * frac, 20, 6); c.fill(); }
    text(c, 'HP ' + shown.hp + ' / ' + shown.maxHp + (shown.ward ? '   ward ' + shown.ward : ''),
      PANEL_X + PANEL_W / 2, y + 15, 14, '#10222b', true, 'center');
    y += 38;
    const stats = [
      ['ATK', shown.atk], ['DEF', shown.def], ['MOVE', shown.move],
      ['RANGE', shown.range[0] + '–' + shown.range[1]], ['SPEED', shown.spd],
    ];
    stats.forEach(([k, v], i) => {
      const x = PANEL_X + 18 + i * ((PANEL_W - 36) / 5);
      c.fillStyle = 'rgba(255,255,255,0.07)'; rr(c, x, y, 74, 46, 8); c.fill();
      text(c, k, x + 37, y + 18, 11, '#8fb8a8', true, 'center');
      text(c, v + '', x + 37, y + 39, 19, '#ffffff', true, 'center');
    });
    y += 60;
    if (shown.ability) {
      text(c, '✦ ' + shown.ability.name + (shown.cd ? '  (ready in ' + shown.cd + ')' : '  (ready)'),
        PANEL_X + 18, y, 16, '#ffd54f', true);
      y = wrap(c, shown.ability.desc, PANEL_X + 18, y + 21, PANEL_W - 36, 14, '#cfe3da', 19) + 2;
    }
  }
  // terrain / hover info
  const hx = G.hover ? G.hover.x : (act ? act.x : 0), hy = G.hover ? G.hover.y : (act ? act.y : 0);
  const terr = TERRAIN[tileAt(G, hx, hy)];
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(PANEL_X + 18, y + 2); c.lineTo(PANEL_X + PANEL_W - 18, y + 2); c.stroke();
  text(c, '⛰ ' + terr.name, PANEL_X + 18, y + 26, 16, '#ffe082', true);
  y = wrap(c, terr.desc, PANEL_X + 18, y + 47, PANEL_W - 36, 14, '#cfe3da', 19);

  // forecast card — the heart of the tactics read
  if (G.forecast && G.forecastTarget && act) {
    const f = G.forecast, t = G.forecastTarget;
    const fy = Math.max(y + 8, 396);
    panel(c, PANEL_X + 14, fy, PANEL_W - 28, 104, 'rgba(64,26,22,0.96)');
    text(c, '⚔ ' + act.name + '  →  ' + t.name, PANEL_X + 30, fy + 28, 18, '#ffffff', true);
    text(c, f.label || (f.dmg + ' dmg'), PANEL_X + 30, fy + 60, 26, '#ff8a75', true);
    if (f.hit != null) text(c, f.hit + '% hit', PANEL_X + 230, fy + 60, 26, '#ffd54f', true);
    if (f.lethal) text(c, 'LETHAL', PANEL_X + PANEL_W - 30, fy + 60, 20, '#ff5252', true, 'right');
    const notes = [];
    if (f.notes.length) notes.push(f.notes.join(' · '));
    if (f.counter) notes.push('counter: ' + f.counter.dmg + ' dmg at ' + f.counter.hit + '%');
    else if (!f.lethal) notes.push('no counterattack');
    text(c, notes.join('  ·  '), PANEL_X + 30, fy + 88, 13.5, '#f3d9c8');
  } else if (act && act.team === 'hero' && !G.busy) {
    const hint = G.acted ? 'Activation spent — end it when ready.'
      : G.mode === 'ability' ? 'Pick a glowing target for ' + act.ability.name + '.'
      : G.mode === 'attack' ? 'Pick a foe in the red range to preview damage.'
      : G.moved ? 'Now attack, use an ability, or end the activation.'
      : 'Blue tiles: move. Click a foe in range to preview, then confirm.';
    wrap(c, hint, PANEL_X + 18, Math.max(y + 24, 420), PANEL_W - 36, 15, '#bfe3d4', 21);
  } else if (act && act.team === 'foe') {
    text(c, 'Enemy activation…', PANEL_X + 18, Math.max(y + 24, 420), 16, '#ff9e8a', true);
  }
  drawButtons(c, G);
}

function drawLog(c, G) {
  panel(c, 16, 676, 780, 108, 'rgba(14,32,42,0.92)');
  text(c, 'BATTLE LOG', 34, 700, 12, '#8fb8a8', true);
  // overlay legend — what the board colours mean, always visible
  const legend = [['#46a0ff', 'Move'], ['#ff5040', 'Attack'], ['#ba68ff', 'Ability'], ['#ff3b30', 'Slam']];
  legend.forEach(([col, label], i) => {
    const x = 470 + i * 82;
    c.fillStyle = col; rr(c, x, 688, 16, 16, 4); c.fill();
    text(c, label, x + 21, 701, 13, '#d7ece2', true);
  });
  G.log.slice(0, 3).forEach((line, i) =>
    text(c, line.length > 104 ? line.slice(0, 103) + '…' : line, 34, 724 + i * 22, 15,
      i === 0 ? '#ffffff' : '#a9c8ba'));
}

export function drawBattleUi(c, G, time) {
  drawTurnOrder(c, G);
  drawSidePanel(c, G);
  drawLog(c, G);
  if (G.banner && time < G.banner.until) {
    const a = Math.min(1, (G.banner.until - time) / 500);
    c.save(); c.globalAlpha = a;
    panel(c, 150, 330, 500, 110, 'rgba(14,32,42,0.95)');
    text(c, G.banner.title, 400, 378, 27, '#ffd54f', true, 'center');
    text(c, G.banner.sub, 400, 410, 17, '#eef6f2', false, 'center');
    c.restore();
  }
  if (G.slamTiles.length) {
    c.save();
    const pulse = 0.75 + Math.sin(time / 180) * 0.25;
    c.globalAlpha = pulse;
    panel(c, 190, 612, 420, 44, 'rgba(120,20,16,0.95)');
    text(c, '⚠ ECLIPSE SLAM INCOMING — LEAVE THE RED TILES', 400, 640, 16, '#ffffff', true, 'center');
    c.restore();
  }
}

export function drawTitle(c, G, time) {
  c.fillStyle = 'rgba(10,26,34,0.55)'; c.fillRect(0, 0, W, H);
  text(c, 'TERRACE OF THE', W / 2, 118, 34, '#ffe082', true, 'center');
  text(c, 'SUNSPIRE', W / 2, 196, 92, '#ffd54f', true, 'center');
  text(c, 'A turn-based tactics campaign in three dawns', W / 2, 238, 22, '#eef6f2', false, 'center');
  // squad cards
  HEROES.forEach((h, i) => {
    const x = 90 + i * 226, y = 282;
    panel(c, x, y, 206, 196, 'rgba(16,36,48,0.96)');
    c.fillStyle = h.cloak; rr(c, x + 63, y + 18, 80, 80, 16); c.fill();
    c.strokeStyle = '#2ee6c8'; c.lineWidth = 3; rr(c, x + 63, y + 18, 80, 80, 16); c.stroke();
    c.fillStyle = h.color; c.beginPath(); c.arc(x + 103, y + 58, 26, 0, 7); c.fill();
    text(c, h.name[0], x + 103, y + 68, 30, '#12222b', true, 'center');
    text(c, h.name, x + 103, y + 128, 21, '#ffffff', true, 'center');
    text(c, h.title, x + 103, y + 150, 15, '#ffd54f', true, 'center');
    text(c, h.ability.name, x + 103, y + 174, 13.5, '#bfe3d4', false, 'center');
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
  c.fillStyle = 'rgba(10,26,34,0.45)'; c.fillRect(0, 0, W, H);
  text(c, 'VICTORY!', W / 2, 108, 62, '#ffd54f', true, 'center');
  text(c, MAPS[G.mapIndex].name + ' is yours. Choose one boon for the whole squad before the next dawn.',
    W / 2, 144, 19, '#eef6f2', false, 'center');
  // the standing squad, with the HP they carried out of the fight
  G.units.filter(u => u.team === 'hero').forEach((u, i) => {
    const x = 190 + i * 186, y = 168;
    panel(c, x, y, 166, 118, 'rgba(16,36,48,0.97)');
    c.fillStyle = u.cloak; rr(c, x + 48, y + 12, 70, 56, 14); c.fill();
    c.strokeStyle = u.hp > 0 ? '#2ee6c8' : '#ff6b5e'; c.lineWidth = 3;
    rr(c, x + 48, y + 12, 70, 56, 14); c.stroke();
    c.fillStyle = u.color; c.beginPath(); c.arc(x + 83, y + 40, 20, 0, 7); c.fill();
    text(c, u.name[0], x + 83, y + 48, 24, '#12222b', true, 'center');
    text(c, u.name + ' · ' + u.title, x + 83, y + 90, 15, '#ffffff', true, 'center');
    text(c, 'HP ' + Math.max(0, u.hp) + ' / ' + u.maxHp, x + 83, y + 110, 13.5,
      u.hp > 0 ? '#8effa1' : '#ff9e8a', true, 'center');
  });
  text(c, 'Heroes standing: ' + G.units.filter(u => u.team === 'hero' && u.hp > 0).length +
    ' / 5   ·   Foes defeated: ' + G.stats.kills + '   ·   Rounds fought: ' + G.round,
    W / 2, 322, 16, '#bfe3d4', false, 'center');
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

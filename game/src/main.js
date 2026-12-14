// main.js — wires state, board, combat, AI, rendering and input into the game loop.
import { G, newCampaign, loadCampaign, hasSave, activeUnit, advanceQueue,
  pushLog, checkBattleEnd, chooseBoon, saveCampaign } from './state.js';
import { moveRange, pathTo, attackTiles, threatTiles, unitAt, canHitFrom, dist } from './board.js';
import { forecast, resolveAttack, resolveAbility, abilityTargets } from './combat.js';
import { planEnemyActivation, resolveSlam } from './ai.js';
import { drawBoard } from './render.js';
import { drawBackdrop, drawBattleUi, drawTitle, drawHelp, drawBoon, drawEnd, W, H } from './ui.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { seedRng } from './rng.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const statusEl = document.getElementById('status');
seedRng(20261213);
G.canContinue = hasSave();

const wait = (ms) => new Promise(r => setTimeout(r, ms));
function say(s) { if (statusEl) statusEl.textContent = s; }
function sound(name) { if (!G.muted && sfx[name]) sfx[name](); }

// What overlays the board shows this frame.
function currentView() {
  const view = {};
  const act = activeUnit();
  if (G.screen !== 'battle' || !act) return view;
  if (G.showThreat) {
    view.threat = new Set();
    for (const u of G.units.filter(v => v.team === 'foe' && v.hp > 0))
      for (const k of threatTiles(G, u)) view.threat.add(k);
  }
  if (act.team !== 'hero' || G.busy) return view;
  if (!G.moved) view.moveTiles = moveRange(G, act);
  if (G.mode === 'attack' || G.forecastTarget) view.attackTiles = attackTiles(G, act);
  if (G.mode === 'ability') {
    view.abilityTiles = abilityTargets(G, act).map(u => ({ x: u.x, y: u.y }));
    if (act.cls === 'archer' && G.hover) {
      view.abilityTiles = [];
      for (let y = G.hover.y - 1; y <= G.hover.y + 1; y++)
        for (let x = G.hover.x - 1; x <= G.hover.x + 1; x++)
          if (x >= 0 && y >= 0 && x < 12 && y < 9) view.abilityTiles.push({ x, y });
    }
  }
  if (!G.moved && G.hover && view.moveTiles && view.moveTiles.has(G.hover.x + ',' + G.hover.y))
    view.path = pathTo(view.moveTiles, G.hover.x, G.hover.y);
  return view;
}

function snapshotFoes() {
  return G.units.filter(u => u.team === 'foe').reduce((s, u) => s + Math.max(0, u.hp), 0);
}
function recordOutcome(beforeHp, beforeAlive) {
  const afterHp = snapshotFoes();
  G.stats.damage += Math.max(0, beforeHp - afterHp);
  const kills = beforeAlive - G.units.filter(u => u.team === 'foe' && u.hp > 0).length;
  G.stats.kills += Math.max(0, kills);
  G.stats.heroesLost = G.units.filter(u => u.team === 'hero' && u.hp <= 0).length;
}
function emit(result) {
  for (const f of result.fx) {
    if (f.kind === 'flash') { f.unit.flashUntil = performance.now() + 260; continue; }
    G.fx.push(f);
  }
  for (const line of result.log) pushLog(line);
  if (result.log.length) say(result.log[0]);
}

async function animateMove(u, path) {
  u.animPath = path.slice(1);
  sound('move');
  while (u.animPath.length) await wait(90);
}

async function afterAction() {
  await wait(650);
  if (checkBattleEnd()) {
    sound(G.screen === 'defeat' ? 'lose' : 'win');
    saveCampaign();
    G.busy = false;
    return true;
  }
  return false;
}

async function endActivation() {
  G.forecast = null; G.forecastTarget = null;
  const next = advanceQueue();
  if (next) say(next.name + ' to act.');
  maybeRunEnemy();
}

async function confirmAction() {
  const act = activeUnit(), target = G.forecastTarget;
  if (!act || !target || G.busy || G.acted) return;
  G.busy = true;
  const beforeHp = snapshotFoes();
  const beforeAlive = G.units.filter(u => u.team === 'foe' && u.hp > 0).length;
  let result;
  if (G.mode === 'ability') {
    result = resolveAbility(G, act, target);
    act.cd = act.ability.cd;
    sound(act.cls === 'mage' ? 'zap' : act.cls === 'cleric' ? 'heal' : 'hit');
  } else {
    result = resolveAttack(G, act, target);
    sound(result.log[0].includes('miss') ? 'miss' : 'hit');
  }
  emit(result);
  recordOutcome(beforeHp, beforeAlive);
  G.acted = true;
  G.forecast = null; G.forecastTarget = null;
  if (await afterAction()) return;
  G.busy = false;
  await endActivation();
}

async function runEnemy(u) {
  G.busy = true;
  await wait(620);
  if (G.screen !== 'battle') { G.busy = false; return; }
  if (u.cls === 'boss' && G.slamTiles.length) {
    const slam = resolveSlam(G);
    emit(slam); sound('slam');
    if (await afterAction()) return;
    await wait(500);
  }
  const plan = planEnemyActivation(G, u);
  if (plan.type === 'slam-telegraph') {
    G.slamTiles = plan.tiles;
    pushLog('Vesskar raises the eclipse maul — red tiles will be crushed next activation!');
    say('Eclipse slam telegraphed. Leave the red tiles.');
    sound('zap');
    await wait(800);
  } else if (plan.type === 'act') {
    if (plan.path.length > 1) {
      u.x = plan.moveTo.x; u.y = plan.moveTo.y;
      await animateMove(u, plan.path);
    }
    const target = G.units.find(v => v.id === plan.targetId && v.hp > 0);
    if (target && canHitFrom(G, u, u, target)) {
      const result = resolveAttack(G, u, target);
      emit(result);
      sound(result.log[0].includes('miss') ? 'miss' : 'hit');
      G.stats.heroesLost = G.units.filter(v => v.team === 'hero' && v.hp <= 0).length;
    } else {
      pushLog(u.name + ' advances, hunting for an opening.');
    }
  } else {
    pushLog(u.name + ' waits.');
  }
  if (await afterAction()) return;
  G.busy = false;
  await endActivation();
}

function maybeRunEnemy() {
  const act = activeUnit();
  if (G.screen === 'battle' && act && act.team === 'foe' && !G.busy) runEnemy(act);
}

function setForecast(act, target) {
  G.forecastTarget = target;
  if (G.mode === 'ability') {
    if (act.cls === 'cleric') {
      G.forecast = { label: '+12 heal', hit: null, dmg: 0, notes: ['plus an 8 HP ward'], counter: null, lethal: false };
    } else if (act.cls === 'knight') {
      G.forecast = { label: 'shove', hit: 100, dmg: 0, notes: ['pushes 2 tiles; walls and water +6'], counter: null, lethal: false };
    } else if (act.cls === 'archer') {
      const f = forecast(G, act, target, { noCounter: true, half: true });
      G.forecast = { ...f, notes: ['3x3 area around the target', ...f.notes] };
    } else if (act.cls === 'mage') {
      const f = forecast(G, act, target, { noCounter: true });
      G.forecast = { ...f, label: f.dmg + ' + arc', hit: 100, notes: ['arcs to 2 more foes within 2 tiles'], counter: null };
    } else {
      const f = forecast(G, act, target, { noCounter: true });
      G.forecast = { ...f, notes: ['every foe in the line', ...f.notes] };
    }
  } else {
    G.forecast = forecast(G, act, target);
  }
  sound('select');
}

async function onTile(x, y) {
  if (G.screen !== 'battle' || G.busy) return;
  const act = activeUnit();
  if (!act || act.team !== 'hero') return;
  const clicked = unitAt(G, x, y);
  if (G.forecastTarget && clicked === G.forecastTarget) { confirmAction(); return; }
  if (clicked && clicked !== act) {
    if (!G.acted && G.mode === 'ability' && abilityTargets(G, act).includes(clicked)) {
      setForecast(act, clicked); return;
    }
    if (!G.acted && clicked.team === 'foe' && canHitFrom(G, act, act, clicked)) {
      G.mode = 'attack'; setForecast(act, clicked); return;
    }
    G.hoverUnit = clicked;
    if (clicked.team === 'foe' && !G.acted)
      pushLog(clicked.name + ' is out of ' + act.name + "'s range (" +
        act.range[0] + '–' + act.range[1] + ', distance ' + dist(act, clicked) + '). Move closer first.');
    return;
  }
  if (!G.moved && !G.acted) {
    const range = moveRange(G, act);
    if (range.has(x + ',' + y) && (x !== act.x || y !== act.y)) {
      G.undo = { x: act.x, y: act.y };
      const path = pathTo(range, x, y);
      act.x = x; act.y = y;
      G.moved = true;
      G.forecast = null; G.forecastTarget = null;
      G.busy = true;
      await animateMove(act, path);
      G.busy = false;
      const foesInRange = G.units.some(u => u.team === 'foe' && u.hp > 0 && canHitFrom(G, act, act, u));
      G.mode = foesInRange ? 'attack' : 'move';
      pushLog(act.name + ' moves.' + (foesInRange ? ' A foe is in range — click it to preview.' : ''));
      return;
    }
  }
  G.forecast = null; G.forecastTarget = null;
}

function onButton(id) {
  const act = activeUnit();
  if (id === 'new') { newCampaign(); saveCampaign(); say('Campaign started.'); maybeRunEnemy(); return; }
  if (id === 'continue') { if (!loadCampaign()) newCampaign(); maybeRunEnemy(); return; }
  if (id === 'help') { G.screen = 'help'; return; }
  if (id === 'back') { G.screen = 'title'; return; }
  if (id.startsWith('boon:')) { chooseBoon(id.slice(5)); saveCampaign(); maybeRunEnemy(); return; }
  if (id === 'threat') { G.showThreat = !G.showThreat; return; }
  if (id === 'mute') { G.muted = !G.muted; return; }
  if (G.screen !== 'battle' || G.busy || !act || act.team !== 'hero') return;
  if (id === 'confirm') confirmAction();
  else if (id === 'attack' && !G.acted) { G.mode = 'attack'; G.forecast = null; G.forecastTarget = null; sound('select'); }
  else if (id === 'ability' && !G.acted && act.cd === 0) {
    G.mode = 'ability'; G.forecast = null; G.forecastTarget = null;
    pushLog(act.name + ' prepares ' + act.ability.name + ' — pick a glowing target.');
    sound('select');
  } else if (id === 'undo' && G.undo && !G.acted) {
    act.x = G.undo.x; act.y = G.undo.y; act.px = act.x; act.py = act.y;
    G.moved = false; G.undo = null; G.mode = 'move';
    G.forecast = null; G.forecastTarget = null;
    pushLog(act.name + ' steps back. Move undone.');
  } else if (id === 'wait') {
    pushLog(act.name + ' ends the activation.');
    endActivation();
  }
}

attachInput(canvas, G, {
  hover(tile) {
    G.hover = tile;
    G.hoverUnit = tile ? unitAt(G, tile.x, tile.y) : null;
  },
  tile: onTile,
  button: onButton,
  cancel() {
    if (G.screen === 'help') G.screen = 'title';
    G.forecast = null; G.forecastTarget = null; G.mode = 'move';
  },
  cycleHero() {
    const heroes = G.units.filter(u => u.team === 'hero' && u.hp > 0);
    if (heroes.length) {
      const cur = heroes.findIndex(u => G.hoverUnit && u.id === G.hoverUnit.id);
      const next = heroes[(cur + 1) % heroes.length];
      G.hover = { x: next.x, y: next.y }; G.hoverUnit = next;
    }
  },
});

// Screenshot staging (?shot=1..4) builds real game states; normal play starts at title.
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  stageShot(Math.max(1, Math.min(4, parseInt(params.get('shot'), 10) || 1)));
} else if (params.has('play')) {
  newCampaign();
  maybeRunEnemy();
}

function frame(now) {
  // unit position tweens along their move paths
  for (const u of G.units) {
    if (u.animPath && u.animPath.length) {
      const step = u.animPath[0];
      const dx = step.x - u.px, dy = step.y - u.py;
      const d = Math.hypot(dx, dy);
      if (d < 0.09) { u.px = step.x; u.py = step.y; u.animPath.shift(); }
      else { u.px += dx / d * 0.085; u.py += dy / d * 0.085; }
    } else {
      u.px += (u.x - u.px) * 0.35;
      u.py += (u.y - u.py) * 0.35;
    }
  }
  for (const f of G.fx) if (!f.born) f.born = now;
  G.fx = G.fx.filter(f => now - f.born < 1600);

  drawBackdrop(ctx, now);
  if (G.screen === 'title') {
    if (!G.units.length) { /* title over the dawn */ }
    drawTitle(ctx, G, now);
  } else if (G.screen === 'help') {
    drawHelp(ctx, G);
  } else {
    if (G.screen === 'battle') { drawBoard(ctx, G, currentView(), now); drawBattleUi(ctx, G, now); }
    if (G.screen === 'boon') { drawBoard(ctx, G, {}, now); drawBoon(ctx, G); }
    if (G.screen === 'victory' || G.screen === 'defeat') drawEnd(ctx, G);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

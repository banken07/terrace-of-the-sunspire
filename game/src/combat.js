// combat.js — damage forecasts with reasons, attack resolution and signature abilities.
import { tileAt, terrainAt, unitAt, dist, canHitFrom, flankBonus, inBoard } from './board.js';
import { rand } from './rng.js';

// A forecast the player can trust: every modifier is named, so a miss always has a reason.
export function forecast(G, attacker, target, opts = {}) {
  const notes = [];
  let dmg = attacker.atk - target.def;
  if (tileAt(G, attacker.x, attacker.y) === 'H' && tileAt(G, target.x, target.y) !== 'H') {
    dmg += 2; notes.push('high ground +2');
  }
  const flank = flankBonus(G, attacker, target);
  if (flank) { dmg += flank; notes.push('flanking ally +3'); }
  if (opts.half) { dmg = Math.ceil(dmg / 2); notes.push('volley half damage'); }
  if (opts.bonus) { dmg += opts.bonus; notes.push(opts.bonusNote || 'ability bonus'); }
  dmg = Math.max(1, dmg);

  let hit = 88 + (attacker.hitBonus || 0);
  const cover = terrainAt(G, target.x, target.y).cover;
  if (cover) { hit -= cover; notes.push(terrainAt(G, target.x, target.y).name.toLowerCase() + ' cover -' + cover + ' hit'); }
  if (tileAt(G, attacker.x, attacker.y) === 'W') { hit -= 10; notes.push('standing in floodwater -10 hit'); }
  if (tileAt(G, attacker.x, attacker.y) === 'R') { hit += 5; notes.push('sun road +5 hit'); }
  if (tileAt(G, attacker.x, attacker.y) === 'H') { hit += 5; notes.push('high ground +5 hit'); }
  hit = Math.max(35, Math.min(100, hit));

  let counter = null;
  if (!opts.noCounter && target.hp - dmg > 0 && canHitFrom(G, target, target, attacker)) {
    const c = forecast(G, target, attacker, { noCounter: true });
    counter = { dmg: c.dmg, hit: c.hit };
  }
  return { dmg, hit, notes, counter, lethal: dmg >= target.hp + (target.ward || 0) };
}

export function applyDamage(G, target, dmg, fx, label) {
  let left = dmg;
  if (target.ward > 0) {
    const absorbed = Math.min(target.ward, left);
    target.ward -= absorbed; left -= absorbed;
    if (absorbed) fx.push({ kind: 'text', x: target.x, y: target.y, text: 'ward -' + absorbed, color: '#8ecbff' });
  }
  target.hp = Math.max(0, target.hp - left);
  fx.push({ kind: 'text', x: target.x, y: target.y, text: (label || '') + '-' + dmg, color: '#ff5252', big: true });
  fx.push({ kind: 'flash', unit: target });
  return target.hp <= 0;
}

// Resolve one attack (and the counterattack it invites). Returns log lines + effects.
export function resolveAttack(G, attacker, target, opts = {}) {
  const f = forecast(G, attacker, target, opts);
  const fx = [{ kind: 'strike', from: attacker, to: target, ranged: dist(attacker, target) > 1 }];
  const log = [];
  const roll = Math.floor(rand() * 100);
  if (roll < f.hit) {
    const died = applyDamage(G, target, f.dmg, fx);
    log.push(`${attacker.name} hits ${target.name} for ${f.dmg}${died ? ' — defeated!' : ''}`);
    if (died) fx.push({ kind: 'burst', x: target.x, y: target.y, color: target.color });
  } else {
    const why = f.notes.find(n => n.includes('cover')) || 'the shot goes wide';
    fx.push({ kind: 'text', x: target.x, y: target.y, text: 'MISS', color: '#cfd8dc', big: true });
    log.push(`${attacker.name} misses ${target.name} (${f.hit}% — ${why}).`);
  }
  if (target.hp > 0 && f.counter) {
    const c = forecast(G, target, attacker, { noCounter: true });
    fx.push({ kind: 'strike', from: target, to: attacker, ranged: dist(attacker, target) > 1, counter: true });
    if (Math.floor(rand() * 100) < c.hit) {
      const died = applyDamage(G, attacker, c.dmg, fx);
      log.push(`${target.name} counters for ${c.dmg}${died ? ' — ' + attacker.name + ' falls!' : ''}`);
    } else {
      fx.push({ kind: 'text', x: attacker.x, y: attacker.y, text: 'MISS', color: '#cfd8dc' });
      log.push(`${target.name}'s counter misses (${c.hit}%).`);
    }
  }
  return { fx, log, forecast: f };
}

// ---- Signature abilities. Each returns {fx, log} and is resolved in one activation. ----

export function abilityTargets(G, u) {
  const foes = G.units.filter(v => v.hp > 0 && v.team !== u.team);
  switch (u.cls) {
    case 'lancer': return foes.filter(v => (v.x === u.x || v.y === u.y) && dist(u, v) <= 3);
    case 'knight': return foes.filter(v => dist(u, v) === 1);
    case 'archer': return foes.filter(v => dist(u, v) >= 2 && dist(u, v) <= 4);
    case 'mage':   return foes.filter(v => dist(u, v) <= 3);
    case 'cleric': return G.units.filter(v => v.hp > 0 && v.team === u.team && dist(u, v) <= 2);
    default: return [];
  }
}

export function resolveAbility(G, u, target) {
  const fx = [], log = [];
  if (u.cls === 'lancer') {
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    fx.push({ kind: 'beam', from: u, to: { x: u.x + dx * 3, y: u.y + dy * 3 }, color: '#ffd54f' });
    for (let i = 1; i <= 3; i++) {
      const v = unitAt(G, u.x + dx * i, u.y + dy * i);
      if (v && v.team !== u.team) {
        const f = forecast(G, u, v, { noCounter: true });
        if (Math.floor(rand() * 100) < f.hit) {
          applyDamage(G, v, f.dmg, fx);
          log.push(`Piercing Line spears ${v.name} for ${f.dmg}.`);
        } else { fx.push({ kind: 'text', x: v.x, y: v.y, text: 'MISS', color: '#cfd8dc' }); log.push(`Piercing Line misses ${v.name}.`); }
      }
      if (tileAt(G, u.x + dx * i, u.y + dy * i) === '#') break;
    }
  } else if (u.cls === 'knight') {
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    let nx = target.x, ny = target.y, slammed = false;
    for (let i = 0; i < 2; i++) {
      const tx = nx + dx, ty = ny + dy;
      if (!inBoard(tx, ty) || tileAt(G, tx, ty) === '#' || unitAt(G, tx, ty)) { slammed = true; break; }
      nx = tx; ny = ty;
    }
    const inWater = tileAt(G, nx, ny) === 'W';
    const dmg = Math.max(1, u.atk - target.def) + (slammed || inWater ? 6 : 2);
    fx.push({ kind: 'strike', from: u, to: target, ranged: false });
    target.x = nx; target.y = ny; target.px = nx; target.py = ny;
    applyDamage(G, target, dmg, fx);
    log.push(`Rampart Shove hurls ${target.name} back for ${dmg}${slammed ? ' — slammed into stone!' : inWater ? ' — into the floodwater!' : '.'}`);
  } else if (u.cls === 'archer') {
    fx.push({ kind: 'volley', x: target.x, y: target.y });
    for (let y = target.y - 1; y <= target.y + 1; y++)
      for (let x = target.x - 1; x <= target.x + 1; x++) {
        const v = unitAt(G, x, y);
        if (v && v.team !== u.team) {
          const f = forecast(G, u, v, { noCounter: true, half: true });
          if (Math.floor(rand() * 100) < f.hit) { applyDamage(G, v, f.dmg, fx); log.push(`Volley rains on ${v.name} for ${f.dmg}.`); }
          else { fx.push({ kind: 'text', x: v.x, y: v.y, text: 'MISS', color: '#cfd8dc' }); log.push(`Volley misses ${v.name}.`); }
        }
      }
  } else if (u.cls === 'mage') {
    const chain = [target];
    const pool = G.units.filter(v => v.hp > 0 && v.team !== u.team && v !== target);
    let last = target;
    while (chain.length < 3) {
      const next = pool.filter(v => !chain.includes(v) && dist(last, v) <= 2)
        .sort((a, b) => dist(last, a) - dist(last, b))[0];
      if (!next) break;
      chain.push(next); last = next;
    }
    let from = u;
    chain.forEach((v, i) => {
      fx.push({ kind: 'beam', from, to: v, color: '#b388ff' });
      const dmg = Math.max(1, u.atk - v.def - i * 3);
      applyDamage(G, v, dmg, fx);
      log.push(`Chain Lightning ${i === 0 ? 'strikes' : 'arcs to'} ${v.name} for ${dmg}.`);
      from = v;
    });
  } else if (u.cls === 'cleric') {
    const healed = Math.min(12, target.maxHp - target.hp);
    target.hp += healed;
    target.ward = Math.max(target.ward || 0, 8);
    fx.push({ kind: 'heal', x: target.x, y: target.y });
    fx.push({ kind: 'text', x: target.x, y: target.y, text: '+' + healed + ' HP, ward 8', color: '#8effa1', big: true });
    log.push(`Dawn Ward mends ${target.name} for ${healed} and raises a ward.`);
  }
  return { fx, log };
}

// Combat forecast and flanking: every strike previews damage, hit chance,
// counterattack and the exact reason a shot might miss, before you commit.
// Flanking, height, cover, marks and flood all feed the same numbers the
// forecast shows, so the preview never lies.

import { tileAt, coverOf, waterDepth } from '../depth/terrain-cover-height.js';
import { manhattan } from './move-and-range.js';

// An attacker flanks when an ally stands on the opposite side of the target.
export function isFlanking(state, attacker, target) {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  return state.units.some(u => u.hp > 0 && u.side === attacker.side && u !== attacker &&
    u.x === target.x + dx && u.y === target.y + dy);
}

export function forecast(state, attacker, target) {
  const aTile = tileAt(state.tiles, attacker.x, attacker.y);
  const tTile = tileAt(state.tiles, target.x, target.y);
  const heightDiff = aTile.height - tTile.height;
  const flank = isFlanking(state, attacker, target);
  const cover = coverOf(tTile);
  const reasons = [];

  let dmg = attacker.atk - target.def;
  if (flank) { dmg += 4; reasons.push('Flank +4'); }
  if (heightDiff > 0) { dmg += heightDiff; reasons.push(`High terrace +${heightDiff}`); }
  if (heightDiff < 0) { dmg += heightDiff; reasons.push(`Low ground ${heightDiff}`); }
  if (target.marked) { dmg += 3; reasons.push('Kite mark +3'); }
  if (waterDepth(tTile, state.floodLevel) > 0 && attacker.cls === 'arit') {
    dmg += 2; reasons.push('Harvest in flood +2');
  }
  if (cover) { dmg -= cover; reasons.push(`Cover -${cover}`); }
  dmg = Math.max(1, dmg);

  let hit = 88 + heightDiff * 4 - cover * 12;
  if (flank) hit += 10;
  if (waterDepth(aTile, state.floodLevel) >= 2) { hit -= 15; reasons.push('Deep water footing -15%'); }
  hit = Math.max(35, Math.min(100, hit));

  const canCounter = target.hp > 0 && manhattan(target, attacker) <= target.range;
  const counter = canCounter
    ? Math.max(1, Math.round((target.atk - attacker.def) * 0.6)) : 0;

  return { dmg, hit, flank, heightDiff, cover, counter, canCounter,
           lethal: dmg >= target.hp, reasons };
}

export function resolveStrike(state, attacker, target, log, rng = Math.random) {
  const f = forecast(state, attacker, target);
  if (rng() * 100 > f.hit) {
    log(`${attacker.name} misses ${target.name} (${f.hit}% — ${f.reasons.join(', ') || 'bad luck'}).`);
    return { hit: false, dmg: 0 };
  }
  target.hp -= f.dmg;
  log(`${attacker.name} hits ${target.name} for ${f.dmg}${f.flank ? ' (flank!)' : ''}.`);
  if (target.hp <= 0) {
    log(`${target.name} is driven from the terraces.`);
    return { hit: true, dmg: f.dmg, killed: true };
  }
  if (f.canCounter && rng() * 100 <= 80) {
    attacker.hp -= f.counter;
    log(`${target.name} counters for ${f.counter}.`);
  }
  return { hit: true, dmg: f.dmg, killed: false };
}

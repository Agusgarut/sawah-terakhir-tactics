// Enemy AI: every pest scores every reachable tile and every target it
// could strike from there. Kills, flanks, high ground and dry feet score
// up; standing in deep water or inside a farmer's range scores down.
// The best plan is also telegraphed to the player as intent arrows.

import { reachableTiles, manhattan } from '../rules/move-and-range.js';
import { forecast } from '../rules/forecast-and-flanking.js';
import { tileAt, waterDepth, coverOf } from '../depth/terrain-cover-height.js';

export function scorePlan(state, enemy, spot, target) {
  let score = 0;
  const tile = tileAt(state.tiles, spot.x, spot.y);
  if (target) {
    const f = forecast(state, { ...enemy, x: spot.x, y: spot.y }, target);
    score += f.dmg * 3 + f.hit * 0.2;
    if (f.lethal) score += 60;
    if (f.flank) score += 18;
    score -= f.counter * 2;
    if (target.hp <= 8) score += 15; // finish the wounded
  }
  score += tile.height * 2;                       // prefer high terraces
  score += coverOf(tile) * 6;                     // hug bunds and scarecrows
  score -= waterDepth(tile, state.floodLevel) * 25; // fear the flood
  const nearest = Math.min(...state.units
    .filter(u => u.side === 'player' && u.hp > 0)
    .map(u => manhattan(spot, u)));
  score -= nearest * 1.5;                         // close the distance
  return score;
}

export function planEnemy(state, enemy) {
  if (enemy.pinned) return { spot: { x: enemy.x, y: enemy.y }, target: null, pinned: true };
  const reach = reachableTiles(state, enemy);
  const spots = [{ x: enemy.x, y: enemy.y },
    ...[...reach.keys()].map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; })];
  const players = state.units.filter(u => u.side === 'player' && u.hp > 0);
  let best = null;
  for (const spot of spots) {
    for (const target of [null, ...players]) {
      if (target && manhattan(spot, target) > enemy.range) continue;
      const score = scorePlan(state, enemy, spot, target);
      if (!best || score > best.score) best = { spot, target, score };
    }
  }
  return best;
}

// Intent for the HUD: where each pest will go and who it means to hit.
export function telegraphIntents(state) {
  return state.units
    .filter(u => u.side === 'enemy' && u.hp > 0)
    .map(e => ({ enemy: e, plan: planEnemy(state, e) }));
}

// Movement and range: Dijkstra over terrace costs (mud and flood slow
// you, bunds block you, climbing a shelf costs extra), Manhattan range
// for weapons, and the telegraphed danger zone every enemy threatens.

import { COLS, ROWS, tileAt, moveCost } from '../depth/terrain-cover-height.js';

export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function reachableTiles(state, unit) {
  const dist = new Map();
  const key = (x, y) => x + ',' + y;
  const occupied = new Set(state.units.filter(u => u.hp > 0 && u !== unit)
    .map(u => key(u.x, u.y)));
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  dist.set(key(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (occupied.has(key(nx, ny))) continue;
      const tile = tileAt(state.tiles, nx, ny);
      let cost = moveCost(tile, state.floodLevel);
      if (!isFinite(cost)) continue;
      const from = tileAt(state.tiles, cur.x, cur.y);
      if (tile.height > from.height) cost += 1; // climbing a terrace shelf
      const nd = cur.d + cost;
      if (nd > unit.move) continue;
      if (dist.has(key(nx, ny)) && dist.get(key(nx, ny)) <= nd) continue;
      dist.set(key(nx, ny), nd);
      queue.push({ x: nx, y: ny, d: nd });
    }
  }
  dist.delete(key(unit.x, unit.y));
  return dist;
}

export function attackTargets(state, unit) {
  return state.units.filter(u => u.hp > 0 && u.side !== unit.side &&
    manhattan(unit, u) <= unit.range);
}

export function inRange(unit, target) {
  return manhattan(unit, target) <= unit.range;
}

// Every tile any living enemy could strike next turn: shown as the red
// danger wash so positioning is a decision, never a surprise.
export function dangerZone(state) {
  const zone = new Set();
  for (const e of state.units) {
    if (e.side !== 'enemy' || e.hp <= 0) continue;
    const reach = reachableTiles(state, e);
    const spots = [{ x: e.x, y: e.y }, ...[...reach.keys()].map(k => {
      const [x, y] = k.split(',').map(Number); return { x, y };
    })];
    for (const s of spots) {
      for (let dy = -e.range; dy <= e.range; dy++) {
        for (let dx = -e.range; dx <= e.range; dx++) {
          if (Math.abs(dx) + Math.abs(dy) > e.range) continue;
          const x = s.x + dx, y = s.y + dy;
          if (x >= 0 && y >= 0 && x < COLS && y < ROWS) zone.add(x + ',' + y);
        }
      }
    }
  }
  return zone;
}

// Turn order rail: speed decides, ties go to the player, acted units dim.
export function turnOrder(state) {
  return state.units.filter(u => u.hp > 0)
    .slice()
    .sort((a, b) => b.spd - a.spd || (a.side === 'player' ? -1 : 1));
}

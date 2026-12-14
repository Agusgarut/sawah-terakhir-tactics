// Terraced rice fields: every row is a shelf with a height, the flood
// climbs one shelf at a time, and low ground drowns first. Height gives
// damage and accuracy, bunds (pematang) give cover, deep water drifts
// whoever stands in it downhill at the end of the round.

import { t, unitName } from './language-menu.js';

export const COLS = 12;
export const ROWS = 9;

// Terrace height per row, top row is the high dry shelf.
export function terraceHeight(row) { return ROWS - 1 - row; }

// Deterministic bunds, scarecrows and sluice gates per mission seed.
export function buildTerrain(seed) {
  const tiles = [];
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const r = rnd();
      let kind = 'paddy';
      if (r < 0.07) kind = 'bund';        // raised earth wall: cover, blocks move
      else if (r < 0.11) kind = 'scarecrow'; // cover, passable
      else if (r < 0.14) kind = 'sluice';    // gate tile: standing here slows flood
      else if (r < 0.20) kind = 'mud';       // costs 2 movement
      tiles.push({ x, y, kind, height: terraceHeight(y) });
    }
  }
  return tiles;
}

export function tileAt(tiles, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return tiles[y * COLS + x];
}

// Water depth on a tile given the current flood level (0 = dry season).
export function waterDepth(tile, floodLevel) {
  return Math.max(0, floodLevel - tile.height);
}

export function isFlooded(tile, floodLevel) { return waterDepth(tile, floodLevel) > 0; }
export function isDeep(tile, floodLevel) { return waterDepth(tile, floodLevel) >= 2; }

// Cover from bunds and scarecrows: -25% hit chance, -2 damage.
export function coverOf(tile) {
  if (!tile) return 0;
  if (tile.kind === 'bund') return 2;
  if (tile.kind === 'scarecrow') return 1;
  return 0;
}

export function moveCost(tile, floodLevel) {
  if (!tile || tile.kind === 'bund') return Infinity;
  let c = 1;
  if (tile.kind === 'mud') c += 1;
  if (isFlooded(tile, floodLevel)) c += 1;
  if (isDeep(tile, floodLevel)) c += 1;
  return c;
}

// Standing on a sluice gate holds the flood back for one extra round.
export function sluiceHeld(units, tiles) {
  return units.some(u => u.side === 'player' && u.hp > 0 &&
    tileAt(tiles, u.x, u.y)?.kind === 'sluice');
}

// End of round: deep water drags every unit one tile downhill (south),
// or deals 4 drowning damage when the drift is blocked.
export function applyFloodDrift(state, log) {
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const t = tileAt(state.tiles, u.x, u.y);
    if (!isDeep(t, state.floodLevel)) continue;
    const below = tileAt(state.tiles, u.x, u.y + 1);
    const occupied = state.units.some(o => o.hp > 0 && o.x === u.x && o.y === u.y + 1);
    if (below && below.kind !== 'bund' && !occupied) {
      u.y += 1;
      log(t('swept',{name:unitName(u)}));
    } else {
      u.hp -= 4;
      log(t('drowning',{name:unitName(u)}));
    }
  }
}

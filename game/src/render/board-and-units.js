// Board rendering: terraced paddies in shelf bands, flood water climbing
// from the low rows, bunds and scarecrows as cover, distinct unit
// silhouettes per class, move-range and danger overlays that never hide
// the board underneath.

import { COLS, ROWS, tileAt, waterDepth } from '../depth/terrain-cover-height.js';
import { reachableTiles, dangerZone } from '../rules/move-and-range.js';
import { telegraphIntents } from '../ai/enemy-scoring.js';

export const BOARD = { x: 36, y: 96, tile: 72 };
export const tileCenter = (x, y) => ({
  px: BOARD.x + x * BOARD.tile + BOARD.tile / 2,
  py: BOARD.y + y * BOARD.tile + BOARD.tile / 2,
});

const SHELF = ['#7fae4e','#86b354','#7aa84c','#8fbc5c','#74a248','#95c164','#6e9c44','#9cc76c','#679640'];

export function drawBoard(ctx, state) {
  // backdrop hills
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#274d38'); grad.addColorStop(1, '#16281e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,214,120,.9)';
  ctx.beginPath(); ctx.arc(1180, 52, 30, 0, 7); ctx.fill();

  const danger = state.showDanger ? dangerZone(state) : new Set();
  const reach = state.selected && !state.selected.moved && state.phase === 'player'
    ? reachableTiles(state, state.selected) : new Map();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = tileAt(state.tiles, x, y);
      const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile;
      ctx.fillStyle = SHELF[t.height % SHELF.length];
      ctx.fillRect(px, py, BOARD.tile, BOARD.tile);
      // rice seedlings
      ctx.strokeStyle = 'rgba(46,92,36,.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const sx = px + 12 + i * 16, sy = py + BOARD.tile - 10;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 3, sy - 14);
        ctx.moveTo(sx, sy); ctx.lineTo(sx + 3, sy - 16); ctx.stroke();
      }
      if (t.kind === 'mud') { ctx.fillStyle = 'rgba(96,68,40,.55)'; ctx.fillRect(px+4, py+4, BOARD.tile-8, BOARD.tile-8); }
      if (t.kind === 'bund') {
        ctx.fillStyle = '#7a5a34'; ctx.fillRect(px+3, py+22, BOARD.tile-6, 28);
        ctx.fillStyle = '#96703f'; ctx.fillRect(px+3, py+22, BOARD.tile-6, 7);
      }
      if (t.kind === 'scarecrow') drawScarecrow(ctx, px + 36, py + 40);
      if (t.kind === 'sluice') {
        ctx.fillStyle = '#5a4632'; ctx.fillRect(px+8, py+10, BOARD.tile-16, 12);
        ctx.fillStyle = '#8a6c48'; ctx.fillRect(px+14, py+22, 8, 34); ctx.fillRect(px+50, py+22, 8, 34);
        ctx.fillStyle = '#d9b45b'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
        ctx.fillText('SLUICE', px + 36, py + 68);
      }
      const depth = waterDepth(t, state.floodLevel);
      if (depth > 0) {
        ctx.fillStyle = depth >= 2 ? 'rgba(28,92,160,.72)' : 'rgba(52,132,196,.52)';
        ctx.fillRect(px, py + BOARD.tile - 14 - depth * 12, BOARD.tile, 14 + depth * 12);
        ctx.strokeStyle = 'rgba(200,235,255,.8)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let wx = 0; wx <= BOARD.tile; wx += 8)
          ctx.lineTo(px + wx, py + BOARD.tile - 14 - depth * 12 + Math.sin(wx / 7) * 2.5);
        ctx.stroke();
      }
      if (danger.has(x + ',' + y) && state.phase === 'player') {
        ctx.fillStyle = 'rgba(220,60,50,.16)'; ctx.fillRect(px, py, BOARD.tile, BOARD.tile);
      }
      if (reach.has(x + ',' + y)) {
        ctx.fillStyle = 'rgba(255,230,120,.42)'; ctx.fillRect(px+3, py+3, BOARD.tile-6, BOARD.tile-6);
        ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 2;
        ctx.strokeRect(px+3, py+3, BOARD.tile-6, BOARD.tile-6);
      }
      ctx.strokeStyle = 'rgba(20,40,24,.45)'; ctx.lineWidth = 1;
      ctx.strokeRect(px + .5, py + .5, BOARD.tile, BOARD.tile);
    }
    // shelf height label
    ctx.fillStyle = 'rgba(255,244,200,.85)'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'left';
    ctx.fillText('▲' + (ROWS - y), 4, BOARD.y + y * BOARD.tile + 40);
  }

  if (state.showIntent) drawIntents(ctx, state);
  for (const u of state.units) if (u.hp > 0) drawUnit(ctx, state, u);
  if (state.selected) {
    const c = tileCenter(state.selected.x, state.selected.y);
    ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.px, c.py, 31, 0, 7); ctx.stroke();
  }
  if (state.forecastTarget) {
    const c = tileCenter(state.forecastTarget.x, state.forecastTarget.y);
    ctx.strokeStyle = '#ff5a4c'; ctx.lineWidth = 3;
    ctx.strokeRect(c.px - 33, c.py - 33, 66, 66);
  }
}

function drawScarecrow(ctx, cx, cy) {
  ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy - 18);
  ctx.moveTo(cx - 16, cy - 8); ctx.lineTo(cx + 16, cy - 8); ctx.stroke();
  ctx.fillStyle = '#d9b45b'; ctx.beginPath(); ctx.arc(cx, cy - 24, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.fillRect(cx - 13, cy - 30, 26, 5);
}

function drawIntents(ctx, state) {
  for (const { enemy, plan } of telegraphIntents(state)) {
    if (!plan || plan.pinned) continue;
    const a = tileCenter(enemy.x, enemy.y), b = tileCenter(plan.spot.x, plan.spot.y);
    if (a.px !== b.px || a.py !== b.py) {
      ctx.strokeStyle = 'rgba(255,90,76,.85)'; ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff5a4c';
      ctx.beginPath(); ctx.arc(b.px, b.py, 6, 0, 7); ctx.fill();
    }
    if (plan.target) {
      const t = tileCenter(plan.target.x, plan.target.y);
      ctx.strokeStyle = 'rgba(255,90,76,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.px, b.py); ctx.lineTo(t.px, t.py); ctx.stroke();
      ctx.fillStyle = '#ffd2cc'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('!', t.px + 24, t.py - 22);
    }
  }
}

function drawUnit(ctx, state, u) {
  const { px, py } = tileCenter(u.x, u.y);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(px, py + 24, 22, 7, 0, 0, 7); ctx.fill();
  const r = u.boss ? 30 : 24;
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.side === 'player' ? '#fff3cf' : '#2a1414';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (u.side === 'player') ctx.arc(px, py, r, 0, 7);
  else { // pests are spiky silhouettes, never circles
    for (let i = 0; i < 10; i++) {
      const ang = i / 10 * Math.PI * 2, rad = i % 2 ? r * .78 : r;
      const vx = px + Math.cos(ang) * rad, vy = py + Math.sin(ang) * rad;
      i ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy);
    }
    ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  if (u.acted && u.side === 'player') { ctx.fillStyle = 'rgba(20,30,20,.45)'; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = u.side === 'player' ? '#20301c' : '#fff0e8';
  ctx.font = `bold ${u.boss ? 30 : 24}px Georgia`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(u.glyph, px, py + 1);
  ctx.textBaseline = 'alphabetic';
  // hp bar
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(px - 24, py + r + 3, 48, 7);
  ctx.fillStyle = u.hp / u.maxHp > .35 ? '#7ed957' : '#ff5a4c';
  ctx.fillRect(px - 23, py + r + 4, 46 * Math.max(0, u.hp / u.maxHp), 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia';
  ctx.fillText(`${u.hp}`, px, py + r + 20);
  if (u.marked) { ctx.fillStyle = '#ffe678'; ctx.font = 'bold 16px Georgia'; ctx.fillText('◎', px + 24, py - 20); }
  if (u.pinned) { ctx.fillStyle = '#bfe8ff'; ctx.font = 'bold 13px Georgia'; ctx.fillText('PIN', px, py - r - 6); }
  if (u.burn > 0) { ctx.fillStyle = '#ffb04c'; ctx.font = 'bold 15px Georgia'; ctx.fillText('♨', px - 24, py - 20); }
}

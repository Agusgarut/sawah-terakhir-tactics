// Board rendering: terraced rice paddies at dusk. Every shelf is a
// textured band with a raised bund lip, seeded rice clumps, reflective
// flood water climbing from the low rows, wooden sluice gates and
// scarecrows as cover. Units are drawn sprites — farmers with hats and
// class weapons, pests with species silhouettes — never letter tokens.

import { COLS, ROWS, tileAt, waterDepth } from '../depth/terrain-cover-height.js';
import { reachableTiles, dangerZone } from '../rules/move-and-range.js';
import { telegraphIntents } from '../ai/enemy-scoring.js';
import { drawBackdropImage, drawSprite } from './painted-assets.js';
import { forecast } from '../rules/forecast-and-flanking.js';
import { t, unitName } from '../depth/language-menu.js';

export const BOARD = { x: 36, y: 96, tile: 72 };
export const tileCenter = (x, y) => ({
  px: BOARD.x + x * BOARD.tile + BOARD.tile / 2,
  py: BOARD.y + y * BOARD.tile + BOARD.tile / 2,
});

function hash(x, y, n) {
  let s = (x * 374761393 + y * 668265263 + n * 1442695041) >>> 0;
  s = (s ^ (s >> 13)) * 1274126177 >>> 0;
  return ((s ^ (s >> 16)) >>> 0) / 4294967296;
}

const SHELF_TOP = ['#a8c95e', '#9dc356', '#93bc50', '#88b34b', '#7da946', '#72a040', '#679638', '#5c8c31', '#527f2b'];
const SHELF_BOT = ['#7fae4e', '#76a548', '#6d9c42', '#64923c', '#5b8836', '#527e30', '#49742a', '#406a24', '#375f1f'];
// Agus type spec, mirrored for canvas (offline local fallbacks only):
// .font-display Cinzel/Playfair/Georgia 700 ls .02em shadow 0 2px 6px
// rgba(18,22,12,.55) · .font-panel-title Jakarta/Inter uppercase ls .1em
// · .font-num Jakarta/Inter tabular-nums 700.
export const SANS = '"Plus Jakarta Sans", "Inter", system-ui, "Liberation Sans", "DejaVu Sans", Arial, sans-serif';
export const SERIF = '"Cinzel", "Playfair Display", Georgia, "Liberation Serif", "DejaVu Serif", serif';
export function displayShadow(ctx, on = true) {
  ctx.shadowColor = on ? 'rgba(18,22,12,0.55)' : 'transparent';
  ctx.shadowBlur = on ? 8 : 0; ctx.shadowOffsetY = on ? 3 : 0; ctx.shadowOffsetX = 0;
}
export function tabular(ctx) { try { ctx.fontVariantNumeric = 'tabular-nums'; } catch {} }

export function drawBoard(ctx, state) {
  drawBackdrop(ctx);
  const danger = state.showDanger ? dangerZone(state) : new Set();
  const reach = state.selected && !state.selected.moved && state.phase === 'player'
    ? reachableTiles(state, state.selected) : new Map();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.roundRect(BOARD.x - 8, BOARD.y - 8, COLS * 72 + 16, ROWS * 72 + 16, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(BOARD.x - 8, BOARD.y - 8, COLS * 72 + 16, ROWS * 72 + 16, 10); ctx.stroke();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y, danger, reach);
    const py = BOARD.y + y * 72;
    ctx.fillStyle = 'rgba(24,38,22,.92)';
    ctx.beginPath(); ctx.roundRect(2, py + 24, 28, 24, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,77,.7)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = `700 13px ${SANS}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('▲' + (ROWS - y), 16, py + 37);
    ctx.textBaseline = 'alphabetic';
  }

  if (state.showIntent) drawIntents(ctx, state);
  const units = state.units.filter(u => u.hp > 0).slice().sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, state, u);
  if (state.showIntent) drawIntentPills(ctx, state);
  drawFloodWeather(ctx, state);

  if (state.selected && state.selected.hp > 0) {
    const c = tileCenter(state.selected.x, state.selected.y);
    ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 3;
    ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.arc(c.px, c.py + 2, 33, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe678';
    ctx.beginPath();
    ctx.moveTo(c.px - 9, c.py - 48); ctx.lineTo(c.px + 9, c.py - 48); ctx.lineTo(c.px, c.py - 36);
    ctx.closePath(); ctx.fill();
  }
  if (state.forecastTarget && state.forecastTarget.hp > 0) {
    const c = tileCenter(state.forecastTarget.x, state.forecastTarget.y);
    if (state.selected) {
      const f = forecast(state, state.selected, state.forecastTarget);
      drawStrikeFx(ctx, c.px, c.py, f);
      // Damage burst: starburst plate + big number.
      ctx.save(); ctx.translate(c.px + 56, c.py - 90); ctx.rotate(-.08);
      ctx.fillStyle = 'rgba(176,48,36,.94)';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, r = i % 2 ? 27 : 36;
        const vx = Math.cos(a) * r, vy = Math.sin(a) * r * .78;
        i ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `700 36px ${SERIF}`; ctx.textAlign = 'center'; tabular(ctx);
      ctx.strokeStyle = 'rgba(40,16,8,.92)'; ctx.lineWidth = 5;
      ctx.strokeText('−' + f.dmg, 0, 13);
      ctx.fillStyle = '#fff3d0'; ctx.fillText('−' + f.dmg, 0, 13);
      ctx.restore();
      ctx.font = `italic 700 13px ${SERIF}`; ctx.textAlign = 'center';
      const hitLabel = f.lethal ? t('lethalSmall') : t('hitPct',{n:f.hit});
      ctx.strokeStyle = 'rgba(40,16,8,.92)'; ctx.lineWidth = 4;
      ctx.strokeText(hitLabel, c.px + 56, c.py - 48);
      ctx.fillStyle = '#fff3d0'; ctx.fillText(hitLabel, c.px + 56, c.py - 48);
      // Flank / height chips in a row below the HP bar, clear of the
      // sprite itself.
      const chips = [];
      if (f.heightDiff > 0) chips.push([`▲ +${f.heightDiff}`, '#1e6a9e']);
      if (f.heightDiff < 0) chips.push([`▼ ${f.heightDiff}`, '#b03024']);
      if (f.flank) chips.push(['⚔ ' + t('flank'), '#2e6e34']);
      if (f.cover) chips.push(['🛡 −' + f.cover, '#6a5138']);
      ctx.font = `700 11.5px ${SANS}`; tabular(ctx);
      // Chips pinned to the target tile's top-left corner, stacked
      // down the tile edge: clear of faces, hats, HP bars and the
      // SLUICE label at the tile floor.
      let chipY = BOARD.y + state.forecastTarget.y * 72 + 2;
      for (const [label, color] of chips) {
        const cw = ctx.measureText(label).width + 13;
        // Outside the target tile entirely (left neighbour's top corner,
        // or the right neighbour in column 0): never on the sprite,
        // its face/hat, the HP bar or the SLUICE label below.
        const tileX = BOARD.x + state.forecastTarget.x * 72;
        const chipX = state.forecastTarget.x > 1 ? tileX - cw - 68 : tileX + 72 + 5;
        ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=5; ctx.shadowOffsetY=2;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(chipX, chipY, cw, 19, 9); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(255,243,208,.95)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#fff6da'; ctx.textAlign = 'center';
        ctx.fillText(label, chipX + cw / 2, chipY + 14);
        chipY += 23;
      }
      ctx.textAlign = 'left';
    }
    ctx.strokeStyle = '#ff5a4c'; ctx.lineWidth = 3.5;
    const r = 34, l = 14;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(c.px + sx * r, c.py + sy * r - sy * l);
      ctx.lineTo(c.px + sx * r, c.py + sy * r);
      ctx.lineTo(c.px + sx * r - sx * l, c.py + sy * r);
      ctx.stroke();
    }
  }
}

// Dynamic flood weather: mist/spray particles thicken with the flood
// level, light ripples run across the drowned rows, and a pulsing
// warning frame + pill appear the round before the water climbs.
function drawFloodWeather(ctx, state) {
  const level = state.floodLevel || 0;
  if (level <= 0) return;
  const now = performance.now();
  const bw = COLS * 72, bh = ROWS * 72;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(BOARD.x, BOARD.y, bw, bh, 6); ctx.clip();
  // Light ripples on flooded rows.
  for (let y = 0; y < ROWS; y++) {
    const height = ROWS - 1 - y;
    if (height >= level) continue;
    const py = BOARD.y + y * 72;
    for (let i = 0; i < 7; i++) {
      const phase = (now / 1400 + hash(i, y, 410)) % 1;
      const cx = BOARD.x + 50 + hash(i, y, 411) * (bw - 100) + Math.sin(now / 900 + i) * 8;
      const cy = py + 34 + hash(i, y, 412) * 30;
      const r = 7 + phase * 30;
      ctx.strokeStyle = `rgba(205,240,255,${.5 * (1 - phase)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .3, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(255,238,180,${.32 * (1 - phase)})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, r * .62, r * .19, 0, 0, 7); ctx.stroke();
    }
  }
  // Mist + spray particles, denser and faster as the flood climbs.
  const count = 34 + level * 30;
  for (let i = 0; i < count; i++) {
    const speed = .018 + level * .008 + hash(i, 1, 420) * .02;
    const fall = (hash(i, 2, 421) + now * speed / 1000) % 1;
    const px = BOARD.x + hash(i, 3, 422) * bw + Math.sin(now / 700 + i * 1.7) * 9 - fall * 26;
    const py = BOARD.y + fall * bh;
    const nearWater = py > BOARD.y + bh - level * 72 - 90;
    ctx.strokeStyle = nearWater ? 'rgba(190,232,255,.62)' : 'rgba(215,240,248,.34)';
    ctx.lineWidth = nearWater ? 1.9 : 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3.5, py + 8 + level * 2); ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = 'rgba(225,246,255,.55)';
      ctx.beginPath(); ctx.arc(px + 5, py + 3, 1.7, 0, 7); ctx.fill();
    }
  }
  ctx.lineCap = 'butt';
  // Low mist band hugging the waterline.
  const wy = BOARD.y + bh - level * 72;
  const mg = ctx.createLinearGradient(0, wy - 44, 0, wy + 26);
  mg.addColorStop(0, 'rgba(205,238,250,0)');
  mg.addColorStop(.65, `rgba(205,238,250,${.10 + level * .035})`);
  mg.addColorStop(1, 'rgba(205,238,250,0)');
  ctx.fillStyle = mg; ctx.fillRect(BOARD.x, wy - 44, bw, 70);
  ctx.restore();

  // Warning frame the round before the climb.
  const risesNext = state.diff && (state.diff.floodEvery - state.floodClock) <= 1;
  if (risesNext && !state.over) {
    const pulse = .5 + .5 * Math.sin(now / 300);
    ctx.save();
    ctx.shadowColor = `rgba(64,180,255,${.55 + pulse * .4})`;
    ctx.shadowBlur = 12 + pulse * 12;
    ctx.strokeStyle = `rgba(110,205,255,${.72 + pulse * .28})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.roundRect(BOARD.x - 4, BOARD.y - 4, bw + 8, bh + 8, 9); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = `rgba(255,190,80,${.5 + pulse * .4})`; ctx.lineWidth = 1.6;
    ctx.setLineDash([14, 10]); ctx.lineDashOffset = -now / 40;
    ctx.beginPath(); ctx.roundRect(BOARD.x + 3, BOARD.y + 3, bw - 6, bh - 6, 6); ctx.stroke();
    ctx.setLineDash([]);
    // The exact terrace row that drowns next gets a pulsing warning
    // line along its bund, so nobody has to count rows from the bottom.
    const nextRowY = BOARD.y + (ROWS - 1 - level) * 72;
    if (level < ROWS) {
      // Translucent water sheet over the whole at-risk row, deeper at
      // the floor, so the next-to-drown terrace reads at a glance.
      const wash = ctx.createLinearGradient(0, nextRowY, 0, nextRowY + 72);
      wash.addColorStop(0, `rgba(90,190,245,${.20 + pulse * .14})`);
      wash.addColorStop(.55, `rgba(46,140,220,${.34 + pulse * .16})`);
      wash.addColorStop(1, `rgba(18,92,175,${.52 + pulse * .18})`);
      ctx.fillStyle = wash;
      ctx.fillRect(BOARD.x, nextRowY, bw, 72);
      // Animated water surface line along the top of the row.
      ctx.strokeStyle = `rgba(220,246,255,${.75 + pulse * .25})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let wx = BOARD.x; wx <= BOARD.x + bw; wx += 12)
        ctx.lineTo(wx, nextRowY + 5 + Math.sin(now / 260 + wx / 34) * 2.6);
      ctx.stroke();
      // Row label pill on whichever end of the at-risk row is empty,
      // so it never sits on a farmer's hat or head.
      const rowLabel = t('nextFloodRow');
      ctx.font = `700 12px ${SANS}`; tabular(ctx);
      const rlw = ctx.measureText(rowLabel).width + 20;
      const rowY = ROWS - 1 - level;
      const occupied = state.units.filter(u => u.hp > 0 && u.y >= rowY - 1 && u.y <= rowY).map(u => u.x);
      const leftFree = !occupied.some(x => x <= 2);
      const rightFree = !occupied.some(x => x >= COLS - 3);
      const pillX = (!leftFree && rightFree) ? BOARD.x + bw - rlw - 8 : BOARD.x + 8;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 2;
      ctx.fillStyle = 'rgba(8,52,92,.95)';
      ctx.beginPath(); ctx.roundRect(pillX, nextRowY + 9, rlw, 22, 11); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#aee2ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(pillX, nextRowY + 9, rlw, 22, 11); ctx.stroke();
      ctx.fillStyle = '#eaf7ff'; ctx.textAlign = 'center';
      ctx.fillText(rowLabel, pillX + rlw / 2, nextRowY + 24.5);
      ctx.textAlign = 'left';
      ctx.save();
      ctx.shadowColor = 'rgba(255,170,60,.95)'; ctx.shadowBlur = 10 + pulse * 8;
      ctx.strokeStyle = `rgba(255,196,84,${.85 + pulse * .15})`; ctx.lineWidth = 3.6;
      ctx.setLineDash([18, 10]); ctx.lineDashOffset = -now / 32;
      ctx.beginPath();
      ctx.moveTo(BOARD.x, nextRowY + 70); ctx.lineTo(BOARD.x + bw, nextRowY + 70);
      ctx.stroke();
      ctx.restore(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffd76a';
      for (let cx2 = BOARD.x + 36; cx2 < BOARD.x + bw; cx2 += 72) {
        const bob = Math.sin(now / 300 + cx2 / 40) * 2.4;
        ctx.beginPath();
        ctx.moveTo(cx2 - 8, nextRowY + 58 + bob);
        ctx.lineTo(cx2 + 8, nextRowY + 58 + bob);
        ctx.lineTo(cx2, nextRowY + 67 + bob);
        ctx.closePath(); ctx.fill();
      }
    }
    const label = t('floodWarning');
    ctx.font = `700 13px ${SANS}`; tabular(ctx);
    const lw = ctx.measureText(label).width + 28;
    const lx = BOARD.x + bw / 2 - lw / 2, ly = BOARD.y + 8;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 3;
    const wg = ctx.createLinearGradient(lx, ly, lx, ly + 27);
    wg.addColorStop(0, 'rgba(14,74,116,.96)'); wg.addColorStop(1, 'rgba(8,44,76,.96)');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.roundRect(lx, ly, lw, 27, 13); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#eaf7ff'; ctx.textAlign = 'center';
    ctx.fillText(label, lx + lw / 2, ly + 18.5);
    ctx.textAlign = 'left';
  }
}

// Slash arc + water splash + dust burst on the forecast target, so the
// preview reads as an impact, not just a number.
function drawStrikeFx(ctx, px, py, f) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [off, wdt, col] of [[0, 7, 'rgba(255,246,220,.95)'], [7, 3.4, 'rgba(255,214,106,.9)'], [-8, 2.6, 'rgba(255,120,90,.85)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt;
    ctx.beginPath();
    ctx.arc(px + off, py - 14, 40, -2.35, -.55);
    ctx.stroke();
  }
  // Splash droplets kicked up from the paddy water.
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * (.12 + hash(i, 3, 7) * .76);
    const r = 26 + hash(i, 3, 8) * 30;
    const dx = px + Math.cos(a) * r, dy = py + 22 + Math.sin(a) * r * .55;
    ctx.fillStyle = i % 3 ? 'rgba(190,232,255,.95)' : 'rgba(255,246,220,.95)';
    ctx.beginPath(); ctx.ellipse(dx, dy, 2.6, 4.2, a + Math.PI / 2, 0, 7); ctx.fill();
  }
  // Dust puffs at the feet.
  for (let i = 0; i < 5; i++) {
    const dx = px - 30 + i * 15 + (hash(i, 5, 9) - .5) * 8;
    ctx.fillStyle = 'rgba(216,192,150,.5)';
    ctx.beginPath(); ctx.ellipse(dx, py + 28, 11, 5.5, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawBackdrop(ctx) {
  if (drawBackdropImage(ctx)) {
    ctx.fillStyle = 'rgba(18,28,34,.34)'; ctx.fillRect(0, 0, 1280, 800);
    return;
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#1d3a2c'); grad.addColorStop(.55, '#16301f'); grad.addColorStop(1, '#0e2115');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(38,74,52,.55)';
  ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(180, 30); ctx.lineTo(340, 96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(30,62,44,.5)';
  ctx.beginPath(); ctx.moveTo(700, 96); ctx.lineTo(900, 22); ctx.lineTo(1120, 96); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const fx = hash(i, 7, 1) * 1280, fy = 90 + hash(i, 7, 2) * 700;
    ctx.fillStyle = `rgba(255,226,140,${.12 + hash(i, 7, 3) * .3})`;
    ctx.beginPath(); ctx.arc(fx, fy, 1.4 + hash(i, 7, 4) * 1.6, 0, 7); ctx.fill();
  }
}

function drawTile(ctx, state, x, y, danger, reach) {
  const tile = tileAt(state.tiles, x, y);
  const px = BOARD.x + x * 72, py = BOARD.y + y * 72;
  const shelf = Math.min(8, Math.max(0, 8 - tile.height));
  const g = ctx.createLinearGradient(px, py, px, py + 72);
  g.addColorStop(0, SHELF_TOP[shelf]); g.addColorStop(1, SHELF_BOT[shelf]);
  // Terrace story in the shading: high shelves dry, bright and opaque;
  // low shelves wet, dark and glassy. The step must read row by row.
  ctx.save(); ctx.globalAlpha = .52 + tile.height * .045; ctx.fillStyle = g; ctx.fillRect(px, py, 72, 72); ctx.restore();
  const dryFrac = tile.height / 8;
  if (dryFrac > .45) { // sun-baked warmth up high
    ctx.fillStyle = `rgba(255,226,140,${(dryFrac - .45) * .30})`;
    ctx.fillRect(px, py, 72, 72);
  } else { // soaked blue-green gloom down low
    ctx.fillStyle = `rgba(8,44,54,${(.45 - dryFrac) * .62})`;
    ctx.fillRect(px, py, 72, 72);
  }
  // Terrace drop shadow: the shelf above shades this row's top edge,
  // deeper on the high rows so ▲1..▲9 reads without the numbers.
  const shadeH = 5 + tile.height * 1.5;
  const sg = ctx.createLinearGradient(px, py, px, py + shadeH + 8);
  sg.addColorStop(0, `rgba(10,24,10,${.5 + tile.height * .035})`);
  sg.addColorStop(1, 'rgba(16,34,16,0)');
  ctx.fillStyle = sg; ctx.fillRect(px, py, 72, shadeH + 8);
  ctx.fillStyle = 'rgba(255,240,190,.28)'; ctx.fillRect(px, py + shadeH, 72, 1.6);
  const tint = hash(x, y, 5);
  ctx.fillStyle = tint > .5 ? `rgba(255,246,180,${(tint - .5) * .30})` : `rgba(16,44,18,${(.5 - tint) * .34})`;
  ctx.fillRect(px, py, 72, 72);
  const sheen = ctx.createLinearGradient(px, py, px + 72, py + 72);
  sheen.addColorStop(0, 'rgba(190,230,255,.20)');
  sheen.addColorStop(.45, 'rgba(190,230,255,.02)');
  sheen.addColorStop(1, 'rgba(120,190,230,.14)');
  ctx.fillStyle = sheen; ctx.fillRect(px + 3, py + 3, 66, 58);

  drawTileDetail(ctx, x, y, px, py, tile, state);
  drawRice(ctx, x, y, px, py);
  if (tile.kind === 'mud') drawMud(ctx, x, y, px, py);
  if (tile.kind === 'bund') drawBund(ctx, x, y, px, py);
  if (tile.kind === 'scarecrow') drawScarecrow(ctx, px + 36, py + 44);
  if (tile.kind === 'sluice') drawSluice(ctx, px, py);

  const depth = waterDepth(tile, state.floodLevel);
  if (depth > 0) {
    const wh = Math.min(70, 20 + depth * 18);
    const wg = ctx.createLinearGradient(px, py + 72 - wh, px, py + 72);
    wg.addColorStop(0, depth >= 2 ? 'rgba(36,110,180,.78)' : 'rgba(64,150,210,.62)');
    wg.addColorStop(1, depth >= 2 ? 'rgba(16,62,120,.88)' : 'rgba(30,100,170,.75)');
    ctx.fillStyle = wg; ctx.fillRect(px, py + 72 - wh, 72, wh);
    ctx.strokeStyle = 'rgba(215,242,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let wx = 0; wx <= 72; wx += 6)
      ctx.lineTo(px + wx, py + 72 - wh + Math.sin((wx + x * 13) / 7) * 2.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,235,255,.4)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const wy = py + 72 - wh + 10 + i * 13, off = hash(x, y, 20 + i) * 30;
      ctx.beginPath(); ctx.moveTo(px + 6 + off, wy); ctx.lineTo(px + 26 + off, wy); ctx.stroke();
    }
    if (depth >= 2) {
      ctx.fillStyle = 'rgba(255,240,200,.95)';
      ctx.font = `700 10px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(t('deep'), px + 36, py + 42);
    }
  }

  // Terrace cliff face: tall earth strata so each shelf visibly steps down.
  const lip = ctx.createLinearGradient(px, py + 59, px, py + 72);
  lip.addColorStop(0, '#a87e48'); lip.addColorStop(.28, '#7a5a34'); lip.addColorStop(.62, '#543e22'); lip.addColorStop(1, '#33240f');
  ctx.fillStyle = lip; ctx.fillRect(px, py + 60, 72, 12);
  ctx.fillStyle = 'rgba(255,238,180,.75)'; ctx.fillRect(px, py + 60, 72, 2.4);
  ctx.fillStyle = 'rgba(40,26,12,.55)'; ctx.fillRect(px, py + 64, 72, 2);
  ctx.fillStyle = 'rgba(255,220,160,.28)'; ctx.fillRect(px, py + 65, 72, 1.6);
  for (let i = 0; i < 4; i++) {
    const sx = px + 8 + hash(x, y, 30 + i) * 56;
    ctx.fillStyle = 'rgba(60,44,26,.8)';
    ctx.beginPath(); ctx.ellipse(sx, py + 68, 3.8, 2.5, 0, 0, 7); ctx.fill();
  }

  if (tile.kind === 'sluice') {
    const label = t('sluice');
    ctx.font = `700 10px ${SANS}`;
    const lw = Math.min(68, ctx.measureText(label).width + 14);
    ctx.fillStyle = 'rgba(16,30,18,.92)';
    ctx.beginPath(); ctx.roundRect(px + 36 - lw / 2, py + 50, lw, 15, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,77,.85)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
    ctx.fillText(label, px + 36, py + 61);
  }

  drawSpecialTileIcon(ctx, tile, px, py);

  // Height read at the tile edge: high ground (▲7+) wears a warm gold
  // rim along its top and left edges; low ground (▲3 and under, first
  // to drown) sinks under a cool blue shadow on the same edges.
  if (tile.height >= 6) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,205,80,.75)'; ctx.shadowBlur = 6;
    ctx.strokeStyle = 'rgba(255,222,130,.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + 26); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + 70, py + 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,226,150,.16)'; ctx.fillRect(px, py, 72, 10);
  } else if (tile.height <= 2) {
    const lg = ctx.createLinearGradient(px, py, px, py + 72);
    lg.addColorStop(0, 'rgba(24,72,120,.34)'); lg.addColorStop(1, 'rgba(24,72,120,.10)');
    ctx.fillStyle = lg; ctx.fillRect(px, py, 72, 72);
    ctx.strokeStyle = 'rgba(110,190,245,.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + 26); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + 70, py + 2);
    ctx.stroke();
  }

  if (danger.has(x + ',' + y) && state.phase === 'player') {
    const pulse = .5 + .5 * Math.sin(performance.now() / 420 + (x + y) * .7);
    ctx.fillStyle = `rgba(220,52,40,${.08 + pulse * .05})`; ctx.fillRect(px, py, 72, 72);
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py, 72, 72); ctx.clip();
    ctx.strokeStyle = `rgba(255,86,64,${.20 + pulse * .14})`; ctx.lineWidth = 3.4;
    for (let d = -72; d < 144; d += 17) {
      ctx.beginPath(); ctx.moveTo(px + d, py + 74); ctx.lineTo(px + d + 74, py - 2); ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(255,70,50,.8)'; ctx.shadowBlur = 5 + pulse * 5;
    ctx.strokeStyle = `rgba(255,110,88,${.45 + pulse * .3})`; ctx.lineWidth = 1.8;
    ctx.strokeRect(px + 2.5, py + 2.5, 67, 67);
    ctx.restore();
  }

  if (reach.has(x + ',' + y)) {
    const pulse = .5 + .5 * Math.sin(performance.now() / 380 + (x - y) * .8);
    ctx.fillStyle = `rgba(255,224,110,${.30 + pulse * .16})`; ctx.fillRect(px + 2, py + 2, 68, 68);
    ctx.save();
    ctx.shadowColor = 'rgba(255,214,80,.95)'; ctx.shadowBlur = 8 + pulse * 7;
    ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 3.4;
    const r = 33, l = 12, cx = px + 36, cy = py + 36;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * r, cy + sy * r - sy * l);
      ctx.lineTo(cx + sx * r, cy + sy * r);
      ctx.lineTo(cx + sx * r - sx * l, cy + sy * r);
      ctx.stroke();
    }
    ctx.restore();
    const cost = reach.get(x + ',' + y);
    if (typeof cost === 'number' && cost > 0) {
      ctx.fillStyle = 'rgba(30,42,18,.85)';
      ctx.beginPath(); ctx.roundRect(px + 50, py + 5, 17, 15, 4); ctx.fill();
      ctx.fillStyle = '#ffe678'; ctx.font = `700 10px ${SANS}`;
      ctx.textAlign = 'center'; ctx.fillText(String(cost), px + 58.5, py + 16);
    }
  }

  // Verticals stay faint; the horizontal terrace edge carries the 3D
  // step: thick dark bund border, warm highlight above it, cliff
  // shadow cast onto the shelf below.
  ctx.strokeStyle = 'rgba(18,38,20,.07)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px + .5, py); ctx.lineTo(px + .5, py + 72); ctx.stroke();
  ctx.fillStyle = 'rgba(255,242,190,.85)'; ctx.fillRect(px, py + 59.4, 72, 2.6);
  ctx.fillStyle = 'rgba(16,10,4,.96)'; ctx.fillRect(px, py + 67.5, 72, 4.5);
  const cliffShade = ctx.createLinearGradient(px, py + 72, px, py + 84);
  cliffShade.addColorStop(0,'rgba(8,18,8,.42)'); cliffShade.addColorStop(1,'rgba(8,18,8,0)');
  ctx.fillStyle = cliffShade; ctx.fillRect(px, py + 72, 72, 12);
}

// Recognisable-at-a-glance badge for special tiles, top-left corner:
// shield = COVER (bund/scarecrow), gate = SLUICE, droplet = MUD +1.
function drawSpecialTileIcon(ctx, tile, px, py) {
  if (!['bund', 'scarecrow', 'sluice', 'mud'].includes(tile.kind)) return;
  const cx = px + 15, cy = py + 15;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  const g = ctx.createRadialGradient(cx - 3, cy - 4, 2, cx, cy, 12);
  if (tile.kind === 'sluice') { g.addColorStop(0, '#2c7ab8'); g.addColorStop(1, '#123f63'); }
  else if (tile.kind === 'mud') { g.addColorStop(0, '#8a5f34'); g.addColorStop(1, '#463014'); }
  else { g.addColorStop(0, '#4c8a3e'); g.addColorStop(1, '#23471e'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 11.5, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,233,168,.95)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 11.5, 0, 7); ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (tile.kind === 'mud') {
    // Mud droplet with a splash crown.
    ctx.fillStyle = '#f0d9ae';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7.5);
    ctx.quadraticCurveTo(cx + 5.6, cy + .5, cx + 4.6, cy + 3.6);
    ctx.quadraticCurveTo(cx + 3.6, cy + 7, cx, cy + 7);
    ctx.quadraticCurveTo(cx - 3.6, cy + 7, cx - 4.6, cy + 3.6);
    ctx.quadraticCurveTo(cx - 5.6, cy + .5, cx, cy - 7.5);
    ctx.fill();
    ctx.fillStyle = '#7a5228';
    ctx.beginPath(); ctx.ellipse(cx - 1.6, cy + 2.4, 1.7, 2.4, -.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f0d9ae'; ctx.lineWidth = 1.6;
    for (const dx of [-6.5, 0, 6.5]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 7.6); ctx.lineTo(cx + dx * 1.25, cy + 4.8); ctx.stroke();
    }
  } else if (tile.kind === 'sluice') {
    // Gate: two posts, three planks, water arrow through the middle.
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 7); ctx.lineTo(cx - 6, cy + 7);
    ctx.moveTo(cx + 6, cy - 7); ctx.lineTo(cx + 6, cy + 7);
    ctx.stroke();
    ctx.fillStyle = '#d9b45b';
    for (const dy of [-5.5, -1, 3.5]) ctx.fillRect(cx - 6, cy + dy, 12, 2.6);
    ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx - 3.5, cy + 6.8); ctx.lineTo(cx + 3.8, cy + 6.8); ctx.stroke();
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.moveTo(cx + 7.2, cy + 6.8); ctx.lineTo(cx + 3.4, cy + 4.7); ctx.lineTo(cx + 3.4, cy + 8.9);
    ctx.closePath(); ctx.fill();
  } else {
    // Shield with a rice-leaf crest = cover.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7.5);
    ctx.quadraticCurveTo(cx + 6.4, cy - 5.6, cx + 6.4, cy - 1);
    ctx.quadraticCurveTo(cx + 6.4, cy + 4.6, cx, cy + 7.8);
    ctx.quadraticCurveTo(cx - 6.4, cy + 4.6, cx - 6.4, cy - 1);
    ctx.quadraticCurveTo(cx - 6.4, cy - 5.6, cx, cy - 7.5);
    ctx.fill();
    ctx.strokeStyle = '#2e6e34'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(cx, cy + 4.8); ctx.quadraticCurveTo(cx + .8, cy, cx, cy - 4.8); ctx.stroke();
    ctx.fillStyle = '#2e6e34';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(cx + s * 2.6, cy - 2.2, 1.5, 2.7, s * .55, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + s * 2.8, cy + 1.6, 1.4, 2.4, s * .55, 0, 7); ctx.fill();
    }
  }
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}

// Per-tile micro detail, seeded by position so no two paddies repeat:
// pebbles, branching dry cracks up high, straw, algae down low, mirror
// puddles, seedling rows — and spray where the flood laps the bund.
function drawTileDetail(ctx, x, y, px, py, tile, state) {
  const r = hash(x, y, 200);
  const dry = tile.height >= 5, wet = tile.height <= 2;
  if (r > .5) { // mirror puddle catching the sky
    const cx = px + 16 + hash(x, y, 201) * 40, cy = py + 16 + hash(x, y, 202) * 34;
    const pg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 21);
    pg.addColorStop(0, wet ? 'rgba(200,238,255,.66)' : 'rgba(214,240,255,.5)');
    pg.addColorStop(.7, 'rgba(150,205,240,.30)');
    pg.addColorStop(1, 'rgba(150,205,240,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 9, hash(x, y, 203) * .8 - .4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,230,.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx - 3, cy - 1.5, 9.5, 3.6, -.15, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  }
  if (dry && r < .68) { // branching cracked earth on the dry shelves
    ctx.lineCap = 'round';
    for (let c = 0; c < 2; c++) {
      if (c && hash(x, y, 230) < .45) break;
      ctx.strokeStyle = c ? 'rgba(84,60,34,.55)' : 'rgba(74,50,26,.85)';
      ctx.lineWidth = c ? 1.2 : 1.9;
      let cx = px + 8 + hash(x, y, 204 + c * 9) * 22, cy = py + 12 + hash(x, y, 205 + c * 9) * 30;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      const pts = [[cx, cy]];
      for (let i = 0; i < 4; i++) {
        cx += 6 + hash(x, y, 206 + c * 9 + i) * 10;
        cy += (hash(x, y, 210 + c * 9 + i) - .38) * 14;
        ctx.lineTo(cx, cy); pts.push([cx, cy]);
      }
      ctx.stroke();
      // Hairline branches off the main crack.
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const [bx, by] = pts[i], dir = hash(x, y, 240 + c * 4 + i) > .5 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.lineTo(bx + dir * (4 + hash(x, y, 250 + i) * 6), by + 6 + hash(x, y, 255 + i) * 6);
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  }
  if (r > .24 && r <= .5) { // seedling dot rows
    ctx.fillStyle = wet ? 'rgba(120,225,150,.6)' : 'rgba(140,220,110,.55)';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      if (hash(x, y, 235 + row * 5 + i) < .18) continue;
      const cx = px + 10 + i * 13 + (row % 2) * 5 + (hash(x, y, 220 + row * 5 + i) - .5) * 6;
      const cy = py + 15 + row * 17 + (hash(x, y, 228 + row * 5 + i) - .5) * 6;
      ctx.beginPath(); ctx.ellipse(cx, cy, 1.9, 3.3, (hash(x, y, 220 + row * 5 + i) - .5) * .7, 0, 7); ctx.fill();
    }
  }
  // Pebbles scattered on the bund-side earth — count and size seeded.
  const pebbles = Math.floor(hash(x, y, 260) * 7);
  for (let i = 0; i < pebbles; i++) {
    const cx = px + 6 + hash(x, y, 261 + i) * 60, cy = py + 8 + hash(x, y, 270 + i) * 48;
    const pr = 1.6 + hash(x, y, 280 + i) * 2.6;
    ctx.fillStyle = 'rgba(30,40,24,.4)';
    ctx.beginPath(); ctx.ellipse(cx + .8, cy + 1.1, pr, pr * .62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = ['#b8ac96', '#9a8f78', '#c9bda2', '#8a7f6a'][i % 4];
    ctx.beginPath(); ctx.ellipse(cx, cy, pr, pr * .66, hash(x, y, 285 + i) * 2, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,235,.75)';
    ctx.beginPath(); ctx.ellipse(cx - pr * .3, cy - pr * .3, pr * .42, pr * .26, -.5, 0, 7); ctx.fill();
  }
  if (dry && hash(x, y, 290) > .62) { // dry straw patch, sun-bleached
    ctx.strokeStyle = 'rgba(232,196,92,.8)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    const sx = px + 12 + hash(x, y, 291) * 34, sy = py + 34 + hash(x, y, 292) * 18;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * 3.4, sy);
      ctx.quadraticCurveTo(sx + i * 3.4 + 3, sy - 5, sx + i * 3.4 + 7, sy - 3 - hash(x, y, 293 + i) * 5);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  if (wet && hash(x, y, 296) > .4) { // algae flecks in the wet rows
    ctx.fillStyle = 'rgba(90,200,140,.5)';
    for (let i = 0; i < 7; i++) {
      const cx = px + 8 + hash(x, y, 297 + i) * 56, cy = py + 10 + hash(x, y, 305 + i) * 44;
      ctx.beginPath(); ctx.ellipse(cx, cy, 2.6 + hash(x, y, 312 + i) * 2.4, 1.5, 0, 0, 7); ctx.fill();
    }
  }
  if (hash(x, y, 318) > .8) { // one fallen leaf, storybook litter
    const cx = px + 12 + hash(x, y, 319) * 48, cy = py + 14 + hash(x, y, 320) * 40;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(hash(x, y, 321) * 3);
    ctx.fillStyle = hash(x, y, 322) > .5 ? 'rgba(214,130,52,.9)' : 'rgba(190,90,44,.9)';
    ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 2.8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(110,60,24,.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5.4, 0); ctx.lineTo(5.4, 0); ctx.stroke();
    ctx.restore();
  }
  // Flood boundary: spray and foam where water laps this row's bund.
  const depth = waterDepth(tile, state.floodLevel);
  if (state.floodLevel > 0 && depth === 0 && tile.height === state.floodLevel) {
    ctx.strokeStyle = 'rgba(215,242,255,.9)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const sx = px + 9 + hash(x, y, 330 + i) * 54;
      ctx.beginPath();
      ctx.moveTo(sx, py + 59);
      ctx.quadraticCurveTo(sx + 3, py + 44 - hash(x, y, 335 + i) * 7, sx + 7, py + 57);
      ctx.stroke();
      ctx.fillStyle = 'rgba(225,246,255,.95)';
      ctx.beginPath(); ctx.arc(sx + 3.4, py + 42 - hash(x, y, 335 + i) * 7, 1.9, 0, 7); ctx.fill();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(240,250,255,.85)';
    for (let i = 0; i < 6; i++) {
      const fx = px + 5 + hash(x, y, 340 + i) * 62;
      ctx.beginPath(); ctx.ellipse(fx, py + 57.5, 2.8, 1.5, 0, 0, 7); ctx.fill();
    }
  }
}

function drawRice(ctx, x, y, px, py) {
  ctx.save(); ctx.globalAlpha = .36 + hash(x, y, 299) * .34;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      if (hash(x, y, 300 + row * 4 + i) < .22) continue;
      const cx = px + 11 + i * 17 + (hash(x, y, row * 4 + i) - .5) * 6;
      const cy = py + 18 + row * 18 + (hash(x, y, 40 + row * 4 + i) - .5) * 5;
      const h = 9 + hash(x, y, 60 + row * 4 + i) * 11;
      for (let b = -2; b <= 2; b++) {
        ctx.strokeStyle = b % 2 ? 'rgba(38,96,34,.85)' : 'rgba(84,150,52,.9)';
        ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + b * 2.2, cy - h * .6, cx + b * 4.2, cy - h);
        ctx.stroke();
      }
      if (hash(x, y, 80 + row * 4 + i) > .72) {
        ctx.fillStyle = 'rgba(232,196,92,.95)';
        ctx.beginPath(); ctx.ellipse(cx + 3, cy - h - 2, 2.6, 4.6, .5, 0, 7); ctx.fill();
      }
    }
  }
  ctx.lineCap = 'butt';
  ctx.restore();
}

function drawMud(ctx, x, y, px, py) {
  ctx.fillStyle = 'rgba(94,66,38,.62)';
  ctx.beginPath(); ctx.ellipse(px + 36, py + 40, 30, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(70,48,26,.7)';
  for (let i = 0; i < 5; i++) {
    const mx = px + 14 + hash(x, y, 90 + i) * 44, my = py + 26 + hash(x, y, 95 + i) * 26;
    ctx.beginPath(); ctx.ellipse(mx, my, 7, 4, hash(x, y, i) * 3, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,220,235,.5)';
  ctx.beginPath(); ctx.ellipse(px + 28, py + 34, 12, 4.5, -.2, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,.9)';
  ctx.font = `700 9.5px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText(t('mud'), px + 36, py + 57);
}

function drawBund(ctx, x, y, px, py) {
  const g = ctx.createLinearGradient(px, py + 16, px, py + 62);
  g.addColorStop(0, '#9a7a48'); g.addColorStop(.5, '#7a5c34'); g.addColorStop(1, '#543e22');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(px + 2, py + 62);
  ctx.quadraticCurveTo(px + 10, py + 20, px + 36, py + 17);
  ctx.quadraticCurveTo(px + 62, py + 20, px + 70, py + 62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(52,36,18,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(96,160,60,.95)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const gx = px + 10 + i * 6.5, gy = py + 21 - Math.sin(i / 8 * Math.PI) * 4;
    ctx.beginPath(); ctx.moveTo(gx, gy + 3);
    ctx.quadraticCurveTo(gx + 1, gy - 4, gx + (hash(x, y, 100 + i) - .5) * 7, gy - 8);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(70,54,36,.9)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(px + 14 + hash(x, y, 110 + i) * 44, py + 38 + hash(x, y, 115 + i) * 16, 4.6, 3.2, 0, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,200,.92)';
  ctx.font = `700 9.5px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText(t('cover'), px + 36, py + 57);
}

function drawScarecrow(ctx, cx, cy) {
  ctx.strokeStyle = '#5a4022'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 19, cy - 8); ctx.lineTo(cx + 19, cy - 11); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#c46a3a';
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 12); ctx.lineTo(cx + 11, cy - 13);
  ctx.lineTo(cx + 8, cy + 12); ctx.lineTo(cx - 8, cy + 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,24,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(232,206,140,.9)'; ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(cx + i * 4, cy + 10); ctx.lineTo(cx + i * 4.6, cy + 17); ctx.stroke();
  }
  ctx.fillStyle = '#e8c98f';
  ctx.beginPath(); ctx.arc(cx, cy - 20, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.arc(cx - 3, cy - 21, 1.4, 0, 7); ctx.arc(cx + 3, cy - 21, 1.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath(); ctx.ellipse(cx, cy - 26, 15, 4.6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 8, cy - 26); ctx.lineTo(cx, cy - 37); ctx.lineTo(cx + 8, cy - 26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,.8)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(cx, cy - 26, 15, 4.6, 0, 0, 7); ctx.stroke();
}

function drawSluice(ctx, px, py) {
  ctx.fillStyle = 'rgba(52,140,200,.55)';
  ctx.fillRect(px + 26, py + 40, 20, 26);
  ctx.strokeStyle = 'rgba(210,240,255,.75)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(px + 29, py + 47 + i * 7); ctx.lineTo(px + 43, py + 47 + i * 7); ctx.stroke();
  }
  for (const postX of [px + 10, px + 54]) {
    const pg = ctx.createLinearGradient(postX, py, postX + 9, py);
    pg.addColorStop(0, '#7a5a36'); pg.addColorStop(1, '#4e3820');
    ctx.fillStyle = pg; ctx.fillRect(postX, py + 8, 9, 54);
    ctx.strokeStyle = 'rgba(40,26,14,.8)'; ctx.lineWidth = 1.2; ctx.strokeRect(postX, py + 8, 9, 54);
  }
  for (let i = 0; i < 4; i++) {
    const plankY = py + 14 + i * 9;
    const pg = ctx.createLinearGradient(px + 19, plankY, px + 19, plankY + 9);
    pg.addColorStop(0, i % 2 ? '#96703f' : '#a87e48'); pg.addColorStop(1, '#6e522c');
    ctx.fillStyle = pg; ctx.fillRect(px + 19, plankY, 34, 8.4);
    ctx.strokeStyle = 'rgba(48,32,16,.75)'; ctx.lineWidth = 1; ctx.strokeRect(px + 19, plankY, 34, 8.4);
  }
  ctx.fillStyle = '#3c3f46';
  ctx.fillRect(px + 19, py + 23, 34, 3); ctx.fillRect(px + 19, py + 41, 34, 3);
  ctx.fillStyle = '#5a4024'; ctx.fillRect(px + 6, py + 4, 60, 7);
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(px + 36, py + 8, 8, 0, 7); ctx.stroke();
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(px + 36 - Math.cos(a) * 8, py + 8 - Math.sin(a) * 8);
    ctx.lineTo(px + 36 + Math.cos(a) * 8, py + 8 + Math.sin(a) * 8);
    ctx.stroke();
  }
}

function drawIntents(ctx, state) {
  let intentIdx = 0;
  for (const { enemy, plan } of telegraphIntents(state)) { intentIdx++;
    if (!plan || plan.pinned) continue;
    const a = tileCenter(enemy.x, enemy.y), b = tileCenter(plan.spot.x, plan.spot.y);
    if (a.px !== b.px || a.py !== b.py) {
      const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2 - 26;
      ctx.strokeStyle = 'rgba(255,84,66,.92)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(a.px, a.py - 6); ctx.quadraticCurveTo(mx, my, b.px, b.py - 6); ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = 'butt';
      const ang = Math.atan2(b.py - 6 - my, b.px - mx);
      ctx.fillStyle = '#ff5442';
      ctx.beginPath();
      ctx.moveTo(b.px + Math.cos(ang) * 11, b.py - 6 + Math.sin(ang) * 11);
      ctx.lineTo(b.px + Math.cos(ang + 2.55) * 10, b.py - 6 + Math.sin(ang + 2.55) * 10);
      ctx.lineTo(b.px + Math.cos(ang - 2.55) * 10, b.py - 6 + Math.sin(ang - 2.55) * 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,84,66,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.px, b.py + 4, 15, 0, 7); ctx.stroke();
    }
    // Compact intent pill: target icon + distance + damage only, so
    // banners never collide or cover heads. Full text on hover/select.
    if (plan.target) {
      const dist = Math.abs(enemy.x - plan.target.x) + Math.abs(enemy.y - plan.target.y);
      const dmg0 = Math.max(1, enemy.atk - plan.target.def);
      const full = state.hoverUnit === enemy;
      tabular(ctx);
      if (full) {
        const label = `${unitName(enemy).toUpperCase()} · ${t('tiles',{n:dist})}`;
        const sub = t('intentAtk',{name:unitName(plan.target)});
        ctx.font = `700 11px ${SANS}`;
        const lw = Math.max(ctx.measureText(label).width, ctx.measureText(sub).width) + 16;
        const lx = Math.min(900 - lw, Math.max(40, a.px - lw / 2));
        const ly = Math.max(98, a.py - 118);
        ctx.fillStyle = 'rgba(250,243,220,.97)';
        ctx.beginPath(); ctx.roundRect(lx, ly, lw, 32, 4); ctx.fill();
        ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#8a2a1e'; ctx.fillRect(lx, ly, 4, 32);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#33241a'; ctx.fillText(label, lx + lw / 2 + 2, ly + 14);
        ctx.font = `italic 10.5px ${SERIF}`; ctx.fillStyle = '#6a4a30';
        ctx.fillText(sub, lx + lw / 2 + 2, ly + 27);
        ctx.textAlign = 'left';
      } else {
        const label = `◎${dist} · −${dmg0}`;
        ctx.font = `700 11.5px ${SANS}`;
        const lw = ctx.measureText(label).width + 14;
        // Stagger pills within a row so neighbours never overlap.
        const lx = Math.min(900 - lw, Math.max(40, a.px - lw / 2 + ((intentIdx % 2) ? 10 : -10)));
        const ly = Math.max(98, a.py - 92 - (intentIdx % 2) * 22);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
        ctx.fillStyle = 'rgba(250,243,220,.94)';
        ctx.beginPath(); ctx.roundRect(lx, ly, lw, 19, 9); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#8a2a1e'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = '#8a2a1e'; ctx.textAlign = 'center';
        ctx.fillText(label, lx + lw / 2, ly + 13.5);
        ctx.textAlign = 'left';
      }
    }
    if (plan.target) {
      const t = tileCenter(plan.target.x, plan.target.y);
      ctx.strokeStyle = 'rgba(255,84,66,.95)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(b.px, b.py - 14); ctx.lineTo(t.px, t.py - 26); ctx.stroke();
    }
  }
}

// Intent damage pills, grouped per target into ONE combined pill
// (e.g. −3·−3·−4) parked outside the target tile's left edge at the
// tile's top corner — never a vertical stack over a sprite's shell,
// face, hat or the SLUICE label.
function drawIntentPills(ctx, state) {
  const byTarget = new Map();
  for (const { enemy, plan } of telegraphIntents(state)) {
    if (!plan || plan.pinned || !plan.target) continue;
    const dmg = Math.max(1, enemy.atk - plan.target.def);
    const key = plan.target.x + ',' + plan.target.y;
    if (!byTarget.has(key)) byTarget.set(key, { target: plan.target, dmgs: [] });
    byTarget.get(key).dmgs.push(dmg);
  }
  const placed = [];
  for (const { target, dmgs } of byTarget.values()) {
    dmgs.sort((a, b) => b - a);
    const label = dmgs.map(d => '−' + d).join('·');
    ctx.font = `700 12px ${SANS}`; tabular(ctx);
    const pw = ctx.measureText(label).width + 18;
    const tileX = BOARD.x + target.x * 72;
    let pillX = tileX - pw - 6;
    if (pillX < BOARD.x + 2) pillX = tileX + 78;
    let pillY = BOARD.y + target.y * 72 + 3;
    // Nudge down only if another grouped pill already sits there.
    while (placed.some(r => Math.abs(r.y - pillY) < 22 && pillX < r.x + r.w && r.x < pillX + pw)) pillY += 23;
    placed.push({ x: pillX, y: pillY, w: pw });
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#c22e22';
    ctx.beginPath(); ctx.roundRect(pillX, pillY, pw, 20, 6); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffd2cc'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(pillX, pillY, pw, 20, 6); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(label, pillX + pw / 2, pillY + 14.5);
    ctx.textAlign = 'left';
  }
}

export function drawUnit(ctx, state, u) {
  const { px, py } = tileCenter(u.x, u.y);
  drawUnitAt(ctx, u, px, py, u.boss ? 1.28 : 1);
}

export function drawUnitAt(ctx, u, px, py, s = 1, opts = {}) {
  // Warm/cool halo so the silhouette lifts off the brown-green paddy.
  const halo = ctx.createRadialGradient(px, py - 16 * s, 4, px, py - 16 * s, 52 * s);
  halo.addColorStop(0, u.side === 'player' ? 'rgba(255,232,160,.34)' : 'rgba(255,120,96,.30)');
  halo.addColorStop(1, 'rgba(255,232,160,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py - 16 * s, 52 * s, 0, 7); ctx.fill();
  // Contact shadow: dark core + soft edge, pins the unit to its tile.
  ctx.fillStyle = 'rgba(8,20,10,.30)';
  ctx.beginPath(); ctx.ellipse(px, py + 28 * s, 29 * s, 9.5 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(8,20,10,.55)';
  ctx.beginPath(); ctx.ellipse(px, py + 27 * s, 21 * s, 6.8 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? 'rgba(255,230,140,.95)' : 'rgba(255,96,78,.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(px, py + 26 * s, 24 * s, 8 * s, 0, 0, 7); ctx.stroke();
  const spriteH = (u.boss ? 148 : 122) * s;
  // Silhouette outline pass, then a warm rim-light pass offset to the sun.
  for (const [ox, oy] of [[-2.2, 0], [2.2, 0], [0, -2.2], [0, 2.2]])
    drawSprite(ctx, u.cls, px + ox * s, py + 30 * s + oy * s, spriteH, 'brightness(0)', .5);
  drawSprite(ctx, u.cls, px - 2.6 * s, py + 28 * s, spriteH, 'brightness(2.6) sepia(1) saturate(2.2)', .38);
  const painted = drawSprite(ctx, u.cls, px, py + 30 * s, spriteH);
  if (!painted) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(s, s);
    if (u.side === 'player') drawFarmer(ctx, u);
    else drawPest(ctx, u);
    ctx.restore();
  }
  if (u.acted && u.side === 'player') {
    ctx.fillStyle = 'rgba(16,26,16,.42)';
    ctx.beginPath(); ctx.arc(px, py - 2, 30 * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.font = `700 11px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText(t('done'), px, py + 2);
  }
  if (opts.hideHp) return;
  const bw = 50 * s, bx = px - bw / 2, by = py + 31 * s;
  ctx.fillStyle = 'rgba(8,16,10,.88)';
  ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, 11, 4); ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  const hg = ctx.createLinearGradient(bx, by, bx + bw, by);
  if (frac > .35) { hg.addColorStop(0, '#5ec94e'); hg.addColorStop(1, '#a5e86a'); }
  else { hg.addColorStop(0, '#d63a2a'); hg.addColorStop(1, '#ff8a5a'); }
  ctx.fillStyle = hg;
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(bx, by, bw * frac, 7, 3); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = `700 10.5px ${SANS}`; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 3;
  const hpText = `${u.hp}/${u.maxHp}`;
  ctx.strokeText(hpText, px, by + 6.2); ctx.fillText(hpText, px, by + 6.2);
  if (u.marked) badge(ctx, px + 26 * s, py - 30 * s, '◎', '#ffe678', '#4a3a08');
  if (u.pinned) badge(ctx, px - 26 * s, py - 30 * s, '⚓', '#bfe8ff', '#123a52');
  if (u.burn > 0) badge(ctx, px - 26 * s, py - 12 * s, '♨', '#ffb04c', '#5a2c08');
}

function badge(ctx, cx, cy, glyph, bg, fg) {
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,24,10,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = fg; ctx.font = `700 12px ${SANS}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(glyph, cx, cy + .5);
  ctx.textBaseline = 'alphabetic';
}

const SKIN = '#c98a5a', SKIN_D = '#a96f42';

function drawFarmer(ctx, u) {
  const c = u.color;
  ctx.fillStyle = '#3d4a5e';
  ctx.fillRect(-11, 12, 8, 14); ctx.fillRect(3, 12, 8, 14);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.roundRect(-13, 24, 11, 5, 2); ctx.roundRect(2, 24, 11, 5, 2); ctx.fill();
  const bg = ctx.createLinearGradient(-16, -12, 16, 16);
  bg.addColorStop(0, c); bg.addColorStop(1, shade(c, -42));
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-14, 14); ctx.quadraticCurveTo(-17, -8, -9, -13);
  ctx.lineTo(9, -13); ctx.quadraticCurveTo(17, -8, 14, 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(28,20,10,.65)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = 'rgba(58,38,18,.9)'; ctx.fillRect(-14, 6, 28, 5);
  ctx.fillStyle = '#e8c95e'; ctx.fillRect(-3, 6.6, 6, 3.8);
  ctx.strokeStyle = SKIN_D; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-19, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(19, -1); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(0, -21, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(90,54,28,.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.arc(-3.6, -21, 1.5, 0, 7); ctx.arc(3.6, -21, 1.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -17.5, 3.6, .25, Math.PI - .25); ctx.stroke();
  ctx.fillStyle = 'rgba(230,130,100,.5)';
  ctx.beginPath(); ctx.arc(-7, -17, 2.6, 0, 7); ctx.arc(7, -17, 2.6, 0, 7); ctx.fill();
  drawClassGear(ctx, u.cls);
}

function drawClassGear(ctx, cls) {
  if (cls === 'arit') {
    strawHat(ctx, '#e8b64c');
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(19, -1); ctx.lineTo(25, -12); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.arc(17, -16, 11, -.5, 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,140,150,.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(17, -16, 13.4, -.4, 2.4); ctx.stroke();
  } else if (cls === 'tombak') {
    headband(ctx, '#3a7ca8');
    ctx.strokeStyle = '#b89a58'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(21, 16); ctx.lineTo(25, -34); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(110,84,40,.9)'; ctx.lineWidth = 1.6;
    for (const yy of [-22, -8, 6]) { ctx.beginPath(); ctx.moveTo(22.4, yy); ctx.lineTo(26.4, yy - 1); ctx.stroke(); }
    ctx.fillStyle = '#e6edf2';
    ctx.beginPath(); ctx.moveTo(25, -46); ctx.lineTo(20.5, -32); ctx.lineTo(29.5, -32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(110,130,140,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#c43a3a';
    ctx.beginPath(); ctx.moveTo(25, -32); ctx.lineTo(17, -24); ctx.lineTo(25, -22); ctx.closePath(); ctx.fill();
  } else if (cls === 'ketapel') {
    capHat(ctx, '#a84a86');
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(19, 2); ctx.lineTo(23, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(23, -8); ctx.lineTo(16, -18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(23, -8); ctx.lineTo(30, -18); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(16, -18); ctx.lineTo(23, -13); ctx.lineTo(30, -18); ctx.stroke();
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath(); ctx.arc(23, -14.5, 3.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.arc(-14, 10, 5.5, 0, 7); ctx.fill();
  } else if (cls === 'dukun') {
    hood(ctx, '#4a7a3a');
    ctx.strokeStyle = '#5a4024'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 18); ctx.lineTo(24, -26); ctx.stroke(); ctx.lineCap = 'butt';
    const og = ctx.createRadialGradient(22, -34, 2, 24, -32, 11);
    og.addColorStop(0, '#eaffff'); og.addColorStop(.5, '#7fd4f2'); og.addColorStop(1, 'rgba(40,130,200,.25)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(24, -32, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(190,240,255,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(160,225,255,.9)';
    ctx.beginPath(); ctx.arc(24, -44, 2.4, 0, 7); ctx.arc(15, -38, 1.8, 0, 7); ctx.arc(33, -37, 1.8, 0, 7); ctx.fill();
  } else if (cls === 'bajak') {
    helmet(ctx);
    const sg = ctx.createLinearGradient(-6, -8, 26, 22);
    sg.addColorStop(0, '#a86a42'); sg.addColorStop(1, '#6e4226');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(6, -10); ctx.lineTo(27, -6); ctx.lineTo(25, 14);
    ctx.quadraticCurveTo(16, 24, 8, 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(48,28,14,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,36,18,.75)'; ctx.lineWidth = 1.6;
    for (const xx of [12, 18]) { ctx.beginPath(); ctx.moveTo(xx, -8); ctx.lineTo(xx - 1, 16); ctx.stroke(); }
    ctx.fillStyle = '#d9b45b';
    ctx.beginPath(); ctx.arc(16, 3, 3.6, 0, 7); ctx.fill();
  } else if (cls === 'layang') {
    headband(ctx, '#c9a24d');
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(19, -1);
    ctx.quadraticCurveTo(26, -22, 20, -40); ctx.stroke();
    ctx.save(); ctx.translate(20, -48); ctx.rotate(.35);
    ctx.fillStyle = '#e85a4c';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(10, 0); ctx.lineTo(0, 15); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e38a';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,20,.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(10, 0); ctx.lineTo(0, 15); ctx.lineTo(-10, 0); ctx.closePath(); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#f2e38a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(24, -36); ctx.quadraticCurveTo(30, -28, 26, -20); ctx.stroke();
  }
}

function strawHat(ctx, band) {
  ctx.fillStyle = '#e6cf8a';
  ctx.beginPath(); ctx.ellipse(0, -28, 17, 5.2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(140,110,50,.85)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#dcc078';
  ctx.beginPath(); ctx.moveTo(-9, -28); ctx.quadraticCurveTo(0, -42, 9, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = band; ctx.fillRect(-9.4, -30.5, 18.8, 3.6);
}
function headband(ctx, color) {
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.arc(0, -25, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = color; ctx.fillRect(-11.4, -27.5, 22.8, 5);
  ctx.beginPath(); ctx.moveTo(11, -25); ctx.lineTo(17, -16); ctx.lineTo(12, -15); ctx.closePath(); ctx.fill();
}
function capHat(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, -26, 11.4, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7, -26, 11, 3.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.arc(0, -37, 3, 0, 7); ctx.fill();
}
function hood(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-13, -12); ctx.quadraticCurveTo(-15, -34, 0, -38);
  ctx.quadraticCurveTo(15, -34, 13, -12);
  ctx.quadraticCurveTo(6, -17, 0, -17); ctx.quadraticCurveTo(-6, -17, -13, -12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,52,24,.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#cfe8a8';
  ctx.beginPath(); ctx.arc(0, -36, 3.2, 0, 7); ctx.fill();
}
function helmet(ctx) {
  const hg = ctx.createLinearGradient(-12, -38, 12, -22);
  hg.addColorStop(0, '#c8ccd2'); hg.addColorStop(1, '#7e858e');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, -24, 12.4, Math.PI, 0); ctx.fill();
  ctx.fillRect(-12.4, -25, 24.8, 4);
  ctx.strokeStyle = 'rgba(60,66,74,.9)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, -24, 12.4, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#e07a4c';
  ctx.beginPath(); ctx.moveTo(-2.4, -36); ctx.lineTo(2.4, -36); ctx.lineTo(1.4, -24); ctx.lineTo(-1.4, -24); ctx.closePath(); ctx.fill();
}

function drawPest(ctx, u) {
  const kind = u.cls;
  if (kind === 'wereng') {
    ctx.strokeStyle = '#4a6420'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const [lx, ly] of [[-12, 8], [-14, 15], [-8, 21], [12, 8], [14, 15], [8, 21]]) {
      ctx.beginPath(); ctx.moveTo(lx * .5, 8); ctx.lineTo(lx, ly); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(230,248,220,.72)';
    ctx.save(); ctx.rotate(-.55);
    ctx.beginPath(); ctx.ellipse(-13, -12, 17, 6.5, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.rotate(.55);
    ctx.beginPath(); ctx.ellipse(13, -12, 17, 6.5, 0, 0, 7); ctx.fill(); ctx.restore();
    const bg = ctx.createLinearGradient(0, -16, 0, 22);
    bg.addColorStop(0, '#cde86a'); bg.addColorStop(1, '#7aa832');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 3, 13, 19, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(58,84,24,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,124,36,.8)'; ctx.lineWidth = 2;
    for (const yy of [-4, 3, 10]) { ctx.beginPath(); ctx.moveTo(-11, yy); ctx.quadraticCurveTo(0, yy + 4, 11, yy); ctx.stroke(); }
    ctx.fillStyle = '#2c1c10';
    ctx.beginPath(); ctx.arc(-5, -13, 3.4, 0, 7); ctx.arc(5, -13, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-6, -14.4, 1.2, 0, 7); ctx.arc(4, -14.4, 1.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a6420'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -17); ctx.quadraticCurveTo(-12, -28, -17, -29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -17); ctx.quadraticCurveTo(12, -28, 17, -29); ctx.stroke();
    ctx.lineCap = 'butt';
  } else if (kind === 'tikus') {
    ctx.strokeStyle = '#d89a9a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, 16); ctx.quadraticCurveTo(-30, 20, -31, 2); ctx.stroke();
    ctx.lineCap = 'butt';
    const bg = ctx.createLinearGradient(0, -14, 0, 24);
    bg.addColorStop(0, '#b8a894'); bg.addColorStop(1, '#7e7060');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 6, 16, 17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,48,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#e8ddca';
    ctx.beginPath(); ctx.ellipse(0, 12, 9.5, 10, 0, 0, 7); ctx.fill();
    for (const ex of [-11, 11]) {
      ctx.fillStyle = '#9a8a76';
      ctx.beginPath(); ctx.arc(ex, -17, 7.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8b8b8';
      ctx.beginPath(); ctx.arc(ex, -17, 4.2, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#a89880';
    ctx.beginPath(); ctx.arc(0, -11, 12.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,48,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#1e160e';
    ctx.beginPath(); ctx.arc(-4.6, -13, 2.3, 0, 7); ctx.arc(4.6, -13, 2.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#e88a9a';
    ctx.beginPath(); ctx.ellipse(0, -6.4, 3, 2.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-3, -4.4, 6, 5);
    ctx.strokeStyle = 'rgba(90,80,70,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(0, .6); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,235,.9)'; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(s * 4, -7 + i * 2.4); ctx.lineTo(s * 17, -9 + i * 3.4); ctx.stroke();
    }
  } else if (kind === 'keong') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(2, 17, 20, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(110,84,40,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    const sg = ctx.createRadialGradient(-6, -12, 4, 0, 0, 26);
    sg.addColorStop(0, '#ffe98a'); sg.addColorStop(.6, '#e8c84c'); sg.addColorStop(1, '#b8922e');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(-2, -2, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,92,28,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(146,110,34,.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5.2; a += .22) {
      const r = 2 + a * 1.12, xx = -2 + Math.cos(a) * r, yy = -2 + Math.sin(a) * r;
      a === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(14, 8); ctx.quadraticCurveTo(20, -6, 17, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, 9); ctx.quadraticCurveTo(26, -3, 25, -13); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#2c1c10';
    ctx.beginPath(); ctx.arc(17, -17.4, 2.6, 0, 7); ctx.arc(25, -14.4, 2.6, 0, 7); ctx.fill();
  } else if (kind === 'belalang') {
    ctx.strokeStyle = '#3e7a34'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-22, -4); ctx.lineTo(-17, 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(22, -4); ctx.lineTo(17, 18); ctx.stroke();
    ctx.lineCap = 'butt';
    const bg = ctx.createLinearGradient(0, -18, 0, 24);
    bg.addColorStop(0, '#8ad86a'); bg.addColorStop(1, '#4a9440');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 4, 12.4, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(44,92,36,.9)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = 'rgba(210,245,190,.65)';
    ctx.save(); ctx.rotate(-.38);
    ctx.beginPath(); ctx.ellipse(-11, -6, 6, 18, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.rotate(.38);
    ctx.beginPath(); ctx.ellipse(11, -6, 6, 18, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#6ec45e';
    ctx.beginPath(); ctx.arc(0, -17, 10.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(44,92,36,.9)'; ctx.stroke();
    ctx.fillStyle = '#7a2c1c';
    ctx.beginPath(); ctx.ellipse(-4.8, -18, 3.2, 4.4, -.3, 0, 7); ctx.ellipse(4.8, -18, 3.2, 4.4, .3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3e7a34'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -26); ctx.quadraticCurveTo(-14, -38, -20, -37); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -26); ctx.quadraticCurveTo(14, -38, 20, -37); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#e8c95e';
    ctx.beginPath();
    ctx.moveTo(-7, -25); ctx.lineTo(-7, -33); ctx.lineTo(-3.4, -28); ctx.lineTo(0, -34.6);
    ctx.lineTo(3.4, -28); ctx.lineTo(7, -33); ctx.lineTo(7, -25); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,110,40,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
  } else if (kind === 'ular') {
    for (const [cy, rx] of [[18, 20], [9, 16]]) {
      const cg = ctx.createLinearGradient(-rx, cy - 8, rx, cy + 8);
      cg.addColorStop(0, '#5ec4a4'); cg.addColorStop(1, '#2e7a62');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(0, cy, rx, 8.6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(28,84,66,.9)'; ctx.lineWidth = 1.7; ctx.stroke();
      ctx.strokeStyle = 'rgba(230,255,240,.45)'; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 7 - 3, cy - 6); ctx.quadraticCurveTo(i * 7, cy, i * 7 - 3, cy + 6); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#3e9a7e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, 8); ctx.quadraticCurveTo(14, -8, 8, -20); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#4ca88a';
    ctx.beginPath(); ctx.ellipse(7, -25, 10.4, 8.4, -.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(28,84,66,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#f2e38a';
    ctx.beginPath(); ctx.arc(3.4, -27, 2.8, 0, 7); ctx.arc(11, -27.6, 2.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#1e160e';
    ctx.fillRect(2.8, -29.6, 1.3, 5); ctx.fillRect(10.4, -30.2, 1.3, 5);
    ctx.strokeStyle = '#e85a6a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(7, -18); ctx.lineTo(7, -11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -11); ctx.lineTo(3.4, -7); ctx.moveTo(7, -11); ctx.lineTo(10.6, -7); ctx.stroke();
    ctx.lineCap = 'butt';
  } else if (kind === 'babi') {
    ctx.fillStyle = '#5e4030';
    ctx.fillRect(-13, 14, 7, 11); ctx.fillRect(6, 14, 7, 11);
    const bg = ctx.createLinearGradient(0, -16, 0, 22);
    bg.addColorStop(0, '#a87a5c'); bg.addColorStop(1, '#6e4a34');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 4, 19, 17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(66,42,26,.9)'; ctx.lineWidth = 1.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(52,34,20,.95)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 4.6, -11); ctx.lineTo(i * 5.4, -19 - Math.abs(3 - Math.abs(i)) * 1.6); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const ex of [-13, 13]) {
      ctx.fillStyle = '#7a5440';
      ctx.beginPath(); ctx.moveTo(ex, -13); ctx.lineTo(ex + (ex < 0 ? -4 : 4), -22); ctx.lineTo(ex + (ex < 0 ? 5 : -5), -15); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8a5a44';
    ctx.beginPath(); ctx.arc(0, -6, 13.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#d89a8a';
    ctx.beginPath(); ctx.ellipse(0, 1.4, 7.6, 5.6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,58,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#7a4038';
    ctx.beginPath(); ctx.ellipse(-2.8, 1.4, 1.7, 2.4, 0, 0, 7); ctx.ellipse(2.8, 1.4, 1.7, 2.4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f5eedd';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 7.6, 5); ctx.quadraticCurveTo(s * 13, 0, s * 12.4, -7);
      ctx.quadraticCurveTo(s * 9.4, -1, s * 5.6, 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1e120a';
    ctx.beginPath(); ctx.arc(-5.6, -10, 2.2, 0, 7); ctx.arc(5.6, -10, 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-9, -14.4); ctx.lineTo(-3, -12); ctx.moveTo(9, -14.4); ctx.lineTo(3, -12); ctx.stroke();
  } else if (kind === 'gagak') {
    ctx.fillStyle = '#2c2c3a';
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 8, -4); ctx.rotate(s * -.7);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 20, -8, s * 27, 4);
      ctx.quadraticCurveTo(s * 15, 8, 0, 9);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,130,170,.55)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(s * 4, 2 + i * 2.4);
        ctx.quadraticCurveTo(s * 15, -2 + i * 2.6, s * (24 - i * 3), 3 + i * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#23232f';
    for (let i = -1; i <= 1; i++) {
      ctx.save(); ctx.translate(i * 5, 16); ctx.rotate(i * .22);
      ctx.fillRect(-2.6, 0, 5.2, 13); ctx.restore();
    }
    const bg = ctx.createLinearGradient(0, -18, 0, 20);
    bg.addColorStop(0, '#4a4a5e'); bg.addColorStop(1, '#22222e');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 3, 12.4, 16.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(10,10,16,.9)'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = 'rgba(130,150,200,.35)';
    ctx.beginPath(); ctx.ellipse(-3.4, 6, 5.4, 9, .2, 0, 7); ctx.fill();
    ctx.fillStyle = '#34344a';
    ctx.beginPath(); ctx.arc(0, -16, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1a24';
    ctx.beginPath(); ctx.moveTo(-3.4, -13); ctx.lineTo(3.4, -13); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(-4.4, -18, 2.5, 0, 7); ctx.arc(4.4, -18, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#14100a';
    ctx.beginPath(); ctx.arc(-4.4, -18, 1.2, 0, 7); ctx.arc(4.4, -18, 1.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, 18); ctx.lineTo(-6, 25); ctx.moveTo(5, 18); ctx.lineTo(6, 25); ctx.stroke();
    ctx.lineCap = 'butt';
  } else if (kind === 'bandar') {
    ctx.fillStyle = '#3a2c3e';
    ctx.fillRect(-13, 13, 9, 13); ctx.fillRect(4, 13, 9, 13);
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.roundRect(-15, 24, 12, 5, 2); ctx.roundRect(3, 24, 12, 5, 2); ctx.fill();
    const bg = ctx.createLinearGradient(-18, -12, 18, 16);
    bg.addColorStop(0, '#d84a42'); bg.addColorStop(1, '#8e2422');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-17, 14); ctx.quadraticCurveTo(-21, -9, -10, -13);
    ctx.lineTo(10, -13); ctx.quadraticCurveTo(21, -9, 17, 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,16,14,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f2e3c8';
    ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(6, -13); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c95e';
    for (const yy of [-6, 1, 8]) { ctx.beginPath(); ctx.arc(-7.6, yy, 2, 0, 7); ctx.arc(7.6, yy, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(40,24,12,.95)'; ctx.fillRect(-17, 8, 34, 5.4);
    ctx.fillStyle = '#e8c95e'; ctx.fillRect(-4, 8.6, 8, 4.2);
    ctx.strokeStyle = '#b83832'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-23, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(23, -3); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = SKIN;
    ctx.beginPath(); ctx.arc(-23, 4, 4.4, 0, 7); ctx.arc(23, -3, 4.4, 0, 7); ctx.fill();
    const sack = ctx.createRadialGradient(25, 6, 3, 27, 10, 15);
    sack.addColorStop(0, '#d8bc8a'); sack.addColorStop(1, '#9a7a48');
    ctx.fillStyle = sack;
    ctx.beginPath(); ctx.ellipse(27, 11, 11, 12.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(100,74,36,.9)'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = '#7a5c2e'; ctx.fillRect(22, -3.4, 10, 4.4);
    ctx.fillStyle = '#e8c95e'; ctx.font = `700 13px ${SERIF}`; ctx.textAlign = 'center';
    ctx.fillText('Rp', 27, 15.4);
    ctx.fillStyle = SKIN;
    ctx.beginPath(); ctx.arc(0, -21, 12.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,54,28,.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(230,130,100,.55)';
    ctx.beginPath(); ctx.arc(-8, -16.4, 3.4, 0, 7); ctx.arc(8, -16.4, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(-4.2, -22.4, 1.8, 0, 7); ctx.arc(4.2, -22.4, 1.8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, -26.4); ctx.lineTo(-1.6, -24.6); ctx.moveTo(8, -26.4); ctx.lineTo(1.6, -24.6); ctx.stroke();
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath(); ctx.ellipse(0, -15.6, 7.6, 2.8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(-4.4, -13.6, 8.8, 3.6, 1.6); ctx.fill();
    ctx.fillStyle = '#2e2a3e';
    ctx.beginPath();
    ctx.moveTo(-11, -28); ctx.lineTo(-9.4, -40); ctx.quadraticCurveTo(0, -43.4, 9.4, -40);
    ctx.lineTo(11, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c95e'; ctx.fillRect(-11, -29.6, 22, 2.6);
    ctx.strokeStyle = '#e8c95e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -11, 8.6, .35, Math.PI - .35); ctx.stroke();
    ctx.fillStyle = '#e8c95e';
    ctx.beginPath(); ctx.arc(0, -2.4, 3.4, 0, 7); ctx.fill();
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
  const b = Math.min(255, Math.max(0, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

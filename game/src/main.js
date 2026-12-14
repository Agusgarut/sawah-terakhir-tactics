// SAWAH TERAKHIR — terrace tactics. Farmers defend terraced rice fields
// from pests while the flood climbs one shelf at a time: high ground and
// flanks win fights, deep water sweeps the careless downhill.

import { newBattle, pushLog, checkEnd, living } from './state/battle-state.js';
import { drawBoard, BOARD } from './render/board-and-units.js';
import { drawHud, LANG_TOGGLE, TURN_RAIL } from './render/hud-panels.js';
import { turnOrder } from './rules/move-and-range.js';
import { t, setLang, toggleLang, getLang, unitName, abilityName } from './depth/language-menu.js';
import { reachableTiles, attackTargets, manhattan } from './rules/move-and-range.js';
import { resolveStrike } from './rules/forecast-and-flanking.js';
import { planEnemy } from './ai/enemy-scoring.js';
import { applyFloodDrift, sluiceHeld, tileAt } from './depth/terrain-cover-height.js';
import { bossPhase } from './season/campaign-and-boss.js';
import { ABILITIES } from './data/classes-and-abilities.js';
import { assetsReady } from './render/painted-assets.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
setLang(params.get('lang') || 'en');
let state = newBattle(Number(params.get('mission') || 1), params.get('diff') || 'normal');
const log = line => pushLog(state, line);

function select(unit) {
  state.selected = unit;
  state.forecastTarget = null;
}

function firstReady() {
  return living(state, 'player').find(u => !u.acted) || null;
}

function afterAction(unit) {
  unit.acted = true;
  bossPhase(state, log);
  checkEnd(state);
  const next = firstReady();
  select(next);
  if (!next && !state.over) endPlayerTurn();
}

function useAbility(unit, id) {
  if (!unit || unit.acted || (unit.cooldowns[id] || 0) > 0) return;
  const ab = ABILITIES[id];
  const foes = living(state, 'enemy');
  const nearest = foes.slice().sort((a, b) => manhattan(unit, a) - manhattan(unit, b))[0];
  const target = state.forecastTarget?.hp > 0 ? state.forecastTarget : nearest;
  unit.cooldowns[id] = ab.cd;
  log(t('uses',{name:unitName(unit),ab:abilityName(id, ab)}));
  switch (id) {
    case 'panen': case 'sabitPutar': {
      let healed = 0;
      for (const f of foes.filter(f => manhattan(unit, f) <= 1)) {
        f.hp -= id === 'panen' ? 8 : 5;
        if (f.hp <= 0) healed += 2;
      }
      unit.hp = Math.min(unit.maxHp, unit.hp + healed);
      break;
    }
    case 'tusukPin': if (target) { target.hp -= 5; target.pinned = true; } break;
    case 'lompatSawah': if (target) { unit.x = target.x; unit.y = Math.min(8, target.y + 1); target.hp -= 7; } break;
    case 'batuApi': if (target) { target.hp -= 6; target.burn = 2; } break;
    case 'hujanBatu': if (target) for (const f of foes.filter(f => Math.abs(f.x-target.x)<=1 && Math.abs(f.y-target.y)<=1)) f.hp -= 4; break;
    case 'naikAir': state.floodLevel += 1; log(t('shamanWater')); break;
    case 'surut':
      state.floodLevel = Math.max(0, state.floodLevel - 1);
      for (const a of living(state, 'player').filter(a => a.y === unit.y))
        a.hp = Math.min(a.maxHp, a.hp + 4);
      break;
    case 'dorongBajak':
      if (target) { target.hp -= 6; target.y = Math.min(8, target.y + 2); log(t('shoved',{name:unitName(target)})); }
      break;
    case 'tembokTanah':
      for (const a of living(state, 'player').filter(a => manhattan(unit, a) <= 1)) a.def += 2;
      unit.def += 2;
      break;
    case 'tandaLayang': if (target) target.marked = true; break;
    case 'arusBalik': {
      const ally = living(state, 'player').find(a => a !== unit && a.acted);
      if (ally) { [unit.x, ally.x] = [ally.x, unit.x]; [unit.y, ally.y] = [ally.y, unit.y]; ally.acted = false; }
      break;
    }
  }
  afterAction(unit);
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.over) return;
  state.phase = 'enemy';
  state.selected = null; state.forecastTarget = null;
  draw();
  setTimeout(enemyTurn, 350);
}

function enemyTurn() {
  for (const e of living(state, 'enemy')) {
    if (e.burn > 0) { e.hp -= 2; e.burn--; log(t('burns',{name:unitName(e)})); }
    if (e.hp <= 0) continue;
    const plan = planEnemy(state, e);
    if (plan?.spot) { e.x = plan.spot.x; e.y = plan.spot.y; }
    if (plan?.target && plan.target.hp > 0) resolveStrike(state, e, plan.target, log);
    e.pinned = false;
    if (checkEnd(state)) break;
  }
  bossPhase(state, log);
  // flood clock
  state.floodClock += 1;
  if (state.floodClock >= state.diff.floodEvery) {
    if (sluiceHeld(state.units, state.tiles)) {
      log(t('sluiceHold'));
    } else {
      state.floodLevel += 1;
      log(t('floodClimbs',{n:state.floodLevel}));
    }
    state.floodClock = 0;
  }
  applyFloodDrift(state, log);
  state.round += 1;
  state.phase = 'player';
  for (const u of state.units) {
    u.acted = false; u.moved = false;
    for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
  }
  checkEnd(state);
  select(firstReady());
  draw();
}

function tileFromEvent(ev) {
  const r = canvas.getBoundingClientRect();
  const px = (ev.clientX - r.left) * (1280 / r.width);
  const py = (ev.clientY - r.top) * (800 / r.height);
  return { px, py,
    x: Math.floor((px - BOARD.x) / BOARD.tile),
    y: Math.floor((py - BOARD.y) / BOARD.tile) };
}

canvas.addEventListener('mousemove', ev => {
  const { px, py, x, y } = tileFromEvent(ev);
  // Hover lift/glow targets: campaign cards, PLAY/BOSS pills, menu stats.
  state.hoverMission = null; state.hoverPlayMission = null; state.hoverStat = null;
  if (state.campaign) {
    const col = Math.floor((px - 56) / 404), row = Math.floor((py - 212) / 252);
    const i = col + 3 * row;
    if (i >= 0 && i < 6 && px >= 56 + col * 404 && px <= 56 + col * 404 + 364 &&
        py >= 212 + row * 252 && py <= 212 + row * 252 + 228) {
      state.hoverMission = i;
      const cx = 56 + col * 404, cy = 212 + row * 252;
      if (px >= cx + 364 - 96 && py >= cy + 190 && py <= cy + 222) state.hoverPlayMission = i;
    }
  }
  if (state.menu && py >= 710 && py <= 770) {
    const i = Math.floor((px - 64) / 196);
    if (i >= 0 && i < 6 && px <= 64 + i * 196 + 182) state.hoverStat = i;
  }
  state.hoverUnit = state.units.find(u => u.hp > 0 && u.side === 'enemy' && u.x === x && u.y === y) || null;
  // Turn-order portrait hover: gold ring + name/HP/position tooltip.
  state.hoverRailUnit = null;
  if (!state.menu && !state.campaign && py >= TURN_RAIL.y && py <= TURN_RAIL.y + TURN_RAIL.h) {
    const order = turnOrder(state).slice(0, 9);
    const i = order.findIndex((u, j) =>
      Math.hypot(px - (TURN_RAIL.cx0 + j * TURN_RAIL.step), py - TURN_RAIL.cy) <= TURN_RAIL.r + 4);
    if (i >= 0) state.hoverRailUnit = order[i];
  }
});
canvas.addEventListener('mouseleave', () => {
  state.hoverUnit = null;
  state.hoverRailUnit = null;
  state.hoverMission = null; state.hoverPlayMission = null; state.hoverStat = null;
});
canvas.addEventListener('click', ev => {
  const { px, py, x, y } = tileFromEvent(ev);
  if (state.menu) {
    // Language menu toggle (ID | EN) at top centre.
    const LT = LANG_TOGGLE;
    if (px >= LT.x && px <= LT.x + LT.w && py >= LT.y && py <= LT.y + LT.h) {
      setLang(px < LT.x + LT.w / 2 ? 'id' : 'en');
      draw(); return;
    }
    // Menu buttons: x 64..494, four rows from y 392, each 62 tall, 76 apart.
    const row = Math.floor((py - 392) / 76);
    if (px >= 64 && px <= 494 && row >= 0 && row < 4 && py - 392 - row * 76 <= 62) {
      if (row === 2) { state.menu = false; state.campaign = true; }
      else {
        state = newBattle(1, state.difficulty);
        state.menu = false;
        select(firstReady());
        if (row === 3) log(t('howtoLog'));
      }
    }
    draw(); return;
  }
  if (state.campaign) {
    const col = Math.floor((px - 56) / 404), row = Math.floor((py - 212) / 252);
    const i = col + 3 * row;
    const inCard = px >= 56 + col * 404 && px <= 56 + col * 404 + 364 &&
                   py >= 212 + row * 252 && py <= 212 + row * 252 + 228;
    if (inCard && i >= 0 && i < 6) {
      state = newBattle(i + 1, state.difficulty);
      state.menu = false;
      select(firstReady());
    } else state.campaign = false;
    draw(); return;
  }
  if (px > 930 && py > 664 && py < 716) { endPlayerTurn(); draw(); return; }
  if (state.phase !== 'player' || state.over) return;
  const clicked = state.units.find(u => u.hp > 0 && u.x === x && u.y === y);
  const sel = state.selected;
  if (clicked?.side === 'player' && !clicked.acted) { select(clicked); draw(); return; }
  if (!sel) return;
  if (clicked?.side === 'enemy') {
    if (attackTargets(state, sel).includes(clicked)) {
      if (state.forecastTarget === clicked) {
        resolveStrike(state, sel, clicked, log);
        afterAction(sel);
      } else state.forecastTarget = clicked;
    } else log(t('outOfRange',{a:unitName(clicked),b:unitName(sel),n:sel.range}));
    draw(); return;
  }
  if (!sel.moved && reachableTiles(state, sel).has(x + ',' + y)) {
    sel.x = x; sel.y = y; sel.moved = true;
    const tile = tileAt(state.tiles, x, y);
    log(t('movesTo',{name:unitName(sel),n:9-y,sluice:tile.kind==='sluice'?t('holdsSluice'):''}));
    const targets = attackTargets(state, sel);
    if (targets.length) state.forecastTarget = targets[0];
  }
  draw();
});

addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (state.menu && (k === 'enter' || k === ' ')) {
    state = newBattle(1, state.difficulty); state.menu = false; select(firstReady());
  }
  else if (k === 'escape') { state.menu = true; state.campaign = false; }
  else if (k === 'l') toggleLang();
  else if (k === 'e') endPlayerTurn();
  else if (k === 'c') state.campaign = !state.campaign;
  else if (k === 'd') state.showDanger = !state.showDanger;
  else if (k === 'i') state.showIntent = !state.showIntent;
  else if (k === 'r') { state = newBattle(state.mission.id, state.difficulty); state.menu = false; select(firstReady()); }
  else if (k === 'tab') {
    ev.preventDefault();
    const ready = living(state, 'player').filter(u => !u.acted);
    const i = ready.indexOf(state.selected);
    select(ready[(i + 1) % ready.length] || null);
  }
  else if (['1', '2'].includes(k) && state.selected) {
    useAbility(state.selected, state.selected.abilities[Number(k) - 1]);
  }
  draw();
});

function syncHint() {
  document.documentElement.lang = getLang();
  const hint = document.getElementById('hint');
  if (hint) hint.textContent = t('hint');
}
function draw() {
  syncHint();
  if (!state.menu) drawBoard(ctx, state);
  drawHud(ctx, state);
}

// Screenshot presets: real game states, staged for the four shots.
// 1 title menu · 2 move range + danger · 3 forecast + intent · 4 campaign.
const shot = params.get('shot');
if (shot === '1') {
  state.menu = true;
  state.hoverStat = 0; // staged hover: stat plaque lift + glow
} else if (shot === '2') {
  state.menu = false;
  state.round = 2; state.floodLevel = 1; state.floodClock = 1;
  const arit = living(state, 'player')[0];
  arit.hp = 21;
  living(state, 'enemy')[0].hp = 9;
  select(arit);
  log(t('shotFlood'));
  log(t('shotGold'));
} else if (shot === '3') {
  state.menu = false;
  state.round = 3; state.floodLevel = 2; state.floodClock = 0;
  state.showIntent = true;
  const arit = living(state, 'player')[0];
  const foe = living(state, 'enemy')[3]; // Keong Mas, tanky shell
  arit.x = foe.x; arit.y = foe.y + 1; arit.moved = true; arit.hp = 19;
  const ally = living(state, 'player')[1];
  ally.x = foe.x; ally.y = foe.y - 1;
  foe.hp = 17;
  living(state, 'enemy')[0].marked = true;
  select(arit); state.forecastTarget = foe;
  state.hoverRailUnit = arit; // staged hover: ring + tooltip on the rail
  log(t('shotIntent'));
  log(t('shotFlank'));
} else if (shot === '4') {
  state = newBattle(6, 'normal');
  state.menu = false;
  state.campaign = true;
  state.hoverMission = 5; // staged hover: boss card lift, glow, HP strip
  state.hoverPlayMission = 5;
  select(firstReady());
} else if (params.get('mission')) {
  state.menu = false;
  select(firstReady());
}
draw();
assetsReady.then(draw);
// Animation loop: move-range/danger glow pulse and strike effects stay alive.
(function loop() { draw(); requestAnimationFrame(loop); })();

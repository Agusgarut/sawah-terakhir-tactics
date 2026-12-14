// SAWAH TERAKHIR — terrace tactics. Farmers defend terraced rice fields
// from pests while the flood climbs one shelf at a time: high ground and
// flanks win fights, deep water sweeps the careless downhill.

import { newBattle, pushLog, checkEnd, living } from './state/battle-state.js';
import { drawBoard, BOARD } from './render/board-and-units.js';
import { drawHud } from './render/hud-panels.js';
import { reachableTiles, attackTargets, manhattan } from './rules/move-and-range.js';
import { resolveStrike } from './rules/forecast-and-flanking.js';
import { planEnemy } from './ai/enemy-scoring.js';
import { applyFloodDrift, sluiceHeld, tileAt } from './depth/terrain-cover-height.js';
import { bossPhase } from './season/campaign-and-boss.js';
import { ABILITIES } from './data/classes-and-abilities.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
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
  log(`${unit.name} uses ${ab.name}!`);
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
    case 'naikAir': state.floodLevel += 1; log('The shaman calls the water up a whole terrace!'); break;
    case 'surut':
      state.floodLevel = Math.max(0, state.floodLevel - 1);
      for (const a of living(state, 'player').filter(a => a.y === unit.y))
        a.hp = Math.min(a.maxHp, a.hp + 4);
      break;
    case 'dorongBajak':
      if (target) { target.hp -= 6; target.y = Math.min(8, target.y + 2); log(`${target.name} is shoved downhill!`); }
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
    if (e.burn > 0) { e.hp -= 2; e.burn--; log(`${e.name} burns (-2).`); }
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
      log('A farmer holds the sluice gate — the flood waits one round.');
    } else {
      state.floodLevel += 1;
      log(`The flood climbs to level ${state.floodLevel}. Low terraces drown first!`);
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

canvas.addEventListener('click', ev => {
  const { px, py, x, y } = tileFromEvent(ev);
  if (state.campaign) {
    const i = Math.floor((px - 150) / 350) + 3 * Math.floor((py - 230) / 230);
    if (px > 150 && py > 230 && i >= 0 && i < 6) {
      state = newBattle(i + 1, state.difficulty);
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
    } else log(`${clicked.name} is out of ${sel.name}'s range ${sel.range}.`);
    draw(); return;
  }
  if (!sel.moved && reachableTiles(state, sel).has(x + ',' + y)) {
    sel.x = x; sel.y = y; sel.moved = true;
    const t = tileAt(state.tiles, x, y);
    log(`${sel.name} moves to terrace ▲${9 - y}${t.kind === 'sluice' ? ' and holds the sluice' : ''}.`);
    const targets = attackTargets(state, sel);
    if (targets.length) state.forecastTarget = targets[0];
  }
  draw();
});

addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'e') endPlayerTurn();
  else if (k === 'c') state.campaign = !state.campaign;
  else if (k === 'd') state.showDanger = !state.showDanger;
  else if (k === 'i') state.showIntent = !state.showIntent;
  else if (k === 'r') { state = newBattle(state.mission.id, state.difficulty); select(firstReady()); }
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

function draw() {
  drawBoard(ctx, state);
  drawHud(ctx, state);
}

// Screenshot presets: real game states, staged for the four shots.
const shot = params.get('shot');
if (shot === '1') {
  select(living(state, 'player')[0]);
  log('Yellow tiles: Arit Duelist move range. Red wash: pest danger zone.');
} else if (shot === '2') {
  const arit = living(state, 'player')[0];
  const foe = living(state, 'enemy')[0];
  arit.x = foe.x; arit.y = foe.y + 1; arit.moved = true;
  const ally = living(state, 'player')[1];
  ally.x = foe.x; ally.y = foe.y - 1;
  select(arit); state.forecastTarget = foe;
  log('Flank set: forecast shows damage, hit chance and counter.');
} else if (shot === '3') {
  state = newBattle(4, 'normal');
  state.showIntent = true;
  select(living(state, 'player')[3]);
  log('Intent arrows: where every pest will move and who it will hit.');
} else if (shot === '4') {
  state = newBattle(6, 'normal');
  state.campaign = true;
  select(firstReady());
} else {
  select(firstReady());
}
draw();

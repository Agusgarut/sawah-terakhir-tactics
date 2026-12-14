// Battle state: builds a mission into units on terraces, tracks the round,
// the flood clock, selection, forecast target and the combat log.

import { CLASSES, ENEMIES, DIFFICULTIES, CLASS_ABILITIES } from '../data/classes-and-abilities.js';
import { buildTerrain } from '../depth/terrain-cover-height.js';
import { missionById } from '../season/campaign-and-boss.js';
import { t, missionName } from '../depth/language-menu.js';

let nextId = 1;

function makeUnit(side, kind, x, y, diff) {
  const base = side === 'player' ? CLASSES[kind] : ENEMIES[kind];
  const hpMul = side === 'enemy' ? diff.enemyHp : 1;
  const atkMul = side === 'enemy' ? diff.enemyAtk : 1;
  return {
    id: nextId++, side, cls: kind, name: base.name, glyph: base.glyph,
    color: base.color, x, y, boss: !!base.boss,
    hp: Math.round(base.hp * hpMul), maxHp: Math.round(base.hp * hpMul),
    move: base.move, range: base.range, spd: base.spd, def: base.def,
    atk: Math.round(base.atk * atkMul),
    acted: false, moved: false, pinned: false, marked: false, burn: 0,
    cooldowns: {}, abilities: side === 'player' ? CLASS_ABILITIES[kind] : [],
  };
}

export function newBattle(missionId = 1, difficulty = 'normal') {
  const mission = missionById(missionId);
  const diff = DIFFICULTIES[difficulty];
  const units = [];
  mission.party.forEach((cls, i) => {
    units.push(makeUnit('player', cls, 2 + i * 2, 7 - (i % 2), diff));
  });
  for (const [kind, x, y] of mission.foes) units.push(makeUnit('enemy', kind, x, y, diff));
  return {
    mission, difficulty, diff, units,
    tiles: buildTerrain(mission.seed),
    round: 1, phase: 'player',
    floodLevel: mission.floodStart,
    floodClock: 0,
    selected: null, forecastTarget: null, hover: null,
    showDanger: true, showIntent: false, campaign: false, menu: true,
    log: [t('goodLuck',{name:missionName(mission)})],
    over: null,
  };
}

export function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 7);
}

export function living(state, side) {
  return state.units.filter(u => u.side === side && u.hp > 0);
}

export function checkEnd(state) {
  if (living(state, 'enemy').length === 0) state.over = 'win';
  else if (living(state, 'player').length === 0) state.over = 'lose';
  else if (state.floodLevel >= 9) state.over = 'drowned';
  return state.over;
}

// Campaign: six missions up the terraces, from the first wereng swarm to
// the Bandar Gabah, the grain hoarder who dams the sluice and floods the
// village for profit. Each mission changes the flood clock and objective.

export const MISSIONS = [
  { id:1, name:'Petak Pertama', sub:'First Paddy', seed:11, floodStart:0,
    objective:'Drive off every pest before the water takes the low rows.',
    party:['arit','tombak','ketapel','layang'],
    foes:[['wereng',3,1],['wereng',8,1],['tikus',5,0],['keong',6,2],['wereng',10,2]] },
  { id:2, name:'Pematang Retak', sub:'Cracked Bunds', seed:23, floodStart:1,
    objective:'Hold the sluice gates: end a turn on a gate to slow the flood.',
    party:['arit','bajak','dukun','ketapel'],
    foes:[['tikus',2,1],['belalang',9,0],['keong',5,2],['wereng',7,1],['ular',4,0],['tikus',10,2]] },
  { id:3, name:'Musim Keong', sub:'Snail Season', seed:37, floodStart:1,
    objective:'Golden snails eat the seedlings. Flank their shells or drown them.',
    party:['tombak','arit','dukun','layang'],
    foes:[['keong',3,2],['keong',8,2],['keong',5,1],['gagak',10,0],['ular',1,1],['wereng',6,0]] },
  { id:4, name:'Babi Turun Gunung', sub:'Boars Come Down', seed:41, floodStart:2,
    objective:'Boars charge downhill. Shove them into deep water.',
    party:['bajak','arit','tombak','ketapel'],
    foes:[['babi',4,0],['babi',8,1],['tikus',2,2],['belalang',10,1],['gagak',6,0],['wereng',5,2]] },
  { id:5, name:'Gagak di Lumbung', sub:'Crows at the Barn', seed:53, floodStart:2,
    objective:'Protect the harvest: no farmer may fall.',
    party:['ketapel','layang','dukun','arit'],
    foes:[['gagak',3,0],['gagak',8,0],['belalang',5,1],['ular',9,2],['tikus',1,2],['belalang',11,1]] },
  { id:6, name:'Bandar Gabah', sub:'The Grain Hoarder', seed:67, floodStart:3, boss:true,
    objective:'Break the dam: defeat the Bandar Gabah before the village drowns.',
    party:['arit','bajak','dukun','ketapel','layang'],
    foes:[['bandar',6,0],['babi',3,1],['ular',9,1],['gagak',5,0],['keong',8,2],['belalang',2,2]] },
];

export function missionById(id) {
  return MISSIONS.find(m => m.id === id) || MISSIONS[0];
}

// Boss behaviour: at half health the Bandar opens the dam, +1 flood level,
// and summons wereng from the high rows.
export function bossPhase(state, log) {
  const boss = state.units.find(u => u.boss && u.hp > 0);
  if (!boss || boss.phase2 || boss.hp > boss.maxHp / 2) return false;
  boss.phase2 = true;
  state.floodLevel += 1;
  log('The Bandar Gabah breaks the dam — the flood jumps a whole terrace!');
  return true;
}

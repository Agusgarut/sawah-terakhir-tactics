// Language menu: Bahasa Indonesia / English toggle on the title screen
// (click ID | EN, or press L anywhere). Every UI string — menu, HUD,
// unit card, forecast, campaign, intent labels, hotbar, field log —
// reads through t() so the whole game switches at once.

let lang = 'en';
export const getLang = () => lang;
export function setLang(next) { lang = next === 'id' ? 'id' : 'en'; return lang; }
export function toggleLang() { return setLang(lang === 'id' ? 'en' : 'id'); }

const S = {
  en: {
    tagline: 'Terrace tactics — the flood climbs one shelf at a time. Wrong tile, swept away.',
    mission: 'Mission {id}/6 · {name}',
    roundLine: 'ROUND {round}   ·   FLOOD LEVEL {level}   ·   RISES IN {next} ROUND{plural}   ·   {diff}',
    turnOrder: 'Turn order', objective: 'Objective',
    pestsLeft: 'Pests left {n}', farmers: 'Farmers {n}', danger: 'red hatch = danger',
    selectFarmer: 'Select a farmer',
    move: 'MOVE', range: 'RANGE', atk: 'ATK', def: 'DEF', spd: 'SPD',
    cooldown: 'cooldown {n}',
    howto: 'Click a farmer. Gold tiles are move range, red hatch is the pest danger zone. Click a pest to preview the forecast, click again to strike. The flood clock never waits.',
    fieldLog: 'Field log', forecast: 'Combat forecast',
    endTurn: 'END TURN  (E)', pestsMoving: 'PESTS ARE MOVING…',
    keys: 'C campaign · D danger · I intent · R restart · L lang · Tab next',
    lethal: 'LETHAL!', counter: 'Counter {n} back', noCounter: 'No counter',
    clean: 'Clean ground', strikeAgain: 'click again to strike',
    campaignTitle: 'CAMPAIGN — UP THE TERRACES',
    campaignSub: 'Six missions. The flood starts higher every time. Click a mission to play it.',
    missionN: 'Mission {id}', bossFinale: ' · Boss finale',
    farmersChip: 'FARMERS', pestsChip: 'PESTS', floodChip: 'FLOOD',
    play: '▶ PLAY', boss: '★ BOSS', current: 'CURRENT', damBadge: '⚠ DAM BREACH',
    campaignFoot: 'Difficulty: Relaxed · Normal · Flood!   —   press C or click outside a card to return',
    terraceTactics: 'TERRACE TACTICS',
    menuIntro: 'The flood climbs one terrace at a time. Hold the sluice gates, flank the pests, and save the last paddy.',
    btnCampaign: '▶  START CAMPAIGN', btnCampaignSub: '6 missions up the terraces',
    btnMission1: '⚔  MISSION 1 · FIRST PADDY', btnMission1Sub: 'Drive off the first planthopper swarm',
    btnPick: '☰  CHOOSE MISSION', btnPickSub: 'Campaign map · boss finale',
    btnHow: '?  HOW TO PLAY', btnHowSub: 'Move, forecast, flank, flood clock',
    rosterTitle: 'Six farmer classes', pestTitle: 'Eight pest kinds',
    featMissions: 'MISSIONS', featAbilities: 'ABILITIES', featPests: 'PEST KINDS',
    featDiff: 'DIFFICULTIES', featTerraces: 'TERRACES', featBoss: 'BOSS · BANDAR GABAH',
    menuFoot: 'Keyboard + mouse · fully offline · Enter to start · L language',
    language: 'LANGUAGE', bahasa: 'BAHASA',
    win: 'GREAT HARVEST!', drowned: 'THE VILLAGE DROWNS', pestsWin: 'THE PESTS WIN',
    winSub: 'Terraces saved in {round} rounds. Press C for the next mission.',
    loseSub: 'Press R to try the terraces again.',
    hotMove: 'move', hotRange: 'range', clickFarmer: 'click a farmer',
    floodLv: 'FLOOD LV {n}', risesIn: 'rises in {n} rounds',
    floodWarning: '⚠ FLOOD RISES NEXT ROUND', nextFloodRow: '▼ NEXT TO FLOOD',
    partyHp: 'Party HP {a}/{b} · Pests HP {c}/{d}', railPos: 'HP {hp}/{max} · terrace ▲{n} · tile {x},{y}',
    deep: 'DEEP', mud: 'MUD +1', cover: 'COVER', sluice: 'SLUICE', done: 'DONE',
    hitPct: '{n}% hit', lethalSmall: 'lethal!',
    intentAtk: 'attacks {name}', tiles: '{n} tiles', approaching: 'closing in',
    flank: 'Flank +4', highTerrace: 'High terrace +{n}', lowGround: 'Low ground {n}',
    kiteMark: 'Kite mark +3', harvestFlood: 'Harvest in flood +2',
    coverReason: 'Cover -{n}', deepFooting: 'Deep water footing -15%',
    miss: '{a} misses {b} ({hit}% — {why}).', badLuck: 'bad luck',
    hitLog: '{a} hits {b} for {dmg}{flank}.', flankLog: ' (flank!)',
    driven: '{name} is driven from the terraces.', counterLog: '{name} counters for {n}.',
    swept: '{name} is swept downhill by the flood!',
    drowning: '{name} is drowning in deep water (-4).',
    bossDam: 'The Bandar Gabah breaks the dam — the flood jumps a whole terrace!',
    uses: '{name} uses {ab}!',
    shamanWater: 'The shaman calls the water up a whole terrace!',
    shoved: '{name} is shoved downhill!',
    burns: '{name} burns (-2).',
    sluiceHold: 'A farmer holds the sluice gate — the flood waits one round.',
    floodClimbs: 'The flood climbs to level {n}. Low terraces drown first!',
    howtoLog: 'How to play: gold tiles move, click a pest for forecast, flank for +4, hold sluices to slow the flood.',
    outOfRange: "{a} is out of {b}'s range {n}.",
    movesTo: '{name} moves to terrace ▲{n}{sluice}.', holdsSluice: ' and holds the sluice',
    shotFlood: 'Flood level 1: lowest terrace under water.',
    shotGold: 'Gold tiles: move range. Red hatch: danger.',
    shotIntent: 'Intent arrows show pest moves + damage.', dmg: 'damage', vs: 'VS',
    statHp: 'HP', statMove: 'MV', statRange: 'RNG',
    shotFlank: 'Flank set: forecast shows damage + counter.',
    goodLuck: '{name} — good luck, farmers.',
    hint: 'Enter start · click a farmer, then a gold tile to move · click a pest for forecast, again to strike · 1–2 abilities · E end turn · C campaign · L language · Esc menu',
  },
  id: {
    tagline: 'Taktik sawah terasering — banjir naik satu petak tiap ronde. Salah petak, keseret arus.',
    mission: 'Misi {id}/6 · {name}',
    roundLine: 'RONDE {round}   ·   BANJIR LV {level}   ·   NAIK {next} RONDE LAGI   ·   {diff}',
    turnOrder: 'Urutan giliran', objective: 'Tujuan',
    pestsLeft: 'Hama tersisa {n}', farmers: 'Petani {n}', danger: 'arsir merah = bahaya',
    selectFarmer: 'Pilih petani',
    move: 'GERAK', range: 'JARAK', atk: 'SERANG', def: 'TAHAN', spd: 'CEPAT',
    cooldown: 'jeda {n}',
    howto: 'Klik petani. Petak emas itu jarak gerak, arsir merah zona bahaya hama. Klik hama buat lihat ramalan serangan, klik lagi buat menyerang. Jam banjir nggak pernah nunggu.',
    fieldLog: 'Catatan lapangan', forecast: 'Ramalan serangan',
    endTurn: 'AKHIRI GILIRAN  (E)', pestsMoving: 'HAMA SEDANG BERGERAK…',
    keys: 'C kampanye · D bahaya · I niat · R ulang · L bahasa · Tab berikut',
    lethal: 'MEMATIKAN!', counter: 'Balas {n}', noCounter: 'Tanpa balasan',
    clean: 'Tanah bersih', strikeAgain: 'klik lagi buat menyerang',
    campaignTitle: 'KAMPANYE — NAIK TERASERING',
    campaignSub: 'Enam misi. Banjir mulai makin tinggi tiap misi. Klik misi buat main.',
    missionN: 'Misi {id}', bossFinale: ' · Final bos',
    farmersChip: 'PETANI', pestsChip: 'HAMA', floodChip: 'BANJIR',
    play: '▶ MAIN', boss: '★ BOS', current: 'SEKARANG', damBadge: '⚠ BENDUNGAN JEBOL',
    campaignFoot: 'Kesulitan: Santai · Normal · Banjir!   —   tekan C atau klik di luar kartu buat kembali',
    terraceTactics: 'TAKTIK SAWAH TERASERING',
    menuIntro: 'Banjir naik satu terasering tiap ronde. Pegang pintu air, kepung hama dari samping, selamatkan sawah terakhir.',
    btnCampaign: '▶  MULAI KAMPANYE', btnCampaignSub: '6 misi naik terasering',
    btnMission1: '⚔  MISI 1 · PETAK PERTAMA', btnMission1Sub: 'Usir gerombolan wereng pertama',
    btnPick: '☰  PILIH MISI', btnPickSub: 'Peta kampanye · final bos',
    btnHow: '?  CARA BERMAIN', btnHowSub: 'Gerak, ramalan, kepung, jam banjir',
    rosterTitle: 'Enam kelas petani', pestTitle: 'Delapan jenis hama',
    featMissions: 'MISI', featAbilities: 'KEMAMPUAN', featPests: 'JENIS HAMA',
    featDiff: 'KESULITAN', featTerraces: 'TERASERING', featBoss: 'BOS · BANDAR GABAH',
    menuFoot: 'Keyboard + mouse · sepenuhnya offline · Enter buat mulai · L bahasa',
    language: 'LANGUAGE', bahasa: 'BAHASA',
    win: 'PANEN RAYA!', drowned: 'DESA TENGGELAM', pestsWin: 'HAMA MENANG',
    winSub: 'Sawah selamat dalam {round} ronde. Tekan C buat misi berikutnya.',
    loseSub: 'Tekan R buat coba lagi.',
    hotMove: 'gerak', hotRange: 'jarak', clickFarmer: 'klik petani',
    floodLv: 'BANJIR LV {n}', risesIn: 'naik {n} ronde lagi',
    floodWarning: '⚠ BANJIR NAIK RONDE BERIKUTNYA', nextFloodRow: '▼ BERIKUTNYA TENGGELAM',
    partyHp: 'HP Petani {a}/{b} · HP Hama {c}/{d}', railPos: 'HP {hp}/{max} · teras ▲{n} · petak {x},{y}',
    deep: 'DALAM', mud: 'LUMPUR +1', cover: 'LINDUNG', sluice: 'PINTU AIR', done: 'SELESAI',
    hitPct: '{n}% kena', lethalSmall: 'mematikan!',
    intentAtk: 'menyerang {name}', tiles: '{n} petak', approaching: 'mendekat',
    flank: 'Kepung +4', highTerrace: 'Teras tinggi +{n}', lowGround: 'Tanah rendah {n}',
    kiteMark: 'Tanda layang +3', harvestFlood: 'Panen di banjir +2',
    coverReason: 'Lindung -{n}', deepFooting: 'Pijakan air dalam -15%',
    miss: '{a} meleset dari {b} ({hit}% — {why}).', badLuck: 'apes',
    hitLog: '{a} menghantam {b} sebesar {dmg}{flank}.', flankLog: ' (kepung!)',
    driven: '{name} terusir dari sawah.', counterLog: '{name} membalas {n}.',
    swept: '{name} keseret banjir ke bawah!',
    drowning: '{name} tenggelam di air dalam (-4).',
    bossDam: 'Bandar Gabah menjebol bendungan — banjir naik satu terasering penuh!',
    uses: '{name} memakai {ab}!',
    shamanWater: 'Dukun Air memanggil air naik satu terasering!',
    shoved: '{name} terdorong ke bawah!',
    burns: '{name} terbakar (-2).',
    sluiceHold: 'Petani memegang pintu air — banjir menunggu satu ronde.',
    floodClimbs: 'Banjir naik ke level {n}. Petak rendah tenggelam duluan!',
    howtoLog: 'Cara bermain: petak emas buat gerak, klik hama buat ramalan, kepung dapat +4, pegang pintu air buat memperlambat banjir.',
    outOfRange: '{a} di luar jarak {b} ({n}).',
    movesTo: '{name} pindah ke teras ▲{n}{sluice}.', holdsSluice: ' dan memegang pintu air',
    shotFlood: 'Banjir level 1: petak terendah di bawah air.',
    shotGold: 'Petak emas: jarak gerak. Arsir merah: bahaya.',
    shotIntent: 'Panah niat menunjukkan gerak + kerusakan hama.', dmg: 'kerusakan', vs: 'LAWAN',
    statHp: 'HP', statMove: 'GERAK', statRange: 'JARAK',
    shotFlank: 'Kepungan siap: ramalan menunjukkan kerusakan + balasan.',
    goodLuck: '{name} — semangat, para petani.',
    hint: 'Enter mulai · klik petani, lalu petak emas buat gerak · klik hama buat ramalan, klik lagi buat menyerang · 1–2 kemampuan · E akhiri giliran · C kampanye · L bahasa · Esc menu',
  },
};

export function t(key, vars = {}) {
  let s = S[lang][key] ?? S.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// Localized names / blurbs keyed by class, pest kind and mission id.
const CLASS_ID = {
  arit: ['Pendekar Arit', 'Petarung arit. Kepung dapat +4, panen hama kebanjiran.'],
  tombak: ['Penombak Bambu', 'Tombak bambu. Serang lewati petak, paku sasaran.'],
  ketapel: ['Penembak Ketapel', 'Ketapel. Jarak jauh, +2 kerusakan dari teras tinggi.'],
  dukun: ['Dukun Air', 'Dukun air. Menaikkan atau menyurutkan satu baris teras.'],
  bajak: ['Ksatria Bajak', 'Dinding berbaju bajak. Mendorong hama ke bawah.'],
  layang: ['Pengintai Layang', 'Pengintai layangan. Menandai sasaran, naik arus banjir.'],
};
const PEST_EN = {
  wereng: 'Planthopper', tikus: 'Field Rat', keong: 'Golden Snail', belalang: 'King Grasshopper',
  ular: 'Water Snake', babi: 'Wild Boar', gagak: 'Black Crow', bandar: 'Bandar Gabah',
};
const ABILITY_ID = {
  panen: 'Serang hama sebelah; sembuh 2/bunuh.',
  sabitPutar: 'Putar: 5 kerusakan hama bersebelahan.',
  tusukPin: 'Paku hama: nggak bisa gerak ronde depan.',
  lompatSawah: 'Lompat 3 petak, serang pas mendarat.',
  batuApi: 'Batu api: 6 kerusakan + bakar 2/ronde.',
  hujanBatu: 'Hujan batu 3x3 sebesar 4.',
  naikAir: 'Banjiri satu baris satu level.',
  surut: 'Surutkan baris, sembuhkan sekutu 4.',
  dorongBajak: 'Dorong hama 2 petak ke bawah ke air.',
  tembokTanah: '+4 tahan sekutu sebelah, 2 ronde.',
  tandaLayang: 'Tandai hama: sekutu +3 kerusakan ke dia.',
  arusBalik: 'Tukar tempat sekutu, tetap bisa gerak.',
};
const MISSION_ID = {
  1: ['Petak Pertama', 'Gerombolan pertama', 'Usir semua hama sebelum air mengambil baris rendah.'],
  2: ['Pematang Retak', 'Pegang pintu air', 'Pegang pintu air: akhiri giliran di pintu buat memperlambat banjir.'],
  3: ['Musim Keong', 'Keong mas menyerbu', 'Keong mas makan bibit. Kepung cangkangnya atau tenggelamkan.'],
  4: ['Babi Turun Gunung', 'Serbuan dari gunung', 'Babi menyerbu ke bawah. Dorong mereka ke air dalam.'],
  5: ['Gagak di Lumbung', 'Lindungi panen', 'Lindungi panen: nggak ada petani boleh tumbang.'],
  6: ['Bandar Gabah', 'Penimbun gabah', 'Jebol bendungan: kalahkan Bandar Gabah sebelum desa tenggelam.'],
};

const CLASS_EN = {
  arit: 'Sickle Duelist', tombak: 'Bamboo Lancer', ketapel: 'Slingshot Slinger',
  dukun: 'Water Shaman', bajak: 'Plough Knight', layang: 'Kite Scout',
};
const ABILITY_EN = {
  panen: 'Harvest Festival', sabitPutar: 'Spinning Sickle', tusukPin: 'Pinning Thrust',
  lompatSawah: 'Paddy Vault', batuApi: 'Fire Stone', hujanBatu: 'Stone Rain',
  naikAir: 'Raise the Water', surut: 'Drain', dorongBajak: 'Plough Shove',
  tembokTanah: 'Earthen Wall', tandaLayang: 'Kite Mark', arusBalik: 'Reverse Current',
};
const MISSION_EN = {
  1: ['First Paddy', 'The first swarm'],
  2: ['Cracked Bunds', 'Hold the sluice gates'],
  3: ['Snail Season', 'Golden snails invade'],
  4: ['Boars Come Down', 'The downhill charge'],
  5: ['Crows at the Barn', 'Guard the harvest'],
  6: ['Bandar Gabah', 'The grain hoarder'],
};
const DIFF = {
  santai: ['Relaxed', 'Santai'], normal: ['Normal', 'Normal'], banjir: ['Flood!', 'Banjir!'],
};
export const diffName = key => (DIFF[key] ?? [key, key])[lang === 'id' ? 1 : 0];
export const abilityName = (id, ab) => lang === 'en' ? (ABILITY_EN[id] ?? ab.name) : ab.name;
export const className = (cls, base) => lang === 'id' ? (CLASS_ID[cls]?.[0] ?? base.name) : (CLASS_EN[cls] ?? base.name);
export const classBlurb = (cls, base) => lang === 'id' ? (CLASS_ID[cls]?.[1] ?? base.blurb) : base.blurb;
export const pestName = (kind, base) => lang === 'id' ? base.name : (PEST_EN[kind] ?? base.name);
export const abilityText = (id, ab) => lang === 'id' ? (ABILITY_ID[id] ?? ab.text) : ab.text;
export const missionName = m => lang === 'id' ? MISSION_ID[m.id][0] : MISSION_EN[m.id][0];
export const missionSub = m => lang === 'id' ? MISSION_ID[m.id][1] : MISSION_EN[m.id][1];
export const missionObjective = m => lang === 'id' ? MISSION_ID[m.id][2] : m.objective;

// Display name for a live unit (farmers by class, pests by kind).
export function unitName(u) {
  if (!u) return '';
  if (u.side === 'player') return lang === 'id' ? (CLASS_ID[u.cls]?.[0] ?? u.name) : (CLASS_EN[u.cls] ?? u.name);
  return lang === 'en' ? (PEST_EN[u.cls] ?? u.name) : u.name;
}

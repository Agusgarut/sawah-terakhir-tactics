// Six farmer classes, twelve abilities, eight pest kinds.
// Every class has a distinct silhouette, weapon arc and pair of abilities
// that combine with the terrace water instead of ignoring it.

export const CLASSES = {
  arit:   { name:'Arit Duelist',  glyph:'A', color:'#e8b64c', hp:26, move:5, range:1, atk:9,  def:2, spd:8,
            blurb:'Sickle fighter. Flanks for +4, harvests flooded pests.' },
  tombak: { name:'Tombak Lancer', glyph:'T', color:'#7fc4d8', hp:30, move:4, range:2, atk:8,  def:3, spd:6,
            blurb:'Bamboo spear. Strikes over one tile, pins what it hits.' },
  ketapel:{ name:'Ketapel Slinger',glyph:'K', color:'#d88ac0', hp:20, move:5, range:4, atk:7,  def:1, spd:9,
            blurb:'Slingshot. Long range, +2 damage from high terraces.' },
  dukun:  { name:'Dukun Air',     glyph:'D', color:'#9ad87f', hp:21, move:4, range:3, atk:6,  def:1, spd:7,
            blurb:'Water shaman. Raises or drains a terrace row.' },
  bajak:  { name:'Bajak Knight',  glyph:'B', color:'#e07a4c', hp:38, move:3, range:1, atk:10, def:5, spd:4,
            blurb:'Plough-armoured wall. Shoves pests downhill.' },
  layang: { name:'Layang Scout',  glyph:'L', color:'#f2e38a', hp:22, move:7, range:2, atk:6,  def:1, spd:11,
            blurb:'Kite scout. Marks targets, rides the flood current.' },
};

export const ABILITIES = {
  panen:      { name:'Panen Raya',    cls:'arit',   cd:3, text:'Strike all adjacent pests; heal 2 per kill.' },
  sabitPutar: { name:'Sabit Putar',   cls:'arit',   cd:2, text:'Spin: 5 damage to every adjacent pest.' },
  tusukPin:   { name:'Tusuk Pin',     cls:'tombak', cd:2, text:'Pin a pest: it cannot move next turn.' },
  lompatSawah:{ name:'Lompat Petak',  cls:'tombak', cd:3, text:'Vault 3 tiles, strike on landing.' },
  batuApi:    { name:'Batu Api',      cls:'ketapel',cd:3, text:'Burning stone: 6 damage + burn 2/turn.' },
  hujanBatu:  { name:'Hujan Batu',    cls:'ketapel',cd:4, text:'Rain stones on a 3x3 area for 4 each.' },
  naikAir:    { name:'Naikkan Air',   cls:'dukun',  cd:3, text:'Flood the selected row one level now.' },
  surut:      { name:'Surutkan',      cls:'dukun',  cd:3, text:'Drain your row and heal allies there 4.' },
  dorongBajak:{ name:'Dorong Bajak',  cls:'bajak',  cd:2, text:'Shove a pest 2 tiles downhill into water.' },
  tembokTanah:{ name:'Tembok Tanah',  cls:'bajak',  cd:4, text:'+4 defence to adjacent allies for 2 turns.' },
  tandaLayang:{ name:'Tanda Layang',  cls:'layang', cd:2, text:'Mark a pest: allies deal +3 to it.' },
  arusBalik:  { name:'Arus Balik',    cls:'layang', cd:3, text:'Swap places with any ally, both may act.' },
};

export const CLASS_ABILITIES = {};
for (const [id, ab] of Object.entries(ABILITIES)) {
  (CLASS_ABILITIES[ab.cls] ||= []).push(id);
}

export const ENEMIES = {
  wereng:  { name:'Wereng',        glyph:'w', color:'#b8d94e', hp:14, move:5, range:1, atk:6,  def:0, spd:9 },
  tikus:   { name:'Tikus Sawah',   glyph:'t', color:'#a89880', hp:18, move:6, range:1, atk:7,  def:1, spd:10 },
  keong:   { name:'Keong Mas',     glyph:'k', color:'#e8c84c', hp:26, move:3, range:1, atk:6,  def:4, spd:3 },
  belalang:{ name:'Belalang Raja', glyph:'b', color:'#6ec45e', hp:20, move:6, range:2, atk:8,  def:1, spd:8 },
  ular:    { name:'Ular Air',      glyph:'u', color:'#4ca88a', hp:22, move:5, range:1, atk:9,  def:1, spd:7 },
  babi:    { name:'Babi Hutan',    glyph:'B', color:'#8a5a44', hp:34, move:4, range:1, atk:11, def:3, spd:5 },
  gagak:   { name:'Gagak Hitam',   glyph:'g', color:'#3a3a4a', hp:16, move:7, range:2, atk:7,  def:0, spd:11 },
  bandar:  { name:'Bandar Gabah',  glyph:'★', color:'#c43a3a', hp:64, move:3, range:2, atk:12, def:4, spd:6, boss:true },
};

export const DIFFICULTIES = {
  santai: { name:'Santai',  enemyHp:0.85, enemyAtk:0.85, floodEvery:3 },
  normal: { name:'Normal',  enemyHp:1.0,  enemyAtk:1.0,  floodEvery:2 },
  banjir: { name:'Banjir!', enemyHp:1.15, enemyAtk:1.1,  floodEvery:1 },
};

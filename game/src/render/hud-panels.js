// HUD, title menu and campaign map. Typography is deliberate: a serif
// display face (Georgia / Liberation Serif) for titles and names, a clean
// sans (Liberation Sans) for numbers, labels and body text — every label
// sized to stay readable at screenshot scale. Panels are dark lacquered
// wood with double gold trim, matching the terrace board.

import { ABILITIES, CLASSES, ENEMIES } from '../data/classes-and-abilities.js';
import { MISSIONS } from '../season/campaign-and-boss.js';
import { turnOrder } from '../rules/move-and-range.js';
import { forecast } from '../rules/forecast-and-flanking.js';
import { drawUnitAt, shade, SANS, SERIF, displayShadow, tabular } from './board-and-units.js';
import { drawBackdropImage, drawSprite } from './painted-assets.js';
import { t, getLang, className, classBlurb, pestName, abilityName, abilityText, missionName, missionSub, missionObjective, unitName, diffName } from '../depth/language-menu.js';

const GOLD = '#d9b45b', GOLD_L = '#ffe9a8', CREAM = '#f4e3ac';
const INK = '#33241a', MUTED = '#6a5138', SKY = '#1e6a9e', RED = '#b03024';

function panel(ctx, x, y, w, h, title, opts = {}) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(252,246,226,.97)');
  g.addColorStop(1, 'rgba(240,226,192,.97)');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,90,52,.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 7); ctx.stroke();
  // Inner shadow along the top + bamboo node corners (carved bevel feel).
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 9); ctx.clip();
  const ish = ctx.createLinearGradient(x, y, x, y + 26);
  ish.addColorStop(0, 'rgba(84,58,28,.38)'); ish.addColorStop(1, 'rgba(84,58,28,0)');
  ctx.fillStyle = ish; ctx.fillRect(x, y, w, 26);
  const ishB = ctx.createLinearGradient(x, y + h - 18, x, y + h);
  ishB.addColorStop(0, 'rgba(84,58,28,0)'); ishB.addColorStop(1, 'rgba(84,58,28,.34)');
  ctx.fillStyle = ishB; ctx.fillRect(x, y + h - 18, w, 18);
  ctx.restore();
  // Inner highlight along the top edge: thick paper / carved board.
  ctx.strokeStyle = 'rgba(255,255,244,.95)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 10, y + 2.4); ctx.lineTo(x + w - 10, y + 2.4); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,48,24,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 10, y + h - 2.4); ctx.lineTo(x + w - 10, y + h - 2.4); ctx.stroke();
  for (const [cx2, cy2] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    ctx.fillStyle = '#a87e48';
    ctx.beginPath(); ctx.arc(cx2, cy2, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,48,24,.85)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,200,.8)';
    ctx.beginPath(); ctx.arc(cx2 - 1, cy2 - 1, 1.1, 0, 7); ctx.fill();
  }
  if (title) {
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (opts.display) {
      // Unit / mission names: display serif 700, embossed.
      ctx.fillStyle = 'rgba(255,252,240,.9)';
      ctx.font = `700 23px ${SERIF}`;
      try { ctx.letterSpacing = '0.46px'; } catch {}
      ctx.fillText(title, x + 14, y + 25.5);
      displayShadow(ctx);
      ctx.fillStyle = '#4a2e14';
      ctx.fillText(title, x + 14, y + 24);
      displayShadow(ctx, false);
      try { ctx.letterSpacing = '0px'; } catch {}
    } else {
      // Panel title: uppercase, letter-spacing .1em, warm gold.
      ctx.fillStyle = '#8a5a1e';
      ctx.font = `700 13.5px ${SANS}`;
      try { ctx.letterSpacing = '1.35px'; } catch {}
      ctx.fillText(title.toUpperCase(), x + 14, y + 24);
      try { ctx.letterSpacing = '0px'; } catch {}
    }
    ctx.strokeStyle = 'rgba(122,90,52,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 31); ctx.lineTo(x + w - 14, y + 31); ctx.stroke();
  }
}

function spaced(s) { return s.split('').join(' '); }

function chip(ctx, x, y, w, label, value, color = INK) {
  ctx.fillStyle = 'rgba(255,252,240,.9)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 34, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,52,.55)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = MUTED; ctx.font = `700 10px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText(spaced(label), x + w / 2, y + 13);
  ctx.fillStyle = color; ctx.font = `700 17px ${SANS}`; tabular(ctx);
  ctx.fillText(String(value), x + w / 2, y + 29);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  if (state.menu) { drawMenu(ctx, state); return; }
  drawTitleBar(ctx, state);
  drawTurnRail(ctx, state);
  drawSidePanel(ctx, state);
  drawHotbar(ctx, state);
  if (state.campaign) drawCampaign(ctx, state);
  if (state.over) drawEnd(ctx, state);
}

function drawTitleBar(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 84);
  g.addColorStop(0, '#1e3d2a'); g.addColorStop(1, '#12261a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 84);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 82, 1280, 2.4);
  ctx.fillStyle = 'rgba(217,180,91,.4)'; ctx.fillRect(0, 78, 1280, 1.2);
  // Rice-grain emblem.
  ctx.save(); ctx.translate(48, 42);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(2, 0, 0, -20); ctx.stroke();
  ctx.fillStyle = GOLD_L;
  for (let i = 0; i < 5; i++) {
    const yy = -16 + i * 8;
    ctx.beginPath(); ctx.ellipse(-6.5, yy, 3.2, 6, -.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6.5, yy, 3.2, 6, .6, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM; ctx.font = `700 36px ${SERIF}`;
  try { ctx.letterSpacing = '0.66px'; } catch {}
  displayShadow(ctx); ctx.strokeStyle='rgba(28,18,6,.9)'; ctx.lineWidth=4; ctx.strokeText('SAWAH TERAKHIR',76,43); ctx.fillText('SAWAH TERAKHIR', 76, 43); displayShadow(ctx, false);
  try { ctx.letterSpacing = '0px'; } catch {}
  ctx.font = `italic 15.5px ${SERIF}`; ctx.fillStyle = '#b9d3a6';
  ctx.fillText(t('tagline'), 78, 68);

  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM; ctx.font = `700 22px ${SERIF}`;
  displayShadow(ctx); ctx.fillText(t('mission',{id:state.mission.id,name:missionName(state.mission)}), 1246, 34); displayShadow(ctx,false);
  const next = state.diff.floodEvery - state.floodClock;
  ctx.font = `700 15.5px ${SANS}`; tabular(ctx); ctx.fillStyle = '#8fd0ff';
  ctx.fillText(t('roundLine',{round:state.round,level:state.floodLevel,next,plural:next>1?'S':'',diff:diffName(state.difficulty).toUpperCase()}), 1246, 60);
  // Flood gauge: nine shelf pips.
  for (let i = 0; i < 9; i++) {
    const gx = 1246 - (9 - i) * 17;
    ctx.fillStyle = i < state.floodLevel ? '#3f9ad8' : 'rgba(120,160,140,.35)';
    ctx.beginPath(); ctx.roundRect(gx, 66, 13, 8, 2.5); ctx.fill();
    if (i < state.floodLevel) {
      ctx.fillStyle = 'rgba(220,245,255,.85)'; ctx.fillRect(gx + 1.5, 67.4, 10, 2);
    }
  }
  ctx.textAlign = 'left';
}

function drawTurnRail(ctx, state) {
  const x = 930, w = 314;
  panel(ctx, x, 96, w, 76, t('turnOrder'));
  const order = turnOrder(state).slice(0, 9);
  order.forEach((u, i) => {
    const cx = x + 30 + i * 33.5, cy = 140;
    ctx.fillStyle = 'rgba(10,22,14,.8)';
    ctx.beginPath(); ctx.arc(cx, cy, 15.5, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? GOLD_L : RED; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.clip();
    const mini = { ...u, hp: u.maxHp, acted: false, marked: false, pinned: false, burn: 0 };
    ctx.translate(cx, cy + 12); ctx.scale(.52, .52); ctx.translate(-cx, -(cy + 12));
    drawUnitAt(ctx, mini, cx, cy + 12, 1);
    ctx.restore();
    if (u.acted) {
      ctx.fillStyle = 'rgba(10,16,10,.62)';
      ctx.beginPath(); ctx.arc(cx, cy, 15.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `700 13px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText('✓', cx, cy + 4.5);
    }
    ctx.fillStyle = 'rgba(51,36,26,.92)';
    ctx.beginPath(); ctx.roundRect(cx - 11, cy + 15, 22, 15, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = `700 11.5px ${SANS}`; tabular(ctx); ctx.textAlign = 'center';
    ctx.fillText(String(u.spd), cx, cy + 26.5);
  });
  ctx.textAlign = 'left';
}

function drawSidePanel(ctx, state) {
  const x = 930, w = 314;
  panel(ctx, x, 182, w, 104, t('objective'));
  ctx.fillStyle = INK; ctx.font = `14.5px ${SANS}`;
  wrap(ctx, missionObjective(state.mission), x + 14, 230, w - 28, 21, 2);
  const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0).length;
  const farmers = state.units.filter(u => u.side === 'player' && u.hp > 0).length;
  ctx.font = `700 12.5px ${SANS}`; tabular(ctx);
  ctx.fillStyle = RED;
  ctx.fillText(t('pestsLeft',{n:foes}), x + 14, 274);
  ctx.fillStyle = '#8a5a1e';
  ctx.fillText(t('farmers',{n:farmers}), x + 118, 274);
  ctx.fillStyle = MUTED; ctx.font = `11.5px ${SANS}`;
  ctx.fillText(t('danger'), x + 182, 274);

  const sel = state.selected;
  panel(ctx, x, 296, w, 204, sel ? unitName(sel) : t('selectFarmer'), { display: !!sel });
  if (sel) {
    // Portrait medallion with the real sprite.
    const pg = ctx.createRadialGradient(x + 46, 350, 6, x + 46, 356, 36);
    pg.addColorStop(0, shade(sel.color, 46)); pg.addColorStop(1, shade(sel.color, -58));
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(x + 46, 356, 32, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 46, 356, 30.4, 0, 7); ctx.clip();
    drawUnitAt(ctx, { ...sel, hp: sel.maxHp, acted: false }, x + 46, 372, .52);
    ctx.restore();
    // HP bar beside portrait.
    ctx.fillStyle = INK; ctx.font = `700 17px ${SANS}`; tabular(ctx);
    ctx.fillText(`HP ${sel.hp} / ${sel.maxHp}`, x + 92, 338);
    const frac = Math.max(0, sel.hp / sel.maxHp);
    ctx.fillStyle = 'rgba(60,44,26,.85)';
    ctx.beginPath(); ctx.roundRect(x + 92, 346, 196, 12, 5); ctx.fill();
    const hg = ctx.createLinearGradient(x + 92, 0, x + 288, 0);
    hg.addColorStop(0, frac > .35 ? '#5ec94e' : '#d63a2a');
    hg.addColorStop(1, frac > .35 ? '#a5e86a' : '#ff8a5a');
    ctx.fillStyle = hg;
    if (frac > 0) { ctx.beginPath(); ctx.roundRect(x + 93, 347, 194 * frac, 10, 4); ctx.fill(); }
    ctx.fillStyle = MUTED; ctx.font = `italic 12px ${SERIF}`;
    wrap(ctx, CLASSES[sel.cls] ? classBlurb(sel.cls, CLASSES[sel.cls]) : '', x + 92, 370, w - 106, 12.5, 2);
    // Stat chips.
    const chips = [[t('move'), sel.move], [t('range'), sel.range], [t('atk'), sel.atk], [t('def'), sel.def], [t('spd'), sel.spd]];
    chips.forEach(([label, value], i) => chip(ctx, x + 14 + i * 58.6, 388, 53, label, value));
    // Ability cards.
    sel.abilities.forEach((id, i) => {
      const ab = ABILITIES[id], cd = sel.cooldowns[id] || 0;
      const by = 428 + i * 36;
      const ag = ctx.createLinearGradient(x + 14, by, x + 14, by + 29);
      if (cd) { ag.addColorStop(0, 'rgba(64,74,64,.9)'); ag.addColorStop(1, 'rgba(44,54,44,.9)'); }
      else { ag.addColorStop(0, 'rgba(74,116,58,.97)'); ag.addColorStop(1, 'rgba(48,84,40,.97)'); }
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.roundRect(x + 14, by, w - 28, 33, 6); ctx.fill();
      ctx.strokeStyle = cd ? 'rgba(160,170,160,.5)' : GOLD; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = cd ? '#9aa89a' : '#1c2a18';
      ctx.beginPath(); ctx.roundRect(x + 20, by + 5, 19, 19, 4); ctx.fill();
      ctx.fillStyle = cd ? '#e8eee8' : GOLD_L;
      ctx.font = `700 13px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x + 29.5, by + 19.4);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff6da'; ctx.font = `700 13.5px ${SANS}`;
      ctx.fillText(abilityName(id, ab) + (cd ? `  ·  ${t('cooldown',{n:cd})}` : ''), x + 46, by + 13.4);
      ctx.fillStyle = 'rgba(238,244,226,.94)'; ctx.font = `11.5px ${SANS}`;
      wrap(ctx, abilityText(id, ab), x + 46, by + 26, w - 66, 13, 1);
    });
  } else {
    ctx.fillStyle = MUTED; ctx.font = `14.5px ${SANS}`;
    wrap(ctx, t('howto'),
      x + 14, 344, w - 28, 20, 6);
  }

  if (sel && state.forecastTarget && state.forecastTarget.hp > 0) {
    drawForecast(ctx, state, sel, x, w);
  } else {
    panel(ctx, x, 510, w, 144, t('fieldLog'));
    ctx.font = `13px ${SANS}`;
    state.log.slice(0, 6).forEach((line, i) => {
      ctx.fillStyle = GOLD; ctx.fillText('▸', x + 14, 552 + i * 17.5);
      ctx.fillStyle = INK;
      ctx.fillText(fit(ctx, line, w - 46), x + 30, 552 + i * 17.5);
    });
  }

  // End turn button.
  const active = state.phase === 'player' && !state.over;
  const bg = ctx.createLinearGradient(x, 664, x, 718);
  if (active) { bg.addColorStop(0, '#e0aa3e'); bg.addColorStop(.5, '#c08c26'); bg.addColorStop(1, '#96690f'); }
  else { bg.addColorStop(0, '#4a5a4a'); bg.addColorStop(1, '#33402f'); }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, 664, w, 54, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = active ? '#ffe678' : 'rgba(200,210,200,.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, 664, w, 54, 10); ctx.stroke();
  ctx.fillStyle = active ? '#241806' : '#c8d4c2';
  ctx.font = `700 22px ${SERIF}`; ctx.textAlign = 'center';
  ctx.fillText(active ? t('endTurn') : t('pestsMoving'), x + w / 2, 699);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4e3ac'; ctx.font = `11px ${SANS}`;
  ctx.fillText(t('keys'), x + 2, 742);
}

function drawForecast(ctx, state, sel, x, w) {
  const tgt = state.forecastTarget, f = forecast(state, sel, tgt);
  panel(ctx, x, 510, w, 144, t('forecast'));
  // Attacker vs target mini portraits.
  for (const [u, cx] of [[sel, x + 40], [tgt, x + w - 40]]) {
    ctx.fillStyle = 'rgba(10,22,14,.85)';
    ctx.beginPath(); ctx.arc(cx, 560, 25, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? GOLD_L : RED; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, 560, 23.4, 0, 7); ctx.clip();
    drawUnitAt(ctx, { ...u, acted: false }, cx, 572, .44);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = RED; ctx.font = `700 17px ${SERIF}`;
  ctx.fillText(t('vs'), x + w / 2, 550);
  ctx.fillStyle = f.lethal ? RED : '#8a5a1e';
  let dmgSize = 23;
  ctx.font = `700 ${dmgSize}px ${SANS}`; tabular(ctx);
  while (ctx.measureText(`${f.dmg} ${t('dmg')} · ${f.hit}%`).width > 168 && dmgSize > 15) {
    dmgSize -= 1; ctx.font = `700 ${dmgSize}px ${SANS}`; tabular(ctx);
  }
  ctx.fillText(`${f.dmg} ${t('dmg')} · ${f.hit}%`, x + w / 2, 576);
  ctx.fillStyle = INK; ctx.font = `700 11.5px ${SANS}`;
  ctx.fillText((f.lethal ? t('lethal') :
    f.canCounter ? t('counter',{n:f.counter}) : t('noCounter')) + ' · ' + t('strikeAgain'),
    x + w / 2, 594);
  // Flank / height / cover chips, visual not just text reasons.
  const fchips = [];
  if (f.flank) fchips.push(['⚔ ' + t('flank'), '#2e6e34']);
  if (f.heightDiff > 0) fchips.push([`▲ ${t('highTerrace',{n:f.heightDiff})}`, '#1e6a9e']);
  if (f.heightDiff < 0) fchips.push([`▼ ${t('lowGround',{n:f.heightDiff})}`, '#b03024']);
  if (f.cover) fchips.push(['🛡 ' + t('coverReason',{n:f.cover}), '#6a5138']);
  if (fchips.length) {
    ctx.font = `700 11px ${SANS}`;
    let chipX = x + w / 2 - fchips.reduce((w2, [label]) => w2 + ctx.measureText(label).width + 24, 0) / 2;
    for (const [label, color] of fchips) {
      const cw = ctx.measureText(label).width + 16;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(chipX, 602, cw, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff6da'; ctx.textAlign = 'center';
      ctx.fillText(label, chipX + cw / 2, 615);
      chipX += cw + 8;
    }
    ctx.textAlign = 'left';
  }
  // Target HP after the hit.
  const after = Math.max(0, tgt.hp - f.dmg);
  ctx.fillStyle = 'rgba(8,16,10,.85)';
  ctx.beginPath(); ctx.roundRect(x + 70, 632, w - 140, 11, 5); ctx.fill();
  ctx.fillStyle = '#d63a2a';
  if (tgt.hp > 0) { ctx.beginPath(); ctx.roundRect(x + 71, 633, (w - 142) * (tgt.hp / tgt.maxHp), 9, 4); ctx.fill(); }
  ctx.fillStyle = '#a5e86a';
  if (after > 0) { ctx.beginPath(); ctx.roundRect(x + 71, 633, (w - 142) * (after / tgt.maxHp), 9, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = `700 10px ${SANS}`;
  ctx.fillText(`${tgt.hp} → ${after} HP`, x + w / 2, 641);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------- campaign

// Signature icon medallion per mission: the pest or gate that defines it.
function drawMissionIcon(ctx, m, cx, cy) {
  const kinds = { 1: 'wereng', 2: null, 3: 'keong', 4: 'babi', 5: 'gagak', 6: 'bandar' };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  const g = ctx.createRadialGradient(cx - 6, cy - 8, 4, cx, cy, 27);
  g.addColorStop(0, m.boss ? '#8e2a22' : '#2e5e3a');
  g.addColorStop(1, m.boss ? '#4e140e' : '#16301f');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,168,.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, 22.5, 0, 7); ctx.stroke();
  const kind = kinds[m.id];
  if (kind) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.clip();
    drawSprite(ctx, kind, cx, cy + 22, 52);
    ctx.restore();
  } else {
    // Sluice gate icon: posts, planks, wheel.
    ctx.fillStyle = '#a87e48';
    ctx.fillRect(cx - 15, cy - 14, 5, 30); ctx.fillRect(cx + 10, cy - 14, 5, 30);
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 10, cy - 8 + i * 8, 20, 6.4);
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy - 16, 7, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - 7, cy - 16); ctx.lineTo(cx + 7, cy - 16);
    ctx.moveTo(cx, cy - 23); ctx.lineTo(cx, cy - 9); ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,245,.85)';
    ctx.fillRect(cx - 9, cy + 14, 18, 4);
  }
}

// Faint bamboo-weave + rice-grain watermark inside mission cards (6-8%).
function drawCardWatermark(ctx, cx, cy, cw, ch) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx + 5, cy + 36, cw - 10, ch - 42, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(122,90,52,.045)'; ctx.lineWidth = 5;
  for (let d = -ch; d < cw + ch; d += 26) {
    ctx.beginPath(); ctx.moveTo(cx + d, cy + ch); ctx.lineTo(cx + d + ch, cy + 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + d, cy + 36); ctx.lineTo(cx + d + ch, cy + ch); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(138,90,30,.08)';
  for (const [gx, gy, rot] of [[cx + cw - 58, cy + 150, .5], [cx + cw - 40, cy + 168, -.4], [cx + 34, cy + 196, .3]]) {
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(rot);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.ellipse(-7, -14 + i * 7, 3.4, 6.4, -.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, -14 + i * 7, 3.4, 6.4, .6, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawCampaign(ctx, state) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 84, 1280, 716); ctx.clip();
  drawTerraceScene(ctx, .82);
  ctx.restore();
  ctx.fillStyle = 'rgba(20,26,30,.62)'; ctx.fillRect(0, 84, 1280, 716);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM; ctx.font = `700 47px ${SERIF}`;
  try { ctx.letterSpacing = '0.84px'; } catch {}
  displayShadow(ctx); ctx.strokeStyle='rgba(28,18,6,.92)'; ctx.lineWidth=6; ctx.strokeText(t('campaignTitle'),640,142); ctx.fillText(t('campaignTitle'), 640, 142); displayShadow(ctx, false);
  try { ctx.letterSpacing = '0px'; } catch {}
  ctx.fillStyle = '#e8dcc0'; ctx.font = `italic 17px ${SERIF}`;
  ctx.fillText(t('campaignSub'), 640, 172);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(430, 188); ctx.lineTo(850, 188); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(640, 188, 4.4, 0, 7); ctx.fill();

  const ACCENTS = [
    ['#3f7a34','#dcebc8','weave'], ['#1e6a9e','#d2e9f5','waves'], ['#b8860b','#f7e7b8','dots'],
    ['#8a4a2a','#f0dcc8','diagonal'], ['#4a4a6e','#dcdcf0','feathers'], ['#a01812','#3a0f0c','boss']];
  MISSIONS.forEach((m, i) => {
    const [accent, tint, pattern] = ACCENTS[i];
    const cx = 56 + (i % 3) * 404, cy = 212 + Math.floor(i / 3) * 252, cw = 364, ch = 228;
    // Carved wood frame behind the cream card.
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    const wg2 = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    if (m.boss) { wg2.addColorStop(0,'#7e1a12'); wg2.addColorStop(.5,'#4e0f0a'); wg2.addColorStop(1,'#2c0806'); }
    else { wg2.addColorStop(0, accent); wg2.addColorStop(.5, '#5e4426'); wg2.addColorStop(1, '#453118'); }
    ctx.fillStyle = wg2;
    ctx.beginPath(); ctx.roundRect(cx - 5, cy - 5, cw + 10, ch + 10, 13); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,150,.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(cx - 5, cy - 5, cw + 10, ch + 10, 13); ctx.stroke();
    panel(ctx, cx, cy, cw, ch, t('missionN',{id:m.id}) + (m.boss ? t('bossFinale') : ''));
    // Per-mission identity: tint wash, accent stripe, distinct pattern.
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx+2,cy+2,cw-4,ch-4,9); ctx.clip();
    ctx.globalAlpha = m.boss ? .38 : .26; ctx.fillStyle = tint; ctx.fillRect(cx,cy,cw,ch); ctx.globalAlpha=1;
    ctx.fillStyle = accent; ctx.fillRect(cx, cy, cw, 7);
    ctx.fillStyle = 'rgba(255,240,200,.75)'; ctx.fillRect(cx, cy+7, cw, 1.6);
    ctx.strokeStyle = accent; ctx.globalAlpha=.20; ctx.lineWidth=3;
    if (pattern==='waves') for(let yy=cy+44;yy<cy+ch;yy+=22){ctx.beginPath();for(let xx=cx;xx<=cx+cw;xx+=16)ctx.lineTo(xx,yy+Math.sin(xx/18)*4);ctx.stroke();}
    else if (pattern==='dots') { ctx.fillStyle=accent; for(let yy=cy+48;yy<cy+ch;yy+=24)for(let xx=cx+18;xx<cx+cw;xx+=28){ctx.beginPath();ctx.arc(xx,yy,3.2,0,7);ctx.fill();} }
    else if (pattern==='feathers') for(let d=-ch;d<cw;d+=30){ctx.beginPath();ctx.moveTo(cx+d,cy+ch);ctx.quadraticCurveTo(cx+d+40,cy+ch/2,cx+d+18,cy+36);ctx.stroke();}
    else for(let d=-ch;d<cw+ch;d+=26){ctx.beginPath();ctx.moveTo(cx+d,cy+ch);ctx.lineTo(cx+d+ch,cy+36);ctx.stroke();}
    ctx.globalAlpha=1; ctx.restore();
    if (m.boss) {
      ctx.save(); ctx.shadowColor='rgba(220,40,24,.85)'; ctx.shadowBlur=18;
      ctx.strokeStyle='#ffcf5a'; ctx.lineWidth=3.4; ctx.beginPath(); ctx.roundRect(cx-7,cy-7,cw+14,ch+14,15); ctx.stroke(); ctx.restore();
      ctx.strokeStyle='#a01812'; ctx.lineWidth=2; ctx.beginPath(); ctx.roundRect(cx+3,cy+3,cw-6,ch-6,8); ctx.stroke();
    }
    drawCardWatermark(ctx, cx, cy, cw, ch);
    // Mini terrace strip art.
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 40, cw - 28, 54, 6); ctx.clip();
    for (let band = 0; band < 5; band++) {
      const by = cy + 40 + band * 11;
      const greens = ['#9dc356', '#88b34b', '#72a040', '#5c8c31', '#49742a'];
      ctx.fillStyle = greens[band];
      ctx.fillRect(cx + 14, by, cw - 28, 11);
      ctx.fillStyle = band >= 4 - m.floodStart ? 'rgba(52,140,210,.72)' : 'rgba(190,230,255,.22)';
      ctx.fillRect(cx + 14, by + 5, cw - 28, 6);
      ctx.fillStyle = '#6e522c'; ctx.fillRect(cx + 14, by + 9.4, cw - 28, 1.8);
    }
    // Party + pest sprites on the strip.
    m.party.forEach((cls, j) => {
      const base = CLASSES[cls];
      drawUnitAt(ctx, { side: 'player', cls, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp },
        cx + 36 + j * 36, cy + 72, .28);
    });
    m.foes.slice(0, 3).forEach(([kind], j) => {
      const base = ENEMIES[kind];
      drawUnitAt(ctx, { side: 'enemy', cls: kind, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp, boss: !!base.boss },
        cx + cw - 70 - j * 36, cy + 72, kind === 'bandar' ? .34 : .28);
    });
    ctx.restore();
    ctx.strokeStyle = 'rgba(217,180,91,.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 40, cw - 28, 54, 6); ctx.stroke();
    drawMissionIcon(ctx, m, cx + cw - 36, cy + 67);

    ctx.textAlign = 'left';
    ctx.font = `700 32px ${SERIF}`;
    try { ctx.letterSpacing = '0.56px'; } catch {}
    ctx.fillStyle = 'rgba(255,252,240,.95)';
    ctx.fillText(missionName(m), cx + 16, cy + 124.5);
    displayShadow(ctx);
    ctx.strokeStyle = m.boss ? 'rgba(255,220,150,.95)' : 'rgba(255,248,225,.9)'; ctx.lineWidth = 3.2;
    ctx.strokeText(missionName(m), cx + 16, cy + 123);
    ctx.fillStyle = m.boss ? '#8e140e' : '#3a2614';
    ctx.fillText(missionName(m), cx + 16, cy + 123);
    displayShadow(ctx, false);
    try { ctx.letterSpacing = '1.25px'; } catch {}
    ctx.fillStyle = accent; ctx.font = `700 13px ${SANS}`;
    ctx.fillText(missionSub(m).toUpperCase(), cx + 17, cy + 144);
    try { ctx.letterSpacing = '0px'; } catch {}
    ctx.fillStyle = 'rgba(51,36,26,.96)'; ctx.font = `14px ${SANS}`;
    wrap(ctx, missionObjective(m), cx + 16, cy + 162, cw - 32, 19.5, 2);
    const stats = [[`${m.party.length}`, t('farmersChip')], [`${m.foes.length}`, t('pestsChip')], [`▲${m.floodStart}`, t('floodChip')]];
    stats.forEach(([v, l], j) => {
      if (j < 2) { chip(ctx, cx + 16 + j * 84, cy + 186, 76, l, v, INK); return; }
      // Flood chip filled blue with level pips — reads at a glance.
      const fx2 = cx + 16 + j * 84;
      ctx.fillStyle = '#1e6a9e';
      ctx.beginPath(); ctx.roundRect(fx2, cy + 186, 76, 34, 6); ctx.fill();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#cfeaff'; ctx.font = `700 9.5px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(spaced(l), fx2 + 38, cy + 199);
      ctx.fillStyle = '#fff'; ctx.font = `700 16px ${SANS}`;
      ctx.fillText(v, fx2 + 30, cy + 215);
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k < m.floodStart ? '#bfe8ff' : 'rgba(255,255,255,.3)';
        ctx.beginPath(); ctx.roundRect(fx2 + 44 + k * 7.5, cy + 207, 5.5, 7, 1.6); ctx.fill();
      }
      ctx.textAlign = 'left';
    });
    // PLAY / BOSS pill badge.
    const badgeLabel = m.boss ? t('boss') : t('play');
    ctx.font = `700 14px ${SANS}`;
    const bw2 = ctx.measureText(badgeLabel).width + 26;
    ctx.fillStyle = m.boss ? RED : '#2e6e34';
    ctx.beginPath(); ctx.roundRect(cx + cw - bw2 - 14, cy + 189, bw2, 28, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,208,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff6da'; ctx.textAlign = 'center';
    ctx.fillText(badgeLabel, cx + cw - bw2 / 2 - 14, cy + 208);
    ctx.textAlign = 'left';
    if (state.mission.id === m.id) {
      ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.roundRect(cx - 9, cy - 9, cw + 18, ch + 18, 15); ctx.stroke();
      ctx.font = `700 11.5px ${SANS}`;
      const cw3 = ctx.measureText(t('current')).width + 20;
      ctx.fillStyle = '#e0aa3e';
      ctx.beginPath(); ctx.roundRect(cx + cw - cw3 - 10, cy + 8, cw3, 21, 10); ctx.fill();
      ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#241806'; ctx.textAlign = 'center';
      ctx.fillText(t('current'), cx + cw - cw3 / 2 - 10, cy + 23);
      ctx.textAlign = 'left';
    }
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e3ac'; ctx.font = `13px ${SANS}`;
  ctx.fillText(t('campaignFoot'), 640, 752);
  ctx.textAlign = 'left';
}

// ----------------------------------------------------------------- menu

export function drawMenu(ctx, state) {
  drawTerraceScene(ctx, 1);
  // Vignette for legibility.
  const vg = ctx.createLinearGradient(0, 0, 1280, 0);
  vg.addColorStop(0, 'rgba(8,20,13,.72)');
  vg.addColorStop(.52, 'rgba(8,20,13,.30)');
  vg.addColorStop(1, 'rgba(8,20,13,.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1280, 800);

  // Title block, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD_L; ctx.font = `700 15px ${SANS}`;
  ctx.fillText(spaced(t('terraceTactics')), 64, 92);
  ctx.font = `700 80px ${SERIF}`;
  displayShadow(ctx); ctx.strokeStyle = 'rgba(40,26,8,.95)'; ctx.lineWidth = 9;
  ctx.strokeText('SAWAH', 60, 168);
  ctx.strokeText('TERAKHIR', 60, 244);
  const tg = ctx.createLinearGradient(0, 100, 0, 250);
  tg.addColorStop(0, '#fff3cf'); tg.addColorStop(.55, '#f0d488'); tg.addColorStop(1, '#c99a3e');
  ctx.fillStyle = tg;
  ctx.fillText('SAWAH', 60, 168);
  ctx.fillText('TERAKHIR', 60, 244);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(64, 268); ctx.lineTo(470, 268); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(64, 268, 4.4, 0, 7); ctx.arc(470, 268, 4.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2f6e4'; ctx.font = `italic 19px ${SERIF}`;
  wrap(ctx, t('menuIntro'),
    64, 300, 440, 26, 3);

  // Language menu: ID | EN toggle, top centre. Click or press L.
  drawLangToggle(ctx);

  // Menu buttons.
  const buttons = [
    [t('btnCampaign'), t('btnCampaignSub'), true],
    [t('btnMission1'), t('btnMission1Sub'), false],
    [t('btnPick'), t('btnPickSub'), false],
    [t('btnHow'), t('btnHowSub'), false],
  ];
  buttons.forEach(([label, sub, primary], i) => {
    const bx = 64, by = 392 + i * 76, bw = 430, bh = 62;
    const g = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (primary) { g.addColorStop(0, '#e8b64c'); g.addColorStop(1, '#a87818'); }
    else { g.addColorStop(0, 'rgba(252,246,226,.96)'); g.addColorStop(1, 'rgba(238,224,190,.96)'); }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = primary ? '#ffe678' : GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.stroke();
    ctx.fillStyle = primary ? '#241806' : INK;
    ctx.font = `700 21px ${SERIF}`;
    ctx.fillText(label, bx + 24, by + 30);
    ctx.fillStyle = primary ? 'rgba(60,40,8,.92)' : MUTED;
    ctx.font = `13.5px ${SANS}`;
    ctx.fillText(sub, bx + 24, by + 51);
    ctx.fillStyle = primary ? 'rgba(60,40,8,.8)' : '#8a5a1e';
    ctx.font = `700 20px ${SANS}`; ctx.textAlign = 'right';
    ctx.fillText('›', bx + bw - 20, by + 40);
    ctx.textAlign = 'left';
  });

  // Roster panel, right side.
  const rx = 764, rw = 452;
  panel(ctx, rx, 64, rw, 386, t('rosterTitle'));
  Object.entries(CLASSES).forEach(([cls, base], i) => {
    const cy = 128 + i * 53;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(217,180,91,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rx + 16, cy - 26); ctx.lineTo(rx + rw - 16, cy - 26); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(10,22,14,.8)';
    ctx.beginPath(); ctx.arc(rx + 44, cy, 23, 0, 7); ctx.fill();
    ctx.strokeStyle = base.color; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(rx + 44, cy, 21.4, 0, 7); ctx.clip();
    drawUnitAt(ctx, { side: 'player', cls, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp },
      rx + 44, cy + 14, .4);
    ctx.restore();
    ctx.fillStyle = INK; ctx.font = `700 17px ${SERIF}`;
    ctx.fillText(className(cls, base), rx + 80, cy - 4);
    ctx.fillStyle = MUTED; ctx.font = `12.3px ${SANS}`;
    ctx.fillText(fit(ctx, classBlurb(cls, base), rw - 96), rx + 80, cy + 15);
    ctx.fillStyle = '#8a5a1e'; ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'right';
    ctx.fillText(`${t('statHp')} ${base.hp} · ${t('statMove')} ${base.move} · ${t('statRange')} ${base.range}`, rx + rw - 16, cy - 4);
    ctx.textAlign = 'left';
  });

  panel(ctx, rx, 464, rw, 150, t('pestTitle'));
  Object.entries(ENEMIES).forEach(([kind, base], i) => {
    const cx = rx + 44 + (i % 4) * 108, cy = 524 + Math.floor(i / 4) * 58;
    ctx.fillStyle = 'rgba(10,22,14,.8)';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = base.boss ? RED : 'rgba(255,138,122,.75)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy - 8, 19.4, 0, 7); ctx.clip();
    drawUnitAt(ctx, { side: 'enemy', cls: kind, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp, boss: !!base.boss },
      cx, cy + 4, base.boss ? .38 : .36);
    ctx.restore();
    ctx.fillStyle = base.boss ? RED : INK; ctx.font = `700 11px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText(pestName(kind, base), cx, cy + 23);
    ctx.textAlign = 'left';
  });

  // Feature strip along the bottom.
  const feats = [
    ['6', t('featMissions'), '⚑'], ['12', t('featAbilities'), '✦'], ['8', t('featPests'), '♟'],
    ['3', t('featDiff'), '≋'], ['▲9', t('featTerraces'), '▲'], ['1', t('featBoss'), '★'],
  ];
  feats.forEach(([v, l, icon], i) => {
    const fx = 64 + i * 196;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 3;
    const fg = ctx.createLinearGradient(fx, 712, fx, 768);
    fg.addColorStop(0, 'rgba(62,44,24,.96)'); fg.addColorStop(.5, 'rgba(84,60,32,.96)'); fg.addColorStop(1, 'rgba(52,38,20,.96)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.roundRect(fx, 712, 182, 56, 9); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(fx, 712, 182, 56, 9); ctx.stroke();
    // Bamboo node ticks along the strip.
    ctx.strokeStyle = 'rgba(255,220,150,.4)'; ctx.lineWidth = 2;
    for (const nx of [fx + 46, fx + 136]) {
      ctx.beginPath(); ctx.moveTo(nx, 714); ctx.lineTo(nx, 766); ctx.stroke();
    }
    // Icon medallion.
    ctx.fillStyle = 'rgba(20,36,22,.92)';
    ctx.beginPath(); ctx.arc(fx + 30, 740, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = GOLD_L; ctx.font = `700 19px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText(icon, fx + 30, 747);
    ctx.fillStyle = '#fff3cf'; ctx.font = `700 25px ${SERIF}`; ctx.textAlign = 'left';
    ctx.fillText(v, fx + 58, 744);
    ctx.fillStyle = '#d9c9a0';
    let labelSize = 10;
    ctx.font = `700 ${labelSize}px ${SANS}`;
    while (ctx.measureText(spaced(l)).width > 116 && labelSize > 7.5) {
      labelSize -= .5; ctx.font = `700 ${labelSize}px ${SANS}`;
    }
    ctx.fillText(spaced(l), fx + 58, 761);
  });
  ctx.fillStyle = 'rgba(238,244,226,.85)'; ctx.font = `12.5px ${SANS}`;
  ctx.fillText(t('menuFoot'), 64, 702);
}

export const LANG_TOGGLE = { x: 524, y: 64, w: 214, h: 56 };
function drawLangToggle(ctx) {
  const { x, y, w, h } = LANG_TOGGLE;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(252,246,226,.97)'); g.addColorStop(1, 'rgba(238,224,190,.97)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = MUTED; ctx.font = `700 10.5px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText(spaced(t('bahasa') + ' / ' + t('language')), x + w / 2, y + 17);
  [['id', 'ID · Indonesia'], ['en', 'EN · English']].forEach(([code, label], i) => {
    const bx = x + 10 + i * 100, by = y + 24, bw = 94, bh = 24;
    const active = getLang() === code;
    ctx.fillStyle = active ? '#2e6e34' : 'rgba(255,252,240,.9)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill();
    ctx.strokeStyle = active ? '#ffe678' : 'rgba(122,90,52,.6)'; ctx.lineWidth = active ? 2 : 1.2; ctx.stroke();
    ctx.fillStyle = active ? '#fff6da' : INK;
    ctx.font = `700 12px ${SANS}`;
    ctx.fillText(label, bx + bw / 2, by + 16.5);
  });
  ctx.textAlign = 'left';
}

// Painted terrace backdrop: sunset sky, volcano, layered flooded shelves,
// a hut, palms and farmer silhouettes. Shared by menu and campaign.
export function drawTerraceScene(ctx, alpha = 1) {
  if (drawBackdropImage(ctx, alpha)) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, '#2c4a6e'); sky.addColorStop(.45, '#7a7a8e');
  sky.addColorStop(.75, '#e8a45e'); sky.addColorStop(1, '#f7c873');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 800);
  // Sun + glow.
  const sun = ctx.createRadialGradient(690, 252, 8, 690, 252, 190);
  sun.addColorStop(0, 'rgba(255,244,200,.98)');
  sun.addColorStop(.24, 'rgba(255,214,130,.85)');
  sun.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = sun; ctx.fillRect(470, 40, 440, 440);
  ctx.fillStyle = '#fff2c8';
  ctx.beginPath(); ctx.arc(690, 252, 40, 0, 7); ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,230,205,.5)';
  for (const [cx, cy, s] of [[240, 120, 1], [560, 84, .7], [860, 150, .85], [1140, 96, .6]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(cx + 44 * s, cy + 8 * s, 60 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(cx - 48 * s, cy + 9 * s, 54 * s, 12 * s, 0, 0, 7);
    ctx.fill();
  }
  // Volcano + ridges.
  ctx.fillStyle = '#4a5e72';
  ctx.beginPath();
  ctx.moveTo(120, 430); ctx.lineTo(430, 168); ctx.lineTo(500, 200); ctx.lineTo(760, 430);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,220,.85)';
  ctx.beginPath(); ctx.moveTo(402, 196); ctx.lineTo(430, 168); ctx.lineTo(500, 200); ctx.lineTo(462, 214); ctx.lineTo(430, 202); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(62,88,74,.9)';
  ctx.beginPath();
  ctx.moveTo(0, 452); ctx.quadraticCurveTo(300, 372, 640, 428);
  ctx.quadraticCurveTo(980, 478, 1280, 408); ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
  // Terrace shelves sweeping down, each with reflective water.
  const shelves = ['#8fbc5c', '#7da946', '#679638', '#527f2b', '#406a24', '#2f5520'];
  for (let i = 0; i < shelves.length; i++) {
    const top = 452 + i * 58;
    ctx.fillStyle = shelves[i];
    ctx.beginPath();
    ctx.moveTo(0, top + 26);
    ctx.bezierCurveTo(320, top - 22, 700, top + 40, 1280, top - 8);
    ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
    ctx.closePath(); ctx.fill();
    // Water band catching the sunset.
    ctx.fillStyle = `rgba(247,196,120,${.30 - i * .032})`;
    ctx.beginPath();
    ctx.moveTo(0, top + 26);
    ctx.bezierCurveTo(320, top - 22, 700, top + 40, 1280, top - 8);
    ctx.lineTo(1280, top + 12);
    ctx.bezierCurveTo(700, top + 60, 320, top - 2, 0, top + 46);
    ctx.closePath(); ctx.fill();
    // Bund edge line.
    ctx.strokeStyle = 'rgba(46,66,30,.85)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, top + 26);
    ctx.bezierCurveTo(320, top - 22, 700, top + 40, 1280, top - 8);
    ctx.stroke();
    // Rice sparkle rows.
    ctx.strokeStyle = 'rgba(220,245,190,.4)'; ctx.lineWidth = 1.6;
    for (let r = 0; r < 26; r++) {
      const rx2 = (r * 173 + i * 61) % 1260 + 10;
      const ry2 = top + 30 + ((r * 37 + i * 19) % 26);
      ctx.beginPath(); ctx.moveTo(rx2, ry2); ctx.lineTo(rx2 - 3, ry2 - 8);
      ctx.moveTo(rx2 + 4, ry2); ctx.lineTo(rx2 + 7, ry2 - 8); ctx.stroke();
    }
  }
  drawHut(ctx, 1086, 470, 1);
  drawPalm(ctx, 168, 560, 1.15);
  drawPalm(ctx, 1216, 620, 1.35);
  drawPalm(ctx, 64, 668, .9);
  ctx.restore();
}

function drawHut(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,30,18,.4)';
  ctx.beginPath(); ctx.ellipse(0, 64, 62, 10, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const lx of [-38, -14, 14, 38]) {
    ctx.beginPath(); ctx.moveTo(lx, 26); ctx.lineTo(lx, 62); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  const wg = ctx.createLinearGradient(-46, -6, 46, 30);
  wg.addColorStop(0, '#a87e52'); wg.addColorStop(1, '#75552f');
  ctx.fillStyle = wg; ctx.fillRect(-46, -6, 92, 34);
  ctx.strokeStyle = 'rgba(70,48,24,.8)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-46, -6 + i * 7); ctx.lineTo(46, -6 + i * 7); ctx.stroke(); }
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(-11, 2, 22, 26);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(20, 4, 15, 13);
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 1.6; ctx.strokeRect(20, 4, 15, 13);
  // Thatched roof.
  const rg = ctx.createLinearGradient(0, -58, 0, -4);
  rg.addColorStop(0, '#8a6a38'); rg.addColorStop(1, '#5e4622');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(-64, -4); ctx.lineTo(0, -58); ctx.lineTo(64, -4);
  ctx.quadraticCurveTo(0, 8, -64, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,22,.75)'; ctx.lineWidth = 1.5;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 4, -54 + Math.abs(i) * 3); ctx.lineTo(i * 14, -5); ctx.stroke();
  }
  ctx.restore();
}

function drawPalm(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 90); ctx.quadraticCurveTo(10, 30, 26, -34); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(70,54,34,.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const yy = 74 - i * 17, xx = 2 + i * 3.6;
    ctx.beginPath(); ctx.moveTo(xx - 5, yy); ctx.lineTo(xx + 6, yy - 3); ctx.stroke();
  }
  ctx.strokeStyle = '#2e6e34'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * .92 + i * (Math.PI * .84 / 7);
    const ex = 26 + Math.cos(a) * 74, ey = -34 + Math.sin(a) * 52 + 26;
    ctx.beginPath(); ctx.moveTo(26, -34);
    ctx.quadraticCurveTo(26 + Math.cos(a) * 46, -34 + Math.sin(a) * 44 - 12, ex, ey);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#6e522c';
  ctx.beginPath(); ctx.arc(20, -28, 6, 0, 7); ctx.arc(32, -27, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,13,.84)'; ctx.fillRect(0, 84, 1280, 716);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.over === 'win' ? '#ffe678' : RED;
  ctx.font = `700 68px ${SERIF}`;
  ctx.fillText(state.over === 'win' ? t('win') : state.over === 'drowned' ? t('drowned') : t('pestsWin'), 640, 380);
  ctx.font = `italic 22px ${SERIF}`; ctx.fillStyle = INK;
  ctx.fillText(state.over === 'win'
    ? t('winSub',{round:state.round})
    : t('loseSub'), 640, 430);
  ctx.textAlign = 'left';
}

function fit(ctx, text, maxW) {
  let s = String(text);
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s.trimEnd() + '…';
}

function wrap(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lh); lines++;
      if (lines >= maxLines) return;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lh);
}


// Cream ability hotbar along the bottom of the board, reference-style:
// numbered slots with the selected farmer's abilities and party portraits.
function drawHotbar(ctx, state) {
  const sel = state.selected;
  const x = 196, y = 740, w = 668, h = 54;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(252,246,226,.97)'); g.addColorStop(1, 'rgba(238,224,190,.97)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,244,.9)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 10, y + 2.2); ctx.lineTo(x + w - 10, y + 2.2); ctx.stroke();
  if (sel) drawSprite(ctx, sel.cls, x + 30, y + h - 3, 56);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK; ctx.font = `700 14.5px ${SERIF}`;
  ctx.fillText(sel ? unitName(sel) : 'SAWAH TERAKHIR', x + 58, y + 22);
  ctx.fillStyle = MUTED; ctx.font = `11.5px ${SANS}`; tabular(ctx);
  ctx.fillText(sel ? `HP ${sel.hp}/${sel.maxHp} · ▲${sel.move} · ◎${sel.range}` : t('clickFarmer'), x + 58, y + 40);
  const slots = sel ? sel.abilities : [];
  slots.forEach((id, i) => {
    const ab = ABILITIES[id], cd = sel.cooldowns[id] || 0;
    const sx = x + 196 + i * 178;
    ctx.fillStyle = cd ? 'rgba(190,180,160,.9)' : 'rgba(255,252,240,.95)';
    ctx.beginPath(); ctx.roundRect(sx, y + 6, 168, 42, 6); ctx.fill();
    ctx.strokeStyle = cd ? '#9a8a70' : '#8a5a1e'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#8a2a1e'; ctx.font = `700 12.5px ${SANS}`; tabular(ctx);
    ctx.fillText(String(i + 1), sx + 9, y + 21);
    ctx.fillStyle = INK; ctx.font = `700 12.5px ${SANS}`;
    ctx.fillText(abilityName(id, ab) + (cd ? ` (${cd})` : ''), sx + 26, y + 21);
    // Full description wrapped over two lines — never truncated.
    ctx.fillStyle = MUTED; ctx.font = `11px ${SANS}`;
    wrap(ctx, abilityText(id, ab), sx + 9, y + 34, 152, 12, 2);
  });
  // Flood clock chip at the right end.
  const next = state.diff.floodEvery - state.floodClock;
  ctx.fillStyle = '#1e6a9e'; ctx.font = `700 11.5px ${SANS}`; tabular(ctx); ctx.textAlign = 'right';
  ctx.fillText(t('floodLv',{n:state.floodLevel}), x + w - 12, y + 22);
  ctx.fillStyle = MUTED; ctx.font = `11px ${SANS}`;
  ctx.fillText(t('risesIn',{n:next}), x + w - 12, y + 40);
  ctx.textAlign = 'left';
}

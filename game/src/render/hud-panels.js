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
  g.addColorStop(0, opts.top || 'rgba(252,246,226,.97)');
  g.addColorStop(1, opts.bottom || 'rgba(240,226,192,.97)');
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
      ctx.fillStyle = opts.titleColor || '#8a5a1e';
      ctx.font = `700 13.5px ${SANS}`;
      try { ctx.letterSpacing = '1.35px'; } catch {}
      ctx.fillText(title.toUpperCase(), x + 14, y + 24);
      try { ctx.letterSpacing = '0px'; } catch {}
    }
    // Carved header ornament: double rule, centre diamond, grain ends —
    // a ukiran line under every panel head, not a plain divider.
    const oy = y + 32, oc = opts.ornament || 'rgba(122,90,52,.65)';
    // Display-name panels carry HP text under the title, so their
    // ornament is a flourish on the right, clear of the numbers.
    const oL = opts.display ? x + 226 : x + 14, oR = x + w - 14, oC = (oL + oR) / 2;
    ctx.strokeStyle = oc; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(oL, oy); ctx.lineTo(oC - 16, oy);
    ctx.moveTo(oC + 16, oy); ctx.lineTo(oR, oy);
    ctx.stroke();
    ctx.lineWidth = .8; ctx.globalAlpha = .55;
    ctx.beginPath();
    ctx.moveTo(oL, oy + 3); ctx.lineTo(oC - 16, oy + 3);
    ctx.moveTo(oC + 16, oy + 3); ctx.lineTo(oR, oy + 3);
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = oc;
    ctx.save(); ctx.translate(oC, oy + 1); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8); ctx.restore();
    for (const ex of opts.display ? [oR] : [x + 14, x + w - 14]) {
      ctx.save(); ctx.translate(ex, oy + 1); ctx.rotate(ex < oC ? -.6 : .6);
      ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 4.6, 0, 0, 7); ctx.fill(); ctx.restore();
    }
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
  if (state.campaign) { drawCampaign(ctx, state); return; }
  drawTurnRail(ctx, state);
  drawSidePanel(ctx, state);
  drawHotbar(ctx, state);
  if (state.over) drawEnd(ctx, state);
  if (!state.campaign && state.hoverRailUnit?.hp > 0) drawTurnTooltip(ctx, state);
}

// Hover tooltip for a turn-order portrait: name, HP and board position.
function drawTurnTooltip(ctx, state) {
  const u = state.hoverRailUnit;
  const order = turnOrder(state).slice(0, 9);
  const i = Math.max(0, order.indexOf(u));
  const cx = TURN_RAIL.cx0 + i * TURN_RAIL.step;
  const title = unitName(u);
  const sub = t('railPos', { hp: u.hp, max: u.maxHp, n: 9 - u.y, x: u.x + 1, y: u.y + 1 });
  ctx.font = `700 15px ${SERIF}`;
  const tw = Math.max(ctx.measureText(title).width, 150);
  ctx.font = `600 12.5px ${SANS}`;
  const w = Math.max(tw, ctx.measureText(sub).width) + 30;
  // Dedicated slot left of the rail, over the board's top-right corner:
  // the tooltip never covers the OBJECTIVE text below the rail.
  const x = 916 - w, y = 108;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + 52);
  g.addColorStop(0, 'rgba(28,42,30,.98)'); g.addColorStop(1, 'rgba(14,26,18,.98)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, 52, 9); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  const ay = Math.min(y + 40, Math.max(y + 12, TURN_RAIL.cy));
  ctx.moveTo(x + w, ay - 7); ctx.lineTo(x + w, ay + 7); ctx.lineTo(x + w + 9, ay);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3cf'; ctx.font = `700 15px ${SERIF}`;
  displayShadow(ctx); ctx.fillText(title, x + w / 2, y + 21); displayShadow(ctx, false);
  ctx.fillStyle = '#bfe8ff'; ctx.font = `600 12.5px ${SANS}`; tabular(ctx);
  ctx.fillText(sub, x + w / 2, y + 40);
  ctx.textAlign = 'left';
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

export const TURN_RAIL = { x: 930, y: 96, w: 314, h: 82, cx0: 960, cy: 141, step: 33.5, r: 19 };

function drawTurnRail(ctx, state) {
  const x = 930, w = 314;
  panel(ctx, x, 96, w, 82, t('turnOrder'));
  const order = turnOrder(state).slice(0, 9);
  order.forEach((u, i) => {
    const cx = x + 30 + i * 33.5, cy = 141;
    const hovered = state.hoverRailUnit === u;
    if (i === 0 || hovered) { // active / hovered: warm halo + gold ring
      const hg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28);
      hg.addColorStop(0, hovered ? 'rgba(140,220,255,.6)' : 'rgba(255,214,100,.55)');
      hg.addColorStop(1, 'rgba(255,214,100,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(cx, cy, 28, 0, 7); ctx.fill();
    }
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
    if (i === 0 || hovered) {
      const pulse = .5 + .5 * Math.sin(performance.now() / 320);
      ctx.save();
      ctx.shadowColor = hovered ? 'rgba(110,205,255,1)' : 'rgba(255,205,80,.95)';
      ctx.shadowBlur = hovered ? 16 + pulse * 10 : 9 + pulse * 7;
      ctx.strokeStyle = hovered ? '#aee6ff' : '#ffd76a';
      ctx.lineWidth = hovered ? 4.6 : 3.2;
      ctx.beginPath(); ctx.arc(cx, cy, 18.5, 0, 7); ctx.stroke();
      ctx.restore();
      if (hovered) { // bright inner ring + corner ticks: unmissable focus
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 15.8, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#aee6ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (const a of [-2.35, -0.79, 0.79, 2.35]) {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 22.5, cy + Math.sin(a) * 22.5);
          ctx.lineTo(cx + Math.cos(a) * 26.5, cy + Math.sin(a) * 26.5);
          ctx.stroke();
        }
        ctx.lineCap = 'butt';
      }
      ctx.strokeStyle = 'rgba(255,246,218,.95)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, 21.5, -2.4, -0.7); ctx.stroke();
      // No marker above the portrait: it would cover the panel title.
    }
    // Speed number in a big dark-and-gold badge, readable at a glance.
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
    const bgd = ctx.createLinearGradient(cx, cy + 13, cx, cy + 32);
    bgd.addColorStop(0, '#3d2c16'); bgd.addColorStop(1, '#1c130a');
    ctx.fillStyle = bgd;
    ctx.beginPath(); ctx.roundRect(cx - 13.5, cy + 13, 27, 19, 8); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cx - 13.5, cy + 13, 27, 19, 8); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = `700 14px ${SANS}`; tabular(ctx); ctx.textAlign = 'center';
    ctx.fillText(String(u.spd), cx, cy + 27.5);
  });
  ctx.textAlign = 'left';
}

function drawSidePanel(ctx, state) {
  const x = 930, w = 314;
  panel(ctx, x, 182, w, 116, t('objective'));
  ctx.fillStyle = INK; ctx.font = `14.5px ${SANS}`;
  wrap(ctx, missionObjective(state.mission), x + 14, 229, w - 28, 19.5, 2);
  const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0).length;
  const farmers = state.units.filter(u => u.side === 'player' && u.hp > 0).length;
  // Breathing room: counts on one row, danger legend on its own row
  // with a real red-hatch swatch — never one cramped line.
  ctx.strokeStyle = 'rgba(122,90,52,.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 14, 256); ctx.lineTo(x + w - 14, 256); ctx.stroke();
  ctx.font = `700 13.5px ${SANS}`; tabular(ctx);
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(x + 19, 269.5, 4, 0, 7); ctx.fill();
  ctx.fillText(t('pestsLeft',{n:foes}), x + 29, 274);
  ctx.fillStyle = '#2e6e34'; ctx.textAlign = 'right';
  ctx.fillText(t('farmers',{n:farmers}), x + w - 14, 274);
  ctx.textAlign = 'left';
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 14, 281, 26, 12, 3); ctx.clip();
  ctx.fillStyle = 'rgba(220,52,40,.16)'; ctx.fillRect(x + 14, 281, 26, 12);
  ctx.strokeStyle = 'rgba(220,52,40,.85)'; ctx.lineWidth = 2;
  for (let d = -12; d < 30; d += 7) {
    ctx.beginPath(); ctx.moveTo(x + 14 + d, 294); ctx.lineTo(x + 14 + d + 13, 280); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(176,48,36,.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 14, 281, 26, 12, 3); ctx.stroke();
  ctx.fillStyle = MUTED; ctx.font = `12.5px ${SANS}`;
  ctx.fillText(t('danger'), x + 47, 291);

  const sel = state.selected;
  panel(ctx, x, 306, w, 194, sel ? unitName(sel) : t('selectFarmer'), { display: !!sel });
  if (sel) {
    // Portrait medallion with the real sprite.
    const pg = ctx.createRadialGradient(x + 46, 359, 6, x + 46, 365, 36);
    pg.addColorStop(0, shade(sel.color, 46)); pg.addColorStop(1, shade(sel.color, -58));
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(x + 46, 365, 32, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 46, 365, 30.4, 0, 7); ctx.clip();
    drawUnitAt(ctx, { ...sel, hp: sel.maxHp, acted: false }, x + 46, 381, .52);
    ctx.restore();
    // HP bar beside portrait.
    ctx.fillStyle = INK; ctx.font = `700 17px ${SANS}`; tabular(ctx);
    ctx.fillText(`HP ${sel.hp} / ${sel.maxHp}`, x + 92, 347);
    const frac = Math.max(0, sel.hp / sel.maxHp);
    ctx.fillStyle = 'rgba(60,44,26,.85)';
    ctx.beginPath(); ctx.roundRect(x + 92, 355, 196, 12, 5); ctx.fill();
    const hg = ctx.createLinearGradient(x + 92, 0, x + 288, 0);
    hg.addColorStop(0, frac > .35 ? '#5ec94e' : '#d63a2a');
    hg.addColorStop(1, frac > .35 ? '#a5e86a' : '#ff8a5a');
    ctx.fillStyle = hg;
    if (frac > 0) { ctx.beginPath(); ctx.roundRect(x + 93, 356, 194 * frac, 10, 4); ctx.fill(); }
    ctx.fillStyle = MUTED; ctx.font = `italic 12px ${SERIF}`;
    wrap(ctx, CLASSES[sel.cls] ? classBlurb(sel.cls, CLASSES[sel.cls]) : '', x + 92, 379, w - 106, 12.5, 2);
    // Stat chips.
    const chips = [[t('move'), sel.move], [t('range'), sel.range], [t('atk'), sel.atk], [t('def'), sel.def], [t('spd'), sel.spd]];
    chips.forEach(([label, value], i) => chip(ctx, x + 14 + i * 58.6, 394, 53, label, value));
    // Ability cards.
    sel.abilities.forEach((id, i) => {
      const ab = ABILITIES[id], cd = sel.cooldowns[id] || 0;
      const by = 434 + i * 34;
      const ag = ctx.createLinearGradient(x + 14, by, x + 14, by + 29);
      if (cd) { ag.addColorStop(0, 'rgba(64,74,64,.9)'); ag.addColorStop(1, 'rgba(44,54,44,.9)'); }
      else { ag.addColorStop(0, 'rgba(74,116,58,.97)'); ag.addColorStop(1, 'rgba(48,84,40,.97)'); }
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.roundRect(x + 14, by, w - 28, 31, 6); ctx.fill();
      ctx.strokeStyle = cd ? 'rgba(160,170,160,.5)' : GOLD; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = cd ? '#9aa89a' : '#1c2a18';
      ctx.beginPath(); ctx.roundRect(x + 20, by + 4.5, 19, 19, 4); ctx.fill();
      ctx.fillStyle = cd ? '#e8eee8' : GOLD_L;
      ctx.font = `700 13px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x + 29.5, by + 18.9);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff6da'; ctx.font = `700 13.5px ${SANS}`;
      ctx.fillText(abilityName(id, ab) + (cd ? `  ·  ${t('cooldown',{n:cd})}` : ''), x + 46, by + 12.8);
      ctx.fillStyle = 'rgba(238,244,226,.94)'; ctx.font = `11.5px ${SANS}`;
      wrap(ctx, abilityText(id, ab), x + 46, by + 24.6, w - 66, 13, 1);
    });
  } else {
    ctx.fillStyle = MUTED; ctx.font = `14.5px ${SANS}`;
    wrap(ctx, t('howto'),
      x + 14, 354, w - 28, 20, 6);
  }

  if (sel && state.forecastTarget && state.forecastTarget.hp > 0) {
    drawForecast(ctx, state, sel, x, w);
  } else {
    panel(ctx, x, 510, w, 144, t('fieldLog'));
    ctx.font = `13.5px ${SANS}`;
    state.log.slice(0, 6).forEach((line, i) => {
      ctx.fillStyle = GOLD; ctx.fillText('▸', x + 14, 558 + i * 18);
      ctx.fillStyle = INK;
      ctx.fillText(fit(ctx, line, w - 46), x + 30, 558 + i * 18);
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
  // Key hint: bigger type on its own dark pill, two tidy lines.
  const keyParts = t('keys').split(' · ');
  const keyLines = [keyParts.slice(0, 3).join('  ·  '), keyParts.slice(3).join('  ·  ')];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  const kg = ctx.createLinearGradient(x, 726, x, 772);
  kg.addColorStop(0, 'rgba(38,30,18,.94)'); kg.addColorStop(1, 'rgba(22,17,10,.94)');
  ctx.fillStyle = kg;
  ctx.beginPath(); ctx.roundRect(x, 726, w, 46, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e8c96e'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(x, 726, w, 46, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 12, 728.4); ctx.lineTo(x + w - 12, 728.4); ctx.stroke();
  ctx.font = `700 14.5px ${SANS}`; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 3.4;
  ctx.strokeText(keyLines[0], x + w / 2, 746);
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(keyLines[0], x + w / 2, 746);
  ctx.strokeText(keyLines[1], x + w / 2, 765);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(keyLines[1], x + w / 2, 765);
  ctx.textAlign = 'left';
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

// Signature illustration medallion per mission, big in the card corner:
// rice sheaf, cracked sluice gate, then the pest that defines each fight.
function drawMissionIcon(ctx, m, cx, cy) {
  const kinds = { 3: 'keong', 4: 'babi', 5: 'gagak', 6: 'bandar' };
  const R = 37;
  // Accent halo behind the medallion so it pops off the card.
  const halo = ctx.createRadialGradient(cx, cy, 6, cx, cy, R + 18);
  halo.addColorStop(0, m.boss ? 'rgba(255,92,40,.55)' : 'rgba(255,240,190,.5)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, R + 18, 0, 7); ctx.fill();
  ctx.save();
  ctx.shadowColor = m.boss ? 'rgba(255,70,30,.8)' : 'rgba(0,0,0,.5)';
  ctx.shadowBlur = m.boss ? 20 : 10; ctx.shadowOffsetY = 3;
  const g = ctx.createRadialGradient(cx - 9, cy - 12, 5, cx, cy, R);
  const stops = { 1: ['#7fae3e', '#33551e'], 2: ['#3d8fc4', '#173f5e'], 3: ['#e8b93e', '#8a5f10'],
    4: ['#a86a42', '#54341e'], 5: ['#5a5a86', '#26263e'], 6: ['#a02818', '#380b06'] }[m.id];
  g.addColorStop(0, stops[0]); g.addColorStop(1, stops[1]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = m.boss ? '#ffcf5a' : GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,168,.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, R - 4.5, 0, 7); ctx.stroke();
  const kind = kinds[m.id];
  if (kind) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, 7); ctx.clip();
    drawSprite(ctx, kind, cx, cy + R - 3, R * 2 - 2);
    ctx.restore();
  } else if (m.id === 1) {
    // Golden rice sheaf: fanned stalks heavy with grain.
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, 7); ctx.clip();
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const lean = i * 7.5, topY = cy - 26 + Math.abs(i) * 3.4;
      ctx.strokeStyle = i % 2 ? '#c9a24d' : '#a87e34'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + i * 2.2, cy + 30);
      ctx.quadraticCurveTo(cx + lean * .5, cy + 2, cx + lean, topY + 12);
      ctx.stroke();
      ctx.fillStyle = '#f2d06e';
      for (let j = 0; j < 5; j++) {
        const gy = topY + j * 6.4, gx = cx + lean + (j % 2 ? 4.6 : -4.6) * (1 - j * .1);
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(j % 2 ? .65 : -.65);
        ctx.beginPath(); ctx.ellipse(0, 0, 3.1, 6.2, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(140,100,30,.75)'; ctx.lineWidth = .9; ctx.stroke();
        ctx.restore();
      }
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#8a3a24';
    ctx.beginPath(); ctx.roundRect(cx - 11, cy + 17, 22, 8, 3); ctx.fill();
    ctx.strokeStyle = '#f2d06e'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  } else {
    // Cracked sluice gate: posts, split planks, wheel, water bursting out.
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, 7); ctx.clip();
    ctx.fillStyle = 'rgba(90,180,235,.9)';
    ctx.fillRect(cx - 20, cy + 14, 40, 24);
    ctx.strokeStyle = 'rgba(230,248,255,.95)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const [sx, sy, ex, ey] of [[-14, 16, -20, 26], [0, 15, -2, 28], [13, 16, 19, 25]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx, cy + sy);
      ctx.quadraticCurveTo(cx + sx * 1.2, cy + sy + 6, cx + ex, cy + ey); ctx.stroke();
    }
    ctx.fillStyle = '#a87e48';
    ctx.fillRect(cx - 24, cy - 16, 8, 44); ctx.fillRect(cx + 16, cy - 16, 8, 44);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 ? '#96703f' : '#b08a52';
      ctx.fillRect(cx - 16, cy - 11 + i * 10, 32, 8.6);
      ctx.strokeStyle = 'rgba(48,32,16,.8)'; ctx.lineWidth = 1.1;
      ctx.strokeRect(cx - 16, cy - 11 + i * 10, 32, 8.6);
    }
    // The crack splitting the planks, leaking light-blue water.
    ctx.strokeStyle = '#241806'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy - 14); ctx.lineTo(cx - 3, cy - 3); ctx.lineTo(cx + 4, cy + 6); ctx.lineTo(cx - 2, cy + 17);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,220,255,.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 5.5, cy - 13); ctx.lineTo(cx - .5, cy - 3); ctx.lineTo(cx + 6.5, cy + 6);
    ctx.stroke();
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 23, 7.5, 0, 7); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 7.5, cy - 23); ctx.lineTo(cx + 7.5, cy - 23);
    ctx.moveTo(cx, cy - 30.5); ctx.lineTo(cx, cy - 15.5); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
  }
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

  // Each mission card wears its own saturated tint — green paddy, sluice
  // blue, snail gold, boar earth, crow dusk, and the boss in dark ember.
  const ACCENTS = [
    { accent:'#3f7a34', top:'#eef6c4', bottom:'#b3d473', ink:'#2c3d16', pattern:'weave',
      strip:['#a8d45e','#97c24e','#84ae40','#6f9a32','#5c8628'] },
    { accent:'#1e6a9e', top:'#dcf1fb', bottom:'#8fc2e2', ink:'#17384e', pattern:'waves',
      strip:['#7fc4a8','#63b294','#4b9c86','#3a8ab0','#2c74a8'] },
    { accent:'#a8760a', top:'#fdf0bc', bottom:'#eec95e', ink:'#4a3408', pattern:'dots',
      strip:['#d8c95e','#c4b84a','#a8a83e','#8a9a34','#6e862c'] },
    { accent:'#8a4a2a', top:'#f7e3c8', bottom:'#da9c66', ink:'#472612', pattern:'diagonal',
      strip:['#c2a468','#ab8a52','#947040','#7c5a32','#644626'] },
    { accent:'#44446e', top:'#e4e2f4', bottom:'#a29cc8', ink:'#26263e', pattern:'feathers',
      strip:['#8a8ab0','#74749e','#5e5e8a','#4c4c76','#3c3c62'] },
    { accent:'#ff7a3c', top:'#57150d', bottom:'#1e0505', ink:'#ffe3c8', pattern:'boss',
      strip:['#6e2a1c','#5c2014','#4a180e','#381008','#2a0a05'] }];
  MISSIONS.forEach((m, i) => {
    const A = ACCENTS[i], accent = A.accent, pattern = A.pattern;
    const cx = 56 + (i % 3) * 404, cy = 212 + Math.floor(i / 3) * 252, cw = 364, ch = 228;
    const hovered = state.hoverMission === i;
    ctx.save();
    if (hovered) ctx.translate(0, -2); // hover lift
    // Carved wood frame behind the tinted card.
    ctx.save();
    ctx.shadowColor = m.boss ? 'rgba(200,40,16,.65)' : 'rgba(0,0,0,.6)';
    ctx.shadowBlur = m.boss ? 26 : 14; ctx.shadowOffsetY = 5;
    const wg2 = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    if (m.boss) { wg2.addColorStop(0,'#8e2012'); wg2.addColorStop(.5,'#4e0f0a'); wg2.addColorStop(1,'#240604'); }
    else { wg2.addColorStop(0, accent); wg2.addColorStop(.5, '#5e4426'); wg2.addColorStop(1, '#453118'); }
    ctx.fillStyle = wg2;
    ctx.beginPath(); ctx.roundRect(cx - 5, cy - 5, cw + 10, ch + 10, 13); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,150,.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(cx - 5, cy - 5, cw + 10, ch + 10, 13); ctx.stroke();
    panel(ctx, cx, cy, cw, ch, t('missionN',{id:m.id}) + (m.boss ? t('bossFinale') : ''), {
      top: A.top, bottom: A.bottom,
      titleColor: m.boss ? '#ffb98a' : undefined,
      ornament: m.boss ? 'rgba(255,170,90,.75)' : undefined,
    });
    // Accent stripe + per-mission pattern, woven into the tint.
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx+2,cy+2,cw-4,ch-4,9); ctx.clip();
    ctx.fillStyle = accent; ctx.fillRect(cx, cy, cw, 7);
    ctx.fillStyle = 'rgba(255,240,200,.75)'; ctx.fillRect(cx, cy+7, cw, 1.6);
    if (m.boss) {
      // Ember glow rising from the card floor + drifting sparks: the
      // final boss card smoulders, it does not just wear a gold border.
      const eg = ctx.createRadialGradient(cx + cw * .72, cy + ch + 30, 10, cx + cw * .72, cy + ch + 30, 300);
      eg.addColorStop(0, 'rgba(255,96,32,.55)');
      eg.addColorStop(.55, 'rgba(200,44,16,.22)');
      eg.addColorStop(1, 'rgba(200,44,16,0)');
      ctx.fillStyle = eg; ctx.fillRect(cx, cy, cw, ch);
      for (let k = 0; k < 46; k++) {
        const ex = cx + ((k * 97 + 31) % cw), ey = cy + ch - ((k * 61 + 17) % (ch - 30));
        if (ex < cx + 258 && ey > cy + 130 && ey < cy + 192 && k % 6) continue; // keep text clean
        const er = .9 + (k % 4) * .55;
        ctx.save();
        ctx.shadowColor = 'rgba(255,120,40,.95)'; ctx.shadowBlur = 7;
        ctx.fillStyle = k % 3 ? 'rgba(255,166,66,.9)' : 'rgba(255,214,120,.95)';
        ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.strokeStyle = accent; ctx.globalAlpha = .15; ctx.lineWidth = 3;
      if (pattern==='waves') for(let yy=cy+48;yy<cy+ch;yy+=22){ctx.beginPath();for(let xx=cx;xx<=cx+cw;xx+=16)ctx.lineTo(xx,yy+Math.sin(xx/18)*4);ctx.stroke();}
      else if (pattern==='dots') { ctx.fillStyle=accent; for(let yy=cy+52;yy<cy+ch;yy+=24)for(let xx=cx+18;xx<cx+cw;xx+=28){ctx.beginPath();ctx.arc(xx,yy,3.2,0,7);ctx.fill();} }
      else if (pattern==='feathers') for(let d=-ch;d<cw;d+=30){ctx.beginPath();ctx.moveTo(cx+d,cy+ch);ctx.quadraticCurveTo(cx+d+40,cy+ch/2,cx+d+18,cy+40);ctx.stroke();}
      else for(let d=-ch;d<cw+ch;d+=26){ctx.beginPath();ctx.moveTo(cx+d,cy+ch);ctx.lineTo(cx+d+ch,cy+40);ctx.stroke();}
      ctx.globalAlpha = 1;
    }
    if (m.boss) {
      // Cracked dam across the card floor: stone blocks, a jagged
      // crack leaking blue water, jets bursting through — the finale
      // is a dam about to break, not a plain red card.
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx+2,cy+2,cw-4,ch-4,9); ctx.clip();
      const damY = cy + ch - 40;
      for (let bx = cx; bx < cx + cw; bx += 46) {
        const bg2 = ctx.createLinearGradient(bx, damY, bx, cy + ch);
        bg2.addColorStop(0, '#5a4636'); bg2.addColorStop(1, '#2e2018');
        ctx.fillStyle = bg2; ctx.fillRect(bx + 1.5, damY, 43, 40);
        ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + 1.5, damY, 43, 40);
        ctx.fillStyle = 'rgba(255,220,180,.16)'; ctx.fillRect(bx + 1.5, damY, 43, 3);
      }
      ctx.fillStyle = 'rgba(120,200,250,.5)'; ctx.fillRect(cx, damY - 4, cw, 4);
      // Jagged crack splitting the dam, glowing water inside.
      const crack = [[cx+cw*.58,damY-2],[cx+cw*.55,damY+8],[cx+cw*.60,damY+15],[cx+cw*.56,cy+ch]];
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#120806'; ctx.lineWidth = 5;
      ctx.beginPath(); crack.forEach(([x,y],j)=> j?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
      ctx.save(); ctx.shadowColor='rgba(110,205,255,.95)'; ctx.shadowBlur=9;
      ctx.strokeStyle = '#aee2ff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); crack.forEach(([x,y],j)=> j?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
      ctx.restore();
      // Water jets bursting out of the crack.
      ctx.strokeStyle = 'rgba(190,232,255,.9)'; ctx.lineWidth = 2.6;
      for (const [dx,dy] of [[-26,-16],[-8,-24],[14,-20],[30,-10]]) {
        ctx.beginPath();
        ctx.moveTo(cx + cw * .57, damY + 12);
        ctx.quadraticCurveTo(cx + cw * .57 + dx * .6, damY + dy, cx + cw * .57 + dx, damY + dy + 16);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(220,246,255,.9)';
      for (let k = 0; k < 14; k++) {
        ctx.beginPath();
        ctx.arc(cx + cw * .57 + ((k * 37) % 61) - 30, damY - 4 - ((k * 23) % 20), 1.6, 0, 7);
        ctx.fill();
      }
      // Crack veins creeping down from the top-right corner.
      ctx.strokeStyle = 'rgba(20,8,4,.85)'; ctx.lineWidth = 2.4;
      for (const pts of [[[cx+cw-4,cy+30],[cx+cw-38,cy+52],[cx+cw-30,cy+84],[cx+cw-58,cy+104]],
                         [[cx+cw-38,cy+52],[cx+cw-72,cy+66],[cx+cw-96,cy+58]]]) {
        ctx.beginPath(); pts.forEach(([x,y],j)=> j?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(140,215,255,.75)'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx+cw-4,cy+30); ctx.lineTo(cx+cw-38,cy+52); ctx.lineTo(cx+cw-30,cy+84);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (m.boss) {
      ctx.save(); ctx.shadowColor='rgba(255,80,36,.95)'; ctx.shadowBlur=22;
      ctx.strokeStyle='#ffcf5a'; ctx.lineWidth=3.4; ctx.beginPath(); ctx.roundRect(cx-7,cy-7,cw+14,ch+14,15); ctx.stroke(); ctx.restore();
      ctx.strokeStyle='rgba(255,122,60,.8)'; ctx.lineWidth=2; ctx.beginPath(); ctx.roundRect(cx+3,cy+3,cw-6,ch-6,8); ctx.stroke();
    }
    // Mini terrace strip art, banded in the mission's own palette.
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 42, cw - 28, 48, 6); ctx.clip();
    for (let band = 0; band < 5; band++) {
      const by = cy + 42 + band * 9.6;
      ctx.fillStyle = A.strip[band];
      ctx.fillRect(cx + 14, by, cw - 28, 9.6);
      ctx.fillStyle = band >= 4 - m.floodStart
        ? (m.boss ? 'rgba(255,110,40,.55)' : 'rgba(52,140,210,.72)')
        : 'rgba(190,230,255,.20)';
      ctx.fillRect(cx + 14, by + 4.4, cw - 28, 5.2);
      ctx.fillStyle = m.boss ? '#2a0f08' : '#6e522c';
      ctx.fillRect(cx + 14, by + 8.2, cw - 28, 1.6);
    }
    // Party + pest sprites on the strip, clear of the big corner icon.
    const pStep = m.party.length > 4 ? 29 : 36;
    const stripUnits = [];
    m.party.forEach((cls, j) => {
      const base = CLASSES[cls];
      const ux = cx + (m.party.length > 4 ? 32 : 34) + j * pStep;
      drawUnitAt(ctx, { side: 'player', cls, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp },
        ux, cy + 74, .28, { hideHp: true });
      stripUnits.push({ x: ux, hp: base.hp, side: 'player' });
    });
    m.foes.slice(0, 3).forEach(([kind], j) => {
      const base = ENEMIES[kind];
      const ux = cx + cw - 116 - j * 34;
      drawUnitAt(ctx, { side: 'enemy', cls: kind, name: base.name, glyph: base.glyph, color: base.color, hp: base.hp, maxHp: base.hp, boss: !!base.boss },
        ux, cy + 74, kind === 'bandar' ? .34 : .28, { hideHp: true });
      stripUnits.push({ x: ux, hp: base.hp, side: 'enemy' });
    });
    ctx.restore();
    ctx.strokeStyle = m.boss ? 'rgba(255,150,80,.65)' : 'rgba(217,180,91,.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(cx + 14, cy + 42, cw - 28, 48, 6); ctx.stroke();
    drawMissionIcon(ctx, m, cx + cw - 46, cy + 70);
    if (hovered) {
      // Hover only: clean HP bars under portraits (no tiny numbers)
      // plus one readable summary pill floating above the card.
      for (const su of stripUnits) {
        ctx.fillStyle = 'rgba(8,16,10,.88)';
        ctx.beginPath(); ctx.roundRect(su.x - 14, cy + 83, 28, 6, 3); ctx.fill();
        ctx.fillStyle = su.side === 'player' ? '#7ed957' : '#ff7a5c';
        ctx.beginPath(); ctx.roundRect(su.x - 12.5, cy + 84.5, 25, 3, 1.5); ctx.fill();
      }
      const pHp = m.party.reduce((a, c) => a + CLASSES[c].hp, 0);
      const fHp = m.foes.reduce((a, [k]) => a + ENEMIES[k].hp, 0);
      const label = t('partyHp', { a: pHp, b: pHp, c: fHp, d: fHp });
      ctx.font = `700 12.5px ${SANS}`; tabular(ctx);
      const lw = ctx.measureText(label).width + 26;
      // Smart flip: top-row cards show it above, bottom-row cards flip
      // it below — never over the stats of the card row above.
      const tipY = Math.floor(i / 3) === 0 ? cy - 36 : cy + ch + 12;
      const tipX = Math.min(1280 - lw - 8, Math.max(8, cx + cw / 2 - lw / 2));
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
      ctx.fillStyle = m.boss ? 'rgba(46,10,6,.96)' : 'rgba(18,34,20,.96)';
      ctx.beginPath(); ctx.roundRect(tipX, tipY, lw, 22, 11); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(tipX, tipY, lw, 22, 11); ctx.stroke();
      ctx.fillStyle = '#fff6da'; ctx.textAlign = 'center';
      ctx.fillText(label, tipX + lw / 2, tipY + 15);
      ctx.textAlign = 'left';
    }

    ctx.textAlign = 'left';
    ctx.font = `700 32px ${SERIF}`;
    try { ctx.letterSpacing = '0.56px'; } catch {}
    ctx.fillStyle = m.boss ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.55)';
    ctx.fillText(missionName(m), cx + 16, cy + 128.5);
    if (m.boss) { ctx.save(); ctx.shadowColor = 'rgba(255,80,30,.9)'; ctx.shadowBlur = 14; }
    else displayShadow(ctx);
    ctx.strokeStyle = m.boss ? 'rgba(60,10,4,.95)' : 'rgba(255,248,225,.85)'; ctx.lineWidth = 2.8;
    ctx.strokeText(missionName(m), cx + 16, cy + 127);
    ctx.fillStyle = m.boss ? '#ffd9a8' : A.ink;
    ctx.fillText(missionName(m), cx + 16, cy + 127);
    if (m.boss) ctx.restore(); else displayShadow(ctx, false);
    try { ctx.letterSpacing = '1.25px'; } catch {}
    ctx.fillStyle = accent; ctx.font = `700 13px ${SANS}`;
    ctx.fillText(missionSub(m).toUpperCase(), cx + 17, cy + 148);
    try { ctx.letterSpacing = '0px'; } catch {}
    // Description: semibold, generous 1.5 line-height, soft shadow so
    // it never reads thin or cramped against the card floor.
    ctx.save();
    ctx.shadowColor = m.boss ? 'rgba(0,0,0,.8)' : 'rgba(255,255,244,.65)';
    ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
    ctx.fillStyle = A.ink; ctx.font = `600 13.5px ${SANS}`;
    wrap(ctx, missionObjective(m), cx + 16, cy + 165, cw - 34, 20.5, 2);
    ctx.restore();
    const stats = [[`${m.party.length}`, t('farmersChip')], [`${m.foes.length}`, t('pestsChip')], [`▲${m.floodStart}`, t('floodChip')]];
    stats.forEach(([v, l], j) => {
      if (j < 2) { chip(ctx, cx + 16 + j * 72, cy + 189, 64, l, v, INK); return; }
      // Wide flood chip: bold level number + four spaced segments.
      const fx2 = cx + 160;
      const fg = ctx.createLinearGradient(fx2, cy + 189, fx2, cy + 223);
      fg.addColorStop(0, '#2c7ab8'); fg.addColorStop(1, '#144a75');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.roundRect(fx2, cy + 189, 104, 34, 6); ctx.fill();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#d8f1ff'; ctx.font = `700 9.5px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(spaced(l), fx2 + 52, cy + 201);
      ctx.fillStyle = '#fff'; ctx.font = `700 17px ${SANS}`; tabular(ctx);
      ctx.fillText(v, fx2 + 19, cy + 219);
      for (let k = 0; k < 4; k++) {
        const sx = fx2 + 38 + k * 16.5;
        ctx.fillStyle = k < m.floodStart ? '#bfe8ff' : 'rgba(255,255,255,.22)';
        ctx.beginPath(); ctx.roundRect(sx, cy + 208, 12, 10, 3); ctx.fill();
        ctx.strokeStyle = k < m.floodStart ? '#eaf7ff' : 'rgba(190,225,250,.55)';
        ctx.lineWidth = 1; ctx.stroke();
        if (k < m.floodStart) {
          ctx.fillStyle = 'rgba(255,255,255,.85)';
          ctx.fillRect(sx + 2, cy + 209.6, 8, 2);
        }
      }
      ctx.textAlign = 'left';
    });
    // PLAY / BOSS pill badge.
    const badgeLabel = m.boss ? t('boss') : t('play');
    ctx.font = `700 14px ${SANS}`;
    const bw2 = ctx.measureText(badgeLabel).width + 26;
    const pillHover = state.hoverPlayMission === i;
    ctx.save();
    if (pillHover) { ctx.translate(0, -2); ctx.shadowColor = m.boss ? 'rgba(255,90,50,.95)' : 'rgba(120,230,140,.95)'; ctx.shadowBlur = 16; }
    ctx.fillStyle = pillHover ? (m.boss ? '#d63a2a' : '#3a8a42') : (m.boss ? RED : '#2e6e34');
    ctx.beginPath(); ctx.roundRect(cx + cw - bw2 - 14, cy + 192, bw2, 28, 14); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = pillHover ? '#ffe678' : 'rgba(255,243,208,.9)'; ctx.lineWidth = pillHover ? 2.2 : 1.4;
    ctx.beginPath(); ctx.roundRect(cx + cw - bw2 - 14, cy + 192 + (pillHover ? -2 : 0), bw2, 28, 14); ctx.stroke();
    ctx.fillStyle = '#fff6da'; ctx.textAlign = 'center';
    ctx.fillText(badgeLabel, cx + cw - bw2 / 2 - 14, cy + 211 + (pillHover ? -2 : 0));
    ctx.textAlign = 'left';
    if (m.boss) {
      // Distinctive boss-finale badge: dam-breach warning seal.
      const damLabel = t('damBadge');
      ctx.font = `700 11.5px ${SANS}`;
      const dw = ctx.measureText(damLabel).width + 22;
      const dx2 = cx + cw - dw - 14, dy2 = cy + 128;
      ctx.save();
      ctx.shadowColor = 'rgba(80,180,255,.8)'; ctx.shadowBlur = 12;
      const dg = ctx.createLinearGradient(dx2, dy2, dx2, dy2 + 22);
      dg.addColorStop(0, '#144a75'); dg.addColorStop(1, '#0a2c48');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.roundRect(dx2, dy2, dw, 22, 11); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(dx2, dy2, dw, 22, 11); ctx.stroke();
      ctx.fillStyle = '#eaf7ff'; ctx.textAlign = 'center';
      ctx.fillText(damLabel, dx2 + dw / 2, dy2 + 15);
      ctx.textAlign = 'left';
    }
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
    if (hovered) {
      ctx.save();
      ctx.shadowColor = m.boss ? 'rgba(255,90,50,1)' : 'rgba(255,214,100,1)';
      ctx.shadowBlur = 30;
      ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.roundRect(cx - 8, cy - 8, cw + 16, ch + 16, 15); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(cx - 13, cy - 13, cw + 26, ch + 26, 18); ctx.stroke();
    }
    ctx.restore();
  });
  // One clean footer line on an opaque pill — no ghost text behind it.
  ctx.font = `700 14.5px ${SANS}`;
  const footW = ctx.measureText(t('campaignFoot')).width + 44;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(14,26,18,.96)';
  ctx.beginPath(); ctx.roundRect(640 - footW / 2, 728, footW, 34, 17); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(640 - footW / 2, 728, footW, 34, 17); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(t('campaignFoot'), 640, 750);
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
    const fx = 64 + i * 196, fw = 182, fh = 56;
    const statHover = state.hoverStat === i;
    const fy = 712 + (statHover ? -2 : 0);
    // Carved wooden plaque: rounded corners, grain, brass rim, rivets.
    ctx.save();
    ctx.shadowColor = statHover ? 'rgba(255,214,100,.9)' : 'rgba(0,0,0,.55)';
    ctx.shadowBlur = statHover ? 22 : 10; ctx.shadowOffsetY = statHover ? 5 : 3;
    const fg = ctx.createLinearGradient(fx, fy, fx, fy + fh);
    fg.addColorStop(0, '#6e4f2a'); fg.addColorStop(.45, '#543c20'); fg.addColorStop(1, '#382712');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 14); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(fx + 1.5, fy + 1.5, fw - 3, fh - 3, 13); ctx.clip();
    // Wood grain sweeping the plaque.
    ctx.strokeStyle = 'rgba(30,20,10,.35)'; ctx.lineWidth = 1.4;
    for (let gy = 8; gy < fh; gy += 9) {
      ctx.beginPath();
      ctx.moveTo(fx, fy + gy);
      ctx.bezierCurveTo(fx + fw * .3, fy + gy - 3 + (i % 3), fx + fw * .7, fy + gy + 3 - (i % 2) * 2, fx + fw, fy + gy - 1);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,224,160,.14)'; ctx.lineWidth = 1;
    for (let gy = 12; gy < fh; gy += 9) {
      ctx.beginPath(); ctx.moveTo(fx, fy + gy); ctx.lineTo(fx + fw, fy + gy - 2); ctx.stroke();
    }
    // Inner highlight along the top, shade along the floor.
    const ih = ctx.createLinearGradient(fx, fy, fx, fy + 20);
    ih.addColorStop(0, 'rgba(255,238,190,.34)'); ih.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = ih; ctx.fillRect(fx, fy, fw, 20);
    const ish = ctx.createLinearGradient(fx, fy + fh - 16, fx, fy + fh);
    ish.addColorStop(0, 'rgba(0,0,0,0)'); ish.addColorStop(1, 'rgba(0,0,0,.4)');
    ctx.fillStyle = ish; ctx.fillRect(fx, fy + fh - 16, fw, 16);
    ctx.restore();
    // Brass rim + inner pinstripe.
    ctx.strokeStyle = statHover ? '#ffe678' : GOLD; ctx.lineWidth = statHover ? 2.8 : 1.8;
    ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,168,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(fx + 4, fy + 4, fw - 8, fh - 8, 11); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,205,.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(fx + 16, fy + 2.2); ctx.lineTo(fx + fw - 16, fy + 2.2); ctx.stroke();
    // Brass corner rivets.
    for (const [rx2, ry2] of [[fx + 11, fy + 11], [fx + fw - 11, fy + 11], [fx + 11, fy + fh - 11], [fx + fw - 11, fy + fh - 11]]) {
      const rg = ctx.createRadialGradient(rx2 - 1, ry2 - 1, .5, rx2, ry2, 3.6);
      rg.addColorStop(0, '#ffeeb8'); rg.addColorStop(1, '#9a742f');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(rx2, ry2, 3.4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(50,36,14,.85)'; ctx.lineWidth = .9; ctx.stroke();
    }
    // Icon medallion: deep green enamel, double brass ring.
    const mg = ctx.createRadialGradient(fx + 24, fy + 20, 3, fx + 30, fy + 28, 21);
    mg.addColorStop(0, '#2e5e3a'); mg.addColorStop(1, '#12261a');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(fx + 30, fy + 28, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,168,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(fx + 30, fy + 28, 15.5, 0, 7); ctx.stroke();
    ctx.fillStyle = GOLD_L; ctx.font = `700 19px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText(icon, fx + 30, fy + 35);
    // Leaf divider between medallion and number — sawah, not dashboard.
    ctx.save(); ctx.translate(fx + 54, fy + 28);
    ctx.strokeStyle = 'rgba(160,205,120,.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 15); ctx.quadraticCurveTo(2, 0, 0, -15); ctx.stroke();
    ctx.fillStyle = 'rgba(140,195,100,.9)';
    for (const [ly, dir] of [[-10, -1], [-3, 1], [4, -1], [11, 1]]) {
      ctx.save(); ctx.translate(0, ly); ctx.rotate(dir * .8);
      ctx.beginPath(); ctx.ellipse(dir * 4, 0, 4.6, 2.1, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.restore(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#fff3cf'; ctx.font = `700 25px ${SERIF}`; ctx.textAlign = 'left';
    displayShadow(ctx); ctx.fillText(v, fx + 64, fy + 32); displayShadow(ctx, false);
    ctx.fillStyle = '#e3d3a4';
    let labelSize = 10;
    ctx.font = `700 ${labelSize}px ${SANS}`;
    while (ctx.measureText(spaced(l)).width > 108 && labelSize > 7.5) {
      labelSize -= .5; ctx.font = `700 ${labelSize}px ${SANS}`;
    }
    ctx.fillText(spaced(l), fx + 64, fy + 49);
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

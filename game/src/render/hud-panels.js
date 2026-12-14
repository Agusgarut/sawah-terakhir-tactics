// HUD: title bar with the flood clock, turn-order rail, selected unit card
// with abilities, the combat forecast panel, mission objective, log, and
// the campaign map overlay with all six missions and the boss.

import { ABILITIES, CLASSES } from '../data/classes-and-abilities.js';
import { MISSIONS } from '../season/campaign-and-boss.js';
import { turnOrder } from '../rules/move-and-range.js';
import { forecast } from '../rules/forecast-and-flanking.js';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(18,36,26,.92)';
  ctx.strokeStyle = '#d9b45b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#d9b45b'; ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 22);
  }
}

export function drawHud(ctx, state) {
  // title bar
  ctx.fillStyle = 'rgba(14,28,20,.94)'; ctx.fillRect(0, 0, 1280, 84);
  ctx.strokeStyle = '#d9b45b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 84); ctx.lineTo(1280, 84); ctx.stroke();
  ctx.fillStyle = '#f4e3ac'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('SAWAH TERAKHIR', 36, 42);
  ctx.font = 'italic 16px Georgia'; ctx.fillStyle = '#bcd8ae';
  ctx.fillText('Terrace tactics — the flood climbs one shelf at a time. Wrong tile, swept away.', 36, 68);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f4e3ac'; ctx.font = 'bold 20px Georgia';
  ctx.fillText(`Mission ${state.mission.id}/6 · ${state.mission.name}`, 1244, 34);
  ctx.font = 'bold 17px Georgia'; ctx.fillStyle = '#8fd0ff';
  const next = state.diff.floodEvery - state.floodClock;
  ctx.fillText(`Round ${state.round} · Flood level ${state.floodLevel} · rises in ${next} round${next > 1 ? 's' : ''} · ${state.diff.name}`, 1244, 62);
  ctx.textAlign = 'left';

  drawTurnRail(ctx, state);
  drawSidePanel(ctx, state);
  if (state.campaign) drawCampaign(ctx, state);
  if (state.over) drawEnd(ctx, state);
}

function drawTurnRail(ctx, state) {
  panel(ctx, 930, 96, 314, 64, 'TURN ORDER');
  const order = turnOrder(state).slice(0, 9);
  order.forEach((u, i) => {
    const cx = 958 + i * 33, cy = 138;
    ctx.fillStyle = u.color;
    ctx.strokeStyle = u.side === 'player' ? '#fff3cf' : '#ff8a7a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill(); ctx.stroke();
    if (u.acted) { ctx.fillStyle = 'rgba(10,16,10,.55)'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill(); }
    ctx.fillStyle = u.side === 'player' ? '#20301c' : '#fff0e8';
    ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(u.glyph, cx, cy + 5);
  });
  ctx.textAlign = 'left';
}

function drawSidePanel(ctx, state) {
  const x = 930, w = 314;
  panel(ctx, x, 170, w, 118, 'OBJECTIVE');
  ctx.fillStyle = '#e8f2dc'; ctx.font = '15px Georgia';
  wrap(ctx, state.mission.objective, x + 12, 214, w - 24, 19);
  ctx.fillStyle = '#ffd2cc'; ctx.font = 'bold 14px Georgia';
  const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0).length;
  ctx.fillText(`Pests left: ${foes} · Red wash = enemy danger zone`, x + 12, 276);

  const sel = state.selected;
  panel(ctx, x, 298, w, 196, sel ? sel.name.toUpperCase() : 'SELECT A FARMER');
  if (sel) {
    ctx.fillStyle = sel.color;
    ctx.beginPath(); ctx.arc(x + 40, 348, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#20301c'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(sel.glyph, x + 40, 357); ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f2dc'; ctx.font = 'bold 16px Georgia';
    ctx.fillText(`HP ${sel.hp}/${sel.maxHp} · Move ${sel.move} · Range ${sel.range}`, x + 78, 340);
    ctx.font = '15px Georgia';
    ctx.fillText(`ATK ${sel.atk} · DEF ${sel.def} · SPD ${sel.spd}${sel.moved ? ' · moved' : ''}${sel.acted ? ' · acted' : ''}`, x + 78, 364);
    ctx.fillStyle = '#bcd8ae'; ctx.font = 'italic 13px Georgia';
    wrap(ctx, CLASSES[sel.cls]?.blurb || '', x + 12, 392, w - 24, 16);
    sel.abilities.forEach((id, i) => {
      const ab = ABILITIES[id], cd = sel.cooldowns[id] || 0;
      const by = 424 + i * 32;
      ctx.fillStyle = cd ? 'rgba(70,80,70,.8)' : 'rgba(58,92,52,.95)';
      ctx.strokeStyle = '#d9b45b'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(x + 12, by - 18, w - 24, 28, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3cf'; ctx.font = 'bold 12.5px Georgia';
      const label = `${i + 1}. ${ab.name}${cd ? ` (cd ${cd})` : ''} — ${ab.text}`;
      ctx.fillText(label.length > 52 ? label.slice(0, 51) + '…' : label, x + 20, by + 2);
    });
  } else {
    ctx.fillStyle = '#bcd8ae'; ctx.font = '15px Georgia';
    wrap(ctx, 'Click a farmer. Yellow tiles are move range. Click a pest to preview the forecast, click again to strike. E ends the turn; the flood clock never waits.', x + 12, 344, w - 24, 20);
  }

  // forecast or log
  if (sel && state.forecastTarget && state.forecastTarget.hp > 0) {
    const t = state.forecastTarget, f = forecast(state, sel, t);
    panel(ctx, x, 504, w, 150, 'COMBAT FORECAST');
    ctx.fillStyle = '#fff3cf'; ctx.font = 'bold 17px Georgia';
    ctx.fillText(`${sel.name} → ${t.name}`, x + 12, 552);
    ctx.font = 'bold 22px Georgia'; ctx.fillStyle = f.lethal ? '#ff8a7a' : '#ffe678';
    ctx.fillText(`${f.dmg} damage · ${f.hit}% hit${f.lethal ? ' · LETHAL' : ''}`, x + 12, 582);
    ctx.font = '15px Georgia'; ctx.fillStyle = '#e8f2dc';
    ctx.fillText(f.canCounter ? `Counter: ${f.counter} damage back` : 'No counterattack', x + 12, 606);
    ctx.fillStyle = '#bcd8ae'; ctx.font = 'italic 14px Georgia';
    wrap(ctx, f.reasons.length ? f.reasons.join(' · ') : 'Clean ground, no modifiers.', x + 12, 628, w - 24, 17);
  } else {
    panel(ctx, x, 504, w, 150, 'FIELD LOG');
    ctx.fillStyle = '#e8f2dc'; ctx.font = '13.5px Georgia';
    state.log.slice(0, 6).forEach((line, i) => wrap(ctx, '• ' + line, x + 12, 548 + i * 18, w - 24, 16, 1));
  }

  // end turn button
  ctx.fillStyle = state.phase === 'player' ? '#b8892e' : '#4a5a4a';
  ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, 664, w, 52, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1c2a18'; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(state.phase === 'player' ? 'END TURN  (E)' : 'PESTS ARE MOVING…', x + w / 2, 698);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc48e'; ctx.font = '13px Georgia';
  ctx.fillText('C campaign · D danger · I intent arrows · R restart', x + 4, 740);
}

function drawCampaign(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,12,.88)'; ctx.fillRect(0, 84, 1280, 716);
  ctx.fillStyle = '#f4e3ac'; ctx.font = 'bold 40px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('CAMPAIGN — UP THE TERRACES', 640, 150);
  ctx.font = 'italic 18px Georgia'; ctx.fillStyle = '#bcd8ae';
  ctx.fillText('Six missions. The flood starts higher every time. Click a mission to play it.', 640, 182);
  MISSIONS.forEach((m, i) => {
    const cx = 150 + (i % 3) * 350, cy = 230 + Math.floor(i / 3) * 230;
    panel(ctx, cx, cy, 320, 200, `MISSION ${m.id}${m.boss ? ' · BOSS' : ''}`);
    ctx.fillStyle = m.boss ? '#ff8a7a' : '#fff3cf'; ctx.font = 'bold 25px Georgia';
    ctx.fillText(m.name, cx + 16, cy + 58);
    ctx.font = 'italic 16px Georgia'; ctx.fillStyle = '#bcd8ae';
    ctx.fillText(m.sub, cx + 16, cy + 84);
    ctx.font = '14.5px Georgia'; ctx.fillStyle = '#e8f2dc';
    wrap(ctx, m.objective, cx + 16, cy + 112, 288, 18);
    ctx.fillStyle = '#8fd0ff'; ctx.font = 'bold 14px Georgia';
    ctx.fillText(`Party ${m.party.length} · Pests ${m.foes.length} · Flood starts ${m.floodStart}`, cx + 16, cy + 182);
    if (state.mission.id === m.id) {
      ctx.strokeStyle = '#ffe678'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(cx - 4, cy - 4, 328, 208, 10); ctx.stroke();
    }
  });
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,12,.82)'; ctx.fillRect(0, 84, 1280, 716);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.over === 'win' ? '#ffe678' : '#ff8a7a';
  ctx.font = 'bold 64px Georgia';
  ctx.fillText(state.over === 'win' ? 'PANEN RAYA!' : state.over === 'drowned' ? 'THE VILLAGE DROWNS' : 'THE PESTS WIN', 640, 380);
  ctx.font = 'italic 22px Georgia'; ctx.fillStyle = '#e8f2dc';
  ctx.fillText(state.over === 'win'
    ? `Terraces saved in ${state.round} rounds. Press C for the next mission.`
    : 'Press R to try the terraces again.', 640, 430);
  ctx.textAlign = 'left';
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

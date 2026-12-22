// screens.js — every non-race screen: title/cover, track-select map (6 circuits with
// outlines, night conditions and season results), garage/refit (4 slots x 4 tiers, stats,
// coins), season standings + 12 feats, race results, champion podium and pause overlay.
// All screens share the lantern-night backdrop so screenshots read as one game.

import { TRACKS, buildTrack } from './tracks-catalog.js';
import { RIVALS, PLAYER } from './rivals-roster.js';
import { REFIT_SLOTS, BUILD_COUNT, kartStats, buildName } from './refit-garage.js';
import { NIGHTS, nightForRace } from './weather-nights.js';
import { standings, ordinal, POINTS_TABLE } from './season-points.js';
import { FEATS } from './feats-achievements.js';
import { drawKart } from './render-karts.js';
import { fmtTime } from './hud.js';

const outlineCache = new Map();
function outline(def) {
  if (!outlineCache.has(def.id)) outlineCache.set(def.id, buildTrack(def, 7).samples);
  return outlineCache.get(def.id);
}

export function backdrop(ctx, W, H, time, title) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d1745');
  grad.addColorStop(0.6, '#241b4d');
  grad.addColorStop(1, '#14102b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Lantern strings across the top.
  const cols = ['#ffcf5c', '#ff7a59', '#7ee0c3', '#ff5a8a', '#5cc8ff'];
  for (let row = 0; row < 2; row++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = 26 + row * 44 + Math.sin(x * 0.008 + row * 2) * 16;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const x = 26 + i * (W - 52) / 25;
      const y = 34 + row * 44 + Math.sin(x * 0.008 + row * 2) * 16 + Math.sin(time * 2.4 + i) * 2;
      ctx.fillStyle = cols[(i + row * 2) % 5];
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.ellipse(x, y, 8, 11, 0, 0, 7); ctx.fill();
    }
  }
  if (title) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb340';
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillText(title, W / 2, 148);
    ctx.textAlign = 'left';
  }
}

function panel(ctx, x, y, w, h, accent = 'rgba(255,179,64,0.55)') {
  ctx.fillStyle = 'rgba(12,9,32,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
}

function footer(ctx, W, H, text) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bdb4ff';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(text, W / 2, H - 26);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, G, W, H) {
  backdrop(ctx, W, H, G.time, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb340';
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.fillText('PASAR MALAM GP', W / 2, 238);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Drift for Sambal Boost. Outrun the whole night market.', W / 2, 292);
  ctx.fillStyle = '#d8d2ff';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('A 6-track racing season against 8 named stall-keeper rivals — refit your kart between rounds,', W / 2, 338);
  ctx.fillText('grab satay and item boxes, survive drizzle, fireworks and blackout nights, take the crown.', W / 2, 368);

  // Scope strip: the honest counts, front and centre.
  const chips = ['6 TRACKS', '8 RIVALS', '256 REFITS', '5 ITEMS', '4 NIGHTS', '12 FEATS'];
  const cw = 168, total = chips.length * cw + (chips.length - 1) * 14;
  chips.forEach((chip, i) => {
    const x = W / 2 - total / 2 + i * (cw + 14);
    panel(ctx, x, 404, cw, 54);
    ctx.fillStyle = '#7ee0c3';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillText(chip, x + cw / 2, 439);
  });

  // Rival row: the whole grid, nameplates and all.
  const racers = [{ ...PLAYER }, ...RIVALS];
  racers.forEach((r, i) => {
    const x = W / 2 - 4 * 132 + i * 132, y = 548;
    drawKart(ctx, {
      x, y, a: -Math.PI / 2 + Math.sin(G.time * 2 + i) * 0.08, color: r.color, dark: r.dark,
      name: r.name, isPlayer: i === 0, drifting: false, boosting: i === 0, shieldTime: 0,
      spinTime: 0, id: i,
    }, G.time, i !== 0);
    ctx.fillStyle = i === 0 ? '#ffb340' : '#d8d2ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(i === 0 ? 'YOU' : r.stall.split(' ').slice(0, 2).join(' '), x, y + 52);
  });

  const pulse = 0.72 + 0.28 * Math.sin(G.time * 4.5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER — SEASON STARTS AT THE GARAGE', W / 2, 680);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#bdb4ff';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Drive: Arrows / WASD · Sambal Boost: SPACE · Item: E · Pause: P · Mute: M · Touch: drag to steer', W / 2, 724);
  ctx.textAlign = 'left';
}

export function drawTracks(ctx, G, W, H) {
  backdrop(ctx, W, H, G.time, 'CHOOSE TONIGHT’S CIRCUIT');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8d2ff'; ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`Round ${Math.min(G.season.round + 1, 6)} of 6 · each circuit runs once per season · pick your order, champion takes all`, W / 2, 186);
  ctx.textAlign = 'left';
  const cardW = 392, cardH = 238, gap = 22;
  const x0 = W / 2 - (cardW * 3 + gap * 2) / 2, y0 = 212;
  TRACKS.forEach((def, i) => {
    const x = x0 + (i % 3) * (cardW + gap), y = y0 + Math.floor(i / 3) * (cardH + gap);
    const done = G.season.doneTracks[def.id];
    const sel = G.trackSel === i;
    panel(ctx, x, y, cardW, cardH, sel ? '#ffb340' : 'rgba(255,179,64,0.35)');
    if (sel) { ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 16); ctx.stroke(); }
    // Track outline.
    const samples = outline(def);
    const xs = samples.map(s => s.x), ys = samples.map(s => s.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const sc = Math.min(190 / (maxX - minX), 128 / (maxY - minY));
    ctx.beginPath();
    samples.forEach((s, k) => {
      const px = x + 108 + (s.x - (minX + maxX) / 2) * sc;
      const py = y + 96 + (s.y - (minY + maxY) / 2) * sc;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = def.accent; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#241b4d'; ctx.lineWidth = 4; ctx.stroke();
    // Text block.
    const tx = x + 216;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui, sans-serif';
    wrapText(ctx, def.name, tx, y + 44, cardW - 232, 25, 2);
    const night = nightForRace(G.seed, G.season.round + i);
    ctx.fillStyle = '#7ee0c3'; ctx.font = 'bold 16px system-ui, sans-serif';
    wrapText(ctx, `${def.laps} laps · ${night.name}`, tx, y + 104, cardW - 232, 20, 2);
    ctx.fillStyle = '#bdb4ff'; ctx.font = '600 15px system-ui, sans-serif';
    wrapText(ctx, night.blurb, tx, y + 128, cardW - 232, 20, 3);
    ctx.fillStyle = '#d8d2ff'; ctx.font = 'italic 600 15px system-ui, sans-serif';
    wrapText(ctx, def.tagline, x + 20, y + cardH - 44, cardW - 40, 20, 2);
    if (done) {
      ctx.fillStyle = 'rgba(10,8,28,0.66)';
      ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 16); ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166'; ctx.font = '900 34px system-ui, sans-serif';
      ctx.fillText(`FINISHED ${ordinal(done).toUpperCase()}`, x + cardW / 2, y + cardH / 2 + 4);
      ctx.fillStyle = '#d8d2ff'; ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText('already raced this season', x + cardW / 2, y + cardH / 2 + 34);
      ctx.textAlign = 'left';
    }
  });
  footer(ctx, W, H, 'Arrows choose · ENTER race tonight · G garage · T season table');
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const drawX = ctx.textAlign === 'center' ? x + maxW / 2 : x;
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), drawX, y + lines * lineH);
      line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), drawX, y + lines * lineH);
}

export function drawGarage(ctx, G, W, H) {
  backdrop(ctx, W, H, G.time, 'GARAGE — KART REFITS');
  const garage = G.garage, stats = kartStats(garage);
  // Left: kart preview + build + stats.
  panel(ctx, 44, 196, 400, 512);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`Coins: ${garage.coins}`, 244, 238);
  ctx.fillStyle = '#7ee0c3'; ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${BUILD_COUNT} possible builds (4 slots x 4 tiers)`, 244, 266);
  ctx.save();
  ctx.translate(244, 392);
  ctx.scale(3.1, 3.1);
  drawKart(ctx, {
    x: 0, y: 0, a: -0.5 + Math.sin(G.time * 1.6) * 0.1, color: PLAYER.color, dark: PLAYER.dark,
    name: 'You', isPlayer: false, drifting: false, boosting: Math.sin(G.time * 2) > 0.4,
    shieldTime: 0, spinTime: 0, id: 0,
  }, G.time, false);
  ctx.restore();
  ctx.fillStyle = '#d8d2ff'; ctx.font = '600 16px system-ui, sans-serif';
  wrapText(ctx, buildName(garage), 84, 508, 320, 22, 2);
  ctx.textAlign = 'left';
  const bars = [
    ['Top speed', stats.top, 460], ['Acceleration', stats.accel, 480],
    ['Grip', stats.grip, 11], ['Boost tank', stats.boostCap, 200],
  ];
  bars.forEach(([label, val, max], i) => {
    const y = 566 + i * 34;
    ctx.fillStyle = '#bdb4ff'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(label, 72, y + 5);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(196, y - 8, 196, 16, 7); ctx.fill();
    ctx.fillStyle = '#ffb340';
    ctx.beginPath(); ctx.roundRect(196, y - 8, 196 * Math.min(1, val / max), 16, 7); ctx.fill();
  });

  // Right: 4 slots, each a row of 4 tier cards.
  const gx = 472, gw = W - gx - 44;
  REFIT_SLOTS.forEach((slot, si) => {
    const y = 196 + si * 132;
    ctx.fillStyle = '#ffb340'; ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(`${slot.icon} · ${slot.name.toUpperCase()}`, gx + 4, y + 24);
    const tw = (gw - 3 * 14) / 4;
    slot.tiers.forEach((tier, ti) => {
      const x = gx + ti * (tw + 14), ty = y + 36;
      const owned = garage.owned[si][ti], equipped = garage.equipped[si] === ti;
      const sel = G.garageSel.slot === si && G.garageSel.tier === ti;
      panel(ctx, x, ty, tw, 86, equipped ? '#7ee0c3' : sel ? '#ffb340' : 'rgba(255,179,64,0.35)');
      if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, ty, tw, 86, 16); ctx.stroke(); }
      ctx.fillStyle = equipped ? '#7ee0c3' : '#fff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      wrapText(ctx, tier.name, x + 12, ty + 26, tw - 24, 19, 2);
      ctx.fillStyle = owned ? '#7ee0c3' : (garage.coins >= tier.price ? '#ffd166' : '#ff7a59');
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(equipped ? 'EQUIPPED' : owned ? 'OWNED' : `${tier.price} coins`, x + 12, ty + 74);
    });
  });
  const selTier = REFIT_SLOTS[G.garageSel.slot].tiers[G.garageSel.tier];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'italic bold 20px system-ui, sans-serif';
  ctx.fillText(`“${selTier.blurb}”`, W / 2 + 190, H - 62);
  ctx.textAlign = 'left';
  if (G.garageMsg) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ee0c3'; ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(G.garageMsg, 244, H - 62);
    ctx.textAlign = 'left';
  }
  footer(ctx, W, H, 'Arrows choose part · ENTER buy / equip · R race (track select) · T season table');
}

export function drawSeason(ctx, G, W, H) {
  backdrop(ctx, W, H, G.time, 'SEASON TABLE');
  const rows = standings(G.season);
  panel(ctx, 44, 196, 640, 512);
  ctx.fillStyle = '#ffb340'; ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`STANDINGS — ${G.season.round}/6 ROUNDS`, 76, 240);
  ctx.fillStyle = '#bdb4ff'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('PTS', 446, 240);
  ctx.fillText('WINS', 508, 240);
  ctx.fillText('POD', 576, 240);
  ctx.fillText('SATAY', 618, 240);
  rows.forEach((row, i) => {
    const y = 282 + i * 48;
    const who = row.id === 0 ? PLAYER : RIVALS[row.id - 1];
    if (row.id === 0) {
      ctx.fillStyle = 'rgba(255,179,64,0.25)';
      ctx.beginPath(); ctx.roundRect(62, y - 30, 604, 42, 10); ctx.fill();
    }
    ctx.fillStyle = who.color;
    ctx.beginPath(); ctx.arc(94, y - 8, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${row.name}`, 118, y);
    ctx.fillStyle = '#d8d2ff'; ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(who.stall, 118, y + 20);
    ctx.fillStyle = '#ffd166'; ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(String(row.points), 452, y);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(String(row.wins), 528, y);
    ctx.fillText(String(row.podiums), 596, y);
    ctx.fillText(String(row.satay), 640, y);
  });
  // Right: feats grid.
  panel(ctx, 712, 196, W - 712 - 44, 512);
  const unlockedCount = FEATS.filter(f => G.unlocked[f.id]).length;
  ctx.fillStyle = '#ffb340'; ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`FEATS — ${unlockedCount}/12`, 744, 240);
  FEATS.forEach((feat, i) => {
    const x = 744 + (i % 2) * 258, y = 272 + Math.floor(i / 2) * 72;
    const got = G.unlocked[feat.id];
    ctx.fillStyle = got ? 'rgba(126,224,195,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(x, y - 24, 246, 62, 10); ctx.fill();
    ctx.fillStyle = got ? '#7ee0c3' : '#8f86c9';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${got ? '★' : '☆'} ${feat.name}`, x + 12, y);
    ctx.fillStyle = got ? '#d8d2ff' : '#6f68a3';
    ctx.font = '600 13.5px system-ui, sans-serif';
    wrapText(ctx, feat.blurb, x + 12, y + 20, 224, 16, 2);
  });
  footer(ctx, W, H, 'ENTER / R back to racing · G garage');
}

export function drawResults(ctx, G, W, H) {
  const race = G.race;
  backdrop(ctx, W, H, G.time, `${race.track.def.name.toUpperCase()} — RESULTS`);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8d2ff'; ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`${race.night.name} · Round ${G.season.round} of 6 · satay king takes a bonus point`, W / 2, 188);
  ctx.textAlign = 'left';
  panel(ctx, W / 2 - 430, 214, 860, 452);
  race.order.forEach((k, i) => {
    const y = 262 + i * 46;
    if (k.isPlayer) {
      ctx.fillStyle = 'rgba(255,179,64,0.28)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 406, y - 30, 812, 42, 10); ctx.fill();
    }
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(W / 2 - 368, y - 9, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${k.name}`, W / 2 - 342, y);
    ctx.fillStyle = '#bdb4ff'; ctx.font = 'italic 600 16px system-ui, sans-serif';
    ctx.fillText(k.isPlayer ? k.line : (i === 0 ? `“${k.line}”` : k.stall), W / 2 - 90, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(`+${POINTS_TABLE[i]} pts`, W / 2 + 250, y);
    ctx.fillStyle = '#fff';
    ctx.fillText(fmtTime(k.finishTime || race.time), W / 2 + 392, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee0c3'; ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(G.resultsMsg || '', W / 2, H - 66);
  ctx.textAlign = 'left';
  footer(ctx, W, H, G.season.round >= 6 ? 'ENTER — the champion is crowned' : 'ENTER — garage refits, then pick the next circuit');
}

export function drawChampion(ctx, G, W, H) {
  backdrop(ctx, W, H, G.time, null);
  const rows = standings(G.season);
  const champ = rows[0];
  const who = champ.id === 0 ? PLAYER : RIVALS[champ.id - 1];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('GRAND PASAR CHAMPION', W / 2, 210);
  ctx.fillStyle = who.color; ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText(champ.name.toUpperCase(), W / 2, 312);
  ctx.fillStyle = '#d8d2ff'; ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${who.stall} · ${champ.points} points · ${champ.wins} wins · ${champ.satay} satay`, W / 2, 360);
  ctx.fillStyle = '#fff'; ctx.font = 'italic 600 22px system-ui, sans-serif';
  ctx.fillText(`“${who.line}”`, W / 2, 400);
  // Podium of three.
  const podium = [rows[1], rows[0], rows[2]];
  const heights = [120, 180, 84];
  podium.forEach((row, i) => {
    if (!row) return;
    const x = W / 2 - 330 + i * 230, baseY = 690, h = heights[i];
    const r = row.id === 0 ? PLAYER : RIVALS[row.id - 1];
    ctx.fillStyle = ['#c0c8d8', '#ffb340', '#d98a3d'][i];
    ctx.beginPath(); ctx.roundRect(x, baseY - h, 200, h, 10); ctx.fill();
    ctx.fillStyle = '#14102b'; ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(String([2, 1, 3][i]), x + 100, baseY - h + 58);
    ctx.save();
    ctx.translate(x + 100, baseY - h - 56);
    ctx.scale(1.7, 1.7);
    drawKart(ctx, {
      x: 0, y: 0, a: -Math.PI / 2, color: r.color, dark: r.dark, name: row.name,
      isPlayer: row.id === 0, drifting: false, boosting: i === 1, shieldTime: 0, spinTime: 0, id: row.id,
    }, G.time, false);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(row.name, x + 100, baseY - h - 108);
    ctx.fillStyle = '#bdb4ff'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${row.points} pts`, x + 100, baseY + 30);
  });
  ctx.textAlign = 'left';
  footer(ctx, W, H, 'ENTER — new season, same market, hungrier rivals');
}

export function drawPause(ctx, G, W, H) {
  ctx.fillStyle = 'rgba(8,6,22,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, H / 2 - 190, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb340'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, H / 2 - 104);
  ctx.fillStyle = '#fff'; ctx.font = '600 22px system-ui, sans-serif';
  const lines = [
    'Drive: Arrows / WASD · drift corners to charge boost',
    'Sambal Boost: SPACE / Shift · Item: E · Mute: M',
    'Satay = points + boost · item boxes = firepower',
    '',
    'P / Esc resume · R restart race · Q quit to garage',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 40 + i * 38));
  ctx.textAlign = 'left';
}

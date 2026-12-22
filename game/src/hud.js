// hud.js — race HUD: position tower (all 9 racers), lap + race clock, Sambal Boost meter
// with drift-charge feedback, held-item slot, satay count, speed, night-condition banner,
// minimap, countdown lights, toasts (feats / items / final lap) and touch buttons.

import { ITEMS } from './items-and-hazards.js';
import { ordinal } from './season-points.js';
import { drawMinimap } from './render-market.js';
import { speedOf } from './kart-physics.js';

export function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(12,9,32,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,64,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawHud(ctx, G, W, H) {
  const race = G.race, player = race.karts[0];
  ctx.textBaseline = 'alphabetic';

  // Top-left: track + night + lap + clock.
  panel(ctx, 18, 16, 372, 96);
  ctx.fillStyle = '#ffb340';
  ctx.font = 'bold 23px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(race.track.def.name, 36, 48);
  ctx.fillStyle = '#d8d2ff'; ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`${race.night.name} · Round ${G.season.round + 1}/6`, 36, 73);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, race.track.def.laps)}/${race.track.def.laps}`, 36, 100);
  ctx.textAlign = 'right';
  ctx.fillText(fmtTime(race.time), 372, 100);
  ctx.textAlign = 'left';

  // Top-right: position tower, all 9 racers in live order.
  const tw = 252, th = 40 + race.karts.length * 27;
  panel(ctx, W - tw - 18, 16, tw, th);
  ctx.fillStyle = '#ffb340'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('POSITIONS', W - tw, 42);
  race.order.forEach((k, i) => {
    const y = 70 + i * 27;
    if (k.isPlayer) {
      ctx.fillStyle = 'rgba(255,179,64,0.28)';
      ctx.beginPath(); ctx.roundRect(W - tw - 8, y - 19, tw - 4, 25, 7); ctx.fill();
    }
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(W - tw + 12, y - 6, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = k.isPlayer ? 'bold 17px system-ui, sans-serif' : '600 16px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${k.name}`, W - tw + 28, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#bdb4ff'; ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `L${Math.min(k.lap, race.track.def.laps)}`, W - 34, y);
    ctx.textAlign = 'left';
  });

  // Big position badge, bottom-left above boost.
  ctx.fillStyle = '#ffb340';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(ordinal(player.position), 26, H - 128);
  ctx.fillStyle = '#d8d2ff'; ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`of ${race.karts.length}`, 118, H - 128);

  // Sambal Boost meter: fills by drifting, drains while boosting.
  const bw = 380, bx = 24, by = H - 104;
  panel(ctx, bx - 8, by - 34, bw + 16, 78);
  ctx.fillStyle = player.drifting ? '#ff7a1f' : '#ffb340';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(player.drifting ? 'DRIFTING — SAMBAL CHARGING!' : 'SAMBAL BOOST  (drift corners · SPACE)', bx, by - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, 24, 9); ctx.fill();
  const frac = Math.min(1, player.boost / player.stats.boostCap);
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#ffb340'); grad.addColorStop(0.6, '#ff7a1f'); grad.addColorStop(1, '#e63946');
  ctx.fillStyle = grad;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(bx, by, bw * frac, 24, 9); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(player.boost)}/${player.stats.boostCap}`, bx + 10, by + 17);

  // Item slot + satay + speed, bottom-right.
  panel(ctx, W - 300, H - 118, 282, 100);
  const item = player.item ? ITEMS[player.item] : null;
  ctx.strokeStyle = item ? item.color : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(W - 282, H - 100, 64, 64, 12); ctx.stroke();
  ctx.textAlign = 'center';
  if (item) {
    ctx.fillStyle = item.color; ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(item.icon, W - 250, H - 62);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('E = USE', W - 250, H - 44);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('ITEM', W - 250, H - 66);
    ctx.fillText('—', W - 250, H - 46);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb340'; ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`Satay x${player.satay}`, W - 200, H - 72);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(`${Math.round(speedOf(player) * 0.36)} km/h`, W - 200, H - 40);

  drawMinimap(ctx, race, W / 2 - 105, H - 168, 210, 150);

  // Toast line (items, feats, final lap...).
  if (G.toast && G.toast.until > G.time) {
    ctx.font = 'bold 25px system-ui, sans-serif';
    const w = ctx.measureText(G.toast.text).width + 52;
    panel(ctx, W / 2 - w / 2, 26, w, 52, 16);
    ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center';
    ctx.fillText(G.toast.text, W / 2, 61);
    ctx.textAlign = 'left';
  }

  // Countdown lights.
  if (race.countdown > 0) {
    const n = Math.ceil(race.countdown);
    ctx.fillStyle = 'rgba(10,8,28,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = '900 120px system-ui, sans-serif';
    ctx.fillText(String(n), W / 2, H / 2 + 20);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < 4 - n ? '#e63946' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(W / 2 - 70 + i * 70, H / 2 + 84, 24, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Drift corners to charge Sambal Boost — SPACE to fire it!', W / 2, H / 2 + 150);
    ctx.textAlign = 'left';
  } else if (race.goFlash > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ee0c3'; ctx.font = '900 96px system-ui, sans-serif';
    ctx.fillText('GO!', W / 2, H / 2 + 10);
    ctx.textAlign = 'left';
  }

  // Touch buttons (drawn always, subtle — they work with mouse/touch too).
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath(); ctx.arc(72, H - 308, 42, 0, 7); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(W - 72, H - 308, 42, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ITEM', 72, H - 302);
  ctx.fillText('BOOST', W - 72, H - 302);
  ctx.textAlign = 'left';
}

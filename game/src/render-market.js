// render-market.js — draws the night market itself: ground, road ribbon with kerbs and
// centre dashes, start line, stalls with striped awnings, lantern strings, the track's
// signature landmark (ferris wheel / river / old gate / arches), food carts, puddles,
// crowd crossings, item boxes, satay skewers, slicks, weather (rain, fireworks, blackout
// headlight mask) and the minimap. All vector canvas art — no image assets.

const STALL_COLORS = ['#e63946', '#ffb340', '#2a9d8f', '#4361ee', '#ff5a8a', '#9be15d'];
const LANTERN_COLORS = ['#ffcf5c', '#ff7a59', '#7ee0c3', '#ff5a8a', '#5cc8ff'];

export function worldToScreen(cam, x, y, W, H) {
  return { x: (x - cam.x) * cam.zoom + W / 2, y: (y - cam.y) * cam.zoom + H / 2 };
}

function roadPath(ctx, track) {
  ctx.beginPath();
  track.samples.forEach((s, i) => i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y));
  ctx.closePath();
}

export function drawWorld(ctx, race, cam, W, H, time) {
  const { track, night } = race, def = track.def;
  ctx.fillStyle = night.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Market ground: big soft disc + scattered paving dots around the circuit.
  ctx.fillStyle = def.ground;
  const b = track.bounds, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  const R = Math.max(b.maxX - b.minX, b.maxY - b.minY) * 0.72;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 220; i++) {
    const a = i * 2.399, r = (i * 137) % R;
    ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, 7);
  }

  drawLandmark(ctx, track, time);

  // Stalls under the road edges.
  for (const st of track.stalls) drawStall(ctx, st);

  // Road: kerb band, asphalt, edge lines, centre dashes.
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  roadPath(ctx, track);
  ctx.strokeStyle = def.accent; ctx.lineWidth = def.width + 16; ctx.stroke();
  roadPath(ctx, track);
  ctx.strokeStyle = '#241b4d'; ctx.lineWidth = def.width + 8; ctx.stroke();
  roadPath(ctx, track);
  ctx.strokeStyle = def.road; ctx.lineWidth = def.width; ctx.stroke();
  roadPath(ctx, track);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);

  // Start/finish chequers.
  const s0 = track.samples[0];
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  const cell = def.width / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#14102b' : '#ffffff';
    ctx.fillRect(-cell / 2 + r * cell - cell / 2, -def.width / 2 + c * cell, cell, cell);
  }
  ctx.restore();

  if (night.puddles) for (const p of track.puddles) {
    ctx.fillStyle = 'rgba(92,200,255,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(180,230,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }

  for (const c of track.crossings) drawCrossing(ctx, c, def.width, time);
  for (const cart of track.carts) drawCart(ctx, cart);
  for (const slick of race.slicks) drawSlick(ctx, slick, time);
  for (const box of track.boxes) if (box.taken <= 0) drawItemBox(ctx, box, time);
  for (const s of track.satay) if (!s.got) drawSatay(ctx, s, time);

  // Lanterns on top, with glow.
  for (const l of track.lanterns) {
    const flicker = 0.82 + 0.18 * Math.sin(time * 3 + l.x * 0.05);
    ctx.globalAlpha = 0.20 * flicker;
    ctx.fillStyle = LANTERN_COLORS[l.hue];
    ctx.beginPath(); ctx.arc(l.x, l.y, l.r * 3.1, 0, 7); ctx.fill();
    ctx.globalAlpha = flicker;
    ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (night.id === 'drizzle') drawRain(ctx, W, H, time);
  if (night.id === 'festival') drawFireworks(ctx, race, W, H, time);
}

function drawStall(ctx, st) {
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.a);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-st.w / 2 + 4, -16 + 6, st.w, 34);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-st.w / 2, -14, st.w, 30);
  // Striped awning.
  const stripes = 6, sw = st.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#f4ead8' : STALL_COLORS[st.hue];
    ctx.beginPath();
    ctx.moveTo(-st.w / 2 + i * sw, -22);
    ctx.lineTo(-st.w / 2 + (i + 1) * sw, -22);
    ctx.lineTo(-st.w / 2 + (i + 1) * sw - 3, 2);
    ctx.lineTo(-st.w / 2 + i * sw + 3, 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,207,92,0.9)';
  ctx.beginPath(); ctx.arc(0, 10, 5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCart(ctx, cart) {
  ctx.save();
  ctx.translate(cart.x, cart.y);
  ctx.rotate(cart.a);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(-20, -10, 44, 30);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-22, -14, 44, 28);
  ctx.fillStyle = STALL_COLORS[cart.hue];
  ctx.beginPath();
  ctx.moveTo(-26, -14); ctx.lineTo(0, -32); ctx.lineTo(26, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-16, -8, 32, 5); // grill glow
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(-14, 16, 6, 0, 7); ctx.arc(14, 16, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCrossing(ctx, c, width, time) {
  // Zebra stripes + two market-goers ambling across; karts must thread past them.
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.atan2(c.ny, c.nx));
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = -3; i <= 3; i++) ctx.fillRect(-width / 2 + 8, i * 22 - 6, width - 16, 11);
  ctx.restore();
  for (let i = 0; i < 2; i++) {
    const p = crowdPos(c, width, time, i);
    ctx.fillStyle = i ? '#ff5a8a' : '#5cc8ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c99a';
    ctx.beginPath(); ctx.arc(p.x, p.y - 3, 5, 0, 7); ctx.fill();
  }
}

export function crowdPos(c, width, time, i) {
  const span = width / 2 + 26;
  const t = ((time * 0.055 + c.phase + i * 0.5) % 2 + 2) % 2;
  const off = (t < 1 ? -span + t * span * 2 : span - (t - 1) * span * 2);
  const along = (i ? 16 : -16);
  return {
    x: c.x + c.nx * off - c.ny * along,
    y: c.y + c.ny * off + c.nx * along,
  };
}

function drawItemBox(ctx, box, time) {
  const bob = Math.sin(time * 4 + box.x * 0.02) * 3;
  ctx.save();
  ctx.translate(box.x, box.y + bob);
  ctx.rotate(Math.sin(time * 2.4 + box.y * 0.01) * 0.22);
  ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.roundRect(-15, -15, 30, 30, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-15, -4, 30, 8); ctx.fillRect(-4, -15, 8, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1);
  ctx.restore();
}

function drawSatay(ctx, s, time) {
  const bob = Math.sin(time * 5 + s.x * 0.05) * 2.5;
  ctx.save();
  ctx.translate(s.x, s.y + bob);
  ctx.rotate(0.7);
  ctx.strokeStyle = '#d9a05b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 16); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#b5651d', '#d98a3d', '#8a4b16'][i];
    ctx.beginPath(); ctx.roundRect(-7, -14 + i * 9, 14, 8, 3); ctx.fill();
  }
  ctx.restore();
}

function drawSlick(ctx, slick, time) {
  ctx.save();
  ctx.translate(slick.x, slick.y);
  ctx.rotate(slick.x * 0.01);
  ctx.fillStyle = 'rgba(110,190,70,0.85)';
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,120,40,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.stroke();
  ctx.restore();
}

function drawLandmark(ctx, track, time) {
  const b = track.bounds, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  const kind = track.def.landmark;
  ctx.save();
  if (kind === 'ferris-wheel') {
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(126,224,195,0.85)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 190, 0, 7); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = time * 0.12 + i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 190, Math.sin(a) * 190); ctx.stroke();
      ctx.fillStyle = LANTERN_COLORS[i % 5];
      ctx.beginPath(); ctx.arc(Math.cos(a) * 190, Math.sin(a) * 190, 17, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
  } else if (kind === 'river') {
    ctx.strokeStyle = 'rgba(60,140,220,0.55)';
    ctx.lineWidth = 120; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.minX - 260, cy + 340);
    ctx.bezierCurveTo(cx - 300, cy - 60, cx + 340, cy + 160, b.maxX + 280, cy - 320);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,220,255,0.5)'; ctx.lineWidth = 5;
    for (let i = 0; i < 26; i++) {
      const x = b.minX + (i / 26) * (b.maxX - b.minX);
      const y = cy + Math.sin(i * 1.7 + time * 1.4) * 130;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 42, y); ctx.stroke();
    }
  } else if (kind === 'lantern-arch' || kind === 'grand-arch' || kind === 'old-gate') {
    // A glowing arch over the start line + a ring of giant lanterns in the infield.
    const s0 = track.samples[0];
    ctx.translate(s0.x, s0.y);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));
    const w = track.def.width / 2 + 26;
    ctx.fillStyle = kind === 'old-gate' ? '#7a4a2b' : '#e63946';
    ctx.fillRect(-10, -w - 16, 20, 30);
    ctx.fillRect(-10, w - 14, 20, 30);
    ctx.fillRect(-8, -w - 16, 16, w * 2 + 32);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = LANTERN_COLORS[i % 5];
      ctx.beginPath();
      ctx.arc(0, -w + (i / 8) * w * 2, 11, 0, 7);
      ctx.fill();
    }
    ctx.restore(); ctx.save();
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + time * 0.05;
      ctx.fillStyle = LANTERN_COLORS[i % 5];
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 210, cy + Math.sin(a) * 150, 15, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else { // grill-row: smoking grill stalls filling the infield
    for (let i = 0; i < 16; i++) {
      const x = cx + Math.cos(i * 2.4) * (120 + (i % 4) * 70);
      const y = cy + Math.sin(i * 2.4) * (90 + (i % 3) * 60);
      ctx.fillStyle = 'rgba(255,122,89,0.8)';
      ctx.beginPath(); ctx.arc(x, y, 12 + Math.sin(time * 6 + i) * 3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x + Math.sin(time + i) * 9, y - 26 - (time * 14 + i * 9) % 34, 13, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRain(ctx, W, H, time) {
  ctx.strokeStyle = 'rgba(160,205,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 173 + time * 260) % (W + 60)) - 30;
    const y = ((i * 311 + time * 720) % (H + 40)) - 20;
    ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 17);
  }
  ctx.stroke();
}

function drawFireworks(ctx, race, W, H, time) {
  for (const fw of race.fireworks) {
    const age = time - fw.born;
    if (age < 0 || age > 1.5) continue;
    const r = age * 190;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.5);
    ctx.fillStyle = fw.color;
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fw.x + Math.cos(a) * r, fw.y + Math.sin(a) * r + age * age * 60, 4, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// Blackout mask: darkness with headlight/lantern holes punched out (screen space).
export function drawBlackout(ctx, race, cam, W, H) {
  const off = drawBlackout.canvas || (drawBlackout.canvas = document.createElement('canvas'));
  off.width = W; off.height = H;
  const o = off.getContext('2d');
  o.clearRect(0, 0, W, H);
  o.fillStyle = `rgba(3,2,12,${race.night.dark})`;
  o.fillRect(0, 0, W, H);
  o.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => {
    const g = o.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.beginPath(); o.arc(x, y, r, 0, 7); o.fill();
  };
  for (const k of race.karts) {
    const p = worldToScreen(cam, k.x + Math.cos(k.a) * 90, k.y + Math.sin(k.a) * 90, W, H);
    hole(p.x, p.y, k.isPlayer ? 330 : 190, k.isPlayer ? 1 : 0.8);
  }
  for (const l of race.track.lanterns) {
    const p = worldToScreen(cam, l.x, l.y, W, H);
    if (p.x > -80 && p.x < W + 80 && p.y > -80 && p.y < H + 80) hole(p.x, p.y, 74, 0.75);
  }
  o.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
}

export function drawMinimap(ctx, race, x, y, w, h) {
  const { track } = race, b = track.bounds;
  const sx = w / (b.maxX - b.minX + 160), sy = h / (b.maxY - b.minY + 160);
  const s = Math.min(sx, sy);
  const px = wx => x + w / 2 + (wx - (b.minX + b.maxX) / 2) * s;
  const py = wy => y + h / 2 + (wy - (b.minY + b.maxY) / 2) * s;
  ctx.fillStyle = 'rgba(10,8,28,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,64,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  track.samples.forEach((sm, i) => i ? ctx.lineTo(px(sm.x), py(sm.y)) : ctx.moveTo(px(sm.x), py(sm.y)));
  ctx.closePath();
  ctx.strokeStyle = track.def.accent; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  for (const k of race.karts) {
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), k.isPlayer ? 7 : 5, 0, 7); ctx.fill();
    if (k.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
}

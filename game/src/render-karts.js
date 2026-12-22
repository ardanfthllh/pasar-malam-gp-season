// render-karts.js — draws the 9 karts: body, wheels, driver helmet, lantern tail-light,
// Sambal Boost flame, drift smoke, shield bubble, spin stars, rival nameplates and the
// player marker. Pure vector art in each rival's roster colour.

export function drawKart(ctx, k, time, showName) {
  ctx.save();
  ctx.translate(k.x, k.y);
  // Shadow + shield bubble under/over body.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(3, 7, 24, 14, 0, 0, 7); ctx.fill();
  ctx.rotate(k.a);
  if (k.drifting) {
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-18 - i * 9, (i % 2 ? 11 : -11), 7 + i * 3, 0, 7);
      ctx.fill();
    }
  }
  if (k.boosting) {
    const fl = 30 + Math.sin(time * 42 + k.id * 3) * 9;
    const grad = ctx.createLinearGradient(-16, 0, -16 - fl, 0);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.45, '#ff7a1f');
    grad.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-15, -8); ctx.lineTo(-16 - fl, 0); ctx.lineTo(-15, 8);
    ctx.closePath(); ctx.fill();
  }
  // Wheels.
  ctx.fillStyle = '#1b1b26';
  for (const [wx, wy] of [[11, -14], [11, 9], [-13, -14], [-13, 9]]) {
    ctx.beginPath(); ctx.roundRect(wx - 6, wy, 13, 6, 3); ctx.fill();
  }
  // Body + nose stripe.
  ctx.fillStyle = k.color;
  ctx.beginPath(); ctx.roundRect(-17, -12, 36, 24, 8); ctx.fill();
  ctx.fillStyle = k.dark;
  ctx.beginPath(); ctx.roundRect(6, -12, 13, 24, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-17, -3, 36, 6);
  // Seat + driver helmet + scarf.
  ctx.fillStyle = '#2b2140';
  ctx.beginPath(); ctx.roundRect(-12, -8, 14, 16, 5); ctx.fill();
  ctx.fillStyle = k.dark;
  ctx.beginPath(); ctx.arc(-3, 0, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill();
  ctx.strokeStyle = k.color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 3);
  ctx.quadraticCurveTo(-20, 6 + Math.sin(time * 9 + k.id) * 4, -28, 2 + Math.sin(time * 11 + k.id * 2) * 5);
  ctx.stroke();
  // Lantern tail-light + headlight glow.
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.arc(-18, 0, 4.5, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(78, -26); ctx.lineTo(78, 26);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  if (k.shieldTime > 0) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(k.x, k.y, 30 + Math.sin(time * 6) * 2.5, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', k.x, k.y - 34);
  }
  if (k.spinTime > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 7 + i * 2.1;
      ctx.fillText('✦', k.x + Math.cos(a) * 22, k.y - 18 + Math.sin(a) * 7);
    }
  }
  if (k.isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffb340';
    ctx.beginPath();
    ctx.moveTo(k.x - 10, k.y - 44 + bob);
    ctx.lineTo(k.x + 10, k.y - 44 + bob);
    ctx.lineTo(k.x, k.y - 30 + bob);
    ctx.closePath(); ctx.fill();
  } else if (showName) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(k.name).width + 16;
    ctx.fillStyle = 'rgba(10,8,28,0.68)';
    ctx.beginPath(); ctx.roundRect(k.x - w / 2, k.y - 52, w, 21, 9); ctx.fill();
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(k.x - w / 2 + 11, k.y - 41.5, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(k.name, k.x + 6, k.y - 37);
  }
}

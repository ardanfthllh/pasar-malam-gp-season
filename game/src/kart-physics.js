// kart-physics.js — arcade kart model shared by the player and all 8 AI rivals.
// Velocity-vector model: engine force along the nose, lateral velocity bled off by grip.
// Steering hard at speed breaks grip into a drift — drifting charges the Sambal Boost meter,
// and holding boost spends it for a flame-spitting surge. Off-road gravel, puddles, es-teh
// grip, shields, spins and firework gusts all feed into the same step function.

import { SAMPLES, nearestIndex } from './tracks-catalog.js';

export function makeKart(id, who, slot, stats, isPlayer) {
  return {
    id, name: who.name, stall: who.stall, color: who.color, dark: who.dark, line: who.line,
    isPlayer, stats,
    x: slot.x, y: slot.y, a: slot.a, vx: 0, vy: 0,
    idx: SAMPLES - 12, prog: -12, lap: 1, position: id + 1,
    boost: 35, boostTime: 0, drifting: false, driftTime: 0, driftChain: 0, driftGap: 0,
    item: null, shieldTime: 0, gripTime: 0, spinTime: 0, spinCause: '',
    satay: 0, cartHits: 0, finished: false, finishTime: 0, bestLap: 0, lapStart: 0,
    offroad: false, inPuddle: false, honk: 0, wheelie: 0,
    ai: null, // filled by ai-drivers.js for rivals
  };
}

export function speedOf(k) { return Math.hypot(k.vx, k.vy); }

// control: {throttle -1..1, steer -1..1, boost bool}
// env: {track, night, time, gust:{x,y,strength}|null, fx}
export function stepKart(k, control, dt, env) {
  const { track, night } = env;
  const fx = Math.cos(k.a), fy = Math.sin(k.a);
  let fwd = k.vx * fx + k.vy * fy;
  let lat = -k.vx * fy + k.vy * fx;
  const speed = Math.abs(fwd);

  if (k.spinTime > 0) {
    k.spinTime -= dt;
    k.a += dt * 11;
    fwd *= Math.max(0, 1 - dt * 3.2);
    lat *= Math.max(0, 1 - dt * 3.2);
    control = { throttle: 0, steer: 0, boost: false };
  }

  // Where are we on the circuit? Progress unwraps the sample index into race distance.
  const near = nearestIndex(track, k.x, k.y, k.idx);
  let dIdx = near.idx - k.idx;
  if (dIdx < -SAMPLES / 2) dIdx += SAMPLES;
  if (dIdx > SAMPLES / 2) dIdx -= SAMPLES;
  if (Math.abs(dIdx) < 60) k.prog += dIdx;
  k.idx = near.idx;
  k.offroad = near.dist > track.def.width / 2 - 8;
  k.inPuddle = night.puddles && track.puddles.some(p => (p.x - k.x) ** 2 + (p.y - k.y) ** 2 < p.r * p.r);

  // Steering: sharper when drifting, numb at a standstill, reversed in reverse.
  const steerAuthority = Math.min(1, speed / 130) * (fwd < -4 ? -1 : 1);
  const wantsDrift = Math.abs(control.steer) > 0.55 && speed > k.stats.top * 0.52 && fwd > 0;
  k.drifting = wantsDrift && k.spinTime <= 0;
  const turnRate = (k.drifting ? 2.55 : 1.95) * steerAuthority;
  k.a += control.steer * turnRate * dt;

  // Grip: lateral slide decays; drift, rain, puddles and gravel all loosen it.
  let grip = k.stats.grip * night.gripMul;
  if (k.gripTime > 0) grip *= 1.45;
  if (k.drifting) grip *= 0.34;
  if (k.inPuddle) grip *= 0.42;
  if (k.offroad) grip *= 0.8;
  lat *= Math.exp(-grip * dt);

  // Engine, brake/reverse, drag, gravel.
  const boosting = (control.boost && k.boost > 1 && fwd > 10) || k.boostTime > 0;
  k.boosting = boosting && k.spinTime <= 0;
  if (control.boost && k.boost > 1 && fwd > 10) k.boost = Math.max(0, k.boost - dt * 42);
  if (k.boostTime > 0) k.boostTime -= dt;
  const topSpeed = k.stats.top * (k.offroad ? 0.55 : 1) + (k.boosting ? 120 : 0);
  if (control.throttle > 0) {
    const pull = k.stats.accel * (1 - Math.max(0, fwd) / (topSpeed * 1.25));
    fwd += (pull * control.throttle + (k.boosting ? k.stats.boostPow : 0)) * dt;
  } else if (control.throttle < 0) {
    fwd += (fwd > 12 ? -520 : -190) * dt;
  }
  if (k.boosting && control.throttle <= 0) fwd += k.stats.boostPow * 0.7 * dt;
  fwd -= fwd * (k.offroad ? 0.85 : 0.22) * dt;
  fwd = Math.max(-120, Math.min(topSpeed + 60, fwd));

  // Drift charges Sambal Boost (double on drizzle nights — sliding is the skill there).
  if (k.drifting) {
    k.driftTime += dt;
    k.driftGap = 0;
    const rate = 26 * k.stats.drift * (night.id === 'drizzle' ? 2 : 1);
    k.boost = Math.min(k.stats.boostCap, k.boost + rate * dt);
    if (env.fx && Math.random() < 0.7) env.fx.spark(k);
  } else if (k.driftTime > 0) {
    k.driftGap += dt;
    if (k.driftGap > 0.9) { k.driftTime = 0; k.driftGap = 0; }
  }
  if (k.shieldTime > 0) k.shieldTime -= dt;
  if (k.gripTime > 0) k.gripTime -= dt;
  if (k.honk > 0) k.honk -= dt;

  // Firework gust shove (festival nights).
  let gx = 0, gy = 0;
  if (env.gust && env.gust.strength > 0) { gx = env.gust.x * env.gust.strength; gy = env.gust.y * env.gust.strength; }

  const nfx = Math.cos(k.a), nfy = Math.sin(k.a);
  k.vx = nfx * fwd - nfy * lat + gx * dt;
  k.vy = nfy * fwd + nfx * lat + gy * dt;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  k.fwdSpeed = fwd;
  return k;
}

// Kart-vs-kart bumps: soft circle push-apart, faster kart keeps its line (aggression helps).
export function bumpKarts(karts, fx) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 > 34 * 34 || d2 === 0) continue;
    const d = Math.sqrt(d2), push = (34 - d) / 2, ux = dx / d, uy = dy / d;
    const aAggro = a.ai ? a.ai.aggro : 0.5, bAggro = b.ai ? b.ai.aggro : 0.5;
    a.x -= ux * push * (1.25 - aAggro * 0.5); a.y -= uy * push * (1.25 - aAggro * 0.5);
    b.x += ux * push * (1.25 - bAggro * 0.5); b.y += uy * push * (1.25 - bAggro * 0.5);
    const rel = Math.abs(speedOf(a) - speedOf(b));
    if (rel > 150 && fx) fx.thud(a.isPlayer || b.isPlayer);
  }
}

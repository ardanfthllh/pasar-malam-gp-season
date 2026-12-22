// ai-drivers.js — how the 8 named rivals actually drive.
// Each rival aims at a look-ahead point on the centreline with a personal lateral line,
// brakes for curvature by bravery, drifts through fast corners to charge Sambal Boost,
// spends boost on straights by temperament, uses items, occasionally makes a mistake
// (lift-off or a wobble), blocks when aggressive, and gets mild rubber-banding so the
// pack stays in the fight without ever feeling scripted.

import { SAMPLES } from './tracks-catalog.js';
import { speedOf } from './kart-physics.js';

export function attachAi(kart, rival, rng) {
  kart.ai = {
    ...rival,
    lineOffset: (rng() - 0.5) * 0.5,   // personal racing line, fraction of half-width
    phase: rng() * Math.PI * 2,
    mistakeTimer: 4 + rng() * 10,
    mistakeTime: 0,
    itemTimer: 2 + rng() * 5,
    baseTop: kart.stats.top,
  };
  return kart;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Returns a control {throttle, steer, boost, useItem} for one rival this tick.
export function aiControl(kart, race, dt, rng) {
  const ai = kart.ai, track = race.track;
  const speed = speedOf(kart);
  const lookAhead = Math.round(14 + speed * 0.055);
  const targetIdx = (kart.idx + lookAhead) % SAMPLES;
  const s = track.samples[targetIdx];

  // Racing line: personal offset, drifting wide before corners, blocking if aggressive
  // and someone is right behind.
  let lateral = ai.lineOffset * track.def.width * 0.5
    + Math.sin(race.time * 0.35 + ai.phase) * track.def.width * 0.10;
  const behind = race.karts.some(o => o !== kart && kart.prog - o.prog > 0 && kart.prog - o.prog < 16
    && Math.abs(o.x - kart.x) + Math.abs(o.y - kart.y) < 150);
  if (behind && ai.aggro > 0.55) lateral *= 0.25; // slam the door: take the middle
  const tx = s.x + s.nx * lateral, ty = s.y + s.ny * lateral;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleDiff(want, kart.a);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner speed from worst curvature in the braking zone, scaled by bravery.
  let worstCurve = 0;
  for (let k = 6; k < 46; k += 5) {
    worstCurve = Math.max(worstCurve, track.samples[(kart.idx + k) % SAMPLES].curve);
  }
  // Mild rubber-banding around the player's progress keeps the season honest but close.
  const gap = kart.prog - race.karts[0].prog;
  const band = Math.max(-0.045, Math.min(0.05, -gap * 0.00035));
  const topHere = ai.baseTop * ai.top * (1 + band);
  const cornerSpeed = topHere * Math.max(0.34, 1 - worstCurve * (1.55 - ai.corner * 0.55));
  let throttle = speed < cornerSpeed ? 1 : (speed > cornerSpeed * 1.18 ? -0.55 : 0.15);

  // Drift habit: committed rivals hold full lock through fast bends to farm boost.
  const inFastCorner = worstCurve > 0.16 && speed > topHere * 0.55;
  const steerOut = inFastCorner && ai.drift > 0.6
    ? Math.sign(steer || 1) * Math.min(1, Math.abs(steer) + ai.drift * 0.35)
    : steer;

  // Boost on straights when the meter is worth spending, by temperament.
  const onStraight = worstCurve < 0.10;
  const boost = onStraight && kart.boost > 55 - ai.boost * 30 && speed > topHere * 0.6;

  // Mistakes: brief lift-off / wobble, rarer for the careful veterans.
  ai.mistakeTimer -= dt;
  if (ai.mistakeTimer <= 0) {
    ai.mistakeTimer = 6 + rng() * 14;
    if (rng() < ai.mistake * 22) ai.mistakeTime = 0.7 + rng() * 0.8;
  }
  let steerFinal = steerOut;
  if (ai.mistakeTime > 0) {
    ai.mistakeTime -= dt;
    throttle = Math.min(throttle, 0.1);
    steerFinal = Math.max(-1, Math.min(1, steerOut + Math.sin(race.time * 17 + ai.phase) * 0.5));
  }

  // Item appetite.
  ai.itemTimer -= dt;
  let useItem = false;
  if (kart.item && ai.itemTimer <= 0) {
    useItem = rng() < ai.item;
    ai.itemTimer = 2.5 + rng() * 5;
  }
  if (kart.finished) throttle = 0.55; // cool-down lap after the flag
  return { throttle, steer: steerFinal, boost, useItem };
}

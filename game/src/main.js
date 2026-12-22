// main.js — Pasar Malam GP: a six-track night-market kart season.
// State machine: title -> garage (refits) -> track select -> race -> results -> garage...,
// champion podium after round 6. The race loop runs player + 8 AI rivals through the shared
// kart physics: drift to charge Sambal Boost, satay lines, item boxes, food carts, puddles,
// crowd crossings, firework gusts and blackout headlights, under 4 rotating night weathers.
// Screenshot scenes (?shot=race|garage|tracks|season) are seeded in shots.js.

import { TRACKS, buildTrack, makeRng, SAMPLES } from './tracks-catalog.js';
import { RIVALS, PLAYER } from './rivals-roster.js';
import { freshGarage, kartStats, buyOrEquip } from './refit-garage.js';
import { rollBoxItem, useItem, spinKart } from './items-and-hazards.js';
import { nightForRace } from './weather-nights.js';
import { freshSeason, scoreRace, standings, ordinal } from './season-points.js';
import { freshCounters, checkFeats } from './feats-achievements.js';
import { makeKart, stepKart, bumpKarts, speedOf } from './kart-physics.js';
import { attachAi, aiControl } from './ai-drivers.js';
import { drawWorld, drawBlackout, crowdPos, worldToScreen } from './render-market.js';
import { drawKart } from './render-karts.js';
import { drawHud } from './hud.js';
import { drawTitle, drawTracks, drawGarage, drawSeason, drawResults, drawChampion, drawPause } from './screens.js';
import { makeInput, playerControl } from './input.js';
import { makeSound } from './sound-synth.js';
import { setupShot } from './shots.js';

const W = 1280, H = 800;
const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = makeInput(canvas);
const sound = makeSound();
const params = new URLSearchParams(location.search);

export const G = {
  screen: 'title',
  time: 0,
  seed: Number(params.get('seed')) || 7,
  rng: makeRng(Number(params.get('seed')) || 7),
  season: freshSeason([PLAYER.name, ...RIVALS.map(r => r.name)]),
  garage: freshGarage(),
  counters: freshCounters(),
  unlocked: {},
  trackSel: 0,
  garageSel: { slot: 0, tier: 0 },
  garageMsg: '',
  resultsMsg: '',
  race: null,
  cam: { x: 0, y: 0, zoom: 1 },
  particles: [],
  toast: null,
  paused: false,
  shotMode: params.get('shot'),
  returnScreen: 'garage',
};

export function toast(text, secs = 2.6) {
  G.toast = { text, until: G.time + secs };
  if (status) status.textContent = text;
}

const fx = {
  spark(k) {
    G.particles.push({
      x: k.x - Math.cos(k.a) * 16, y: k.y - Math.sin(k.a) * 16,
      vx: -k.vx * 0.25 + (Math.random() - 0.5) * 90, vy: -k.vy * 0.25 + (Math.random() - 0.5) * 90,
      life: 0.4, color: '#ffd166', r: 3.5,
    });
  },
  burst(k, color) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
      G.particles.push({ x: k.x, y: k.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.65, color, r: 4 });
    }
  },
  thud(isPlayer) { if (isPlayer) sound.thud(); },
};

// ---------------------------------------------------------------- race setup
export function startRace(trackIdx, opts = {}) {
  const def = TRACKS[trackIdx];
  const track = buildTrack(def, G.seed + G.season.round * 17 + trackIdx);
  const night = opts.night || nightForRace(G.seed, G.season.round + trackIdx);
  const rng = makeRng(G.seed * 31 + trackIdx * 101 + G.season.round * 7);
  const karts = [];
  // Grid order: rivals shuffled by season standing (leaders up front), player 5th.
  const rivalOrder = standings(G.season).filter(r => r.id !== 0).map(r => r.id - 1);
  const gridIds = [...rivalOrder.slice(0, 4), -1, ...rivalOrder.slice(4)];
  gridIds.forEach((rid, slot) => {
    const slotPos = track.grid[slot];
    if (rid === -1) {
      const kart = makeKart(0, PLAYER, slotPos, kartStats(G.garage), true);
      karts[0] = kart;
    } else {
      const rival = RIVALS[rid];
      const stats = { top: 372, accel: 300, grip: 7.2, drift: 1.0, boostCap: 100, boostPow: 330 };
      const kart = makeKart(rid + 1, rival, slotPos, stats, false);
      attachAi(kart, rival, rng);
      karts[rid + 1] = kart;
    }
  });
  for (const k of karts) { k.idx = SAMPLES - 14; k.prog = -14 - (8 - gridIds.indexOf(k.id === 0 ? -1 : k.id - 1)) * 2; }
  G.race = {
    track, trackIdx, night, karts, order: [...karts],
    slicks: [], fireworks: [], time: 0, countdown: opts.countdown ?? 3.2, goFlash: 0,
    gust: null, gustTimer: 5, endTimer: -1, scored: false, rng,
    playerWorstPos: 9, playerDriftEpisodes: 0, wasDrifting: false, beeped: 4,
    autopilot: !!opts.autopilot,
  };
  G.cam = { x: karts[0].x, y: karts[0].y, zoom: 1.02 };
  G.particles = [];
  G.paused = false;
  G.screen = 'race';
  toast(`${def.name} — ${night.name}`, 3);
  return G.race;
}

// ---------------------------------------------------------------- race update
export function updateRace(dt) {
  const race = G.race;
  if (!race) return;
  const player = race.karts[0];

  if (race.countdown > 0) {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown);
    if (n !== race.beeped && n >= 1) { race.beeped = n; sound.beep(false); }
    if (race.countdown <= 0) { race.goFlash = 0.9; sound.beep(true); }
    updateCamera(dt);
    return;
  }
  if (race.goFlash > 0) race.goFlash -= dt;
  race.time += dt;

  // Festival firework gusts.
  if (race.night.gusts) {
    race.gustTimer -= dt;
    if (race.gustTimer <= 0) {
      race.gustTimer = 5.5 + race.rng() * 4;
      const a = race.rng() * Math.PI * 2;
      race.gust = { x: Math.cos(a), y: Math.sin(a), strength: 260, life: 1.15 };
      race.fireworks.push({
        x: 140 + race.rng() * (W - 280), y: 90 + race.rng() * 300,
        born: G.time, color: ['#ffd166', '#ff5a8a', '#7ee0c3', '#5cc8ff'][Math.floor(race.rng() * 4)],
      });
      if (player && !player.finished) toast('Firework gust!', 1.4);
    }
    if (race.gust) {
      race.gust.life -= dt;
      race.gust.strength = 260 * Math.max(0, race.gust.life / 1.15);
      if (race.gust.life <= 0) race.gust = null;
    }
  }

  const env = { track: race.track, night: race.night, time: race.time, gust: race.gust, fx };
  for (const kart of race.karts) {
    let control;
    if (kart.isPlayer && !race.autopilot) {
      const screen = worldToScreen(G.cam, kart.x, kart.y, W, H);
      control = playerControl(input, kart, screen);
      if (input.consume('KeyE') || input.consume('ControlLeft') || input.buttons.item) {
        const msg = useItem(kart, race, fx);
        if (msg) { toast(msg); sound.boost(); }
        input.buttons.item = false;
      }
      if (control.boost && kart.boost > 1 && !kart.boosting) sound.boost();
    } else {
      if (!kart.ai) attachAi(kart, { ...RIVALS[2], top: 0.99, aggro: 0.4 }, race.rng);
      control = aiControl(kart, race, dt, race.rng);
      if (control.useItem && kart.item) useItem(kart, race, fx);
    }
    stepKart(kart, control, dt, env);
    kart.lap = Math.max(1, Math.floor(kart.prog / SAMPLES) + 1);
    if (!kart.finished && kart.prog >= race.track.def.laps * SAMPLES) {
      kart.finished = true;
      kart.finishTime = race.time;
      if (kart.isPlayer) {
        toast(`FINISHED ${ordinal(kart.position).toUpperCase()}!`, 3.4);
        sound.fanfare();
        race.endTimer = 7;
      }
    }
  }
  bumpKarts(race.karts, fx);
  handlePickupsAndHazards(dt);

  // Live order + player bookkeeping for feats.
  race.order = [...race.karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished ? a.finishTime - b.finishTime : b.prog - a.prog));
  race.order.forEach((k, i) => k.position = i + 1);
  if (race.time > 4 && !player.finished) {
    race.playerWorstPos = Math.max(race.playerWorstPos, player.position);
  }
  if (player.drifting && !race.wasDrifting) race.playerDriftEpisodes++;
  race.wasDrifting = player.drifting;
  G.counters.driftTime += player.drifting ? dt : 0;
  G.counters.bestDriftChain = Math.max(G.counters.bestDriftChain, race.playerDriftEpisodes);
  announceFeats();

  // Race end: everyone home, or a grace period after the player finishes.
  const allDone = race.karts.every(k => k.finished);
  if (race.endTimer > 0) race.endTimer -= dt;
  if (!race.scored && (allDone || (player.finished && race.endTimer <= 0))) finishRace();

  updateCamera(dt);
  sound.engine(Math.min(1, speedOf(player) / 430), player.drifting, player.boosting);
}

function handlePickupsAndHazards(dt) {
  const race = G.race, track = race.track;
  for (const box of track.boxes) if (box.taken > 0) box.taken -= dt;
  for (const slick of race.slicks) slick.age += dt;
  race.slicks = race.slicks.filter(s => s.age < 26);

  for (const kart of race.karts) {
    // Satay skewers.
    for (const s of track.satay) {
      if (!s.got && (s.x - kart.x) ** 2 + (s.y - kart.y) ** 2 < 30 ** 2) {
        s.got = true;
        kart.satay++;
        kart.boost = Math.min(kart.stats.boostCap, kart.boost + 14);
        if (kart.isPlayer) {
          G.counters.satay++;
          sound.satay();
          fx.burst(kart, '#ffb340');
        }
      }
    }
    // Item boxes.
    if (!kart.item) for (const box of track.boxes) {
      if (box.taken <= 0 && (box.x - kart.x) ** 2 + (box.y - kart.y) ** 2 < 34 ** 2) {
        box.taken = 6;
        kart.item = rollBoxItem(race.rng, kart.position - 1, race.karts.length);
        if (kart.isPlayer) { sound.box(); toast('Item box! Press E to use it.', 1.8); }
        break;
      }
    }
    // Food carts: solid, bouncy, honk-worthy.
    for (const cart of track.carts) {
      const dx = kart.x - cart.x, dy = kart.y - cart.y, d2 = dx * dx + dy * dy;
      if (d2 < 40 ** 2 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        kart.x = cart.x + dx / d * 40;
        kart.y = cart.y + dy / d * 40;
        kart.vx = dx / d * 130; kart.vy = dy / d * 130;
        if (kart.honk <= 0) {
          kart.honk = 0.8;
          kart.cartHits++;
          if (kart.isPlayer) { sound.honk(); toast('Gerobak! Watch the food carts!', 1.5); }
        }
      }
    }
    // Banana-leaf slicks.
    for (const slick of race.slicks) {
      if (slick.owner === kart.id && slick.age < 1.2) continue;
      if ((slick.x - kart.x) ** 2 + (slick.y - kart.y) ** 2 < 30 ** 2 && speedOf(kart) > 90) {
        const result = spinKart(kart, fx, 'slick');
        if (result === 'spun') {
          if (kart.isPlayer) { sound.spin(); toast('Daun pisang! You spun!', 1.8); }
          if (slick.owner === 0 && !kart.isPlayer) {
            G.counters.slickHits++;
            toast(`Your slick spun ${kart.name}!`, 2);
          }
        } else if (result === 'shielded' && kart.isPlayer) {
          toast('Star lantern ate the slick!', 1.8);
        }
        slick.age = 99;
      }
    }
    // Crowd crossings: market-goers amble across; threading past them is free, hitting
    // one costs speed and dignity.
    for (const c of track.crossings) {
      for (let i = 0; i < 2; i++) {
        const p = crowdPos(c, track.def.width, race.time, i);
        if ((p.x - kart.x) ** 2 + (p.y - kart.y) ** 2 < 26 ** 2 && kart.honk <= 0) {
          kart.honk = 0.9;
          kart.vx *= 0.45; kart.vy *= 0.45;
          if (kart.isPlayer) { sound.honk(); toast('Permisi! Crowd crossing!', 1.5); }
        }
      }
    }
  }
}

function announceFeats() {
  for (const feat of checkFeats(G.counters, G.unlocked)) {
    toast(`FEAT: ${feat.name}`, 3);
    sound.coin();
  }
}

function finishRace() {
  const race = G.race, player = race.karts[0];
  race.scored = true;
  const order = race.order.map(k => k.id);
  const satayCounts = race.karts.map(k => k.satay);
  const { playerCoins, satayKing } = scoreRace(G.season, race.track.def.id, race.night.id, order, satayCounts);
  const satayCoins = player.satay * 4 * race.night.satayMul;
  G.garage.coins += playerCoins + satayCoins;

  const pos = order.indexOf(0) + 1;
  if (pos === 1) { G.counters.wins++; if (race.night.id === 'drizzle') G.counters.rainWins++; }
  if (pos <= 3) G.counters.podiums++;
  if (player.cartHits === 0) G.counters.cleanRaces++;
  if (race.playerWorstPos >= 9 && pos <= 3) G.counters.comebacks++;
  const idx = order.indexOf(0);
  const neighbours = [race.order[idx - 1], race.order[idx + 1]].filter(Boolean);
  if (neighbours.some(k => Math.abs((k.finishTime || race.time) - player.finishTime) < 0.5)) {
    G.counters.photoFinishes++;
  }
  if (G.season.champion === 0) G.counters.seasonTitles++;
  announceFeats();

  G.resultsMsg = `You finished ${ordinal(pos)} · +${playerCoins} coins` +
    (satayCoins ? ` + ${satayCoins} satay coins` : '') +
    (satayKing === 0 ? ' · Satay King bonus point!' : '');
  sound.engineOff();
  G.screen = 'results';
}

function updateCamera(dt) {
  const player = G.race.karts[0];
  const look = 0.32;
  const tx = player.x + player.vx * look, ty = player.y + player.vy * look;
  const k = 1 - Math.exp(-dt * 4.2);
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
  const targetZoom = 1.06 - Math.min(0.2, speedOf(player) / 2400);
  G.cam.zoom += (targetZoom - G.cam.zoom) * k;
}

// ---------------------------------------------------------------- menus
function nextUnracedTrack() {
  const idx = TRACKS.findIndex(t => !G.season.doneTracks[t.id]);
  return idx === -1 ? 0 : idx;
}

function newSeason() {
  G.season = freshSeason([PLAYER.name, ...RIVALS.map(r => r.name)]);
  G.counters = freshCounters();
  G.trackSel = 0;
  G.screen = 'garage';
  G.garageMsg = 'New season! Refit, then pick tonight’s circuit.';
}

function updateMenus() {
  const enter = input.consume('Enter') || input.consume('Space');
  if (G.screen === 'title') {
    if (enter || input.clicked) { sound.unlock(); G.screen = 'garage'; }
  } else if (G.screen === 'garage') {
    if (input.consume('ArrowUp') || input.consume('KeyW')) G.garageSel.slot = (G.garageSel.slot + 3) % 4;
    if (input.consume('ArrowDown') || input.consume('KeyS')) G.garageSel.slot = (G.garageSel.slot + 1) % 4;
    if (input.consume('ArrowLeft') || input.consume('KeyA')) G.garageSel.tier = (G.garageSel.tier + 3) % 4;
    if (input.consume('ArrowRight') || input.consume('KeyD')) G.garageSel.tier = (G.garageSel.tier + 1) % 4;
    if (enter) {
      G.garageMsg = buyOrEquip(G.garage, G.garageSel.slot, G.garageSel.tier);
      sound.coin();
    }
    if (input.consume('KeyR')) { G.trackSel = nextUnracedTrack(); G.screen = 'tracks'; }
    if (input.consume('KeyT')) { G.returnScreen = 'garage'; G.screen = 'season'; }
  } else if (G.screen === 'tracks') {
    if (input.consume('ArrowLeft') || input.consume('KeyA')) G.trackSel = (G.trackSel + 5) % 6;
    if (input.consume('ArrowRight') || input.consume('KeyD')) G.trackSel = (G.trackSel + 1) % 6;
    if (input.consume('ArrowUp') || input.consume('KeyW')) G.trackSel = (G.trackSel + 3) % 6;
    if (input.consume('ArrowDown') || input.consume('KeyS')) G.trackSel = (G.trackSel + 3) % 6;
    if (input.consume('KeyG')) G.screen = 'garage';
    if (input.consume('KeyT')) { G.returnScreen = 'tracks'; G.screen = 'season'; }
    if (enter) {
      if (G.season.doneTracks[TRACKS[G.trackSel].id]) {
        G.trackSel = nextUnracedTrack();
      } else {
        sound.unlock();
        startRace(G.trackSel);
      }
    }
  } else if (G.screen === 'season') {
    if (enter || input.consume('KeyR')) G.screen = G.returnScreen === 'season' ? 'tracks' : G.returnScreen;
    if (input.consume('KeyG')) G.screen = 'garage';
  } else if (G.screen === 'results') {
    if (enter || input.clicked) {
      if (G.season.round >= 6) G.screen = 'champion';
      else { G.screen = 'garage'; G.garageMsg = 'Spend those coins, then race again (R).'; }
    }
  } else if (G.screen === 'champion') {
    if (enter || input.clicked) newSeason();
  }
}

// ---------------------------------------------------------------- render
function drawRace() {
  const race = G.race;
  drawWorld(ctx, race, G.cam, W, H, G.time);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(G.cam.zoom, G.cam.zoom);
  ctx.translate(-G.cam.x, -G.cam.y);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, G.time, true);
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.8);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (race.night.dark > 0.3) drawBlackout(ctx, race, G.cam, W, H);
  drawHud(ctx, G, W, H);
  if (G.paused) drawPause(ctx, G, W, H);
}

function draw() {
  if (G.screen === 'title') drawTitle(ctx, G, W, H);
  else if (G.screen === 'garage') drawGarage(ctx, G, W, H);
  else if (G.screen === 'tracks') drawTracks(ctx, G, W, H);
  else if (G.screen === 'season') drawSeason(ctx, G, W, H);
  else if (G.screen === 'race') drawRace();
  else if (G.screen === 'results') drawResults(ctx, G, W, H);
  else if (G.screen === 'champion') drawChampion(ctx, G, W, H);
  if (sound.muted) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', W - 20, H - 16);
    ctx.textAlign = 'left';
  }
}

// ---------------------------------------------------------------- main loop
if (G.shotMode) setupShot(G, { startRace, updateRace, toast });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (G.frozen) { draw(); requestAnimationFrame(frame); return; }
  G.time += dt;
  if (input.consume('KeyM')) toast(sound.toggleMute() ? 'Muted' : 'Sound on', 1.2);
  if (G.screen === 'race') {
    if (input.consume('KeyP') || input.consume('Escape')) G.paused = !G.paused;
    if (G.paused) {
      if (input.consume('KeyR')) { G.paused = false; startRace(G.race.trackIdx); }
      if (input.consume('KeyQ')) { G.paused = false; sound.engineOff(); G.screen = 'garage'; }
    } else {
      // Fixed-ish substeps keep kart bumps stable at any refresh rate.
      const steps = Math.max(1, Math.round(dt / (1 / 120)));
      for (let i = 0; i < steps; i++) updateRace(dt / steps);
    }
  } else {
    sound.music(dt, G.screen !== 'results');
    updateMenus();
  }
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

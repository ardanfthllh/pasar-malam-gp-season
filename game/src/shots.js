// shots.js — deterministic screenshot scenes for shots.json (?shot=race|garage|tracks|season).
// Each scene seeds a believable mid-season state — refits bought, rounds banked, feats lit —
// then freezes time so the four marketing shots are stable: mid-race action with the full
// HUD, the refit garage, the six-circuit map, and the season table with feats. The race
// scene genuinely simulates ~24 seconds of autopilot racing before freezing, so karts,
// nameplates, satay and the position tower are exactly where real play puts them.

import { TRACKS } from './tracks-catalog.js';
import { scoreRace } from './season-points.js';
import { checkFeats } from './feats-achievements.js';

function seedMidSeason(G, rounds) {
  // A plausible season so far: Dewi and Bu Sari strong, you in the fight.
  const orders = [
    [3, 0, 1, 5, 2, 7, 4, 8, 6],
    [0, 3, 6, 1, 8, 2, 5, 4, 7],
    [1, 6, 0, 3, 4, 8, 2, 7, 5],
    [6, 1, 3, 0, 5, 2, 8, 4, 7],
  ];
  const satay = [
    [4, 6, 2, 3, 1, 5, 2, 0, 3],
    [7, 3, 4, 2, 5, 1, 3, 2, 0],
    [5, 2, 6, 4, 3, 0, 2, 5, 1],
    [3, 5, 2, 6, 1, 4, 0, 3, 2],
  ];
  for (let r = 0; r < rounds; r++) {
    scoreRace(G.season, TRACKS[r].id, ['clear', 'drizzle', 'festival', 'blackout'][r], orders[r], satay[r]);
  }
  G.garage.coins = 385;
  G.garage.owned = [
    [true, true, true, false],
    [true, true, false, false],
    [true, true, true, false],
    [true, true, false, false],
  ];
  G.garage.equipped = [2, 1, 2, 1];
  Object.assign(G.counters, {
    driftTime: 42, bestDriftChain: 7, satay: 19, wins: 1, podiums: 3,
    photoFinishes: 1, cleanRaces: 1, slickHits: 2,
  });
  checkFeats(G.counters, G.unlocked);
}

export function setupShot(G, api) {
  const mode = G.shotMode;
  G.time = 12.4; // pleasant lantern phase for every still
  if (mode === 'race') {
    seedMidSeason(G, 2);
    // Round 3 at the Ferris Wheel under festival fireworks, autopilot at the wheel.
    const race = api.startRace(2, { countdown: 0, autopilot: true });
    race.night = { ...race.night, id: 'festival', name: 'Festival Fireworks', gusts: true, satayMul: 2, dark: 0, sky: '#1c0f33', gripMul: 1, puddles: false };
    for (let i = 0; i < 60 * 19; i++) api.updateRace(1 / 60);
    // Keep simulating until the player is at full chat in the pack (not parked on a cart).
    let extra = 0;
    while (Math.hypot(race.karts[0].vx, race.karts[0].vy) < 240 && extra < 60 * 22) {
      api.updateRace(1 / 60);
      extra++;
    }
    race.karts[0].boost = 68;
    race.karts[0].drifting = true;
    race.karts[0].boosting = true;
    race.karts[0].item = 'chili';
    api.toast('DRIFTING — SAMBAL CHARGING!', 99);
    G.toast.until = Infinity;
  } else if (mode === 'garage') {
    seedMidSeason(G, 2);
    G.screen = 'garage';
    G.garageSel = { slot: 2, tier: 3 };
    G.garageMsg = 'Galon Cabe fitted! (-280 coins)';
  } else if (mode === 'tracks') {
    seedMidSeason(G, 2);
    G.screen = 'tracks';
    G.trackSel = 2;
  } else if (mode === 'season') {
    seedMidSeason(G, 4);
    G.screen = 'season';
    G.returnScreen = 'tracks';
  } else {
    return;
  }
  G.frozen = true; // main loop renders this exact state; nothing advances
}

// feats-achievements.js — 12 season feats, tracked live and shown on the season screen.
// Counters accumulate across the whole season (drift time, satay, slick hits, comebacks...)
// and each feat unlocks the moment its condition is met, with a toast in the race HUD.

const F = (id, name, blurb, check) => ({ id, name, blurb, check });

export const FEATS = [
  F('first-drift', 'First Sambal Drift', 'Drift once and feel the heat.', c => c.driftTime >= 1),
  F('drift-chain', 'Sambal Chain x5', 'Chain 5 drifts in one race.', c => c.bestDriftChain >= 5),
  F('satay-10', 'Satay Collector', 'Collect 10 satay skewers.', c => c.satay >= 10),
  F('satay-40', 'Sate Sultan', 'Collect 40 satay skewers.', c => c.satay >= 40),
  F('first-win', 'Pasar Champion (Once)', 'Win a season race.', c => c.wins >= 1),
  F('podium-3', 'Podium Regular', 'Finish on the podium 3 times.', c => c.podiums >= 3),
  F('photo', 'Photo Finish', 'Finish within 0.5s of the kart ahead or behind.', c => c.photoFinishes >= 1),
  F('clean', 'Clean Night', 'Finish a race without hitting a food cart.', c => c.cleanRaces >= 1),
  F('comeback', 'Comeback Kid', 'From last place to the podium in one race.', c => c.comebacks >= 1),
  F('slick-hit', 'Banana-Leaf Bandit', 'Spin a rival with your daun pisang.', c => c.slickHits >= 1),
  F('rain-win', 'Rain Dancer', 'Win a drizzle-night race.', c => c.rainWins >= 1),
  F('champion', 'Grand Pasar Champion', 'Win the six-race season.', c => c.seasonTitles >= 1),
];

export function freshCounters() {
  return {
    driftTime: 0, bestDriftChain: 0, satay: 0, wins: 0, podiums: 0, photoFinishes: 0,
    cleanRaces: 0, comebacks: 0, slickHits: 0, rainWins: 0, seasonTitles: 0,
  };
}

// Returns newly unlocked feats (and marks them) given the season counters.
export function checkFeats(counters, unlocked) {
  const fresh = [];
  for (const feat of FEATS) {
    if (!unlocked[feat.id] && feat.check(counters)) {
      unlocked[feat.id] = true;
      fresh.push(feat);
    }
  }
  return fresh;
}

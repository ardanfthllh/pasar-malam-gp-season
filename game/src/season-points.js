// season-points.js — the six-race championship: points, coins, standings, champion.
// Points per finish for the 9-kart field: 12-9-7-5-4-3-2-1-0, plus a satay bonus point for
// the skewer king of each race. Coins fund garage refits. Standings sort by points, then
// wins, then podiums — so a tie on points is settled by who actually won races.

export const POINTS_TABLE = [12, 9, 7, 5, 4, 3, 2, 1, 0];
export const COINS_TABLE = [160, 120, 95, 75, 60, 48, 38, 30, 22];
export const SEASON_RACES = 6;

export function freshSeason(names) {
  return {
    round: 0,               // races completed
    doneTracks: {},         // trackId -> player finish position
    table: names.map((name, i) => ({
      id: i, name, points: 0, wins: 0, podiums: 0, satay: 0, bestFinish: 99,
    })),
    history: [],            // {track, night, order:[ids], playerPos}
    champion: null,
  };
}

// Score one finished race. `order` is kart ids in finish order, `satayCounts` per id.
export function scoreRace(season, trackId, nightId, order, satayCounts) {
  const satayKing = satayCounts.indexOf(Math.max(...satayCounts));
  order.forEach((id, pos) => {
    const row = season.table[id];
    row.points += POINTS_TABLE[pos] || 0;
    if (id === satayKing && satayCounts[id] > 0) row.points += 1;
    if (pos === 0) row.wins++;
    if (pos < 3) row.podiums++;
    row.satay += satayCounts[id] || 0;
    row.bestFinish = Math.min(row.bestFinish, pos + 1);
  });
  season.doneTracks[trackId] = order.indexOf(0) + 1;
  season.history.push({ track: trackId, night: nightId, order: [...order], playerPos: order.indexOf(0) + 1 });
  season.round++;
  if (season.round >= SEASON_RACES) season.champion = standings(season)[0].id;
  return { satayKing, playerCoins: COINS_TABLE[order.indexOf(0)] || 20 };
}

export function standings(season) {
  return [...season.table].sort((a, b) =>
    b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || a.bestFinish - b.bestFinish);
}

export function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}

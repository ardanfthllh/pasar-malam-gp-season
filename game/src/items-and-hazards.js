// items-and-hazards.js — 5 pickup items and the market hazards they interact with.
// Satay skewers line the racing line (points + boost + coins). Item boxes deal one of the
// other four: Cabe Rawit (instant boost burst), Es Teh (cooling grip), Daun Pisang slick
// (dropped hazard that spins rivals), Lampion Bintang shield (blocks one spin/bump).
// Hazards: solid food carts, rain puddles, crowd crossings, dropped slicks, firework gusts.

export const ITEMS = {
  satay:  { name: 'Sate Ayam',     icon: 'SAT', color: '#ffb340', blurb: '+points, +boost, +coins' },
  chili:  { name: 'Cabe Rawit',    icon: 'CAB', color: '#ff4d4d', blurb: 'Instant sambal burst' },
  esteh:  { name: 'Es Teh',        icon: 'TEH', color: '#5cc8ff', blurb: 'Iced-tea grip for 6s' },
  slick:  { name: 'Daun Pisang',   icon: 'DAU', color: '#9be15d', blurb: 'Drop a banana-leaf slick' },
  shield: { name: 'Lampion Bintang', icon: 'BIN', color: '#ffd166', blurb: 'Star-lantern shield 8s' },
};
export const BOX_ITEMS = ['chili', 'esteh', 'slick', 'shield'];

export function rollBoxItem(rng, position, fieldSize) {
  // Trailing karts draw stronger firepower, leaders draw defence — classic kart balance.
  const back = position / Math.max(1, fieldSize - 1); // 0 leader .. 1 last
  const weights = { chili: 2 + back * 4, esteh: 3, slick: 2 + (1 - back) * 2, shield: 2.5 };
  let total = 0;
  for (const k of BOX_ITEMS) total += weights[k];
  let r = rng() * total;
  for (const k of BOX_ITEMS) { r -= weights[k]; if (r <= 0) return k; }
  return 'chili';
}

// Apply a held item. `race` supplies slicks list + effects hooks; returns a HUD message.
export function useItem(kart, race, fx) {
  const item = kart.item;
  if (!item) return '';
  kart.item = null;
  if (item === 'chili') {
    kart.boostTime = Math.max(kart.boostTime, 1.15);
    kart.boost = Math.min(kart.stats.boostCap, kart.boost + 30);
    fx.burst(kart, '#ff4d4d');
    return 'CABE RAWIT! Sambal burst!';
  }
  if (item === 'esteh') {
    kart.gripTime = 6;
    fx.burst(kart, '#5cc8ff');
    return 'Es teh! Grip cooled + sharpened.';
  }
  if (item === 'shield') {
    kart.shieldTime = 8;
    fx.burst(kart, '#ffd166');
    return 'Lampion Bintang shield up!';
  }
  if (item === 'slick') {
    race.slicks.push({
      x: kart.x - Math.cos(kart.a) * 34, y: kart.y - Math.sin(kart.a) * 34,
      owner: kart.id, age: 0,
    });
    return 'Daun pisang dropped!';
  }
  return '';
}

// Spin a kart out unless its star-lantern shield eats the hit. Returns what happened.
export function spinKart(kart, fx, cause) {
  if (kart.spinTime > 0 || kart.finished) return 'already';
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0;
    fx.burst(kart, '#ffd166');
    return 'shielded';
  }
  kart.spinTime = 1.15;
  kart.spinCause = cause;
  fx.burst(kart, '#ffffff');
  return 'spun';
}

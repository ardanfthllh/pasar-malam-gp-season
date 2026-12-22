// refit-garage.js — between-race kart refits: 4 slots x 4 tiers = 256 possible builds.
// Engine, Tires, Sambal Tank and Lantern Aero are bought with coins earned from finishes and
// satay, then equipped freely. Each tier is a named part with a price and real stat deltas
// that kart-physics.js consumes: top speed, acceleration, grip, drift charge rate, boost
// power and boost capacity. The garage screen renders this table; nothing here is cosmetic.

const part = (name, price, blurb, d) => ({ name, price, blurb, d });

export const REFIT_SLOTS = [
  {
    id: 'engine', name: 'Engine', icon: 'ENG', stat: 'top',
    tiers: [
      part('Gerobak Single', 0, 'One cylinder, big dreams.', { top: 0, accel: 0 }),
      part('Sate Grill V2', 120, 'Runs hot, smells great.', { top: 14, accel: 26 }),
      part('Bajaj Turbo', 300, 'Three wheels of fury, minus one.', { top: 28, accel: 52 }),
      part('Kompor Mawar GP', 650, 'Blue flame. Pasar legend.', { top: 44, accel: 84 }),
    ],
  },
  {
    id: 'tires', name: 'Tires', icon: 'TIR', stat: 'grip',
    tiers: [
      part('Sendal Jepit', 0, 'Flip-flop grip. Brave.', { grip: 0, drift: 0 }),
      part('Karet Gelang', 100, 'Rubber-band bite in corners.', { grip: 0.55, drift: 0.10 }),
      part('Ban Dalam Pro', 260, 'Inner-tube slicks, market spec.', { grip: 1.10, drift: 0.20 }),
      part('Cengkeh Compound', 560, 'Clove-sticky. Corners fear it.', { grip: 1.75, drift: 0.32 }),
    ],
  },
  {
    id: 'tank', name: 'Sambal Tank', icon: 'SMB', stat: 'boost',
    tiers: [
      part('Botol Kecap', 0, 'A soy bottle of courage.', { boostCap: 0, boostPow: 0, drift: 0 }),
      part('Toples Sambal', 110, 'A proper jar of fire.', { boostCap: 25, boostPow: 30, drift: 0.08 }),
      part('Galon Cabe', 280, 'Nineteen litres of regret.', { boostCap: 55, boostPow: 62, drift: 0.16 }),
      part('Tangki Mercon', 600, 'Firework-grade sambal storage.', { boostCap: 90, boostPow: 100, drift: 0.26 }),
    ],
  },
  {
    id: 'aero', name: 'Lantern Aero', icon: 'AER', stat: 'accel',
    tiers: [
      part('Payung Bolong', 0, 'A holed umbrella. It tries.', { top: 0, accel: 0, grip: 0 }),
      part('Lampion Wing', 90, 'Paper wing, real downforce.', { top: 6, accel: 14, grip: 0.25 }),
      part('Ondel Splitter', 240, 'Giant-puppet front splitter.', { top: 12, accel: 30, grip: 0.50 }),
      part('Naga Lantern X', 520, 'Dragon lantern. The crowd gasps.', { top: 20, accel: 48, grip: 0.80 }),
    ],
  },
];

export const BUILD_COUNT = REFIT_SLOTS.reduce((n, s) => n * s.tiers.length, 1); // 256

export function freshGarage() {
  return {
    coins: 150,
    owned: REFIT_SLOTS.map(() => [true, false, false, false]),
    equipped: REFIT_SLOTS.map(() => 0),
  };
}

// Fold the equipped parts into the physics stats the player kart races with.
export function kartStats(garage) {
  const st = { top: 372, accel: 300, grip: 7.2, drift: 1.0, boostCap: 100, boostPow: 330 };
  REFIT_SLOTS.forEach((slot, i) => {
    const d = slot.tiers[garage.equipped[i]].d;
    for (const k of Object.keys(d)) st[k] += d[k];
  });
  return st;
}

// Buy (if needed) and equip a tier. Returns a message for the garage screen.
export function buyOrEquip(garage, slotIdx, tierIdx) {
  const slot = REFIT_SLOTS[slotIdx], tier = slot.tiers[tierIdx];
  if (garage.owned[slotIdx][tierIdx]) {
    garage.equipped[slotIdx] = tierIdx;
    return `${tier.name} equipped.`;
  }
  if (garage.coins < tier.price) return `Need ${tier.price - garage.coins} more coins for ${tier.name}.`;
  garage.coins -= tier.price;
  garage.owned[slotIdx][tierIdx] = true;
  garage.equipped[slotIdx] = tierIdx;
  return `${tier.name} fitted! (-${tier.price} coins)`;
}

export function buildName(garage) {
  return REFIT_SLOTS.map((s, i) => s.tiers[garage.equipped[i]].name).join(' · ');
}

// weather-nights.js — the 4 kinds of night a season race can run under.
// Clear lantern night, drizzle (low grip + live puddles), festival fireworks (gusts shove
// karts sideways, satay pays double), and blackout (only kart headlights and lanterns glow).
// The season rotates conditions so no two rounds feel the same; each one changes physics,
// not just the sky.

export const NIGHTS = [
  {
    id: 'clear', name: 'Clear Lantern Night', icon: 'CLR',
    blurb: 'Perfect grip, every lantern lit.',
    gripMul: 1.0, puddles: false, gusts: false, dark: 0, satayMul: 1, sky: '#14102b',
  },
  {
    id: 'drizzle', name: 'Drizzle Night', icon: 'DRZ',
    blurb: 'Wet asphalt, live puddles, drifting pays double.',
    gripMul: 0.78, puddles: true, gusts: false, dark: 0.12, satayMul: 1, sky: '#10182e',
  },
  {
    id: 'festival', name: 'Festival Fireworks', icon: 'FST',
    blurb: 'Firework gusts shove you sideways. Satay pays double!',
    gripMul: 1.0, puddles: false, gusts: true, dark: 0, satayMul: 2, sky: '#1c0f33',
  },
  {
    id: 'blackout', name: 'Blackout Night', icon: 'BLK',
    blurb: 'Power cut! Race by headlight and lantern glow.',
    gripMul: 0.94, puddles: false, gusts: false, dark: 0.82, satayMul: 1, sky: '#07060f',
  },
];

// Deterministic rotation: race r of a season seeded s gets a fixed, varied condition.
export function nightForRace(seed, raceIndex) {
  return NIGHTS[(seed + raceIndex * 3) % NIGHTS.length]; // stride 3: all 4 nights cycle
}

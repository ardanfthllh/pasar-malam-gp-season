// tracks-catalog.js — the 6 night-market circuits of the season.
// Each track is a closed Catmull-Rom centreline through hand-placed control points, with its
// own theme palette, lap count, road width, stall/cart density and signature landmark
// (ferris wheel, river, old-town gate...). Sampling, curvature, start-grid slots, item-box
// rows, satay lines, food-cart hazards, puddles and crowd crossings are all derived here so
// physics, AI, rendering and the minimap share one geometry.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const T = (id, name, tagline, laps, width, ground, road, accent, landmark, carts, pts) =>
  ({ id, name, tagline, laps, width, ground, road, accent, landmark, carts, pts });

export const TRACKS = [
  T('alun', 'Alun-Alun Lantern Loop', 'Wide lantern oval around the town square — learn to drift here.',
    3, 150, '#1d1745', '#3a2f6e', '#ffb340', 'lantern-arch', 6,
    [[0,-520],[430,-460],[640,-180],[600,220],[330,470],[-60,540],[-460,430],[-640,80],[-560,-330],[-280,-520]]),
  T('sate', 'Sate Row Sprint', 'Tight slalom between the grill stalls. Smells amazing, corners bite.',
    3, 128, '#241238', '#46306b', '#ff7a59', 'grill-row', 10,
    [[0,-560],[300,-380],[140,-120],[430,60],[260,340],[520,560],[80,640],[-330,520],[-160,220],[-480,20],[-300,-300],[-430,-560]]),
  T('ferris', 'Ferris Wheel Circuit', 'Loop the great wheel, then dive through the games alley.',
    3, 140, '#101d42', '#2e3a6e', '#7ee0c3', 'ferris-wheel', 7,
    [[-520,-420],[-60,-560],[420,-430],[640,-60],[380,180],[620,480],[180,620],[-260,500],[-120,180],[-560,240],[-680,-80]]),
  T('river', 'Riverbank Night Run', 'Long fast sweepers along the lantern-lit river. Boost country.',
    3, 146, '#0e2438', '#2c4468', '#5cc8ff', 'river', 5,
    [[-760,-260],[-300,-430],[260,-380],[720,-520],[860,-60],[520,240],[760,560],[240,680],[-340,560],[-720,640],[-880,140]]),
  T('oldtown', 'Old Town Alley GP', 'Hairpins between shophouses. Slow hands lose, brave drifts win.',
    4, 118, '#2b1530', '#4a2b52', '#ffd166', 'old-gate', 9,
    [[0,-600],[380,-520],[300,-200],[620,-40],[360,220],[560,520],[60,430],[-160,640],[-520,420],[-340,120],[-640,-160],[-380,-460]]),
  T('grand', 'Grand Pasar Final', 'Every stall, every lantern, one last night. The season decider.',
    4, 138, '#1a1038', '#3d2a63', '#ff5a8a', 'grand-arch', 12,
    [[0,-680],[470,-560],[700,-160],[430,120],[700,460],[300,700],[-180,560],[-420,760],[-780,380],[-520,40],[-820,-320],[-420,-620]]),
];

export const SAMPLES = 420; // centreline samples per track

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the full runtime geometry for one track: samples with tangent/normal/curvature,
// arc-length table, grid slots, item boxes, satay lines, carts, puddles, crowd crossings,
// and seeded market decoration (stalls + lanterns) kept off the road.
export function buildTrack(def, seed = 7) {
  const rng = makeRng(seed * 7919 + def.id.length * 131);
  const pts = def.pts, n = pts.length, samples = [];
  for (let i = 0; i < SAMPLES; i++) {
    const u = (i / SAMPLES) * n, seg = Math.floor(u) % n, t = u - Math.floor(u);
    const [x, y] = catmull(pts[(seg + n - 1) % n], pts[seg], pts[(seg + 1) % n], pts[(seg + 2) % n], t);
    samples.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0, curve: 0, dist: 0 });
  }
  let length = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = samples[i], b = samples[(i + 1) % SAMPLES], c = samples[(i + SAMPLES - 1) % SAMPLES];
    let dx = b.x - c.x, dy = b.y - c.y;
    const m = Math.hypot(dx, dy) || 1;
    a.tx = dx / m; a.ty = dy / m; a.nx = -a.ty; a.ny = a.tx;
    a.dist = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = samples[i], b = samples[(i + 6) % SAMPLES];
    a.curve = Math.abs(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx));
    if (a.curve > Math.PI) a.curve = 2 * Math.PI - a.curve;
  }
  const at = (frac, lateral = 0) => {
    const s = samples[Math.floor(frac * SAMPLES) % SAMPLES];
    return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, a: Math.atan2(s.ty, s.tx), s };
  };
  // Start grid: 9 slots, two columns, staggered behind the line (player starts 5th).
  const grid = [];
  for (let i = 0; i < 9; i++) {
    const back = 30 + Math.floor(i / 2) * 56;
    const s = samples[(SAMPLES - Math.round(back / (length / SAMPLES))) % SAMPLES];
    const lat = (i % 2 === 0 ? -1 : 1) * def.width * 0.24;
    grid.push({ x: s.x + s.nx * lat, y: s.y + s.ny * lat, a: Math.atan2(s.ty, s.tx) });
  }
  // Item-box rows: 5 rows of 3 across the road.
  const boxes = [];
  for (let r = 0; r < 5; r++) for (const lat of [-0.3, 0, 0.3]) {
    const p = at(0.14 + r * 0.19, lat * def.width);
    boxes.push({ x: p.x, y: p.y, taken: 0 });
  }
  // Satay lines: arcs of 5 skewers on the racing line, 4 lines per lap.
  const satay = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
    const p = at(0.06 + r * 0.25 + k * 0.008, Math.sin(k * 1.4) * def.width * 0.18);
    satay.push({ x: p.x, y: p.y, got: false });
  }
  // Food carts parked at the road edge (solid hazards).
  const carts = [];
  for (let i = 0; i < def.carts; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const p = at(0.05 + (i / def.carts) * 0.92 + rng() * 0.02, side * (def.width / 2 - 6));
    carts.push({ x: p.x, y: p.y, a: p.a + (rng() - 0.5) * 0.6, hue: Math.floor(rng() * 6) });
  }
  // Puddles (only filled on drizzle nights) and crowd crossings.
  const puddles = [];
  for (let i = 0; i < 8; i++) { const p = at(0.08 + i * 0.115 + rng() * 0.03, (rng() - 0.5) * def.width * 0.5); puddles.push({ x: p.x, y: p.y, r: 34 + rng() * 26 }); }
  const crossings = [];
  for (let i = 0; i < 3; i++) { const p = at(0.22 + i * 0.31, 0); crossings.push({ x: p.x, y: p.y, nx: p.s.nx, ny: p.s.ny, phase: rng() * 9 }); }
  // Market decoration: stalls + lantern strings placed clear of the road.
  const stalls = [], lanterns = [];
  for (let i = 0; i < 90; i++) {
    const s = samples[Math.floor(rng() * SAMPLES)];
    const side = rng() < 0.5 ? -1 : 1, off = def.width / 2 + 46 + rng() * 190;
    stalls.push({ x: s.x + s.nx * side * off, y: s.y + s.ny * side * off, a: rng() * Math.PI, hue: Math.floor(rng() * 6), w: 44 + rng() * 30 });
  }
  for (let i = 0; i < 130; i++) {
    const s = samples[Math.floor(rng() * SAMPLES)];
    const side = rng() < 0.5 ? -1 : 1, off = def.width / 2 + 14 + rng() * 60;
    lanterns.push({ x: s.x + s.nx * side * off, y: s.y + s.ny * side * off, hue: Math.floor(rng() * 5), r: 5 + rng() * 5 });
  }
  const bounds = samples.reduce((b, s) => ({
    minX: Math.min(b.minX, s.x), maxX: Math.max(b.maxX, s.x),
    minY: Math.min(b.minY, s.y), maxY: Math.max(b.maxY, s.y),
  }), { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 });
  return { def, samples, length, grid, boxes, satay, carts, puddles, crossings, stalls, lanterns, bounds, at };
}

// Nearest centreline sample index near a hint (local search window, wraps).
export function nearestIndex(track, x, y, hint = 0) {
  let best = hint, bd = Infinity;
  for (let k = -26; k <= 26; k++) {
    const i = (hint + k + SAMPLES) % SAMPLES, s = track.samples[i];
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}

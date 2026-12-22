// rivals-roster.js — the 8 named AI rivals of the Pasar Malam GP season.
// Every rival has a home stall, a kart colour, a catchphrase for the results screen, and a
// distinct driving style: top speed, corner bravery, drift habit (how hard they charge Sambal
// Boost), boost timing, aggression (line-blocking / bumping), mistake rate and item appetite.
// ai-drivers.js turns these numbers into behaviour; season-points.js ranks them with you.

const R = (name, stall, color, dark, line, top, corner, drift, boost, aggro, mistake, item) =>
  ({ name, stall, color, dark, line, top, corner, drift, boost, aggro, mistake, item });

export const RIVALS = [
  R('Bu Sari', 'Sate Madura Bu Sari', '#ff5a8a', '#8a1f45', 'Grill first, trophy second. Actually — trophy first.',
    0.985, 0.92, 0.85, 0.8, 0.35, 0.010, 0.7),
  R('Pak Haji Rudi', 'Es Teh Sultan', '#5cc8ff', '#1f4d8a', 'Slow and steady wins the pasar.',
    0.955, 0.98, 0.45, 0.55, 0.10, 0.004, 0.5),
  R('Dewi Lampion', 'Lampion Dewi', '#ffd166', '#8a6414', 'I light the way. You follow.',
    0.975, 0.90, 1.00, 0.95, 0.45, 0.014, 0.8),
  R('Bimo Bakso', 'Bakso Bimo Beranak', '#7ee0c3', '#1f6e57', 'Meatballs roll. So do I. Faster.',
    1.000, 0.82, 0.60, 0.65, 0.70, 0.022, 0.6),
  R('Nenek Warti', 'Jamu Nenek Warti', '#c39bff', '#5b3a8a', 'Sixty years at this market, dear. Move.',
    0.945, 1.00, 0.75, 0.70, 0.55, 0.003, 0.9),
  R('Fajar Kembang Api', 'Kembang Api Fajar', '#ff7a59', '#8a3517', 'Every lap is a fireworks show!',
    0.995, 0.85, 0.95, 1.00, 0.80, 0.030, 1.0),
  R('Sinta Soto', 'Soto Sinta', '#9be15d', '#4a6e1f', 'Calm broth, clean lines.',
    0.965, 0.95, 0.55, 0.60, 0.20, 0.007, 0.55),
  R('Raja Ondel', 'Ondel-Ondel Raja', '#f2f2f2', '#555566', 'The giant dances. The giant wins.',
    0.990, 0.88, 0.70, 0.85, 0.95, 0.018, 0.75),
];

export const PLAYER = {
  name: 'You', stall: 'Your Kart', color: '#ffb340', dark: '#8a5a14',
  line: 'Drift for sambal. Boost for glory.',
};

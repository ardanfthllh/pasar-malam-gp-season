// sound-synth.js — all audio is synthesized with WebAudio: no assets, works offline.
// Engine putter (pitch follows speed), drift screech, satay chime, item-box arpeggio,
// boost whoosh, bump thud, countdown beeps, finish fanfare, and a soft gamelan-ish
// pentatonic loop under the menus. M toggles mute; audio starts on first interaction.

export function makeSound() {
  let ctx = null, master = null, engine = null, engineGain = null, driftOsc = null, driftGain = null;
  let muted = false, musicTimer = 0, noteIdx = 0;
  const SCALE = [262, 294, 330, 392, 440, 523, 587, 659]; // pelog-ish pentatonic colour

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(master);
    engine.start();
    driftOsc = ctx.createOscillator(); driftOsc.type = 'triangle'; driftOsc.frequency.value = 880;
    driftGain = ctx.createGain(); driftGain.gain.value = 0;
    driftOsc.connect(driftGain).connect(master);
    driftOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    unlock() { ensure(); },
    engine(speedRatio, drifting, boosting) {
      if (!ctx) return;
      const t = ctx.currentTime;
      engine.frequency.setTargetAtTime(55 + speedRatio * 165 + (boosting ? 40 : 0), t, 0.06);
      engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.05, t, 0.08);
      driftGain.gain.setTargetAtTime(drifting ? 0.045 : 0, t, 0.05);
      if (drifting) driftOsc.frequency.setTargetAtTime(760 + speedRatio * 420, t, 0.05);
    },
    engineOff() { if (ctx) { engineGain.gain.value = 0; driftGain.gain.value = 0; } },
    satay() { tone(1318, 0.14, 'sine', 0.2); tone(1760, 0.2, 'sine', 0.16, null, 0.06); },
    box() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, null, i * 0.07)); },
    boost() { tone(220, 0.45, 'sawtooth', 0.14, 880); },
    thud() { tone(90, 0.18, 'sine', 0.35, 45); },
    spin() { tone(700, 0.5, 'square', 0.12, 140); },
    honk() { tone(392, 0.16, 'square', 0.14); tone(392, 0.2, 'square', 0.14, null, 0.2); },
    beep(final) { tone(final ? 1046 : 587, final ? 0.5 : 0.22, 'square', 0.2); },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.24, null, i * 0.15)); },
    coin() { tone(1568, 0.1, 'square', 0.1); tone(2093, 0.22, 'square', 0.1, null, 0.07); },
    // Gentle menu loop: one soft pentatonic note at a time, called each frame with dt.
    music(dt, active) {
      if (!ctx || muted || !active) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 0.42;
        const seq = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 6, 5, 4, 2];
        tone(SCALE[seq[noteIdx % seq.length]], 0.5, 'sine', 0.07);
        if (noteIdx % 4 === 0) tone(SCALE[0] / 2, 1.2, 'sine', 0.09);
        noteIdx++;
      }
    },
  };
}

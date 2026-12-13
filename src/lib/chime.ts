"use client";

/**
 * A soft, bell-like chime synthesised with Web Audio (no audio files).
 * Each button gets its own note on a C-major pentatonic scale.
 */
let ctx: AudioContext | null = null;
const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function playChime(index: number, volume = 0.22) {
  if (typeof window === "undefined") return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();

  const now = ctx.currentTime;
  const base = NOTES[((index % NOTES.length) + NOTES.length) % NOTES.length];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3400;
  master.connect(tone).connect(ctx.destination);

  // Fundamental plus soft, slightly detuned overtones give a glassy bell.
  const partials: [number, number][] = [
    [1, 1],
    [2.001, 0.32],
    [3.012, 0.12],
    [4.2, 0.05],
  ];
  for (const [mult, amp] of partials) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = base * mult;
    const g = ctx.createGain();
    g.gain.value = amp;
    o.connect(g).connect(master);
    o.start(now);
    o.stop(now + 1.9);
  }

  // A quieter answering note a fifth above, like a two-tone doorbell.
  const echo = ctx.createOscillator();
  const eg = ctx.createGain();
  echo.type = "sine";
  echo.frequency.value = base * 1.5;
  eg.gain.setValueAtTime(0.0001, now + 0.11);
  eg.gain.exponentialRampToValueAtTime(volume * 0.35, now + 0.13);
  eg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
  echo.connect(eg).connect(tone);
  echo.start(now + 0.1);
  echo.stop(now + 1.3);
}

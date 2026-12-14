// Tiny WebAudio synth for Emberfall Tactics. No audio files.
let ctx = null, muted = false;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function toggleSound() { muted = !muted; return !muted; }
function tone(freq, dur, type = "triangle", vol = 0.12, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) { /* decoration */ }
}
export const sfx = {
  select: () => tone(660, 0.07, "sine", 0.06),
  move: () => tone(330, 0.09, "sine", 0.05, 80),
  hit: () => { tone(150, 0.16, "sawtooth", 0.13, -70); },
  crit: () => { tone(220, 0.2, "square", 0.1, -120); setTimeout(() => tone(880, 0.14, "triangle", 0.1), 60); },
  fire: () => tone(180, 0.4, "sawtooth", 0.12, 420),
  heal: () => [523, 784].forEach((f, i) => setTimeout(() => tone(f, 0.2, "sine", 0.1), i * 110)),
  death: () => tone(320, 0.45, "triangle", 0.12, -240),
  turn: () => tone(440, 0.12, "triangle", 0.09),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.26, "triangle", 0.13), i * 130)),
  defeat: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.32, "triangle", 0.12), i * 180)),
};

// Every sound is made on the spot, so there are no audio files to load.
let ctx, out, on = true, nextNote = 0, step = 0;

export function wake() {
  if (!ctx) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    out = ctx.createGain();
    out.gain.value = on ? 0.5 : 0;
    out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setSound(value) {
  on = value;
  if (out) out.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.03);
}

function note(from, to, length, volume, type = 'sine', wait = 0) {
  if (!ctx || !on) return;
  const t = ctx.currentTime + wait, osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export const sfx = {
  jump: () => note(320, 620, 0.16, 0.16, 'triangle'),
  bounce: () => { note(180, 760, 0.32, 0.26, 'triangle'); },
  bark: () => { note(520, 260, 0.1, 0.28, 'sawtooth'); note(560, 250, 0.12, 0.28, 'sawtooth', 0.15); },
  star: () => [784, 988, 1175, 1568].forEach((f, i) => note(f, f, 0.45, 0.2, 'sine', i * 0.075)),
  berry: () => [659, 880].forEach((f, i) => note(f, f, 0.2, 0.2, 'triangle', i * 0.08)),
  talk: () => [0, 1, 2].forEach((i) => note(620 + Math.random() * 260, 700, 0.07, 0.1, 'triangle', i * 0.08)),
  fall: () => note(620, 170, 0.5, 0.14),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => note(f, f, 0.9, 0.2, 'sine', i * 0.13)),
};

// A slow music box, one note at a time
const TUNE = [523, 0, 659, 784, 0, 880, 784, 0, 659, 0, 587, 659, 0, 523, 0, 0, 440, 0, 523, 659, 0, 784, 659, 0, 587, 0, 523, 587, 0, 392, 0, 0];
export function music() {
  if (!ctx || !on || ctx.currentTime < nextNote) return;
  const f = TUNE[step % TUNE.length];
  if (f) note(f, f, 1.5, 0.055);
  if (step % 8 === 0) note([131, 110, 87, 98][(step / 8) % 4] * 2, [131, 110, 87, 98][(step / 8) % 4] * 2, 2.8, 0.06);
  step++;
  nextNote = ctx.currentTime + 0.36;
}

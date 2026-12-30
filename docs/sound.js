// All the sounds are made here, from oscillators and noise. Nothing is recorded.

let ctx = null;
let out = null;
let hiss = null;
let kettle = null;
let on = false;

export function build(c) {
  ctx = c;
  out = ctx.createGain();
  out.gain.value = on ? 1 : 0;
  const squash = ctx.createDynamicsCompressor();
  out.connect(squash).connect(ctx.destination);
  hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function turn(want) {
  on = want;
  if (on && !ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    build(new C());
    night();
  }
  if (!ctx) return;
  if (on && ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
  out.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.03);
}

function shape(vol, len, at, attack = 0.002) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  g.connect(out);
  return g;
}

function tone(type, from, to, vol, len, at = ctx.currentTime, attack) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  o.connect(shape(vol, len, at, attack));
  o.start(at);
  o.stop(at + len + 0.02);
}

function noise(kind, freq, q, vol, len, at = ctx.currentTime) {
  const s = ctx.createBufferSource();
  s.buffer = hiss;
  const f = ctx.createBiquadFilter();
  f.type = kind;
  f.frequency.value = freq;
  f.Q.value = q;
  s.connect(f).connect(shape(vol, len, at));
  s.start(at, Math.random());
  s.stop(at + len + 0.02);
}

// Air, a long way off, very low.
function night() {
  const s = ctx.createBufferSource();
  s.buffer = hiss;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 220;
  const g = ctx.createGain();
  g.gain.value = 0.02;
  s.connect(f).connect(g).connect(out);
  s.start();
}

const make = {
  // Metal sticking and slipping. Higher as the pin goes up.
  creak(lift) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(34 + lift * 4, t);
    o.frequency.linearRampToValueAtTime(42 + lift * 5, t + 0.12);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 480 + lift * 75;
    f.Q.value = 6;
    o.connect(f).connect(shape(2.4 + lift * 0.1, 0.14, t, 0.01));
    o.start(t);
    o.stop(t + 0.17);
  },
  spring(lift) {
    tone('sine', 1250 + lift * 22, 1050 + lift * 22, 0.14, 0.12);
    tone('sine', 3170, 2900, 0.05, 0.07);
  },
  click() {
    const t = ctx.currentTime;
    noise('highpass', 2600, 0.7, 0.55, 0.018, t);
    tone('triangle', 2300, 1700, 0.35, 0.05, t);
    tone('sine', 210, 120, 0.5, 0.09, t);
  },
  over() {
    tone('sine', 150, 62, 0.7, 0.2);
    noise('lowpass', 500, 0.7, 0.4, 0.08);
  },
  loose() {
    noise('bandpass', 3400, 2, 0.3, 0.014);
  },
  press() {
    tone('sawtooth', 70, 66, 0.12, 0.1);
    tone('sine', 540, 500, 0.16, 0.1);
  },
  slide() {
    noise('bandpass', 5200, 3, 0.16, 0.03);
  },
  bell() {
    const t = ctx.currentTime;
    for (const [f, d] of [[659, 0], [523, 0.55]]) {
      tone('sine', f, f, 0.2, 1.5, t + d);
      tone('sine', f * 2.76, f * 2.76, 0.06, 0.6, t + d);
    }
  },
  door() {
    const t = ctx.currentTime;
    tone('sine', 170, 90, 0.6, 0.12, t);
    noise('highpass', 1800, 0.7, 0.3, 0.03, t);
    for (let i = 0; i < 9; i++) noise('bandpass', 420 + i * 38, 9, 0.35, 0.09, t + 0.3 + i * 0.085);
  },
  key() {
    const t = ctx.currentTime;
    for (let i = 0; i < 5; i++) noise('highpass', 2400, 0.7, 0.28, 0.016, t + i * 0.2);
  },
};

export function play(kind, lift = 0) {
  if (!ctx || !on || !make[kind]) return;
  make[kind](lift);
}

// Through a door, so with the top taken off.
export function kettleOn() {
  if (!ctx || kettle) return;
  const t = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.012, t + 5);
  g.connect(out);
  const parts = [1720, 1733].map((f) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(f * 0.72, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 4);
    o.connect(g);
    o.start(t);
    return o;
  });
  kettle = { g, parts };
}

export function kettleOff() {
  if (!kettle) return;
  const t = ctx.currentTime;
  kettle.g.gain.setTargetAtTime(0.0001, t, 0.12);
  for (const [i, o] of kettle.parts.entries()) {
    o.frequency.setTargetAtTime(900 + i * 9, t, 0.25);
    o.stop(t + 1);
  }
  kettle = null;
}

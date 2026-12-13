// Every sound on this site is synthesized live with the Web Audio API.
// There are no audio files and no background music: only short effects
// (risers, shatters, blips) built from oscillators and filtered noise,
// each one fired by something the visitor does or sees.

let ctx = null;
let master, wet;
let muted = true;
let noiseBuf = null;
let drawNode = null;
let holdNode = null;

function makeNoise() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04; // gentle brown tilt
    d[i] = white * 0.5 + last * 6;
  }
  return buf;
}

function makeImpulse(seconds, decay) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  noiseBuf = makeNoise();

  master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 5;
  master.connect(comp).connect(ctx.destination);

  const reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(3.2, 2.6);
  wet = ctx.createGain();
  wet.gain.value = 0.4;
  wet.connect(reverb).connect(master);

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (!muted) ctx.resume();
  });
}

function env(g, peak, attack, decay, t = ctx.currentTime) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone(freq, { type = "sine", peak = 0.2, attack = 0.005, decay = 0.4, to = null, send = 0.5, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  const g = ctx.createGain();
  env(g, peak, attack, decay, t);
  o.connect(g);
  g.connect(master);
  if (send) {
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(s).connect(wet);
  }
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

function burst({ freq = 1200, q = 1, type = "bandpass", peak = 0.3, attack = 0.002, decay = 0.3, to = null, send = 0.4, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const n = ctx.createBufferSource();
  n.buffer = noiseBuf;
  n.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  const g = ctx.createGain();
  env(g, peak, attack, decay, t);
  n.connect(f).connect(g);
  g.connect(master);
  if (send) {
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(s).connect(wet);
  }
  n.start(t, Math.random());
  n.stop(t + attack + decay + 0.05);
}

export const audio = {
  get on() {
    return !muted && !!ctx;
  },
  /** Call from a user gesture. */
  enable() {
    init();
    if (!ctx) return false;
    muted = false;
    ctx.resume();
    master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.3);
    return true;
  },
  disable() {
    muted = true;
    if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  },
  toggle() {
    if (muted) return audio.enable();
    audio.disable();
    return false;
  },
  /** Kept for callers; there is no background score to switch any more. */
  setScene() {},
  tick() {},

  // --- gesture ---
  drawStart() {
    if (!ctx || muted || drawNode) return;
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    n.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2.4;
    f.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.value = 0;
    n.connect(f).connect(g).connect(master);
    g.connect(wet);
    n.start();
    drawNode = { n, f, g };
  },
  drawMove(speed) {
    if (!drawNode) return;
    const t = ctx.currentTime;
    const s = Math.min(1, speed);
    drawNode.g.gain.setTargetAtTime(0.02 + s * 0.16, t, 0.05);
    drawNode.f.frequency.setTargetAtTime(700 + s * 2600, t, 0.05);
  },
  drawEnd() {
    if (!drawNode) return;
    const d = drawNode;
    drawNode = null;
    d.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    d.n.stop(ctx.currentTime + 0.5);
  },
  success() {
    [392, 587.3, 784, 1174.7].forEach((f, i) => tone(f, { type: "triangle", peak: 0.11, attack: 0.01, decay: 1.5, send: 1, delay: i * 0.085 }));
    burst({ freq: 300, to: 5200, peak: 0.16, attack: 0.9, decay: 0.7, q: 0.8 });
  },
  fail() {
    tone(196, { type: "triangle", peak: 0.09, decay: 0.3, to: 150, send: 0.3 });
  },

  // --- hold button ---
  holdStart() {
    if (!ctx || muted || holdNode) return;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = 70;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = 140;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 300;
    f.Q.value = 6;
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(f);
    o2.connect(f);
    f.connect(g).connect(master);
    g.connect(wet);
    o.start();
    o2.start();
    holdNode = { o, o2, f, g };
  },
  holdSet(p) {
    if (!holdNode) return;
    const t = ctx.currentTime;
    holdNode.g.gain.setTargetAtTime(0.04 + p * 0.16, t, 0.04);
    holdNode.o.frequency.setTargetAtTime(70 + p * 150, t, 0.04);
    holdNode.o2.frequency.setTargetAtTime(140 + p * 520, t, 0.04);
    holdNode.f.frequency.setTargetAtTime(300 + p * p * 4200, t, 0.04);
  },
  holdEnd() {
    if (!holdNode) return;
    const h = holdNode;
    holdNode = null;
    h.g.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    h.o.stop(ctx.currentTime + 0.4);
    h.o2.stop(ctx.currentTime + 0.4);
  },

  // --- story hits ---
  spark() {
    tone(2400, { type: "sawtooth", peak: 0.12, attack: 0.002, decay: 0.22, to: 180, send: 0.7 });
    burst({ freq: 6000, peak: 0.2, decay: 0.12, q: 0.5 });
    tone(55, { type: "sine", peak: 0.5, attack: 0.004, decay: 0.9, to: 32, send: 0.2 });
  },
  shatter() {
    burst({ freq: 4200, peak: 0.42, decay: 0.5, q: 0.4 });
    burst({ freq: 900, peak: 0.3, decay: 0.35, q: 0.7 });
    for (let i = 0; i < 22; i++) {
      const f = 1800 + Math.random() * 6200;
      tone(f, { type: "triangle", peak: 0.03 + Math.random() * 0.04, attack: 0.001, decay: 0.08 + Math.random() * 0.4, send: 1, delay: 0.03 + Math.random() * 0.9 });
    }
  },
  whoosh(dur = 2.6) {
    burst({ freq: 180, to: 3800, peak: 0.34, attack: dur * 0.72, decay: dur * 0.3, q: 1.6, send: 0.6 });
    tone(42, { type: "sine", peak: 0.3, attack: dur * 0.6, decay: dur * 0.4, to: 110, send: 0.1 });
  },
  thunder(distance = 0.5) {
    const d = distance * 0.5;
    burst({ type: "lowpass", freq: 900 - distance * 600, to: 60, peak: 0.6 - distance * 0.25, attack: 0.01, decay: 1.9, q: 0.4, send: 0.9, delay: d });
    burst({ freq: 3200, peak: 0.12 * (1 - distance), decay: 0.09, q: 0.5, delay: d });
  },
  settle() {
    [261.6, 392, 523.3, 784].forEach((f, i) => tone(f, { type: "sine", peak: 0.09, attack: 0.4, decay: 2.4, send: 1, delay: i * 0.16 }));
  },

  // --- interface ---
  hover() {
    tone(1560, { type: "sine", peak: 0.028, attack: 0.002, decay: 0.07, send: 0.3 });
  },
  switchProject(dir = 1) {
    tone(dir > 0 ? 440 : 587.3, { type: "triangle", peak: 0.09, decay: 0.16, send: 0.6 });
    tone(dir > 0 ? 659.3 : 440, { type: "triangle", peak: 0.09, decay: 0.3, send: 0.8, delay: 0.07 });
    burst({ freq: 5200, peak: 0.05, decay: 0.08, q: 2 });
  },
  step() {
    tone(880, { type: "sine", peak: 0.05, decay: 0.24, send: 0.9 });
  },
  open() {
    burst({ freq: 400, to: 2800, peak: 0.16, attack: 0.3, decay: 0.4, q: 1.2 });
    tone(196, { type: "triangle", peak: 0.1, attack: 0.02, decay: 0.8, to: 392, send: 0.8 });
  },
  close() {
    burst({ freq: 2400, to: 300, peak: 0.12, attack: 0.02, decay: 0.4, q: 1.2 });
    tone(392, { type: "triangle", peak: 0.08, attack: 0.01, decay: 0.5, to: 196, send: 0.8 });
  },
};

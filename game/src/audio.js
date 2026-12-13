// audio.js — every sound in Tideledger is synthesised with WebAudio.
// No samples, no files: oscillators for tones, filtered noise for water,
// wind and splashes. The context is created lazily on the first input so
// the browser never blocks it, and M mutes everything at the master gain.

let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbient();
  return ctx;
}

// Call from any pointer/key handler: unlocks audio and starts the sea.
export function unlockAudio() { ensureContext(); }

function tone({ freq = 440, end = null, type = 'sine', dur = 0.2, gain = 0.15, delay = 0 }) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.3, gain = 0.2, from = 1200, to = 300, delay = 0, type = 'lowpass' }) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// The sea itself: looped brown-ish noise through a slow breathing filter,
// plus a soft high shimmer. Kept very quiet under everything else.
function startAmbient() {
  if (!ctx || ambientNodes) return;
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.055;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(g.gain);
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 0.05;
  const lfo2Gain = ctx.createGain();
  lfo2Gain.gain.value = 160;
  lfo2.connect(lfo2Gain).connect(filter.frequency);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  lfo2.start();
  ambientNodes = { src, g };
}

export const sfx = {
  cast()    { noiseBurst({ dur: 0.45, gain: 0.12, from: 500, to: 2400, type: 'bandpass' }); },
  plop()    { tone({ freq: 320, end: 90, dur: 0.18, gain: 0.16 }); noiseBurst({ dur: 0.12, gain: 0.05, from: 900, to: 300 }); },
  nibble()  { tone({ freq: 880, end: 660, dur: 0.07, gain: 0.05, type: 'triangle' }); },
  bite()    { tone({ freq: 1320, dur: 0.12, gain: 0.16, type: 'triangle' });
              tone({ freq: 1760, dur: 0.2, gain: 0.14, type: 'triangle', delay: 0.07 });
              noiseBurst({ dur: 0.25, gain: 0.14, from: 1600, to: 400 }); },
  hook()    { tone({ freq: 520, end: 980, dur: 0.16, gain: 0.15, type: 'triangle' }); },
  reelTick(){ tone({ freq: 1500 + Math.random() * 500, dur: 0.03, gain: 0.028, type: 'square' }); },
  strain()  { tone({ freq: 140, end: 110, dur: 0.22, gain: 0.05, type: 'sawtooth' }); },
  splash(big = false) { noiseBurst({ dur: big ? 0.55 : 0.3, gain: big ? 0.26 : 0.14, from: 1800, to: 350 }); },
  snap()    { noiseBurst({ dur: 0.08, gain: 0.22, from: 3200, to: 900, type: 'highpass' });
              tone({ freq: 900, end: 180, dur: 0.3, gain: 0.1, type: 'triangle', delay: 0.03 }); },
  escape()  { tone({ freq: 500, end: 220, dur: 0.45, gain: 0.1, type: 'triangle' }); },
  coin()    { tone({ freq: 1560, dur: 0.08, gain: 0.08, type: 'square' });
              tone({ freq: 2090, dur: 0.16, gain: 0.07, type: 'square', delay: 0.06 }); },
  buy()     { sfx.coin(); tone({ freq: 784, dur: 0.18, gain: 0.1, type: 'triangle', delay: 0.12 }); },
  denied()  { tone({ freq: 220, end: 185, dur: 0.18, gain: 0.09, type: 'square' }); },
  ui()      { tone({ freq: 700, dur: 0.05, gain: 0.04, type: 'triangle' }); },
  achieve() { [880, 1108, 1318].forEach((f, i) => tone({ freq: f, dur: 0.22, gain: 0.09, type: 'triangle', delay: i * 0.09 })); },
  catchJingle(rarity = 0) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    [1, 1.25, 1.5, 2].forEach((m, i) =>
      tone({ freq: base * m, dur: 0.34, gain: 0.11, type: 'triangle', delay: i * 0.1 }));
    if (rarity >= 3) [2.5, 3].forEach((m, i) =>
      tone({ freq: base * m, dur: 0.5, gain: 0.08, type: 'sine', delay: 0.42 + i * 0.13 }));
  },
  dayEnd(won) {
    const notes = won ? [523, 659, 784, 1046, 1318] : [392, 349, 311, 261];
    notes.forEach((f, i) => tone({ freq: f, dur: 0.55, gain: 0.11, type: 'triangle', delay: i * 0.17 }));
  },
};

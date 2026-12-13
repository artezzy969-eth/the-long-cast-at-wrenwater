// audio-synth.js — every sound in the game, synthesised with WebAudio.
//
// No audio files: a cast is a filtered noise sweep, a plip is a sine blip
// with a fast pitch drop, the reel is a ratchet of tiny clicks, a coin is
// two bright partials. Sounds are created lazily on the first user gesture
// (browsers insist) and the whole bus can be muted with M.

let ctx = null;
let master = null;
let muted = false;
let ambienceNodes = null;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = !!value;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}

export function toggleMuted() {
  return setMuted(!muted);
}

// Call from any click / key handler. Safe to call repeatedly.
export function wakeAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
  } catch {
    return false;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return true;
}

function now() {
  return ctx ? ctx.currentTime : 0;
}

function tone({ freq = 440, freqEnd = null, type = "sine", dur = 0.2, gain = 0.15, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = now() + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.3, gain = 0.12, delay = 0, filterFreq = 1200, filterEnd = null, type = "bandpass", q = 0.8 }) {
  if (!ctx || muted) return;
  const t0 = now() + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (filterEnd != null) filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterEnd), t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

// The rod whooshes, the line sings a little.
export function sndCast(power = 0.6) {
  noise({ dur: 0.32 + power * 0.2, gain: 0.1 + power * 0.08, filterFreq: 500, filterEnd: 2600, q: 1.4 });
  tone({ freq: 900 + power * 700, freqEnd: 1500 + power * 900, type: "sine", dur: 0.18, gain: 0.025 });
}

// Bobber kisses the water.
export function sndPlip(big = false) {
  tone({ freq: big ? 520 : 720, freqEnd: big ? 180 : 260, dur: big ? 0.22 : 0.14, gain: big ? 0.2 : 0.13 });
  noise({ dur: 0.12, gain: 0.05, filterFreq: 1800, filterEnd: 700, type: "lowpass" });
}

// A nibble: the smallest possible tap.
export function sndNibble() {
  tone({ freq: 980, freqEnd: 620, dur: 0.07, gain: 0.05 });
}

// The real take. Unmistakable.
export function sndBite() {
  tone({ freq: 660, freqEnd: 220, dur: 0.24, gain: 0.22 });
  tone({ freq: 1320, freqEnd: 880, dur: 0.12, gain: 0.08, delay: 0.02 });
  noise({ dur: 0.2, gain: 0.1, filterFreq: 900, filterEnd: 300, type: "lowpass" });
}

// Strike connects: a thump and a zip of line.
export function sndHook() {
  tone({ freq: 180, freqEnd: 70, type: "triangle", dur: 0.18, gain: 0.24 });
  noise({ dur: 0.28, gain: 0.09, filterFreq: 2400, filterEnd: 900, q: 2 });
}

// One ratchet click of the reel. Called in bursts while reeling.
export function sndReelClick(fast = false) {
  noise({ dur: 0.03, gain: fast ? 0.07 : 0.05, filterFreq: fast ? 3200 : 2600, type: "highpass" });
}

// Line pays out against the drag during a surge.
export function sndDrag() {
  noise({ dur: 0.16, gain: 0.06, filterFreq: 3800, filterEnd: 3000, type: "highpass" });
}

// Fish breaks the surface.
export function sndSplash(big = false) {
  noise({
    dur: big ? 0.55 : 0.35,
    gain: big ? 0.22 : 0.14,
    filterFreq: 1400,
    filterEnd: 380,
    type: "lowpass",
  });
  tone({ freq: 420, freqEnd: 140, dur: 0.2, gain: 0.08, delay: 0.03 });
}

// It got away. A soft descending two-note.
export function sndEscape() {
  tone({ freq: 520, freqEnd: 460, type: "triangle", dur: 0.16, gain: 0.1 });
  tone({ freq: 392, freqEnd: 300, type: "triangle", dur: 0.26, gain: 0.1, delay: 0.14 });
}

// The line parts. Sharp, then silence.
export function sndSnap() {
  noise({ dur: 0.06, gain: 0.2, filterFreq: 4200, type: "highpass" });
  tone({ freq: 1900, freqEnd: 500, dur: 0.14, gain: 0.1 });
}

// Catch landed: a small warm arpeggio, bigger for rarer fish.
export function sndCatch(rarity = 1) {
  const base = [523.25, 659.25, 783.99, 1046.5];
  const notes = rarity >= 4 ? [...base, 1318.5, 1568] : base;
  notes.forEach((f, i) => {
    tone({ freq: f, type: "triangle", dur: 0.34, gain: 0.13, delay: i * 0.09 });
    tone({ freq: f * 2, type: "sine", dur: 0.2, gain: 0.04, delay: i * 0.09 });
  });
  if (rarity >= 5) {
    tone({ freq: 2093, dur: 0.7, gain: 0.07, delay: 0.55 });
  }
}

// Coins into the purse.
export function sndCoin(count = 3) {
  for (let i = 0; i < Math.min(8, count); i++) {
    tone({ freq: 1568 + (i % 3) * 220, freqEnd: 2093, type: "square", dur: 0.09, gain: 0.035, delay: i * 0.055 });
  }
}

// Shop purchase: coin plus a satisfied wooden thunk.
export function sndBuy() {
  sndCoin(4);
  tone({ freq: 240, freqEnd: 140, type: "triangle", dur: 0.16, gain: 0.14, delay: 0.1 });
}

// UI tick for buttons and tabs.
export function sndTick() {
  tone({ freq: 840, freqEnd: 700, dur: 0.05, gain: 0.045 });
}

// Quest complete: a little bell.
export function sndQuest() {
  tone({ freq: 1174.7, dur: 0.5, gain: 0.1 });
  tone({ freq: 1760, dur: 0.65, gain: 0.06, delay: 0.08 });
  tone({ freq: 2349.3, dur: 0.8, gain: 0.035, delay: 0.16 });
}

// A far-off bird, now and then, for the ambience layer.
export function sndBird() {
  if (!ctx || muted) return;
  const base = 2200 + Math.random() * 900;
  const chirps = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < chirps; i++) {
    tone({
      freq: base,
      freqEnd: base * (1.15 + Math.random() * 0.2),
      dur: 0.09,
      gain: 0.022,
      delay: i * 0.16,
    });
  }
}

// Gentle looping water: filtered noise with a slow breathing LFO.
// Started once after the first gesture; rain makes it brighter and louder.
export function startAmbience() {
  if (!ctx || ambienceNodes) return;
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    // Pinkish noise: integrate white noise a little.
    const white = Math.random() * 2 - 1;
    last = last * 0.94 + white * 0.06;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  ambienceNodes = { src, filter, g, lfo };
}

export function setAmbienceWeather(weatherId) {
  if (!ambienceNodes || !ctx) return;
  const t = now();
  const target =
    weatherId === "rain"
      ? { freq: 1500, gain: 0.085 }
      : weatherId === "breeze"
        ? { freq: 760, gain: 0.065 }
        : weatherId === "mist"
          ? { freq: 380, gain: 0.038 }
          : { freq: 520, gain: 0.05 };
  ambienceNodes.filter.frequency.linearRampToValueAtTime(target.freq, t + 1.2);
  ambienceNodes.g.gain.linearRampToValueAtTime(target.gain, t + 1.2);
}

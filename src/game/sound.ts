/* Tiny Web Audio synth for game SFX — no assets required. */

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  getCtx();
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "square",
  vol = 0.15,
  slideTo?: number,
  delay = 0,
) {
  const c = getCtx();
  if (!c || muted) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

let distCurve: Float32Array<ArrayBuffer> | null = null;
function getDistCurve() {
  if (!distCurve) {
    const n = 1024;
    distCurve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      distCurve[i] = Math.tanh(4 * x);
    }
  }
  return distCurve;
}

/** Short distorted noise burst through a bandpass — sounds like crunching bone. */
function crunch(dur: number, vol: number, freq: number, delay = 0) {
  const c = getCtx();
  if (!c || muted) return;
  const t = c.currentTime + delay;
  const buffer = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = Math.pow(1 - i / data.length, 2); // sharp decay
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(freq, t);
  bp.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.35), t + dur);
  bp.Q.value = 0.9;
  const shaper = c.createWaveShaper();
  shaper.curve = getDistCurve();
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(bp).connect(shaper).connect(g).connect(c.destination);
  src.start(t);
}

function noise(dur: number, vol = 0.2, filterFreq = 800) {
  const c = getCtx();
  if (!c || muted) return;
  const buffer = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

/** Low, wavering zombie groan — randomized pitch and length. */
function playGroan() {
  const c = getCtx();
  if (!c || muted) return;
  const t = c.currentTime;
  const dur = 0.7 + Math.random() * 0.6;
  const base = 52 + Math.random() * 45;

  const o1 = c.createOscillator();
  o1.type = "sawtooth";
  o1.frequency.setValueAtTime(base, t);
  o1.frequency.linearRampToValueAtTime(base * (0.82 + Math.random() * 0.12), t + dur);

  const o2 = c.createOscillator();
  o2.type = "square";
  o2.frequency.setValueAtTime(base * 1.013, t);
  o2.frequency.linearRampToValueAtTime(base * 0.85, t + dur);

  // vibrato wobble
  const lfo = c.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(4.5 + Math.random() * 2.5, t);
  const lfoGain = c.createGain();
  lfoGain.gain.value = 7 + Math.random() * 8;
  lfo.connect(lfoGain);
  lfoGain.connect(o1.frequency);
  lfoGain.connect(o2.frequency);

  // throaty lowpass
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(240 + Math.random() * 160, t);
  f.Q.value = 4;

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.03, t + 0.18);
  g.gain.setValueAtTime(0.05, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);

  o1.connect(f);
  o2.connect(f);
  f.connect(g).connect(c.destination);
  o1.start(t);
  o2.start(t);
  lfo.start(t);
  o1.stop(t + dur + 0.05);
  o2.stop(t + dur + 0.05);
  lfo.stop(t + dur + 0.05);
}

export const sfx = {
  groan: playGroan,
  explosion() {
    noise(0.55, 0.5, 300);
    tone(110, 0.5, "sine", 0.4, 32);
    tone(60, 0.6, "triangle", 0.3, 28, 0.04);
  },
  pickup() {
    [660, 880, 1320].forEach((f, i) => tone(f, 0.1, "triangle", 0.12, undefined, i * 0.07));
  },
  arm() {
    tone(500, 0.08, "square", 0.1, 760);
    tone(760, 0.1, "square", 0.08, 1100, 0.08);
  },
  /** Heavy SMASH: fist thump + bone crunch + wet splatter, randomized pitch. */
  splat() {
    const p = 0.9 + Math.random() * 0.25;
    tone(150 * p, 0.17, "sine", 0.55, 42); // deep impact thump
    tone(95 * p, 0.12, "triangle", 0.35, 50, 0.005); // body weight
    crunch(0.11, 0.5, (750 + Math.random() * 500) * p); // bone crack
    crunch(0.05, 0.3, 2200 * p, 0.015); // sharp snap on top
    noise(0.24, 0.28, 420); // wet splat tail
  },
  tankHit() {
    tone(200, 0.1, "sine", 0.4, 70);
    crunch(0.09, 0.45, 1400); // clang-crack off the helmet
    noise(0.07, 0.15, 2400);
  },
  /** Even heavier smash for the big guy. */
  tankSplat() {
    const p = 0.9 + Math.random() * 0.2;
    tone(110 * p, 0.3, "sine", 0.6, 34); // massive thud
    tone(70 * p, 0.22, "triangle", 0.4, 40, 0.02);
    crunch(0.16, 0.55, 520 * p); // deep bone crunch
    crunch(0.08, 0.35, 1600 * p, 0.05); // secondary crack
    noise(0.38, 0.35, 320); // long wet splatter
  },
  hurt() {
    tone(300, 0.35, "sawtooth", 0.18, 90);
    tone(220, 0.35, "square", 0.1, 70, 0.05);
  },
  miss() {
    tone(900, 0.05, "triangle", 0.05, 700);
  },
  wave() {
    tone(392, 0.12, "square", 0.1);
    tone(523, 0.12, "square", 0.1, undefined, 0.12);
    tone(659, 0.2, "square", 0.1, undefined, 0.24);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "triangle", 0.15, undefined, i * 0.13));
    tone(1319, 0.5, "triangle", 0.15, undefined, 0.55);
  },
  lose() {
    [330, 294, 262, 196].forEach((f, i) => tone(f, 0.35, "sawtooth", 0.12, undefined, i * 0.22));
  },
  click() {
    tone(700, 0.06, "square", 0.08, 900);
  },
  combo(level: number) {
    tone(600 + level * 120, 0.1, "triangle", 0.1, 900 + level * 120);
  },
};

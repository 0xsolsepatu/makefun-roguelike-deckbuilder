// EMBERFALL sound — every tone synthesized live with WebAudio.
// No audio files, no network: a lantern hum, card snaps, fire crackle.

let ctx = null;
let muted = false;
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 1200, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  card() { noise(0.08, 0.05, 2400); tone(660, 0.07, "triangle", 0.05, 880); },
  attack() { noise(0.16, 0.12, 700); tone(180, 0.18, "sawtooth", 0.08, 60); },
  fire() { noise(0.35, 0.1, 500); tone(320, 0.3, "sawtooth", 0.04, 90); },
  block() { tone(240, 0.12, "square", 0.06, 180); noise(0.06, 0.04, 3000); },
  hurt() { tone(140, 0.25, "sawtooth", 0.12, 70); },
  heal() { tone(523, 0.2, "sine", 0.08); tone(784, 0.3, "sine", 0.08, null, 0.12); },
  gold() { tone(1320, 0.09, "triangle", 0.07); tone(1760, 0.14, "triangle", 0.07, null, 0.07); },
  turn() { tone(440, 0.1, "triangle", 0.06, 554); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.1, null, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, "sine", 0.1, null, i * 0.2)); },
  click() { tone(880, 0.05, "triangle", 0.04); },
};

// audio.js — every sound is synthesised with WebAudio; no audio files.
// A soft pluck for cards, a thud for blows, a chime arpeggio for victory.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.15, gain = 0.1, delay = 0, freq = 900 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

const ELEMENT_PITCH = { ember: 392, tide: 330, thorn: 440, void: 262 };

export const sfx = {
  duelStart() { [262, 392, 523].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.4, gain: 0.1, delay: i * 0.11 })); },
  draw() { noiseBurst({ dur: 0.08, gain: 0.05, freq: 2400 }); },
  playCard(element) {
    const base = ELEMENT_PITCH[element] || 360;
    tone(base, { type: 'triangle', dur: 0.22, gain: 0.14 });
    tone(base * 1.5, { type: 'sine', dur: 0.28, gain: 0.08, delay: 0.05 });
    noiseBurst({ dur: 0.07, gain: 0.04, freq: 1800 });
  },
  strike() {
    tone(160, { type: 'sawtooth', dur: 0.2, gain: 0.1, slideTo: 60 });
    noiseBurst({ dur: 0.16, gain: 0.14, freq: 500 });
  },
  hurt() { tone(110, { type: 'square', dur: 0.25, gain: 0.07, slideTo: 55 }); },
  shield() { tone(660, { type: 'sine', dur: 0.3, gain: 0.1 }); tone(990, { type: 'sine', dur: 0.35, gain: 0.06, delay: 0.07 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: 'sine', dur: 0.3, gain: 0.08, delay: i * 0.09 })); },
  trapSpring() { tone(880, { type: 'square', dur: 0.12, gain: 0.08, slideTo: 1760 }); noiseBurst({ dur: 0.2, gain: 0.12, freq: 3000 }); },
  weaken() { tone(520, { type: 'triangle', dur: 0.35, gain: 0.1, slideTo: 190 }); },
  combo(link) { tone(523 * Math.pow(1.122, link), { type: 'triangle', dur: 0.2, gain: 0.1 }); },
  resonance() { tone(784, { type: 'sine', dur: 0.25, gain: 0.09 }); tone(1175, { type: 'sine', dur: 0.3, gain: 0.07, delay: 0.06 }); },
  denied() { tone(140, { type: 'square', dur: 0.14, gain: 0.06 }); },
  victory() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.12, delay: i * 0.13 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.55, gain: 0.11, delay: i * 0.18 })); },
};

// Sounds for the KG course, made on the device with the Web Audio API (no audio files, no network). Each picture
// sound is a short original synthesis; quiet volumes; created only after the child's first touch. (The recorded voice,
// voice.js, plays through the same audio context.)
let ctx = null, enabled = true, voiceWanted = false;
const AC = () => globalThis.AudioContext || globalThis.webkitAudioContext;
export function setSoundEnabled(on) { enabled = Boolean(on); }
/** Build 18: the recorded voice needs the audio too, also when the picture sounds are off */
export function setVoiceWanted(on) { voiceWanted = Boolean(on); }
/** the one audio context of the KG course (made after a child's touch), or null */
export function audioContext() {
  try { if (!ctx && AC()) ctx = new (AC())(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); } catch { ctx = null; }
  return ctx;
}
export function unlockAudio() {
  if (!enabled && !voiceWanted) return;
  audioContext();
}
function tone({type = 'sine', from, to = from, dur = .3, gain = .12, at = 0, filter = 0, vibrato = 0}) {
  const t0 = ctx.currentTime + at, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(from, t0); osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  let node = osc;
  if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; node.connect(f); node = f; }
  if (vibrato) { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 6; lg.gain.value = vibrato; lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur); }
  node.connect(g); g.connect(ctx.destination); osc.start(t0); osc.stop(t0 + dur + .02);
}
function noise({dur = .12, gain = .2, at = 0, band = 1500, q = 1}) {
  const t0 = ctx.currentTime + at, len = Math.ceil(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = band; f.Q.value = q; g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t0);
}
const RECIPES = {
  drum: () => { tone({from: 150, to: 55, dur: .35, gain: .45}); noise({dur: .06, gain: .25, band: 300}); },
  bell: () => { tone({from: 1046, dur: 1.1, gain: .09}); tone({from: 1568, dur: .7, gain: .05}); tone({from: 2093, dur: .4, gain: .03}); },
  clap: () => { noise({dur: .09, gain: .5, band: 1600, q: .8}); noise({dur: .09, gain: .4, band: 1300, q: .8, at: .03}); },
  horn: () => { tone({type: 'sawtooth', from: 330, dur: .18, gain: .09, filter: 1200}); tone({type: 'sawtooth', from: 330, dur: .2, gain: .09, filter: 1200, at: .24}); },
  moo: () => tone({type: 'sawtooth', from: 150, to: 105, dur: .9, gain: .12, filter: 650, vibrato: 4}),
  quack: () => { tone({type: 'square', from: 640, to: 420, dur: .16, gain: .07, filter: 1800}); tone({type: 'square', from: 640, to: 400, dur: .16, gain: .07, filter: 1800, at: .2}); },
  meow: () => { tone({type: 'triangle', from: 520, to: 820, dur: .22, gain: .12}); tone({type: 'triangle', from: 820, to: 480, dur: .35, gain: .12, at: .2}); },
  crow: () => [520, 700, 880, 640].forEach((f, i) => tone({type: 'sawtooth', from: f, to: f * 1.08, dur: i === 3 ? .5 : .16, gain: .07, filter: 1500, at: i * .17, vibrato: i === 3 ? 10 : 0})),
  chime: () => [523, 659, 784].forEach((f, i) => tone({from: f, dur: .35, gain: .08, at: i * .1})),
  pop: () => { noise({dur: .05, gain: .35, band: 2500}); tone({from: 700, to: 200, dur: .12, gain: .1}); },
  bonk: () => tone({type: 'triangle', from: 220, to: 130, dur: .2, gain: .12}),
  snap: () => tone({type: 'triangle', from: 1100, to: 900, dur: .05, gain: .08}),
  cheer: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone({from: f, dur: .4, gain: .08, at: i * .09})),
  hmm: () => { tone({type: 'triangle', from: 300, to: 260, dur: .25, gain: .07}); tone({type: 'triangle', from: 260, to: 320, dur: .3, gain: .07, at: .26}); },
  step: () => tone({type: 'triangle', from: 420, to: 380, dur: .06, gain: .04}),
  spark: () => tone({from: 1400, to: 2200, dur: .18, gain: .05}),
};
export function play(name) {
  if (!enabled) return false;
  try { unlockAudio(); if (!ctx || ctx.state !== 'running') return false; (RECIPES[name] || RECIPES.chime)(); return true; } catch { return false; }
}

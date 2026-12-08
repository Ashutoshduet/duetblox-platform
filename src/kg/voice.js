// What a child hears (Build 18): our own recorded voice pack (voice-lines.js, Google Cloud Text-to-Speech clips made
// once and shipped in the offline pack), in English, Hindi or Hinglish. The clips are small files of this website, so
// nothing is sent anywhere and they work offline once the offline pack is ready (or once heard).
// When a clip is missing (not in this copy, or offline before it was saved), the device's own voice says the line, but
// only a voice that runs on the device (localService), never one that sends the text away. An adult can choose the
// voice language or turn the voice off (settings.voiceOn / settings.voiceLang). Pictures and the hint hand still show
// every step, so the course never depends on a voice.
import {lineFor, VOICE_LANGS} from './voice-lines.js';
import {appPath} from '../app-paths.js';
import {audioContext} from './sound.js';

/** the language the children hear: the adult's choice, else the DUET Jugnu language */
export function voiceLang(settings, appLang) {
  const v = settings?.voiceLang;
  return VOICE_LANGS.includes(v) ? v : VOICE_LANGS.includes(appLang) ? appLang : 'en';
}
/** the device's own offline voice for a language (Hinglish is spoken by a Hindi voice), or null */
export function localVoice(lang, synth = globalThis.speechSynthesis) {
  if (!synth?.getVoices) return null;
  const want = lang === 'en' ? ['en-in', 'en-gb', 'en-us', 'en'] : ['hi-in', 'hi'];
  const voices = synth.getVoices().filter((v) => v.localService);
  for (const w of want) { const v = voices.find((x) => x.lang?.toLowerCase().replace('_', '-').startsWith(w)); if (v) return v; }
  return null;
}

let token = 0, source = null;
const buffers = new Map(); // clip file -> decoded sound (the last few, so a line said again starts at once)
function remember(file, buf) { buffers.set(file, buf); if (buffers.size > 24) buffers.delete(buffers.keys().next().value); }
// what was said last, for tests and for the adult settings: "clip:<line>:<lang>", "tts:…" or "none:…"
function mark(state) { try { globalThis.document?.documentElement?.setAttribute('data-kg-voice', state); } catch { /* no page */ } }
function stopNow(synth = globalThis.speechSynthesis) {
  try { source?.stop(); } catch { /* already ended */ }
  source = null;
  try { synth?.cancel?.(); } catch { /* none */ }
}
const decode = (ctx, data) => new Promise((resolve, reject) => { const p = ctx.decodeAudioData(data, resolve, reject); if (p?.then) p.then(resolve, reject); });

/**
 * Say one line (a key of VOICE_LINES) in 'en', 'hi' or 'hg'. A new line stops the one before (a polite one waits its
 * turn: it is left out while another line plays). Resolves 'clip' (our recording), 'tts' (the device's offline voice)
 * or false (nothing to say it with).
 */
export async function speak(key, lang, {ctx = audioContext(), fetchFn = globalThis.fetch, synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance, base, polite = false} = {}) {
  const line = lineFor(key, lang);
  if (!line) return false;
  if (polite && (source || synth?.speaking)) return false;   // a line is still being said: let it finish
  const my = ++token;
  stopNow(synth);
  try {
    if (!ctx || !fetchFn) throw new Error('no audio');
    let buf = buffers.get(line.file);
    if (!buf) {
      const r = await fetchFn(base === undefined ? appPath(line.file) : base + line.file);
      if (!r?.ok) throw new Error('missing clip');
      buf = await decode(ctx, await r.arrayBuffer());
      remember(line.file, buf);
    }
    if (my !== token) return false;
    if (ctx.state === 'suspended') await ctx.resume?.().catch?.(() => {});
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; g.gain.value = .9; s.connect(g); g.connect(ctx.destination);
    s.onended = () => { if (source === s) source = null; };
    s.start(); source = s;
    mark(`clip:${key}:${lang}`);
    return 'clip';
  } catch { /* no clip: the device's own voice */ }
  if (my !== token) return false;
  const voice = localVoice(lang, synth);
  if (voice && Utterance) {
    try {
      const u = new Utterance(line.text); u.voice = voice; u.lang = voice.lang; u.rate = .9; u.pitch = 1.05;
      synth.speak(u); mark(`tts:${key}:${lang}`); return 'tts';
    } catch { /* cannot speak */ }
  }
  mark(`none:${key}:${lang}`);
  return false;
}
export function stopSpeaking() { token++; stopNow(); }
/** forget the decoded clips (tests) */
export function clearVoiceCache() { buffers.clear(); }

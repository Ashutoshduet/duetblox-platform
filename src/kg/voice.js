// Optional spoken prompts (off unless an adult turns them on). Uses the browser's speech voices ONLY when the voice
// runs on the device (localService), so nothing is sent anywhere and it works offline. Pictures and the hint hand
// always carry every instruction, so the course never depends on a voice.
const PROMPTS = {
  start: ['Watch the picture. Then drag the blocks.', 'चित्र देखो। फिर ब्लॉक खींचो।'],
  play: ['Press the green button.', 'हरा बटन दबाओ।'],
  tap: ['Tap the picture.', 'चित्र को टैप करो।'],
  again: ['Almost! Try again.', 'बस थोड़ा-सा! फिर से करो।'],
  hint: ['Look at the hand.', 'हाथ को देखो।'],
  great: ['Well done!', 'शाबाश!'],
};
export function localVoice(lang, synth = globalThis.speechSynthesis) {
  if (!synth?.getVoices) return null;
  const want = lang === 'en' ? ['en-in', 'en-gb', 'en-us', 'en'] : ['hi-in', 'hi'];
  const voices = synth.getVoices().filter((v) => v.localService);
  for (const w of want) { const v = voices.find((x) => x.lang?.toLowerCase().replace('_', '-').startsWith(w)); if (v) return v; }
  return null;
}
export function speak(key, lang, synth = globalThis.speechSynthesis) {
  const text = PROMPTS[key]?.[lang === 'en' ? 0 : 1];
  const voice = text && localVoice(lang, synth);
  if (!voice) return false;
  try { synth.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = .9; u.pitch = 1.1; synth.speak(u); return true; } catch { return false; }
}
export function stopSpeaking() { try { globalThis.speechSynthesis?.cancel(); } catch { /* none */ } }

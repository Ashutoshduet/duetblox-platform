// Build 18: every clip the KG voice pack needs, from src/kg/voice-lines.js → tools/kg-voice/jobs.json (no API call).
// One job per clip file: Hindi and Hinglish lines that are word for word the same share one clip.
//   node tools/kg-voice/jobs.mjs
import {writeFileSync} from 'node:fs';
import {VOICE_LINES, VOICES, VOICE_RATE, VOICE_LANGS, lineFor, voiceOf} from '../../src/kg/voice-lines.js';

const jobs = new Map();
for (const key of Object.keys(VOICE_LINES)) for (const lang of VOICE_LANGS) {
  const l = lineFor(key, lang), voice = VOICES[voiceOf(lang)];
  const job = jobs.get(l.file) || {out: `public/${l.file}`, voice, languageCode: voice.slice(0, 5), rate: VOICE_RATE, text: l.text, lines: []};
  job.lines.push(`${key}/${lang}`); jobs.set(l.file, job);
}
const list = [...jobs.values()].sort((a, b) => a.out.localeCompare(b.out));
writeFileSync(new URL('./jobs.json', import.meta.url), JSON.stringify(list, null, 1) + '\n');
console.log(`jobs.json: ${list.length} clips for ${Object.keys(VOICE_LINES).length} lines × ${VOICE_LANGS.length} languages, ${list.reduce((n, j) => n + j.text.length, 0)} characters`);

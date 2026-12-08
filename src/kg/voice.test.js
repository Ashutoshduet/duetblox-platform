// Build 18 voice pack: every line a child hears in English, हिन्दी and Hinglish; a recorded clip for every line in all
// three languages, named by the hash of its voice, pace and text; nothing left over; the fallback when a clip is
// missing (only the device's own offline voice) and the adult's voice-off and voice-language settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {VOICE_LINES, VOICES, VOICE_RATE, VOICE_LANGS, clipFile, lineFor, fnv64, voiceOf} from './voice-lines.js';
import {LESSONS} from './lessons.js';
import {ANIMALS, createKGStore} from './store.js';
import {AVATAR_COLORS} from './art.js';
import {speak, voiceLang, stopSpeaking, clearVoiceCache} from './voice.js';

const DEV = /[ऀ-ॿ]/, LATIN = /[A-Za-z]/;
const PUB = new URL('../../public/', import.meta.url);
const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('every line is in English, हिन्दी and Hinglish (spoken in Devanagari, with a Roman copy for adults)', () => {
  const problems = [];
  for (const [key, l] of Object.entries(VOICE_LINES)) {
    if (!l.en || DEV.test(l.en) || !LATIN.test(l.en)) problems.push(`${key}: English`);
    if (!l.hi || !DEV.test(l.hi) || /[A-Za-z]/.test(l.hi)) problems.push(`${key}: Hindi must be Devanagari only`);
    if (!l.hg || !DEV.test(l.hg) || /[A-Za-z]/.test(l.hg)) problems.push(`${key}: Hinglish is spoken from Devanagari`);
    if (!l.hgRoman || DEV.test(l.hgRoman) || !LATIN.test(l.hgRoman)) problems.push(`${key}: Hinglish Roman copy`);
    for (const t of [l.en, l.hi, l.hg]) if (t.length > 140) problems.push(`${key}: too long for a small child (${t.length})`);
  }
  assert.deepEqual(problems, []);
});

test('every lesson, every animal\'s turn and every picture colour has its line; every other line is used by the code', () => {
  for (const l of LESSONS) assert.ok(VOICE_LINES[`L.${l.id}`], `lesson ${l.id}`);
  for (const a of ANIMALS) assert.ok(VOICE_LINES[`p.turn.${a}`], `turn ${a}`);
  AVATAR_COLORS.forEach((_, i) => assert.ok(VOICE_LINES[`p.col.${i}`], `colour ${i}`));
  for (const n of [1, 2, 3]) assert.ok(VOICE_LINES[`w.${n}`]);
  const code = ['LessonPlayer.jsx', 'KGCourse.jsx', 'StoryMaker.jsx', 'Turns.jsx', 'AdultArea.jsx', 'turns.js'].map(src).join('\n');
  const dynamic = /^(L\.|p\.turn\.|p\.col\.|w\.)/;
  const unused = Object.keys(VOICE_LINES).filter((k) => !dynamic.test(k) && !code.includes(`'${k}'`));
  assert.deepEqual(unused, [], 'lines no screen says (they would cost characters for nothing)');
  assert.deepEqual(Object.keys(VOICE_LINES).filter((k) => k.startsWith('L.') && !LESSONS.some((l) => `L.${l.id}` === k)), [], 'lines of lessons that do not exist');
});

test('clip names: FNV-1a 64 of voice | pace | text, one folder per voice (Hinglish uses the Hindi voice)', () => {
  assert.equal(fnv64(''), 'cbf29ce484222325');
  assert.equal(fnv64('a'), 'af63dc4c8601ec8c');
  assert.equal(fnv64('foobar'), '85944171f73967e8');
  assert.equal(voiceOf('hg'), 'hi'); assert.equal(voiceOf('en'), 'en');
  assert.equal(VOICES.hi, 'hi-IN-Chirp3-HD-Kore'); assert.match(VOICES.en, /^en-IN-Chirp3-HD-/);
  assert.ok(VOICE_RATE >= .85 && VOICE_RATE <= .9);
  const l = lineFor('w.3', 'hi');
  assert.equal(l.file, `kg-voice/hi/${fnv64(`${VOICES.hi}|${VOICE_RATE}|${VOICE_LINES['w.3'].hi}`)}.mp3`);
  assert.equal(clipFile('hg', 'शेर की बारी!'), clipFile('hi', 'शेर की बारी!'), 'the same words share one clip');
  assert.notEqual(clipFile('hi', 'वाह!'), clipFile('hi', 'वाह!!'), 'a changed text gets a new clip');
  assert.equal(lineFor('nope', 'en'), null);
});

const isMp3 = (b) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
test('a recorded clip exists for every line in all three languages (mono MP3, not empty), and no clip is left over', () => {
  const want = new Map(), missing = [];
  for (const key of Object.keys(VOICE_LINES)) for (const lang of VOICE_LANGS) {
    const f = lineFor(key, lang).file; want.set(f, `${key}/${lang}`);
    const p = new URL(f, PUB);
    if (!existsSync(p)) { missing.push(`${key} ${lang}`); continue; }
    const b = readFileSync(p);
    assert.ok(b.length > 1500 && b.length < 120000, `${f}: ${b.length} bytes`);
    assert.ok(isMp3(b), `${f} is an MP3`);
  }
  assert.deepEqual(missing, [], 'run tools/kg-voice/gen_kg_voice.py run on the owner\'s computer');
  let bytes = 0; const extra = [];
  for (const v of ['en', 'hi']) for (const f of readdirSync(new URL(`kg-voice/${v}/`, PUB))) {
    bytes += statSync(new URL(`kg-voice/${v}/${f}`, PUB)).size;
    if (!want.has(`kg-voice/${v}/${f}`)) extra.push(`${v}/${f}`);
  }
  assert.deepEqual(extra, [], 'clips no line uses');
  assert.ok(bytes < 8 * 1048576, `the voice pack is small (${(bytes / 1048576).toFixed(2)} MB)`);
  console.log(`# voice pack: ${want.size} clips, ${(bytes / 1048576).toFixed(2)} MB`);
});

// ---------- the player: clip, fallback, voice off ----------
function fakeAudio() {
  const log = [];
  const ctx = {state: 'running', destination: {}, decodeAudioData: async (b) => ({len: b.byteLength}),
    createGain: () => ({gain: {value: 1}, connect() {}}),
    createBufferSource: () => ({connect() {}, start() { log.push('start'); }, stop() { log.push('stop'); }}), log};
  return ctx;
}
const okFetch = (urls) => async (u) => { urls.push(u); return {ok: true, arrayBuffer: async () => new ArrayBuffer(4000)}; };
const noFetch = (urls) => async (u) => { urls.push(u); return {ok: false, status: 404}; };
function fakeSynth(voices) { const said = []; return {said, speaking: false, getVoices: () => voices, cancel() {}, speak(u) { said.push(u.text); }}; }
class Utt { constructor(text) { this.text = text; } }

test('a line plays our recorded clip from this website (no other address)', async () => {
  clearVoiceCache();
  const urls = [], ctx = fakeAudio();
  assert.equal(await speak('L.u1-1', 'hi', {ctx, fetchFn: okFetch(urls), synth: fakeSynth([]), Utterance: Utt, base: '/duetblox/'}), 'clip');
  assert.deepEqual(urls, ['/duetblox/' + lineFor('L.u1-1', 'hi').file]);
  assert.ok(ctx.log.includes('start'));
  // said again: from memory, no second download
  assert.equal(await speak('L.u1-1', 'hi', {ctx, fetchFn: okFetch(urls), synth: fakeSynth([]), Utterance: Utt, base: '/duetblox/'}), 'clip');
  assert.equal(urls.length, 1);
  stopSpeaking();
});

test('a missing clip: the device\'s own OFFLINE voice says it; a voice that would send the text away is never used', async () => {
  clearVoiceCache();
  const urls = [], local = fakeSynth([{lang: 'hi-IN', localService: true, name: 'Lekha'}]);
  assert.equal(await speak('w.2', 'hg', {ctx: fakeAudio(), fetchFn: noFetch(urls), synth: local, Utterance: Utt, base: '/'}), 'tts');
  assert.deepEqual(local.said, [VOICE_LINES['w.2'].hg], 'Hinglish is said by the Hindi voice from its Devanagari text');
  const remote = fakeSynth([{lang: 'en-US', localService: false, name: 'Cloud'}]);
  assert.equal(await speak('w.2', 'en', {ctx: fakeAudio(), fetchFn: noFetch(urls), synth: remote, Utterance: Utt, base: '/'}), false);
  assert.deepEqual(remote.said, []);
  assert.equal(await speak('w.2', 'en', {ctx: null, fetchFn: null, synth: fakeSynth([{lang: 'en-IN', localService: true}]), Utterance: Utt, base: '/'}), 'tts', 'no audio at all: the device voice');
});

test('a polite line waits its turn; a new line stops the one playing', async () => {
  clearVoiceCache();
  const urls = [], ctx = fakeAudio();
  await speak('L.w1', 'en', {ctx, fetchFn: okFetch(urls), synth: fakeSynth([]), Utterance: Utt, base: '/'});
  assert.equal(await speak('h.hand', 'en', {ctx, fetchFn: okFetch(urls), synth: fakeSynth([]), Utterance: Utt, base: '/', polite: true}), false, 'polite: left out');
  assert.equal(await speak('h.hand', 'en', {ctx, fetchFn: okFetch(urls), synth: fakeSynth([]), Utterance: Utt, base: '/'}), 'clip');
  assert.ok(ctx.log.includes('stop'), 'the first line was stopped');
  stopSpeaking();
});

test('voice settings: on by default; the adult picks the language or turns it off (saved on this device only)', () => {
  const m = new Map(), ls = {getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v))};
  const s = createKGStore(ls);
  assert.equal(s.snapshot().settings.voiceOn, true); assert.equal(s.snapshot().settings.voiceLang, 'app');
  assert.equal(voiceLang(s.snapshot().settings, 'hg'), 'hg', 'same as the app');
  s.setSettings({voiceLang: 'hi'}); assert.equal(voiceLang(s.snapshot().settings, 'en'), 'hi');
  s.setSettings({voiceOn: false, voiceLang: 'xx'});
  const again = createKGStore(ls).snapshot().settings;
  assert.equal(again.voiceOn, false); assert.equal(again.voiceLang, 'app');
  // an older device (Build 10–17 kept "voice: false" for everyone): the recorded voice is on
  m.set('duetblox:kg:v1', JSON.stringify({version: 1, profiles: {}, settings: {lang: 'hi', voice: false}}));
  assert.equal(createKGStore(ls).snapshot().settings.voiceOn, true);
  for (const f of ['LessonPlayer.jsx', 'KGCourse.jsx', 'StoryMaker.jsx']) assert.match(src(f), /voiceOn !== false/, `${f} says nothing when the voice is off`);
});

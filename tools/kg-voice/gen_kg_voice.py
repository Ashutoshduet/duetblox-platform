"""The KG picture course's voice pack (DUET Jugnu, Build 18) with Google Cloud Text-to-Speech, made on the owner's
computer only (modelled on duet-lms-media devtools/tts/gen_gcloud.py). Every line a child hears, in English (en-IN) and
in Hindi and Hinglish (hi-IN; Hinglish written in Devanagari for the Hindi voice), from src/kg/voice-lines.js.

  node tools/kg-voice/jobs.mjs                      first: writes tools/kg-voice/jobs.json (no API call)
  python3 tools/kg-voice/gen_kg_voice.py count      characters a run would bill now, and what was billed so far (no call)
  python3 tools/kg-voice/gen_kg_voice.py voices     the en-IN and hi-IN Chirp 3 HD voices this key can use (no charge)
  python3 tools/kg-voice/gen_kg_voice.py run [--limit N] [--budget C]
                                                    makes the missing clips (at most N in this call; a stopped run is
                                                    simply started again: a clip that exists is done)
  python3 tools/kg-voice/gen_kg_voice.py check      every clip: there, named by its voice/pace/text hash, mono MP3, not
                                                    silent, -16 LUFS (peaks limited), short lead silence; no orphans
  python3 tools/kg-voice/gen_kg_voice.py samples DIR KEY/LANG …   copies those clips and their texts to DIR (no call)

Budget: Google's free tier is 1 million characters a month and this build may use at most 60,000 (--budget). Every
character sent is added to a ledger (DUET_KG_LEDGER, default ~/kg-voice-billed.json) BEFORE the call, retries included;
a run prints the count first and stops before any call that would go over the budget.
The API key is read from DUET_GCLOUD_KEY_FILE (default ~/.duet/gcloud-tts.key, must not be readable by others) and is
sent only in the X-Goog-Api-Key header; it is never printed, logged or written anywhere else.
Clips: mono, 24 kHz, 32 kbit/s MP3; loudness -16 LUFS (ITU-R BS.1770) with peaks limited under -2 dBFS; the silence
Google puts before a line is trimmed (short clips start at once), the end keeps a short tail. A clip that comes back
silent is asked for again (3 tries), never saved silent."""
import base64, concurrent.futures as cf, json, os, re, stat, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
JOBS = os.path.join(HERE, 'jobs.json')
KEYFILE = os.path.expanduser(os.environ.get('DUET_GCLOUD_KEY_FILE', '~/.duet/gcloud-tts.key'))
LEDGER = os.path.expanduser(os.environ.get('DUET_KG_LEDGER', '~/kg-voice-billed.json'))
API = 'https://texttospeech.googleapis.com/v1'
LUFS, PEAK, BITRATE, RATE_HZ = -16.0, -2.0, '32k', 24000  # (peaks limited a little lower than -1.5: MP3 adds overshoot)
BUDGET = 60_000


def fnv64(text):
    """FNV-1a 64 of the UTF-8 bytes (src/kg/voice-lines.js fnv64): the clip's name"""
    h = 0xcbf29ce484222325
    for b in text.encode('utf-8'): h = ((h ^ b) * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return f'{h:016x}'


def jobs():
    if not os.path.exists(JOBS): sys.exit('jobs.json is missing: run "node tools/kg-voice/jobs.mjs" first')
    out = json.load(open(JOBS, encoding='utf-8'))
    for j in out:
        j['path'] = os.path.join(REPO, j['out'])
        want = f"{fnv64(j['voice'] + '|' + str(j['rate']) + '|' + j['text'])}.mp3"
        if os.path.basename(j['out']) != want: sys.exit(f"jobs.json is out of date for {j['lines'][0]}: run jobs.mjs again")
    return out


def ledger():
    return json.load(open(LEDGER, encoding='utf-8')) if os.path.exists(LEDGER) else {'billed': 0, 'calls': 0}


LOCK = threading.Lock()


def bill(n, budget):
    """adds n characters to the ledger before a call; refuses a call that would go over the budget"""
    with LOCK:
        d = ledger()
        if d['billed'] + n > budget: raise SystemExit(f"stopped: {d['billed'] + n:,} characters would be over the budget of {budget:,}")
        d['billed'] += n; d['calls'] += 1
        tmp = LEDGER + '.tmp'; json.dump(d, open(tmp, 'w', encoding='utf-8')); os.replace(tmp, LEDGER)


def api_key():
    if not os.path.exists(KEYFILE): sys.exit(f'no key file (set DUET_GCLOUD_KEY_FILE)')
    if os.stat(KEYFILE).st_mode & (stat.S_IRWXG | stat.S_IRWXO): sys.exit('the key file is readable by others: chmod 600 it first')
    k = open(KEYFILE, encoding='utf-8').read().strip()
    if not k or len(k.split()) != 1: sys.exit('the key file must hold just the API key')
    return k


def call(key, path, body=None, tries=5):
    data = json.dumps(body).encode() if body is not None else None
    for n in range(tries):
        req = urllib.request.Request(API + path, data=data, method='POST' if data else 'GET',
                                     headers={'X-Goog-Api-Key': key, 'Content-Type': 'application/json; charset=utf-8'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:200]
            if e.code in (429, 500, 502, 503, 504) and n < tries - 1: time.sleep(2 ** n); continue
            raise SystemExit(f'Google said {e.code}: {msg}')
        except urllib.error.URLError as e:
            if n < tries - 1: time.sleep(2 ** n); continue
            raise SystemExit(f'network: {e.reason}')


def fetch(key, j, wav, budget):
    """one request (billed first): the line as Google says it, 24 kHz mono WAV"""
    bill(len(j['text']), budget)
    r = call(key, '/text:synthesize', {'input': {'text': j['text']}, 'voice': {'languageCode': j['languageCode'], 'name': j['voice']},
                                       'audioConfig': {'audioEncoding': 'LINEAR16', 'sampleRateHertz': RATE_HZ, 'speakingRate': j['rate']}})
    open(wav, 'wb').write(base64.b64decode(r['audioContent']))


def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], capture_output=True, text=True)


def loudness(src, filters=''):
    """integrated loudness (LUFS) and true peak (dBTP) after filters (ffmpeg loudnorm, measuring only)"""
    af = (filters + ',' if filters else '') + 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json'
    e = ff('-i', src, '-af', af, '-f', 'null', '-').stderr
    m = json.loads(e[e.rindex('{'):e.rindex('}') + 1])
    return float(m['input_i']), float(m['input_tp'])


def duration(f):
    try: return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip())
    except ValueError: return 0.0


# lead silence trimmed to ~50 ms (short clips start at once), the tail to ~150 ms; a soft 20 ms fade-in after the cut
TRIM = ('highpass=f=60,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,'
        'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,afade=t=in:d=0.02')
LIMIT = f'alimiter=limit={10 ** (PEAK / 20):.3f}:attack=5:release=60:level=0'


def make(key, j, budget):
    with tempfile.TemporaryDirectory() as d:
        w, t = os.path.join(d, 'g.wav'), os.path.join(d, 't.wav')
        for n in range(3):  # Google now and then sends back silence: ask again, never save it silent
            fetch(key, j, w, budget)
            ff('-y', '-loglevel', 'error', '-i', w, '-af', TRIM, t)
            if duration(t) >= 0.25 and loudness(t)[0] > -60: break
        else: raise SystemExit(f"Google sent silence 3 times for {j['lines'][0]}")
        i, _ = loudness(t)
        gain = max(-20.0, min(20.0, LUFS - i))
        os.makedirs(os.path.dirname(j['path']), exist_ok=True); part = j['path'] + '.part.mp3'
        for n in range(3):  # the limiter can take a little loudness away: measure the MP3 and correct the gain (no new call)
            r = ff('-y', '-loglevel', 'error', '-i', t, '-af', f'volume={gain:.2f}dB,{LIMIT}', '-ac', '1', '-ar', str(RATE_HZ), '-b:a', BITRATE, part)
            if r.returncode: raise SystemExit('ffmpeg: ' + r.stderr[:200])
            i2, tp2 = loudness(part)
            if abs(i2 - LUFS) <= 0.8 and tp2 <= -1.0: break
            gain = max(-20.0, min(20.0, gain + (LUFS - i2) - max(0.0, tp2 + 1.0)))
        os.replace(part, j['path'])


def cmd_count():
    js = jobs(); todo = [j for j in js if not os.path.exists(j['path'])]; L = ledger()
    for lang in ('en', 'hi'):
        a = [j for j in js if f'/{lang}/' in j['out']]; b = [j for j in todo if f'/{lang}/' in j['out']]
        print(f"  {lang} voice ({a[0]['voice'] if a else '-'}): {len(a)} clips, {sum(len(j['text']) for j in a):,} characters; still to make: {len(b)} clips, {sum(len(j['text']) for j in b):,} characters")
    print(f"{len(js)} clips, {sum(len(j['text']) for j in js):,} characters in all; still to make {len(todo)} clips, {sum(len(j['text']) for j in todo):,} characters")
    print(f"billed so far (ledger): {L['billed']:,} characters in {L['calls']} calls; budget {BUDGET:,}")


def cmd_voices():
    key = api_key()
    for lc in ('en-IN', 'hi-IN'):
        v = call(key, f'/voices?languageCode={lc}').get('voices', [])
        ch = sorted(x['name'] for x in v if 'Chirp3-HD' in x['name'])
        print(lc, len(ch), 'Chirp 3 HD voices:', ' '.join(n.rsplit('-', 1)[-1] for n in ch))


def cmd_run(limit, budget):
    js = jobs(); todo = [j for j in js if not os.path.exists(j['path'])][:limit]; L = ledger()
    c = sum(len(j['text']) for j in todo)
    print(f"{len(todo)} clips to make now, {c:,} characters; billed so far {L['billed']:,}; budget {budget:,}", flush=True)
    if L['billed'] + c > budget: sys.exit(f"stopped before any call: {L['billed'] + c:,} characters would be over the budget of {budget:,}")
    if not todo: print('ALL DONE: every clip is there'); return
    key = api_key(); failed = []; done = [0]; t0 = time.time()

    def one(j):
        try: make(key, j, budget); done[0] += 1
        except SystemExit as e: failed.append((j['lines'][0], str(e)[:160]))
        except Exception as e: failed.append((j['lines'][0], str(e)[:160]))
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(one, todo))
    L = ledger(); left = sum(1 for j in js if not os.path.exists(j['path']))
    print(f"{done[0]} clips made in {time.time() - t0:.0f}s; {len(failed)} failed; {left} still to make; billed so far {L['billed']:,} characters in {L['calls']} calls", flush=True)
    for k, e in failed[:5]: print('  failed:', k, e)
    if failed: sys.exit(1)


def cmd_check():
    js = jobs(); bad = []; total = 0; want = set()
    for j in js:
        want.add(os.path.abspath(j['path']))
        if not os.path.exists(j['path']): bad.append(f"{j['lines'][0]}: missing"); continue
        total += os.path.getsize(j['path'])
        p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels,sample_rate,codec_name', '-of', 'csv=p=0', j['path']], capture_output=True, text=True).stdout.strip()
        if p != f'mp3,{RATE_HZ},1': bad.append(f"{j['lines'][0]}: {p} (want mp3, {RATE_HZ} Hz, mono)")
        i, tp = loudness(j['path']); dur = duration(j['path'])
        mv = re.search(r'max_volume: (-?[\d.]+) dB', ff('-i', j['path'], '-af', 'volumedetect', '-f', 'null', '-').stderr)
        lead = ff('-i', j['path'], '-af', 'silencedetect=n=-45dB:d=0.25', '-f', 'null', '-').stderr
        m = re.search(r'silence_start: (-?[\d.]+)', lead)
        if not mv or float(mv.group(1)) < -20: bad.append(f"{j['lines'][0]}: silent or too quiet ({mv.group(1) if mv else '?'} dB)")
        if not (-17.5 <= i <= -14.5): bad.append(f"{j['lines'][0]}: loudness {i:.1f} LUFS (want -16 ± 1.5)")
        if tp > -0.5: bad.append(f"{j['lines'][0]}: true peak {tp:.1f} dBTP")
        if not (0.4 <= dur <= 15): bad.append(f"{j['lines'][0]}: {dur:.2f} s long")
        if m and float(m.group(1)) <= 0.05: bad.append(f"{j['lines'][0]}: starts with silence")
    for v in ('en', 'hi'):
        d = os.path.join(REPO, 'public', 'kg-voice', v)
        for f in (sorted(os.listdir(d)) if os.path.isdir(d) else []):
            if os.path.abspath(os.path.join(d, f)) not in want: bad.append(f'orphan clip {v}/{f}')
    print(f"check: {len(js)} clips, {total / 1048576:.2f} MB; {len(bad)} problems")
    if '--remake' in sys.argv:  # take away the clips with a problem, so "run" makes them again (bills their characters)
        for b in bad:
            k = b.split(':')[0]
            for j in js:
                if k in j['lines'] and os.path.exists(j['path']): os.remove(j['path']); print('  removed for a new take:', k)
    for b in bad[:30]: print('  ' + b)
    if bad: sys.exit(1)


def cmd_samples(d, picks):
    js = jobs(); by = {}
    for j in js:
        for l in j['lines']: by[l] = j
    os.makedirs(d, exist_ok=True); lines = []
    for n, k in enumerate(picks, 1):
        j = by.get(k)
        if not j: sys.exit(f'no such line {k}')
        name = f"{n:02d}-{k.replace('/', '-').replace('.', '-')}.mp3"
        open(os.path.join(d, name), 'wb').write(open(j['path'], 'rb').read())
        lines.append(f"{name}\n    voice {j['voice']}, pace {j['rate']}, {os.path.getsize(j['path'])} bytes, {duration(j['path']):.1f} s\n    said: {j['text']}\n")
    open(os.path.join(d, 'samples.txt'), 'w', encoding='utf-8').write('DUET Jugnu KG voice pack – samples (Build 18)\n\n' + '\n'.join(lines))
    print(f'samples: {len(picks)} clips in {d}')


if __name__ == '__main__':
    a = sys.argv[1:] or ['count']
    if a[0] == 'count': cmd_count()
    elif a[0] == 'voices': cmd_voices()
    elif a[0] == 'run': cmd_run(int(a[a.index('--limit') + 1]) if '--limit' in a else 10_000, int(a[a.index('--budget') + 1]) if '--budget' in a else BUDGET)
    elif a[0] == 'check': cmd_check()
    elif a[0] == 'samples' and len(a) > 2: cmd_samples(a[1], a[2:])
    else: sys.exit(__doc__)

// DUET STEM Challenge (Build 9) in DUETBlox: a task of the challenge in Python Blocks (blocks with live Python, or
// Python text), its turtle drawing, "Check my work" (the checker of check.js, in the same local Python runtime), and
// in a round the submission to the DUET STEM LMS on duetpower.in. Opened from the challenge page:
//   ?dc=practice | ?dc=<task> | ?dc=<task>&dr=<round>    practice (offline too) or a task of a round   (#/challenge)
//   ?dcview=<submission>                                  a submission opened again (the student, their teacher, organisers)
//   ?dcverify=<round>                                     organisers: re-verify the round's DUETBlox work with the server's seeds
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, Blocks, Check, Code2, Lightbulb, List, Play, Redo2, RotateCcw, Send, Square, Trophy, Turtle, Type, Undo2, X} from 'lucide-react';
import {useLessonLocale, setLessonLocale} from '../learn/LearnCenter.jsx';
import {langFromCode} from '../i18n/lang.js';
import {serverText} from './errors.js';
import BlocklyPane, {prepareBlockly} from '../pyblocks/BlocklyPane.jsx';
import CodeView from '../pyblocks/CodeView.jsx';
import TurtleStage from '../pyblocks/TurtleStage.jsx';
import {TurtleRunner} from '../pyblocks/runner.js';
import {BLOX_TASKS, bloxTaskById, t3} from './tasks.js';
import {checkBlox} from './check.js';
import {api, enqueue, flushQueue, keepStart, lastWho, newId, onSite, readQueue, startOf, whoNow} from './net.js';
import '../pyblocks/pyblocks.css';
import './challenge.css';

const W = {
  name: t3('DUET STEM Challenge', 'DUET STEM चैलेंज', 'DUET STEM Challenge'),
  band: {J: t3('Nova · Class 3–5', 'नोवा · कक्षा 3–5', 'Nova · Class 3–5'), M: t3('Orbit · Class 6–8', 'ऑर्बिट · कक्षा 6–8', 'Orbit · Class 6–8'), S: t3('Zenith · Class 9–12', 'ज़ेनिथ · कक्षा 9–12', 'Zenith · Class 9–12')},   // Build 12: the band names Nova / Orbit / Zenith (the owner's choice); codes J / M / S stay
  practice: t3('Practice', 'अभ्यास', 'Practice'), round: t3('Round', 'राउंड', 'Round'), view: t3('Replay', 'दोबारा देखिए', 'Replay'),
  pick: t3('Pick a practice task', 'अभ्यास का काम चुनिए', 'Practice ka kaam chuniye'),
  pickNote: t3('Practice works without internet too. The real rounds are on duetpower.in/lms/challenge.', 'अभ्यास बिना इंटरनेट के भी चलता है। असली राउंड duetpower.in/lms/challenge पर होते हैं।', 'Practice bina internet ke bhi chalta hai. Asli rounds duetpower.in/lms/challenge par hote hain.'),
  goal: t3('Your goal', 'आपका लक्ष्य', 'Aapka lakshya'), hint: t3('Hint {i}/{n}', 'संकेत {i}/{n}', 'Hint {i}/{n}'), noHint: t3('No more hints', 'और संकेत नहीं', 'Aur hint nahi'),
  run: t3('Run', 'चलाइए', 'Run'), stop: t3('Stop', 'रोकिए', 'Stop'),
  check: t3('Check my work', 'मेरा काम जाँचिए', 'Mera kaam jaanchiye'), checkAgain: t3('Check again (same seed)', 'फिर जाँचिए (वही बीज)', 'Phir jaanchiye (wahi seed)'),
  checking: t3('Checking… (hidden tests run your program)', 'जाँच हो रही है… (छिपे टेस्ट आपका प्रोग्राम चलाते हैं)', 'Jaanch ho rahi hai… (chhupe test aapka program chalate hain)'),
  send: t3('Submit', 'जमा कीजिए', 'Submit kijiye'), sending: t3('Sending…', 'भेज रहे हैं…', 'Bhej rahe hain…'),
  // Build 28: the same controls as Python Blocks – Undo, Redo, Start again (with a question first)
  undo: t3('Undo', 'वापस लो', 'Wapas lo'), redo: t3('Redo', 'फिर करो', 'Phir karo'), again: t3('Start again', 'फिर से शुरू करो', 'Phir se shuru karo'),
  againAsk: t3('Go back to the start of this task? Your changes in this task will be replaced.', 'इस काम की शुरुआत पर लौटें? इस काम में आपके बदलाव हट जाएँगे।', 'Is task ki shuruaat par lautein? Is task ke aapke badlav hat jaayenge.'),
  tasks: t3('Tasks', 'काम', 'Tasks'), hub: t3('Challenge page', 'चैलेंज पेज', 'Challenge page'),
  allPass: t3('Every test passes. Well done!', 'सारे टेस्ट पास। शाबाश!', 'Saare test pass. Shabaash!'), some: t3('{k} of {n} tests pass.', '{n} में से {k} टेस्ट पास।', '{n} mein se {k} test pass.'),
  best: t3('best {s}', 'सबसे अच्छा {s}', 'best {s}'),
  time: t3('⏱ {t} of {l}', '⏱ {l} में से {t}', '⏱ {l} mein se {t}'), bonusNow: t3('bonus now +{b}', 'अभी बोनस +{b}', 'abhi bonus +{b}'),
  tries: t3('{n} tries left', '{n} कोशिशें बाकी', '{n} tries baaki'),
  sent: t3('Sent: {p} points{best}. {left}', 'भेजा गया: {p} अंक{best}। {left}', 'Bhej diya: {p} points{best}. {left}'), sentBest: t3(' (your best so far)', ' (अब तक का सबसे अच्छा)', ' (ab tak ka best)'),
  prov: t3('Scores are provisional until the organiser re-checks them.', 'आयोजक के दोबारा जाँचने तक अंक अस्थायी हैं।', 'Organiser ke dobara jaanchne tak points provisional hain.'),
  queued: t3('No internet: your work is kept on this device and will be sent when the internet is back (no time bonus for work sent later).', 'इंटरनेट नहीं: आपका काम इस डिवाइस पर रखा है, इंटरनेट आने पर भेजा जाएगा (बाद में भेजे काम पर समय बोनस नहीं)।', 'Internet nahi: aapka kaam is device par rakha hai, internet aane par bhej diya jayega (baad mein bheje kaam par time bonus nahi).'),
  qn: t3('{n} submission(s) waiting to be sent.', '{n} जमा भेजने बाकी।', '{n} submission bhejna baaki.'), qsent: t3('Work kept on this device was sent.', 'इस डिवाइस पर रखा काम भेज दिया गया।', 'Is device par rakha kaam bhej diya gaya.'),
  signIn: t3('Sign in on the challenge page first, then open this task from there.', 'पहले चैलेंज पेज पर साइन इन कीजिए, फिर यह काम वहीं से खोलिए।', 'Pehle challenge page par sign in kijiye, phir yeh kaam wahin se kholiye.'),
  offSite: t3('Rounds run on duetpower.in. Here you can practise.', 'राउंड duetpower.in पर होते हैं। यहाँ आप अभ्यास कर सकते हैं।', 'Rounds duetpower.in par hote hain. Yahan aap practice kar sakte hain.'),
  offStart: t3('A round\'s task starts on the server: connect to the internet and open it again.', 'राउंड का काम सर्वर पर शुरू होता है: इंटरनेट से जुड़िए और फिर खोलिए।', 'Round ka kaam server par shuru hota hai: internet se judiye aur phir kholiye.'),
  viewOf: t3('{name} · sent {at} · score {s}{st}', '{name} · भेजा {at} · अंक {s}{st}', '{name} · bheja {at} · score {s}{st}'),
  stV: t3(' (verified)', ' (जाँचा गया)', ' (verified)'), stX: t3(' (lower on re-check)', ' (दोबारा जाँच में कम)', ' (dobara jaanch mein kam)'),
  answers: t3('Answers for input() (one per line)', 'input() के जवाब (हर लाइन में एक)', 'input() ke jawab (har line mein ek)'),
  output: t3('Output', 'आउटपुट', 'Output'), drawing: t3('Drawing', 'चित्र', 'Chitra'), blocks: t3('Blocks', 'ब्लॉक', 'Blocks'), python: t3('Python', 'Python', 'Python'),
  textTask: t3('This task is written in Python text: type it in the Python panel.', 'यह काम Python टेक्स्ट में लिखना है: Python पैनल में टाइप कीजिए।', 'Yeh kaam Python text mein likhna hai: Python panel mein type kijiye.'),
  target: t3('Faint lines: the picture to draw', 'हल्की रेखाएँ: बनाना है यह चित्र', 'Halki lines: yeh chitra banana hai'),
  draft: t3('Your work on this task is saved on this device.', 'इस काम पर आपका काम इस डिवाइस पर सहेजा है।', 'Is kaam par aapka kaam is device par saved hai.'),
  verify: t3('Re-verify DUET Jugnu work', 'DUET जुगनू का काम दोबारा जाँचिए', 'DUET Jugnu ka kaam dobara jaanchiye'),
  verifyGo: t3('Start re-verifying', 'दोबारा जाँचना शुरू कीजिए', 'Dobara jaanchna shuru kijiye'),
  reDone: t3('Re-checked {n}: {v} verified, {x} lower.', '{n} दोबारा जाँचे: {v} सही, {x} कम।', '{n} dobara jaanche: {v} verified, {x} kam.'),
  late: t3('Sent after the close (offline work): {who} · {task} · {h} h late', 'बंद होने के बाद भेजा (ऑफ़लाइन काम): {who} · {task} · {h} घंटे देर', 'Band hone ke baad bheja (offline kaam): {who} · {task} · {h} ghante der'),
  reject: t3('Reject', 'अस्वीकार', 'Reject'), rejected: t3('Rejected', 'अस्वीकार किया', 'Reject kiya'),
  err: t3('Could not open: {e}', 'नहीं खुला: {e}', 'Nahi khula: {e}'), unknown: t3('This task is not in DUET Jugnu.', 'यह काम DUET जुगनू में नहीं है।', 'Yeh kaam DUET Jugnu mein nahi hai.'),
  offWork: t3('No internet: keep working. Your submission will be kept on this device and sent when the internet is back (no time bonus for work sent later).', 'इंटरनेट नहीं: काम जारी रखिए। आपका जमा इस डिवाइस पर रखा जाएगा और इंटरनेट आने पर भेजा जाएगा (बाद में भेजे काम पर समय बोनस नहीं)।', 'Internet nahi: kaam jaari rakhiye. Aapka submission is device par rakha jayega aur internet aane par bheja jayega (baad mein bheje kaam par time bonus nahi).'),
  others: t3('Work of another student is waiting on this device; it is sent when they sign in.', 'इस डिवाइस पर किसी दूसरे विद्यार्थी का काम रुका है; उनके साइन इन करने पर भेजा जाएगा।', 'Is device par kisi doosre student ka kaam ruka hai; unke sign in karne par bheja jayega.'),
  lateTitle: t3('Late work (sent after the close)', 'देर से भेजा काम (बंद होने के बाद)', 'Der se bheja kaam (band hone ke baad)'),
  lateNone: t3('No DUET Jugnu work waits for a decision.', 'DUET जुगनू का कोई काम निर्णय के इंतज़ार में नहीं।', 'DUET Jugnu ka koi kaam faisle ke intezaar mein nahi.'),
  approve: t3('Check and approve', 'जाँचकर स्वीकार कीजिए', 'Jaanch kar approve kijiye'), approved: t3('Approved: {s}', 'स्वीकार: {s}', 'Approved: {s}')
};
const tx = (o, locale, a) => {const s = (o && (o[locale] || o.en)) || ''; return a ? s.replace(/\{(\w+)\}/g, (m, k) => (a[k] == null ? '' : typeof a[k] === 'object' ? (a[k][locale] || a[k].en || '') : String(a[k]))) : s;};
const mmss = ms => {const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;};
const store = {
  get(k) {try {return JSON.parse(localStorage.getItem(k));} catch {return null;}},
  set(k, v) {try {localStorage.setItem(k, JSON.stringify(v));} catch { /* private window: this visit only */ }}
};
const seed = () => 1 + Math.floor(Math.random() * 2147483000);
const PRACTICE = BLOX_TASKS.filter(task => task.practice);
/** the target picture as turtle events (what the stage draws faintly behind the student's picture) */
function targetEvents(task) {
  if (task?.kind !== 'draw' || task.inputs) return null;
  const ev = [['N', 9, 0, 0]];
  for (const it of task.target({})) if (it.k === 'line') ev.push(['P', 9, 0, 0], ['M', 9, it.x1, it.y1, 0], ['C', 9, it.c || '#000000', 0], ['W', 9, it.w || 1, 0], ['P', 9, 1, 0], ['M', 9, it.x2, it.y2, 0]);
  return ev;
}

export default function ChallengeStudio({active = true}) {
  const locale = useLessonLocale();
  const L = (o, a) => tx(o, locale, a);
  const P = useMemo(() => new URLSearchParams(window.location.search), []);
  const [task, setTask] = useState(null);
  const [rid, setRid] = useState(P.get('dr') || '');
  const [view, setView] = useState(null);           // a submission opened again
  const [verifyRid] = useState(P.get('dcverify') || '');
  const [list, setList] = useState(false);
  const [start, setStart] = useState(null);         // a round: {s0, limit, left, skew}
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [blockCode, setBlockCode] = useState({code: '', state: null});
  const [textCode, setTextCode] = useState('');
  const [answers, setAnswers] = useState('');
  const [output, setOutput] = useState([]);
  const [problem, setProblem] = useState(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState('blocks');
  const [now, setNow] = useState(Date.now());
  const [vlog, setVlog] = useState(null);
  const [uid, setUid] = useState('');               // the LMS account doing a round's task (drafts and queued work are its own)
  const [others, setOthers] = useState(0);
  const [late, setLate] = useState(null);           // organisers: the round's DUETBlox work sent after the close
  const [deciding, setDeciding] = useState('');     // the late submission being decided (its buttons are off meanwhile)
  const runner = useRef(null), stage = useRef(null), blocks = useRef(null), saveTimer = useRef(0);
  useMemo(() => prepareBlockly(locale), [locale]);
  useEffect(() => {const l = langFromCode(P.get('lang')); if (l && l !== locale) setLessonLocale(l);}, []); // eslint-disable-line react-hooks/exhaustive-deps

  // one warm Python worker for this page
  useEffect(() => {
    runner.current = new TurtleRunner({});
    runner.current.load().catch(() => {});
    const online = () => flushQueue().then(f => {setOthers(f.others); if (f.sent) setMsg({text: W.qsent});}).catch(() => {});
    window.addEventListener('online', online); setTimeout(online, 1500);
    return () => {window.removeEventListener('online', online); runner.current?.dispose(); runner.current = null;};
  }, []);
  useEffect(() => {if (!active) {runner.current?.stop(); stage.current?.stop();}}, [active]);
  useEffect(() => {if (!start) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t);}, [start]);

  // a round's draft is kept under the account that did it (the next student on a shared computer starts afresh)
  const draftKey = (t, round = rid, who = uid) => `duetblox.dc.${round ? `${who}.${round}.` : ''}${t.id}`;
  const code = task?.mode === 'text' ? textCode : blockCode.code;
  const run = useCallback((c, o) => runner.current.run(c, o), []);

  const open = useCallback((id, opts = {}) => {
    const T = bloxTaskById(id);
    const round = opts.rid ?? rid;
    if (!T || (!T.practice && !round && !opts.view)) {setTask(null); setList(true); setMsg({bad: true, text: W.unknown}); return;}
    setTask(T); setList(false); setHints(0); setResult(null); setProblem(null); setOutput([]); setStart(null); setMsg(null);
    const d = opts.view ? null : store.get(draftKey(T, round, opts.uid ?? uid));
    const ws = opts.view ? opts.view.data?.ws : d?.ws;
    const text = opts.view ? opts.view.data?.code : d?.text;
    setTextCode(T.mode === 'text' ? (typeof text === 'string' ? text : T.text) : '');
    blocks.current?.load(T.mode === 'blocks' ? (ws || T.starter) : null);
    setAnswers('');
    setTab(T.mode === 'text' ? 'code' : 'blocks');
    stage.current?.reset();
    if (d) setMsg({text: W.draft});
    if (!opts.view) {
      const u = new URL(window.location.href); u.searchParams.set('dc', T.id); if (round) u.searchParams.set('dr', round); window.history.replaceState(null, '', u);
    }
  }, [rid, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // what the page was opened for
  useEffect(() => {
    const vid = P.get('dcview'), id = P.get('dc');
    if (verifyRid) return;
    if (vid) {
      api('sub.get', {id: vid}).then(r => {
        const s = r.sub; if (s.kind !== 'blox') throw new Error(L(W.unknown));
        setView(s); setRid(''); open(s.task, {view: s, rid: ''});
      }).catch(e => setMsg({bad: true, text: e.code === 'login' || e.code === 'csrf' ? W.signIn : {en: tx(W.err, 'en', {e: serverText(e).en}), hi: tx(W.err, 'hi', {e: serverText(e).hi || e.message}), hg: tx(W.err, 'hg', {e: serverText(e).hg || e.message})}}));
      return;
    }
    if (!id || id === 'practice') {setList(true); return;}
    if (!rid) {open(id); return;}
    // a round: whose work this is (without internet: the account last signed in on this browser)
    (onSite() ? whoNow().catch(() => lastWho()) : Promise.resolve('')).then(who => {
      if (!who) {setRid(''); setList(true); setMsg({bad: true, text: onSite() ? W.signIn : W.offSite}); return;}
      setUid(who); open(id, {uid: who});
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // a round's task: the server starts its clock
  useEffect(() => {
    if (!task || !rid || view || !uid) return;
    if (!onSite()) {setMsg({bad: true, text: W.offSite}); setRid(''); return;}
    api('task.start', {rid, task: task.id}).then(r => {const st = {s0: r.s0, limit: r.limit, left: r.left, skew: Date.now() - r.now}; setStart(st); keepStart(uid, rid, task.id, st);})
      .catch(e => {
        // no internet: a task this account started before keeps its clock, and its submission waits on the device
        const kept = e.net ? startOf(uid, rid, task.id) : null;
        if (kept) {setStart(kept); setMsg({bad: true, text: W.offWork});}
        else setMsg({bad: true, text: e.net ? W.offStart : ['login', 'csrf', 'profile'].includes(e.code) ? W.signIn : serverText(e)});
      });
  }, [task?.id, rid, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // the work is kept on this device while it is done (and at once when the page is left: a reload loses nothing)
  const pending = useRef(null);
  useEffect(() => {const flush = () => {if (pending.current) {clearTimeout(saveTimer.current); pending.current(); pending.current = null;}}; window.addEventListener('pagehide', flush); return () => window.removeEventListener('pagehide', flush);}, []);
  const keep = next => {
    if (!task || view) return;
    clearTimeout(saveTimer.current);
    const key = draftKey(task), all = {...(pending.current?.key === key ? pending.current.next : {}), ...next};
    const save = () => store.set(key, {...(store.get(key) || {}), ...all, at: Date.now()});
    pending.current = Object.assign(save, {key, next: all});
    saveTimer.current = setTimeout(() => {pending.current?.(); pending.current = null;}, 600);
  };
  const onBlocksChange = useCallback(next => {
    setBlockCode({code: next.code, state: next.state});
    if (!next.programmatic && task?.mode === 'blocks') keep({ws: next.state});
  }, [task?.id, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentCode = () => {
    if (task?.mode !== 'blocks') return textCode;
    const fresh = blocks.current?.flush?.();
    return fresh?.code ?? blockCode.code;
  };
  async function runNow() {
    if (running || !runner.current) return;
    const c = currentCode();
    setRunning(true); setProblem(null); setOutput([]); if (window.innerWidth <= 1180) setTab('stage');
    try {
      const r = await runner.current.run(c, {input: answers});
      await stage.current?.play(r.events, {onOutput: op => setOutput(prev => [...prev, op].slice(-400))});
      if (r.error) setProblem(r.error);
    } catch (e) {setProblem({message: e.message});}
    setRunning(false);
  }
  async function check(sd) {
    if (busy || !task) return null;
    setBusy(true); setMsg({text: W.checking}); setResult(null);
    const sub = {code: currentCode()};
    let res = null;
    try {res = await checkBlox(task, sub, sd || seed(), run);} catch (e) {console.warn('dc check', e);}
    setBusy(false); setMsg(null); setResult(res);
    if (res && !rid && !view) {const best = store.get('duetblox.dc.best') || {}; if (!(best[task.id] >= res.score)) {best[task.id] = res.score; store.set('duetblox.dc.best', best);}}
    return res ? {res, sub} : null;
  }
  async function submit() {
    if (!rid || !task || busy) return;
    const c = await check(); if (!c) return;
    const ws = task.mode === 'blocks' ? (blocks.current?.save?.() || blockCode.state) : null;
    const data = {code: c.sub.code, mode: task.mode, ...(ws && JSON.stringify(ws).length < 60000 ? {ws} : {})};
    const body = {rid, task: task.id, uid, data, sc: c.res.score, tests: c.res.tests.map(x => ({id: x.id, ok: x.ok, pts: x.pts, max: x.max})), cv: c.res.cv, seed: c.res.seed, fin: Date.now()};
    const qid = newId();
    setBusy(true); setMsg({text: W.sending});
    try {
      const send = () => api('sub.save', {qid, ...body});
      // one submission every 3 seconds per student: a second one sent at once waits a moment and goes by itself
      const r = await send().catch(e => (e.status === 429 && e.code === 'rate' && e.key !== 'rate_day' ? new Promise(ok => setTimeout(ok, 3500)).then(send) : Promise.reject(e)));
      setMsg({text: {en: '', hi: '', hg: ''}, sent: r});
      setStart(s => {if (!s) return s; const st = {...s, left: r.left}; keepStart(uid, rid, task.id, st); return st;});
    } catch (e) {
      if (e.net) {enqueue({uid, qid, body, at: Date.now()}); setMsg({bad: true, text: W.queued});}
      else setMsg({bad: true, text: ['login', 'csrf'].includes(e.code) ? W.signIn : serverText(e)});
    }
    setBusy(false);
  }

  // organisers: the round's DUETBlox work sent after the close, decided one by one (never by the batch re-verify)
  const loadLate = useCallback(() => api('late.list', {rid: verifyRid}).then(j => setLate({subs: j.subs.filter(s => s.kind === 'blox'), certs: j.certs})).catch(e => setLate({subs: [], err: e.message})), [verifyRid]);
  useEffect(() => {if (verifyRid) loadLate();}, [verifyRid, loadLate]);
  // one decision per late submission: its buttons are off while it is taken, and the list is read again afterwards
  // (a decided one has no buttons; the server also refuses a second decision: 409 decided)
  async function decide(s, ok) {
    if (deciding) return;
    setDeciding(s.id);
    let err = '';
    try {
      if (!ok) await api('verify.save', {id: s.id, reject: true});
      else {
        const T = bloxTaskById(s.task);
        const res = T ? await checkBlox(T, {code: s.data?.code}, s.seed, run) : {score: 0, tests: []};
        await api('verify.save', {id: s.id, sc: res.score, tests: res.tests.map(x => ({id: x.id, ok: x.ok, pts: x.pts, max: x.max})), late: 'approve'});
      }
    } catch (e) {err = e.message;}
    await loadLate();
    if (err) setLate(l => ({...l, err}));
    setDeciding('');
  }
  // organisers: re-verify the round's DUETBlox work in this browser, with the server's seeds (late work is not in this list)
  async function reverify() {
    const log = {n: 0, v: 0, x: 0, err: ''}; setVlog({...log});
    try {
      for (;;) {
        const j = await api('verify.list', {rid: verifyRid, kind: 'blox'});
        if (!j.subs.length) break;
        for (const s of j.subs) {
          const T = bloxTaskById(s.task);
          const res = T ? await checkBlox(T, {code: s.data?.code}, s.seed, run) : {score: 0, tests: []};
          const r = await api('verify.save', {id: s.id, sc: res.score, tests: res.tests.map(x => ({id: x.id, ok: x.ok, pts: x.pts, max: x.max}))});
          log.n++; if (r.st === 'v') log.v++; else log.x++;
          setVlog({...log});
        }
        if (!j.more) break;
      }
    } catch (e) {log.err = e.message;}
    setVlog({...log, done: true});
  }

  const queue = readQueue().filter(x => x.uid === (uid || lastWho()));
  const used = start ? now - start.skew - start.s0 : 0;
  const bonus = start && task ? Math.round(task.bonus * Math.max(0, 1 - used / start.limit)) : 0;
  const target = useMemo(() => targetEvents(task), [task]);
  const k = result ? result.tests.filter(x => x.ok).length : 0;

  if (verifyRid) {
    return <div className="dcb-page"><div className="dcb-card">
      <h1><Trophy size={22}/> {L(W.verify)}</h1>
      <p className="pyb-muted">{verifyRid}</p>
      {!vlog && <button className="button primary" data-dc="verify" onClick={reverify}>{L(W.verifyGo)}</button>}
      {vlog && <p data-dc="vlog" role="status">{L(W.reDone, vlog)}{vlog.done ? ' ✓' : ' …'}{vlog.err ? ` · ${vlog.err}` : ''}</p>}
      <h2 className="dcb-late-h">{L(W.lateTitle)}</h2>
      {late && !late.subs.length && <p className="pyb-muted" data-dc="late-none">{L(W.lateNone)}</p>}
      {late?.subs.map(s => <p key={s.id} className="dcb-msg" data-dc-late={s.id}>{L(W.late, {who: `${s.name}, ${s.school}`, task: s.task, h: (s.late_by / 3600000).toFixed(1)})}{' '}
        {s.st !== 'p' ? <b>{s.rej ? L(W.rejected) : L(W.approved, {s: s.vsc})}</b> : !late.certs && <>
          <button className="pyb-small-button" data-dc="approve" disabled={!!deciding} onClick={() => decide(s, true)}>{L(W.approve)}</button>{' '}
          <button className="pyb-small-button" data-dc="reject" disabled={!!deciding} onClick={() => decide(s, false)}>{L(W.reject)}</button></>}</p>)}
      {late?.err && <p className="dcb-msg bad">{late.err}</p>}
      {onSite() && <a className="button secondary" href="/lms/challenge/#org"><ArrowLeft size={15}/> {L(W.hub)}</a>}
    </div></div>;
  }

  return <div className="pyb dcb" data-tab={tab} lang={locale === 'hg' ? 'hi-Latn' : locale}>
    <header className="pyb-head">
      {onSite() && <a className="pyb-activities-button" href="/lms/challenge/"><ArrowLeft size={18}/><span>{L(W.hub)}</span></a>}
      <div className="pyb-title">
        <div className="pyb-eyebrow"><Trophy size={12}/> {L(W.name)}{task ? ` · ${L(W.band[task.band])} · ${L(view ? W.view : rid ? W.round : W.practice)}` : ''}</div>
        <div className="pyb-title-line"><h1>{task && !list ? L(task.title) : L(W.pick)}</h1>
        {start && <p className="dcb-time" data-dc="time">{L(W.time, {t: mmss(used), l: mmss(start.limit)})}{bonus > 0 ? ` · ${L(W.bonusNow, {b: bonus})}` : ''} · {L(W.tries, {n: start.left})}</p>}</div>
      </div>
      <div className="pyb-head-actions">
        {!rid && !view && <button className="pyb-help-toggle" onClick={() => setList(v => !v)} data-dc="list" aria-pressed={Boolean(list || !task)}>{task && !list ? <ArrowLeft size={16}/> : <List size={16}/>} {L(W.tasks)}</button>}
        <div className="learn-languages pyb-languages" role="group" aria-label="Language / भाषा">
          {[['en', 'en', 'English', 'EN'], ['hi', 'hi', 'हिन्दी', 'हिं'], ['hg', 'hi-Latn', 'Hinglish', 'Hing']].map(([id, lang, full, short]) => <button key={id} lang={lang} aria-pressed={locale === id} aria-label={full} onClick={() => setLessonLocale(id)}><span className="pyb-lang-full">{full}</span><span className="pyb-lang-short" aria-hidden="true">{short}</span></button>)}
        </div>
      </div>
    </header>

    {(list || !task) ? <section className="pyb-help dcb-list">
      <p>{L(W.pickNote)}</p>
      {PRACTICE.map(t => <button key={t.id} className="dcb-task" data-dc-open={t.id} onClick={() => open(t.id)}><b>{L(t.title)}</b><span>{L(W.band[t.band])}{(store.get('duetblox.dc.best') || {})[t.id] >= 0 ? ` · ${L(W.best, {s: store.get('duetblox.dc.best')[t.id]})}` : ''}</span></button>)}
      {msg && <p className={`dcb-msg ${msg.bad ? 'bad' : ''}`}>{L(msg.text)}</p>}
    </section> : <section className="pyb-help dcb-brief" data-dc="brief">
      {view && <p className="dcb-view">{L(W.viewOf, {name: view.name || '—', at: new Date(view.at).toLocaleString(locale === 'en' ? 'en-IN' : 'hi-IN'), s: view.sc, st: view.st === 'v' ? W.stV : view.st === 'x' ? W.stX : ''})}</p>}
      <p>{L(task.story)}</p>
      <p className="dcb-goal">🎯 {L(W.goal)}: {L(task.goal)}</p>
      {task.hints.slice(0, hints).map((h, i) => <p key={i} className="pyb-hint"><Lightbulb size={14}/> {L(h)}</p>)}
      <div className="dcb-actions">
        <button className="button primary" data-dc="check" disabled={busy || !active} onClick={() => check(view ? view.seed : undefined)}><Check size={16}/> {L(view ? W.checkAgain : W.check)}</button>
        {rid && !view && <button className="button primary dcb-send" data-dc="send" disabled={busy || !start || start.left <= 0} onClick={submit}><Send size={16}/> {L(W.send)}</button>}
        {!view && <button className="pyb-small-button" data-dc="hint" disabled={hints >= task.hints.length} onClick={() => setHints(h => h + 1)}><Lightbulb size={15}/> {hints >= task.hints.length ? L(W.noHint) : L(W.hint, {i: hints + 1, n: task.hints.length})}</button>}
      </div>
      {result && <div className={`dcb-result ${result.score === 100 ? 'ok' : ''}`} data-dc="result" data-score={result.score} role="status">
        <strong>{result.score} / 100</strong> <span>{result.score === 100 ? L(W.allPass) : L(W.some, {k, n: result.tests.length})}</span>
        <ul>{result.tests.map(x => <li key={x.id} className={x.ok ? 'ok' : 'no'}>{x.ok ? <Check size={14}/> : <X size={14}/>} {L(x.label)} <b>{x.pts}/{x.max}</b>{!x.ok && x.why && <small>{L(x.why)}</small>}</li>)}</ul>
      </div>}
      {msg && <p className={`dcb-msg ${msg.bad ? 'bad' : ''}`} data-dc="msg" role="status">{msg.sent ? <>{L(W.sent, {p: msg.sent.pts, best: msg.sent.best ? W.sentBest : '', left: L(W.tries, {n: msg.sent.left})})} {L(W.prov)}</> : L(msg.text)}</p>}
      {queue.length > 0 && <p className="dcb-msg bad">{L(W.qn, {n: queue.length})}</p>}
      {others > 0 && <p className="dcb-msg">{L(W.others)}</p>}
    </section>}

    <nav className="pyb-tabs" aria-label="Views">
      {[['blocks', W.blocks, Blocks], ['code', W.python, Code2], ['stage', W.drawing, Turtle]].map(([id, label, Icon]) => <button key={id} data-tab={id} aria-pressed={tab === id} onClick={() => setTab(id)}><Icon size={16}/>{L(label)}</button>)}
      {running ? <button className="pyb-run is-stop" onClick={() => {runner.current?.stop(); stage.current?.stop();}}><Square size={15}/>{L(W.stop)}</button> : <button className="pyb-run" onClick={runNow} disabled={!active || !task}><Play size={16} fill="currentColor"/>{L(W.run)}</button>}
    </nav>
    <div className="pyb-main">
      <section className="pyb-pane pyb-pane-blocks" aria-label={L(W.blocks)}>
        <div className="pyb-pane-bar"><strong><Blocks size={16}/> {L(W.blocks)}</strong>{task?.mode === 'blocks' && !view && <span className="pyb-bar-actions">
          <button className="pyb-icon-button" onClick={() => blocks.current?.undo()} aria-label={L(W.undo)} title={L(W.undo)} data-dc="undo"><Undo2 size={17}/></button>
          <button className="pyb-icon-button" onClick={() => blocks.current?.redo()} aria-label={L(W.redo)} title={L(W.redo)}><Redo2 size={17}/></button>
          <button className="pyb-small-button" data-dc="again" onClick={() => {if (window.confirm(L(W.againAsk))) {blocks.current?.load(task.starter); keep({ws: task.starter});}}}><RotateCcw size={15}/> {L(W.again)}</button></span>}</div>
        <div className={`pyb-blockly-wrap ${task?.mode === 'text' ? 'is-text-mode' : ''}`}>
          <BlocklyPane ref={blocks} locale={locale} initialState={task?.mode === 'blocks' ? task.starter : undefined} onChange={onBlocksChange} label={L(W.blocks)}/>
          {task?.mode === 'text' && <div className="pyb-text-mode-cover"><Type size={28}/><p>{L(W.textTask)}</p></div>}
        </div>
      </section>
      <section className="pyb-pane pyb-pane-code" aria-label={L(W.python)}>
        <div className="pyb-pane-bar"><strong><Code2 size={16}/> {L(W.python)}</strong>{task?.mode === 'text' && !view && <span className="pyb-bar-actions"><button className="pyb-small-button" data-dc="again" onClick={() => {if (window.confirm(L(W.againAsk))) {setTextCode(task.text); setProblem(null); keep({text: task.text});}}}><RotateCcw size={15}/> {L(W.again)}</button></span>}</div>
        <CodeView code={code} editable={task?.mode === 'text' && !view} onChange={value => {setTextCode(value); setProblem(null); keep({text: value});}} onRun={runNow}
          runningLine={null} errorLine={problem?.line || null} label={L(W.python)} onLineClick={() => {}}/>
      </section>
      <section className="pyb-pane pyb-pane-stage" aria-label={L(W.drawing)}>
        <div className="pyb-run-bar">
          {running ? <button className="button primary pyb-run-main is-stop" onClick={() => {runner.current?.stop(); stage.current?.stop();}}><Square size={15}/> {L(W.stop)}</button>
            : <button className="button primary pyb-run-main" data-dc="run" onClick={runNow} disabled={!active || !task}><Play size={16} fill="currentColor"/> {L(W.run)}</button>}
          {target && <span className="pyb-muted">{L(W.target)}</span>}
        </div>
        {/* Build 28: the drawing fills its space; errors, answers and Output scroll in a fixed box under it (nothing moves) */}
        <div className="pyb-stage-area"><div className="pyb-stage-box"><TurtleStage ref={stage} targetEvents={target} showTarget={Boolean(target)} showGrid={false} diff={null} speed={8} label={L(W.drawing)}/></div></div>
        <div className="pyb-stage-lower">
          {problem && <div className="pyb-problem" role="alert"><strong>{problem.message}</strong></div>}
          {/\binput\s*\(/.test(code) && <div className="pyb-answers"><label htmlFor="dc-answers">{L(W.answers)}</label><textarea id="dc-answers" rows={2} value={answers} onChange={e => setAnswers(e.target.value)}/></div>}
          <div className="pyb-console"><div className="pyb-console-head">{L(W.output)}</div><pre data-dc="output" tabIndex={0}>{output.map((o, i) => <span key={i}>{o.text}</span>)}</pre></div>
        </div>
      </section>
    </div>
  </div>;
}


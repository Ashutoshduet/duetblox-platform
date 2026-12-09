import React, {useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import {ArrowLeft, ArrowRight, Check, ChevronDown, Code2, Copy, Download, Eye, EyeOff, Grid3x3, ImageDown, Lightbulb, List, Play, Redo2, RotateCcw, Square, Star, Turtle, Undo2, Wand2, X, FastForward, Blocks, Type, Footprints} from 'lucide-react';
import {downloadBlob} from '../storage.js';
import {useLessonLocale, setLessonLocale} from '../learn/LearnCenter.jsx';
import BlocklyPane, {headlessCode, prepareBlockly, textToBlocks} from './BlocklyPane.jsx';
import DebugPanel from './DebugPanel.jsx';
import {buildSteps, outputUpTo, valuesAt, runToLine, lineNotes, clampStep, STEP_LIMIT} from './debug.js';
import CodeView from './CodeView.jsx';
import TurtleStage from './TurtleStage.jsx';
import {ACTIVITIES, LEVELS, FREE_PLAY, activityById, text as tr} from './activities.js';
import {createProgressStore, totals, PROGRESS_KEY} from './progress.js';
import {evaluate, codeLines} from './check.js';
import {errorHelp} from './errors.js';
import {TurtleRunner} from './runner.js';
import {t, ideaName} from './i18n.js';
import './pyblocks.css';
import HandInButton from '../handin/HandInButton.jsx'; // Build 17: Hand in to my LMS (the .py and the drawing)

let storage;
try {storage = globalThis.localStorage;} catch { /* private mode still works for this visit */ }
const knownIds = new Set([FREE_PLAY.id, ...ACTIVITIES.map(activity => activity.id)]);
const store = createProgressStore(storage, knownIds);
const ALL = [FREE_PLAY, ...ACTIVITIES];
const findActivity = id => id === FREE_PLAY.id ? FREE_PLAY : activityById(id);
const TARGET_SEED = 7;

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return undefined;
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return Boolean(matches);
}

function Stars({count, total = 3, size = 16, label}) {
  return <span className="pyb-stars" aria-label={label} role="img">{Array.from({length: total}, (_, i) => <Star key={i} size={size} className={i < count ? 'on' : ''} fill={i < count ? 'currentColor' : 'none'}/>)}</span>;
}

export default function PyBlocksStudio({active = true, onStatus}) {
  const locale = useLessonLocale();
  const {progress, storageError} = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  const activity = findActivity(progress.current) || ACTIVITIES[0];
  const saved = progress.activities[activity.id] || {};
  const L = (key, values) => t(locale, key, values);
  const ids = {help: useId(), editorHelp: useId(), input: useId(), speed: useId()};

  const [mode, setModeState] = useState(saved.mode === 'text' ? 'text' : 'blocks');
  // The mode is also kept in a ref, set at once, because Blockly reports a load
  // synchronously — before React has re-rendered with the new mode.
  const modeRef = useRef(mode);
  const setMode = next => {modeRef.current = next; setModeState(next);};
  const [blockCode, setBlockCode] = useState({code: '', lineBlocks: [null], blocks: 0});
  const [textCode, setTextCode] = useState(saved.text || '');
  const [answers, setAnswers] = useState(saved.input ?? activity.input ?? '');
  const [runState, setRunState] = useState('idle');
  const [runnerState, setRunnerState] = useState('idle');
  const [message, setMessage] = useState(null); // {key, values}: translated when shown
  const [runningLine, setRunningLine] = useState(null);
  const [problem, setProblem] = useState(null);
  const [output, setOutput] = useState([]);
  const [result, setResult] = useState(null);
  const [showDiff, setShowDiff] = useState(false);
  const [target, setTarget] = useState(null);
  const [tab, setTab] = useState('blocks');
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef(null), activitiesButton = useRef(null), drawerWasOpen = useRef(false);
  // When the activity list closes, focus goes back to the button that opened it.
  useEffect(() => {
    if (drawer) {drawerWasOpen.current = true; return;}
    if (drawerWasOpen.current) {drawerWasOpen.current = false; activitiesButton.current?.focus();}
  }, [drawer]);
  // Escape closes the list; Tab and Shift+Tab stay inside it while it is open.
  const drawerKeys = event => {
    if (event.key === 'Escape') {event.preventDefault(); setDrawer(false); return;}
    if (event.key !== 'Tab' || !drawerRef.current) return;
    const items = [...drawerRef.current.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')];
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last.focus();}
    else if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first.focus();}
  };
  // Build 28: "How it works" (the description, the key idea and the hints) opens over the work area and starts
  // closed, so the panes never move when it opens or closes.
  const [helpOpen, setHelpOpen] = useState(false);
  const [replaced, setReplaced] = useState(null);
  const [copied, setCopied] = useState(false);
  // Build 21: the step debugger – {steps, events, lineBlocks, lines, index, here, playing, limited, problem} or null
  const [debug, setDebugState] = useState(null);
  const debugRef = useRef(null);
  const setDebug = next => setDebugState(previous => {const value = typeof next === 'function' ? next(previous) : next; debugRef.current = value; return value;});

  const runner = useRef(null), stage = useRef(null), blocks = useRef(null), outputBuffer = useRef([]), saveTimer = useRef(0), pendingSave = useRef(null), targets = useRef(new Map()), activityRef = useRef(activity.id), lastRun = useRef(null);
  activityRef.current = activity.id;
  const code = mode === 'text' ? textCode : blockCode.code;
  const busy = runState !== 'idle';
  const hintsShown = Math.min(saved.hints || 0, activity.hints.length);
  const usesInput = /\binput\s*\(/.test(code);

  useMemo(() => prepareBlockly(locale), [locale]);

  // One warm Python worker for this page; it closes when the page closes.
  useEffect(() => {
    runner.current = new TurtleRunner({onState: setRunnerState});
    runner.current.load().catch(() => setMessage({key: 'pythonFailed'}));
    return () => {flushSave(); runner.current?.dispose(); runner.current = null;};
  }, []);
  useEffect(() => {if (!active) stopAll();}, [active]);
  // "How it works" floats over the panes: a tap or click anywhere else closes it (nothing under it moves).
  useEffect(() => {
    if (!helpOpen) return undefined;
    const outside = event => {if (!event.target.closest?.('.pyb-help, .pyb-help-toggle')) setHelpOpen(false);};
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [helpOpen]);
  useEffect(() => {
    const changed = event => {if (event.storageArea === storage && (event.key === PROGRESS_KEY || event.key === null)) store.refresh(event.key === null ? null : event.newValue);};
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);

  // Switching activity: load its saved work (or starter) and its target picture.
  useEffect(() => {
    flushSave();
    const entry = store.snapshot().progress.activities[activity.id] || {};
    stopAll();
    closeDebug();
    setMode(entry.mode === 'text' ? 'text' : 'blocks');
    setTextCode(entry.text || '');
    setAnswers(entry.input ?? activity.input ?? '');
    setProblem(null); setResult(null); setOutput([]); setShowDiff(false); setRunningLine(null); setReplaced(null); setMessage(null);
    setHelpOpen(false);
    blocks.current?.load(entry.workspace || activity.starter);
    stage.current?.reset();
    if (!activity.solution) {setTarget(null); return;}
    const cached = targets.current.get(activity.id);
    if (cached) {setTarget(cached); return;}
    const made = targetShape(activity);
    setTarget(made);
    if (!made) return;
    targetFor(activity).then(ready => {if (ready && activityRef.current === activity.id) setTarget(ready);}).catch(() => {});
  }, [activity.id]);

  // The target picture is the activity's own solution, run once and kept.  If that
  // run was stopped (Stop pressed while it was still going), it is made again on
  // the next check instead of leaving the activity without marking.
  function targetShape(act) {
    try {
      const solution = headlessCode(act.solution);
      return {id: act.id, code: solution.code, blocks: solution.blocks, lines: codeLines(solution.code), events: null};
    } catch {return null;}
  }
  function targetFor(act) {
    const cached = targets.current.get(act.id);
    if (cached?.events) return Promise.resolve(cached);
    const made = targetShape(act);
    if (!made || !runner.current) return Promise.resolve(null);
    return runner.current.run(made.code, {seed: TARGET_SEED, input: act.input || ''}).then(response => {
      const ready = {...made, events: response.events};
      targets.current.set(act.id, ready);
      return ready;
    });
  }

  // Work is saved shortly after each change; switching activity saves at once.
  const flushSave = () => {
    clearTimeout(saveTimer.current);
    const pending = pendingSave.current;
    pendingSave.current = null;
    if (pending) store.saveWork(pending.id, pending.work);
  };
  const saveSoon = work => {
    const id = activityRef.current;
    if (pendingSave.current && pendingSave.current.id !== id) flushSave();
    pendingSave.current = {id, work: {...(pendingSave.current?.work || {}), ...work}};
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushSave, 400);
  };
  const onBlocksChange = useCallback(next => {
    setBlockCode({code: next.code, lineBlocks: next.lineBlocks, blocks: next.blocks});
    if (next.programmatic) return; // a load by the page is not new work
    if (modeRef.current === 'blocks') saveSoon({workspace: next.state, mode: 'blocks'});
    setProblem(null);
    if (debugRef.current) closeDebug();   // the recorded steps belong to the program before this change
  }, []);

  function stopAll() {
    runner.current?.stop();
    stage.current?.stop();
  }

  const flushOutput = () => {
    if (!outputBuffer.current.length) return;
    const chunk = outputBuffer.current.splice(0);
    setOutput(previous => [...previous, ...chunk].slice(-400));
  };

  // Build 21 – the step debugger. Python runs once in the worker with the step recorder (a safe step limit), then
  // the page walks through the record: the line and block light up, the drawing and printed output follow, and the
  // variable box and the chips beside the blocks show every value.
  function closeDebug() {
    if (!debugRef.current) return;
    setDebug(null);
    setRunningLine(null);
    blocks.current?.highlight(null);
    blocks.current?.showValues(null);
  }
  const startDebug = async () => {
    if (busy || !runner.current) return;
    closeDebug();
    const blockMode = modeRef.current === 'blocks';
    const fresh = blockMode ? blocks.current?.flush?.() : null;
    const runCode = blockMode ? (fresh?.code ?? blockCode.code) : textCode;
    const lineBlocks = blockMode ? (fresh?.lineBlocks ?? blockCode.lineBlocks) : null, id = activity.id;
    setProblem(null); setResult(null); setShowDiff(false); setOutput([]); outputBuffer.current = [];
    blocks.current?.warn(null);
    if (window.innerWidth <= 820) setTab('stage');
    setRunState('running');
    setMessage({key: runner.current.state === 'ready' ? 'debugPreparing' : 'loadingPython'});
    let response;
    try {
      response = await runner.current.run(runCode, {input: answers, trace: true, limit: STEP_LIMIT});
    } catch (error) {
      setRunState('idle');
      setMessage({key: error.reason === 'stopped' ? 'stopped' : error.reason === 'timeout' ? 'timeLimit' : 'pythonFailed'});
      return;
    }
    setRunState('idle');
    if (activityRef.current !== id) return;
    const steps = buildSteps(response.events);
    setDebug({steps, events: response.events, lineBlocks, lines: runCode.split('\n'), code: runCode, index: 0, here: null, playing: false,
      limited: response.limited ? STEP_LIMIT : 0, problem: response.error || null});
    setMessage({key: 'debugReady', values: {total: steps.length}});
  };
  const goStep = next => setDebug(value => value ? {...value, index: clampStep(value.steps, typeof next === 'function' ? next(value.index) : next), playing: typeof next === 'function' ? value.playing : false} : value);
  const runToHere = () => setDebug(value => {
    if (!value || !value.here) return value;
    const target = runToLine(value.steps, value.index, [value.here]);
    if (target < 0) {setMessage({key: 'notReached'}); return value;}
    return {...value, index: target, playing: false};
  });
  const pickHere = line => setDebug(value => value ? {...value, here: line} : value);
  // a block tapped while stepping: "Run to here" goes to its first line
  const pickBlock = useCallback(id => {
    const value = debugRef.current;
    if (!value?.lineBlocks || !id) return;
    const line = value.lineBlocks.findIndex(entry => entry === id);
    if (line > 0) pickHere(line);
  }, []);
  // Showing a step: the drawing and output so far, the line, the block, and the values
  useEffect(() => {
    if (!debug) return;
    const step = debug.steps[debug.index];
    stage.current?.show(debug.events, step.index);
    setOutput(outputUpTo(debug.events, step.index));
    setRunningLine(step.end ? null : step.line);
    blocks.current?.highlight(!step.end && step.line && debug.lineBlocks ? debug.lineBlocks[step.line] : null);
    const before = debug.index > 0 ? valuesAt(debug.steps[debug.index - 1]) : {};
    const chips = Object.fromEntries(Object.entries(valuesAt(step)).map(([name, value]) => [name, {text: value[0], changed: debug.index > 0 && before[name]?.[0] !== value[0]}]));
    blocks.current?.showValues(chips);
    if (step.end && debug.problem) {
      setProblem(debug.problem);
      if (debug.lineBlocks && debug.problem.line) blocks.current?.warn(debug.lineBlocks[debug.problem.line], debug.problem.message);
    } else setProblem(null);
  }, [debug?.index, debug?.steps]);
  // Play: one step at a time at the speed of the slider, until the end
  useEffect(() => {
    if (!debug?.playing) return undefined;
    if (debug.index >= debug.steps.length - 1) {setDebug(value => value && {...value, playing: false}); return undefined;}
    const wait = progress.speed >= 10 ? 60 : Math.round(1100 / progress.speed);
    const timer = setTimeout(() => setDebug(value => value && {...value, index: Math.min(value.steps.length - 1, value.index + 1)}), wait);
    return () => clearTimeout(timer);
  }, [debug?.playing, debug?.index, progress.speed]);
  useEffect(() => {if (!active) closeDebug();}, [active]);

  const run = async () => {
    if (busy || !runner.current) return;
    closeDebug();
    const blockMode = modeRef.current === 'blocks';
    const fresh = blockMode ? blocks.current?.flush?.() : null;
    const runCode = blockMode ? (fresh?.code ?? blockCode.code) : textCode;
    const lineBlocks = blockMode ? (fresh?.lineBlocks ?? blockCode.lineBlocks) : null;
    const runSize = blockMode ? (fresh?.blocks ?? blockCode.blocks) : codeLines(runCode);
    const runMode = blockMode ? 'blocks' : 'text', id = activity.id;
    setProblem(null); setResult(null); setShowDiff(false); setOutput([]); outputBuffer.current = [];
    setHelpOpen(false);
    blocks.current?.warn(null);
    if (window.innerWidth <= 1180) setTab('stage');
    setRunState('running');
    setMessage({key: runner.current.state === 'ready' ? 'running' : 'loadingPython'});
    let response;
    try {
      response = await runner.current.run(runCode, {input: answers});
    } catch (error) {
      setRunState('idle');
      setMessage({key: error.reason === 'stopped' ? 'stopped' : error.reason === 'timeout' ? 'timeLimit' : 'pythonFailed'});
      return;
    }
    if (activityRef.current !== id) {setRunState('idle'); return;}
    setRunState('animating');
    setMessage({key: 'animating'});
    let lastLine = null;
    const outcome = await stage.current.play(response.events, {
      onLine: line => {
        flushOutput();
        if (line === lastLine) return;
        lastLine = line;
        setRunningLine(line);
        blocks.current?.highlight(line && lineBlocks ? lineBlocks[line] : null);
      },
      onOutput: op => outputBuffer.current.push({text: op.text, note: op.note})
    });
    flushOutput();
    setRunningLine(null);
    blocks.current?.highlight(null);
    setRunState('idle');
    if (outcome.stopped) {setMessage({key: 'stopped'}); return;}
    lastRun.current = {events: response.events, code: runCode};
    if (response.error) {
      setProblem(response.error);
      setMessage(response.error.line ? {key: 'problemLine', values: {n: response.error.line}} : {key: 'problem'});
      if (lineBlocks && response.error.line) blocks.current?.warn(lineBlocks[response.error.line], response.error.message);
      return;
    }
    setMessage({key: 'finished', values: {ms: response.elapsed}});
    const current = findActivity(id);
    if (!current?.check) return;
    let targetNow = targets.current.get(id) || target;
    if (!current.check.rules && !targetNow?.events && current.solution) {
      try {targetNow = await targetFor(current);} catch {targetNow = null;}
      if (activityRef.current !== id) return;
      if (targetNow) setTarget(targetNow);
    }
    if (!current.check.rules && !targetNow?.events) return;
    const entry = store.snapshot().progress.activities[id] || {};
    const verdict = evaluate({activity: current, events: response.events, targetEvents: targetNow?.events || [], code: runCode,
      size: runSize, solutionSize: runMode === 'blocks' ? targetNow?.blocks : targetNow?.lines, mode: runMode, usedSolution: entry.usedSolution === true});
    setResult(verdict);
    setShowDiff(!verdict.pass && !current.check.rules && verdict.picture.mode === 'same');
    if (verdict.stars) store.recordResult(id, verdict.stars);
  };

  const stopRun = () => {stopAll(); setMessage({key: 'stopped'});};
  const choose = id => {setDrawer(false); if (id !== activity.id) store.setCurrent(id);};
  const index = ALL.findIndex(item => item.id === activity.id);
  const step = delta => {const next = ALL[index + delta]; if (next) choose(next.id);};

  const switchToText = () => {
    closeDebug();
    flushSave();
    setTextCode(blockCode.code); setMode('text');
    store.saveWork(activity.id, {mode: 'text', text: blockCode.code});
    setTab('code');
  };
  // Build 21: back to blocks turns the Python text into blocks. Lines that cannot be blocks stay word for word in grey
  // text-only blocks, so no edit is lost; Undo brings the text back.
  const switchToBlocks = () => {
    closeDebug();
    if (textCode.trim() === blockCode.code.trim()) {
      flushSave();
      setMode('blocks');
      store.saveWork(activity.id, {mode: 'blocks', text: null});
      return;
    }
    let parsed = null;
    try {parsed = textToBlocks(textCode);} catch {parsed = null;}
    if (!parsed) {setMessage({key: 'toBlocksFailed'}); return;}
    replaceBlocks(parsed.state, 'text');
    setMessage(parsed.textLines ? {key: 'toBlocksSome', values: {n: parsed.blockLines, m: parsed.textLines}} : {key: 'toBlocksAll', values: {n: parsed.blockLines}});
  };
  const replaceBlocks = (state, kind) => {
    closeDebug();
    flushSave();
    const before = {state: blocks.current?.save(), mode, text: textCode};
    stopAll();
    setMode('blocks');
    blocks.current?.load(state);
    setReplaced(before);
    setResult(null); setProblem(null);
    if (kind === 'solution') store.markSolution(activity.id);
    if (kind === 'starter') store.resetActivity(activity.id);
    store.saveWork(activity.id, {mode: 'blocks', text: null, workspace: state});
    setTab('blocks');
  };
  const undoReplace = () => {
    if (!replaced) return;
    blocks.current?.load(replaced.state);
    setMode(replaced.mode); setTextCode(replaced.text || '');
    store.saveWork(activity.id, {mode: replaced.mode, workspace: replaced.state, text: replaced.mode === 'text' ? replaced.text : null});
    setReplaced(null);
  };
  const copyCode = async () => {
    try {await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500);}
    catch {onStatus?.('Copy is not available here. Select the code and copy it.');}
  };
  const savePng = async () => {
    try {downloadBlob(await stage.current.exportPng(), `${activity.id}-drawing.png`);}
    catch (error) {onStatus?.(error.message);}
  };

  const stats = totals(progress, ACTIVITIES);
  // 821–1180 px: blocks stay visible and the right side switches Drawing/Python.
  const wideTabs = useMediaQuery('(min-width: 821px) and (max-width: 1180px)');
  const ideaLabel = activity.idea ? ideaName(locale, activity.idea) : null;
  const level = LEVELS.find(item => item.id === activity.level);
  const loadingPython = runnerState === 'loading';
  const statusText = message ? L(message.key, message.values) : (loadingPython ? L('loadingPython') : activity.solution && !target?.events ? L('preparingTarget') : L('ready'));
  const diff = showDiff && result?.picture?.missing ? {missing: result.picture.missing, extra: result.picture.extra, shift: result.picture.shift || {x: 0, y: 0}} : null;

  return <div className="pyb" data-tab={tab} lang={locale === 'hg' ? 'hi-Latn' : locale}>
    <header className="pyb-head">
      <button ref={activitiesButton} className="pyb-activities-button" onClick={() => setDrawer(true)} aria-haspopup="dialog" aria-expanded={drawer} aria-label={`${L('activities')} ${stats.done}/${stats.total}`}><List size={18}/><span>{L('activities')}</span><small>{stats.done}/{stats.total}</small></button>
      <div className="pyb-title">
        <div className="pyb-eyebrow">{activity.level ? `${L('level', {n: activity.level})} · ${tr(level?.title, locale)} · ${L('activityNumber', {n: activity.number})}` : L('freePlay')}</div>
        <div className="pyb-title-line"><h1>{tr(activity.title, locale)}</h1>{saved.stars > 0 && <Stars count={saved.stars} size={15} label={`${saved.stars} / 3`}/>}<p className="pyb-goal" title={tr(activity.goal, locale)}>{tr(activity.goal, locale)}</p></div>
      </div>
      <div className="pyb-head-actions">
        <button className="pyb-icon-button pyb-step" onClick={() => step(-1)} disabled={index <= 0} aria-label={L('previous')} title={L('previous')}><ArrowLeft size={18}/></button>
        <button className="pyb-icon-button pyb-step" onClick={() => step(1)} disabled={index >= ALL.length - 1} aria-label={L('next')} title={L('next')}><ArrowRight size={18}/></button>
        <button className={`pyb-help-toggle ${helpOpen ? 'open' : ''}`} aria-expanded={helpOpen} aria-controls={ids.help} onClick={() => setHelpOpen(value => !value)}><Lightbulb size={16}/><span>{L('explain')}</span><small className="pyb-help-count" aria-hidden="true" data-empty={hintsShown >= activity.hints.length || undefined}>{Math.max(0, activity.hints.length - hintsShown)}</small><ChevronDown size={15}/></button>
        <div className="learn-languages pyb-languages" role="group" aria-label="Language / भाषा">
          {[['en', 'en', 'English', 'EN'], ['hi', 'hi', 'हिन्दी', 'हिं'], ['hg', 'hi-Latn', 'Hinglish', 'Hing']].map(([id, lang, full, short]) => <button key={id} lang={lang} aria-pressed={locale === id} aria-label={full} onClick={() => setLessonLocale(id)}><span className="pyb-lang-full">{full}</span><span className="pyb-lang-short" aria-hidden="true">{short}</span></button>)}
        </div>
      </div>
      {helpOpen && <section className="pyb-help" id={ids.help} aria-label={L('explain')} onKeyDown={event => {if (event.key === 'Escape') {event.stopPropagation(); setHelpOpen(false);}}}>
        <div className="pyb-help-top"><strong><Lightbulb size={16}/> {tr(activity.title, locale)}</strong><button className="pyb-icon-button" onClick={() => setHelpOpen(false)} aria-label={L('close')} title={L('close')} autoFocus><X size={16}/></button></div>
        <p className="pyb-help-goal">{tr(activity.goal, locale)}</p>
        <p>{tr(activity.explain, locale)}{ideaLabel && <span className="pyb-idea"> {L('keyIdea', {idea: ideaLabel})}</span>}</p>
        {activity.hints.length > 0 && <div className="pyb-hints">
          {activity.hints.slice(0, hintsShown).map((hint, i) => <p key={i} className="pyb-hint"><Lightbulb size={14}/> {tr(hint, locale)}</p>)}
          {hintsShown < activity.hints.length ? <button className="pyb-text-button" onClick={() => store.useHint(activity.id)}>{hintsShown ? L('anotherHint') : L('showHint')} ({hintsShown}/{activity.hints.length})</button>
            : <span className="pyb-muted">{L('noMoreHints')}</span>}
          {hintsShown >= activity.hints.length && activity.solution && <button className="pyb-text-button" onClick={() => {if (window.confirm(L('solutionConfirm'))) {replaceBlocks(activity.solution, 'solution'); setHelpOpen(false);}}}><Wand2 size={14}/> {L('showSolution')}</button>}
        </div>}
      </section>}
    </header>
    {storageError && <p className="pyb-warning" role="status">{L('storageError')}</p>}

    <nav className="pyb-tabs" aria-label="Python Blocks views">
      {[['blocks', L('blocks'), Blocks], ['code', L('python'), Code2], ['stage', L('drawing'), Turtle]].map(([id, label, Icon]) => <button key={id} data-tab={id} aria-pressed={tab === id || (id === 'stage' && tab === 'blocks' && wideTabs)} onClick={() => setTab(id)}><Icon size={16}/>{label}</button>)}
      {!busy && <button className="pyb-steps-tab" onClick={startDebug} disabled={!active} aria-label={L('debug')} title={L('debug')}><Footprints size={16}/><span>{L('debugShort')}</span></button>}
      {busy ? <button className="pyb-run is-stop" onClick={stopRun}><Square size={15}/>{L('stop')}</button> : <button className="pyb-run" onClick={run} disabled={!active}><Play size={16} fill="currentColor"/>{L('run')}</button>}
    </nav>

    <div className="pyb-main">
      <section className="pyb-pane pyb-pane-blocks" aria-label={L('blocks')}>
        <div className="pyb-pane-bar">
          <strong><Blocks size={16}/> {L('blocks')}</strong>
          <span className="pyb-bar-actions">
            <button className="pyb-icon-button" onClick={() => blocks.current?.undo()} aria-label={L('undo')} title={L('undo')} disabled={mode === 'text'}><Undo2 size={17}/></button>
            <button className="pyb-icon-button" onClick={() => blocks.current?.redo()} aria-label={L('redo')} title={L('redo')} disabled={mode === 'text'}><Redo2 size={17}/></button>
            <button className="pyb-icon-button" onClick={() => blocks.current?.cleanUp()} aria-label={L('cleanUp')} title={L('cleanUp')} disabled={mode === 'text'}><Wand2 size={17}/></button>
            <button className="pyb-small-button" onClick={() => {if (window.confirm(L('startAgainConfirm'))) replaceBlocks(activity.starter, 'starter');}}><RotateCcw size={15}/> {L('startAgain')}</button>
          </span>
        </div>
        <div className={`pyb-blockly-wrap ${mode === 'text' ? 'is-text-mode' : ''}`}>
          {replaced && <div className="pyb-replaced" role="status">{L('replaced')} <button className="pyb-text-button" onClick={undoReplace}>{L('undoReplace')}</button><button className="pyb-icon-button" aria-label={L('close')} onClick={() => setReplaced(null)}><X size={15}/></button></div>}
          <BlocklyPane ref={blocks} locale={locale} initialState={saved.workspace || activity.starter} onChange={onBlocksChange} onSelect={pickBlock} label={L('blocks')}/>
          {mode === 'text' && <div className="pyb-text-mode-cover"><Type size={28}/><p>{L('textNote')}</p><button className="button secondary" onClick={switchToBlocks}><Blocks size={16}/> {L('toBlocks')}</button></div>}
        </div>
      </section>

      <section className="pyb-pane pyb-pane-code" aria-label={L('pythonCode')}>
        <div className="pyb-pane-bar">
          <strong><Code2 size={16}/> {L('pythonCode')}</strong>
          <span className="pyb-bar-actions">
            {mode === 'blocks' ? <button className="pyb-small-button" onClick={switchToText}><Type size={15}/> {L('toText')}</button> : <button className="pyb-small-button" onClick={switchToBlocks}><Blocks size={15}/> {L('toBlocks')}</button>}
            <button className="pyb-icon-button" onClick={copyCode} aria-label={L('copy')} title={copied ? L('copied') : L('copy')}>{copied ? <Check size={17}/> : <Copy size={17}/>}</button>
            <button className="pyb-icon-button" onClick={() => downloadBlob(new Blob([code], {type: 'text/x-python;charset=utf-8'}), `${activity.id}.py`)} aria-label={L('downloadPy')} title={L('downloadPy')}><Download size={17}/></button>
            <HandInButton className="pyb-small-button" onStatus={onStatus} getWork={async () => ({title: activity.id, files: [{name: `${activity.id}.py`, blob: new Blob([code], {type: 'text/plain'})}], shot: await stage.current?.exportPng().catch(() => null) || null})}/>
          </span>
        </div>
        <p className="pyb-code-note">{mode === 'blocks' ? L('liveNote') : <span id={ids.editorHelp}>{L('editorHelp')}</span>}</p>
        <CodeView code={debug ? debug.code : code} editable={mode === 'text' && !debug} onChange={value => {setTextCode(value); setProblem(null); saveSoon({mode: 'text', text: value});}} onRun={run}
          runningLine={runningLine} errorLine={problem?.line || null} label={L('editorLabel')} helpId={ids.editorHelp}
          notes={debug ? lineNotes(debug.code, debug.steps[debug.index]) : null} here={debug?.here || null}
          onLineClick={line => {
            const map = debug ? debug.lineBlocks : blockCode.lineBlocks;
            if (debug) pickHere(line);
            if (map) blocks.current?.select(map[line]);
          }}/>
      </section>

      <section className="pyb-pane pyb-pane-stage" aria-label={L('drawing')}>
        <div className="pyb-run-bar">
          {busy ? <button className="button primary pyb-run-main is-stop" onClick={stopRun}><Square size={15}/> {L('stop')}</button>
            : <button className="button primary pyb-run-main" onClick={run} disabled={!active}><Play size={16} fill="currentColor"/> {L('run')}</button>}
          {/* Build 28: one slot – Step through when idle, Finish now while drawing – so the run bar never shifts */}
          <span className="pyb-run-slot">{runState === 'animating' ? <button className="pyb-small-button" onClick={() => stage.current?.finish()}><FastForward size={15}/> {L('finish')}</button>
            : <button className="pyb-small-button pyb-debug-start" onClick={debug ? closeDebug : startDebug} disabled={!active || busy} aria-pressed={Boolean(debug)}><Footprints size={16}/> {debug ? L('stepExit') : L('debug')}</button>}</span>
          <label className="pyb-speed" htmlFor={ids.speed}><span>{L('speed')}</span>
            <input id={ids.speed} type="range" min="1" max="10" step="1" value={progress.speed} onChange={event => store.setPrefs({speed: Number(event.target.value)})} aria-valuetext={progress.speed >= 10 ? L('instant') : String(progress.speed)}/>
            <b>{progress.speed >= 10 ? L('instant') : progress.speed}</b></label>
        </div>
        {/* Build 28: the drawing fills the space it has (never pushed down); the status / result sits in one fixed slot
            under it, and the step debugger, the reasons, errors, answers and Output scroll inside a fixed box below. */}
        <div className="pyb-stage-area">
          <div className="pyb-stage-box">
            <TurtleStage ref={stage} targetEvents={target?.events} showTarget={progress.showTarget && Boolean(activity.solution)} showGrid={progress.showGrid} diff={diff} speed={progress.speed} label={L('canvasLabel')}/>
            <div className="pyb-stage-tools">
              {activity.solution && <button className="pyb-chip" aria-pressed={progress.showTarget} onClick={() => store.setPrefs({showTarget: !progress.showTarget})} title={L('showTarget')}>{progress.showTarget ? <Eye size={15}/> : <EyeOff size={15}/>} {L('target')}</button>}
              <button className="pyb-chip" aria-pressed={progress.showGrid} onClick={() => store.setPrefs({showGrid: !progress.showGrid})} title={L('showGrid')}><Grid3x3 size={15}/> {L('grid')}</button>
              <button className="pyb-chip" onClick={savePng} title={L('savePng')}><ImageDown size={15}/> PNG</button>
            </div>
          </div>
        </div>
        <div className="pyb-slot">
          {result ? <Result part="summary" result={result} activity={activity} locale={locale} showDiff={showDiff} onToggleDiff={() => setShowDiff(value => !value)} onNext={index < ALL.length - 1 ? () => step(1) : null}/>
            : <p className={`pyb-status ${problem ? 'is-error' : ''}`} role="status" aria-live="polite">{(loadingPython || runState !== 'idle') && <span className="pyb-spinner"/>}<span>{statusText}</span></p>}
        </div>
        <div className="pyb-stage-lower">
          {debug && <DebugPanel locale={locale} steps={debug.steps} index={debug.index} lineText={debug.lines[(debug.steps[debug.index].line || 1) - 1]} here={debug.here}
            playing={debug.playing} limited={debug.limited ? L('stepLimit', {n: debug.limited}) : null} problem={Boolean(debug.problem)}
            onFirst={() => goStep(0)} onBack={() => goStep(debug.index - 1)} onNext={() => goStep(debug.index + 1)}
            onPlay={() => setDebug(value => value && {...value, playing: !value.playing})} onRunToHere={runToHere} onExit={closeDebug}/>}
          {problem && <div className="pyb-problem" role="alert"><strong>{problem.message}</strong>{errorHelp(problem.kind, locale) && <p>{errorHelp(problem.kind, locale)}</p>}{problem.detail && <pre translate="no">{problem.detail}</pre>}</div>}
          {usesInput && <div className="pyb-answers"><label htmlFor={ids.input}>{L('answers')}</label><textarea id={ids.input} rows={2} value={answers} onChange={event => {setAnswers(event.target.value); saveSoon({input: event.target.value});}} placeholder="Asha"/><small>{L('answersHelp')}</small></div>}
          <div className="pyb-console"><div className="pyb-console-head">{L('output')}</div><pre aria-label={L('output')} tabIndex={0}>{output.length ? output.map((entry, i) => <span key={i} className={entry.note ? 'note' : undefined}>{entry.text}</span>) : <span className="placeholder">{L('outputEmpty')}</span>}</pre></div>
          {result && <Result part="details" result={result} activity={activity} locale={locale}/>}
        </div>
      </section>
    </div>

    {drawer && <div className="pyb-drawer-backdrop" onClick={event => {if (event.target === event.currentTarget) setDrawer(false);}}>
      <aside ref={drawerRef} className="pyb-drawer" role="dialog" aria-modal="true" aria-label={L('activityList')} onKeyDown={drawerKeys}>
        <div className="pyb-drawer-head"><div><strong>{L('activityList')}</strong><span>{L('progress', stats)}</span></div><button className="pyb-icon-button" onClick={() => setDrawer(false)} aria-label={L('close')} autoFocus><X size={18}/></button></div>
        <div className="pyb-drawer-body">
          <button data-activity={FREE_PLAY.id} className={`pyb-activity ${activity.id === FREE_PLAY.id ? 'current' : ''}`} onClick={() => choose(FREE_PLAY.id)}><span className="pyb-activity-number"><Turtle size={15}/></span><span className="pyb-activity-title">{tr(FREE_PLAY.title, locale)}</span></button>
          {LEVELS.map(group => <section key={group.id} className="pyb-level"><h3>{L('level', {n: group.id})} · {tr(group.title, locale)}</h3>
            {ACTIVITIES.filter(item => item.level === group.id).map(item => {const stars = progress.activities[item.id]?.stars || 0; return <button key={item.id} data-activity={item.id} className={`pyb-activity ${item.id === activity.id ? 'current' : ''} ${stars ? 'done' : ''}`} onClick={() => choose(item.id)} aria-current={item.id === activity.id ? 'true' : undefined}>
              <span className="pyb-activity-number">{item.number}</span><span className="pyb-activity-title">{tr(item.title, locale)}</span><Stars count={stars} size={13} label={`${stars} / 3`}/></button>;})}
          </section>)}
        </div>
      </aside>
    </div>}
  </div>;
}

// part="summary": one line above the canvas (always visible without scrolling).
// part="details": the reasons and next-star tips below the canvas.
function Result({part, result, activity, locale, showDiff, onToggleDiff, onNext}) {
  const L = (key, values) => t(locale, key, values);
  const {picture} = result;
  const idea = activity.idea ? ideaName(locale, activity.idea) : null;
  const unit = L(result.mode === 'blocks' ? (result.size === 1 ? 'unitBlock' : 'unitBlocks') : (result.size === 1 ? 'unitLine' : 'unitLines'));
  const score = picture.rules ? null : Math.round(100 * Math.min(picture.precision ?? 0, picture.recall ?? 0));
  if (part === 'summary') {
    return <div className={`pyb-result-summary ${result.pass ? 'is-pass' : 'is-fail'}`} role="status">
      <Stars count={result.stars} size={22} label={`${result.stars} / 3`}/>
      <strong>{result.pass ? (result.stars === 3 ? L('allStars') : L('wellDone')) : L('notYet')}</strong>
      {!result.pass && score !== null && <span className="pyb-score">{L('match', {score})}</span>}
      {result.pass && onNext && <button className="button primary" onClick={onNext}>{L('nextActivity')} <ArrowRight size={16}/></button>}
      {!result.pass && !picture.rules && !picture.empty && picture.mode === 'same' && <button className="pyb-small-button" onClick={onToggleDiff}>{showDiff ? L('hideDiff') : L('showDiff')}</button>}
    </div>;
  }
  const items = [];
  if (result.pass) {
    items.push(<li key="picture" className="ok"><Check size={15}/> {activity.check?.rules ? L('starRules') : L('starPicture')}</li>);
    if (idea) items.push(<li key="idea" className={result.idea ? 'ok' : ''}>{result.idea ? <><Check size={15}/> {L('starIdea', {idea})}</> : L('needIdea', {idea})}</li>);
    if (result.stars < 3 && result.stars >= 1 && result.idea && !result.neat && Number.isFinite(result.solutionSize)) items.push(<li key="neat">{L(result.mode === 'blocks' ? 'needNeat' : 'needNeatText', {n: result.size, m: result.solutionSize + (activity.slack ?? 2)})}</li>);
    if (result.neat && result.idea && result.stars === 3) items.push(<li key="neat" className="ok"><Check size={15}/> {L('starNeat', {n: result.size, unit})}</li>);
    if (result.stars === 1 && result.idea && result.neat) items.push(<li key="solution">{L('usedSolution')}</li>);
  } else if (picture.rules) {
    for (const rule of picture.rules) {
      const [kind, ideaKey] = rule.id.split(':');
      const label = kind === 'uses' ? L('rule_uses', {idea: ideaName(locale, ideaKey)}) : L(`rule_${kind}`, {value: rule.value, need: rule.need});
      items.push(<li key={rule.id} className={rule.ok ? 'ok' : 'no'}>{rule.ok ? <Check size={15}/> : <X size={15}/>} {label}</li>);
    }
  } else if (picture.empty) items.push(<li key="empty" className="no">{L('empty')}</li>);
  else {
    const threshold = activity.check?.threshold ?? 0.9, limit = activity.check?.partLimit ?? 14;
    if (picture.recall < threshold || picture.largestMissing > limit) items.push(<li key="missing" className="no">{L('missing')}</li>);
    if (picture.precision < threshold || picture.largestExtra > limit) items.push(<li key="extra" className="no">{L('extra')}</li>);
    if (!items.length && picture.colourOk === false) items.push(<li key="colour" className="no">{L('colours')}</li>);
    if (picture.textOk === false) items.push(<li key="text" className="no">{L('textWrong')}</li>);
    if (picture.numbersOk === false) items.push(<li key="numbers" className="no">{L('numbersWrong')}</li>);
    if (!items.length) items.push(<li key="colour" className="no">{L('colours')}</li>);   // (numbers: listed above)
  }
  return <div className={`pyb-result ${result.pass ? 'is-pass' : 'is-fail'}`}><ul>{items}</ul></div>;
}

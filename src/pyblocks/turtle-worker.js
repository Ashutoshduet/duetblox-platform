import {appPath} from '../app-paths.js';
import turtleSource from './turtle.py?raw';
import debugSource from './debugtrace.py?raw';
import {describeError, PROGRAM_NAME} from './errors.js';
import {lockNetwork} from './network-lock.js';

// Python Blocks worker.  It loads only the pinned local Pyodide runtime that the
// Python workspace already ships, installs DUETBlox's turtle module, and runs the
// student's program.  Drawing steps are returned to the page, which animates them.
const runtimeBase = new URL(appPath('/python/runtime/'), self.location.origin).href;
const rawFetch = self.fetch.bind(self);
self.fetch = (url, options) => {
  const target = new URL(typeof url === 'string' ? url : url instanceof URL ? url.href : url.url, self.location.href);
  if (!target.href.startsWith(runtimeBase)) return Promise.reject(new Error('Network access is disabled in Python Blocks.'));
  return rawFetch(url, options);
};

let pyodide = null, loading = null;

async function load() {
  if (pyodide) return pyodide;
  if (!loading) loading = (async () => {
    const {loadPyodide} = await import(/* @vite-ignore */ runtimeBase + 'pyodide.mjs');
    const runtime = await loadPyodide({indexURL: runtimeBase, jsglobals: Object.freeze({})});
    runtime.FS.mkdirTree('/duetblox');
    runtime.FS.writeFile('/duetblox/turtle.py', turtleSource);
    runtime.FS.writeFile('/duetblox/_duet_debug.py', debugSource);   // Build 21: the step debugger's recorder
    runtime.runPython('import sys\nsys.path.insert(0, "/duetblox")\nsys.dont_write_bytecode = True');
    // No network after the runtime is ready: user programs cannot fetch or open sockets.
    const blocked = () => {throw new Error('Network access is disabled in Python Blocks.');};
    lockNetwork(blocked);
    pyodide = runtime;
    return runtime;
  })();
  return loading;
}

self.onmessage = async ({data}) => {
  const {id, type} = data || {};
  const send = (kind, extra = {}) => self.postMessage({id, type: kind, ...extra});
  try {
    const runtime = await load();
    if (type === 'load') {send('ready'); return;}
    if (type !== 'run') return;
    const code = String(data.code || '');
    if (code.length > 200000) throw new Error('Programs are limited to 200,000 characters.');
    const answers = String(data.input || '').replace(/\r\n?/g, '\n').split('\n');
    if (answers.at(-1) === '') answers.pop();
    let next = 0;
    runtime.setStdin({stdin: () => next < answers.length ? answers[next++] : null, isatty: false});
    const seed = Number.isInteger(data.seed) ? data.seed : null;
    // Build 21: a step-debugger run records every line with its variables, up to a step limit
    const steps = data.trace === true, limit = Number.isInteger(data.limit) ? Math.max(10, Math.min(20000, data.limit)) : 2000;
    runtime.runPython(`import sys, random\nsys.modules.pop('turtle', None)\nimport turtle as _duet_turtle\n_duet_turtle._begin(${JSON.stringify(PROGRAM_NAME)})\n${seed === null ? 'random.seed()' : `random.seed(${seed})`}`);
    const globals = runtime.toPy({__name__: '__main__'});
    const started = performance.now();
    let error = null, limited = false;
    if (steps) {
      runtime.globals.set('_duet_debug_source', code);
      runtime.runPython(`import _duet_debug\n_duet_debug.start(_duet_turtle._events, ${JSON.stringify(PROGRAM_NAME)}, ${limit}, _duet_debug_source)\ndel _duet_debug_source`);
    }
    try {
      const result = await runtime.runPythonAsync(code, {globals, filename: PROGRAM_NAME});
      result?.destroy?.();
    } catch (problem) {
      error = describeError(problem?.message || String(problem));
    } finally {
      if (steps) limited = runtime.runPython('_duet_debug.stop()') === true;
      globals.destroy();
    }
    if (limited) error = null;      // the step limit is not the program's mistake: the page says so in its own words
    const trace = runtime.runPython('_duet_turtle._finish()');
    send('result', {events: JSON.parse(trace), error, limited, elapsed: Math.round(performance.now() - started)});
  } catch (problem) {
    send('failed', {message: String(problem?.message || problem)});
  }
};

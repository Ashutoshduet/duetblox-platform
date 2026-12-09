// Headless Blockly + Pyodide helpers for Node tests.  Not part of the browser bundle.
import BlocklyModule from 'blockly/core';
import 'blockly/blocks';
import {pythonGenerator, Order} from 'blockly/python';
import * as En from 'blockly/msg/en';
import * as Hi from 'blockly/msg/hi';
import {readFile, access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {applyLocale, defineBlocks, codeFromState} from './blocks.js';
import {pythonToBlocks} from './pyparse.js';

export const Blockly = BlocklyModule.setLocale ? BlocklyModule : BlocklyModule.default;
export {pythonGenerator};
export function setup(locale = 'en') {
  applyLocale(Blockly, locale, {en: En, hi: Hi});
  defineBlocks(Blockly, pythonGenerator, Order);
}
export const generate = state => codeFromState(Blockly, pythonGenerator, state);
// Build 21: Python text back to blocks, with the generator's own list of names it would rename
export const toBlocks = code => pythonToBlocks(code, {reserved: pythonGenerator.RESERVED_WORDS_});

const runtimeDir = fileURLToPath(new URL('../../public/python/runtime/', import.meta.url));
export async function runtimeAvailable() {
  try {await access(runtimeDir + 'pyodide.asm.wasm'); return true;} catch {return false;}
}

// Mirrors turtle-worker.js so tests exercise the same Python steps.
export async function loadPython() {
  const {loadPyodide} = await import(runtimeDir + 'pyodide.mjs');
  const {describeError, PROGRAM_NAME} = await import('./errors.js');
  const py = await loadPyodide({indexURL: runtimeDir, jsglobals: Object.freeze({})});
  py.FS.mkdirTree('/duetblox');
  py.FS.writeFile('/duetblox/turtle.py', await readFile(new URL('./turtle.py', import.meta.url), 'utf8'));
  py.FS.writeFile('/duetblox/_duet_debug.py', await readFile(new URL('./debugtrace.py', import.meta.url), 'utf8'));
  py.runPython('import sys\nsys.path.insert(0, "/duetblox")\nsys.dont_write_bytecode = True');
  return async (code, {input = '', seed = null, trace = false, limit = 2000} = {}) => {
    const answers = input.split('\n').filter((line, index, all) => index < all.length - 1 || line !== '');
    let next = 0;
    py.setStdin({stdin: () => next < answers.length ? answers[next++] : null, isatty: false});
    py.runPython(`import sys, random\nsys.modules.pop('turtle', None)\nimport turtle as _duet_turtle\n_duet_turtle._begin(${JSON.stringify(PROGRAM_NAME)})\n${seed === null ? 'random.seed()' : `random.seed(${seed})`}`);
    const globals = py.toPy({__name__: '__main__'});
    let error = null, limited = false;
    if (trace) {
      py.globals.set('_duet_debug_source', code);
      py.runPython(`import _duet_debug\n_duet_debug.start(_duet_turtle._events, ${JSON.stringify(PROGRAM_NAME)}, ${limit}, _duet_debug_source)\ndel _duet_debug_source`);
    }
    try {await py.runPythonAsync(code, {globals, filename: PROGRAM_NAME});}
    catch (problem) {error = describeError(problem.message);}
    finally {if (trace) limited = py.runPython('_duet_debug.stop()') === true; globals.destroy();}
    if (limited) error = null;
    return {events: JSON.parse(py.runPython('_duet_turtle._finish()')), error, limited};
  };
}

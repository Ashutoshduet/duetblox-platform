# Build 3 review: Python Blocks for DUETBlox

Branch `python-blocks` (worktree `/home/claude/wt-pyblocks`), based on `main` at `ce90d59` (DUETBlox 0.8.0). Not pushed, merged or deployed.

## What it is

A new DUETBlox page, **Python Blocks** (sidebar item with a turtle icon and a home-page banner), for classes 3–10:

- **Blocks → live Python.** Blockly 13.5.0 blocks for variables, `print`/`input`, maths, `if`/`else`, `for`/`while` loops, lists, functions and `random`, plus original turtle blocks (forward, back, left, right, pen up/down, pen colour, fill colour, pen width, begin/end fill and a "fill with" block, circle, arc, dot, go to x y, point in direction, home, speed, clear, write text, background colour, show/hide, x/y/direction reporters, random colour). The Python text beside the blocks updates on every change. Clicking a Python line selects its block.
- **Running.** The program runs in DUETBlox's existing pinned Pyodide (CPython 3.14) in a Web Worker. An original `turtle` module records each drawing step with the program line that caused it; the page animates the steps on a canvas, highlighting the running Python line and block. Speed slider (1–9, 10 = instant), Run/Stop, Finish now, x/y grid, PNG export, print output, friendly error messages with the error line highlighted, and an "Answers for input()" box.
- **Switch to text.** Children can edit the Python directly (highlighting, Tab = 4 spaces, auto-indent, Ctrl+Enter runs) and switch back to blocks (with a warning that text edits are lost).
- **64 guided activities in 11 levels**: first steps, loops, circles and arcs, spinning patterns, variables and lists, rangoli and Indian designs (dot grid, rangoli flower, diya, kite, tiranga, kolam), pictures and scenes, letters and words, functions, random art and decisions, challenge projects, plus Free play. Each has a title, goal, short explanation, key idea, starter blocks, 1–3 hints, a solution (used for the faint target and "Show a solution" after all hints) and an automatic check. All text is in English, Hindi and Hinglish and follows the language chosen on Learn step by step (one shared setting).
- **Automatic check and stars.** After each run the picture is compared with the target as an ink grid: drawing order and step size do not matter, a shape drawn elsewhere or (where allowed) mirrored still matches, colours can be required, and a missing/extra/wrongly coloured part (an eye, a petal) fails even when it is small. Open activities (confetti, random walk, your name, free drawing) use counted rules instead. Stars: ★ picture matches, ★ used the key idea (loop, nested loop, variable, list, if, function, random, fill, input), ★ neat program (block or line count close to the model solution). On "Not yet", red/orange marks show missing and extra parts. Using the shown solution caps stars at 1.
- **Progress** (stars, hints used, each activity's blocks/text/answers, speed and toggles) is saved in localStorage key `duetblox-python-blocks-v1`.
- **Layouts**: three columns on laptops and panels, blocks + Drawing/Python tabs on tablets (821–1180 px), one view at a time with a tab bar and Run button on phones (tested 360, 390 px).

All content (activities, wording, block designs, turtle module, checker, renderer, turtle sprite) is original DUETBlox work. No STEMROBO/AI Connect, STEMpedia/PictoBlox or SenseXR text, images, activities or code was used or consulted.

## Files

New:

| File | Purpose |
|---|---|
| `src/pyblocks/PyBlocksStudio.jsx` | Page: header, activity drawer, hints, blocks/Python/drawing panes, run flow, result display, progress wiring |
| `src/pyblocks/BlocklyPane.jsx` | Injects Blockly (zelos renderer, local media, sounds off), locale switching, change → Python, highlight/select/warn |
| `src/pyblocks/blocks.js` | Turtle block definitions, Python generators, en/hi/hg block text, toolbox, theme, line→block map, `global` tidy-up |
| `src/pyblocks/dsl.js` | Compact helpers used to write activity starters and solutions as Blockly JSON |
| `src/pyblocks/activities.js` | 64 activities + levels + Free play, all text in three languages |
| `src/pyblocks/turtle.py` | Original Python `turtle` module for Pyodide (records steps, no Tk) |
| `src/pyblocks/turtle-worker.js` | Worker: loads the pinned local Pyodide, installs `turtle`, locks down network, runs code |
| `src/pyblocks/runner.js` | Main-thread worker manager: queue, Stop, 20 s run / 90 s load time limits |
| `src/pyblocks/machine.js` | Step interpreter and canvas drawing shared by animation, export, target and checker |
| `src/pyblocks/TurtleStage.jsx` | Layered canvas, animation, speed, grid, target ghost, difference marks, PNG export |
| `src/pyblocks/check.js` | Picture comparison, rule checks, key-idea detection and stars |
| `src/pyblocks/CodeView.jsx` | Python viewer/editor with highlighting and running/error lines |
| `src/pyblocks/progress.js`, `i18n.js`, `errors.js` | localStorage store, interface text (en/hi/hg), traceback → line + friendly help |
| `src/pyblocks/pyblocks.css` | Page styles and responsive layouts |
| `src/pyblocks/pyblocks.test.js`, `activities.test.js`, `headless.js` | Node tests; headless Blockly + Pyodide harness (tests only) |
| `scripts/pyblocks-e2e.mjs` | Playwright browser test (`npm run test:pyblocks-e2e`) |
| `public/pyblocks/media/*` | Unchanged Blockly interface images served locally (+ `NOTICE.txt`) |
| `REVIEW-BUILD3.md` | This file |

Changed:

| File | Change |
|---|---|
| `src/App.jsx` | Lazy `React.lazy` import of the page, sidebar item, compact editor sidebar on this page, home banner |
| `src/learn/LearnCenter.jsx` | Exports `useLessonLocale`/`setLessonLocale` (shared language choice) and lets `LanguagePicker` take a label |
| `src/styles.css` | Home banner style |
| `package.json`, `package-lock.json` | `blockly` 13.5.0 dependency; `src/pyblocks/*.test.js` in `npm test`; `test:pyblocks-e2e` script |
| `public/THIRD_PARTY_NOTICES.txt` | Blockly (Apache-2.0) notice |
| `README.md` | Python Blocks row in the workspace table; how to run the browser test |

## How to run

```sh
cd /home/claude/wt-pyblocks
npm ci
node scripts/prepare-python-runtime.mjs          # verifies public/python/runtime (gitignored)
npm test                                          # 344 tests, includes Python Blocks
npx vite build && npx vite preview --host 127.0.0.1 --port 8701
PYBLOCKS_URL=http://127.0.0.1:8701/ npm run test:pyblocks-e2e -- /path/for/screenshots
```

Open the app → **Python Blocks**. The Pyodide runtime must be in `public/python/runtime/` (as for the existing Python page). In this environment GitHub release downloads are blocked, so the six runtime files were taken from the npm package `pyodide@314.0.7`; every file matched the byte count and SHA-256 pinned in `public/python/runtime-manifest.json`, and `prepare-python-runtime.mjs` verifies them.

## Security: code a reviewer should read

1. `src/pyblocks/turtle-worker.js` — before loading, `fetch` is limited to the app's own `/python/runtime/` URL; Pyodide gets `jsglobals: {}` (so Python's `js` module is empty); after loading, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `Worker`, `SharedWorker` and `importScripts` are replaced with functions that throw. No `loadPackage`/micropip call exists. This mirrors the existing Python workspace's worker (`src/python/worker.js`).
2. `src/pyblocks/turtle.py` — pure Python, no `js`/`pyodide` imports; it only appends steps to a list (capped at 60,000 steps and 64,000 printed characters) and patches `time.sleep` into an animation pause.
3. `src/pyblocks/runner.js` — every run has a time limit (20 s; loading 90 s); Stop and time-outs terminate the worker, so infinite loops cannot hang the page.
4. `src/pyblocks/BlocklyPane.jsx` — Blockly media from `appPath('/pyblocks/media/')`, sounds off; no CDN or Blockly demo server.
5. `src/pyblocks/CodeView.jsx`, `PyBlocksStudio.jsx` — text is rendered through React (no `dangerouslySetInnerHTML`, no `innerHTML`); the PNG export and `.py` download use local Blobs.

What runs: only the student's own blocks/text and the solutions bundled in `activities.js` (static data). Nothing is fetched or evaluated from a remote source at runtime. The browser test records every request and confirms none leaves the app origin. As with the existing Python page, this is a learning sandbox (browser + dedicated worker, no DOM access, network APIs disabled), not a hardened boundary against deliberately hostile code (for example `pyodide.code.run_js` can still run JavaScript inside the worker).

## Test results (this build)

- `npm test`: **344/344 pass** (325 existing tests plus 19 Python Blocks tests: checker, interpreter, progress, runner, error helpers, and every activity through headless Blockly + real Pyodide: each solution earns 3 stars as blocks and as text, each starter fails, a clockwise square / small-step circle / left-turn star pass, a 130-size square, blue octagon and eyeless smiley fail, turtle module behaviour, no `js.fetch`).
- `scripts/pyblocks-e2e.mjs` against the production build (`vite build` + `vite preview`): **45/45 PASS**, including drag-and-drop from the toolbox, editing a number, live Python text, auto-check pass/fail with stars, text mode, errors, running-line highlight, Stop, Hindi and Hinglish, 64 activities listed, progress after reload, PNG download, no console errors, no external requests, phone 390×844 and 360 px, tablet 1024×768, panel 1920×1080, and an offline run (offline pack prepared, offline mode on, browser network off). Also passes with `DUETBLOX_BASE_PATH=/duetblox/`.
- Every sidebar page of the new build opens without console errors (same as the `main` build); the existing Python page still runs its example.
- Bundle: main entry chunk 834.6 kB → 836.3 kB (+0.6 kB gzip). Python Blocks is a separate lazy chunk (1.1 MB, 300 kB gzip, mostly Blockly) plus a 24 kB worker, loaded only when the page opens.

## Not done / please check

- **Full `npm run build` was not run.** The machine had about 2.5 GB free disk; the full pipeline needs the Scratch editor's npm install and build plus ~180 MB of ML model and Scratch media downloads (`npm --prefix apps/scratch-editor ci`, `npm run build:editor`, `npm run offline:download`). I ran `vite build` (both base paths) and generated the offline worker with a test copy of `scripts/build-offline.mjs` that skips only the ResNet-model check (models were not downloaded). Please run the full `npm run build` on the build machine before publishing.
- Hindi text uses the device's Devanagari font (no Devanagari web font is bundled; Android and Windows have one).
- Activity text in Hindi addresses the child as तुम (करो/बनाओ), like school workbooks; the Learn page uses the आप form. Change if you prefer one style.
- Text → blocks conversion is not supported (the page warns before discarding text edits).
- Python Blocks work and stars live in localStorage only; they are not included in `.duet` project files.
- The turtle module does not draw `stamp()`, mouse/keyboard events, `undo()`, `setworldcoordinates()` or shapes other than the DUETBlox turtle; those calls are ignored with a note or raise a normal Python error.
- Physical-device checks on the classroom smart panel and Android tablets are still needed (tested in desktop Chromium with touch emulation only).

# Google AI Studio review 1 (Gemini 4 Hydrogen, High thinking; Neon unavailable) — Build 3

1. Security — turtle-worker.js load(): self.fetch only assigned; `delete self.fetch` restores native fetch. navigator.sendBeacon unblocked. Fix: defineProperty non-writable/non-configurable for fetch (+ sendBeacon).
2. PyBlocksStudio.jsx: switching to an activity saved in 'text' mode → setMode('text') async, BlocklyPane.load() emits synchronously → onBlocksChange closure sees mode==='blocks' → saveSoon overwrites mode:'text' with 'blocks'. Same in undoReplace(). Fix: silent load / mode ref.
3. CodeView.jsx TOKEN: number branch needs trailing \b, fallback excludes \d → digits before letters/_ dropped (0x10 → x10, 1e5 → e5, 10forward); pre/textarea desync. Fix: proper number literal + catch-all ([\s\S]).
4. runner.js stop() only when state==='running' (not 'loading'); failed load never retries (worker non-null, ready rejected); Stop during target run → target.events null → later runs skip grading. Fix: stop during loading, reset on load failure, compute target on demand in run().
5. BlocklyPane debounces emit 120 ms → Run within 120 ms runs stale code. Fix: flush()/getCode() on ref, read at start of run().
6. check.js usesIdea 'nested': loops stack never popped on dedent → false nested credit. comparePictures: text-only target (count 0) fails correct text-only solution. Fix: indent stack; handle text-only targets.
7. Activity drawer role=dialog: no Escape, no focus trap, no focus restore.
8. CodeView clickable lines: bare div, no keyboard / role.
9. machine.js 'CL' doesn't adjust other turtles' open filling.start; errors.js describeError /^\s{4}\S/ should be /^\s{4,}\S/.
10. App.jsx: pyblocks unmounted on page change → Pyodide reload. Keep mounted like PythonStudio (hidden).
Also: full npm run build and device checks not yet run.
Verdict: Not ready.

# Google AI Studio review 2 (Gemini 4 Hydrogen, High; Neon unavailable)
All 10 fixes confirmed correct, no regressions. Verdict: "safe to publish".
Two minor notes, both fixed afterwards:
- hasNestedLoop: single-line loops (`for i in range(4): sq()`) and functions that reach a loop through another function are now counted.
- BlocklyPane.flush(): returns null when nothing is waiting, so Run does no extra regeneration.

// Automatic drawing check.  Pictures are compared as small ink grids, so the
// order of drawing, the number of steps and the exact commands do not matter:
// a square drawn clockwise or with four separate moves matches the same target.

import {finalPicture} from './machine.js';

export const CELL = 4;          // world units per grid cell
export const RANGE = 400;       // grid covers -RANGE..RANGE in both directions
export const SIZE = (2 * RANGE) / CELL;

const hexToInt = hex => {
  const value = /^#?([0-9a-f]{6})$/i.exec(hex || '')?.[1];
  return value ? parseInt(value, 16) : 0;
};

// Grid cells hold colour + 1 (0 means no ink).
export function rasterize(items) {
  const grid = new Int32Array(SIZE * SIZE);
  const cellX = x => (x + RANGE) / CELL - 0.5, cellY = y => (RANGE - y) / CELL - 0.5;
  const put = (col, row, colour) => {if (col >= 0 && row >= 0 && col < SIZE && row < SIZE) grid[row * SIZE + col] = colour + 1;};
  for (const item of items) {
    const colour = hexToInt(item.c);
    if (item.k === 'line') {
      const radius = Math.max(item.w / 2, 0) + CELL / 2;
      const x1 = item.x1, y1 = item.y1, x2 = item.x2, y2 = item.y2;
      const minC = Math.floor(cellX(Math.min(x1, x2) - radius)), maxC = Math.ceil(cellX(Math.max(x1, x2) + radius));
      const minR = Math.floor(cellY(Math.max(y1, y2) + radius)), maxR = Math.ceil(cellY(Math.min(y1, y2) - radius));
      const dx = x2 - x1, dy = y2 - y1, length2 = dx * dx + dy * dy || 1;
      for (let row = Math.max(0, minR); row <= Math.min(SIZE - 1, maxR); row++) {
        const py = RANGE - (row + 0.5) * CELL;
        for (let col = Math.max(0, minC); col <= Math.min(SIZE - 1, maxC); col++) {
          const px = (col + 0.5) * CELL - RANGE;
          const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length2));
          const ex = x1 + t * dx - px, ey = y1 + t * dy - py;
          if (ex * ex + ey * ey <= radius * radius) put(col, row, colour);
        }
      }
    } else if (item.k === 'dot') {
      const radius = Math.max(item.s / 2, CELL / 2);
      for (let row = Math.floor(cellY(item.y + radius)); row <= Math.ceil(cellY(item.y - radius)); row++) {
        const py = RANGE - (row + 0.5) * CELL;
        for (let col = Math.floor(cellX(item.x - radius)); col <= Math.ceil(cellX(item.x + radius)); col++) {
          const px = (col + 0.5) * CELL - RANGE;
          if ((px - item.x) ** 2 + (py - item.y) ** 2 <= radius * radius) put(col, row, colour);
        }
      }
    } else if (item.k === 'fill') {
      // Non-zero winding scanline fill, matching the canvas renderer.
      const pts = item.pts;
      for (let row = 0; row < SIZE; row++) {
        const py = RANGE - (row + 0.5) * CELL, crossings = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= py && by > py) || (by <= py && ay > py)) crossings.push([ax + (py - ay) / (by - ay) * (bx - ax), by > ay ? 1 : -1]);
        }
        if (!crossings.length) continue;
        crossings.sort((a, b) => a[0] - b[0]);
        let winding = 0;
        for (let i = 0; i < crossings.length - 1; i++) {
          winding += crossings[i][1];
          if (!winding) continue;
          const from = Math.ceil(cellX(crossings[i][0])), to = Math.floor(cellX(crossings[i + 1][0]));
          for (let col = Math.max(0, from); col <= Math.min(SIZE - 1, to); col++) grid[row * SIZE + col] = colour + 1;
        }
      }
    }
  }
  return grid;
}

function inkInfo(grid) {
  let count = 0, sx = 0, sy = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i]) {count++; sx += i % SIZE; sy += Math.floor(i / SIZE);}
  return {count, cx: count ? sx / count : SIZE / 2, cy: count ? sy / count : SIZE / 2};
}

// Each user cell is moved so that the user's ink centre meets the target's.
function transformed(grid, info, target, mode) {
  const out = new Int32Array(SIZE * SIZE);
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue;
    let x = i % SIZE - info.cx, y = Math.floor(i / SIZE) - info.cy;
    if (mode === 'flipX' || mode === 'rotate') x = -x;
    if (mode === 'flipY' || mode === 'rotate') y = -y;
    const col = Math.round(x + target.cx), row = Math.round(y + target.cy);
    if (col >= 0 && row >= 0 && col < SIZE && row < SIZE) out[row * SIZE + col] = grid[i];
  }
  return out;
}

function nearby(grid, index, radius, accept) {
  const col = index % SIZE, row = Math.floor(index / SIZE);
  for (let r = Math.max(0, row - radius); r <= Math.min(SIZE - 1, row + radius); r++) {
    for (let c = Math.max(0, col - radius); c <= Math.min(SIZE - 1, col + radius); c++) {
      const value = grid[r * SIZE + c];
      if (value && accept(value)) return true;
    }
  }
  return false;
}

const colourClose = (a, b) => {
  a--; b--;
  const dr = (a >> 16) - (b >> 16), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = (a & 255) - (b & 255);
  return dr * dr + dg * dg + db * db <= 95 * 95;
};

export function comparePictures(userItems, targetItems, options = {}) {
  const tolerance = options.tolerance ?? 2, threshold = options.threshold ?? 0.9;
  const target = rasterize(targetItems), user = rasterize(userItems);
  const targetInfo = inkInfo(target), userInfo = inkInfo(user);
  if (!targetInfo.count) return {pass: userInfo.count > 0, precision: 1, recall: 1, colour: 1, missing: [], extra: [], noTargetInk: true};
  if (!userInfo.count) return {pass: false, precision: 0, recall: 0, colour: 0, empty: true, missing: sample(target, () => true), extra: []};
  // Candidates: the drawing where it is (preferred when it fits as well, so the
  // red/orange marks line up with the faint target), then moved so its centre
  // meets the target's centre, then mirrored versions when allowed.
  const candidates = [{mode: 'same', anchored: true}];
  if (options.position !== true) {
    candidates.push({mode: 'same', anchored: false});
    if (options.flips) for (const mode of ['flipX', 'flipY', 'rotate']) candidates.push({mode, anchored: false});
  }
  let best = null;
  for (const {mode, anchored} of candidates) {
    const moved = anchored ? user : transformed(user, userInfo, targetInfo, mode);
    let userHits = 0, userTotal = 0, targetHits = 0, colourHits = 0;
    const missing = [], extra = [], wrongColour = [], groups = new Map();
    for (let i = 0; i < moved.length; i++) {
      if (moved[i]) {
        userTotal++;
        if (nearby(target, i, tolerance, () => true)) userHits++; else extra.push(i);
      }
      if (target[i]) {
        const group = groups.get(target[i]) || {total: 0, hits: 0};
        groups.set(target[i], group);
        group.total++;
        if (nearby(moved, i, tolerance, () => true)) {
          targetHits++;
          if (nearby(moved, i, tolerance, value => colourClose(value, target[i]))) {colourHits++; group.hits++;}
          else if (options.colours) wrongColour.push(i);
        } else missing.push(i);
      }
    }
    // With colours on, every colour of the target must be there: small details
    // (eyes, a flame, dots) count even when a big filled area dominates the picture.
    let weakest = 1;
    for (const group of groups.values()) if (group.total >= 3) weakest = Math.min(weakest, group.hits / group.total);
    const result = {mode, anchored, precision: userTotal ? userHits / userTotal : 0, recall: targetHits / targetInfo.count, colour: targetHits ? colourHits / targetHits : 0, weakest, missing, extra, wrongColour};
    result.score = Math.min(result.precision, result.recall, options.colours ? result.weakest : 1);
    if (!best || result.score > best.score + 0.01) best = result;
  }
  // A whole missing, extra or wrongly coloured part (an eye, a petal, a stray
  // line) fails the check even when it is small compared with the full picture.
  const partLimit = options.partLimit ?? 14;
  const colourOk = !options.colours || (best.colour >= (options.colourThreshold ?? 0.85) && best.weakest >= (options.detailThreshold ?? 0.75) && largestCluster(best.wrongColour) <= partLimit);
  const largestMissing = largestCluster(best.missing), largestExtra = largestCluster(best.extra);
  const partsOk = largestMissing <= partLimit && largestExtra <= partLimit;
  const shift = best.anchored ? {x: 0, y: 0} : {x: (targetInfo.cx - userInfo.cx) * CELL, y: (userInfo.cy - targetInfo.cy) * CELL};
  return {pass: best.precision >= threshold && best.recall >= threshold && colourOk && partsOk, colourOk, partsOk, largestMissing, largestExtra, precision: best.precision, recall: best.recall, colour: best.colour,
    mode: best.mode, shift, missing: toPoints(best.missing.concat(best.wrongColour)), extra: toPoints(best.extra)};
}

// Size of the biggest 8-connected group of grid cells.
function largestCluster(cells) {
  if (!cells.length) return 0;
  const set = new Set(cells), seen = new Set();
  let largest = 0;
  for (const start of cells) {
    if (seen.has(start)) continue;
    let size = 0;
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const cell = stack.pop(), col = cell % SIZE, row = (cell - col) / SIZE;
      size++;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const c = col + dc, r = row + dr, next = r * SIZE + c;
        if ((dr || dc) && c >= 0 && r >= 0 && c < SIZE && r < SIZE && set.has(next) && !seen.has(next)) {seen.add(next); stack.push(next);}
      }
    }
    largest = Math.max(largest, size);
  }
  return largest;
}

function sample(grid, accept) {
  const out = [];
  for (let i = 0; i < grid.length; i++) if (grid[i] && accept(grid[i])) out.push(i);
  return toPoints(out);
}

// Grid cells as world points (at most 1500) for drawing a "what differs" overlay.
function toPoints(cells) {
  const step = Math.max(1, Math.ceil(cells.length / 1500)), out = [];
  for (let i = 0; i < cells.length; i += step) out.push([(cells[i] % SIZE + 0.5) * CELL - RANGE, RANGE - (Math.floor(cells[i] / SIZE) + 0.5) * CELL]);
  return out;
}

// ---------------------------------------------------------------------------
// Ideas an activity can ask for, found in the Python text.
const IDEAS = {
  loop: /^\s*(for|while)\b/m,
  function: /^\s*def\s+\w+\s*\(/m,
  variable: /^\s*(?!for\b|while\b|if\b|def\b|import\b)[A-Za-z_]\w*\s*=(?!=)/m,
  random: /\brandom\.\w+\(/,
  if: /^\s*if\b/m,
  list: /\[[^\]]*,[^\]]*\]/,
  fill: /\bbegin_fill\s*\(/,
  input: /\binput\s*\(/,
  nested: null
};
export function usesIdea(code, idea) {
  if (!idea) return true;
  const source = stripComments(code);
  if (idea === 'nested') return hasNestedLoop(source);
  if (idea === 'function') return IDEAS.function.test(source) && (source.match(/\b(\w+)\s*\(/g) || []).length > 1 && functionCalled(source);
  return IDEAS[idea] ? IDEAS[idea].test(source) : true;
}
// A loop inside another loop, or a call (inside a loop) to a function that has a
// loop of its own.  Blocks are tracked by indentation, so a loop that has ended
// (the code went back to its indent) no longer counts as "outer".
export function hasNestedLoop(source) {
  const lines = String(source).split('\n').filter(line => line.trim());
  const indentOf = line => line.length - line.trimStart().length;
  const LOOP = /^\s*(for|while)\b/;
  // Text after the header's colon on the same line: `for i in range(4): sq()`.
  const inlineBody = line => (/^\s*(?:for|while)\b.*?:\s*(\S.*)$/.exec(line) || [])[1] || '';
  const callsAny = (text, names) => [...names].some(name => new RegExp(`\\b${name}\\s*\\(`).test(text));
  // Pass 1: each function's body; functions with a loop of their own.
  const bodies = new Map(), loopFunctions = new Set();
  let open = [];
  for (const line of lines) {
    const indent = indentOf(line);
    open = open.filter(block => block.indent < indent);
    for (const block of open) if (block.kind === 'def') bodies.get(block.name).push(line);
    const def = line.match(/^\s*def\s+(\w+)\s*\(/);
    if (def) {open.push({indent, kind: 'def', name: def[1]}); bodies.set(def[1], []); continue;}
    if (LOOP.test(line)) {
      for (const block of open) if (block.kind === 'def') loopFunctions.add(block.name);
      open.push({indent, kind: 'loop'});
    }
  }
  // A function that calls a looping function loops too (a() -> b() -> for ...).
  for (let changed = true; changed;) {
    changed = false;
    for (const [name, body] of bodies) {
      if (!loopFunctions.has(name) && body.some(line => callsAny(line, loopFunctions))) {loopFunctions.add(name); changed = true;}
    }
  }
  // Pass 2: a loop inside a loop, or a looping function called inside a loop.
  open = [];
  for (const line of lines) {
    const indent = indentOf(line);
    open = open.filter(block => block.indent < indent);
    const inLoop = open.some(block => block.kind === 'loop');
    if (/^\s*def\s/.test(line)) {open.push({indent, kind: 'def'}); continue;}
    const isLoop = LOOP.test(line);
    if (isLoop && inLoop) return true;
    if (inLoop && callsAny(line, loopFunctions)) return true;
    if (isLoop) {
      if (callsAny(inlineBody(line), loopFunctions)) return true;
      open.push({indent, kind: 'loop'});
    }
  }
  return false;
}
function functionCalled(source) {
  const names = [...source.matchAll(/^\s*def\s+(\w+)\s*\(/gm)].map(match => match[1]);
  return names.some(name => new RegExp(`^(?!\\s*def\\s).*\\b${name}\\s*\\(`, 'm').test(source));
}
// Removes # comments but keeps "#ff9933" and other text inside quotes.
export function stripComments(code) {
  return String(code).split('\n').map(line => {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {if (ch === '\\') i++; else if (ch === quote) quote = null;}
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#') return line.slice(0, i);
    }
    return line;
  }).join('\n');
}

// Code size for the "neat code" star when working in text.
export function codeLines(code) {
  return stripComments(code).split('\n').filter(line => line.trim() && !/^\s*(import\s+\w+|from\s+\w+\s+import|turtle\.done\(\)|turtle\.mainloop\(\))/.test(line)).length;
}

// ---------------------------------------------------------------------------
// Rule checks for open activities (random art, your own name …).
export function checkRules(rules, machine, code) {
  const items = machine.items;
  const lines = items.filter(item => item.k === 'line'), dots = items.filter(item => item.k === 'dot'), fills = items.filter(item => item.k === 'fill'), texts = items.filter(item => item.k === 'text');
  const colours = new Set(items.filter(item => item.k !== 'text').map(item => item.c));
  const output = machine.output.filter(entry => entry.stream === 'out').map(entry => entry.text).join('');
  const results = [];
  const add = (id, ok, value, need) => results.push({id, ok, value, need});
  if (rules.minLines) add('minLines', lines.length >= rules.minLines, lines.length, rules.minLines);
  if (rules.minDots) add('minDots', dots.length >= rules.minDots, dots.length, rules.minDots);
  if (rules.minFills) add('minFills', fills.length >= rules.minFills, fills.length, rules.minFills);
  if (rules.minColours) add('minColours', colours.size >= rules.minColours, colours.size, rules.minColours);
  if (rules.minText) {
    const longest = Math.max(0, ...texts.map(item => item.text.trim().length));
    add('minText', longest >= rules.minText, longest, rules.minText);
  }
  if (rules.output) add('output', output.trim().length >= rules.output, output.trim().length, rules.output);
  if (rules.minItems) add('minItems', items.length >= rules.minItems, items.length, rules.minItems);
  if (rules.spread) {
    const xs = items.flatMap(item => item.k === 'line' ? [item.x1, item.x2] : item.k === 'fill' ? item.pts.map(p => p[0]) : [item.x]);
    const ys = items.flatMap(item => item.k === 'line' ? [item.y1, item.y2] : item.k === 'fill' ? item.pts.map(p => p[1]) : [item.y]);
    const span = xs.length ? Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) : 0;
    add('spread', span >= rules.spread, Math.round(span), rules.spread);
  }
  for (const idea of rules.uses || []) add(`uses:${idea}`, usesIdea(code, idea), null, null);
  return {pass: results.every(result => result.ok), results};
}

// Build 21 (Data and AI level): the numbers a program prints, rounded to 2 places. Words around them may be in any
// language; only the numbers are compared.
export function printedNumbers(machine) {
  const text = machine.output.filter(entry => entry.stream === 'out').map(entry => entry.text).join('\n');
  return [...text.matchAll(/-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g)].map(match => Math.round(Number(match[0]) * 100) / 100).filter(Number.isFinite);
}
// Every number the target prints must be printed too (a number may appear more than once).
export function numbersMatch(user, target) {
  const left = [...user];
  for (const value of target) {
    const at = left.findIndex(item => Math.abs(item - value) < 0.006);
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Everything together: pass/fail plus up to three stars.
//   ★ the picture matches (or the rules pass)
//   ★ the program uses the activity's key idea
//   ★ the program is about as short as a neat solution
export function evaluate({activity, events, targetEvents, code, size, solutionSize, mode = 'blocks', usedSolution = false}) {
  const machine = finalPicture(events);
  let picture;
  if (activity.check?.rules) {
    const rules = checkRules(activity.check.rules, machine, code);
    picture = {pass: rules.pass, rules: rules.results};
  } else {
    const target = finalPicture(targetEvents);
    picture = comparePictures(machine.items, target.items, activity.check || {});
    const wantText = target.items.filter(item => item.k === 'text').map(item => item.text.trim().toLowerCase()).sort().join('|');
    if (wantText) {
      const gotText = machine.items.filter(item => item.k === 'text').map(item => item.text.trim().toLowerCase()).sort().join('|');
      picture.textOk = gotText === wantText;
      // A target that only writes text has no lines to match: the text decides.
      picture.pass = (picture.noTargetInk ? true : picture.pass) && picture.textOk;
    }
    if (activity.check?.numbers) {
      picture.numbersOk = numbersMatch(printedNumbers(machine), printedNumbers(target));
      picture.pass = picture.pass && picture.numbersOk;
    }
  }
  const idea = usesIdea(code, activity.idea);
  const slack = activity.slack ?? 2;
  const neat = Number.isFinite(size) && Number.isFinite(solutionSize) ? size <= solutionSize + slack : false;
  let stars = picture.pass ? 1 + (idea ? 1 : 0) + (idea && neat ? 1 : 0) : 0;
  if (usedSolution && stars > 1) stars = 1;
  return {pass: picture.pass, stars, picture, idea, neat, size, solutionSize, mode};
}

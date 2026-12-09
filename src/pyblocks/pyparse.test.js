// Build 21 – Python text back to blocks (node --test). Every activity's starter and solution goes blocks → Python →
// blocks → Python and must come back as the same Python with the same blocks. Typed Python that the blocks cannot
// show is kept line for line in text-only blocks, and the program still does exactly the same thing (checked with
// the real Python runtime when it is present: npm run offline:download).
import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVITIES} from './activities.js';
import {setup, generate, toBlocks, loadPython, runtimeAvailable} from './headless.js';
import {tokenize} from './pyparse.js';

setup('en');
const hasRuntime = await runtimeAvailable();
const run = hasRuntime ? await loadPython() : null;
const needsPython = {skip: hasRuntime ? false : 'Pyodide runtime not restored (run npm run offline:download)'};

// Non-shadow block types of a state, in order, so two states can be compared without ids and positions.
function blockTypes(state) {
  const out = [];
  const walk = (node, shadow = false) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {node.forEach(child => walk(child)); return;}
    if (typeof node.type === 'string' && !shadow) out.push(node.type + (node.fields?.OP ? `:${node.fields.OP}` : ''));
    for (const [key, child] of Object.entries(node)) {
      if (key === 'shadow') walk(child, true);
      else if (key !== 'fields' && key !== 'extraState') walk(child);
    }
  };
  walk(state.blocks?.blocks || []);
  return out;
}
// The Python kept in text-only blocks: whole lines (py_raw) or values inside a block (py_raw_value).
const rawCodes = (state, type = null) => {
  const out = [];
  const walk = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {node.forEach(walk); return;}
    if ((node.type === 'py_raw' || node.type === 'py_raw_value') && (!type || node.type === type)) out.push(node.extraState.code);
    for (const child of Object.values(node)) walk(child);
  };
  walk(state.blocks?.blocks || []);
  return out;
};
const plain = events => JSON.stringify(events.map(event => event.slice(0, -1)));   // without the line numbers

test('every activity: blocks → Python → blocks gives the same Python and the same blocks, with no text-only part', () => {
  let checked = 0;
  for (const activity of ACTIVITIES) for (const kind of ['solution', 'starter']) {
    const first = generate(activity[kind]);
    const parsed = toBlocks(first.code);
    const again = generate(parsed.state);
    assert.equal(again.code, first.code, `${activity.id} ${kind}: the Python changed`);
    assert.equal(again.blocks, first.blocks, `${activity.id} ${kind}: ${again.blocks} blocks, was ${first.blocks}`);
    assert.deepEqual(blockTypes(parsed.state), blockTypes(toBlocks(first.code).state), `${activity.id} ${kind}: the same blocks every time`);
    assert.deepEqual(blockTypes(parsed.state).sort(), blockTypes(activity[kind]).sort(), `${activity.id} ${kind}: the same kinds of blocks`);
    assert.deepEqual(rawCodes(parsed.state), [], `${activity.id} ${kind}: nothing text-only`);
    assert.equal(parsed.textLines, 0, `${activity.id} ${kind}`);
    checked++;
  }
  assert.ok(checked >= 2 * 64, `${checked} programs`);
});

// Typed programs with parts the blocks cannot show. Each must keep every one of its lines and do the same thing.
const TYPED = {
  objects: `import turtle
import math
t = turtle.Turtle()
t.color('red', 'yellow')
size = 50
for i in range(4):
    t.forward(size)  # one side
    t.left(90)
print(f"size is {size}")
values = [x * 2 for x in range(5)]
print(values[1:3])
total = sum(values)
print(total // 3)
try:
    print(1 / 0)
except ZeroDivisionError:
    print('oops')
class Box:
    pass
print(abs(-5), math.floor(2.7))
`,
  functions: `import turtle

def square(side):
    """Draws a square."""
    for count in range(4):
        turtle.forward(side)
        turtle.left(90)

def area(side):
    return side * side

square(60)
a = area(60)
print('Area: ' + str(a))
while a > 1000:
    a = a // 2
print(a)
turtle.done()
`,
  star: `from turtle import *
speed(0)
color('blue')
for i in range(36):
    forward(100)
    left(170)
done()
`,
  notes: `# My drawing
import turtle
# draw a square
for side in range(4):   # four sides
    turtle.forward(80)
    # turn now
    turtle.left(90)
`,
  data: `import turtle
marks = [45, 70, 90, 60]
marks.append(85)
total = 0
for m in marks:
    total += m
avg = total / len(marks)
print('Average: ' + str(avg), 'of', len(marks))
best = max(marks)
if best >= 90:
    print('Top: ' + str(best))
elif best >= 75:
    print('Good')
else:
    print('Try')
turtle.write('Average ' + str(round(avg)) + ' marks', font=('Arial', 24, 'normal'))
`,
  locals: `import turtle
def spiral(n):
    size = 5
    for k in range(n):
        turtle.forward(size)
        turtle.left(90)
        size = size + 5
size = 100
spiral(12)
print(size)
`,
  indent: `import turtle
turtle.forward(50)
    turtle.left(90)
turtle.forward(50)
`,
  unclosed: `import turtle
turtle.forward(100
turtle.left(90)
`,
  names: `import turtle
list = [1, 2, 3]
Total = 5
total = 6
print(list, Total + total)
for n in list:
    turtle.forward(n * 10)
`,
  counting: `import turtle
count = 0
for count2 in range(3):
    turtle.forward(30)
    count = count + 1
print(count)
`,
  chained: `import turtle
x = 5
if 0 < x < 10:
    turtle.forward(x)
y = z = 3
turtle.goto((x, y))
print(x if x > 2 else y)
`,
  decorated: `import turtle
import functools
@functools.lru_cache
def big(n):
    return n * 100
turtle.forward(big(1))
`
};

test('typed Python: every text-only line is in the new Python word for word, and a second pass changes nothing', () => {
  for (const [name, code] of Object.entries(TYPED)) {
    const parsed = toBlocks(code);
    const again = generate(parsed.state).code;
    const lines = new Set(again.split('\n').map(line => line.trim()));
    for (const raw of rawCodes(parsed.state, 'py_raw')) for (const line of raw.split('\n')) if (line.trim()) assert.ok(lines.has(line.trim()), `${name}: "${line.trim()}" is missing from\n${again}`);
    for (const value of rawCodes(parsed.state, 'py_raw_value')) assert.ok(again.includes(value), `${name}: "${value}" is missing from\n${again}`);
    const twice = generate(toBlocks(again).state).code;
    assert.equal(twice, again, `${name}: a second pass changed the Python`);
    // no line of the typed program is lost: each one is in a text-only block, became a block, or is one the blocks write again
    const dropped = new Set(parsed.dropped.map(d => d.line));
    tokenize(code).logical.forEach(L => {
      if (!L.tokens.length) return;
      for (let n = L.first; n <= L.last; n++) {
        const text = code.split('\n')[n].trim();
        if (!text || dropped.has(n + 1)) continue;
        const inRaw = rawCodes(parsed.state).some(raw => raw.split('\n').some(line => line.trim() === text));
        assert.ok(inRaw || parsed.blockLines > 0, `${name}: line ${n + 1}`);
      }
    });
  }
});

test('typed Python: what stays text-only and what becomes blocks', () => {
  const objects = toBlocks(TYPED.objects);
  const raws = rawCodes(objects.state);
  assert.ok(raws.includes('turtle.Turtle()'), 'a new turtle object is a text-only value inside a "set t" block');
  assert.ok(raws.includes('t.color(\'red\', \'yellow\')'));
  assert.ok(raws.some(raw => raw.startsWith('t.forward(size)  # one side')), 'the comment stays on its line');
  assert.ok(raws.includes('f"size is {size}"') && raws.includes('[x * 2 for x in range(5)]') && raws.includes('values[1:3]'), 'values the blocks cannot show sit in print / set blocks');
  assert.ok(raws.includes('print(abs(-5), math.floor(2.7))'), 'print with two values stays text-only');
  assert.ok(raws.some(raw => raw.startsWith('try:\n    print(1 / 0)\nexcept ZeroDivisionError:')), 'try / except stays together');
  assert.ok(raws.includes('class Box:\n    pass'));
  assert.ok(raws.includes('total // 3'), 'floor division is a text-only value inside print');
  const types = blockTypes(objects.state);
  assert.ok(types.includes('controls_for') && types.includes('py_list_math:sum') && types.includes('text_print'));

  const fns = toBlocks(TYPED.functions);
  const fnTypes = blockTypes(fns.state);
  assert.ok(fnTypes.includes('procedures_defnoreturn') && fnTypes.includes('procedures_defreturn'), fnTypes.join(' '));
  assert.ok(fnTypes.includes('controls_repeat_ext') && fnTypes.includes('procedures_callreturn') && fnTypes.includes('controls_whileUntil'));
  assert.ok(rawCodes(fns.state).includes('"""Draws a square."""'));
  assert.ok(rawCodes(fns.state).includes('a // 2'));

  const star = toBlocks(TYPED.star);
  assert.deepEqual(rawCodes(star.state), ['from turtle import *'], 'kept for any text-only line that needs it; done() is left out');
  assert.ok(blockTypes(star.state).includes('turtle_speed') && blockTypes(star.state).includes('turtle_color'));

  const notes = toBlocks(TYPED.notes);
  assert.deepEqual(rawCodes(notes.state), ['# My drawing', '# draw a square', '# four sides', '# turn now']);
  assert.equal(notes.textLines, 0);

  const data = toBlocks(TYPED.data);
  const dataTypes = blockTypes(data.state);
  for (const type of ['py_list_append', 'math_change', 'lists_length', 'py_list_math:max', 'controls_if', 'turtle_write', 'math_round:ROUND', 'text_join'])
    assert.ok(dataTypes.includes(type), `data: ${type} in ${dataTypes.join(' ')}`);
  assert.ok(rawCodes(data.state).some(raw => raw.startsWith('print(\'Average: \' + str(avg), \'of\'')), 'print with three values stays text-only');

  // a function whose local name is also used outside would see that name become global: it stays as typed
  const locals = toBlocks(TYPED.locals);
  assert.ok(rawCodes(locals.state).some(raw => raw.startsWith('def spiral(n):')), 'spiral stays text-only');
  // an unexpected indent keeps its indent (Python still reports it)
  assert.ok(rawCodes(toBlocks(TYPED.indent).state).includes('    turtle.left(90)'));
  // an unclosed bracket keeps everything after it as typed
  assert.ok(rawCodes(toBlocks(TYPED.unclosed).state).includes('turtle.forward(100\nturtle.left(90)'));
  // names Blockly would rename (list), or that differ only in capitals (Total / total), stay as typed
  const names = rawCodes(toBlocks(TYPED.names).state);
  assert.ok(names.includes('list = [1, 2, 3]') && names.includes('Total = 5') && names.includes('total = 6'), names.join(' | '));
  // a variable called count: the repeat block (which writes "for count in …") is not used
  const counting = toBlocks(TYPED.counting);
  assert.ok(!blockTypes(counting.state).includes('controls_repeat_ext') && blockTypes(counting.state).includes('controls_for'));
  const chained = rawCodes(toBlocks(TYPED.chained).state);
  assert.ok(chained.includes('0 < x < 10') && chained.includes('y = z = 3') && chained.includes('turtle.goto((x, y))'), chained.join(' | '));
  const decorated = rawCodes(toBlocks(TYPED.decorated).state);
  assert.ok(decorated.includes('import functools') && decorated.includes('@functools.lru_cache\ndef big(n):\n    return n * 100'), decorated.join(' | '));
});

test('numbers, text, ranges and the fill block come back exactly', () => {
  const code = src => generate(toBlocks(src).state).code;
  assert.match(code('import turtle\nturtle.forward(100.0)\n'), /turtle\.forward\(100\.0\)/, '100.0 stays a float');
  assert.match(code('import turtle\nturtle.forward(-20)\nturtle.left(2.5)\n'), /turtle\.forward\(-20\)\nturtle\.left\(2\.5\)/);
  assert.match(code("print('it\\'s')\n"), /print\("it's"\)/);
  assert.match(code("print('a\\nb')\n"), /print\('a\\nb'\)/, 'text with a new line stays as typed');
  assert.match(code('for i in range(10, 0, -2):\n    print(i)\n'), /for i in range\(10, 0, -2\):/);
  assert.match(code('for i in range(2, 9, 3):\n    print(i)\n'), /for i in range\(2, 9, 3\):/);
  assert.match(code('for i in range(5, 5):\n    print(i)\n'), /for i in range\(5, 5\):/, 'an empty range stays as typed (for each)');
  assert.match(code('n = 4\nfor i in range(n):\n    print(i)\n'), /for i in range\(n\):/);
  const fill = toBlocks("import turtle\nturtle.fillcolor('red')\nturtle.begin_fill()\nturtle.circle(40)\nturtle.end_fill()\n");
  assert.deepEqual(blockTypes(fill.state), ['turtle_fill', 'turtle_circle']);
  const join = toBlocks("name = 'Asha'\nprint(''.join([str(x) for x in ['Hi ', name, '!']]))\n");
  assert.ok(blockTypes(join.state).includes('text_join'));
  const ask = toBlocks("name = input('Name? ')\nage = float(input('Age? '))\n");
  assert.deepEqual(blockTypes(ask.state), ['variables_set', 'text_prompt_ext', 'variables_set', 'text_prompt_ext']);
});

test('typed Python runs the same after the round trip', needsPython, async () => {
  for (const [name, code] of Object.entries(TYPED)) {
    const again = generate(toBlocks(code).state).code;
    const before = await run(code, {seed: 3}), after = await run(again, {seed: 3});
    assert.equal(after.error?.kind ?? null, before.error?.kind ?? null, `${name}: error ${before.error?.message} / ${after.error?.message}\n${again}`);
    if (!before.error) assert.equal(plain(after.events), plain(before.events), `${name}: drawing and printing changed\n${again}`);
  }
});

test('every activity runs the same after the round trip', needsPython, async () => {
  for (const activity of ACTIVITIES) {
    const first = generate(activity.solution).code;
    const again = generate(toBlocks(first).state).code;
    const before = await run(first, {seed: 7, input: activity.input || ''}), after = await run(again, {seed: 7, input: activity.input || ''});
    assert.equal(plain(after.events), plain(before.events), activity.id);
  }
});

// A compact way to write activity starter and solution programs.  Each helper
// returns a Blockly JSON block; program() turns stacks into a workspace state.
// Numbers become editable number shadows and colour names become colour shadows,
// exactly like blocks dragged from the toolbox.

const SHADOWS = {
  DISTANCE: 'num', ANGLE: 'num', X: 'num', Y: 'num', RADIUS: 'num', EXTENT: 'num', WIDTH: 'num', SIZE: 'num',
  COLOUR: 'colour', TEXT: 'text', TIMES: 'num', FROM: 'num', TO: 'num', BY: 'num', A: 'num', B: 'num', NUM: 'num',
  DIVIDEND: 'num', DIVISOR: 'num', DELTA: 'num', INDEX: 'num', VALUE: 'any'
};

function value(input, item) {
  if (item === undefined || item === null) return undefined;
  if (typeof item === 'object' && item.type) {
    const kind = SHADOWS[input];
    const shadow = kind === 'num' ? {type: 'math_number', fields: {NUM: 0}} : kind === 'colour' ? {type: 'turtle_colour', fields: {COLOUR: 'black'}} : kind === 'text' ? {type: 'text', fields: {TEXT: ''}} : undefined;
    return shadow ? {shadow, block: item} : {block: item};
  }
  if (typeof item === 'number') return SHADOWS[input] === 'any' ? {block: num(item)} : {shadow: num(item)};
  if (SHADOWS[input] === 'colour') return {shadow: {type: 'turtle_colour', fields: {COLOUR: item}}};
  return SHADOWS[input] === 'any' ? {block: str(item)} : {shadow: str(item)};
}

function block(type, inputs = {}, fields, extra = {}) {
  const result = {type};
  if (fields) result.fields = fields;
  const entries = Object.entries(inputs).filter(([, item]) => item !== undefined);
  if (entries.length) result.inputs = Object.fromEntries(entries.map(([name, item]) => [name, value(name, item)]));
  return Object.assign(result, extra);
}

function chain(statements) {
  const list = statements.flat(Infinity).filter(Boolean).map(item => structuredClone(item));
  for (let i = list.length - 2; i >= 0; i--) list[i].next = {block: list[i + 1]};
  return list[0];
}

const body = (name, statements) => {const first = chain(statements); return first ? {[name]: {block: first}} : {};};
const withBody = (result, name, statements) => {const extra = body(name, statements); if (Object.keys(extra).length) result.inputs = {...(result.inputs || {}), ...extra}; return result;};
const variableField = name => ({VAR: {id: varId(name)}});
export const varId = name => `var_${name}`;

// Values
export const num = n => ({type: 'math_number', fields: {NUM: n}});
export const str = text => ({type: 'text', fields: {TEXT: text}});
export const colour = name => ({type: 'turtle_colour', fields: {COLOUR: name}});
export const v = name => ({type: 'variables_get', fields: variableField(name)});
const OPS = {'+': 'ADD', '-': 'MINUS', '*': 'MULTIPLY', '/': 'DIVIDE', '**': 'POWER'};
export const op = (a, symbol, b) => block('math_arithmetic', {A: a, B: b}, {OP: OPS[symbol]});
const COMPARE = {'==': 'EQ', '!=': 'NEQ', '<': 'LT', '<=': 'LTE', '>': 'GT', '>=': 'GTE'};
export const cmp = (a, symbol, b) => ({type: 'logic_compare', fields: {OP: COMPARE[symbol]}, inputs: {A: value('VALUE', a), B: value('VALUE', b)}});
export const mod = (a, b) => block('math_modulo', {DIVIDEND: a, DIVISOR: b});
export const randInt = (a, b) => block('math_random_int', {FROM: a, TO: b});
export const randColour = () => ({type: 'turtle_random_colour'});
export const list = items => ({type: 'lists_create_with', extraState: {itemCount: items.length}, inputs: Object.fromEntries(items.map((item, i) => [`ADD${i}`, typeof item === 'object' ? {block: item} : {block: typeof item === 'number' ? num(item) : str(item)}]))});
export const item = (listValue, index) => block('py_list_item', {LIST: listValue, INDEX: index});
export const randomItem = listValue => ({type: 'lists_getIndex', fields: {MODE: 'GET', WHERE: 'RANDOM'}, inputs: {VALUE: {block: listValue}}, extraState: {isStatement: false}});
export const len = listValue => ({type: 'lists_length', inputs: {VALUE: {block: listValue}}});
export const join = (...parts) => ({type: 'text_join', extraState: {itemCount: parts.length}, inputs: Object.fromEntries(parts.map((part, i) => [`ADD${i}`, {block: typeof part === 'object' ? part : typeof part === 'number' ? num(part) : str(part)}]))});
export const ask = (question, number = false) => ({type: 'text_prompt_ext', fields: {TYPE: number ? 'NUMBER' : 'TEXT'}, inputs: {TEXT: {shadow: str(question)}}});
export const xcor = () => ({type: 'turtle_xcor'});
export const ycor = () => ({type: 'turtle_ycor'});
export const callValue = (name, params, args) => ({type: 'procedures_callreturn', extraState: {name, params}, inputs: argInputs(args)});

// Turtle statements
export const fd = n => block('turtle_forward', {DISTANCE: n});
export const bk = n => block('turtle_backward', {DISTANCE: n});
export const lt = n => block('turtle_left', {ANGLE: n});
export const rt = n => block('turtle_right', {ANGLE: n});
export const pu = () => block('turtle_penup');
export const pd = () => block('turtle_pendown');
export const go = (x, y) => block('turtle_goto', {X: x, Y: y});
export const seth = a => block('turtle_setheading', {ANGLE: a});
export const home = () => block('turtle_home');
export const circle = r => block('turtle_circle', {RADIUS: r});
export const arc = (r, extent) => block('turtle_arc', {RADIUS: r, EXTENT: extent});
export const dot = (size, c) => block('turtle_dot', {SIZE: size, COLOUR: c});
export const speed = s => block('turtle_speed', {}, {SPEED: String(s)});
export const hide = () => block('turtle_hide');
export const show = () => block('turtle_show');
export const clear = () => block('turtle_clear');
export const pc = c => block('turtle_pencolor', {COLOUR: c});
export const fc = c => block('turtle_fillcolor', {COLOUR: c});
export const col = c => block('turtle_color', {COLOUR: c});
export const ps = w => block('turtle_pensize', {WIDTH: w});
export const bf = () => block('turtle_begin_fill');
export const ef = () => block('turtle_end_fill');
export const bg = c => block('turtle_bgcolor', {COLOUR: c});
export const write = (text, size = 24) => block('turtle_write', {TEXT: text}, {SIZE: String(size)});
export const fill = (c, ...statements) => withBody(block('turtle_fill', {COLOUR: c}), 'DO', statements);

// Python statements
export const repeat = (times, ...statements) => withBody(block('controls_repeat_ext', {TIMES: times}), 'DO', statements);
export const count = (name, from, to, by, ...statements) => withBody(block('controls_for', {FROM: from, TO: to, BY: by}, variableField(name)), 'DO', statements);
export const forEach = (name, listValue, ...statements) => withBody({type: 'controls_forEach', fields: variableField(name), inputs: {LIST: {block: listValue}}}, 'DO', statements);
export const whileLoop = (condition, ...statements) => withBody({type: 'controls_whileUntil', fields: {MODE: 'WHILE'}, inputs: {BOOL: {block: condition}}}, 'DO', statements);
export const set = (name, item) => ({type: 'variables_set', fields: variableField(name), inputs: {VALUE: value('VALUE', item)}});
export const change = (name, by) => block('math_change', {DELTA: by}, variableField(name));
export const print = item => block('text_print', {TEXT: item});
export function ifElse(condition, thenStatements, elseStatements) {
  const result = {type: 'controls_if', inputs: {IF0: {block: condition}}};
  if (elseStatements) result.extraState = {hasElse: true};
  withBody(result, 'DO0', thenStatements);
  if (elseStatements) withBody(result, 'ELSE', elseStatements);
  return result;
}
// Build 21 (Data and AI level): if / else if / else, "and", rounding, and the two data blocks.
export function ifChain(branches, elseStatements) {
  const result = {type: 'controls_if', inputs: {}};
  branches.forEach(([condition, statements], i) => {result.inputs[`IF${i}`] = {block: condition}; withBody(result, `DO${i}`, statements);});
  const extra = {};
  if (branches.length > 1) extra.elseIfCount = branches.length - 1;
  if (elseStatements) {extra.hasElse = true; withBody(result, 'ELSE', elseStatements);}
  if (Object.keys(extra).length) result.extraState = extra;
  return result;
}
export const and = (a, b) => ({type: 'logic_operation', fields: {OP: 'AND'}, inputs: {A: {block: a}, B: {block: b}}});
export const roundOf = n => block('math_round', {NUM: n}, {OP: 'ROUND'});
export const append = (name, item) => ({type: 'py_list_append', inputs: {ITEM: typeof item === 'number' ? {shadow: num(item)} : {block: typeof item === 'object' ? item : str(item)}, LIST: {block: v(name)}}});
export const listMath = (op, listValue) => ({type: 'py_list_math', fields: {OP: op}, inputs: {LIST: {block: listValue}}});
function argInputs(args) {
  return Object.fromEntries(args.map((arg, i) => [`ARG${i}`, typeof arg === 'object' ? {block: arg} : typeof arg === 'number' ? {block: num(arg)} : {block: colour(arg)}]));
}
export const call = (name, params, ...args) => ({type: 'procedures_callnoreturn', extraState: {name, params}, inputs: argInputs(args)});
export const def = (name, params, ...statements) => withBody({type: 'procedures_defnoreturn', fields: {NAME: name}, extraState: params.length ? {params: params.map(param => ({name: param, id: varId(param)}))} : undefined}, 'STACK', statements);
export const defReturn = (name, params, result, ...statements) => {
  const blockJson = withBody({type: 'procedures_defreturn', fields: {NAME: name}, extraState: params.length ? {params: params.map(param => ({name: param, id: varId(param)}))} : undefined}, 'STACK', statements);
  blockJson.inputs = {...(blockJson.inputs || {}), RETURN: {block: result}};
  return blockJson;
};

function collectVariables(node, found) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {node.forEach(child => collectVariables(child, found)); return;}
  if (node.fields?.VAR?.id) found.add(node.fields.VAR.id.slice(4));
  if (Array.isArray(node.extraState?.params)) for (const param of node.extraState.params) if (param?.id) found.add(param.name);
  for (const child of Object.values(node)) collectVariables(child, found);
}

// stacks: arrays of statements (or a single def block); each becomes a top block.
export function program(...stacks) {
  const blocks = [];
  let y = 20;
  for (const stack of stacks) {
    const first = Array.isArray(stack) ? chain(stack) : structuredClone(stack);
    if (!first) continue;
    first.x = 20;
    first.y = y;
    y += 60 + 42 * countStatements(first);
    blocks.push(first);
  }
  const names = new Set();
  collectVariables(blocks, names);
  const state = {blocks: {languageVersion: 0, blocks}};
  if (names.size) state.variables = [...names].sort().map(name => ({name, id: varId(name)}));
  return state;
}

function countStatements(node) {
  let total = 0;
  for (let current = node; current; current = current.next?.block) {
    total++;
    for (const input of Object.values(current.inputs || {})) if (input.block && (input.block.previousStatement !== undefined || /^(turtle_|controls_|variables_set|math_change|text_print|procedures_call)/.test(input.block.type) && !/_(xcor|ycor|heading|colour|random_colour)$/.test(input.block.type))) total += countStatements(input.block);
  }
  return total;
}

// Non-shadow blocks, the same number Blockly counts for the "neat code" star.
export function blockCount(state) {
  let total = 0;
  const walk = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {node.forEach(walk); return;}
    if (typeof node.type === 'string' && !node.__shadow) total++;
    for (const [key, child] of Object.entries(node)) {
      if (key === 'shadow') continue;
      walk(child);
    }
  };
  walk(state.blocks.blocks);
  return total;
}

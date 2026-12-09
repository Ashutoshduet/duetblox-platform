// Build 21 – Python text back to blocks. Reads the Python that our blocks write (and the same kind of Python a
// student types: turtle moves, turns, pen and colour, loops, if / else, variables, functions, lists, input / print,
// maths) and rebuilds the blocks as a Blockly workspace state.
//
// Never lose an edit: a line (or a whole compound statement) that cannot become blocks is kept word for word in a
// "text-only" block (py_raw) that writes exactly that text back into the program, and a part of a line that cannot
// become a block (abs(x), x // 2, f-strings …) is kept in a text-only value block (py_raw_value). Comments become
// note blocks. Only these lines are left out, because the blocks write them again by themselves: import turtle /
// random / math, turtle.done() / mainloop() / exitonclick() at the top level, pass, and `global` lines whose names
// the function blocks declare again. Blank lines are not kept.
//
// The rules follow what Blockly's own Python generator writes (blockly/generators/python, Blockly 13), so blocks →
// Python → blocks gives the same Python again (tested on every activity in pyparse.test.js). Wherever the blocks
// would write a different program (a name Blockly would rename, a local variable that would become global, a range
// that would count the other way …), the line stays text-only instead.
//
//   pythonToBlocks(code, {reserved}) → {state, lines, blockLines, textLines, notes, dropped, rawBlocks}

import {program, varId} from './dsl.js';
import {COLOURS, RANDOM_COLOURS} from './blocks.js';

// Blockly's Python generator renames these names (python_generator.ts addReservedWords); the page passes the
// generator's own list, this copy is for Node tests and as a fallback.
export const BLOCKLY_RESERVED = ('False,None,True,and,as,assert,break,class,continue,def,del,elif,else,except,exec,finally,for,from,' +
  'global,if,import,in,is,lambda,nonlocal,not,or,pass,print,raise,return,try,while,with,yield,NotImplemented,Ellipsis,__debug__,' +
  'quit,exit,copyright,license,credits,ArithmeticError,AssertionError,AttributeError,BaseException,BlockingIOError,BrokenPipeError,' +
  'BufferError,BytesWarning,ChildProcessError,ConnectionAbortedError,ConnectionError,ConnectionRefusedError,ConnectionResetError,' +
  'DeprecationWarning,EOFError,Ellipsis,EnvironmentError,Exception,FileExistsError,FileNotFoundError,FloatingPointError,FutureWarning,' +
  'GeneratorExit,IOError,ImportError,ImportWarning,IndentationError,IndexError,InterruptedError,IsADirectoryError,KeyError,' +
  'KeyboardInterrupt,LookupError,MemoryError,ModuleNotFoundError,NameError,NotADirectoryError,NotImplemented,NotImplementedError,' +
  'OSError,OverflowError,PendingDeprecationWarning,PermissionError,ProcessLookupError,RecursionError,ReferenceError,ResourceWarning,' +
  'RuntimeError,RuntimeWarning,StandardError,StopAsyncIteration,StopIteration,SyntaxError,SyntaxWarning,SystemError,SystemExit,' +
  'TabError,TimeoutError,TypeError,UnboundLocalError,UnicodeDecodeError,UnicodeEncodeError,UnicodeError,UnicodeTranslateError,' +
  'UnicodeWarning,UserWarning,ValueError,Warning,ZeroDivisionError,_,__build_class__,__debug__,__doc__,__import__,__loader__,' +
  '__name__,__package__,__spec__,abs,all,any,apply,ascii,basestring,bin,bool,buffer,bytearray,bytes,callable,chr,classmethod,cmp,' +
  'coerce,compile,complex,copyright,credits,delattr,dict,dir,divmod,enumerate,eval,exec,execfile,exit,file,filter,float,format,' +
  'frozenset,getattr,globals,hasattr,hash,help,hex,id,input,int,intern,isinstance,issubclass,iter,len,license,list,locals,long,map,' +
  'max,memoryview,min,next,object,oct,open,ord,pow,print,property,quit,range,raw_input,reduce,reload,repr,reversed,round,set,' +
  'setattr,slice,sorted,staticmethod,str,sum,super,tuple,type,unichr,unicode,vars,xrange,zip');

// Order values of Blockly's Python generator (python_generator.ts): a text-only value says how tightly it binds, so
// the blocks around it add brackets exactly where Python needs them.
export const ORDER = {ATOMIC: 0, MEMBER: 2.1, FUNCTION_CALL: 2.2, EXPONENTIATION: 3, UNARY_SIGN: 4, MULTIPLICATIVE: 5, ADDITIVE: 6,
  BITWISE_SHIFT: 7, BITWISE_AND: 8, BITWISE_XOR: 9, BITWISE_OR: 10, RELATIONAL: 11, LOGICAL_NOT: 12, LOGICAL_AND: 13, LOGICAL_OR: 14,
  CONDITIONAL: 15, LAMBDA: 16, NONE: 99};

const COLOUR_VALUES = new Set(COLOURS.map(item => item[0]));
const KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'try', 'while', 'with', 'yield']);
const COMPOUND = new Set(['if', 'elif', 'else', 'for', 'while', 'def', 'class', 'try', 'except', 'finally', 'with', 'async', 'match', 'case']);

class Unconvertible extends Error {}
const nope = why => {throw new Unconvertible(why || 'no block');};

// ---------------------------------------------------------------------------------------------------------------
// 1. Tokens and logical lines. Every physical line of the source belongs to exactly one logical line (or is blank),
//    so a text-only block can always give back the exact original text.

const OPERATORS = ['**=', '//=', '>>=', '<<=', '...', '->', ':=', '**', '//', '==', '!=', '<=', '>=', '<<', '>>', '+=', '-=', '*=', '/=',
  '%=', '&=', '|=', '^=', '@=', '+', '-', '*', '/', '%', '@', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', ':', '.', ';', '&', '|',
  '^', '~'];

export function tokenize(source) {
  const text = String(source ?? '').replace(/\r\n?/g, '\n');
  const physical = text.split('\n');
  const lineStarts = [];
  let offset = 0;
  for (const line of physical) {lineStarts.push(offset); offset += line.length + 1;}
  const logical = [];
  let i = 0, line = 0, depth = 0, current = null;
  const stringLines = new Set();   // physical lines (0-based) that begin inside a string
  const startLogical = at => {
    const lineStart = lineStarts[line];
    const indent = /^[ \t\f]*/.exec(physical[line])[0];
    current = {indent, width: widthOf(indent), first: line, last: line, tokens: [], comments: [], error: null, start: lineStart, at};
  };
  const endLogical = () => {
    if (!current) return;
    if (current.tokens.length || current.comments.length || current.error) logical.push(current);
    current = null;
  };
  const push = (type, value, start, end, extra = {}) => current.tokens.push({type, value, start, end, line, ...extra});
  while (i <= text.length) {
    if (!current) {
      if (i >= text.length) break;
      startLogical(i);
      i += current.indent.length;
      continue;
    }
    if (i >= text.length) {if (depth > 0 && !current.error) current.error = 'unclosed bracket'; current.last = line; endLogical(); break;}
    const ch = text[i];
    if (ch === '\n') {
      current.last = line;
      line++;
      if (depth > 0) {i++; continue;}
      endLogical(); i++; continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\f') {i++; continue;}
    if (ch === '\\' && text[i + 1] === '\n') {current.last = line + 1; line++; i += 2; continue;}
    if (ch === '#') {
      let end = text.indexOf('\n', i);
      if (end < 0) end = text.length;
      current.comments.push({text: text.slice(i, end), start: i, end, line, inner: depth > 0});
      i = end;
      continue;
    }
    const str = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(text.slice(i, i + 5));
    if (str && (str[1] === '' || !/[\w]/.test(text[i - 1] || ''))) {
      const prefix = str[1], quote = str[2], start = i;
      let j = i + prefix.length + quote.length, closed = false;
      while (j < text.length) {
        const c = text[j];
        if (c === '\\' && !/[rR]/.test(prefix)) {if (text[j + 1] === '\n') {stringLines.add(line + 1); line++;} j += 2; continue;}
        if (c === '\\') {if (text[j + 1] === '\n') {stringLines.add(line + 1); line++;} j += 2; continue;}
        if (text.startsWith(quote, j)) {closed = true; j += quote.length; break;}
        if (c === '\n') {
          if (quote.length === 1) break;           // a one-line string may not run on
          stringLines.add(line + 1); line++;
        }
        j++;
      }
      if (!closed) {current.error = 'unclosed string'; let end = text.indexOf('\n', j); if (end < 0) end = text.length; i = end; continue;}
      push('str', text.slice(start, j), start, j, {prefix: prefix.toLowerCase(), quote, body: text.slice(start + prefix.length + quote.length, j - quote.length)});
      i = j;
      continue;
    }
    const num = /^(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?[jJ]?)/.exec(text.slice(i, i + 80));
    if (num && /[\d.]/.test(ch) && !(ch === '.' && !/\d/.test(text[i + 1] || ''))) {push('num', num[0], i, i + num[0].length); i += num[0].length; continue;}
    const name = /^[A-Za-z_À-￿][\wÀ-￿]*/.exec(text.slice(i, i + 200));
    if (name) {push('name', name[0], i, i + name[0].length); i += name[0].length; continue;}
    const op = OPERATORS.find(item => text.startsWith(item, i));
    if (op) {
      if ('([{'.includes(op)) depth++;
      if (')]}'.includes(op)) {if (depth === 0) current.error ||= 'unmatched bracket'; depth = Math.max(0, depth - 1);}
      push('op', op, i, i + op.length);
      i += op.length;
      continue;
    }
    current.error ||= 'unknown character';
    i++;
  }
  endLogical();
  for (const item of logical) {
    item.text = physical.slice(item.first, item.last + 1).join('\n');
    item.end = lineStarts[item.last] + physical[item.last].length;
    item.source = text;
  }
  return {logical, physical, stringLines, text};
}

// Takes `width` columns of leading spaces / tabs off a line (a tab counts to the next multiple of 8).
function stripColumns(line, width) {
  let col = 0, k = 0;
  while (k < line.length && col < width && (line[k] === ' ' || line[k] === '\t' || line[k] === '\f')) {
    const next = line[k] === '\t' ? col + 8 - (col % 8) : col + 1;
    if (next > width) break;
    col = next; k++;
  }
  return line.slice(k);
}
function widthOf(indent) {
  let width = 0;
  for (const ch of indent) width = ch === '\t' ? width + 8 - (width % 8) : width + 1;
  return width;
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Suites: a header (a line ending with ':') owns the more indented lines after it.

function isHeader(lineItem) {
  const tokens = lineItem.tokens;
  if (!tokens.length) return false;
  const colon = topLevelColon(tokens);
  if (colon < 0) return false;
  if (colon === tokens.length - 1) return true;
  return tokens[0].type === 'name' && COMPOUND.has(tokens[0].value) && !(tokens[0].value === 'match' || tokens[0].value === 'case');
}
function topLevelColon(tokens) {
  let depth = 0, lambdas = 0;
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.type === 'op' && '([{'.includes(t.value)) depth++;
    else if (t.type === 'op' && ')]}'.includes(t.value)) depth--;
    else if (depth === 0 && t.type === 'name' && t.value === 'lambda') lambdas++;
    else if (depth === 0 && t.type === 'op' && t.value === ':') {if (lambdas) {lambdas--; continue;} return k;}
  }
  return -1;
}

function buildSuites(logical) {
  let at = 0;
  const isComment = item => !item.tokens.length && item.comments.length && !item.error;
  const nextCode = from => {for (let k = from; k < logical.length; k++) if (!isComment(logical[k])) return logical[k]; return null;};
  function suite(width) {
    const items = [];
    while (at < logical.length) {
      const L = logical[at];
      if (isComment(L)) {
        // Python ignores comment lines for indenting: keep the note here unless the code after it has left this suite.
        const next = nextCode(at + 1);
        if (L.width < width && (!next || next.width < width)) break;
        items.push({kind: 'comment', line: L, lines: [L]});
        at++;
        continue;
      }
      if (L.width < width) break;
      if (L.width > width) {
        // An unexpected indent: keep these lines as they are (Python will say IndentationError, as before).
        const lines = [];
        while (at < logical.length && (logical[at].width > width || isComment(logical[at]))) {
          if (isComment(logical[at]) && logical[at].width <= width) {const next = nextCode(at + 1); if (!next || next.width <= width) break;}
          lines.push(logical[at++]);
        }
        items.push({kind: 'raw', line: lines[0], lines, why: 'indent', keep: width});
        continue;
      }
      at++;
      const item = {kind: 'stmt', line: L, lines: [L], body: null};
      if (L.error) {
        // a line Python cannot read keeps the more indented lines under it, so its text-only block keeps their indent
        const next = nextCode(at);
        if (next && next.width > width) {item.body = suite(next.width); item.lines.push(...flatLines(item.body));}
      } else if (isHeader(L)) {
        const colon = topLevelColon(L.tokens);
        if (colon < L.tokens.length - 1) item.inline = L.tokens.slice(colon + 1);
        else {
          const next = nextCode(at);
          if (next && next.width > width) {
            item.body = suite(next.width);
            item.lines.push(...flatLines(item.body));
          } else item.body = [];
        }
        item.header = L.tokens.slice(0, colon);
      }
      items.push(item);
    }
    return items;
  }
  const top = suite(0);
  // anything left (a dedent below the first line's indent) is kept as it is
  while (at < logical.length) top.push({kind: 'raw', line: logical[at], lines: [logical[at++]], why: 'indent'});
  return top;
}
const flatLines = items => items.flatMap(item => item.lines);

// ---------------------------------------------------------------------------------------------------------------
// 3. Expressions: a small Pratt parser that keeps the source span of every node.

class Parser {
  constructor(tokens) {this.t = tokens; this.k = 0;}
  peek(offset = 0) {return this.t[this.k + offset];}
  is(value, offset = 0) {const t = this.peek(offset); return Boolean(t) && (t.type === 'op' || t.type === 'name') && t.value === value;}
  take(value) {if (!this.is(value)) nope(`expected ${value}`); return this.t[this.k++];}
  done() {return this.k >= this.t.length;}
  node(kind, first, last, extra) {return {kind, start: first.start, end: last.end, ...extra};}
  expression() {
    if (this.is('lambda')) return this.lambda();
    const body = this.or();
    if (this.is('if')) {
      this.k++;
      const test = this.or();
      this.take('else');
      const other = this.expression();
      return {kind: 'IfExp', start: body.start, end: other.end, test, body, orelse: other};
    }
    return body;
  }
  lambda() {
    const first = this.take('lambda');
    let depth = 0, last = first;
    while (!this.done()) {
      const t = this.peek();
      if (t.type === 'op' && '([{'.includes(t.value)) depth++;
      if (t.type === 'op' && ')]}'.includes(t.value)) {if (depth === 0) break; depth--;}
      if (depth === 0 && t.type === 'op' && t.value === ',') break;
      last = this.t[this.k++];
    }
    return this.node('Opaque', first, last, {order: ORDER.LAMBDA});
  }
  or() {
    let left = this.and();
    while (this.is('or')) {this.k++; const right = this.and(); left = {kind: 'BoolOp', op: 'or', start: left.start, end: right.end, left, right};}
    return left;
  }
  and() {
    let left = this.not();
    while (this.is('and')) {this.k++; const right = this.not(); left = {kind: 'BoolOp', op: 'and', start: left.start, end: right.end, left, right};}
    return left;
  }
  not() {
    if (this.is('not')) {const first = this.t[this.k++]; const operand = this.not(); return {kind: 'Not', start: first.start, end: operand.end, operand};}
    return this.comparison();
  }
  comparison() {
    const left = this.bitor();
    const ops = [], rights = [];
    while (true) {
      let op = null;
      if (['==', '!=', '<', '<=', '>', '>='].some(v => this.is(v))) op = this.t[this.k++].value;
      else if (this.is('in')) {this.k++; op = 'in';}
      else if (this.is('not') && this.is('in', 1)) {this.k += 2; op = 'not in';}
      else if (this.is('is')) {this.k++; op = 'is'; if (this.is('not')) {this.k++; op = 'is not';}}
      if (!op) break;
      ops.push(op);
      rights.push(this.bitor());
    }
    if (!ops.length) return left;
    return {kind: 'Compare', start: left.start, end: rights.at(-1).end, left, ops, rights};
  }
  binary(next, ops) {
    let left = next();
    while (ops.some(v => this.is(v))) {
      const op = this.t[this.k++].value;
      const right = next();
      left = {kind: 'BinOp', op, start: left.start, end: right.end, left, right};
    }
    return left;
  }
  bitor() {return this.binary(() => this.bitxor(), ['|']);}
  bitxor() {return this.binary(() => this.bitand(), ['^']);}
  bitand() {return this.binary(() => this.shift(), ['&']);}
  shift() {return this.binary(() => this.arith(), ['<<', '>>']);}
  arith() {return this.binary(() => this.term(), ['+', '-']);}
  term() {return this.binary(() => this.factor(), ['*', '/', '//', '%', '@']);}
  factor() {
    if (this.is('-') || this.is('+') || this.is('~')) {
      const first = this.t[this.k++];
      const operand = this.factor();
      return {kind: 'Unary', op: first.value, start: first.start, end: operand.end, operand};
    }
    return this.power();
  }
  power() {
    const base = this.primary();
    if (this.is('**')) {this.k++; const exponent = this.factor(); return {kind: 'BinOp', op: '**', start: base.start, end: exponent.end, left: base, right: exponent};}
    return base;
  }
  primary() {
    let node = this.atom();
    while (true) {
      if (this.is('.')) {
        this.k++;
        const name = this.peek();
        if (!name || name.type !== 'name') nope('attribute');
        this.k++;
        node = {kind: 'Attribute', start: node.start, end: name.end, value: node, attr: name.value};
      } else if (this.is('(')) {
        this.k++;
        const args = [], keywords = [];
        let opaque = false;
        while (!this.is(')')) {
          if (this.done()) nope('call');
          if (this.is('*') || this.is('**')) {opaque = true; this.k++; args.push(this.expression());}
          else if (this.peek().type === 'name' && this.is('=', 1)) {const key = this.t[this.k].value; this.k += 2; keywords.push({name: key, value: this.expression()});}
          else {
            const arg = this.expression();
            if (this.is('for')) {opaque = true; this.skipComprehension(')'); args.push(arg); break;}
            args.push(arg);
          }
          if (this.is(',')) this.k++; else if (!this.is(')')) nope('call args');
        }
        const close = this.take(')');
        node = {kind: 'Call', start: node.start, end: close.end, func: node, args, keywords, opaque};
      } else if (this.is('[')) {
        this.k++;
        let slice = false, depth = 0;
        const from = this.k;
        while (!this.done()) {
          const t = this.peek();
          if (t.type === 'op' && '([{'.includes(t.value)) depth++;
          if (t.type === 'op' && ')]}'.includes(t.value)) {if (depth === 0) break; depth--;}
          if (depth === 0 && t.type === 'op' && (t.value === ':' || t.value === ',')) slice = true;
          this.k++;
        }
        const inner = this.t.slice(from, this.k);
        const close = this.take(']');
        let index = null;
        if (!slice && inner.length) {const sub = new Parser(inner); index = sub.expression(); if (!sub.done()) nope('index');}
        node = {kind: 'Subscript', start: node.start, end: close.end, value: node, index, slice: slice || !inner.length};
      } else break;
    }
    return node;
  }
  skipComprehension(closer) {
    let depth = 0;
    while (!this.done()) {
      const t = this.peek();
      if (t.type === 'op' && '([{'.includes(t.value)) depth++;
      if (t.type === 'op' && ')]}'.includes(t.value)) {if (depth === 0 && t.value === closer) return; depth--;}
      this.k++;
    }
  }
  atom() {
    const t = this.peek();
    if (!t) nope('end of line');
    if (t.type === 'num') {this.k++; return {kind: 'Num', start: t.start, end: t.end, text: t.value};}
    if (t.type === 'str') {
      const parts = [this.t[this.k++]];
      while (this.peek()?.type === 'str') parts.push(this.t[this.k++]);
      return {kind: 'Str', start: parts[0].start, end: parts.at(-1).end, parts};
    }
    if (t.type === 'name') {
      if (KEYWORDS.has(t.value) && !['True', 'False', 'None'].includes(t.value)) nope(`keyword ${t.value}`);
      this.k++;
      return {kind: 'Name', start: t.start, end: t.end, id: t.value};
    }
    if (t.value === '(') {
      this.k++;
      if (this.is(')')) {const close = this.t[this.k++]; return {kind: 'Opaque', start: t.start, end: close.end, order: ORDER.ATOMIC};}
      const inner = this.expression();
      if (this.is(',') || this.is('for')) {this.skipComprehension(')'); const close = this.take(')'); return {kind: 'Opaque', start: t.start, end: close.end, order: ORDER.ATOMIC};}
      this.take(')');
      return inner;                      // brackets only group: the blocks add them back where needed
    }
    if (t.value === '[') {
      this.k++;
      const items = [];
      while (!this.is(']')) {
        if (this.done()) nope('list');
        const item = this.expression();
        if (this.is('for')) {
          // [str(x) for x in [...]] – the join that Blockly writes for three or more parts
          const comp = this.comprehension(item);
          const close = this.take(']');
          return {kind: 'ListComp', start: t.start, end: close.end, ...comp};
        }
        items.push(item);
        if (this.is(',')) this.k++; else if (!this.is(']')) nope('list items');
      }
      const close = this.take(']');
      return {kind: 'List', start: t.start, end: close.end, items};
    }
    if (t.value === '{') {
      this.k++;
      this.skipComprehension('}');
      const close = this.take('}');
      return {kind: 'Opaque', start: t.start, end: close.end, order: ORDER.ATOMIC};
    }
    nope(`unexpected ${t.value}`);
  }
  comprehension(elt) {
    this.take('for');
    const target = this.peek();
    if (!target || target.type !== 'name' || !this.is('in', 1)) {this.skipComprehension(']'); return {elt, target: null, iter: null, opaque: true};}
    this.k += 2;
    const iter = this.or();
    if (!this.is(']')) {this.skipComprehension(']'); return {elt, target: target.value, iter, opaque: true};}
    return {elt, target: target.value, iter, opaque: false};
  }
}

function parseExpression(tokens) {
  if (!tokens.length) nope('empty');
  const p = new Parser(tokens);
  const node = p.expression();
  if (!p.done()) nope('trailing');
  return node;
}

// ---------------------------------------------------------------------------------------------------------------
// 4. Literal values

function stringValue(node) {
  if (node.kind !== 'Str') return null;
  let value = '';
  for (const part of node.parts) {
    if (/[bf]/.test(part.prefix)) return null;            // bytes and f-strings stay text-only
    if (part.quote.length === 3) return null;              // triple-quoted text stays as typed
    const piece = /r/.test(part.prefix) ? part.body : unescape(part.body);
    if (piece === null) return null;
    value += piece;
  }
  // Blockly writes a newline inside text as a line join (\ + newline), so such text stays text-only
  if (/[\n\r\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return null;
  return value;
}
function unescape(body) {
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== '\\') {out += c; continue;}
    const n = body[++i];
    const simple = {n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b', f: '\f', v: '\v', '0': '\0'};
    if (n === 'x' && /^[\da-fA-F]{2}$/.test(body.slice(i + 1, i + 3))) {out += String.fromCharCode(parseInt(body.slice(i + 1, i + 3), 16)); i += 2;}
    else if (n === 'u' && /^[\da-fA-F]{4}$/.test(body.slice(i + 1, i + 5))) {out += String.fromCharCode(parseInt(body.slice(i + 1, i + 5), 16)); i += 4;}
    else if (n === 'U' && /^[\da-fA-F]{8}$/.test(body.slice(i + 1, i + 9))) {out += String.fromCodePoint(parseInt(body.slice(i + 1, i + 9), 16)); i += 8;}
    else if (n in simple && !(n === '0' && /[0-7]/.test(body[i + 1] || ''))) out += simple[n];
    else if (/[0-7]/.test(n)) {const oct = /^[0-7]{1,3}/.exec(body.slice(i))[0]; out += String.fromCharCode(parseInt(oct, 8)); i += oct.length - 1;}
    else if (n === 'N') return null;
    else out += '\\' + (n ?? '');
  }
  return out;
}
// A number literal that Blockly's number block writes back the same way (100, -5, 2.5); others stay text-only.
function numberValue(node) {
  let negative = false;
  if (node.kind === 'Unary' && node.op === '-' && node.operand.kind === 'Num') {negative = true; node = node.operand;}
  if (node.kind !== 'Num') return null;
  const text = node.text;
  let value;
  if (/^\d+$/.test(text)) {
    if (text.length > 1 && text[0] === '0') return null;
    value = Number(text);
    if (!Number.isSafeInteger(value)) return null;
  } else if (/^(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?$|^\d+[eE][+-]?\d+$/.test(text)) {
    value = Number(text);
    if (!Number.isFinite(value) || !/[.e]/.test(String(value))) return null;   // 1.0 would come back as 1
  } else return null;
  return negative ? (value === 0 ? null : -value) : value;
}
const isInteger = node => {const n = numberValue(node); return n !== null && Number.isInteger(n) ? n : null;};

// ---------------------------------------------------------------------------------------------------------------
// 5. Blocks

const math = n => ({type: 'math_number', fields: {NUM: n}});
const textBlock = s => ({type: 'text', fields: {TEXT: s}});
const colourBlock = s => ({type: 'turtle_colour', fields: {COLOUR: s}});
const typeFits = (type, check) => {
  if (!check || !type) return true;
  const checks = Array.isArray(check) ? check : [check];
  if (type === 'Colour') return checks.includes('Colour') || checks.includes('String');
  return checks.includes(type);
};

// The turtle methods a block writes, by every name Python's turtle accepts.
const TURTLE = {};
for (const [names, spec] of [
  ['forward fd', ['turtle_forward', 'DISTANCE']], ['backward back bk', ['turtle_backward', 'DISTANCE']],
  ['left lt', ['turtle_left', 'ANGLE']], ['right rt', ['turtle_right', 'ANGLE']], ['penup pu up', ['turtle_penup']],
  ['pendown pd down', ['turtle_pendown']], ['goto setpos setposition', ['turtle_goto', 'X', 'Y']], ['setheading seth', ['turtle_setheading', 'ANGLE']],
  ['home', ['turtle_home']], ['hideturtle ht', ['turtle_hide']], ['showturtle st', ['turtle_show']], ['clear', ['turtle_clear']],
  ['pencolor', ['turtle_pencolor', 'COLOUR']], ['fillcolor', ['turtle_fillcolor', 'COLOUR']], ['color', ['turtle_color', 'COLOUR']],
  ['pensize width', ['turtle_pensize', 'WIDTH']], ['begin_fill', ['turtle_begin_fill']], ['end_fill', ['turtle_end_fill']],
  ['dot', ['turtle_dot', 'SIZE', 'COLOUR']], ['bgcolor', ['turtle_bgcolor', 'COLOUR']]
]) for (const name of names.split(' ')) TURTLE[name] = spec;
const NUMBER_INPUTS = new Set(['DISTANCE', 'ANGLE', 'X', 'Y', 'RADIUS', 'EXTENT', 'WIDTH', 'SIZE']);
const SPEEDS = new Set(['1', '3', '6', '10', '0']);
const WRITE_SIZES = new Set([12, 18, 24, 36, 48]);
const DONE = new Set(['done', 'mainloop', 'exitonclick']);

class Converter {
  constructor(tokens, {reserved}) {
    this.text = tokens.text;
    this.physical = tokens.physical;
    this.stringLines = tokens.stringLines;
    this.reserved = new Set(String(reserved || BLOCKLY_RESERVED).split(',').map(name => name.trim()).filter(Boolean));
    for (const name of ['turtle', 'random', 'math']) this.reserved.add(name);
    this.defs = new Map();
    this.bare = false;
    this.unsafe = new Set();
    this.raws = 0;
    this.dropped = [];
    this.blockVars = new Set();
  }

  // ---- source text of nodes and lines
  slice(node) {return this.text.slice(node.start, node.end);}
  rawText(lines, keep = null) {
    // the item's own physical lines, its first line's indent taken off every line that has it (never inside a string);
    // lines indented more than their suite allows keep the extra indent (keep = the suite's width), so Python still
    // says IndentationError there, as it did before
    const first = lines[0], indent = first.indent, out = [];
    const all = this.physical;
    const from = Math.min(...lines.map(l => l.first)), to = Math.max(...lines.map(l => l.last));
    for (let n = from; n <= to; n++) {
      const line = all[n];
      if (this.stringLines.has(n)) {out.push(line); continue;}
      if (keep !== null) out.push(stripColumns(line, keep));
      else if (line.startsWith(indent)) out.push(line.slice(indent.length));
      else out.push(line.replace(/^[ \t\f]+/, ''));
    }
    while (out.length && !out.at(-1).trim()) out.pop();
    return out.join('\n');
  }
  raw(lines, why, keep = null) {
    this.raws++;
    let code = this.rawText(lines, keep);
    // an unclosed bracket or string runs to the end of the program, over the turtle.done() the blocks add again
    if (/^unclosed/.test(why || '')) code = code.replace(/(?:\n\s*turtle\.(?:done|mainloop|exitonclick)\(\)\s*)+$/, '');
    return {type: 'py_raw', extraState: {code}, __why: why};
  }
  rawValue(node) {
    const code = this.slice(node);
    if (code.includes('\n')) nope('a value over several lines');
    return {type: 'py_raw_value', extraState: {code, order: orderOf(node)}};
  }

  // ---- names
  safeName(name) {
    return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !this.reserved.has(name) && !this.unsafe.has(name);
  }
  variable(name) {
    if (!this.safeName(name) || this.defs.has(name)) nope(`name ${name}`);
    return name;
  }

  // ---- expressions → {block, type}
  value(node, context = {}) {
    const n = numberValue(node);
    if (n !== null) return {block: math(n), type: 'Number', literal: 'num', n};
    if (node.kind === 'Str') {
      const s = stringValue(node);
      if (s === null) nope('string');
      if (context.colour && COLOUR_VALUES.has(s)) return {block: colourBlock(s), type: 'Colour', literal: 'colour', s};
      return {block: textBlock(s), type: 'String', literal: 'text', s};
    }
    if (node.kind === 'Name') {
      if (node.id === 'True' || node.id === 'False') return {block: {type: 'logic_boolean', fields: {BOOL: node.id === 'True' ? 'TRUE' : 'FALSE'}}, type: 'Boolean'};
      if (node.id === 'None') return {block: {type: 'logic_null'}, type: null};
      const name = this.variable(node.id);
      this.blockVars.add(name);
      return {block: {type: 'variables_get', fields: {VAR: {id: varId(name)}}}, type: null};
    }
    if (node.kind === 'Unary' && node.op === '-') {
      return {block: {type: 'math_single', fields: {OP: 'NEG'}, inputs: {NUM: this.input(node.operand, 'Number')}}, type: 'Number'};
    }
    if (node.kind === 'Not') return {block: {type: 'logic_negate', inputs: {BOOL: this.input(node.operand, 'Boolean', {block: true})}}, type: 'Boolean'};
    if (node.kind === 'BoolOp') {
      return {block: {type: 'logic_operation', fields: {OP: node.op === 'and' ? 'AND' : 'OR'}, inputs: {A: this.input(node.left, 'Boolean', {block: true}), B: this.input(node.right, 'Boolean', {block: true})}}, type: 'Boolean'};
    }
    if (node.kind === 'Compare') {
      const OPS = {'==': 'EQ', '!=': 'NEQ', '<': 'LT', '<=': 'LTE', '>': 'GT', '>=': 'GTE'};
      if (node.ops.length !== 1 || !OPS[node.ops[0]]) nope('compare');
      return {block: {type: 'logic_compare', fields: {OP: OPS[node.ops[0]]}, inputs: {A: this.input(node.left, null, {block: true}), B: this.input(node.rights[0], null, {block: true})}}, type: 'Boolean'};
    }
    if (node.kind === 'IfExp') {
      return {block: {type: 'logic_ternary', inputs: {IF: this.input(node.test, 'Boolean', {block: true}), THEN: this.input(node.body, null, {block: true}), ELSE: this.input(node.orelse, null, {block: true})}}, type: null};
    }
    if (node.kind === 'BinOp') return this.binary(node);
    if (node.kind === 'List') {
      const strings = node.items.map(item => stringValue(item));
      const colours = node.items.length > 0 && node.items.every((item, k) => item.kind !== 'Str' || (strings[k] !== null && COLOUR_VALUES.has(strings[k]))) && node.items.some(item => item.kind === 'Str');
      const inputs = {};
      node.items.forEach((item, k) => {inputs[`ADD${k}`] = this.input(item, null, {block: true, colour: colours});});
      const block = {type: 'lists_create_with', extraState: {itemCount: node.items.length}};
      if (node.items.length) block.inputs = inputs;
      return {block, type: 'Array'};
    }
    if (node.kind === 'Subscript') {
      if (node.slice || !node.index) nope('slice');
      return {block: {type: 'py_list_item', inputs: {LIST: this.input(node.value, 'Array', {block: true}), INDEX: this.input(node.index, 'Number')}}, type: null};
    }
    if (node.kind === 'Attribute') {
      if (node.value.kind === 'Name' && node.value.id === 'math' && node.attr === 'pi') return {block: {type: 'math_constant', fields: {CONSTANT: 'PI'}}, type: 'Number'};
      nope('attribute');
    }
    if (node.kind === 'Call') return this.callValue(node);
    nope(node.kind);
  }

  binary(node) {
    const {op} = node;
    if (op === '+' && (isStringy(node.left) || isStringy(node.right))) {
      const parts = [];
      const flatten = item => {if (item.kind === 'BinOp' && item.op === '+' && (isStringy(item.left) || isStringy(item.right))) {flatten(item.left); flatten(item.right);} else parts.push(item);};
      flatten(node);
      // two parts: 'Hello ' + str(name) – the way the join block writes it; three or more stay one join block
      return this.join(parts);
    }
    const ARITH = {'+': 'ADD', '-': 'MINUS', '*': 'MULTIPLY', '/': 'DIVIDE', '**': 'POWER'};
    if (ARITH[op]) return {block: {type: 'math_arithmetic', fields: {OP: ARITH[op]}, inputs: {A: this.input(node.left, 'Number'), B: this.input(node.right, 'Number')}}, type: 'Number'};
    if (op === '%') return {block: {type: 'math_modulo', inputs: {DIVIDEND: this.input(node.left, 'Number'), DIVISOR: this.input(node.right, 'Number')}}, type: 'Number'};
    nope(`operator ${op}`);
  }
  join(parts) {
    const inputs = {};
    parts.forEach((part, k) => {
      // str(x) inside a join is the join's own conversion
      const inner = part.kind === 'Call' && isName(part.func, 'str') && part.args.length === 1 && !part.keywords.length && !part.opaque ? part.args[0] : part;
      if (inner !== part && inner.kind === 'Str') nope('str of text');
      inputs[`ADD${k}`] = this.input(inner, null, {block: true});
    });
    return {block: {type: 'text_join', extraState: {itemCount: parts.length}, inputs}, type: 'String'};
  }

  callValue(node) {
    if (node.opaque || node.keywords.length) nope('call with keywords');
    const {func, args} = node;
    const turtleName = this.turtleMethod(func);
    if (turtleName && ['xcor', 'ycor', 'heading'].includes(turtleName) && !args.length) return {block: {type: `turtle_${turtleName}`}, type: 'Number'};
    if (isAttr(func, 'random', 'randint') && args.length === 2) return {block: {type: 'math_random_int', inputs: {FROM: this.input(args[0], 'Number'), TO: this.input(args[1], 'Number')}}, type: 'Number'};
    if (isAttr(func, 'random', 'random') && !args.length) return {block: {type: 'math_random_float'}, type: 'Number'};
    if (isAttr(func, 'random', 'choice') && args.length === 1) {
      const arg = args[0];
      if (arg.kind === 'List' && arg.items.length === RANDOM_COLOURS.length && arg.items.every((item, k) => stringValue(item) === RANDOM_COLOURS[k])) return {block: {type: 'turtle_random_colour'}, type: 'String'};
      return {block: {type: 'lists_getIndex', fields: {MODE: 'GET', WHERE: 'RANDOM'}, inputs: {VALUE: this.input(arg, 'Array', {block: true})}}, type: null};
    }
    const MATH = {sqrt: 'ROOT', fabs: 'ABS', log: 'LN', log10: 'LOG10', exp: 'EXP'};
    if (func.kind === 'Attribute' && isName(func.value, 'math') && MATH[func.attr] && args.length === 1) return {block: {type: 'math_single', fields: {OP: MATH[func.attr]}, inputs: {NUM: this.input(args[0], 'Number')}}, type: 'Number'};
    if (func.kind === 'Attribute' && isName(func.value, 'math') && (func.attr === 'floor' || func.attr === 'ceil') && args.length === 1) return {block: {type: 'math_round', fields: {OP: func.attr === 'floor' ? 'ROUNDDOWN' : 'ROUNDUP'}, inputs: {NUM: this.input(args[0], 'Number')}}, type: 'Number'};
    if (isName(func, 'round') && args.length === 1) return {block: {type: 'math_round', fields: {OP: 'ROUND'}, inputs: {NUM: this.input(args[0], 'Number')}}, type: 'Number'};
    if (isName(func, 'len') && args.length === 1) return {block: {type: 'lists_length', inputs: {VALUE: this.input(args[0], ['String', 'Array'], {block: true})}}, type: 'Number'};
    if ((isName(func, 'sum') || isName(func, 'min') || isName(func, 'max')) && args.length === 1) return {block: {type: 'py_list_math', fields: {OP: func.id}, inputs: {LIST: this.input(args[0], 'Array', {block: true})}}, type: 'Number'};
    if (isName(func, 'str') && args.length === 1) {
      if (args[0].kind === 'Str') nope('str of text');
      return this.join([node]);
    }
    if ((isName(func, 'input') || isName(func, 'text_prompt')) && args.length <= 1) return this.prompt(args[0], 'TEXT');
    if (isName(func, 'float') && args.length === 1 && args[0].kind === 'Call' && !args[0].keywords.length && !args[0].opaque && (isName(args[0].func, 'input') || isName(args[0].func, 'text_prompt')) && args[0].args.length <= 1) return this.prompt(args[0].args[0], 'NUMBER');
    // ''.join([str(x) for x in [a, b, c]]) – Blockly's join of three or more parts
    if (func.kind === 'Attribute' && func.attr === 'join' && stringValue(func.value) === '' && args.length === 1 && args[0].kind === 'ListComp' && !args[0].opaque) {
      const comp = args[0];
      if (comp.iter?.kind === 'List' && comp.elt.kind === 'Call' && isName(comp.elt.func, 'str') && comp.elt.args.length === 1 && isName(comp.elt.args[0], comp.target) && comp.iter.items.length >= 3) {
        const inputs = {};
        comp.iter.items.forEach((item, k) => {inputs[`ADD${k}`] = this.input(item, null, {block: true});});
        return {block: {type: 'text_join', extraState: {itemCount: comp.iter.items.length}, inputs}, type: 'String'};
      }
    }
    if (func.kind === 'Name' && this.defs.has(func.id)) {
      const def = this.defs.get(func.id);
      if (!def.returns || def.params.length !== args.length) nope('call');
      const inputs = {};
      args.forEach((arg, k) => {inputs[`ARG${k}`] = this.input(arg, null, {block: true, colour: true});});
      const block = {type: 'procedures_callreturn', extraState: {name: func.id, params: def.params}};
      if (args.length) block.inputs = inputs;
      return {block, type: null};
    }
    nope('call');
  }
  prompt(arg, type) {
    const block = {type: 'text_prompt_ext', fields: {TYPE: type}};
    if (arg) block.inputs = {TEXT: this.input(arg, 'String', {shadowText: true})};
    else block.inputs = {TEXT: {shadow: textBlock('')}};
    return {block, type: type === 'NUMBER' ? 'Number' : 'String'};
  }
  turtleMethod(func) {
    if (func.kind === 'Attribute' && isName(func.value, 'turtle')) return func.attr;
    if (func.kind === 'Name' && this.bare && !this.defs.has(func.id) && (TURTLE[func.id] || DONE.has(func.id) || ['circle', 'speed', 'write', 'xcor', 'ycor', 'heading'].includes(func.id))) return func.id;
    return null;
  }

  // A value input in the shape the toolbox / dsl.js gives it: a number or colour stays an editable shadow; any other
  // value is a block (over a shadow, so it can be dragged out). A value that cannot be a block, or does not fit the
  // input's type, becomes a text-only value block.
  input(node, check, {block: asBlock = false, colour = false, shadowText = false, numShadow = false} = {}) {
    const isColourInput = Array.isArray(check) && check.includes('Colour');
    let got;
    try {got = this.value(node, {colour: colour || isColourInput});} catch (error) {if (!(error instanceof Unconvertible)) throw error; got = null;}
    if (got && !typeFits(got.type, check)) got = null;
    if (!got) got = {block: this.rawValue(node), type: null};
    if (!asBlock) {
      if (got.literal === 'num' && (check === 'Number' || numShadow)) return {shadow: got.block};
      if (got.literal === 'colour' && isColourInput) return {shadow: got.block};
      if (shadowText && got.literal === 'text') return {shadow: got.block};
      if (check === 'Number') return {shadow: math(0), block: got.block};
      if (isColourInput) return {shadow: colourBlock('black'), block: got.block};
      if (shadowText) return {shadow: textBlock(''), block: got.block};
      if (check === 'String') return {shadow: textBlock(''), block: got.block};
    }
    return {block: got.block};
  }

  // ---- statements
  statement(item, ctx) {
    const L = item.line;
    if (L.error) return this.raw(item.lines, L.error);
    if (item.kind === 'comment') return this.note(L);
    if (item.kind === 'raw') return this.raw(item.lines, item.why, item.keep);
    if (L.comments.some(c => c.inner)) return this.raw(item.lines, 'comment inside a statement');
    const trailing = L.comments.length ? this.note(L, L.comments.at(-1).text) : null;
    let blocks;
    try {
      blocks = item.header ? this.compound(item, ctx) : this.simple(L.tokens, ctx, item);
    } catch (error) {
      if (!(error instanceof Unconvertible)) throw error;
      return this.raw(item.lines, error.message);
    }
    blocks = [].concat(blocks).filter(Boolean);
    if (trailing && (blocks.length || !item.header)) return [trailing, ...blocks];
    return blocks;
  }
  note(L, text) {
    return {type: 'py_raw', extraState: {code: (text ?? L.comments.map(c => c.text).join('\n')).trimEnd()}, __note: true};
  }

  simple(tokens, ctx, item) {
    // a; b – each part on its own
    const parts = splitTop(tokens, ';');
    if (parts.length > 1) {
      const out = [];
      for (const part of parts) if (part.length) out.push(...[].concat(this.simple(part, ctx, item)));
      return out;
    }
    const first = tokens[0];
    if (first.type === 'name') {
      if (first.value === 'pass' && tokens.length === 1) {this.dropped.push({line: first.line + 1, why: 'pass'}); return [];}
      if ((first.value === 'break' || first.value === 'continue') && tokens.length === 1) {
        if (!ctx.loop) nope('outside a loop');
        return {type: 'controls_flow_statements', fields: {FLOW: first.value.toUpperCase()}};
      }
      if (first.value === 'import' || first.value === 'from') return this.importLine(tokens, ctx);
      if (first.value === 'global') {
        if (!ctx.fn) nope('global outside a function');
        const names = splitTop(tokens.slice(1), ',').map(part => part.length === 1 && part[0].type === 'name' ? part[0].value : null);
        if (names.some(name => !name)) nope('global');
        return {type: '__global', names, __source: tokens};
      }
      if (first.value === 'return') {
        if (!ctx.fn) nope('return outside a function');
        nope('return');                       // only the last line of a function becomes the return slot
      }
    }
    // assignment
    const eq = tokens.findIndex(t => t.type === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(t.value) && depthAt(tokens, t) === 0);
    if (eq > 0) return this.assign(tokens.slice(0, eq), tokens[eq].value, tokens.slice(eq + 1), ctx);
    const node = parseExpression(tokens);
    if (node.kind !== 'Call') nope('expression');
    return this.callStatement(node, ctx);
  }
  importLine(tokens, ctx) {
    const words = tokens.map(t => t.value).join(' ');
    if (!ctx.top) nope('import inside');
    if (/^import (turtle|random|math)$/.test(words)) {this.dropped.push({line: tokens[0].line + 1, why: words}); return [];}
    nope('import');                            // other imports (from turtle import * too) are kept as typed
  }
  assign(targetTokens, op, valueTokens, ctx) {
    if (targetTokens.length !== 1 || targetTokens[0].type !== 'name') nope('assignment target');
    const name = this.variable(targetTokens[0].value);
    if (splitTop(valueTokens, '=').length > 1) nope('chained assignment');
    const valueNode = parseExpression(valueTokens);
    const field = {VAR: {id: varId(name)}};
    this.blockVars.add(name);
    const change = delta => {
      // the "change by" block: name = name + delta (a negative number: name = name - n)
      const input = this.input(delta, 'Number');
      if (input.block?.type === 'py_raw_value' && delta.kind !== 'Num') return null;
      return {type: 'math_change', fields: field, inputs: {DELTA: input}};
    };
    if (op === '=') {
      if (valueNode.kind === 'BinOp' && valueNode.op === '+' && isName(valueNode.left, name) && !isStringy(valueNode.right)) {
        const block = this.tryValue(valueNode.right, 'Number') && change(valueNode.right);
        if (block) return block;
      }
      if (valueNode.kind === 'BinOp' && valueNode.op === '-' && isName(valueNode.left, name)) {
        const n = numberValue(valueNode.right);
        if (n !== null && n > 0) return {type: 'math_change', fields: field, inputs: {DELTA: {shadow: math(-n)}}};
      }
      return {type: 'variables_set', fields: field, inputs: {VALUE: this.input(valueNode, null, {block: true})}};
    }
    if (op === '+=' && !isStringy(valueNode) && this.tryValue(valueNode, 'Number')) {const block = change(valueNode); if (block) return block;}
    if (op === '-=') {
      const n = numberValue(valueNode);
      if (n !== null && n > 0) return {type: 'math_change', fields: field, inputs: {DELTA: {shadow: math(-n)}}};
    }
    const binop = op.slice(0, -1);
    const synthetic = {kind: 'BinOp', op: binop, start: targetTokens[0].start, end: valueNode.end, left: {kind: 'Name', id: name, start: targetTokens[0].start, end: targetTokens[0].end}, right: valueNode};
    if (!['+', '-', '*', '/', '%', '**'].includes(binop)) nope('operator');
    return {type: 'variables_set', fields: field, inputs: {VALUE: {block: this.value(synthetic).block}}};
  }
  tryValue(node, check) {
    try {const got = this.value(node); return typeFits(got.type, check);} catch (error) {if (error instanceof Unconvertible) return false; throw error;}
  }

  callStatement(node, ctx) {
    if (node.opaque) nope('call');
    const {func, args, keywords} = node;
    const method = this.turtleMethod(func);
    if (method) {
      if (DONE.has(method) && !args.length && !keywords.length) {
        if (!ctx.top) nope('done inside');
        this.dropped.push({line: lineOf(this.text, node.start), why: `turtle.${method}()`});
        return [];
      }
      if (method === 'write') return this.writeCall(node);
      if (keywords.length) nope('keywords');
      if (method === 'circle') {
        if (args.length === 1) return {type: 'turtle_circle', inputs: {RADIUS: this.input(args[0], 'Number')}};
        if (args.length === 2) return {type: 'turtle_arc', inputs: {RADIUS: this.input(args[0], 'Number'), EXTENT: this.input(args[1], 'Number')}};
        nope('circle');
      }
      if (method === 'speed') {
        const n = isInteger(args[0] || {});
        if (args.length !== 1 || n === null || !SPEEDS.has(String(n))) nope('speed');
        return {type: 'turtle_speed', fields: {SPEED: String(n)}};
      }
      const spec = TURTLE[method];
      if (!spec) nope('turtle method');
      const [type, ...names] = spec;
      if (args.length !== names.length) nope('turtle arguments');
      const block = {type};
      if (names.length) block.inputs = Object.fromEntries(names.map((name, k) => [name, this.input(args[k], NUMBER_INPUTS.has(name) ? 'Number' : ['String', 'Colour'])]));
      return block;
    }
    if (keywords.length) nope('keywords');
    if (isName(func, 'print') && args.length === 1) return {type: 'text_print', inputs: {TEXT: this.input(args[0], null, {shadowText: true})}};
    if (func.kind === 'Attribute' && func.attr === 'append' && args.length === 1 && func.value.kind === 'Name') {
      return {type: 'py_list_append', inputs: {ITEM: this.input(args[0], null, {numShadow: true}), LIST: this.input(func.value, 'Array', {block: true})}};
    }
    if (func.kind === 'Name' && this.defs.has(func.id)) {
      const def = this.defs.get(func.id);
      if (def.returns || def.params.length !== args.length) nope('call');
      const block = {type: 'procedures_callnoreturn', extraState: {name: func.id, params: def.params}};
      if (args.length) block.inputs = Object.fromEntries(args.map((arg, k) => [`ARG${k}`, this.input(arg, null, {block: true, colour: true})]));
      return block;
    }
    nope('call');
  }
  writeCall(node) {
    const {args, keywords} = node;
    if (args.length !== 1 || keywords.length !== 1 || keywords[0].name !== 'font') nope('write');
    const font = keywords[0].value;
    // font=('Arial', 24, 'normal') is a bracketed tuple: kept as an Opaque span, read here from its tokens
    const inner = this.text.slice(font.start + 1, font.end - 1).trim();
    const match = /^(['"])Arial\1\s*,\s*(\d+)\s*,\s*(['"])normal\3\s*,?$/.exec(inner);
    if (font.kind !== 'Opaque' || !match || !WRITE_SIZES.has(Number(match[2]))) nope('font');
    return {type: 'turtle_write', fields: {SIZE: String(Number(match[2]))}, inputs: {TEXT: this.input(args[0], null, {shadowText: true})}};
  }

  compound(item, ctx) {
    const head = item.header, word = head[0]?.type === 'name' ? head[0].value : null;
    if (word === 'for') return this.forLoop(item, ctx);
    if (word === 'while') {
      let test = parseExpression(head.slice(1)), mode = 'WHILE';
      if (test.kind === 'Not') {mode = 'UNTIL'; test = test.operand;}
      const block = {type: 'controls_whileUntil', fields: {MODE: mode}, inputs: {BOOL: this.input(test, 'Boolean', {block: true})}};
      return withBody(block, 'DO', this.statements(item.inline ? null : item.body, {...ctx, top: false, loop: true}, item));
    }
    // functions are read by the program pass (top level only); if chains by statements(); the rest stays as typed
    nope(word || 'header');
  }
  forLoop(item, ctx) {
    const head = item.header;
    const inAt = head.findIndex((t, k) => k > 0 && t.type === 'name' && t.value === 'in' && depthAt(head, t) === 0);
    if (inAt !== 2 || head[1].type !== 'name') nope('for target');
    const target = head[1].value;
    const iter = parseExpression(head.slice(inAt + 1));
    const inner = {...ctx, top: false, loop: true};
    const statements = () => this.statements(item.inline ? null : item.body, inner, item);
    const range = iter.kind === 'Call' && isName(iter.func, 'range') && !iter.keywords.length && !iter.opaque ? iter.args : null;
    if (range && range.length === 1 && this.repeatOk && /^count\d*$/.test(target) && !this.countUsed.has(target)) {
      let times = range[0];
      if (times.kind === 'Call' && isName(times.func, 'int') && times.args.length === 1 && !times.keywords.length) times = times.args[0];
      else if (isInteger(times) === null) times = null;
      if (times) return withBody({type: 'controls_repeat_ext', inputs: {TIMES: this.input(times, 'Number')}}, 'DO', statements());
    }
    const name = this.variable(target);
    this.blockVars.add(name);
    const field = {VAR: {id: varId(name)}};
    if (range && range.length >= 1 && range.length <= 3) {
      const ints = range.map(isInteger);
      if (ints.every(n => n !== null)) {
        const [a, b, s] = range.length === 1 ? [0, ints[0], 1] : [ints[0], ints[1], ints[2] ?? 1];
        let spec = null;
        if (s > 0 && a <= b - 1) spec = [a, b - 1, s];                 // Blockly writes range(a, to + 1, s)
        else if (s < 0 && a > b + 1) spec = [a, b + 1, -s];            // … and range(a, to - 1, -s) counting down
        if (spec) {
          const block = {type: 'controls_for', fields: field, inputs: {FROM: {shadow: math(spec[0])}, TO: {shadow: math(spec[1])}, BY: {shadow: math(spec[2])}}};
          return withBody(block, 'DO', statements());
        }
      }
    }
    // for x in a list (or in a range the count block cannot write the same way): the "for each" block
    return withBody({type: 'controls_forEach', fields: field, inputs: {LIST: this.input(iter, 'Array', {block: true})}}, 'DO', statements());
  }

  // A suite of items → list of blocks. Joins if / elif / else, finds the fill pattern, keeps decorators with their def.
  statements(items, ctx, owner = null) {
    if (items === null && owner?.inline) items = [{kind: 'stmt', line: {...owner.line, tokens: owner.inline, comments: []}, lines: [owner.line], body: null}];
    const out = [];
    for (let k = 0; k < (items || []).length; k++) {
      const item = items[k];
      const word = item.kind === 'stmt' && item.line.tokens[0]?.type === 'name' ? item.line.tokens[0].value : null;
      if (word === 'if' && item.header && !item.line.error) {
        const chain = [item];
        while (k + 1 < items.length && items[k + 1].kind === 'stmt' && items[k + 1].header && ['elif', 'else'].includes(items[k + 1].line.tokens[0]?.value)) {
          chain.push(items[++k]);
          if (chain.at(-1).line.tokens[0].value === 'else') break;
        }
        out.push(...[].concat(this.ifChain(chain, ctx)));
        continue;
      }
      if (word === 'for' || word === 'while') {
        // for … else / while … else: kept as typed
        if (k + 1 < items.length && items[k + 1].kind === 'stmt' && items[k + 1].line.tokens[0]?.value === 'else' && items[k + 1].header) {
          out.push(this.raw([...item.lines, ...items[++k].lines], 'loop else'));
          continue;
        }
      }
      if (['try', 'elif', 'else', 'except', 'finally'].includes(word)) {
        const lines = [...item.lines];
        if (word === 'try') while (k + 1 < items.length && ['except', 'else', 'finally'].includes(items[k + 1].line.tokens[0]?.value)) lines.push(...items[++k].lines);
        out.push(this.raw(lines, word));
        continue;
      }
      if (item.kind === 'stmt' && item.line.tokens[0]?.value === '@') {
        // a decorator stays with its function, both as typed
        const lines = [...item.lines];
        while (k + 1 < items.length && items[k + 1].kind === 'stmt' && items[k + 1].line.tokens[0]?.value === '@') lines.push(...items[++k].lines);
        if (k + 1 < items.length) lines.push(...items[++k].lines);
        out.push(this.raw(lines, 'decorator'));
        continue;
      }
      const fill = this.fillAt(items, k, ctx);
      if (fill) {out.push(...fill.blocks); k = fill.end; continue;}
      out.push(...[].concat(this.statement(item, ctx)));
    }
    return out;
  }
  ifChain(chain, ctx) {
    try {
      const block = {type: 'controls_if', inputs: {}};
      let n = 0, hasElse = false;
      for (const part of chain) {
        const word = part.line.tokens[0].value;
        if (part.line.comments.length) nope('comment on an if line');
        const bodyBlocks = this.statements(part.inline ? null : part.body, {...ctx, top: false}, part);
        if (word === 'else') {
          if (part.header.length !== 1) nope('else');
          hasElse = true;
          if (bodyBlocks.length) block.inputs.ELSE = {__body: bodyBlocks};
        } else {
          const test = parseExpression(part.header.slice(1));
          block.inputs[`IF${n}`] = this.input(test, 'Boolean', {block: true});
          if (bodyBlocks.length) block.inputs[`DO${n}`] = {__body: bodyBlocks};
          n++;
        }
      }
      if (n > 1 || hasElse) block.extraState = {...(n > 1 ? {elseIfCount: n - 1} : {}), ...(hasElse ? {hasElse: true} : {})};
      return block;
    } catch (error) {
      if (!(error instanceof Unconvertible)) throw error;
      return this.raw(chain.flatMap(part => part.lines), error.message);
    }
  }
  // turtle.fillcolor(c) + turtle.begin_fill() … turtle.end_fill() on one level: the "fill with" block
  fillAt(items, k, ctx) {
    const call = (item, name, arity) => {
      if (!item || item.kind !== 'stmt' || item.header || item.line.error || item.line.comments.length) return null;
      try {
        const node = parseExpression(item.line.tokens);
        return node.kind === 'Call' && !node.keywords.length && !node.opaque && this.turtleMethod(node.func) === name && node.args.length === arity ? node : null;
      } catch {return null;}
    };
    const colour = call(items[k], 'fillcolor', 1);
    if (!colour || !call(items[k + 1], 'begin_fill', 0)) return null;
    let end = -1;
    for (let j = k + 2; j < items.length; j++) {
      if (call(items[j], 'begin_fill', 0) || call(items[j], 'fillcolor', 1)) return null;
      if (call(items[j], 'end_fill', 0)) {end = j; break;}
    }
    if (end < 0) return null;
    const body = this.statements(items.slice(k + 2, end), ctx);
    return {blocks: [withBody({type: 'turtle_fill', inputs: {COLOUR: this.input(colour.args[0], ['String', 'Colour'])}}, 'DO', body)], end};
  }

  // ---- functions (top level)
  defBlock(item) {
    const head = item.header;
    // def name(a, b):
    if (head.length < 4 || head[1].type !== 'name' || !this.is(head[2], '(') || !this.is(head.at(-1), ')')) nope('def');
    const name = head[1].value;
    const params = splitTop(head.slice(3, -1), ',').filter(part => part.length).map(part => part.length === 1 && part[0].type === 'name' ? part[0].value : null);
    if (params.some(p => !p || !this.safeName(p) || this.defs.has(p))) nope('parameters');
    if (new Set(params).size !== params.length) nope('parameters');
    const def = this.defs.get(name);
    let items = item.inline ? [{kind: 'stmt', line: {...item.line, tokens: item.inline, comments: []}, lines: [item.line], body: null}] : item.body;
    let returnNode = null;
    if (def.returns) {
      const last = items.filter(it => it.kind !== 'comment').at(-1);
      returnNode = parseExpression(last.line.tokens.slice(1));
      items = items.filter(it => it !== last);
    }
    const ctx = {top: false, fn: {name, params: new Set(params)}, loop: false};
    const bodyBlocks = this.statements(items, ctx);
    const hasRaw = list => list.some(b => (b.type === 'py_raw' && !b.__note) || Object.values(b.inputs || {}).some(input => input.__body && hasRaw(input.__body)));
    const keepGlobals = list => {for (const b of list) {if (b.type === '__global') b.keep = true; for (const input of Object.values(b.inputs || {})) if (input.__body) keepGlobals(input.__body);}};
    if (hasRaw(bodyBlocks)) keepGlobals(bodyBlocks);
    const block = {type: def.returns ? 'procedures_defreturn' : 'procedures_defnoreturn', fields: {NAME: name}};
    if (params.length) block.extraState = {params: params.map(p => ({name: p, id: varId(p)}))};
    for (const p of params) this.blockVars.add(p);
    if (bodyBlocks.length) block.inputs = {STACK: {__body: bodyBlocks}};
    if (returnNode) block.inputs = {...(block.inputs || {}), RETURN: this.input(returnNode, null, {block: true})};
    return block;
  }
  is(token, value) {return token && token.type === 'op' && token.value === value;}
}

const isName = (node, id) => node?.kind === 'Name' && node.id === id;
const isAttr = (node, object, attr) => node?.kind === 'Attribute' && isName(node.value, object) && node.attr === attr;
const isStringy = node => node.kind === 'Str' || (node.kind === 'Call' && isName(node.func, 'str') && node.args.length === 1 && !node.keywords.length)
  || (node.kind === 'BinOp' && node.op === '+' && (isStringy(node.left) || isStringy(node.right)));
const lineOf = (text, offset) => text.slice(0, offset).split('\n').length;
function depthAt(tokens, token) {
  let depth = 0;
  for (const t of tokens) {
    if (t === token) return depth;
    if (t.type === 'op' && '([{'.includes(t.value)) depth++;
    if (t.type === 'op' && ')]}'.includes(t.value)) depth--;
  }
  return depth;
}
function splitTop(tokens, separator) {
  const parts = [[]];
  let depth = 0;
  for (const t of tokens) {
    if (t.type === 'op' && '([{'.includes(t.value)) depth++;
    if (t.type === 'op' && ')]}'.includes(t.value)) depth--;
    if (depth === 0 && t.type === 'op' && t.value === separator) {parts.push([]); continue;}
    parts.at(-1).push(t);
  }
  return parts;
}
function withBody(block, name, bodyBlocks) {
  if (bodyBlocks && bodyBlocks.length) block.inputs = {...(block.inputs || {}), [name]: {__body: bodyBlocks}};
  return block;
}
export function orderOf(node) {
  switch (node.kind) {
    case 'Num': return ORDER.ATOMIC;
    case 'Str': case 'Name': case 'List': case 'ListComp': return ORDER.ATOMIC;
    case 'Opaque': return node.order ?? ORDER.ATOMIC;
    case 'Attribute': case 'Subscript': return ORDER.MEMBER;
    case 'Call': return ORDER.FUNCTION_CALL;
    case 'Unary': return node.op === '~' ? ORDER.UNARY_SIGN : ORDER.UNARY_SIGN;
    case 'Not': return ORDER.LOGICAL_NOT;
    case 'Compare': return ORDER.RELATIONAL;
    case 'BoolOp': return node.op === 'and' ? ORDER.LOGICAL_AND : ORDER.LOGICAL_OR;
    case 'IfExp': return ORDER.CONDITIONAL;
    case 'BinOp': return {'**': ORDER.EXPONENTIATION, '*': ORDER.MULTIPLICATIVE, '/': ORDER.MULTIPLICATIVE, '//': ORDER.MULTIPLICATIVE, '%': ORDER.MULTIPLICATIVE, '@': ORDER.MULTIPLICATIVE,
      '+': ORDER.ADDITIVE, '-': ORDER.ADDITIVE, '<<': ORDER.BITWISE_SHIFT, '>>': ORDER.BITWISE_SHIFT, '&': ORDER.BITWISE_AND, '^': ORDER.BITWISE_XOR, '|': ORDER.BITWISE_OR}[node.op] ?? ORDER.NONE;
    default: return ORDER.NONE;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 6. The whole program

// Every identifier in the program (for the safety checks) and the logical line of each token.
function scanNames(tokens) {
  const all = [], lineOf = new Map();
  for (const L of tokens.logical) for (const t of L.tokens) {
    lineOf.set(t, L);
    if (t.type === 'name' && !KEYWORDS.has(t.value)) all.push(t);
  }
  return {all, lineOf};
}
// Blockly's own helper for the "ask" block (text_prompt_ext); the block writes it again, so it is left out.
const PROMPT_HELPER = 'def text_prompt(msg): try: return raw_input(msg) except NameError: return input(msg)';

export function pythonToBlocks(source, {reserved} = {}) {
  const tokens = tokenize(source);
  const top = buildSuites(tokens.logical);
  const conv = new Converter(tokens, {reserved});
  const {all, lineOf: lineOfToken} = scanNames(tokens);

  // Names that differ only in capitals are one variable in Blockly: their lines stay as typed.
  const spellings = new Map();
  for (const t of all) {const key = t.value.toLowerCase(); if (!spellings.has(key)) spellings.set(key, new Set()); spellings.get(key).add(t.value);}
  for (const set of spellings.values()) if (set.size > 1) for (const name of set) conv.unsafe.add(name);

  // `from turtle import *` stays as typed (text-only lines may need it); the turtle blocks work with it too.
  conv.bare = tokens.logical.some(L => L.width === 0 && L.tokens.map(t => t.value).join(' ') === 'from turtle import *');

  // The repeat block's loop name is count, count2 …: used only when no line uses such a name for anything else.
  conv.countUsed = new Set();
  for (const t of all) if (/^count\d*$/.test(t.value)) {
    const L = lineOfToken.get(t);
    if (!(L && L.tokens[0]?.value === 'for' && L.tokens[1] === t)) conv.countUsed.add(t.value);
  }
  conv.repeatOk = conv.countUsed.size === 0;

  // Lines that continue a multi-line string inside an indented part would get extra spaces from the block indents:
  // such a statement stays text-only as a whole, from its top-level line.
  const nestedString = item => (item.body || []).some(child => child.lines.some(l => {
    for (let n = l.first + 1; n <= l.last; n++) if (tokens.stringLines.has(n)) return true;
    return false;
  }) || nestedString(child));

  // Blockly's helper for the ask block: left out, the block writes it again.
  const helper = top.find(item => item.header && item.header[0]?.value === 'def' && item.header[1]?.value === 'text_prompt'
    && conv.rawText(item.lines).replace(/\s+/g, ' ').trim() === PROMPT_HELPER);
  // Functions (top level only): name, inputs and whether the last line gives back a value.
  top.forEach((item, k) => {
    const head = item.header;
    if (item === helper) return;
    if (!head || item.line.error || head[0]?.value !== 'def' || item.kind !== 'stmt') return;
    if (k > 0 && top[k - 1].kind === 'stmt' && top[k - 1].line.tokens[0]?.value === '@') return;
    const name = head[1]?.type === 'name' ? head[1].value : null;
    if (!name || !conv.safeName(name) || conv.defs.has(name) || nestedString(item)) return;
    if (all.some(t => t.value === name && isAssignedName(t, lineOfToken))) return;   // also a variable: Blockly would rename one
    const body = item.inline ? [] : item.body;
    const last = body.filter(it => it.kind !== 'comment').at(-1);
    const returns = Boolean(last && last.kind === 'stmt' && !last.header && !last.line.error && last.line.tokens[0]?.value === 'return' && last.line.tokens.length > 1 && !last.line.comments.length);
    const params = splitTop(head.slice(3, -1), ',').filter(part => part.length).map(part => part.length === 1 && part[0].type === 'name' ? part[0].value : null);
    if (params.some(p => !p)) return;
    // A local variable becomes global in the blocks: safe only when no other part of the program uses that name
    // and the function does not call itself.
    const inside = new Set(), assigned = new Set(), globals = new Set();
    for (const L of item.lines) for (const t of L.tokens) inside.add(t);
    const walk = list => {for (const it of list || []) {
      const first = it.line.tokens[0];
      if (first?.value === 'global') for (const t of it.line.tokens.slice(1)) if (t.type === 'name') globals.add(t.value);
      const eq = it.line.tokens.findIndex(t => t.type === 'op' && /^(?:=|\+=|-=|\*=|\/=|%=|\/\/=|\*\*=)$/.test(t.value) && depthAt(it.line.tokens, t) === 0);
      if (eq === 1 && first.type === 'name') assigned.add(first.value);
      if (first?.value === 'for' && it.line.tokens[1]?.type === 'name') assigned.add(it.line.tokens[1].value);
      walk(it.body);
    }};
    walk(item.inline ? [{line: {tokens: item.inline}, body: null}] : body);
    const locals = [...assigned].filter(n => !globals.has(n) && !params.includes(n));
    const elsewhere = n => all.some(t => t.value === n && !inside.has(t));
    const recursive = [...inside].some(t => t.value === name && t !== head[1]);
    if (locals.some(elsewhere) || (recursive && locals.length)) return;
    conv.defs.set(name, {params, returns, item});
  });
  // A function that still cannot become a block (its header, its return value …) stays as typed – and calls to it
  // too, so try them all until none drops out.
  for (let again = true; again;) {
    again = false;
    for (const [name, def] of [...conv.defs]) {
      try {conv.defBlock(def.item);}
      catch (error) {if (!(error instanceof Unconvertible)) throw error; conv.defs.delete(name); again = true;}
    }
  }
  conv.raws = 0; conv.dropped = []; conv.blockVars = new Set();
  const helperDrop = helper ? {line: helper.line.first + 1, why: 'text_prompt helper'} : null;
  if (helperDrop) conv.dropped.push(helperDrop);

  const functions = [];
  const mainItems = top.map(item => {
    if (item === helper) return null;
    const name = item.header && item.header[0]?.value === 'def' && item.header[1]?.value;
    if (name && conv.defs.get(name)?.item === item) {
      const block = conv.defBlock(item);
      if (item.line.comments.length) {
        // a note on the def line goes first in the function
        const note = conv.note(item.line, item.line.comments.at(-1).text);
        const stack = block.inputs?.STACK?.__body || [];
        block.inputs = {...(block.inputs || {}), STACK: {__body: [note, ...stack]}};
      }
      functions.push(block);
      return null;
    }
    if (nestedString(item)) return {kind: 'raw', line: item.line, lines: item.lines, why: 'multi-line text'};
    return item;
  }).filter(Boolean);
  const main = conv.statements(mainItems, {top: true, fn: null, loop: false});
  if (helper) {
    // text that calls text_prompt() itself still needs the helper when no ask block writes it
    const uses = {prompt: false, text: false};
    const look = block => {
      if (!block || typeof block !== 'object') return;
      if (block.type === 'text_prompt_ext') uses.prompt = true;
      if ((block.type === 'py_raw' || block.type === 'py_raw_value') && /\btext_prompt\s*\(/.test(block.extraState.code)) uses.text = true;
      for (const value of Object.values(block)) if (value && typeof value === 'object') Array.isArray(value) ? value.forEach(look) : look(value);
    };
    [...main, ...functions].forEach(look);
    if (uses.text && !uses.prompt) {conv.dropped = conv.dropped.filter(drop => drop !== helperDrop); main.unshift(conv.raw(helper.lines, 'helper'));}
  }

  // `global` lines: left out when every name is a block variable (the function block writes them again), else kept.
  const finishList = list => {
    const blocks = list.flatMap(finishBlock);
    for (let k = blocks.length - 2; k >= 0; k--) blocks[k].next = {block: blocks[k + 1]};
    return blocks;
  };
  const finishBlock = block => {
    if (block.type === '__global') {
      if (!block.keep && block.names.every(name => conv.blockVars.has(name))) {conv.dropped.push({line: block.__source[0].line + 1, why: 'global'}); return [];}
      return [{type: 'py_raw', extraState: {code: 'global ' + block.names.join(', ')}}];
    }
    for (const [name, input] of Object.entries(block.inputs || {})) {
      if (!input.__body) continue;
      const chain = finishList(input.__body);
      if (chain.length) block.inputs[name] = {block: chain[0]}; else delete block.inputs[name];
    }
    if (block.inputs && !Object.keys(block.inputs).length) delete block.inputs;
    delete block.__why; delete block.__note;
    return [block];
  };
  const stacks = [];
  const mainChain = finishList(main);
  if (mainChain.length) stacks.push(mainChain[0]);
  for (const fn of functions) stacks.push(finishList([fn])[0]);
  const state = program(...stacks);
  return {state, ...summarise(tokens, conv, state)};
}

function isAssignedName(token, lineOfToken) {
  const L = lineOfToken.get(token);
  if (!L) return false;
  const k = L.tokens.indexOf(token);
  const next = L.tokens[k + 1];
  if (k === 0 && next && next.type === 'op' && /^(?:=|\+=|-=|\*=|\/=|%=|\/\/=|\*\*=)$/.test(next.value)) return true;
  if (k === 1 && L.tokens[0].value === 'for') return true;
  return false;
}

function summarise(tokens, conv, state) {
  const rawLines = new Set(), noteLines = new Set();
  const walk = block => {
    if (!block) return;
    if (block.type === 'py_raw') {
      const code = block.extraState.code;
      const isNote = code.split('\n').every(line => /^\s*#/.test(line) || !line.trim());
      for (const line of code.split('\n')) if (line.trim()) (isNote ? noteLines : rawLines).add(line.trim());
    }
    for (const input of Object.values(block.inputs || {})) {walk(input.block); walk(input.shadow);}
    if (block.next) walk(block.next.block);
  };
  for (const block of state.blocks.blocks) walk(block);
  let rawValues = 0;
  const count = block => {
    if (!block) return;
    if (block.type === 'py_raw_value') rawValues++;
    for (const input of Object.values(block.inputs || {})) {count(input.block); count(input.shadow);}
    if (block.next) count(block.next.block);
  };
  for (const block of state.blocks.blocks) count(block);
  const codeLines = tokens.physical.filter(line => line.trim() && !/^\s*#/.test(line)).length;
  const textLines = tokens.physical.filter(line => line.trim() && rawLines.has(line.trim())).length;
  return {lines: codeLines, textLines, blockLines: Math.max(0, codeLines - textLines - conv.dropped.length), notes: noteLines.size, rawValues, rawBlocks: conv.raws, dropped: conv.dropped};
}

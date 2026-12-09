"""DUET Jugnu step recorder (Build 21, Python Blocks 2.0).

While a program runs for the step debugger, every line of the student's own program that is about to run is
recorded, with the values of its variables written short, into the same list as the turtle's drawing steps.  The page
then walks through that record one step at a time: forwards, backwards or to a chosen line.  Nothing waits inside the
worker, so a step never freezes the page, and a program that runs too many steps is stopped at the step limit.

Events added to the turtle's list (the last value of every event is the program line, as for drawing events):
    ['L', -1, depth, function, globals_changed, locals, line]   about to run this line
    ['R', -1, depth, function, value, line]                     a function gives back a value
    ['E', -1, globals_changed, 0]                               the program has finished (or stopped)
A value is [short_text, kind, length]: kind n number, s text, b True/False, l list, t tuple, d dict, z None, o other.
globals_changed holds only the names whose value changed since the last step (null: the name is gone).
"""

import ast as _ast
import sys as _sys
import types as _types

LIMIT = 2000
MAX_NAMES = 30
_SKIP = (_types.ModuleType, _types.FunctionType, _types.BuiltinFunctionType, _types.MethodType, type)
_state = {'program': 'my_drawing.py', 'events': None, 'steps': 0, 'limit': LIMIT, 'last': {}, 'globals': None,
          'limited': False, 'spans': None, 'positions': {}}


class StepLimit(BaseException):
    """Stops a program at the step limit (a BaseException, so `except Exception:` in the program cannot hide it)."""


def _short(value, depth=0):
    kind = type(value)
    try:
        if value is None:
            return ['None', 'z', 0]
        if kind is bool:
            return [repr(value), 'b', 0]
        if kind is int:
            text = repr(value)
            return [text if len(text) <= 15 else text[:6] + '…' + text[-6:], 'n', 0]
        if kind is float:
            if value != value or value in (float('inf'), float('-inf')):
                return [repr(value), 'n', 0]
            text = repr(round(value, 4)) if abs(value) < 1e12 else '%.4g' % value
            return [text, 'n', 0]
        if kind is str:
            return [repr(value if len(value) <= 24 else value[:22] + '…'), 's', len(value)]
        if kind in (list, tuple):
            opening, closing, code = ('[', ']', 'l') if kind is list else ('(', ')', 't')
            if depth > 0:
                return [opening + '…' + closing, code, len(value)]
            shown = [_short(item, 1)[0] for item in value[:6]]
            more = ', …' if len(value) > 6 else ''
            return [opening + ', '.join(shown) + more + closing, code, len(value)]
        if kind is dict:
            if depth > 0:
                return ['{…}', 'd', len(value)]
            pairs = ['%s: %s' % (_short(k, 1)[0], _short(v, 1)[0]) for k, v in list(value.items())[:4]]
            return ['{' + ', '.join(pairs) + (', …' if len(value) > 4 else '') + '}', 'd', len(value)]
        if kind.__module__ == 'turtle' or kind.__name__ in ('Turtle', '_Screen'):
            return ['<' + kind.__name__ + '>', 'o', 0]
        return ['<' + kind.__name__ + '>', 'o', 0]
    except Exception:
        return ['?', 'o', 0]


def _names(space):
    out = {}
    for name, value in list(space.items()):
        if name.startswith('_') or isinstance(value, _SKIP):
            continue
        out[name] = _short(value)
        if len(out) >= MAX_NAMES:
            break
    return out


def _depth(frame):
    depth = 0
    while frame is not None:
        if frame.f_code.co_filename == _state['program']:
            depth += 1
        frame = frame.f_back
    return depth


def _changed(now):
    last = _state['last']
    delta = {name: value for name, value in now.items() if last.get(name) != value}
    for name in last:
        if name not in now:
            delta[name] = None
    _state['last'] = now
    return delta


def _real(frame):
    """True when the instruction about to run comes from the student's own text.  The runtime that runs the program
    adds a few instructions of its own (reported on line 1); their source positions match no part of the program."""
    spans = _state['spans']
    if spans is None:
        return True
    code = frame.f_code
    positions = _state['positions'].get(code)
    if positions is None:
        positions = list(code.co_positions())
        _state['positions'][code] = positions
    k = frame.f_lasti // 2
    if k < 0 or k >= len(positions) or positions[k][0] is None:
        return True
    return tuple(positions[k]) in spans


def _step(frame):
    if not _real(frame):
        return
    _state['steps'] += 1
    if _state['steps'] > _state['limit']:
        _state['limited'] = True
        _sys.settrace(None)
        raise StepLimit('Stopped after %d steps.' % _state['limit'])
    if _state['globals'] is None:
        _state['globals'] = frame.f_globals
    function = frame.f_code.co_name
    inside = function != '<module>'
    delta = _changed(_names(frame.f_globals))
    local = _names(frame.f_locals) if inside else None
    _state['events'].append(['L', -1, _depth(frame), function if inside else '', delta, local, frame.f_lineno])


def _local(frame, event, arg):
    if _state['limited']:
        return None
    if event == 'line':
        _step(frame)
    elif event == 'return' and frame.f_code.co_name != '<module>' and frame.f_code.co_name[:1] != '<':
        _state['events'].append(['R', -1, _depth(frame), frame.f_code.co_name, _short(arg), frame.f_lineno])
    return _local


def _tracer(frame, event, arg):
    if frame.f_code.co_filename != _state['program'] or _state['limited']:
        return None
    return _local


def _spans(source):
    try:
        tree = _ast.parse(source)
    except (SyntaxError, ValueError):
        return None
    spans = set()
    for node in _ast.walk(tree):
        if getattr(node, 'end_col_offset', None) is not None and getattr(node, 'lineno', None) is not None:
            spans.add((node.lineno, node.end_lineno, node.col_offset, node.end_col_offset))
    return spans


def start(events, program, limit=LIMIT, source=None):
    """Called by the worker just before the student's program runs."""
    _state.update({'program': program, 'events': events, 'steps': 0, 'limit': max(10, min(int(limit), 20000)),
                   'last': {}, 'globals': None, 'limited': False, 'spans': _spans(source) if source else None,
                   'positions': {}})
    _sys.settrace(_tracer)


def stop():
    """Called by the worker after the program ends (or stops).  Returns True when the step limit stopped it."""
    _sys.settrace(None)
    space = _state['globals']
    delta = _changed(_names(space)) if space is not None else {}
    if _state['events'] is not None:
        _state['events'].append(['E', -1, delta, 0])
    limited = _state['limited']
    _state.update({'events': None, 'globals': None, 'last': {}, 'spans': None, 'positions': {}})
    return limited

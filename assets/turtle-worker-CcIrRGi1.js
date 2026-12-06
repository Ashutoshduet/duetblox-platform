(function(){"use strict";function h(e="/"){if(typeof e!="string"||!/^\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]*$/.test(e))throw new Error("DUETBLOX_BASE_PATH must be an absolute directory path such as / or /duetblox/.");if(e.split("/").some(n=>n==="."||n===".."))throw new Error("DUETBLOX_BASE_PATH cannot contain path traversal.");return e.endsWith("/")?e:`${e}/`}function b(e="",n="/duetblox/"){const o=h(n);if(typeof e!="string"||/^[A-Za-z][A-Za-z0-9+.-]*:/.test(e)||e.startsWith("//")||/[\\\u0000-\u0020]/.test(e))throw new Error("App resources must use a same-origin path.");const a=e.search(/[?#]/),l=a<0?e:e.slice(0,a),r=a<0?"":e.slice(a);for(const f of l.split("/")){let t;try{t=decodeURIComponent(f)}catch{throw new Error("App resource path is not valid URL encoding.")}if(t==="."||t===".."||/[\\/\u0000-\u001f]/.test(t))throw new Error("App resource path cannot leave its deployment directory.")}return l===o.slice(0,-1)||!l||l==="/"?o+r:l.startsWith(o)?l+r:o+l.replace(/^\//,"")+r}var y=`"""DUETBlox turtle: an original, browser-friendly version of the classic Python
turtle drawing commands.

Programs written for the standard \`\`turtle\`\` module run unchanged for the
common commands (movement, pen, colour, fill, circle, dot, write, screen
colour, speed and queries such as position() and heading()); see
REVIEW-BUILD3.md for the list and what is not supported.  Instead of opening a Tk window, every
drawing step is recorded together with the line of the student's program that
caused it.  DUETBlox then animates the steps on a canvas, highlights the running
line, and compares the finished picture with an activity's target.

Coordinates follow standard turtle mode: (0, 0) is the centre, x grows to the
right, y grows upwards and heading 0 points east.  Angles are in degrees.
"""

import math as _math
import re as _re
import sys as _sys

__all__ = ['Turtle', 'Pen', 'RawTurtle', 'Screen', 'TurtleGraphicsError', 'Terminator', 'Vec2D']

_PROGRAM = 'my_drawing.py'
LIMIT = 60000
_events = []
_turtles = []
_state = {'colormode': 1.0, 'default': None, 'screen': None, 'warned': set()}


class TurtleGraphicsError(Exception):
    """Raised for a wrong turtle argument, like the standard module."""


class Terminator(Exception):
    """Kept for compatibility with programs that catch it."""


class Vec2D(tuple):
    """A small 2-D vector, returned by position()."""

    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))

    def __add__(self, other):
        return Vec2D(self[0] + other[0], self[1] + other[1])

    def __sub__(self, other):
        return Vec2D(self[0] - other[0], self[1] - other[1])

    def __mul__(self, other):
        if isinstance(other, Vec2D):
            return self[0] * other[0] + self[1] * other[1]
        return Vec2D(self[0] * other, self[1] * other)

    __rmul__ = __mul__

    def __neg__(self):
        return Vec2D(-self[0], -self[1])

    def __abs__(self):
        return _math.hypot(self[0], self[1])

    def __repr__(self):
        return '(%.2f,%.2f)' % self


# CSS colour names cover the Tk names students normally use ("dark green" works
# because spaces are ignored).
_NAMES = dict(item.split(':') for item in (
    'aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc '
    'bisque:ffe4c4 black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a '
    'burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 chocolate:d2691e coral:ff7f50 '
    'cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b darkcyan:008b8b '
    'darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b '
    'darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 '
    'darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f '
    'darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff '
    'dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 '
    'forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 '
    'goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 honeydew:f0fff0 '
    'hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa '
    'lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 '
    'lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 '
    'lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa '
    'lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 '
    'limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa '
    'mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 '
    'mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 '
    'midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead '
    'navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 '
    'orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 '
    'papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 '
    'purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 '
    'saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d '
    'silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa '
    'springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 '
    'turquoise:40e0d0 violet:ee82ee wheat:f5deb3 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 '
    'yellowgreen:9acd32 saffron:ff9933 indiagreen:138808'
).split())
_HEX = _re.compile(r'#(?:[0-9a-f]{3}|[0-9a-f]{6})')
_SPEEDS = {'fastest': 0, 'fast': 10, 'normal': 6, 'slow': 3, 'slowest': 1}


def _line():
    frame = _sys._getframe(1)
    while frame is not None:
        if frame.f_code.co_filename == _PROGRAM:
            return frame.f_lineno
        frame = frame.f_back
    return 0


def _emit(*event):
    if len(_events) >= LIMIT and event[0] != 'O':
        raise TurtleGraphicsError(
            'Your drawing has more than %d steps. Use fewer repeats or smaller loops.' % LIMIT)
    _events.append(list(event) + [_line()])


def _number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        try:
            value = float(value)
        except (TypeError, ValueError):
            raise TurtleGraphicsError('%s must be a number, not %r' % (name, value)) from None
    if value != value or value in (float('inf'), float('-inf')):
        raise TurtleGraphicsError('%s must be a finite number' % name)
    return value


def _colour(args):
    """Return (#rrggbb, value to report back) for a colour argument."""
    if len(args) == 1:
        spec = args[0]
    elif len(args) == 3:
        spec = tuple(args)
    else:
        raise TurtleGraphicsError('bad color arguments: %r' % (args,))
    if isinstance(spec, str):
        key = spec.strip().lower().replace(' ', '').replace('_', '')
        if key in _NAMES:
            return '#' + _NAMES[key], spec
        if _HEX.fullmatch(key):
            if len(key) == 4:
                key = '#' + ''.join(ch * 2 for ch in key[1:])
            return key, spec
        raise TurtleGraphicsError('bad color string: %s' % spec)
    if isinstance(spec, (tuple, list)) and len(spec) == 3:
        mode = _state['colormode']
        parts = []
        for part in spec:
            part = _number(part, 'colour part')
            if not 0 <= part <= mode:
                raise TurtleGraphicsError('bad color sequence: %r (use 0 to %s)' % (tuple(spec), mode))
            parts.append(int(round(part * 255 / mode)))
        return '#%02x%02x%02x' % tuple(parts), tuple(spec)
    raise TurtleGraphicsError('bad color arguments: %r' % (spec,))


def _warn(key, text):
    if key not in _state['warned']:
        _state['warned'].add(key)
        _emit('O', 1, 'Note: ' + text + '\\n')


class Turtle:
    """One drawing turtle.  Most programs use the module functions instead."""

    def __init__(self, shape='classic', undobuffersize=None, visible=True):
        self._id = len(_turtles)
        _turtles.append(self)
        self._x = 0.0
        self._y = 0.0
        self._heading = 0.0
        self._down = True
        self._pen = ('#000000', 'black')
        self._fill = ('#000000', 'black')
        self._width = 1
        self._speed = 3
        self._visible = bool(visible)
        self._filling = False
        self._shape = shape
        _emit('N', self._id, 1 if self._visible else 0)

    # ---- movement -------------------------------------------------------
    def _move(self, x, y):
        self._x, self._y = float(x), float(y)
        _emit('M', self._id, round(self._x, 3), round(self._y, 3))

    def _turn(self, angle, quick=0):
        angle = _number(angle, 'angle')
        self._heading = (self._heading + angle) % 360.0
        _emit('T', self._id, round(angle, 4), quick)

    def forward(self, distance):
        distance = _number(distance, 'distance')
        rad = _math.radians(self._heading)
        self._move(self._x + distance * _math.cos(rad), self._y + distance * _math.sin(rad))

    def back(self, distance):
        self.forward(-_number(distance, 'distance'))

    def left(self, angle):
        self._turn(angle)

    def right(self, angle):
        self._turn(-_number(angle, 'angle'))

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._move(_number(x, 'x'), _number(y, 'y'))

    def setx(self, x):
        self._move(_number(x, 'x'), self._y)

    def sety(self, y):
        self._move(self._x, _number(y, 'y'))

    def setheading(self, to_angle):
        target = _number(to_angle, 'heading') % 360.0
        delta = (target - self._heading + 180.0) % 360.0 - 180.0
        self._turn(delta)

    def home(self):
        self._move(0.0, 0.0)
        self.setheading(0)

    def circle(self, radius, extent=None, steps=None):
        radius = _number(radius, 'radius')
        extent = 360.0 if extent is None else _number(extent, 'extent')
        if steps is None:
            fraction = abs(extent) / 360.0
            steps = 1 + int(min(11 + abs(radius) / 6.0, 59.0) * fraction)
        steps = max(1, int(steps))
        angle = extent / steps
        half = angle / 2.0
        length = 2.0 * radius * _math.sin(_math.radians(half))
        if radius < 0:
            length, angle, half = -length, -angle, -half
        self._turn(half, 1)
        for _ in range(steps):
            self.forward(length)
            self._turn(angle, 1)
        self._turn(-half, 1)

    # ---- pen --------------------------------------------------------------
    def penup(self):
        self._down = False
        _emit('P', self._id, 0)

    def pendown(self):
        self._down = True
        _emit('P', self._id, 1)

    def isdown(self):
        return self._down

    def pensize(self, width=None):
        if width is None:
            return self._width
        width = _number(width, 'pen width')
        if width < 0:
            raise TurtleGraphicsError('pen width cannot be negative')
        self._width = width
        _emit('W', self._id, width)

    def pencolor(self, *args):
        if not args:
            return self._pen[1]
        self._pen = _colour(args)
        _emit('C', self._id, self._pen[0])

    def fillcolor(self, *args):
        if not args:
            return self._fill[1]
        self._fill = _colour(args)
        _emit('F', self._id, self._fill[0])

    def color(self, *args):
        if not args:
            return self._pen[1], self._fill[1]
        if len(args) == 2 and not all(isinstance(a, (int, float)) for a in args):
            self.pencolor(args[0])
            self.fillcolor(args[1])
        else:
            self.pencolor(*args)
            self.fillcolor(*args)

    def begin_fill(self):
        self._filling = True
        _emit('BF', self._id)

    def end_fill(self):
        if self._filling:
            self._filling = False
            _emit('EF', self._id)

    def filling(self):
        return self._filling

    def dot(self, size=None, *color):
        if size is not None and not isinstance(size, (int, float)):
            color = (size,) + color
            size = None
        size = max(self._width + 4, self._width * 2) if size is None else _number(size, 'dot size')
        hexcolour = _colour(color)[0] if color else self._pen[0]
        _emit('D', self._id, round(self._x, 3), round(self._y, 3), size, hexcolour)

    def write(self, arg, move=False, align='left', font=('Arial', 8, 'normal')):
        text = str(arg)[:500]
        align = align if align in ('left', 'center', 'right') else 'left'
        size = 8
        style = 'normal'
        if isinstance(font, (tuple, list)) and len(font) >= 2:
            size = max(4, min(120, int(_number(font[1], 'font size'))))
            if len(font) >= 3 and isinstance(font[2], str):
                style = font[2]
        _emit('X', self._id, round(self._x, 3), round(self._y, 3), text, align, size, style, self._pen[0])
        if move:
            self._move(self._x + len(text) * size * 0.6, self._y)

    def clear(self):
        _emit('CL', self._id)

    def reset(self):
        _emit('CL', self._id)
        self._down = False
        self.home()
        self._down = True
        self._pen = ('#000000', 'black')
        self._fill = ('#000000', 'black')
        self._width = 1
        _emit('P', self._id, 1)
        _emit('C', self._id, '#000000')
        _emit('F', self._id, '#000000')
        _emit('W', self._id, 1)

    # ---- state ------------------------------------------------------------
    def speed(self, speed=None):
        if speed is None:
            return self._speed
        if isinstance(speed, str):
            if speed not in _SPEEDS:
                raise TurtleGraphicsError('speed must be 0-10 or one of %s' % ', '.join(_SPEEDS))
            speed = _SPEEDS[speed]
        speed = _number(speed, 'speed')
        speed = int(round(speed)) if 0.5 <= speed <= 10.5 else 0
        self._speed = speed
        _emit('S', self._id, speed)

    def hideturtle(self):
        self._visible = False
        _emit('V', self._id, 0)

    def showturtle(self):
        self._visible = True
        _emit('V', self._id, 1)

    def isvisible(self):
        return self._visible

    def position(self):
        return Vec2D(self._x, self._y)

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        return self._heading

    def towards(self, x, y=None):
        if y is None:
            x, y = x
        return _math.degrees(_math.atan2(_number(y, 'y') - self._y, _number(x, 'x') - self._x)) % 360.0

    def distance(self, x, y=None):
        if y is None:
            x, y = x
        return _math.hypot(_number(x, 'x') - self._x, _number(y, 'y') - self._y)

    def shape(self, name=None):
        if name is None:
            return self._shape
        self._shape = str(name)

    def shapesize(self, *args, **kwargs):
        return None

    def stamp(self):
        _warn('stamp', 'stamp() is not drawn in DUETBlox yet.')
        return 0

    def getscreen(self):
        return Screen()

    def onclick(self, *args, **kwargs):
        _warn('events', 'clicks and keys are not available in DUETBlox drawings.')

    onrelease = ondrag = onclick
    fd = forward
    bk = backward = back
    lt = left
    rt = right
    setpos = setposition = goto
    seth = setheading
    pu = up = penup
    pd = down = pendown
    width = pensize
    ht = hideturtle
    st = showturtle
    pos = position


Pen = RawTurtle = Turtle


class _Screen:
    def bgcolor(self, *args):
        if not args:
            return _state.get('bg', 'white')
        _state['bg'] = args[0] if len(args) == 1 else tuple(args)
        _emit('BG', -1, _colour(args)[0])

    def colormode(self, mode=None):
        if mode is None:
            return _state['colormode']
        if mode not in (1, 1.0, 255):
            raise TurtleGraphicsError('colormode must be 1.0 or 255')
        _state['colormode'] = 255 if mode == 255 else 1.0

    def tracer(self, n=None, delay=None):
        if n is not None:
            _emit('TR', -1, 1 if n else 0)

    def update(self):
        _emit('UP', -1)

    def setup(self, *args, **kwargs):
        return None

    def title(self, *args, **kwargs):
        return None

    def screensize(self, *args, **kwargs):
        return (600, 600)

    def window_width(self):
        return 600

    def window_height(self):
        return 600

    def delay(self, *args, **kwargs):
        return 0

    def clear(self):
        for turtle in _turtles:
            turtle.clear()
        self.bgcolor('white')

    def turtles(self):
        return list(_turtles)

    def reset(self):
        for turtle in _turtles:
            turtle.reset()

    def textinput(self, title, prompt):
        try:
            return input(str(prompt) + ' ')
        except EOFError:
            return None

    def numinput(self, title, prompt, default=None, minval=None, maxval=None):
        text = self.textinput(title, prompt)
        if text is None:
            return default
        try:
            return float(text)
        except ValueError:
            return default

    def mainloop(self):
        return None

    done = exitonclick = bye = mainloop

    def onclick(self, *args, **kwargs):
        _warn('events', 'clicks and keys are not available in DUETBlox drawings.')

    onscreenclick = onkey = onkeypress = onkeyrelease = ontimer = listen = onclick

    def getcanvas(self):
        raise TurtleGraphicsError('The DUETBlox canvas cannot be changed directly.')


def Screen():
    if _state['screen'] is None:
        _state['screen'] = _Screen()
    return _state['screen']


def getturtle():
    if _state['default'] is None:
        _state['default'] = Turtle()
    return _state['default']


getpen = getturtle


def _module_function(name):
    def function(*args, **kwargs):
        return getattr(getturtle(), name)(*args, **kwargs)
    function.__name__ = name
    function.__qualname__ = name
    return function


def _screen_function(name):
    def function(*args, **kwargs):
        return getattr(Screen(), name)(*args, **kwargs)
    function.__name__ = name
    function.__qualname__ = name
    return function


_TURTLE_FUNCTIONS = (
    'forward fd back bk backward left lt right rt goto setpos setposition setx sety setheading seth '
    'home circle penup pu up pendown pd down isdown pensize width pencolor fillcolor color begin_fill '
    'end_fill filling dot write clear reset speed hideturtle ht showturtle st isvisible position pos '
    'xcor ycor heading towards distance shape shapesize stamp onclick onrelease ondrag').split()
_SCREEN_FUNCTIONS = (
    'bgcolor colormode tracer update setup title screensize window_width window_height delay '
    'textinput numinput mainloop done exitonclick bye onscreenclick onkey onkeypress onkeyrelease '
    'ontimer listen turtles').split()
_SCREEN_ALIASES = {'clearscreen': 'clear', 'resetscreen': 'reset'}
for _name in _TURTLE_FUNCTIONS:
    globals()[_name] = _module_function(_name)
for _name in _SCREEN_FUNCTIONS:
    if _name not in globals():
        globals()[_name] = _screen_function(_name)
for _name, _method in _SCREEN_ALIASES.items():
    globals()[_name] = _screen_function(_method)
__all__ += _TURTLE_FUNCTIONS + _SCREEN_FUNCTIONS + list(_SCREEN_ALIASES) + ['getturtle', 'getpen']
del _name, _method


def _sleep(seconds):
    """time.sleep() becomes a pause in the animation instead of blocking."""
    seconds = max(0.0, min(5.0, _number(seconds, 'seconds')))
    _emit('Z', -1, seconds)


OUTPUT_LIMIT = 64000


class _Console:
    """Records print() text with its line so output appears in step with drawing."""

    def __init__(self):
        self._used = 0

    def write(self, text):
        text = str(text)
        room = OUTPUT_LIMIT - self._used
        if text and room > 0:
            part = text[:room]
            self._used += len(part)
            _emit('O', 0, part)
            if len(part) < len(text):
                _emit('O', 1, '\\nNote: output stopped at %d characters. Print less text.\\n' % OUTPUT_LIMIT)
        return len(text)

    def flush(self):
        return None

    def isatty(self):
        return False


def _begin(program_name):
    """Called by DUETBlox before each run.  Resets all turtle state."""
    global _PROGRAM
    _PROGRAM = program_name
    _events.clear()
    _turtles.clear()
    _state.update({'colormode': 1.0, 'default': None, 'screen': None, 'warned': set()})
    _state.pop('bg', None)
    _sys.stdout = _Console()
    import time
    time.sleep = _sleep


def _finish():
    """Return the recorded drawing steps as JSON text."""
    import json
    _sys.stdout = _sys.__stdout__
    return json.dumps(_events, separators=(',', ':'))
`;const p="my_drawing.py";function w(e){var f,t;const n=String(e||"").split(`
`);let o=null;for(const s of n){const i=/File "my_drawing\.py", line (\d+)/.exec(s);i&&(o=Number(i[1]))}const a=[...n].reverse().find(s=>s.trim()&&!/^\s/.test(s)&&!/^Traceback/.test(s))||"Python stopped with an error.",l=((t=(f=/^([A-Za-z_][\w.]*?)(?::|$)/.exec(a))==null?void 0:f[1])==null?void 0:t.split(".").pop())||"Error",r=[];for(let s=0;s<n.length;s++)/File "my_drawing\.py"/.test(n[s])&&(r.push(n[s].trim()),n[s+1]&&/^\s{4,}\S/.test(n[s+1])&&r.push(n[s+1].trim()));return{line:o,kind:l,message:a.replace(/^turtle\./,"").slice(0,600),detail:r.join(`
`).slice(0,2e3)}}function k(e,n=globalThis){const o=async()=>e(),a=(t,s,i)=>{try{Object.defineProperty(t,s,{value:i,writable:!1,configurable:!1})}catch{}},l=function(){e()},r={fetch:o,XMLHttpRequest:l,WebSocket:l,EventSource:l,Worker:l,SharedWorker:l,importScripts:e,WebTransport:l};for(const[t,s]of Object.entries(r)){a(n,t,s);for(let i=Object.getPrototypeOf(n);i&&i!==Object.prototype;i=Object.getPrototypeOf(i))Object.prototype.hasOwnProperty.call(i,t)&&a(i,t,s)}const f=n.navigator;if(f)for(let t=f;t&&t!==Object.prototype;t=Object.getPrototypeOf(t))Object.prototype.hasOwnProperty.call(t,"sendBeacon")&&a(t,"sendBeacon",()=>!1)}const c=new URL(b("/python/runtime/"),self.location.origin).href,x=self.fetch.bind(self);self.fetch=(e,n)=>new URL(typeof e=="string"?e:e instanceof URL?e.href:e.url,self.location.href).href.startsWith(c)?x(e,n):Promise.reject(new Error("Network access is disabled in Python Blocks."));let u=null,_=null;async function N(){return u||(_||(_=(async()=>{const{loadPyodide:e}=await import(c+"pyodide.mjs"),n=await e({indexURL:c,jsglobals:Object.freeze({})});return n.FS.mkdirTree("/duetblox"),n.FS.writeFile("/duetblox/turtle.py",y),n.runPython(`import sys
sys.path.insert(0, "/duetblox")
sys.dont_write_bytecode = True`),k(()=>{throw new Error("Network access is disabled in Python Blocks.")}),u=n,n})()),_)}self.onmessage=async({data:e})=>{var l;const{id:n,type:o}=e||{},a=(r,f={})=>self.postMessage({id:n,type:r,...f});try{const r=await N();if(o==="load"){a("ready");return}if(o!=="run")return;const f=String(e.code||"");if(f.length>2e5)throw new Error("Programs are limited to 200,000 characters.");const t=String(e.input||"").replace(/\r\n?/g,`
`).split(`
`);t.at(-1)===""&&t.pop();let s=0;r.setStdin({stdin:()=>s<t.length?t[s++]:null,isatty:!1});const i=Number.isInteger(e.seed)?e.seed:null;r.runPython(`import sys, random
sys.modules.pop('turtle', None)
import turtle as _duet_turtle
_duet_turtle._begin(${JSON.stringify(p)})
${i===null?"random.seed()":`random.seed(${i})`}`);const m=r.toPy({__name__:"__main__"}),E=performance.now();let g=null;try{const d=await r.runPythonAsync(f,{globals:m,filename:p});(l=d==null?void 0:d.destroy)==null||l.call(d)}catch(d){g=w((d==null?void 0:d.message)||String(d))}finally{m.destroy()}const T=r.runPython("_duet_turtle._finish()");a("result",{events:JSON.parse(T),error:g,elapsed:Math.round(performance.now()-E)})}catch(r){a("failed",{message:String((r==null?void 0:r.message)||r)})}}})();

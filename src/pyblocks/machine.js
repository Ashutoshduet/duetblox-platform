// Interprets the drawing steps recorded by src/pyblocks/turtle.py.
// The same interpreter feeds the animated canvas, PNG export, the faint target
// guide and the automatic checker, so all of them agree about the picture.
//
// Event format: [kind, turtleId, ...values, line].  Kinds:
//   N new turtle (visible)   M move to x,y           T turn by angle (quick)
//   P pen down 0/1           C pen colour            F fill colour
//   W pen width              BF/EF begin/end fill     D dot x,y,size,colour
//   X write x,y,text,align,size,style,colour         CL clear turtle drawing
//   S speed                  V visible 0/1            BG background colour
//   TR tracer on/off         UP update                Z pause seconds
//   O printed text (turtleId 0 = output, 1 = note)
//   L / R / E  the step debugger's record (Build 21, debugtrace.py): a line about to run, a value given back, the end

export const WORLD = 300;
const fresh = id => ({id, x: 0, y: 0, heading: 0, down: true, pen: '#000000', fill: '#000000', width: 1, speed: 3, visible: true, filling: null});

export class TurtleMachine {
  constructor() {
    this.turtles = new Map();
    this.items = [];
    this.background = '#ffffff';
    this.output = [];
    this.tracer = true;
  }

  turtle(id) {
    if (!this.turtles.has(id)) this.turtles.set(id, fresh(id));
    return this.turtles.get(id);
  }

  // Applies one event and returns what changed, for animation.
  apply(event) {
    const [kind, id] = event, line = event[event.length - 1];
    if (kind === 'O') {this.output.push({stream: id === 1 ? 'note' : 'out', text: event[2], line}); return {kind: 'output', line, text: event[2], note: id === 1};}
    if (kind === 'BG') {this.background = event[2]; return {kind: 'background', line};}
    if (kind === 'TR') {this.tracer = Boolean(event[2]); return {kind: 'state', line};}
    if (kind === 'UP') return {kind: 'state', line};
    if (kind === 'Z') return {kind: 'pause', seconds: event[2], line};
    if (kind === 'L' || kind === 'R' || kind === 'E') return {kind: 'step', line: kind === 'E' ? null : line};
    const t = this.turtle(id);
    switch (kind) {
      case 'N': t.visible = Boolean(event[2]); return {kind: 'state', line, turtle: t};
      case 'M': {
        const from = {x: t.x, y: t.y};
        t.x = event[2]; t.y = event[3];
        if (t.filling) t.filling.points.push([t.x, t.y]);
        let item = null;
        if (t.down && (from.x !== t.x || from.y !== t.y)) {
          item = {k: 'line', t: id, x1: from.x, y1: from.y, x2: t.x, y2: t.y, c: t.pen, w: t.width, line};
          this.items.push(item);
        } else if (t.down && t.width > 0) {
          // A zero-length move still leaves a round mark, as in Tk.
        }
        return {kind: 'move', line, turtle: t, from, to: {x: t.x, y: t.y}, item};
      }
      case 'T': {
        const from = t.heading;
        t.heading = ((t.heading + event[2]) % 360 + 360) % 360;
        return {kind: 'turn', line, turtle: t, from, delta: event[2], quick: Boolean(event[3])};
      }
      case 'P': t.down = Boolean(event[2]); return {kind: 'state', line, turtle: t};
      case 'C': t.pen = event[2]; return {kind: 'state', line, turtle: t};
      case 'F': t.fill = event[2]; return {kind: 'state', line, turtle: t};
      case 'W': t.width = event[2]; return {kind: 'state', line, turtle: t};
      case 'S': t.speed = event[2]; return {kind: 'state', line, turtle: t};
      case 'V': t.visible = Boolean(event[2]); return {kind: 'state', line, turtle: t};
      case 'BF': t.filling = {start: this.items.length, points: [[t.x, t.y]]}; return {kind: 'state', line, turtle: t};
      case 'EF': {
        const filling = t.filling;
        t.filling = null;
        if (!filling || filling.points.length < 3) return {kind: 'state', line, turtle: t};
        const item = {k: 'fill', t: id, pts: filling.points, c: t.fill, line};
        this.items.splice(filling.start, 0, item);
        // Other turtles' open fills keep their own insertion points.
        for (const other of this.turtles.values()) if (other.filling && other.filling.start >= filling.start) other.filling.start++;
        return {kind: 'fill', line, turtle: t, item, from: filling.start};
      }
      case 'D': {
        const item = {k: 'dot', t: id, x: event[2], y: event[3], s: event[4], c: event[5], line};
        this.items.push(item);
        return {kind: 'draw', line, turtle: t, item};
      }
      case 'X': {
        const item = {k: 'text', t: id, x: event[2], y: event[3], text: event[4], align: event[5], size: event[6], style: event[7], c: event[8], line};
        this.items.push(item);
        return {kind: 'draw', line, turtle: t, item};
      }
      case 'CL': {
        // Other turtles with an open begin_fill() keep their place: their start
        // index moves back by the number of this turtle's items removed before it.
        const removedBefore = start => this.items.slice(0, start).filter(item => item.t === id).length;
        for (const other of this.turtles.values()) if (other !== t && other.filling) other.filling.start -= removedBefore(other.filling.start);
        this.items = this.items.filter(item => item.t !== id);
        if (t.filling) t.filling.start = this.items.length;
        return {kind: 'clear', line, turtle: t};
      }
      default: return {kind: 'state', line};
    }
  }
}

export function finalPicture(events) {
  const machine = new TurtleMachine();
  for (const event of events || []) machine.apply(event);
  return machine;
}

// ---------------------------------------------------------------------------
// Canvas drawing (browser).  `view` maps world units to canvas pixels.
export function makeView(width, height, world = WORLD) {
  const scale = Math.min(width, height) / (2 * world);
  return {scale, x: x => width / 2 + x * scale, y: y => height / 2 - y * scale, width, height};
}

export function drawItem(ctx, item, view) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (item.k === 'line') {
    ctx.strokeStyle = item.c;
    // Thin pens stay visible on small screens and classroom panels.
    ctx.lineWidth = Math.max(item.w * view.scale, 1.6);
    ctx.beginPath();
    ctx.moveTo(view.x(item.x1), view.y(item.y1));
    ctx.lineTo(view.x(item.x2), view.y(item.y2));
    ctx.stroke();
  } else if (item.k === 'fill') {
    ctx.fillStyle = item.c;
    ctx.beginPath();
    item.pts.forEach(([x, y], i) => i ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y)));
    ctx.closePath();
    ctx.fill('nonzero');
  } else if (item.k === 'dot') {
    ctx.fillStyle = item.c;
    ctx.beginPath();
    ctx.arc(view.x(item.x), view.y(item.y), Math.max(item.s / 2, 0.5) * view.scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.k === 'text') {
    ctx.fillStyle = item.c;
    const weight = /bold/.test(item.style) ? '700 ' : '', italic = /italic/.test(item.style) ? 'italic ' : '';
    ctx.font = `${italic}${weight}${Math.max(4, item.size * 1.33 * view.scale)}px 'DM Sans', 'Noto Sans Devanagari', Arial, sans-serif`;
    ctx.textAlign = item.align === 'center' ? 'center' : item.align === 'right' ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(item.text, view.x(item.x), view.y(item.y));
  }
}

export function drawPicture(ctx, machine, view, {background = true} = {}) {
  if (background) {
    ctx.fillStyle = machine.background;
    ctx.fillRect(0, 0, view.width, view.height);
  }
  for (const item of machine.items) drawItem(ctx, item, view);
}

// A small original turtle sprite: shell, head and four legs, pointing along heading.
export function drawTurtleSprite(ctx, turtle, view, colour = '#0f9a76') {
  if (!turtle.visible) return;
  const s = Math.max(7, 10 * Math.min(1.6, view.scale * 1.6));
  ctx.save();
  ctx.translate(view.x(turtle.x), view.y(turtle.y));
  ctx.rotate(-turtle.heading * Math.PI / 180);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = '#7ccf9f';
  for (const [lx, ly] of [[0.55, 0.75], [0.55, -0.75], [-0.6, 0.7], [-0.6, -0.7]]) {
    ctx.beginPath(); ctx.ellipse(lx * s, ly * s, 0.32 * s, 0.22 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(1.15 * s, 0, 0.36 * s, 0.3 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, s * 0.12);
  ctx.beginPath(); ctx.ellipse(0, 0, 0.9 * s, 0.72 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffffff99';
  ctx.lineWidth = Math.max(1, s * 0.08);
  ctx.beginPath(); ctx.moveTo(-0.45 * s, 0); ctx.lineTo(0.45 * s, 0); ctx.moveTo(0, -0.45 * s); ctx.lineTo(0, 0.45 * s); ctx.stroke();
  ctx.fillStyle = turtle.pen;
  ctx.beginPath(); ctx.arc(0, 0, 0.18 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

import React, {forwardRef, useCallback, useEffect, useImperativeHandle, useRef} from 'react';
import {TurtleMachine, finalPicture, makeView, drawItem, drawPicture, drawTurtleSprite, WORLD} from './machine.js';
import {zoomOf} from '../fit-zoom.js';

// Slider 1–10 multiplies the turtle's own speed; 10 draws instantly.
export const SPEED_FACTORS = [0.3, 0.45, 0.65, 0.85, 1.1, 1.5, 2.2, 3.4, 6, Infinity];
const moveRate = speed => 60 + speed * 90;   // world units per second
const turnRate = speed => 220 + speed * 90;  // degrees per second

function setupCanvas(canvas, size, dpr) {
  const pixels = Math.max(1, Math.round(size * dpr));
  if (canvas.width !== pixels) {canvas.width = pixels; canvas.height = pixels;}
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return ctx;
}

function drawGrid(ctx, view) {
  ctx.save();
  ctx.lineWidth = 1;
  for (let value = -WORLD; value <= WORLD; value += 50) {
    ctx.strokeStyle = value === 0 ? 'rgba(20,80,60,0.28)' : 'rgba(20,80,60,0.09)';
    ctx.beginPath(); ctx.moveTo(view.x(value), view.y(-WORLD)); ctx.lineTo(view.x(value), view.y(WORLD)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(view.x(-WORLD), view.y(value)); ctx.lineTo(view.x(WORLD), view.y(value)); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,80,60,0.45)';
  ctx.font = `${Math.max(9, 11 * view.scale)}px 'DM Sans', sans-serif`;
  for (const value of [-200, -100, 100, 200]) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(String(value), view.x(value), view.y(0) + 3);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(value), view.x(0) + 4, view.y(value));
  }
  ctx.restore();
}

const TurtleStage = forwardRef(function TurtleStage({targetEvents, showTarget, showGrid, diff, speed, label}, ref) {
  const wrap = useRef(null), layers = useRef({});
  const state = useRef({machine: new TurtleMachine(), view: null, size: 0, dpr: 1, anim: null, display: new Map()});
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const ctx = name => layers.current[name]?.getContext('2d');
  const scaled = (name, draw) => {
    const context = ctx(name), {dpr, view} = state.current;
    if (!context || !view) return;
    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(context, view);
    context.restore();
  };
  const clearLayer = name => {const context = ctx(name); if (context) context.clearRect(0, 0, context.canvas.width, context.canvas.height);};

  const paintBackground = useCallback(() => {
    scaled('bg', (context, view) => {
      context.fillStyle = state.current.machine.background || '#ffffff';
      context.fillRect(0, 0, view.width, view.height);
      if (showGrid) drawGrid(context, view);
    });
  }, [showGrid]);
  const paintDrawing = () => {clearLayer('draw'); scaled('draw', (context, view) => drawPicture(context, state.current.machine, view, {background: false}));};
  const paintTarget = useCallback(() => {
    clearLayer('target');
    if (!showTarget || !targetEvents) return;
    const picture = finalPicture(targetEvents);
    scaled('target', (context, view) => {
      if (picture.background && picture.background !== '#ffffff') {context.globalAlpha = 0.16; context.fillStyle = picture.background; context.fillRect(0, 0, view.width, view.height);}
      context.globalAlpha = 0.27;
      for (const item of picture.items) drawItem(context, item, view);
    });
  }, [showTarget, targetEvents]);
  const paintSprites = () => {
    clearLayer('sprite');
    scaled('sprite', (context, view) => {
      for (const turtle of state.current.machine.turtles.values()) drawTurtleSprite(context, {...turtle, ...(state.current.display.get(turtle.id) || {})}, view);
      if (!state.current.machine.turtles.size) drawTurtleSprite(context, {x: 0, y: 0, heading: 0, visible: true, pen: '#000000'}, view);
    });
  };
  const paintDiff = useCallback(() => {
    clearLayer('diff');
    if (!diff) return;
    scaled('diff', (context, view) => {
      const size = Math.max(2.5, 4 * view.scale);
      for (const [points, colour] of [[diff.missing, 'rgba(220,38,38,0.75)'], [diff.extra, 'rgba(234,128,24,0.8)']]) {
        context.fillStyle = colour;
        for (const [x, y] of points || []) context.fillRect(view.x(x - diff.shift.x) - size / 2, view.y(y - diff.shift.y) - size / 2, size, size);
      }
    });
  }, [diff]);

  const resize = useCallback(() => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    // Build 28: on a zoomed classroom panel the box is measured on screen; the canvas is sized in the page's own pixels and
    // drawn with the zoom added to its sharpness
    const zoom = zoomOf(wrap.current);
    const size = Math.max(120, Math.floor(Math.min(box.width, box.height || box.width) / zoom));
    const dpr = Math.min((window.devicePixelRatio || 1) * zoom, 4);
    if (size === state.current.size && dpr === state.current.dpr) return;
    state.current.size = size; state.current.dpr = dpr;
    state.current.view = makeView(size, size);
    for (const canvas of Object.values(layers.current)) setupCanvas(canvas, size, dpr);
    paintBackground(); paintTarget(); paintDrawing(); paintDiff(); paintSprites();
  }, [paintBackground, paintTarget, paintDiff]);

  useEffect(() => {
    resize();
    const observer = new ResizeObserver(() => resize());
    if (wrap.current) observer.observe(wrap.current);
    return () => observer.disconnect();
  }, [resize]);
  useEffect(() => {paintBackground();}, [paintBackground]);
  useEffect(() => {paintTarget();}, [paintTarget]);
  useEffect(() => {paintDiff();}, [paintDiff]);
  useEffect(() => () => {if (state.current.anim) {cancelAnimationFrame(state.current.anim.frame); state.current.anim.resolve({stopped: true});}}, []);

  const stop = () => {
    const anim = state.current.anim;
    if (!anim) return;
    cancelAnimationFrame(anim.frame);
    state.current.anim = null;
    state.current.display.clear();
    paintSprites();
    anim.resolve({stopped: true});
  };

  // Plays recorded steps.  Resolves {completed:true} or {stopped:true}.
  const play = (events, {onLine = () => {}, onOutput = () => {}} = {}) => {
    stop();
    const s = state.current;
    s.machine = new TurtleMachine();
    s.display.clear();
    clearLayer('draw'); clearLayer('diff');
    paintBackground(); paintSprites();
    return new Promise(resolve => {
      const anim = {events, index: 0, current: null, resolve, last: performance.now(), line: null, frame: 0, instant: false};
      s.anim = anim;
      const drawNow = item => scaled('draw', (context, view) => drawItem(context, item, view));
      const begin = op => {
        const factor = anim.instant ? Infinity : SPEED_FACTORS[(speedRef.current || 6) - 1] ?? 1;
        const turtleSpeed = op.turtle?.speed ?? 3;
        const instant = !Number.isFinite(factor) || turtleSpeed === 0 || !s.machine.tracer;
        if (op.kind === 'move') {
          const distance = Math.hypot(op.to.x - op.from.x, op.to.y - op.from.y);
          if (instant || distance < 0.01) {if (op.item) drawNow(op.item); return null;}
          return {op, t: 0, duration: distance / (moveRate(turtleSpeed) * factor), drawn: {...op.from}};
        }
        if (op.kind === 'turn') {
          if (instant || op.quick || Math.abs(op.delta) < 0.01) return null;
          return {op, t: 0, duration: Math.abs(op.delta) / (turnRate(turtleSpeed) * factor)};
        }
        if (op.kind === 'pause') return instant ? null : {op, t: 0, duration: op.seconds};
        if (op.kind === 'fill') {
          scaled('draw', (context, view) => {
            drawItem(context, op.item, view);
            // Lines drawn while filling stay on top of the fill, as in Python.
            for (let i = op.from + 1; i < s.machine.items.length; i++) drawItem(context, s.machine.items[i], view);
          });
        } else if (op.kind === 'draw') drawNow(op.item);
        else if (op.kind === 'clear') paintDrawing();
        else if (op.kind === 'background') paintBackground();
        else if (op.kind === 'output') onOutput(op);
        return null;
      };
      const advance = (current, amount) => {
        current.t = Math.min(current.duration, current.t + amount);
        const fraction = current.duration ? current.t / current.duration : 1, {op} = current;
        if (op.kind === 'move') {
          const point = {x: op.from.x + (op.to.x - op.from.x) * fraction, y: op.from.y + (op.to.y - op.from.y) * fraction};
          if (op.item) drawNow({...op.item, x1: current.drawn.x, y1: current.drawn.y, x2: point.x, y2: point.y});
          current.drawn = point;
          s.display.set(op.turtle.id, fraction < 1 ? point : {});
        } else if (op.kind === 'turn') {
          s.display.set(op.turtle.id, fraction < 1 ? {heading: op.from + op.delta * fraction} : {});
        }
      };
      const tick = now => {
        if (s.anim !== anim) return;
        let budget = Math.min(0.06, (now - anim.last) / 1000);
        anim.last = now;
        const started = performance.now();
        if ((speedRef.current || 6) >= 10) anim.instant = true;
        let steps = 0;
        while (true) {
          if (!anim.current) {
            if (anim.index >= anim.events.length) {
              s.display.clear(); paintSprites(); s.anim = null;
              if (anim.line !== null) onLine(null);
              resolve({completed: true});
              return;
            }
            const op = s.machine.apply(anim.events[anim.index++]);
            if (op.line && op.line !== anim.line) anim.line = op.line;
            anim.current = begin(op);
            steps++;
            // Keep the page responsive while drawing thousands of steps instantly.
            if (steps % 500 === 0 && performance.now() - started > 12) break;
            continue;
          }
          const remaining = anim.current.duration - anim.current.t;
          const used = Math.min(budget, remaining);
          advance(anim.current, used);
          budget -= used;
          if (anim.current.t >= anim.current.duration) anim.current = null;
          if (budget <= 0) break;
        }
        onLine(anim.line);
        paintSprites();
        anim.frame = requestAnimationFrame(tick);
      };
      anim.frame = requestAnimationFrame(tick);
    });
  };

  useImperativeHandle(ref, () => ({
    play,
    stop,
    finish() {if (state.current.anim) state.current.anim.instant = true;},
    reset() {stop(); state.current.machine = new TurtleMachine(); clearLayer('draw'); clearLayer('diff'); paintBackground(); paintSprites();},
    // Build 21 (step debugger): the picture as it is after the first `upto` recorded events, drawn at once
    show(events, upto) {
      stop();
      const machine = new TurtleMachine(), end = Math.min(upto, events?.length || 0);
      for (let i = 0; i < end; i++) machine.apply(events[i]);
      state.current.machine = machine;
      state.current.display.clear();
      clearLayer('diff');
      paintBackground(); paintDrawing(); paintSprites();
      return machine;
    },
    picture: () => state.current.machine,
    async exportPng() {
      const size = 1200, canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const context = canvas.getContext('2d');
      drawPicture(context, state.current.machine, makeView(size, size));
      return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not make the picture.')), 'image/png'));
    }
  }));

  return <div className="pyb-stage-canvas" ref={wrap} role="img" aria-label={label}>
    {['bg', 'target', 'draw', 'diff', 'sprite'].map(name => <canvas key={name} data-layer={name} ref={node => {if (node) layers.current[name] = node;}}/>)}
  </div>;
});

export default TurtleStage;

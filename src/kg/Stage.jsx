import React, {useId, useMemo} from 'react';
import {ACTORS, AVATARS, ITEMS, MARKS, ROCKS, ICONS, SOUND_COLORS, background, artURL, zuniPose} from './art.js';
import {COLORS} from './engine.js';
import {t} from './i18n.js';
import {getLang} from '../i18n/lang.js';

const SIZE = {'-2': .6, '-1': .8, 0: 1, 1: 1.25, 2: 1.5};
const flower = (cx, cy, color, r = 30) => <g className="kg-paint" key={`${cx},${cy}`}>
  {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx={cx} cy={cy - r * .55} rx={r * .32} ry={r * .5} fill={color} transform={`rotate(${a} ${cx} ${cy})`}/>)}
  <circle cx={cx} cy={cy} r={r * .3} fill="#fff8e1"/><circle cx={cx} cy={cy} r={r * .14} fill={color}/>
</g>;

function Sticker({kind, x, y, color = '#f06595'}) {
  return <g className="kg-bubble" transform={`translate(${x} ${y})`}>
    <path d="M-30 -62h60q10 0 10 10v34q0 10-10 10H8l-8 10-8-10h-22q-10 0-10-10v-34q0-10 10-10Z" fill="#fff" stroke="#3d2c4e" strokeWidth="3"/>
    <circle cx="0" cy="-35" r="20" fill={color}/>
    <image href={artURL(ICONS[kind])} x="-17" y="-52" width="34" height="34"/>
  </g>;
}

/** The picture stage: a grid of squares with the lesson's place, things and characters. */
function Stage({lesson, view, mini = false, onTapActor, onTapCell, tappable = [], className = ''}) {
  const {cols, rows, bg} = lesson.scene, W = cols * 100, H = rows * 100;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // ids inside the picture are made unique per stage (the goal picture and the stage show the same place)
  const bgMarkup = useMemo(() => background(bg, W, H, uid), [bg, W, H, uid]);
  const marks = lesson.scene.marks || [], rocks = lesson.scene.rocks || [];
  const clip = 'kgc' + uid;
  // pointer → square, through the SVG's own transform (the picture is centred inside its box)
  const cellOf = (e) => {
    const el = e.currentTarget, m = el.getScreenCTM?.();
    if (!m) { const r = el.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * cols), Math.floor((e.clientY - r.top) / r.height * rows)]; }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [Math.floor(p.x / 100), Math.floor(p.y / 100)];
  };
  return <svg className={`kg-stage ${mini ? 'kg-stage-mini' : ''} ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
    role="img" aria-label={t(getLang(), mini ? 'a_goalPicture' : 'a_stage')} data-kg-stage={mini ? 'goal' : 'main'} data-fx={view.fx}
    onPointerDown={!mini && onTapCell ? (e) => { const [x, y] = cellOf(e); onTapCell(x, y, e); } : undefined}>
    <defs><clipPath id={clip}><rect width={W} height={H} rx={mini ? 18 : 26}/></clipPath></defs>
    <g clipPath={`url(#${clip})`}>
    <g dangerouslySetInnerHTML={{__html: bgMarkup}}/>
    {Array.from({length: cols * rows}, (_, i) => <rect key={i} className="kg-cell" x={(i % cols) * 100 + 5} y={Math.floor(i / cols) * 100 + 5} width="90" height="90" rx="16"/>)}
    {marks.filter((m) => m.kind === 'outline').map((m, i) => <rect key={'o' + i} className="kg-outline" x={m.x * 100 + 50} y={m.y * 100 + 50} width={(m.w - 1) * 100} height={(m.h - 1) * 100} rx="6"/>)}
    {marks.filter((m) => m.kind === 'dots').map((m, i) => <circle key={'d' + i} className="kg-dots" cx={m.x * 100 + 50} cy={m.y * 100 + 50} r="34" stroke={COLORS[m.color]}/>)}
    {Object.entries(view.paint).map(([cell, c]) => { const [x, y] = cell.split(',').map(Number); return flower(x * 100 + 50, y * 100 + 50, COLORS[c] || c); })}
    {marks.filter((m) => !['outline', 'dots'].includes(m.kind)).map((m, i) => {
      const art = m.kind === 'sprout' && view.bloom ? MARKS.bloom : MARKS[m.kind];
      return <image key={'m' + i} className={`kg-mark kg-mark-${m.kind}`} href={artURL(art)} x={m.x * 100 + 8} y={m.y * 100 + 6} width="84" height="84"/>;
    })}
    </g>
    {rocks.map((r, i) => <image key={'r' + i} href={artURL(ROCKS[r.kind] || ROCKS.rock)} x={r.x * 100 + 6} y={r.y * 100 + 8} width="88" height="88"/>)}
    {view.items.map((it) => <g key={'i' + it.i} className={`kg-item ${it.taken ? 'kg-taken' : ''} ${it.lit ? 'kg-lit' : ''}`} data-kg-item={it.kind}>
      <image href={artURL(it.kind === 'diya' && it.lit ? ITEMS.diyaLit : ITEMS[it.kind])} x={it.x * 100 + 16} y={it.y * 100 + 14} width="68" height="68"/>
    </g>)}
    {view.taps.map((t) => <g key={'t' + t.i} className={`kg-balloon ${t.popped ? 'kg-popped' : ''}`} data-kg-balloon={`${t.x},${t.y}`}>
      <image href={artURL(ITEMS.balloon)} x={t.x * 100 + 6} y={t.y * 100 + 2} width="88" height="96" style={{filter: `hue-rotate(${(t.i * 110) % 360}deg)`}}/>
    </g>)}
    {view.actors.map((a) => {
      const art = a.art === 'zuni' ? zuniPose(a.pose) : ACTORS[a.art] || AVATARS[a.art]; // (Build 18: the story maker's animal friends)
      const canTap = tappable.includes(a.id);
      return <g key={a.id} className={`kg-actor ${canTap ? 'kg-tappable' : ''}`} data-kg-actor={a.id} style={{transform: `translate(${a.x * 100}px, ${a.y * 100}px)`}}
        onPointerDown={!mini && onTapActor ? (e) => { e.stopPropagation(); onTapActor(a.id, e); } : undefined}>
        {canTap && <circle className="kg-tap-ring" cx="50" cy="52" r="46"/>}
        <g key={a.animKey} className={`kg-anim kg-anim-${a.anim || 'none'} ${a.visible ? '' : 'kg-hidden'}`}>
          <g className="kg-size" style={{transform: `scale(${SIZE[a.size] || 1})`}}>
            <g className={`kg-spin`} style={{transform: `rotate(${a.spin * 360}deg)`}}>
              <image href={artURL(art)} x="0" y="0" width="100" height="100" style={a.flip ? {transform: 'scaleX(-1)', transformOrigin: '50px 50px'} : undefined}/>
            </g>
          </g>
        </g>
        {a.say && a.visible && <Sticker kind={a.say} x={50} y={4}/>}
        {a.note && a.anim === 'sound' && <g key={'n' + a.animKey} className="kg-note"><circle cx="82" cy="14" r="17" fill={SOUND_COLORS[a.note] || '#7048e8'}/><image href={artURL(ICONS[a.note])} x="67" y="-1" width="30" height="30"/></g>}
        {a.anim === 'wait' && <image key={'w' + a.animKey} className="kg-wait" href={artURL(ICONS.wait.replace('stroke="#fff"', 'stroke="#7048e8"'))} x="64" y="-6" width="34" height="34"/>}
        {a.anim === 'fizzle' && <circle key={'f' + a.animKey} className="kg-puff" cx="50" cy="70" r="20"/>}
        {a.anim === 'bonk' && <g key={'b' + a.animKey} className="kg-bonk"><path d="M78 10l8-8M86 22h10M66 4V-6" stroke="#f59f00" strokeWidth="5" strokeLinecap="round"/></g>}
      </g>;
    })}
    {view.splash && (() => { const a = view.actors.find((x) => x.id === view.splash.actor); return a && <circle key={'s' + view.splash.k} className="kg-splash" cx={a.x * 100 + 50} cy={a.y * 100 + 50} r="40" fill={COLORS[view.splash.color]}/>; })()}
    {view.envelope && (() => { const a = view.actors.find((x) => x.id === view.envelope.from); return a && <g key={'e' + view.envelope.k} className="kg-envelope" style={{transform: `translate(${a.x * 100 + 26}px, ${a.y * 100 - 10}px)`}}><rect width="48" height="34" rx="5" fill="#fff" stroke={view.envelope.color === 'orange' ? '#f08c00' : view.envelope.color === 'blue' ? '#1c7ed6' : '#2b8a3e'} strokeWidth="4"/><path d="M3 4l21 16 21-16" fill="none" stroke={view.envelope.color === 'orange' ? '#f08c00' : view.envelope.color === 'blue' ? '#1c7ed6' : '#2b8a3e'} strokeWidth="4"/></g>; })()}
    {view.burst && (() => { const a = view.actors.find((x) => x.id === view.burst.b) || view.actors.find((x) => x.id === view.burst.a); return a && <g key={'u' + view.burst.k} className="kg-burst" transform={`translate(${a.x * 100 + 50} ${a.y * 100 + 40})`}><path d="m0-34 8 20 22-6-14 18 14 18-22-6-8 20-8-20-22 6 14-18-14-18 22 6Z" fill="#ffd43b" stroke="#f08c00" strokeWidth="3"/></g>; })()}
    {view.tapAt && (() => { const a = view.tapAt.actor ? view.actors.find((x) => x.id === view.tapAt.actor) : null; const [x, y] = a ? [a.x, a.y] : view.tapAt.cell || [0, 0]; return <g key={'p' + view.tapAt.k} className="kg-tapfx" transform={`translate(${x * 100 + 50} ${y * 100 + 50})`}><circle r="30" fill="none" stroke="#fff" strokeWidth="6"/>{mini && <image href={artURL(ICONS.tap.replace(/stroke="#fff"/, 'stroke="#3d2c4e"'))} x="-6" y="-4" width="52" height="52"/>}</g>; })()}
  </svg>;
}
export default React.memo(Stage);

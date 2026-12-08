import React, {useState} from 'react';
import {usePageSize} from './ParentCard.jsx';
import {ITEMS, MARKS, ROCKS, ICONS, artURL, zuniPose} from './art.js';
import {t, htmlLang} from './i18n.js';

// "Be the robot" (Build 18): a printable floor mat, start and goal tiles and picture cards, our own design – the cards
// carry the same pictures and colours as the screen blocks, so a child knows them from the lessons. A4 or A3.
const BLUE = '#2f80ed', CONTROL = '#f5a524', LOOK = '#8b5cf6', SOUND = '#e64980';
const ic = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const STEP = ic('<path d="M22 52q-6-2-5-10t6-10q5 0 5 8t-6 12Z" fill="#fff"/><path d="M42 34q-6-2-5-10t6-10q5 0 5 8t-6 12Z" fill="#fff"/><path d="M20 58h6M40 40h6"/>');
const TURN_L = ic('<path d="M44 54V30q0-12-12-12H16" stroke-width="7"/><path d="M26 6 14 18l12 12" stroke-width="7"/>');
const TURN_R = ic('<path d="M20 54V30q0-12 12-12h16" stroke-width="7"/><path d="M38 6l12 12-12 12" stroke-width="7"/>');
const END = ic('<path d="M18 12h18q10 0 10 10v20q0 10-10 10H18" stroke-width="7"/><path d="M30 24l8 8-8 8" stroke-width="5"/>');
const SUN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#f59f00" stroke-width="4" stroke-linecap="round">' + Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${32 + 18 * Math.cos(a)} ${32 + 18 * Math.sin(a)}L${32 + 27 * Math.cos(a)} ${32 + 27 * Math.sin(a)}"/>`; }).join('') + '</g><circle cx="32" cy="32" r="13" fill="#ffd43b" stroke="#f59f00" stroke-width="3"/></svg>';

// [kind, colour, picture, dots]
const CARDS = [
  ['up', BLUE, ICONS.up], ['up', BLUE, ICONS.up], ['down', BLUE, ICONS.down], ['down', BLUE, ICONS.down],
  ['left', BLUE, ICONS.left], ['left', BLUE, ICONS.left], ['right', BLUE, ICONS.right], ['right', BLUE, ICONS.right],
  ['step', BLUE, STEP], ['step', BLUE, STEP], ['step', BLUE, STEP], ['turnL', BLUE, TURN_L], ['turnL', BLUE, TURN_L], ['turnR', BLUE, TURN_R], ['turnR', BLUE, TURN_R],
  ['repeat', CONTROL, ICONS.repeat, 2], ['repeat', CONTROL, ICONS.repeat, 3], ['repeat', CONTROL, ICONS.repeat, 4], ['end', CONTROL, END], ['end', CONTROL, END],
  ['hop', LOOK, ICONS.hop], ['spin', LOOK, ICONS.spin], ['clap', SOUND, ICONS.clap], ['wait', CONTROL, ICONS.wait],
];
// [kind, picture, background]
const TILES = [
  ['start', zuniPose('hello'), '#d3f9d8'], ['start', zuniPose('hello'), '#d3f9d8'], ['tree', MARKS.tree, '#fff7ea'], ['house', MARKS.house, '#fff7ea'],
  ['school', MARKS.school, '#fff7ea'], ['well', MARKS.well, '#fff7ea'], ['kite', MARKS.kite, '#e7f5ff'], ['ball', MARKS.ball, '#fff7ea'],
  ['mango', ITEMS.mango, '#fff7ea'], ['diya', ITEMS.diyaLit, '#fff3bf'], ['rock', ROCKS.rock, '#f1f3f5'], ['bush', ROCKS.bush, '#f1f3f5'],
];
const LAYOUT = {A4: {mat: [2, 3], tile: [2, 3], card: [3, 4]}, A3: {mat: [3, 4], tile: [3, 4], card: [4, 6]}};
const chunk = (list, n) => Array.from({length: Math.ceil(list.length / n)}, (_, i) => list.slice(i * n, i * n + n));

function Card({card: [kind, color, pic, dots]}) {
  return <span className="kg-mcard" data-kg-mcard={kind} style={{'--mc': color}}><span className="kg-mcard-face"><span dangerouslySetInnerHTML={{__html: pic}}/>
    {dots && <span className="kg-mcard-dots">{Array.from({length: dots}, (_, i) => <i key={i}/>)}</span>}</span></span>;
}

export default function FloorMat({lang}) {
  const [paper, setPaper] = useState('A4');
  usePageSize(paper);
  const L = LAYOUT[paper], perTile = L.tile[0] * L.tile[1], perCard = L.card[0] * L.card[1];
  const guide = [['g_need', 'g_needText'], ['g_setup', 'g_setupText'], ['g_game1', 'g_game1Text'], ['g_game2', 'g_game2Text'], ['g_game3', 'g_game3Text'], ['g_game4', 'g_game4Text'], ['g_safe', 'g_safeText'], ['g_screen', 'g_screenText']];
  return <div className="kg-adult-section" data-kg-mat-tab>
    <p className="kg-muted">{t(lang, 'matIntro')}</p>
    <div className="kg-chips" role="group" aria-label={t(lang, 'paper')}>{['A4', 'A3'].map((p) => <button key={p} className={`kg-chip ${paper === p ? 'on' : ''}`} aria-pressed={paper === p} data-kg-paper={p} onClick={() => setPaper(p)}>{p}</button>)}
      <button className="kg-btn" data-kg-matprint onClick={() => window.print()}>{t(lang, 'print')}</button></div>
    <p className="kg-muted">{t(lang, 'matHowMany')}</p>
    <div className="kg-print-preview"><div className={`kg-print-area kg-mat-${paper}`} data-kg-mat={paper} lang={htmlLang(lang)}>
      <section className="kg-sheet kg-mat-page kg-mat-guide">
        <div className="kg-sheet-head"><b>{t(lang, 'matGuide')}</b><span>{t(lang, 'courseShort')}</span></div>
        {guide.map(([h, p]) => <div key={h} className="kg-mat-g"><h4>{t(lang, h)}</h4><p>{t(lang, p)}</p></div>)}
        <div className="kg-mat-example" aria-hidden="true">{[CARDS[0], CARDS[0], CARDS[6]].map((c, i) => <Card key={i} card={c}/>)}<span className="kg-mat-eq">→</span>
          <span className="kg-mtile kg-mtile-sm" style={{'--tb': '#fff7ea'}}><img alt="" src={artURL(MARKS.kite)}/></span></div>
      </section>
      <section className="kg-sheet kg-mat-page" data-kg-matsheet>
        <div className="kg-mat-top"><span dangerouslySetInnerHTML={{__html: SUN}}/><b>{t(lang, 'matSheet')}</b><span dangerouslySetInnerHTML={{__html: SUN}}/></div>
        <div className="kg-mat-grid" style={{gridTemplateColumns: `repeat(${L.mat[0]}, 90mm)`}}>{Array.from({length: L.mat[0] * L.mat[1]}, (_, i) => <span key={i} className="kg-mat-cell"><i/><i/><i/><i/></span>)}</div>
      </section>
      {chunk(TILES, perTile).map((tiles, pi) => <section key={'t' + pi} className="kg-sheet kg-mat-page">
        <div className="kg-sheet-head"><b>{t(lang, 'matTiles')}</b><span>{t(lang, 'cutNote')}</span></div>
        <div className="kg-mat-grid kg-mat-cut" style={{gridTemplateColumns: `repeat(${L.tile[0]}, 90mm)`}}>{tiles.map(([kind, pic, bg], i) => <span key={i} className={`kg-mtile ${kind === 'start' ? 'kg-mtile-start' : ''}`} data-kg-mtile={kind} style={{'--tb': bg}}>
          <img alt="" src={artURL(pic)}/>{kind === 'start' && <i dangerouslySetInnerHTML={{__html: ICONS.flag}}/>}</span>)}</div>
      </section>)}
      {chunk(CARDS, perCard).map((cards, pi) => <section key={'c' + pi} className="kg-sheet kg-mat-page">
        <div className="kg-sheet-head"><b>{t(lang, 'matCards')}</b><span>{t(lang, 'cutNote')}</span></div>
        <div className="kg-mat-grid kg-mat-cut" style={{gridTemplateColumns: `repeat(${L.card[0]}, 60mm)`}}>{cards.map((c, i) => <Card key={i} card={c}/>)}</div>
      </section>)}
    </div></div>
  </div>;
}

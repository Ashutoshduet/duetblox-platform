// A KG lesson (its characters and a program) as a normal DUETBlox Junior project, so a teacher can continue in the
// full Titli Blocks editor. KG picture blocks are a small subset of Junior's blocks: one KG square = 4 Junior squares.
import {makeJuniorBlock, parseJuniorProject} from '../junior/model.js';
import {COLORS} from './engine.js';

const KIND = {zuni: 'zuni', auto: 'robot', bus: 'robot', sun: 'star', drum: 'star'};
const NAME = {zuni: 'Zuni', frog: 'Frog', auto: 'Auto', bus: 'Bus', peacock: 'Peacock', cow: 'Cow', parrot: 'Parrot', cat: 'Cat', rabbit: 'Rabbit', rooster: 'Rooster', sun: 'Sun', drum: 'Dholak', kid: 'Friend'};
const SAY = {heart: '♥', star: '★', hello: 'Namaste!', mango: 'Mango!'};
const BG = {night: 'space', stage: 'studio', courtyard: 'studio'};

function block(type, patch = {}) { return {...makeJuniorBlock(type), ...patch}; }
function convert(b, uses) {
  switch (b.type) {
    case 'right': case 'left': case 'up': case 'down': return [block(b.type, {value: Math.min(24, 4 * (b.value || 1))})];
    case 'home': return [block('home')];
    case 'hop': return [block('hop', {value: 2})];
    case 'spin': return [block('turn', {value: 360})];
    case 'grow': return [block('grow', {value: 25})];
    case 'shrink': return [block('shrink', {value: 20})];
    case 'hide': return [block('hide')];
    case 'show': return [block('show')];
    case 'wait': return [block('wait', {value: 1})];
    case 'say': return [block('say', {text: SAY[b.choice] || 'Hello!', value: 1})];
    case 'sound': return [block('sound', {choice: 'chime'})];
    case 'color': uses.pen = true; return [block('penColor', {choice: COLORS[b.choice] || '#7c5bc5'})];
    case 'paint': uses.pen = true; return [block('penDown'), block('penUp')];
    case 'light': return [block('say', {text: '✨', value: .6})];
    case 'message': return [block('message', {choice: b.choice || 'orange'})];
    case 'repeat': return [block('repeat', {value: b.value || 2, children: (b.children || []).flatMap((c) => convert(c, uses))})];
    default: return [];
  }
}

export function kgToJunior(lesson, program, title) {
  const {cols, rows} = lesson.scene;
  const px = (x) => Math.round((x - (cols - 1) / 2) * 80), py = (y) => Math.round(((rows - 1) / 2 - y) * 80);
  const sprites = lesson.scene.actors.map((a, i) => {
    const scripts = (lesson.strips || []).map((strip, si) => ({strip, blocks: program?.scripts?.[si]?.blocks || []}))
      .filter(({strip}) => strip.actor === a.id)
      .map(({strip, blocks}, si) => {
        const uses = {}, list = blocks.flatMap((b) => convert(b, uses));
        const pen = uses.pen || lesson.scene.trail ? [block('penSize', {value: 28}), ...(lesson.scene.startColor ? [block('penColor', {choice: COLORS[lesson.scene.startColor]})] : []), ...(lesson.scene.trail ? [block('penDown')] : [])] : [];
        return {id: `kg-script-${a.id}-${si}`, trigger: strip.trigger, message: strip.message || 'orange', blocks: [...pen, ...list]};
      });
    return {id: `kg-${a.id}`, name: NAME[a.art] || 'Friend', kind: KIND[a.art] || (i ? 'robot' : 'zuni'), x: px(a.x), y: py(a.y), size: 70, direction: 90,
      costumeAssetIds: [], scripts: scripts.length ? scripts : [{id: `kg-script-${a.id}`, trigger: 'flag', message: 'orange', blocks: []}]};
  });
  const scene = {id: 'kg-scene', name: 'KG', background: BG[lesson.scene.bg] || 'meadow', sprites};
  return parseJuniorProject({schema: 'duetblox-junior', version: 2, id: `kg-${lesson.id}`, title: String(title || `KG ${lesson.id}`).slice(0, 80),
    selectedSceneId: scene.id, selectedSpriteId: sprites[0].id, selectedScriptId: sprites[0].scripts[0].id, scenes: [scene], assets: []});
}

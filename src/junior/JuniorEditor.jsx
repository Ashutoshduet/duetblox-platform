import {appPath} from '../app-paths.js';
import {st} from '../i18n/shell.js';
import {scratchEntryURL} from '../scratch-entry.js';
import {supportsJuniorCompletion} from '../scratch-protocol.js';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Clock3, Download, Flag, Image, MessageCircle,
  Play, Plus, Repeat2, RotateCcw, RotateCw, Square, Star, Trash2, Upload, Volume2, X, ArrowUp, ArrowDown, Home, Eye, EyeOff, Maximize, Minimize, Gauge, Send, Hand, Infinity, Paintbrush, Pen, Mic, BrainCircuit, Cpu, Layers, Undo2, Redo2, Copy, GitBranch, Search, Keyboard, CornerUpLeft, Grid3X3, Expand, SlidersHorizontal, FolderOpen, Save, HelpCircle, ChevronDown, Lock as LockIcon} from 'lucide-react';
import {artDataURL, BACKDROP_ART, PICKER_KINDS, SPRITE_ART, getBuiltinCostumes, juniorCostumeChoices} from './assets.js';
import {BLOCK_TYPES, compileJuniorProject, makeJuniorBlock, makeJuniorProject, makeJuniorScene,
  makeJuniorSprite, makeJuniorScript, MESSAGE_COLORS, TRIGGERS, parseJuniorProject, removeJuniorBlock, serializeJuniorProject, updateBlockList,
  CONDITION_TYPES,JUNIOR_MODEL_TYPES,JUNIOR_KEYS,makeJuniorCondition,resolveJuniorBranch,JUNIOR_BLOCK_HELP,findJuniorBlocks,countJuniorBlocks,copyJuniorBlock,copyJuniorScript,juniorSequenceWarning} from './model.js';
import {importImage,mediaURL} from './media.js';
import PaintEditor from './PaintEditor.jsx';
import Dialog from '../components/Dialog.jsx';
import {createJuniorStageQueue} from './stage-queue.js';
import AudioLibrary from './AudioLibrary.jsx';
import ScriptCanvas from './ScriptCanvas.jsx';
import {JUNIOR_DRAG_TYPE, readJuniorDrag, writeJuniorDrag, moveJuniorBlockToGap} from './drag.js';
import './junior.css';
import './junior-workspace.css';
import {normalizeJuniorScriptPosition} from './script-layout.js';
import MascotCompanion from '../celebrations/MascotCompanion.jsx';
import {celebrations} from '../celebrations/store.js';
import {JUNIOR_CHALLENGES, completedRunMatches, checkJuniorChallenge} from '../celebrations/junior-milestones.js';
import {useLang} from '../i18n/lang.js';
import LangSwitch from '../i18n/LangSwitch.jsx';
import {ANDROID, juniorCategoryAllowed, requireFull, useFull} from '../app-gate/gate.js'; // Build 27: the Android app's demo (AI and Devices blocks need a school code)
import {appNote} from '../app-gate/android.js';
import {jt, say, words, blockLabel, blockHelp, unitLabel, triggerLabel, conditionLabel, modelLabel, categoryLabel, choiceLabel, choiceIdLabel, challengeText, findBlocks, sequenceWarning} from './i18n.js';

export {compileJuniorProject, makeJuniorProject, parseJuniorProject, serializeJuniorProject} from './model.js';
const BLOCK_ICONS = {bounce:CornerUpLeft,direction:ArrowUp,setX:ArrowRight,setY:ArrowUp,rotationStyle:RotateCw,waitUntil:Clock3,repeatUntil:Repeat2,messageWait:Send,startSound:Volume2,stopSounds:Square,volume:Volume2,move:ArrowRight,turn:RotateCw,right:ArrowRight,left:ArrowLeft,up:ArrowUp,down:ArrowDown,turnLeft:RotateCcw,hop:ArrowUp,home:Home,random:Maximize,say:MessageCircle,grow:Maximize,shrink:Minimize,resetSize:RotateCcw,show:Eye,hide:EyeOff,nextCostume:Layers,costume:Image,wait:Clock3,repeat:Repeat2,forever:Infinity,if:GitBranch,ifElse:GitBranch,stop:Square,end:Square,speed:Gauge,scene:Image,message:Send,sound:Volume2,penDown:Pen,penUp:Pen,clear:Trash2,penColor:Paintbrush,penSize:Pen,stamp:Image,predict:BrainCircuit,sayPrediction:MessageCircle};
const CATEGORIES = [{id:'motion',name:'Motion',icon:ArrowRight},{id:'looks',name:'Looks',icon:MessageCircle},{id:'events',name:'Events',icon:Flag},{id:'control',name:'Control',icon:Repeat2},{id:'sound',name:'Sound',icon:Volume2},{id:'pen',name:'Pen',icon:Pen},{id:'ai',name:'AI',icon:BrainCircuit},{id:'devices',name:'Devices',icon:Cpu}];
const MOTION_ORDER = ['right','left','up','down','turn','turnLeft','hop','home','move','direction','bounce','random','setX','setY','rotationStyle'];
function choicesFor(block,project,sprite){
 const pairs = block.type==='rotationStyle'?[['left-right',choiceLabel('Flip left / right')],['all around',choiceLabel('Turn all around')],["don't rotate",choiceLabel('Stay upright')]]:['message','messageWait'].includes(block.type)?MESSAGE_COLORS.map(c=>[c,choiceLabel(c)]):block.type==='speed'?[['slow',choiceLabel('Slow')],['normal',choiceLabel('Normal')],['fast',choiceLabel('Fast')]]:block.type==='stop'?[['all',choiceLabel('All scripts')],['this script',choiceLabel('This script')],['other scripts in sprite',choiceLabel('Other scripts here')]]:block.type==='scene'?project.scenes.map(s=>[s.id,s.name]):['sound','startSound'].includes(block.type)?[['chime',choiceLabel('Chime')],...(project.assets||[]).filter(a=>a.dataFormat==='wav').map(a=>[a.id,a.name])]:block.type==='costume'?juniorCostumeChoices(sprite,project.assets).map(({choice,name})=>[choice,name]):['predict','sayPrediction'].includes(block.type)?[['image',modelLabel('image')],['sound',modelLabel('sound')],['pose',modelLabel('pose')]]:null;
 return pairs;
}

function DecisionControls({condition,onChange,waiting=false}){
  useLang();
  return <div className="junior-decision-condition">
    <label>{jt('check')}<select aria-label={jt('decisionCondition')} value={condition.kind} onChange={event=>onChange(makeJuniorCondition(event.target.value))}>{Object.keys(CONDITION_TYPES).map(value=><option key={value} value={value}>{conditionLabel(value)}</option>)}</select></label>
    {condition.kind.startsWith('ml')&&<label>{jt('model')}<select aria-label={jt('decisionModel')} value={condition.model} onChange={event=>onChange({...condition,model:event.target.value})}>{Object.keys(JUNIOR_MODEL_TYPES).map(value=><option key={value} value={value}>{modelLabel(value)}</option>)}</select></label>}
    {condition.kind==='mlLabel'&&<label>{jt('classLabel')}<input aria-label={jt('decisionClassLabel')} maxLength={80} value={condition.label} onChange={event=>onChange({...condition,label:event.target.value})}/></label>}
    {condition.kind==='keyPressed'&&<label>{jt('key')}<select aria-label={jt('decisionKey')} value={condition.key} onChange={event=>onChange({...condition,key:event.target.value})}>{JUNIOR_KEYS.map(key=><option key={key} value={key}>{key==='space'?choiceLabel('space'):key==='any'?choiceLabel('any'):choiceLabel(key)}</option>)}</select></label>}
    {condition.kind.startsWith('ml')&&<p>{waiting?jt('mlWaiting'):jt('mlBefore')}</p>}
    {condition.kind==='keyPressed'&&<p>{waiting?jt('keyWaiting'):jt('keyLoop')}</p>}
  </div>;
}
function BranchPreview({blocks,label,onEdit}){
  return <button className="junior-branch-preview" aria-label={jt('editBranch',{b:label})} onClick={onEdit}>
    <span><strong>{label}</strong><small>{jt(blocks.length===1?'oneStep':'manySteps',{n:blocks.length})}</small><ChevronRight size={14}/></span>
    <span className="junior-branch-steps">{blocks.length?blocks.slice(0,3).map((block,index)=><span key={block.id}>{index>0?' → ':''}{blockLabel(block.type)}</span>):jt('addStepsHere')}{blocks.length>3?' …':''}</span>
  </button>;
}
function PieceShape(){return <svg className="junior-piece-shape" viewBox="0 0 100 88" preserveAspectRatio="none" aria-hidden="true"><path d="M9 1H81Q87 1 87 7V23L98 31V49L87 57V79Q87 85 81 85H9Q3 85 3 79V58L14 49V33L3 24V7Q3 1 9 1Z"/></svg>;}
function BlockCard({block, index, total, project, sprite, onChange, onDelete, onMove, onEditBranch, onDragBlock, onEndDrag, onDropAt, onDragAt, onCopy,canCopy}) {
  useLang();
  const definition = BLOCK_TYPES[block.type], name = blockLabel(block.type);
  const Icon = BLOCK_ICONS[block.type] || Cpu;
  const choices = choicesFor(block,project,sprite);
  return <div className={`junior-block junior-block-${definition.category}${definition.decision||definition.predicate?' junior-decision-block':''}`} draggable
    tabIndex={0} role="group" data-junior-block-id={block.id}
    onDragStart={event => {if(event.target.closest('input,select,button')){event.preventDefault();return;}onDragBlock(event,block.id);}}
    onDragEnd={onEndDrag}
    onDragOver={event => {const bounds=event.currentTarget.getBoundingClientRect();onDragAt(event,index+(event.clientX>bounds.x+bounds.width/2?1:0));}}
    onDrop={event => {const bounds=event.currentTarget.getBoundingClientRect();onDropAt(event,index+(event.clientX>bounds.x+bounds.width/2?1:0));}}
    onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();onDelete();}else if(event.altKey&&event.key==='ArrowLeft'&&index>0){event.preventDefault();onMove(-1);}else if(event.altKey&&event.key==='ArrowRight'&&index<total-1){event.preventDefault();onMove(1);}}}
    aria-label={jt('blockAria',{i:index + 1,b:name})}>
    <PieceShape/><div className="junior-block-tools">
      <button title={jt('moveEarlier')} aria-label={jt('moveEarlierAria',{b:name})} disabled={index === 0} onClick={() => onMove(-1)}><ChevronLeft size={13}/></button>
      <span>{index + 1}</span>
      <button title={jt('moveLater')} aria-label={jt('moveLaterAria',{b:name})} disabled={index === total - 1} onClick={() => onMove(1)}><ChevronRight size={13}/></button>
      <button title={jt('duplicate')} aria-label={jt('duplicateAria',{b:name})} disabled={!canCopy} onClick={onCopy}><Copy size={13}/></button>
      <button className="junior-block-delete" title={jt('remove')} aria-label={jt('removeAria',{b:name})} onClick={onDelete}><X size={13}/></button>
    </div>
    <Icon className="junior-block-icon" size={31} strokeWidth={2.5}/>
    <strong title={blockHelp(block.type)}>{name}</strong>
    {(definition.decision||definition.predicate)&&<DecisionControls condition={block.condition} waiting={definition.predicate} onChange={condition=>onChange({condition})}/>}
    {block.type === 'say' && <input className="junior-say-input" aria-label={jt('wordsToSay')} maxLength={160} value={block.text} onChange={event => onChange({text: event.target.value})} draggable={false}/>}
    {choices && <select aria-label={jt('choiceAria',{b:name})} value={block.choice || choices[0]?.[0]} onChange={e=>onChange({choice:e.target.value})}>{choices.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>}
    {block.type==='penColor'&&<input aria-label={jt('penColorAria')} type="color" value={block.choice} onChange={e=>onChange({choice:e.target.value})}/>}
    {definition.category==='devices'&&<label className="junior-pin-input">{jt('pin')}<input aria-label={jt('pinAria',{b:name})} value={block.choice} maxLength={4} onChange={e=>onChange({choice:e.target.value})}/></label>}
    {definition.value !== undefined && <label className="junior-block-value">
      <input type="number" aria-label={`${name} ${unitLabel(definition.unit)}`} min={definition.min} max={definition.max}
        step={['say', 'wait'].includes(block.type) ? 0.1 : 1} value={block.value}
        onChange={event => onChange({value: event.target.value === '' ? '' : Number(event.target.value)})}
        onBlur={event => {const number = Number(event.target.value); let value = Math.min(definition.max, Math.max(definition.min, Number.isFinite(number) ? number : definition.value));
          if (block.type === 'repeat') value = Math.round(value); if (value !== block.value) onChange({value});}}/>
      <span>{unitLabel(definition.unit)}</span>
    </label>}
    {definition.decision?<div className="junior-decision-branches"><BranchPreview label={jt('then')} blocks={block.children||[]} onEdit={()=>onEditBranch('children')}/>{definition.otherwise?<BranchPreview label={jt('otherwise')} blocks={block.elseChildren||[]} onEdit={()=>onEditBranch('elseChildren')}/>:<p>{jt('ifFalse')}</p>}</div>:definition.container&&<button className="junior-repeat-open" onClick={()=>onEditBranch('children')}>{jt(countJuniorBlocks(block.children)===1?'oneInside':'manyInside',{n:countJuniorBlocks(block.children)})} <ChevronRight size={13}/></button>}
  </div>;
}

export default function JuniorEditor({project, onProjectChange, onStatus, onExit, onNavigate, onSaveWorkspace, onOpenWorkspace, workspaceBusy=false, inputStatus, onStopInput, onOpenKG}) {
  const lang = useLang(); // jt() and the label helpers read the current language
  const full = useFull(); // Build 27 (app): the demo's lock marks follow the school code
  const [internal, setInternal] = useState(makeJuniorProject);
  const current = project || internal;
  const scene = current.scenes.find(item => item.id === current.selectedSceneId) || current.scenes[0];
  const sprite = scene.sprites.find(item => item.id === current.selectedSpriteId) || scene.sprites[0];
  const script = sprite.scripts.find(item => item.id === current.selectedScriptId) || sprite.scripts[0];
  const [category, setCategory] = useState('motion');
  const [blockSearch,setBlockSearch]=useState('');
  const [showHelp,setShowHelp]=useState(false);
  const [mobileView,setMobileView]=useState('code');
  const paletteViewport=useRef(null);
  const [paletteScroll,setPaletteScroll]=useState({overflow:false,before:false,after:false});
  function updatePaletteScroll(){
    const node=paletteViewport.current;if(!node)return;
    const next={overflow:node.scrollWidth>node.clientWidth+2,before:node.scrollLeft>2,after:node.scrollLeft+node.clientWidth<node.scrollWidth-2};
    setPaletteScroll(previous=>Object.keys(next).every(key=>next[key]===previous[key])?previous:next);
  }
  useEffect(()=>{
    const node=paletteViewport.current;if(!node)return;
    node.scrollLeft=0;updatePaletteScroll();
    const observer=new ResizeObserver(updatePaletteScroll);observer.observe(node);
    return ()=>observer.disconnect();
  },[category,blockSearch]);
  useEffect(()=>{
    if(mobileView==='stage'){
      const refresh=requestAnimationFrame(()=>frame.current?.contentWindow?.dispatchEvent(new Event('resize')));
      return ()=>cancelAnimationFrame(refresh);
    }
  },[mobileView]);
  const paletteInput=useRef(null);
  const [editingPath, setEditingPath] = useState([]);
  const [addingSprite, setAddingSprite] = useState(false);
  const [dragging,setDragging]=useState(false),[dropGap,setDropGap]=useState(null),[showGrid,setShowGrid]=useState(false);
  const stagePanel=useRef(null);
  const [ready, setReady] = useState(false);
  const [stageOutdated, setStageOutdated] = useState(false);
  const [running, setRunning] = useState(false);
  const [challenge, setChallenge] = useState(''), [challengeNotice, setChallengeNotice] = useState('');
  const celebrationRun = useRef(null), challengeRef = useRef(challenge);
  challengeRef.current = challenge;
  const mascotScope = `junior:${current.id}`;
  const [busy, setBusy] = useState(false);
  const [stageRevision,setStageRevision]=useState(0);
  const [previewDirty,setPreviewDirty]=useState(false);
  // a status line keeps how to say it ({k: jt key, v: its values; a value may be a function, asked again in the language
  // of the moment}) rather than the finished words, so it changes language with the switch; error texts of the engine stay as they are
  const [notice, setNotice] = useState(()=>say('startingEngine'));
  const [error, setError] = useState('');
  const [painting,setPainting]=useState(null),[audioOpen,setAudioOpen]=useState(false),[mediaBusy,setMediaBusy]=useState(false),[historyVersion,setHistoryVersion]=useState(0);
  const imageInput=useRef(null),imageTarget=useRef('costume'),undoStack=useRef([]),redoStack=useRef([]),currentRef=useRef(current);
  currentRef.current=current;
  const frame = useRef(null);
  const input = useRef(null);
  const pending = useRef(new Map());
  const serial = useRef(0);
  const previewTimer = useRef(null);
  const stageQueue=useRef(null),actionEpoch=useRef(0),mounted=useRef(true),loadedPreview=useRef(null),stageWindow=useRef(null);
  const actionInProgress = useRef(false);
  const runningRef = useRef(false);
  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;
  const allBlocks = script.blocks;
  const branchView = resolveJuniorBranch(allBlocks,editingPath);
  const parentBranch = branchView.breadcrumbs.at(-1);
  const visibleBlocks = branchView.blocks;
  const totalBlocks=current.scenes.reduce((count,item)=>count+item.sprites.reduce((sum,character)=>sum+character.scripts.reduce((n,story)=>n+countJuniorBlocks(story.blocks),0),0),0);
  const sequenceWarningText=sequenceWarning(visibleBlocks,lang);
  const searching=!!blockSearch.trim(),paletteBlocks=findBlocks(blockSearch,searching?'all':category,lang).filter(([,info])=>juniorCategoryAllowed(info.category));
  if(!searching&&category==='motion')paletteBlocks.sort(([a],[b])=>MOTION_ORDER.indexOf(a)-MOTION_ORDER.indexOf(b));
  const paletteTriggers=Object.entries(TRIGGERS).map(([id,label])=>[id,triggerLabel(id,lang),label]).filter(([id,label,english])=>!searching||blockSearch.trim().toLowerCase().split(/\s+/).every(term=>`${english} ${label} start event ${id==='key'?'keyboard':''}`.toLowerCase().includes(term)));
  function chooseCategory(next){if(!juniorCategoryAllowed(next)){requireFull();return;}setCategory(next);setBlockSearch('');}
  function selectScript(id){setEditingPath([]);change({...current,selectedScriptId:id},{history:false});}
  function positionScript(id,canvas){changeSprite({scripts:sprite.scripts.map(item=>item.id===id?{...item,canvas}:item)});}
  function addBlock(type,gap=visibleBlocks.length,targetScript=null){
    if(!Object.hasOwn(BLOCK_TYPES,type)||totalBlocks>=1000||(BLOCK_TYPES[type].container&&!targetScript&&branchView.path.length>=8))return;
    const block=makeJuniorBlock(type);if(type==='scene')block.choice=current.scenes[(current.scenes.indexOf(scene)+1)%current.scenes.length].id;
    const next=[...(targetScript?.blocks||visibleBlocks)];next.splice(Math.max(0,Math.min(next.length,gap)),0,block);
    if(targetScript){setEditingPath([]);replaceScriptBlocks(targetScript.id,next);}else changeVisibleBlocks(next);
    announce(say(parentBranch&&!targetScript?'addedInside':'added',{b:()=>blockLabel(type)}));
  }
  function startDrag(event,payload){writeJuniorDrag(event.dataTransfer,payload);setDragging(true);setDropGap(null);}
  function endDrag(){setDragging(false);setDropGap(null);}
  function dragAt(event,gap,scriptId=script.id){if(!event.dataTransfer.types.includes(JUNIOR_DRAG_TYPE))return;event.preventDefault();event.stopPropagation();setDropGap({scriptId,gap});}
  function dropAt(event,gap,targetScript=null){
    event.preventDefault();event.stopPropagation();const payload=readJuniorDrag(event.dataTransfer);endDrag();
    if(payload?.kind==='palette'){addBlock(payload.type,gap,targetScript);return;}
    const destination=targetScript||script,list=targetScript?.blocks||visibleBlocks;
    if(payload?.kind!=='block')return;
    if(payload.scriptId!==destination.id){
      if(!targetScript)return;
      const source=sprite.scripts.find(item=>item.id===payload.scriptId),moved=source?.blocks.find(item=>item.id===payload.id);
      if(!moved)return;
      const next=[...list];next.splice(gap,0,moved);
      replaceScriptBlocks(destination.id,next,new Map([[source.id,source.blocks.filter(item=>item.id!==moved.id)]]));
      announce(say('movedInto'));return;
    }
    const next=moveJuniorBlockToGap(list,payload.id,gap);
    if(next!==list){if(targetScript)replaceScriptBlocks(targetScript.id,next);else changeVisibleBlocks(next);announce(say('movedBlock'));}
  }
  function canvasDrop(payload,position){
    endDrag();setEditingPath([]);
    const canvas=normalizeJuniorScriptPosition(position);if(!canvas)return;
    let scripts=sprite.scripts,next;
    if(payload.kind==='trigger'){
      if(scripts.length>=20)return;
      next={...makeJuniorScript(payload.trigger),canvas};scripts=[...scripts,next];
    }else if(payload.kind==='palette'){
      if(!Object.hasOwn(BLOCK_TYPES,payload.type)||totalBlocks>=1000)return;
      const block=makeJuniorBlock(payload.type);if(payload.type==='scene')block.choice=current.scenes[(current.scenes.indexOf(scene)+1)%current.scenes.length].id;
      const empty=scripts.find(item=>item.id===script.id&&!item.blocks.length);
      if(!empty&&scripts.length>=20)return;
      next={...(empty||makeJuniorScript()),canvas,blocks:[block]};
      scripts=empty?scripts.map(item=>item.id===empty.id?next:item):[...scripts,next];
    }else if(payload.kind==='block'){
      const source=scripts.find(item=>item.id===payload.scriptId),block=source?.blocks.find(item=>item.id===payload.id);if(!block)return;
      if(source.blocks.length===1){next={...source,canvas};scripts=scripts.map(item=>item.id===source.id?next:item);}
      else{if(scripts.length>=20)return;next={...makeJuniorScript(source.trigger),message:source.message,key:source.key,canvas,blocks:[block]};scripts=[...scripts.map(item=>item.id===source.id?{...item,blocks:item.blocks.filter(b=>b.id!==block.id)}:item),next];}
    }else return;
    change({...current,selectedScriptId:next.id,scenes:current.scenes.map(item=>item.id===scene.id?{...item,sprites:item.sprites.map(character=>character.id===sprite.id?{...character,scripts}:character)}:item)});
    announce(say('scriptPlaced'));
  }
  async function expandStage(){try{if(document.fullscreenElement)await document.exitFullscreen();else await stagePanel.current?.requestFullscreen();}catch{announce(say('noFullscreen'),true);}}
  function copyScript(){const copied=copyJuniorScript(script);setEditingPath([]);change({...current,selectedScriptId:copied.id,scenes:current.scenes.map(item=>item.id===scene.id?{...item,sprites:item.sprites.map(character=>character.id===sprite.id?{...character,scripts:[...character.scripts,copied]}:character)}:item)});announce(say('copiedScript'));}

  function announce(message, failure = false) {
    setNotice(message); setError(failure ? message : ''); onStatusRef.current?.(words(message));
  }
  function change(next,{history=true}={}) {
    if(history){undoStack.current.push(currentRef.current);if(undoStack.current.length>50)undoStack.current.shift();redoStack.current=[];setHistoryVersion(n=>n+1);}
    setInternal(next);
    onProjectChange?.(next);
  }
  function historyMove(back){const from=back?undoStack:redoStack,to=back?redoStack:undoStack;if(!from.current.length)return;to.current.push(current);const next=from.current.pop();setInternal(next);onProjectChange?.(next);setEditingPath([]);setHistoryVersion(historyVersion+1);}
  function changeScene(patch) {
    change({...current, scenes: current.scenes.map(item => item.id === scene.id ? {...item, ...patch} : item)});
  }
  function changeSprite(patch) {
    changeScene({sprites: scene.sprites.map(item => item.id === sprite.id ? {...item, ...patch} : item)});
  }
  function changeBlocks(next) {
    changeSprite({scripts:sprite.scripts.map(item=>item.id===script.id?{...item,blocks:next}:item)});
  }
  function replaceScriptBlocks(id,blocks,otherUpdates=new Map()){
    const updates=new Map(otherUpdates);updates.set(id,blocks);
    change({...current,selectedScriptId:id,scenes:current.scenes.map(item=>item.id===scene.id?{...item,sprites:item.sprites.map(character=>character.id===sprite.id?{...character,scripts:character.scripts.map(story=>updates.has(story.id)?{...story,blocks:updates.get(story.id)}:story)}:character)}:item)});
  }
  function changeVisibleBlocks(next) {
    changeBlocks(parentBranch ? updateBlockList(allBlocks, parentBranch.id, {[parentBranch.branch]: next}) : next);
  }
  function selectScene(nextScene) {
    setEditingPath([]);
    change({...current, selectedSceneId: nextScene.id, selectedSpriteId: nextScene.sprites[0].id,selectedScriptId:nextScene.sprites[0].scripts[0].id},{history:false});
  }
  function addSprite(kind) {
    const newSprite = makeJuniorSprite(kind, scene.sprites.length);
    newSprite.name = `${newSprite.name}${scene.sprites.some(item => item.name === newSprite.name) ? ` ${scene.sprites.length + 1}` : ''}`;
    setAddingSprite(false); setEditingPath([]);
    change({...current, selectedSpriteId: newSprite.id,selectedScriptId:newSprite.scripts[0].id, scenes: current.scenes.map(item => item.id === scene.id ? {...item, sprites: [...item.sprites, newSprite]} : item)});
  }
  const assetURL=id=>{const asset=current.assets?.find(a=>a.id===id);return asset?mediaURL(asset):null;};
  const spriteURL=item=>{
    const builtins=getBuiltinCostumes(item.kind),index=item.initialCostume||0;
    return index<builtins.length?artDataURL(builtins[index]?.svg||builtins[0].svg):assetURL(item.costumeAssetIds?.[index-builtins.length])||artDataURL(builtins[0].svg);
  };
  const sceneURL=item=>assetURL(item.backdropAssetId)||artDataURL(BACKDROP_ART[item.background]);
  function addMedia(asset,target='sound'){
    const latest=currentRef.current;const assets=[...(latest.assets||[]).filter(a=>a.id!==asset.id),asset];
    const targetScene=latest.scenes.find(item=>item.id===scene.id),targetSprite=targetScene?.sprites.find(item=>item.id===sprite.id);
    if(target!=='sound'&&!targetScene){announce(say('chooseScene'),true);return;}
    if(target==='costume'&&(!targetSprite||((targetSprite.costumeAssetIds?.length||0)>=20&&!targetSprite.costumeAssetIds.includes(asset.id)))){announce(say('max20Costumes'),true);return;}
    if(target==='character'&&targetScene.sprites.length>=12){announce(say('max12Chars'),true);return;}
    if(assets.length>100){announce(say('max100Media'),true);return;}
    if(target==='sound'){change({...latest,assets});announce(say('addedSound',{name:asset.name}));return;}
    let selectedSpriteId=latest.selectedSpriteId,selectedScriptId=latest.selectedScriptId;
    const scenes=latest.scenes.map(item=>{if(item.id!==scene.id)return item;if(target==='backdrop')return {...item,backdropAssetId:asset.id};if(target==='character'){const created=makeJuniorSprite();created.name=asset.name;created.costumeAssetIds=[asset.id];created.initialCostume=1;selectedSpriteId=created.id;selectedScriptId=created.scripts[0].id;return {...item,sprites:[...item.sprites,created]};}return {...item,sprites:item.sprites.map(p=>{if(p.id!==sprite.id)return p;const ids=[...(p.costumeAssetIds||[]).filter(id=>id!==asset.id),asset.id];return {...p,costumeAssetIds:ids,initialCostume:getBuiltinCostumes(p.kind).length+ids.length-1};})};});
    change({...latest,assets,scenes,selectedSpriteId,selectedScriptId});setPainting(null);setAddingSprite(false);announce(say('addedMedia',{name:asset.name}));
  }
  function chooseImage(target){imageTarget.current=target;imageInput.current?.click();}
  async function imageChosen(event){const file=event.target.files?.[0];event.target.value='';if(!file)return;setMediaBusy(true);try{addMedia(await importImage(file,imageTarget.current==='backdrop'),imageTarget.current);}catch(e){announce(e.message,true);}finally{setMediaBusy(false);}}
  function addScript(trigger='flag'){const next=makeJuniorScript(trigger);setEditingPath([]);change({...current,selectedScriptId:next.id,scenes:current.scenes.map(s=>s.id===scene.id?{...s,sprites:s.sprites.map(p=>p.id===sprite.id?{...p,scripts:[...p.scripts,next]}:p)}:s)});}

  const command = useCallback((type, payload = {}) => new Promise((resolve, reject) => {
    if (!frame.current?.contentWindow) {reject(new Error(jt('stageNotReady'))); return;}
    const requestId = `junior-${++serial.current}`;
    const timeout = setTimeout(() => {
      pending.current.delete(requestId);
      reject(new Error(jt('stageSlow')));
    }, type==='stopAll'?5000:25000);
    pending.current.set(requestId, {resolve, reject, timeout});
    frame.current.contentWindow.postMessage({channel: 'duetblox', requestId, type, payload}, window.location.origin);
  }), []);

  const loadScene = useCallback(async nextProject => {
    if(!stageQueue.current)stageQueue.current=createJuniorStageQueue(async next=>{
      const payload={...compileJuniorProject(next,{trackCompletion:true}),encoding:'json'};
      await command('loadProject',payload);
    });
    const applied=await stageQueue.current.load(nextProject);
    if(applied&&mounted.current){loadedPreview.current={scenes:nextProject.scenes,assets:nextProject.assets,sceneId:nextProject.selectedSceneId};setPreviewDirty(currentRef.current.scenes!==nextProject.scenes||currentRef.current.assets!==nextProject.assets||currentRef.current.selectedSceneId!==nextProject.selectedSceneId);}
    return applied;
  }, [command]);

  function restartStage(message=jt('restarted')) {
    celebrationRun.current=null;celebrations.clear(mascotScope);
    actionEpoch.current++;stageQueue.current?.reset();clearTimeout(previewTimer.current);loadedPreview.current=null;
    for(const task of pending.current.values()){clearTimeout(task.timeout);task.reject(new Error(jt('wasRestarted')));}pending.current.clear();
    actionInProgress.current=false;runningRef.current=false;setRunning(false);setBusy(false);setReady(false);setStageOutdated(false);setPreviewDirty(false);setStageRevision(value=>value+1);announce(message);
  }

  useEffect(() => {
    mounted.current=true;
    function handleMessage(event) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.channel !== 'duetblox') return;
      const {type, requestId, payload} = event.data;
      if (type === 'ready') {
        stageWindow.current=event.source;
        const compatible=supportsJuniorCompletion(payload);
        setStageOutdated(!compatible);setReady(compatible);
        if(!compatible){celebrationRun.current=null;setError(say('oldStage'));return;}
        setError('');setNotice(say('readyNotice'));return;
      }
      if (type === 'juniorComplete') {
        const run = celebrationRun.current;
        if (!completedRunMatches(payload, run)) return;
        celebrationRun.current = null;
        const latest = currentRef.current;
        if (latest.id !== run.projectId || latest.selectedSceneId !== run.sceneId) return;
        if (run.challenge) {
          if (challengeRef.current !== run.challenge || latest.selectedSpriteId !== run.spriteId) return;
          const goal = JUNIOR_CHALLENGES[run.challenge];
          if (checkJuniorChallenge(payload, run)) {
            setChallengeNotice(challengeText(run.challenge,'success'));
            celebrations.publish({key: `${run.scope}:goal:${run.challenge}`, scope: run.scope, title: jt('goalReached'), message: jt('goalHelped',{s:challengeText(run.challenge,'success')}), dance: goal.dance});
          } else setChallengeNotice(jt('tryThis',{hint:challengeText(run.challenge,'hint')}));
        } else celebrations.publish({key: `${run.scope}:first-story`, scope: run.scope, title: jt('storyLife'), message: jt('storyEnd')});
        return;
      }
      if (type === 'status') {
        const nextRunning = typeof payload?.running === 'boolean' ? payload.running : payload?.isRunning;
        if (typeof nextRunning === 'boolean') {
          if (nextRunning) setNotice(say('running'));
          if (runningRef.current && !nextRunning) setNotice(say('finished'));
          runningRef.current = nextRunning;
          setRunning(nextRunning);
        }
        return;
      }
      if(type==='error'&&!requestId){celebrationRun.current=null;setBusy(false);announce(payload?.message||say('cantStart'),true);return;}
      const task = pending.current.get(requestId);
      if (!task) return;
      clearTimeout(task.timeout); pending.current.delete(requestId);
      if (type === 'error') task.reject(new Error(payload?.message || event.data.error?.message || event.data.error || jt('cantRun')));
      else if (type === 'result') task.resolve(payload);
    }
    window.addEventListener('message', handleMessage);
    return () => {celebrationRun.current=null;mounted.current=false;actionEpoch.current++;stageQueue.current?.cancel();stageWindow.current?.postMessage({channel:'duetblox',type:'stopAll',requestId:`junior-close-${++serial.current}`},window.location.origin);window.removeEventListener('message', handleMessage); clearTimeout(previewTimer.current);
      for (const task of pending.current.values()) {clearTimeout(task.timeout); task.reject(new Error(jt('closed')));}
      pending.current.clear();};
  }, []);

  useEffect(() => {celebrationRun.current = null; setChallengeNotice(''); celebrations.clear(mascotScope);}, [current.id, current.selectedSceneId]);

  useEffect(()=>{if(ready||stageOutdated)return;const timer=setTimeout(()=>setError(say('slowStart')),20000);return()=>clearTimeout(timer);},[ready,stageOutdated,stageRevision]);

  // Edits during playback are saved without tearing down a running VM.
  // Idle previews coalesce; they never build an unbounded queue of full projects.
  useEffect(() => {
    if(!ready)return;
    const loaded=loadedPreview.current;
    if(loaded?.scenes===current.scenes&&loaded?.assets===current.assets&&loaded?.sceneId===current.selectedSceneId)return;
    if(running||actionInProgress.current){setPreviewDirty(true);return;}
    const epoch=actionEpoch.current;
    previewTimer.current = setTimeout(async () => {
      try {if(await loadScene(current)&&mounted.current&&epoch===actionEpoch.current)setError('');}
      catch (failure) {if(mounted.current&&epoch===actionEpoch.current)setError(failure.message);}
    }, 180);
    return () => clearTimeout(previewTimer.current);
  }, [current.scenes,current.selectedSceneId,current.assets,ready,running,busy,loadScene]);

  useEffect(() => {
    if(editingPath.length!==branchView.path.length)setEditingPath(branchView.path);
  }, [allBlocks,editingPath]);

  async function run() {
    const epoch=++actionEpoch.current;
    celebrationRun.current=null;celebrations.clear(mascotScope);setChallengeNotice('');
    actionInProgress.current = true; clearTimeout(previewTimer.current); setBusy(true);
    try {
      if(!await loadScene(current)||epoch!==actionEpoch.current||!mounted.current)return;
      const runId=`junior-play-${++serial.current}-${Date.now()}`;
      celebrationRun.current={id:runId,scope:mascotScope,projectId:current.id,sceneId:scene.id,spriteId:sprite.id,challenge,
        targetIndex:current.scenes.slice(0,current.scenes.indexOf(scene)).reduce((count,item)=>count+item.sprites.length,0)+scene.sprites.indexOf(sprite)};
      runningRef.current=true;setRunning(true);announce(say('runningScene',{scene:scene.name}));
      await command('greenFlag',{runId});
    } catch(failure) {
      if(epoch===actionEpoch.current&&mounted.current){celebrationRun.current=null;runningRef.current=false;setRunning(false);announce(failure.message,true);}
    } finally {
      if(epoch===actionEpoch.current&&mounted.current){actionInProgress.current=false;setBusy(false);}
    }
  }
  async function stop(reset = false) {
    celebrationRun.current=null;celebrations.clear(mascotScope);
    const epoch=++actionEpoch.current;
    stageQueue.current?.cancel();actionInProgress.current=true;clearTimeout(previewTimer.current);setBusy(true);
    // Stop is sent immediately, without waiting for preview or Play promises.
    try {
      await command('stopAll');
      if(epoch!==actionEpoch.current||!mounted.current)return;
      runningRef.current=false;setRunning(false);
      if(reset&&!await loadScene(current))return;
      if(epoch===actionEpoch.current)announce(say(reset?'backToStart':'stopped'));
    } catch(failure) {
      if(epoch===actionEpoch.current&&mounted.current)restartStage(jt('didNotStop'));
    } finally {
      if(epoch===actionEpoch.current&&mounted.current){actionInProgress.current=false;setBusy(false);}
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([serializeJuniorProject(current)], {type: 'application/json'}));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${current.title.replace(/[^a-z0-9 _-]/gi, '').trim() || 'My story'}.junior.json`;
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); announce(say('savedDevice'));
  }
  async function importFile(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    try {if (file.size > 35_000_000) throw new Error(jt('tooBig35'));
      const next = parseJuniorProject(await file.text());
      // Saved stories preserve IDs, so an ID-change effect cannot invalidate an
      // older run. Stop explicitly before replacing its code or feedback.
      celebrationRun.current=null;celebrations.clear(mascotScope);setChallengeNotice('');
      if(ready)await stop();else{actionEpoch.current++;stageQueue.current?.cancel();}
      if(!mounted.current)return;
      setEditingPath([]); change(next); announce(say('opened',{title:next.title}));}
    catch (failure) {announce(failure.message, true);}
  }
  function renderProgram(target,index=0,handle=null,nested=false) {
    const list=nested?visibleBlocks:target.blocks;
    const save=next=>replaceScriptBlocks(target.id,next);
    const saveList=next=>save(nested?updateBlockList(target.blocks,parentBranch.id,{[parentBranch.branch]:next}):next);
    const dropTarget=nested?null:target;
    const activeGap=gap=>dropGap?.scriptId===target.id&&dropGap.gap===gap;
    return <div className={`junior-program ${dragging?'junior-dragging':''}`} data-selected={target.id===script.id}
      onFocusCapture={()=>{if(target.id!==script.id&&!nested)selectScript(target.id);}}
      onDragOver={event=>dragAt(event,list.length,target.id)} onDrop={event=>dropAt(event,list.length,dropTarget)}
      aria-label={nested?jt('blocksInside',{b:blockLabel(parentBranch.block.type)}):jt('programBlocks',{n:index+1})}>
      {!nested&&<button className="junior-start-block" {...handle}>{target.trigger==='tap'?<Hand size={29}/>:target.trigger==='message'?<Send size={29}/>:target.trigger==='key'?<Keyboard size={29}/>:<Flag size={29}/>}<strong>{jt('start')}</strong><span>{triggerLabel(target.trigger)}{target.trigger==='message'?` · ${choiceLabel(target.message)}`:target.trigger==='key'?` · ${choiceLabel(target.key||'space')}`:''}</span></button>}
      {list.map((block,blockIndex)=><React.Fragment key={block.id}>
        <div className={`junior-drop-slot ${activeGap(blockIndex)?'junior-drop-active':''}`} data-junior-drop-index={blockIndex} aria-hidden="true" onDragOver={event=>dragAt(event,blockIndex,target.id)} onDrop={event=>dropAt(event,blockIndex,dropTarget)}/>
        <BlockCard block={block} index={blockIndex} total={list.length} project={current} sprite={sprite}
          onChange={patch=>save(updateBlockList(target.blocks,block.id,patch))} onDelete={()=>save(removeJuniorBlock(target.blocks,block.id))}
          onMove={offset=>saveList(moveJuniorBlockToGap(list,block.id,blockIndex+offset+(offset>0?1:0)))}
          onEditBranch={branch=>{setEditingPath([...(nested?branchView.path:[]),{id:block.id,branch}]);change({...current,selectedScriptId:target.id},{history:false});}}
          onDragBlock={(event,id)=>startDrag(event,{kind:'block',id,scriptId:target.id})} onEndDrag={endDrag}
          onDragAt={(event,gap)=>dragAt(event,gap,target.id)} onDropAt={(event,gap)=>dropAt(event,gap,dropTarget)}
          canCopy={totalBlocks+countJuniorBlocks([block])<=1000} onCopy={()=>{const next=[...list];next.splice(blockIndex+1,0,copyJuniorBlock(block));saveList(next);announce(say('duplicated',{b:()=>blockLabel(block.type)}));}}/>
      </React.Fragment>)}
      <button className={`junior-drop-hint ${activeGap(list.length)?'junior-drop-active':''}`} data-junior-drop-index={list.length}
        onDragOver={event=>dragAt(event,list.length,target.id)} onDrop={event=>dropAt(event,list.length,dropTarget)}
        onClick={()=>{if(target.id!==script.id)selectScript(target.id);paletteInput.current?.focus();}}><Plus size={23}/><span>{list.length?jt('addNext'):jt('findFirst')}</span></button>
    </div>;
  }

  return <section className="junior-editor" data-mobile-view={mobileView} aria-label={jt('editorLabel')} lang={lang==='hg'?'hi-Latn':lang}>
    <header className="junior-topbar">
      {onExit&&<button className="junior-home-button" onClick={onExit} aria-label={jt('workspace')} title={jt('backWorkspace')}><ArrowLeft size={21}/><span className="junior-home-label">{jt('back')}</span></button>}
      <div className="junior-brand"><img src={appPath('favicon.svg')} alt=""/><strong>DUET<span> {st('wordJugnu')}</span></strong><span className="junior-mode-badge">{st('nav_junior')}</span></div>
      {onNavigate&&<details className="junior-explore"><summary>{jt('explore')} <ChevronDown size={14}/></summary><div>{['blocks','ml','boards','learn','offline'].map(id=><button key={id} onClick={()=>onNavigate(id)}>{st('nav_'+id)}</button>)}{onOpenWorkspace&&<button disabled={workspaceBusy} onClick={onOpenWorkspace}>{jt('openProject')}</button>}</div></details>}
      <div className="junior-project-heading"><input aria-label={jt('projectTitle')} value={current.title} maxLength={80} onChange={event=>change({...current,title:event.target.value})}/></div>
      <div className="junior-file-actions">{onOpenKG&&<button aria-label={jt('kgCourseAria')} title={jt('kgCourseTitle')} onClick={onOpenKG} data-junior-kg><Star size={18}/><span>{jt('kgCourse')}</span></button>}<button aria-label={jt('openStory')} title={jt('openStory')} onClick={()=>input.current?.click()}><FolderOpen size={18}/><span>{jt('openStory')}</span></button><button aria-label={jt('saveStory')} title={jt('saveStory')} onClick={download}><Save size={18}/><span>{jt('saveStory')}</span></button>{onSaveWorkspace&&<button disabled={workspaceBusy} onClick={onSaveWorkspace} aria-label={jt('saveProject')} title={jt('saveProjectTitle')}><Download size={18}/></button>}</div>
      {inputStatus&&<button className="junior-input-stop" onClick={onStopInput} title={jt('stopInputs')}><Square size={14}/>{inputStatus}</button>}
      <LangSwitch compact className="junior-lang"/><button className="junior-help-button" aria-label={jt('help')} aria-pressed={showHelp} onClick={()=>setShowHelp(!showHelp)}><HelpCircle size={23}/></button>
      <input ref={input} type="file" accept=".json,.junior.json" hidden onChange={importFile}/>
      <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={imageChosen}/>
    </header>
    {showHelp&&<Dialog onClose={()=>setShowHelp(false)} className="junior-help-dialog" labelledBy="junior-help-title"><h2 id="junior-help-title">{jt('helpTitle')}</h2><p>{jt('helpSteps')}</p><p>{jt('helpMore')}</p><button onClick={()=>setShowHelp(false)}>{jt('gotIt')}</button></Dialog>}

    <div className="junior-mobile-toolbar" aria-label={jt('viewAndPlay')}>
      <div className="junior-view-switch" role="group" aria-label={jt('view')}><button aria-pressed={mobileView==='code'} onClick={()=>setMobileView('code')}>{jt('code')}</button><button aria-pressed={mobileView==='stage'} onClick={()=>setMobileView('stage')}>{jt('stage')}</button></div>
      <button className="junior-mobile-play" aria-label={jt('playStory')} disabled={!ready||busy} onClick={()=>{setMobileView('stage');run();}}><Flag size={20} fill="currentColor"/>{busy?jt('wait'):jt('play')}</button>
      <button className="junior-mobile-stop" aria-label={jt('stopStory')} disabled={!ready} onClick={()=>stop()}><Square size={18} fill="currentColor"/></button>
      <span className="junior-mobile-state" role="status">{running?jt('playing'):ready?jt('ready'):jt('loading')}</span>
    </div>
    <div className="junior-layout">
      <div className="junior-code-panel">


        <div className="junior-coding-area">

          <div className="junior-workspace">
            <div className="junior-script-heading"><div className="junior-coding-character"><img src={spriteURL(sprite)} alt=""/><strong>{jt('charCode',{name:sprite.name})}</strong></div><span className="junior-workspace-hint">{jt('connectHint')}</span><button className="junior-new-script" disabled={sprite.scripts.length>=20} onClick={()=>addScript()}><Plus size={17}/>{jt('addScript')}</button></div>
            <div className="junior-script-inspector">
            <div className="junior-trigger-settings"><label>{jt('start')} <select aria-label={jt('scriptStart')} value={script.trigger} onChange={e=>changeSprite({scripts:sprite.scripts.map(s=>s.id===script.id?{...s,trigger:e.target.value}:s)})}>{Object.keys(TRIGGERS).map(id=><option key={id} value={id}>{triggerLabel(id)}</option>)}</select></label>{script.trigger==='message'&&<select aria-label={jt('startMsgColor')} value={script.message||'orange'} onChange={e=>changeSprite({scripts:sprite.scripts.map(s=>s.id===script.id?{...s,message:e.target.value}:s)})}>{MESSAGE_COLORS.map(c=><option key={c} value={c}>{choiceLabel(c)}</option>)}</select>}{script.trigger==='key'&&<label>{jt('key')}<select aria-label={jt('startKey')} value={script.key||'space'} onChange={e=>changeSprite({scripts:sprite.scripts.map(s=>s.id===script.id?{...s,key:e.target.value}:s)})}>{JUNIOR_KEYS.map(key=><option key={key} value={key}>{choiceLabel(key)}</option>)}</select></label>}<button aria-label={jt('copyScript')} disabled={sprite.scripts.length>=20||totalBlocks+countJuniorBlocks(allBlocks)>1000} onClick={copyScript}><Copy size={14}/></button><button aria-label={jt('removeScript')} disabled={sprite.scripts.length<=1} onClick={()=>{setEditingPath([]);const scripts=sprite.scripts.filter(s=>s.id!==script.id);change({...current,selectedScriptId:scripts[0].id,scenes:current.scenes.map(item=>item.id===scene.id?{...item,sprites:item.sprites.map(character=>character.id===sprite.id?{...character,scripts}:character)}:item)});}}><Trash2 size={14}/></button></div>
            </div>
            {parentBranch && <nav className="junior-branch-navigation" aria-label={jt('nestedPath')}>
              <button onClick={()=>setEditingPath([])}>{jt('script')}</button>{branchView.breadcrumbs.map((entry,index)=><React.Fragment key={`${entry.id}-${entry.branch}`}><ChevronRight size={13}/><button aria-current={index===branchView.breadcrumbs.length-1?'location':undefined} onClick={()=>setEditingPath(branchView.path.slice(0,index+1))}>{blockLabel(entry.block.type)}{BLOCK_TYPES[entry.block.type].decision?` · ${entry.branch==='elseChildren'?jt('otherwise'):jt('then')}`:''}</button></React.Fragment>)}
              <button className="junior-branch-back" onClick={()=>setEditingPath(branchView.path.slice(0,-1))}><ArrowLeft size={14}/>{jt('backOne')}</button>
            </nav>}
            {parentBranch&&<p className="junior-branch-context">{BLOCK_TYPES[parentBranch.block.type].decision?jt(parentBranch.branch==='elseChildren'?'branchFalse':'branchTrue'):parentBranch.block.type==='repeatUntil'?jt('branchUntil'):jt('branchRepeat')} {jt('branchAfter')}</p>}
            {parentBranch?renderProgram(script,0,null,true):<ScriptCanvas scripts={sprite.scripts} selectedId={script.id} renderScript={renderProgram} onSelect={selectScript} onPosition={positionScript} onCanvasDrop={canvasDrop} onEndDrag={endDrag} toolbar={<><button aria-label={jt('undoEdit')} title={jt('undoEdit')} disabled={!undoStack.current.length} onClick={()=>historyMove(true)}><Undo2 size={22}/></button><button aria-label={jt('redoEdit')} title={jt('redoEdit')} disabled={!redoStack.current.length} onClick={()=>historyMove(false)}><Redo2 size={22}/></button></>} onArrange={()=>changeSprite({scripts:sprite.scripts.map(item=>{const {canvas,...rest}=item;return rest;})})}/>}
            {sequenceWarningText&&<p className="junior-sequence-warning" role="status">{sequenceWarningText}</p>}
            {parentBranch&&<div className="junior-nested-history"><button aria-label={jt('undoEdit')} disabled={!undoStack.current.length} onClick={()=>historyMove(true)}><Undo2 size={18}/>{jt('undo')}</button><button aria-label={jt('redoEdit')} disabled={!redoStack.current.length} onClick={()=>historyMove(false)}><Redo2 size={18}/>{jt('redo')}</button></div>}
          </div>
        </div>

        <div className="junior-palette">
          <div className="junior-palette-search"><label><Search size={17}/><input ref={paletteInput} type="search" aria-label={jt('findBlockAria')} placeholder={jt('findBlock')} value={blockSearch} onChange={event=>setBlockSearch(event.target.value)}/></label>{blockSearch&&<button onClick={()=>{setBlockSearch('');paletteInput.current?.focus();}}>{jt('clearSearch')}</button>}<span role="status">{searching?jt('results',{n:paletteBlocks.length+paletteTriggers.length}):jt('counts',{b:Object.keys(BLOCK_TYPES).length,t:Object.keys(TRIGGERS).length})}</span></div>
          <div className="junior-palette-tabs" role="tablist" aria-label={jt('categories')}>{[...CATEGORIES,{id:'all',name:'All blocks',icon:Layers}].map(item=>({...item,name:categoryLabel(item.id)})).map((item,index,items) => <button role="tab" aria-selected={!searching&&category === item.id} tabIndex={category===item.id?0:-1}
            className={`junior-category junior-category-${item.id} ${!searching&&category === item.id ? 'junior-active' : ''}`} key={item.id} onClick={() => chooseCategory(item.id)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;chooseCategory(items[next].id);event.currentTarget.parentElement.children[next].focus();}}><item.icon size={17}/>{item.name}{!full&&!juniorCategoryAllowed(item.id)&&<LockIcon size={13} className="junior-lock" aria-hidden="true"/>}<span className="junior-category-count">{(item.id==='all'?Object.keys(BLOCK_TYPES).length:findJuniorBlocks('',item.id).length)+(item.id==='events'||item.id==='all'?Object.keys(TRIGGERS).length:0)}</span></button>)}</div>
          <div className="junior-palette-scroller">
          {paletteScroll.overflow&&<button className="junior-palette-page" aria-label={jt('prevBlocks')} title={jt('prevBlocks')} disabled={!paletteScroll.before} onClick={()=>paletteViewport.current?.scrollBy({left:-paletteViewport.current.clientWidth*.75})}><ChevronLeft size={22}/></button>}
          <div ref={paletteViewport} onScroll={updatePaletteScroll} className="junior-palette-content" role="tabpanel" aria-label={searching?jt('searchResults'):jt('catBlocks',{c:categoryLabel(category)})}>
            {(searching||category==='all'||category==='events')&&paletteTriggers.map(([trigger,label])=><button key={trigger} className="junior-palette-block junior-palette-events" draggable onDragStart={event=>startDrag(event,{kind:'trigger',trigger})} onDragEnd={endDrag} disabled={sprite.scripts.length>=20} onClick={()=>{addScript(trigger);announce(say('addedScript',{t:()=>triggerLabel(trigger)}));}}><PieceShape/>{trigger==='key'?<Keyboard size={25}/>:<Flag size={25}/>}<strong>{label}</strong><span>{jt('startNewScript')}</span></button>)}
            {paletteBlocks.map(([type, info]) => {
              const Icon = BLOCK_ICONS[type] || Cpu;
              return <button key={type} draggable onDragStart={event=>{if(totalBlocks>=1000||(info.container&&branchView.path.length>=8)){event.preventDefault();return;}startDrag(event,{kind:'palette',type});}} onDragEnd={endDrag} className={`junior-palette-block junior-palette-${info.category}`} disabled={totalBlocks>=1000||(info.container&&branchView.path.length>=8)} onClick={() => addBlock(type)}
                title={totalBlocks>=1000?jt('max1000'):info.container&&branchView.path.length>=8?jt('max8'):blockHelp(type)} aria-label={jt('addBlockAria',{b:blockLabel(type)})}><PieceShape/><Icon size={32}/><strong>{blockLabel(type)}</strong><span className={info.value!==undefined?'junior-palette-value':'junior-palette-detail'}>{info.value!==undefined?info.value:info.choice?choiceIdLabel(info.choice):''}</span><Plus className="junior-palette-plus" size={14}/></button>;
            })}
            {searching&&!paletteBlocks.length&&!paletteTriggers.length&&<p className="junior-palette-description">{jt('noMatch')}</p>}
            {!searching&&category==='control'&&<p className="junior-palette-description">{jt('controlNote')}</p>}
            {!searching&&category==='sound'&&<button className="junior-palette-block junior-palette-sound" title={jt('recordSounds')} onClick={()=>setAudioOpen(true)}><PieceShape/><Mic size={25}/><strong>{jt('yourSounds')}</strong></button>}
            {!searching&&category==='ai'&&<p className="junior-palette-description">{jt('aiNote')}</p>}
            {!searching&&category==='devices'&&<p className="junior-palette-description">{jt('devicesNote')}</p>}{!searching&&category==='devices'&&ANDROID&&<p className="junior-palette-description junior-app-note">{appNote('boards')}</p>}
            <p className="junior-palette-help">{jt('dragConnect')}<br/>{jt('clickAdd')}</p>
          </div>
          {paletteScroll.overflow&&<button className="junior-palette-page" aria-label={jt('moreBlocks')} title={jt('moreBlocks')} disabled={!paletteScroll.after} onClick={()=>paletteViewport.current?.scrollBy({left:paletteViewport.current.clientWidth*.75})}><ChevronRight size={22}/><small>{jt('more')}</small></button>}
          </div>
        </div>
      </div>

      <aside ref={stagePanel} className="junior-stage-panel" aria-label={jt('stagePanel')}>
        <div className="junior-stage-heading"><h2>{scene.name}</h2><span className={`junior-engine-status ${ready ? 'junior-engine-ready' : ''}`}><i/>{ready ? jt('readyPlay') : stageOutdated ? jt('updateNeeded') : jt('gettingReady')}</span></div>
        <div className="junior-stage-frame"><iframe key={stageRevision} ref={frame} data-duet-editor="junior" src={scratchEntryURL('?mode=stage')} title={jt('stageTitle')} allow="autoplay"/>
          {showGrid&&<div className="junior-stage-grid" aria-hidden="true"><span className="junior-grid-origin">0, 0</span><span className="junior-grid-scale">{jt('gridScale')}</span></div>}
          {!ready && <div className="junior-stage-loading"><span className="junior-loading-dot"/>{stageOutdated?jt('needsUpdate'):jt('stageLoading')}</div>}</div>
        <div className="junior-runbar"><button className="junior-run" disabled={!ready || busy} onClick={run}><Flag size={23} fill="currentColor"/>{busy ? jt('oneMoment') : jt('playStory')}</button>
          <button className="junior-control-button" disabled={!ready} onClick={() => stop()} aria-label={jt('stopStory')} title={jt('stopStory')}><Square size={17} fill="currentColor"/></button>
          <button className="junior-control-button" disabled={!ready || busy} onClick={() => stop(true)} aria-label={jt('resetPositions')} title={jt('resetPositions')}><RotateCcw size={19}/></button>
          <button className="junior-control-button" aria-label={jt('showGrid')} title={jt('showGrid')} aria-pressed={showGrid} onClick={()=>setShowGrid(!showGrid)}><Grid3X3 size={22}/></button><button className="junior-control-button" aria-label={jt('expandStage')} title={jt('expandStage')} onClick={expandStage}><Expand size={22}/></button><span className="junior-run-caption">{running ? jt('playing') : jt('ready')}</span></div>
        {/* Build 28: the stage, Play and the status line stay on screen; the status has one fixed slot (two lines). Everything
            under it – characters, scenes, mascot, challenge, settings – scrolls in its own column, so nothing moves. */}
        <div className="junior-status-row"><div className="junior-status" role="status" aria-live="polite">{words(error) || words(notice)}{previewDirty&&<span className="junior-pending-edits">{jt('editsSaved')}</span>}</div><button className="junior-stage-restart" onClick={()=>restartStage()}><RotateCcw size={14}/>{jt('restartStage')}</button></div>
        <div className="junior-stage-more">
        {stageOutdated&&<a className="junior-stage-restart" href={appPath('update.html')} target="_blank" rel="noopener noreferrer">{jt('updateJugnu')}</a>}
          <aside className="junior-characters" aria-label={jt('characters')}>
            <span className="junior-strip-label">{jt('characters')}<button disabled={(sprite.costumeAssetIds?.length||0)>=20} aria-label={jt('paintChar')} title={jt('paintChar')} onClick={()=>setPainting('costume')}><Paintbrush size={17}/></button></span>
            {scene.sprites.map(item => <button key={item.id} className={`junior-character ${item.id === sprite.id ? 'junior-selected' : ''}`} aria-pressed={item.id === sprite.id}
              onClick={() => {setEditingPath([]); change({...current, selectedSpriteId: item.id,selectedScriptId:item.scripts[0].id},{history:false});}}>
              <img src={spriteURL(item)} alt=""/><span>{item.name}</span></button>)}
            <button className="junior-add-character" aria-label={jt('addChar')} disabled={scene.sprites.length >= 12} onClick={() => setAddingSprite(!addingSprite)} aria-expanded={addingSprite}><Plus size={20}/><span>{jt('add')}</span></button>
          </aside>
            {addingSprite && <div className="junior-character-picker" aria-label={jt('chooseChar')}>
              <span>{jt('pickFriend')}</span>{PICKER_KINDS.map(kind => [kind, SPRITE_ART[kind]]).map(([kind, svg]) => <button key={kind} onClick={() => addSprite(kind)}><img src={artDataURL(svg)} alt=""/>{choiceLabel(kind==='zuni'?'zuni':kind)}</button>)}
              <button disabled={mediaBusy} onClick={()=>chooseImage('character')}><Upload size={22}/>{jt('uploadChar')}</button>
              <button className="junior-icon-button" aria-label={jt('closePicker')} onClick={() => setAddingSprite(false)}><X size={17}/></button>
            </div>}
        <div className="junior-scene-strip" aria-label={jt('scenes')}>
          <span className="junior-strip-label">{jt('scenes')}<button aria-label={jt('paintBackdrop')} title={jt('paintBackdrop')} onClick={()=>setPainting('backdrop')}><Image size={17}/></button></span>
          {current.scenes.map((item, index) => <button key={item.id} className={`junior-scene-tab ${item.id === scene.id ? 'junior-active' : ''}`} onClick={() => selectScene(item)} aria-pressed={item.id === scene.id}>
            <img src={sceneURL(item)} alt=""/><span>{index + 1}. {item.name}</span></button>)}
          <button className="junior-add-scene" aria-label={jt('addScene')} title={jt('addScene')} disabled={current.scenes.length >= 12} onClick={() => {
            const next = makeJuniorScene(current.scenes.length); setEditingPath([]);
            change({...current, scenes: [...current.scenes, next], selectedSceneId: next.id, selectedSpriteId: next.sprites[0].id,selectedScriptId:next.sprites[0].scripts[0].id});
          }}><Plus size={17}/></button>
        </div>

        <MascotCompanion scope={mascotScope} suspended={running || busy}/>
        <details className="junior-challenge"><summary>{jt('tryChallenge')}</summary><div>
          <label>{jt('storyGoal')}<select aria-label={jt('storyGoal')} disabled={running || busy} value={challenge} onChange={event=>{setChallenge(event.target.value);setChallengeNotice('');celebrations.clear(mascotScope);}}><option value="">{jt('freePlay')}</option>{Object.keys(JUNIOR_CHALLENGES).map(id=><option key={id} value={id}>{challengeText(id,'title')}</option>)}</select></label>
          <p>{challenge?`${sprite.name}: ${challengeText(challenge,'hint')}`:jt('exploreFreely')}</p>
          <small>{jt('goalsNote')}</small>
          {challengeNotice&&<p role="status">{challengeNotice}</p>}
        </div></details>

        <details className="junior-properties"><summary><SlidersHorizontal size={16}/>{jt('editCharScene')}</summary>
        <div className="junior-character-settings"><div className="junior-settings-heading"><img src={spriteURL(sprite)} alt=""/><div><label htmlFor="junior-sprite-name">{jt('yourCharacter')}</label><input id="junior-sprite-name" aria-label={jt('characterName')} maxLength={40} value={sprite.name} onChange={event => changeSprite({name: event.target.value})}/></div>
          <button className="junior-icon-button" disabled={scene.sprites.length < 2} aria-label={jt('removeCharAria')} title={jt('removeChar')} onClick={() => {
            const sprites = scene.sprites.filter(item => item.id !== sprite.id); setEditingPath([]);
            change({...current, selectedSpriteId: sprites[0].id, selectedScriptId:sprites[0].scripts[0].id, scenes: current.scenes.map(item => item.id === scene.id ? {...item, sprites} : item)});
          }}><Trash2 size={16}/></button></div>
          <div className="junior-property-grid">{[{key: 'x', label: jt('startX'), min: -240, max: 240}, {key: 'y', label: jt('startY'), min: -180, max: 180}, {key: 'size', label: jt('sizePct'), min: 20, max: 200}, {key: 'direction', label: jt('directionDeg'), min: -180, max: 180}].map(property => <label key={property.key}>{property.label}<input type="number" min={property.min} max={property.max} value={sprite[property.key]}
            onChange={event => changeSprite({[property.key]: event.target.value === '' ? '' : Number(event.target.value)})}
            onBlur={event => {const value = Math.min(property.max, Math.max(property.min, Number(event.target.value) || 0)); if (value !== sprite[property.key]) changeSprite({[property.key]: value});}}/></label>)}</div>
          <div className="junior-media-tools"><label>{jt('startingCostume')} <select aria-label={jt('startingCostume')} value={sprite.initialCostume||0} onChange={e=>changeSprite({initialCostume:Number(e.target.value)})}>{juniorCostumeChoices(sprite,current.assets).map(({choice,name},index)=><option key={choice} value={index}>{name}</option>)}</select></label><button disabled={mediaBusy||(sprite.costumeAssetIds?.length||0)>=20} onClick={()=>chooseImage('costume')}><Upload size={14}/>{jt('uploadCostume')}</button><button disabled={(sprite.costumeAssetIds?.length||0)>=20} onClick={()=>setPainting('costume')}><Paintbrush size={14}/>{jt('paintCostume')}</button></div>
        </div>
        <div className="junior-backdrop-settings"><div className="junior-backdrop-heading"><Image size={16}/><label htmlFor="junior-scene-name">{jt('scene')}</label><input id="junior-scene-name" aria-label={jt('sceneName')} value={scene.name} maxLength={40} onChange={event => changeScene({name: event.target.value})}/>
          <button className="junior-icon-button" title={jt('removeScene')} aria-label={jt('removeSceneAria')} disabled={current.scenes.length < 2} onClick={() => {
            const scenes = current.scenes.filter(item => item.id !== scene.id); setEditingPath([]);
            change({...current, scenes, selectedSceneId: scenes[0].id, selectedSpriteId: scenes[0].sprites[0].id,selectedScriptId:scenes[0].sprites[0].scripts[0].id});
          }}><Trash2 size={15}/></button></div>
          <div className="junior-backdrop-options">{Object.entries(BACKDROP_ART).map(([kind, svg]) => <button key={kind} aria-pressed={!scene.backdropAssetId&&scene.background === kind} className={!scene.backdropAssetId&&scene.background === kind ? 'junior-selected' : ''} onClick={() => changeScene({background: kind,backdropAssetId:undefined})}><img src={artDataURL(svg)} alt=""/><span>{choiceLabel(kind==='space'?'space-backdrop':kind)}</span></button>)}</div>
          <div className="junior-media-tools"><button disabled={mediaBusy} onClick={()=>chooseImage('backdrop')}><Upload size={14}/>{jt('uploadBackdrop')}</button><button onClick={()=>setPainting('backdrop')}><Paintbrush size={14}/>{jt('paintBackdropBtn')}</button>{(current.assets||[]).some(a=>a.dataFormat==='png')&&<label>{jt('savedImage')} <select aria-label={jt('savedBackdrop')} value={scene.backdropAssetId||''} onChange={e=>changeScene({backdropAssetId:e.target.value||undefined})}><option value="">{jt('builtInBackdrop')}</option>{current.assets.filter(a=>a.dataFormat==='png').map(a=><option value={a.id} key={a.id}>{a.name}</option>)}</select></label>}</div>
        </div>
        </details>
        <p className="junior-stage-note">{jt('stageNote')}</p>
        </div>
      </aside>
    </div>
    {painting&&<PaintEditor backdrop={painting==='backdrop'} onClose={()=>setPainting(null)} onSave={asset=>addMedia(asset,painting)}/>}
    {audioOpen&&<AudioLibrary assets={current.assets||[]} onAdd={asset=>addMedia(asset)} onClose={()=>setAudioOpen(false)} onError={message=>announce(message,true)}/>}
  </section>;
}

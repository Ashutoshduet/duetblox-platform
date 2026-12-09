import {appPath} from './app-paths.js';
import {scratchEntryURL} from './scratch-entry.js';
import Dialog from './components/Dialog.jsx';
import StudentStart from './components/StudentStart.jsx';
import ZuniWelcome from './components/ZuniWelcome.jsx';
import {localWrites} from './save-feedback.js';
import {juniorStarter} from './learn/examples.js';
import {ACTIVITY_STARTERS,lessonScratch,timesTableStarter,imageLessonDataset,trafficCircuit,decisionStory} from './learn/activity-starters.js';
import {exampleTextDataset} from './ml/text/fixtures.js';
import {createStarterCircuit} from './circuits/model.js';
import ProjectLibrary from './ProjectLibrary.jsx';
import {saveLibraryProject,setProjectDeleted} from './project-library.js';
import {initialWorkspacePage,pageFromHash,rememberWorkspacePage} from './workspace-navigation.js';
import {clearCircuitHistory} from './circuits/history.js';
import {useLang} from './i18n/lang.js';
import {st} from './i18n/shell.js';
import LangSwitch from './i18n/LangSwitch.jsx';
// Build 27: DUET Jugnu's Android app – free demo + DUET STEM school code, and the notes for what needs a computer (website: off)
import {ANDROID,FREE_PAGES,pageAllowed,starterAllowed,requireFull,useFull,openCodeScreen} from './app-gate/gate.js';
import AppNote from './app-gate/AppNote.jsx';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Home,Shapes,Blocks,BrainCircuit,Cpu,FolderOpen,Plus,ArrowUpRight,ArrowRight,Upload,Download,HelpCircle,ChevronDown,Check,Camera,Code2,X,Save,BookOpen,Play,Sparkles,Turtle,Trophy,Baby,Lock} from 'lucide-react';
import JSZip from 'jszip';
import LearnCenter,{LessonCompanion,startLessonGuide} from './learn/LearnCenter.jsx';
import OfflineCenter,{OfflineStatus} from './offline/OfflineCenter.jsx';
import JuniorEditor from './junior/JuniorEditor';
import {makeJuniorProject,parseJuniorProject} from './junior/model';
import MLWorkspace from './ml/MLWorkspace';
import {soundModel} from './ml/audio/model-service';
import {poseModel} from './ml/pose/model-service';
import {imageModel} from './ml/model-service';
import {textModel} from './ml/text/model-service';
import {numbersModel} from './ml/numbers/model-service.js';
import {objectModel} from './ml/objects/model-service.js';
import PythonStudio from './python/PythonStudio.jsx';
import {defaultPythonProject,validatePythonProject} from './python/project.js';
import ClassroomPanel from './classroom/ClassroomPanel.jsx';
import {classroomService} from './classroom/client.js';
import {addModelToZip,modelFromZip} from './ml/archive';
import BoardPanel,{boardService} from './BoardPanel';
import CodingTools from './programming/CodingTools.jsx';
import {addStarter} from './programming/starters.js';
import {dataListRpc} from './programming/data-lists.js';
import {CircuitBoardService} from './circuits/service.js';
import CircuitLab from './circuits/CircuitLab.jsx';
import {emptyCircuit,validateCircuit,validateCircuitLibrary} from './circuits/model.js';
import SpiceStudio from './spice/SpiceStudio.jsx';
import {defaultSpiceProject,validateSpiceProject} from './spice/model.js';
import {dispatchHardware} from './hardware/hardware-destination.js';
import {getBoard} from './hardware/boards';
import {readRecord,writeRecord,writeRecords,downloadBlob} from './storage';
import {sendEditor,base64Bytes,bytesBase64} from './bridge';
import HandInButton from './handin/HandInButton.jsx'; // Build 17: Hand in to my LMS
import {fileName,grabCanvas,scratchStageCanvas} from './handin/handin.js';
import {parseWorkspace,validateScratchArchive,replaceScratchProject} from './workspace';
// Python Blocks (Blockly + turtle drawing) loads only when its page opens.
const PyBlocksStudio=React.lazy(()=>import('./pyblocks/PyBlocksStudio.jsx'));
const ChallengeStudio=React.lazy(()=>import('./challenge/ChallengeStudio.jsx')); // the DUET STEM Challenge (Build 9)
const KGCourse=React.lazy(()=>import('./kg/KGCourse.jsx')); // DUETBlox Junior KG picture course (Build 10): Nursery, LKG, UKG
const models=[['image',imageModel,'ml/','duetblox:dataset-import'],['sound',soundModel,'ml/sound/','duetblox:sound-dataset-import'],['pose',poseModel,'ml/pose/','duetblox:pose-dataset-import'],['text',textModel,'ml/text/','duetblox:text-dataset-import'],['numbers',numbersModel,'ml/numbers/','duetblox:numbers-dataset-import'],['objects',objectModel,'ml/objects/','duetblox:objects-dataset-import']];
const nav=[['home','Workspace',Home],['junior','Titli Blocks',Shapes],['kg','KG picture course',Baby],['blocks','Blocks',Blocks],['learn','Learn step by step',BookOpen],['projects','My projects',FolderOpen],['ml','ML Studio',BrainCircuit],['boards','Boards & robots',Cpu],['circuits','Circuit Lab',Cpu],['python','Python',Code2],['pyblocks','Python Blocks',Turtle],['challenge','Challenge',Trophy],['spice','Analog / SPICE',Code2],['classroom','Classroom',BookOpen],['offline','Offline',Download]];
// Build 28: the studio screens fit the window (the page never scrolls; each pane scrolls inside itself). Titli Blocks and the
// KG course have their own full-window modes; Workspace, Learn, My projects and Offline stay pages that scroll.
const FIT_PAGES=new Set(['pyblocks','blocks','python','ml','circuits','boards','challenge','spice','classroom']);
const navItems=ANDROID?nav.filter(([id])=>id!=='offline'):nav; // the app keeps every file inside it: no Offline page
export default function App(){
 useLang();const full=useFull(); // every word below follows the language switch (st() reads the current language)
 const [requestedMLMode,setRequestedMLMode]=useState(null);
 const localSave=useSyncExternalStore(localWrites.subscribe,localWrites.snapshot,localWrites.snapshot);
 const [virtualBoard]=useState(()=>new CircuitBoardService());const [simulationEnabled,setSimulationEnabled]=useState(false);const [destinationBusy,setDestinationBusy]=useState(false);const destinationLock=useRef(false);const hardwareSuspended=useRef(false);
 const [circuitProject,setCircuitProject]=useState(emptyCircuit);const circuitRevision=useRef(-1);const [circuitLibrary,setCircuitLibrary]=useState(()=>virtualBoard.getCircuitLibrary());
 const [spiceProject,setSpiceProject]=useState(defaultSpiceProject);
 const [pythonProject,setPythonProject]=useState(defaultPythonProject);const [pythonWorkspaceRevision,setPythonWorkspaceRevision]=useState(0);
 const [editorGeneration,setEditorGeneration]=useState(0);
 const [page,setCurrentPage]=useState(()=>{const p=initialWorkspacePage();return pageAllowed(p)&&!(ANDROID&&p==='offline')?p:'home';});const [restoreError,setRestoreError]=useState(null);/* {key} (said in the language of the moment) or {text} (the browser's own message) */const [restoreAttempt,setRestoreAttempt]=useState(0);const projectId=useRef(crypto.randomUUID());const [recoveries,setRecoveries]=useState([]);const navigationHandler=useRef(null);const pendingNavigation=useRef(null);const [pyblocksOpened,setPyblocksOpened]=useState(false);useEffect(()=>{if(page==='pyblocks')setPyblocksOpened(true);},[page]);
 const setPage=(next,options)=>{if(next!==page)window.dispatchEvent(new Event('duetblox:workspace-navigation'));rememberWorkspacePage(next,options?.navigate===false?{replace:true}:options);setCurrentPage(next);};const [openingProject,setOpeningProject]=useState(false);const workspaceOperation=useRef(false);const workspaceEpoch=useRef(0);const editorReady=useRef(false);const editorWaiters=useRef([]);const [hardwareBusy,setHardwareBusy]=useState(false);const [boardConnection,setBoardConnection]=useState(boardService.getState());const [name,setName]=useState('My first project');const [junior,setJunior]=useState(makeJuniorProject);const [board,setBoard]=useState('arduino-uno');const [message,setMessage]=useState('');const [ready,setReady]=useState(false);const [editorStarted,setEditorStarted]=useState(false);const [help,setHelp]=useState(false);const [saving,setSaving]=useState(false);const [projects,setProjects]=useState([]);const [restored,setRestored]=useState(false);const iframe=useRef(null);const fileInput=useRef(null);const pendingProject=useRef(null);const lastProject=useRef(null);const scratchEdits=useRef({seq:0,saved:0,timer:0});const latestWorkspace=useRef(null);const modelState=useSyncExternalStore(imageModel.subscribe,imageModel.snapshot);const soundState=useSyncExternalStore(soundModel.subscribe,soundModel.snapshot);const poseState=useSyncExternalStore(poseModel.subscribe,poseModel.snapshot);const textState=useSyncExternalStore(textModel.subscribe,textModel.snapshot);const numbersState=useSyncExternalStore(numbersModel.subscribe,numbersModel.snapshot);const objectState=useSyncExternalStore(objectModel.subscribe,objectModel.snapshot);const modelBusy=objectState.busy||modelState.busy||soundState.busy||poseState.busy||textState.busy||numbersState.busy;
 useEffect(()=>boardService.subscribe(setBoardConnection),[]);
 useEffect(()=>{const unsubscribe=virtualBoard.subscribe(state=>{setSimulationEnabled(state.enabled);if(state.circuitRevision!==circuitRevision.current){circuitRevision.current=state.circuitRevision;setCircuitProject(virtualBoard.getCircuit());setCircuitLibrary(virtualBoard.getCircuitLibrary());}});return()=>{unsubscribe();virtualBoard.disable();};},[virtualBoard]);
 useEffect(()=>{if(!['connected','connecting','disconnecting'].includes(boardConnection.status)||!virtualBoard.enabled)return;hardwareSuspended.current=true;virtualBoard.disable();sendEditor(iframe.current,'stopAll').then(()=>{hardwareSuspended.current=false;}).catch(()=>{});setMessage(st('nVirtualStopped'));},[boardConnection.status,virtualBoard]);
 useEffect(()=>{
  let cancelled=false;setRestoreError(null);for(const [,service] of models)service.restore();
  Promise.all([readRecord('current-workspace'),readRecord('projects'),readRecord('workspace-recovery')]).then(([saved,library,recovery])=>{
   if(cancelled)return;
   if(library!==undefined&&!Array.isArray(library)||recovery!==undefined&&!Array.isArray(recovery))throw Object.assign(new Error('eLibraryRead'),{key:'eLibraryRead'});
   // Validate all workspace sections before exposing a partially restored editor.
   const restoredJunior=saved?.junior?parseJuniorProject(saved.junior):null;
   const restoredPython=saved?.python?validatePythonProject(saved.python):null;
   const restoredCircuits=saved?.circuitLibrary?validateCircuitLibrary(saved.circuitLibrary):null;
   const restoredCircuit=!restoredCircuits&&saved?.circuit?validateCircuit(saved.circuit):null;
   const restoredSpice=saved?.spice?validateSpiceProject(saved.spice):null;
   if(restoredCircuits)virtualBoard.setCircuitLibrary(restoredCircuits);else if(restoredCircuit)virtualBoard.setCircuit(restoredCircuit);
   setProjects(library||[]);setRecoveries(recovery||[]);
   if(saved){projectId.current=saved.projectId||crypto.randomUUID();setName(saved.name||'My first project');if(restoredJunior)setJunior(restoredJunior);if(restoredPython)setPythonProject(restoredPython);if(restoredSpice)setSpiceProject(restoredSpice);if(saved.sb3){pendingProject.current=saved.sb3;lastProject.current=saved.sb3;}if(getBoard(saved.board))setBoard(saved.board);}
   setRestored(true);
  }).catch(error=>{if(!cancelled)setRestoreError(error.key?{key:error.key}:error.message?{text:error.message}:{key:'eStorage'});});
  return()=>{cancelled=true;};
 },[restoreAttempt]);
 useEffect(()=>{const navigate=()=>navigationHandler.current?.(pageFromHash(window.location.hash)||'home',{navigate:false});window.addEventListener('popstate',navigate);const requested=pageFromHash(window.location.hash);if(requested&&requested!==page)navigate();else rememberWorkspacePage(page,{replace:true});return()=>window.removeEventListener('popstate',navigate);},[]);
 useEffect(()=>{if(!restored)return;const pending=pendingNavigation.current;pendingNavigation.current=null;if(pending)navigationHandler.current?.(pending.next,pending.options);},[restored]);
 useEffect(()=>{if(restored&&page==='blocks'&&pageAllowed('blocks'))setEditorStarted(true);},[restored,page,full]);
 // Build 27 (app): a school code that ends or is withdrawn while a full-version page is open takes the app back home
 useEffect(()=>{if(ANDROID&&!full&&!FREE_PAGES.has(page))setPage('home',{navigate:false});},[full,page]);
 useEffect(()=>{if(!restored||openingProject||saving)return;const epoch=workspaceEpoch.current;const timer=setTimeout(()=>{if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;writeRecord('current-workspace',{projectId:projectId.current,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:lastProject.current,updatedAt:Date.now()}).catch(e=>setMessage(st('nLocalSaveFail',{e:e.message})));},600);return()=>clearTimeout(timer);},[name,junior,board,pythonProject,circuitProject,circuitLibrary,spiceProject,restored,openingProject,saving]);
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),7000);return()=>clearTimeout(timer);},[message]);
 useEffect(()=>{window.scrollTo({top:0,left:0,behavior:'instant'});},[page]);
 const notify=e=>setMessage(typeof e==='string'?e:e.message);
 const editorCommand=(type,payload)=>sendEditor(iframe.current,type,payload);
 const changeDestination=async(action)=>{if(destinationLock.current||workspaceOperation.current||hardwareBusy)return;destinationLock.current=true;setDestinationBusy(true);try{await editorCommand('stopAll');hardwareSuspended.current=false;await action();}catch(e){hardwareSuspended.current=true;if(virtualBoard.enabled)await virtualBoard.stop();notify(e);}finally{destinationLock.current=false;setDestinationBusy(false);}};
 const setSimulation=enabled=>changeDestination(async()=>{if(enabled){if(page!=='blocks'||!editorReady.current)throw new Error(st('eOpenBlocksFirst'));if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error(st('eDisconnectVirtual'));virtualBoard.enable({boardId:board});await editorCommand('addExtension',{id:'duetHardware'});}else virtualBoard.disable();});
 const changeCodingBoard=id=>{if(['connected','connecting','disconnecting'].includes(boardService.getState().status)){notify(st('eDisconnectChoose'));return;}if(virtualBoard.enabled)return changeDestination(()=>{virtualBoard.setBoard(id);setBoard(id);});try{virtualBoard.setBoard(id);setBoard(id);}catch(error){notify(error);}};
 const virtualAction=action=>changeDestination(()=>virtualBoard[action]());
 const ensureEditorReady=()=>{if(editorReady.current)return Promise.resolve();setEditorStarted(true);return new Promise((resolve,reject)=>{const waiter={resolve:()=>{clearTimeout(timer);resolve();},reject:error=>{clearTimeout(timer);reject(error);}};const timer=setTimeout(()=>{editorWaiters.current=editorWaiters.current.filter(v=>v!==waiter);reject(new Error(st('eEditorLoading')));},60000);editorWaiters.current.push(waiter);});};
 const go=async(next,options)=>{
  if(ANDROID&&next==='offline')next='home';
  if(!pageAllowed(next)){requireFull();rememberWorkspacePage(page,{replace:true});return false;} // the app's demo: the code screen, never an error
  if(!restored){if(options?.navigate===false)pendingNavigation.current={next,options};else rememberWorkspacePage(page,{replace:true});return false;}
  pendingNavigation.current=null;
  if(workspaceOperation.current||destinationLock.current){rememberWorkspacePage(page,{replace:true});return false;}
  const epoch=workspaceEpoch.current,leavingBlocks=page==='blocks'&&next!==page&&ready,leavingJunior=page==='junior'&&next!==page,leavingCircuit=page==='circuits'&&next!==page&&virtualBoard.enabled,leaving=leavingBlocks||leavingJunior||leavingCircuit;
  if(leaving){destinationLock.current=true;setDestinationBusy(true);}
  try{
   if(leavingCircuit){await editorCommand('stopAll');virtualBoard.disable();hardwareSuspended.current=false;}
   if(leavingJunior){
    const stage=document.querySelector('iframe[data-duet-editor="junior"]');
    try{if(stage)await sendEditor(stage,'stopAll',{},5000);}catch{notify(st('nJuniorStage'));}
    if(boardService.getState().status==='connected')await boardService.stop();
   }
   if(leavingBlocks){
    await editorCommand('stopAll');hardwareSuspended.current=false;
    const result=await editorCommand('saveProject');
    if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;
    lastProject.current=result.base64;
    const now=latestWorkspace.current;
    await writeRecord('current-workspace',{projectId:now.projectId,name:now.name,junior:now.junior,board:now.board,python:now.python,circuit:now.circuit,circuitLibrary:now.circuitLibrary,spice:now.spice,sb3:result.base64,updatedAt:Date.now()});
    await editorCommand('stopAll');
    if(virtualBoard.enabled)virtualBoard.disable();
   }
   if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;
   if(next==='blocks')setEditorStarted(true);setPage(next,options);return true;
  }catch(e){if(leaving){hardwareSuspended.current=true;if(virtualBoard.enabled)await virtualBoard.stop();}rememberWorkspacePage(page,{replace:true});notify(e);return false;}
  finally{if(leaving){destinationLock.current=false;setDestinationBusy(false);}}
 };
 navigationHandler.current=go;
 latestWorkspace.current={projectId:projectId.current,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,busy:openingProject||saving};
  // Scratch work is saved 2 s after each change (and when the tab is hidden), so leaving the page loses nothing and
  // the browser's "Leave site?" question appears only while an edit is still unsaved.
  const saveScratchSoon=(ms=2000)=>{const e=scratchEdits.current;clearTimeout(e.timer);e.timer=setTimeout(saveScratchNow,ms);};
  const saveScratchNow=async()=>{const e=scratchEdits.current;clearTimeout(e.timer);if(e.seq===e.saved||!editorReady.current||!iframe.current)return;const w=latestWorkspace.current;if(workspaceOperation.current||w?.busy){saveScratchSoon();return;}const seq=e.seq,epoch=workspaceEpoch.current;try{const result=await sendEditor(iframe.current,'saveProject');if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;lastProject.current=result.base64;const now=latestWorkspace.current;await writeRecord('current-workspace',{projectId:now.projectId,name:now.name,junior:now.junior,board:now.board,python:now.python,circuit:now.circuit,circuitLibrary:now.circuitLibrary,spice:now.spice,sb3:result.base64,updatedAt:Date.now()});e.saved=Math.max(e.saved,seq);}catch{saveScratchSoon(10000);}};
  const guardLeaving=()=>{try{const w=iframe.current?.contentWindow;if(!w||w.__duetLeaveGuard)return;w.onbeforeunload=null;Object.defineProperty(w,'onbeforeunload',{configurable:true,get:()=>null,set:()=>{}});w.addEventListener('beforeunload',event=>{const e=scratchEdits.current;if(e.seq!==e.saved){event.preventDefault();event.returnValue='';}});w.__duetLeaveGuard=true;}catch{}};
  useEffect(()=>{const hidden=()=>{if(document.visibilityState==='hidden')saveScratchNow();};document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',saveScratchNow);return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',saveScratchNow);};},[]);
  useEffect(()=>{if(!ready||openingProject||saving)return;const timer=setInterval(async()=>{if(workspaceOperation.current)return;const epoch=workspaceEpoch.current,seq=scratchEdits.current.seq;try{const result=await sendEditor(iframe.current,'saveProject');if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;lastProject.current=result.base64;const now=latestWorkspace.current;await writeRecord('current-workspace',{projectId:now.projectId,name:now.name,junior:now.junior,board:now.board,python:now.python,circuit:now.circuit,circuitLibrary:now.circuitLibrary,spice:now.spice,sb3:result.base64,updatedAt:Date.now()});scratchEdits.current.saved=Math.max(scratchEdits.current.saved,seq);}catch{}},30000);return()=>clearInterval(timer);},[ready,name,junior,board,pythonProject,circuitProject,circuitLibrary,spiceProject,openingProject,saving]);
 useEffect(()=>{const receive=async event=>{if(event.origin!==location.origin||event.data?.channel!=='duetblox')return;const frames=Array.from(document.querySelectorAll('iframe[data-duet-editor]'));if(!frames.some(frame=>frame.contentWindow===event.source)&&event.source!==iframe.current?.contentWindow)return;
  const {type,payload,requestId}=event.data;if(type==='changed'&&event.source===iframe.current?.contentWindow){scratchEdits.current.seq++;saveScratchSoon();}if(type==='ready'&&event.source===iframe.current?.contentWindow){guardLeaving();const pending=pendingProject.current;try{if(pending){await replaceScratchProject((command,args)=>sendEditor(iframe.current,command,args),pending);pendingProject.current=null;}}catch(error){if(pendingProject.current===pending)pendingProject.current=null;if(lastProject.current===pending)lastProject.current=null;try{await sendEditor(iframe.current,'resetProject');const recovered=await sendEditor(iframe.current,'saveProject');lastProject.current=recovered.base64;const saved=await readRecord('current-workspace');if(saved)await writeRecord('current-workspace',{...saved,sb3:recovered.base64,updatedAt:Date.now()});}catch(recovery){notify(st('nScratchRecovery',{e:recovery.message}));}notify(st('nScratchLoad',{e:error.message}));}finally{hardwareSuspended.current=false;editorReady.current=true;setReady(true);for(const waiter of editorWaiters.current.splice(0))waiter.resolve();}}
  if(type==='status'&&payload?.stopped===true){if(event.source===iframe.current?.contentWindow)hardwareSuspended.current=false;if(event.source===iframe.current?.contentWindow&&virtualBoard.enabled)virtualBoard.stop().catch(notify);else if(boardService.getState().status==='connected')boardService.stop().catch(notify);}
  if(type==='extensionRequest'){try{let result;if(['ml','sound','pose','text','numbers','objects'].includes(payload.extension))result=await ({ml:imageModel,sound:soundModel,pose:poseModel,text:textModel,numbers:numbersModel,objects:objectModel}[payload.extension]).rpc(payload.method,payload.args);else if(payload.extension==='data')result=dataListRpc(payload.method,payload.args);else if(payload.extension==='classroom')result=await classroomService.rpc(payload.method,payload.args);else if(payload.extension==='hardware'){if(destinationLock.current||hardwareSuspended.current)throw new Error(st('eBoardPaused'));result=await dispatchHardware({method:payload.method,args:payload.args||[],sourceIsNormal:event.source===iframe.current?.contentWindow,virtualBoard,realService:boardService});}else throw new Error(st('eUnknownExt'));event.source.postMessage({channel:'duetblox',requestId,type:'extensionResult',payload:{result}},event.origin);}catch(e){notify(e);event.source.postMessage({channel:'duetblox',requestId,type:'extensionResult',payload:{error:e.message}},event.origin);}}
  if(type==='extensionError')notify(payload?.message||st('nExtError'));
  if(type==='warning')notify(payload?.message||st('nCheckProgram'));
  if(type==='error'&&!requestId)notify(payload?.message||payload?.error||st('nEditorError'));};window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive);},[]);
 const getScratch=async()=>{let project;if(editorReady.current){const result=await editorCommand('getProject');project=result.project;}else{const saved=lastProject.current||pendingProject.current;if(!saved)throw new Error(st('eOpenBlocksCreate'));project=await validateScratchArchive(saved,{base64:true});}return {...project,duetbloxModels:{numbers:await numbersModel.exportArtifact()}};};
 // Build 17: the Blocks project (.sb3) and a picture of its stage, and the Python project (.py), for "Hand in to my LMS"
 const blocksWork=async()=>{await ensureEditorReady();const result=await editorCommand('saveProject');const shot=await grabCanvas(scratchStageCanvas(iframe.current));return {title:name,files:[{name:fileName(name,'sb3'),blob:new Blob([base64Bytes(result.base64)],{type:'application/zip'})}],shot};};
 const pythonWork=async()=>({title:pythonProject.name,files:[{name:fileName(pythonProject.name,'py','my-program'),blob:new Blob([pythonProject.code||''],{type:'text/plain'})}],shot:null});
 const useExtension=async id=>{if(!requireFull())return;try{await go('blocks');await ensureEditorReady();await editorCommand('addExtension',{id});}catch(e){notify(e);}};
 const openVirtualLab=async(boardId=board)=>{if(!requireFull())return;if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;try{if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error(st('eDisconnectLab'));await go('blocks');await ensureEditorReady();await changeDestination(async()=>{virtualBoard.enable({boardId});setBoard(boardId);await editorCommand('addExtension',{id:'duetHardware'});});}catch(e){notify(e);}};
 const enableCircuit=async()=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;destinationLock.current=true;setDestinationBusy(true);try{if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error(st('eDisconnectCircuit'));await ensureEditorReady();await editorCommand('stopAll');if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error(st('eDisconnectCircuit'));virtualBoard.enable();setBoard(virtualBoard.getCircuit().boardId);hardwareSuspended.current=false;}catch(error){notify(error);}finally{destinationLock.current=false;setDestinationBusy(false);}};
 const addCodingStarter=async kind=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);try{await editorCommand('stopAll');const previous=await editorCommand('saveProject');const zip=await JSZip.loadAsync(previous.base64,{base64:true});const data=addStarter(JSON.parse(await zip.file('project.json').async('string')),kind,board);zip.file('project.json',JSON.stringify(data.project));const base64=await zip.generateAsync({type:'base64'});await replaceScratchProject(editorCommand,base64,()=>writeRecord('current-workspace',{projectId:projectId.current,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:base64,updatedAt:Date.now()}));lastProject.current=base64;if(kind==='blink'||kind==='sensor'){virtualBoard.setBoard(board);if(!virtualBoard.getCircuit().components.length)virtualBoard.loadStarter(kind==='blink'?'led':'sensor');}await editorCommand('showBlock',{blockId:'start',targetName:data.name});notify(kind==='motion'?st('nStarterMotion',{name:data.name}):st('nStarterBoard',{name:data.name,pin:data.pin}));}catch(e){notify(e);}finally{workspaceOperation.current=false;setOpeningProject(false);}};
 const restartEditor=async()=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;workspaceOperation.current=true;workspaceEpoch.current++;destinationLock.current=true;setDestinationBusy(true);hardwareSuspended.current=true;const saved=lastProject.current;try{if(boardService.getState().status==='connected')await boardService.stop();virtualBoard.disable();hardwareSuspended.current=true;editorReady.current=false;setReady(false);pendingProject.current=saved;for(const waiter of editorWaiters.current.splice(0))waiter.reject(new Error(st('eEditorRestarted')));setEditorGeneration(value=>value+1);notify(st('nRestarting'));}catch(e){notify(e);}finally{workspaceOperation.current=false;destinationLock.current=false;setDestinationBusy(false);}};
 // Build one complete archive for explicit saves and pre-replacement recovery.
 const captureWorkspace=async(id=projectId.current)=>{
  let sb3=lastProject.current;
  if(editorReady.current){const result=await editorCommand('saveProject');sb3=result.base64;lastProject.current=sb3;}
  const manifest={kind:'duetblox-project',version:5,projectId:id,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,updatedAt:Date.now()};
  const zip=new JSZip();zip.file('duetblox.json',JSON.stringify(manifest));if(sb3)zip.file('project.sb3',sb3,{base64:true});
  for(const [kind,service,prefix] of models){const dataset=service.dataset||await readRecord(`${kind}-dataset`);if(dataset)zip.file(`${prefix}dataset.json`,JSON.stringify(dataset));addModelToZip(zip,await service.exportArtifact(),prefix);if(['image','sound','pose'].includes(kind)){const evaluation=service.evaluationDataset!==undefined?service.evaluationDataset:await readRecord(`${kind}-evaluation`);if(evaluation)zip.file(`${prefix}evaluation.json`,JSON.stringify(evaluation));}}
  return {manifest,sb3,blob:await zip.generateAsync({type:'blob'})};
 };
 const preserveWorkspace=async()=>{
  const {manifest,blob}=await captureWorkspace();try{await parseWorkspace(await blob.arrayBuffer());}catch(error){throw new Error(st('ePreserveFix',{e:error.message}));}const records=[{...manifest,id:crypto.randomUUID(),blob},...recoveries];
  // If the copy cannot be persisted, abort replacement rather than lose the old work.
  try{await writeRecord('workspace-recovery',records);}catch(error){throw new Error(st('ePreserveStore',{e:error.message}));}setRecoveries(records);
 };
 const startActivity=async(lessonId,circuitRequest=null,{character='zuni'}={})=>{
  const plan=circuitRequest?{type:'scratch',kind:circuitRequest.kind,circuitRequest}:ACTIVITY_STARTERS[lessonId];
  if(plan&&!starterAllowed(plan)){requireFull();return false;} // the app's demo opens the Titli Blocks starters only
  if(!plan||!restored||workspaceOperation.current||hardwareBusy||destinationLock.current||modelBusy)return false;
  workspaceOperation.current=true;destinationLock.current=true;workspaceEpoch.current++;setOpeningProject(true);setMessage('');const locks=new Map();let committed=false;
  try{
   const hardware=plan.type==='scratch'&&['blink','sensor','button','traffic'].includes(plan.kind);
   const connected=()=>['connected','connecting','disconnecting'].includes(boardService.getState().status);
   if(hardware&&connected())throw new Error(st('eDisconnectLesson'));
   for(const [,service] of models)locks.set(service,service.beginWorkspaceImport());
   if(editorReady.current)await editorCommand('stopAll');
   const stage=document.querySelector('iframe[data-duet-editor="junior"]');if(stage)await sendEditor(stage,'stopAll');
   if(boardService.getState().status==='connected')await boardService.stop();
   virtualBoard.disable();
   if(plan.type==='scratch'){await ensureEditorReady();await editorCommand('stopAll');}
   await preserveWorkspace();
   if(plan.type==='scratch'){setPage('blocks');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await editorCommand('resizeEditor');}
   const next={...latestWorkspace.current,sb3:lastProject.current,updatedAt:Date.now()};delete next.busy;
   const records=[];let scratch,modelEntry,dataset;
   if(plan.type==='junior')next.junior=plan.variant==='decisions'?decisionStory():juniorStarter(character);
   if(plan.type==='python')next.python=timesTableStarter();
   if(plan.type==='dataset'){
    modelEntry=models.find(([kind])=>kind===plan.mode);
    dataset=plan.mode==='text'?exampleTextDataset():imageLessonDataset();
    const previousDataset=modelEntry[1].dataset||await readRecord(`${plan.mode}-dataset`);
    records.push([`${plan.mode}-dataset`,dataset],[`${plan.mode}-model`,null],[`${plan.mode}-dataset-recovery`,previousDataset?{version:1,dataset:previousDataset,savedAt:Date.now()}:null]);
    if(plan.mode==='image')records.push(['image-evaluation',null]);
   }
   if(plan.type==='scratch'){
    const boardId=circuitRequest?.circuit.boardId||(hardware?'arduino-uno':board);
    if(hardware&&connected())throw new Error(st('eDisconnectLesson2'));
    const previous=await editorCommand('saveProject'),zip=await JSZip.loadAsync(previous.base64,{base64:true});
    scratch=lessonScratch(JSON.parse(await zip.file('project.json').async('string')),plan.kind,boardId);
    zip.file('project.json',JSON.stringify(scratch.project));next.sb3=await zip.generateAsync({type:'base64'});
    if(hardware){
     next.board=boardId;
     const circuit=circuitRequest?validateCircuit(circuitRequest.circuit):(plan.kind==='traffic'?trafficCircuit():createStarterCircuit(plan.circuit||'blank',boardId));
     next.circuit=circuit;next.circuitLibrary=validateCircuitLibrary({...virtualBoard.getCircuitLibrary(),activeBoardId:boardId,circuits:{...virtualBoard.getCircuitLibrary().circuits,[boardId]:circuit}});
    }
   }
   records.unshift(['current-workspace',next]);
   if(plan.type==='scratch')await replaceScratchProject(editorCommand,next.sb3,()=>writeRecords(records));else await writeRecords(records);
   committed=true;
   if(modelEntry){
    const [,service,,event]=modelEntry;await service.clear(locks.get(service),{persist:false});service.dataset=dataset;
    if(plan.mode==='image')service.evaluationDataset=null;
    window.dispatchEvent(new Event(event));if(plan.mode==='image')window.dispatchEvent(new Event('duetblox:evaluation-import'));
    setRequestedMLMode({mode:plan.mode,request:crypto.randomUUID()});setPage('ml');
   }else if(plan.type==='junior'){setJunior(next.junior);setPage('junior');}
   else if(plan.type==='python'){setPythonProject(next.python);setPythonWorkspaceRevision(value=>value+1);setPage('python');}
   else {
    lastProject.current=next.sb3;pendingProject.current=null;
    if(hardware){virtualBoard.setCircuitLibrary(next.circuitLibrary);clearCircuitHistory(virtualBoard);setBoard(next.board);if(!connected())virtualBoard.enable({boardId:next.board});}
    hardwareSuspended.current=false;setPage('blocks');
    try{await editorCommand('showBlock',{blockId:'start',targetName:scratch.name});}catch{/* Highlighting does not roll back an already saved activity. */}
   }
   if(!circuitRequest)startLessonGuide(lessonId);
   notify(st('nActivityReady'));return true;
  }catch(error){if(plan.type==='scratch'&&!committed)setPage(page,{replace:true});notify(error);return false;}
  finally{for(const [service,token] of locks)service.endWorkspaceImport(token);workspaceOperation.current=false;destinationLock.current=false;setOpeningProject(false);}
 };
 // A KG lesson opened in the full Titli Blocks editor (teacher area of the KG course). Same safety as a lesson
 // starter: the current workspace is kept as a recovery copy before the Junior story is replaced.
 const openJuniorProject=async project=>{
  if(!restored||workspaceOperation.current||hardwareBusy||destinationLock.current||modelBusy)return false;
  workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);
  try{const junior=parseJuniorProject(project);const stage=document.querySelector('iframe[data-duet-editor="junior"]');if(stage)await sendEditor(stage,'stopAll');await preserveWorkspace();const next={...latestWorkspace.current,junior,sb3:lastProject.current,updatedAt:Date.now()};delete next.busy;await writeRecord('current-workspace',next);setJunior(junior);setPage('junior');notify(st('nKgOpen'));return true;}
  catch(error){notify(error);return false;}finally{workspaceOperation.current=false;setOpeningProject(false);}
 };
 const startJuniorStarter=()=>startActivity('junior-story');
 const startCircuitLesson=request=>startActivity(request.id,request);
 const save=async(copy=false)=>{if(!restored||workspaceOperation.current||hardwareBusy)return;workspaceOperation.current=true;workspaceEpoch.current++;const locks=new Map();setSaving(true);try{
  for(const [,service] of models)locks.set(service,service.beginOperation('Saving workspace…'));
  const id=copy?crypto.randomUUID():projectId.current;const {manifest,sb3,blob}=await captureWorkspace(id);
  try{await parseWorkspace(await blob.arrayBuffer());}catch(error){throw new Error(st('eBeforeSave',{e:error.message}));}
  const records=saveLibraryProject(projects,{...manifest,id,blob});
  try{await writeRecords([['projects',records],['current-workspace',{...manifest,sb3}]]);}catch(error){downloadBlob(blob,`${name.replace(/[^\w\- ]/g,'').trim()||'DUET Jugnu project'}.duet`);notify(st('nDownloadedNotSaved',{e:error.message}));return;}projectId.current=id;setProjects(records);
  // the app keeps the project in My projects; its Download button saves a .duet file through Android's save screen
  if(!ANDROID)downloadBlob(blob,`${name.replace(/[^\w\- ]/g,'').trim()||'DUET Jugnu project'}.duet`);notify(ANDROID?(copy?st('appCopySaved'):st('appUpdated')):(copy?st('nCopySaved'):st('nUpdated')));
 }catch(e){notify(e);}finally{for(const [service,token] of locks)service.endOperation(token);workspaceOperation.current=false;setSaving(false);}};
 const moveProject=async(id,deleted)=>{if(workspaceOperation.current)return;workspaceOperation.current=true;try{const records=setProjectDeleted(projects,id,deleted);await writeRecord('projects',records);setProjects(records);notify(deleted?st('nTrashed'):st('nRestored'));}catch(error){notify(error);}finally{workspaceOperation.current=false;}};
 const openBlob=async(file,filename=file.name,libraryId)=>{if(!restored||workspaceOperation.current||destinationLock.current)return;if(filename?.toLowerCase().endsWith('.sb3')&&!requireFull())return;if(hardwareBusy){notify(st('nWaitBoard'));return;}workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);const candidates=new Map(),operations=new Map();const nextProjectId=libraryId||crypto.randomUUID();let importError;try{
   if(file.size>100*1024*1024)throw new Error(st('eTooBig'));
   if(virtualBoard.enabled){await editorCommand('stopAll');virtualBoard.disable();hardwareSuspended.current=false;}
   for(const [,service] of models)operations.set(service,service.beginWorkspaceImport());
   if(filename?.toLowerCase().endsWith('.sb3')){
    const bytes=new Uint8Array(await file.arrayBuffer());await validateScratchArchive(bytes);const base64=bytesBase64(bytes),nextName=filename.replace(/\.sb3$/i,'');await ensureEditorReady();await preserveWorkspace();
    await replaceScratchProject(editorCommand,base64,()=>writeRecord('current-workspace',{projectId:nextProjectId,name:nextName,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:base64,updatedAt:Date.now()}));
    projectId.current=nextProjectId;pendingProject.current=null;lastProject.current=base64;setName(nextName);setPage('blocks');notify(st('nScratchOpened'));return;
   }
   const data=await parseWorkspace(await file.arrayBuffer());
   for(const [kind,service] of models){const section=kind==='image'?data:data[kind];if(section.model)candidates.set(service,await service.prepareArtifact(section.model));}
   if(data.sb3&&!editorReady.current)await ensureEditorReady();
   await preserveWorkspace();
   if(boardService.getState().status==='connected')await boardService.disconnect();
   const stage=document.querySelector('iframe[data-duet-editor="junior"]');if(stage)await sendEditor(stage,'stopAll');
   const records=[['current-workspace',{projectId:nextProjectId,name:data.name,junior:data.junior,board:data.board,python:data.python,circuit:data.circuit,circuitLibrary:data.circuitLibrary,spice:data.spice,sb3:data.sb3,updatedAt:Date.now()}]];
   for(const [kind] of models){const section=kind==='image'?data:data[kind];records.push([`${kind}-model`,section.model],[`${kind}-dataset`,section.dataset],[`${kind}-dataset-recovery`,null]);if(['image','sound','pose'].includes(kind))records.push([`${kind}-evaluation`,section.evaluation||null]);}
   const persist=()=>writeRecords(records);
   if(editorReady.current)await replaceScratchProject(editorCommand,data.sb3,persist);else await persist();
   // Candidates are validated and storage committed. Only now release old models.
   for(const [kind,service] of models){const section=kind==='image'?data:data[kind];if(candidates.has(service)){await service.replaceModel(candidates.get(service));candidates.delete(service);}else await service.clear(operations.get(service),{persist:false});service.dataset=section.dataset;if(['image','sound','pose'].includes(kind))service.evaluationDataset=section.evaluation||null;}
   projectId.current=nextProjectId;pendingProject.current=editorReady.current?null:data.sb3;lastProject.current=data.sb3;setName(data.name);setJunior(data.junior);setPythonProject(data.python);setSpiceProject(data.spice);virtualBoard.setCircuitLibrary(data.circuitLibrary);clearCircuitHistory(virtualBoard);setPythonWorkspaceRevision(value=>value+1);setBoard(data.board);setPage('home');
   for(const [,,,event] of models)window.dispatchEvent(new Event(event));window.dispatchEvent(new Event('duetblox:evaluation-import'));notify(st('nJugnuOpened'));
  }catch(e){importError=e;for(const [service,candidate] of candidates)service.disposeModel(candidate);notify(e);}finally{for(const [service,operation] of operations)service.endWorkspaceImport(operation,importError);workspaceOperation.current=false;setOpeningProject(false);}};

 return <div className={`app ${page==='blocks'||page==='junior'||page==='pyblocks'||page==='challenge'?'editor-mode':''} ${page==='junior'?'junior-focus':''} ${page==='kg'?'kg-focus':''} ${FIT_PAGES.has(page)?'fit-screen':''}`}><aside className="sidebar"><button className="brand" onClick={()=>go('home')} aria-label={st('brandLabel')}><img src={appPath('/favicon.svg')} alt=""/><span>DUET<span className="brand-light"> {st('wordJugnu')}</span><small>{st('tagline')}</small></span></button><div className="workspace-label">{st('yourWorkspace')}</div><nav aria-label={st('navLabel')}>{navItems.map(([id,,Icon])=>{const label=st('nav_'+id),locked=!full&&!FREE_PAGES.has(id);return <React.Fragment key={id}>{id==='ml'&&<div className="workspace-nav-heading">{st('moreToExplore')}</div>}<button className={`nav-item ${page===id?'active':''} ${locked?'nav-locked':''}`} onClick={()=>go(id)} title={locked?st('appFullTitle'):label} aria-label={locked?`${label} · ${st('appFull')}`:label} aria-current={page===id?'page':undefined}><Icon size={20}/><span>{label}</span>{locked&&<Lock size={13} className="nav-lock" aria-hidden="true"/>}</button></React.Fragment>;})}</nav><div className="sidebar-bottom">{ANDROID&&!full&&<button className="nav-item app-code-button" onClick={openCodeScreen} title={st('appCodeBtnTitle')} aria-label={st('appCodeBtnTitle')}><Lock size={19}/><span>{st('appCodeBtn')}</span><small className="app-demo-badge">{st('appDemoBadge')}</small></button>}<div className="local-badge"><Save size={16}/><span>{st('backupBadge')}</span></div><button className="nav-item" aria-label={st('helpAbout')} title={st('helpAbout')} onClick={()=>setHelp(true)}><HelpCircle size={19}/><span>{st('helpAbout')}</span></button><span className="build-label">{st('buildLabel')}</span></div></aside><div className="app-main"><header className="topbar"><div className="breadcrumb"><span>{st('nav_'+page)}</span><i>/</i><input aria-label={st('projectName')} disabled={!restored||openingProject||saving} value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></div><div className="topbar-actions"><LangSwitch/>{(modelState.camera||poseState.camera||soundState.microphone)&&<button className="camera-indicator" onClick={()=>{imageModel.stopCamera();soundModel.stopInput();poseModel.stopInput();}} title={st('stopInputs')}><Camera size={15}/> {soundState.microphone?st('micOn'):st('camOn')} <X size={13}/></button>}<button className="button ghost" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>fileInput.current.click()}><FolderOpen size={16}/> {st('open')}</button><button className="button primary" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy||['loading','training','extracting'].includes(modelState.phase)} onClick={()=>save(false)}><Save size={16}/>{saving?st('saving'):st('saveProject')}</button><button className="button ghost save-copy-button" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>save(true)}>{st('saveCopy')}</button><input ref={fileInput} type="file" accept=".duet,.sb3" hidden onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)openBlob(file);}}/></div></header>
 {localSave.errors.length>0&&<aside className="workspace-save-warning" role="alert"><p><strong>{st('saveFailedTitle')}</strong> {st('saveFailedBody')}</p><button className="button secondary" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>save(false)}>{st('downloadBackup')}</button></aside>}
 <main className="main-content" inert={!restored||openingProject||saving||destinationBusy?'':undefined}>
 {page==='learn'&&<LearnCenter onNavigate={go} onStartStarter={startActivity} busy={openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/>}
 {page==='offline'&&!ANDROID&&<OfflineCenter/>}
 {page==='circuits'&&<CircuitLab onStartLesson={startCircuitLesson} busy={openingProject||saving||modelBusy||hardwareBusy||destinationBusy} service={virtualBoard} disabled={destinationBusy||hardwareBusy||openingProject||saving} onStatus={notify} onUseBlocks={()=>openVirtualLab(virtualBoard.getCircuit().boardId)} onEnable={enableCircuit} boardLocked={['connected','connecting','disconnecting'].includes(boardConnection.status)} onBoardChange={changeCodingBoard}/>}
 <div className="fit-page" hidden={page!=='spice'}><SpiceStudio project={spiceProject} onProjectChange={setSpiceProject} onStatus={notify} active={page==='spice'&&!openingProject&&!saving}/></div>
 {page==='home'&&<div className="home-page"><div className="home-intro"><div><div className="eyebrow">{st('homeEyebrow')}</div><h1>{st('homeTitleA')}<br/><span>{st('homeTitleB')}</span></h1><p>{st('homeLead')}</p></div><ZuniWelcome onStart={()=>startActivity('junior-story',null,{character:'zuni'})} busy={!restored||openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/></div><StudentStart onStartStory={startJuniorStarter} onLearn={()=>go('learn')} onCircuits={()=>go('circuits')} busy={!restored||openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/><button className="home-learn pyblocks-banner kg-banner" onClick={()=>go('kg')}><Baby size={24}/><div><strong>{st('kgBannerTitle')}</strong><p>{st('kgBannerBody')}</p></div><span className="button primary">{st('kgBannerBtn')} <ArrowRight size={16}/></span></button><button className="home-learn pyblocks-banner" onClick={()=>go('pyblocks')}><Turtle size={24}/><div><strong>{st('pybBannerTitle')}</strong><p>{st('pybBannerBody')}</p></div><span className="button primary">{st('pybBannerBtn')} <ArrowRight size={16}/></span></button><div className="section-heading"><h2>{st('openWorkspace')}</h2><span>{st('continueWork')}</span></div><div className="creation-cards"><button className="creation-card junior-card" onClick={()=>go('junior')}><div className="card-visual junior-visual"><span><Play size={25} fill="currentColor"/></span><span><ArrowRight size={28}/></span><span><Sparkles size={26}/></span></div><div className="card-meta"><span className="pill">{st('cardJuniorPill')}</span><ArrowUpRight size={22}/></div><h2>{st('nav_junior')}</h2><p>{st('cardJuniorA')}<br/>{st('cardJuniorB')}</p><span className="card-link">{st('cardJuniorLink')} <ArrowRight size={16}/></span></button><button className="creation-card blocks-card" onClick={()=>go('blocks')}><div className="card-visual blocks-visual"><span>{st('visWhen')} <Play size={14} fill="currentColor"/> {st('visClicked')}</span><span>{st('visMove').split('{n}')[0]}<b>10</b>{st('visMove').split('{n}')[1]}</span><span>{st('visSay')} <b>{st('visHello')}</b></span></div><div className="card-meta"><span className="pill">{st('cardBlocksPill')}</span><ArrowUpRight size={22}/></div><h2>{st('nav_blocks')}</h2><p>{st('cardBlocksA')}<br/>{st('cardBlocksB')}</p><span className="card-link">{st('cardBlocksLink')} <ArrowRight size={16}/></span></button><button className="creation-card ml-card" onClick={()=>go('ml')}><div className="card-visual ml-visual"><div><span>●</span><span>■</span><span>▲</span></div><BrainCircuit size={49}/><div className="mini-bars"><i/><i/><i/></div></div><div className="card-meta"><span className="pill">{st('cardMlPill')}</span><ArrowUpRight size={22}/></div><h2>{st('nav_ml')}</h2><p>{st('cardMlA')}<br/>{st('cardMlB')}</p><span className="card-link">{st('cardMlLink')} <ArrowRight size={16}/></span></button></div><div className="hardware-banner"><div className="banner-icon"><Cpu size={33}/></div><div><span className="eyebrow">{st('hwEyebrow')}</span><h3>{st('hwTitle')}</h3><p>{st('hwBody')}</p></div><button className="button secondary" onClick={()=>go('boards')}>{st('hwBtn')} <ArrowRight size={16}/></button></div>{!ANDROID&&<a className="hardware-banner lab-banner" href="https://duetpower.in/robotics/lab/" target="_blank" rel="noopener"><div className="banner-icon"><Shapes size={33}/></div><div><span className="eyebrow">{st('labEyebrow')}</span><h3>{st('labTitle')}</h3><p>{st('labBody')}</p></div><span className="button secondary">{st('labBtn')} <ArrowUpRight size={16}/></span></a>}<div className="home-footer"><span><Check size={15}/> {st('footNoAccount')}</span><span><Check size={15}/> {st('footOnDevice')}</span><span><Check size={15}/> {st('footScratch')}</span></div></div>}
 <div className={`editor-panel ${page==='blocks'?'visible':''}`} hidden={page!=='blocks'}>{editorStarted&&<><CodingTools extraAction={<HandInButton getWork={blocksWork} onStatus={notify} disabled={!ready||destinationBusy||openingProject||saving} className="studio-handin"/>} onAddStarter={addCodingStarter} onRestartEditor={restartEditor} getHardwareProject={getScratch} modelRevision={numbersState} iframe={iframe} ready={ready} active={page==='blocks'} boardId={board} onBoardChange={changeCodingBoard} boardLocked={hardwareBusy||destinationBusy||['connected','connecting','disconnecting'].includes(boardConnection.status)} onOpenBoards={()=>go('boards')} onStatus={notify} virtualBoard={virtualBoard} simulationEnabled={simulationEnabled} destinationBusy={destinationBusy} onSimulationChange={setSimulation} onVirtualStop={()=>virtualAction('stop')} onVirtualReset={()=>virtualAction('reset')} connected={boardConnection.status==='connected'}/>{!ready&&<div className="editor-loading"><div className="spinner"/><h2>{st('openingStudio')}</h2><p>{st('loadingScratch')}</p></div>}<iframe key={editorGeneration} ref={iframe} title={st('blockEditorTitle')} data-duet-editor="normal" src={scratchEntryURL('?studio=1')} allow="camera; microphone; serial"/></>}</div>
 {page==='kg'&&<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>{st('openingKG')}</h2></div>}><KGCourse onExit={()=>go('home')} onOpenJunior={openJuniorProject}/></React.Suspense>}
 {page==='challenge'&&<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>{st('openingChallenge')}</h2></div>}><ChallengeStudio active={!openingProject&&!saving}/></React.Suspense>}
 {(pyblocksOpened||page==='pyblocks')&&<div style={{display:page==='pyblocks'?'contents':'none'}}>{/* stays mounted once opened, so Python does not reload after a visit to another page */}<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>{st('openingPyb')}</h2><p>{st('loadingPyb')}</p></div>}><PyBlocksStudio active={page==='pyblocks'&&!openingProject&&!saving} onStatus={notify}/></React.Suspense></div>}
 <div className="fit-page python-page" hidden={page!=='python'}><div className="handin-bar"><HandInButton getWork={pythonWork} onStatus={notify} disabled={openingProject||saving}/></div><PythonStudio key={pythonWorkspaceRevision} project={pythonProject} onProjectChange={setPythonProject} active={page==='python'&&!openingProject&&!saving} onStatus={notify}/></div>
 {page==='classroom'&&(ANDROID?<AppNote kind="classroom" icon={BookOpen}/>:<ClassroomPanel onStatus={notify} onUseBlocks={()=>useExtension('duetClassroom')}/>)}
 {page==='junior'&&<JuniorEditor project={junior} onProjectChange={setJunior} onExit={()=>go('home')} onNavigate={go} onOpenKG={()=>go('kg')} onSaveWorkspace={()=>save(false)} onOpenWorkspace={()=>fileInput.current?.click()} workspaceBusy={destinationBusy||hardwareBusy||openingProject||saving||modelBusy} inputStatus={(modelState.camera||poseState.camera||soundState.microphone)?(soundState.microphone?st('micOn'):st('camOn')):null} onStopInput={()=>{imageModel.stopCamera();soundModel.stopInput();poseModel.stopInput();}}/>}
 <div className="fit-page" hidden={page!=='ml'}><MLWorkspace requestedMode={requestedMLMode} visible={page==='ml'} active={['ml','blocks','junior'].includes(page)} onUseModel={useExtension} onStatus={notify}/></div>
 <div className="fit-page" hidden={page!=='boards'}>{ANDROID?<AppNote kind="boards" icon={Cpu} onAction={()=>{try{virtualBoard.setBoard(board);go('circuits');}catch(error){notify(error);}}}/>:<BoardPanel onTryVirtual={()=>{try{virtualBoard.setBoard(board);go('circuits');}catch(error){notify(error);}}} active={page==='boards'} selected={board} onSelect={setBoard} getScratchProject={getScratch} onBusyChange={setHardwareBusy} onUseBlocks={()=>useExtension('duetHardware')} onStatus={notify}/>}</div>
 {page==='projects'&&<ProjectLibrary projects={projects} recoveries={recoveries} onOpen={openBlob} onImport={()=>fileInput.current.click()} onCreate={()=>go('blocks')} onSaveCopy={()=>save(true)} onDelete={moveProject} busy={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy}/>}

 </main>{!openingProject&&!saving&&page!=='kg'&&<LessonCompanion page={page} onNavigate={go} onOpenLearn={()=>go('learn')}/>}<footer className="statusbar">{ANDROID?<span className="offline-status app-offline"><Check size={14}/>{st('appOffline')}</span>:<OfflineStatus onOpen={()=>go('offline')}/>}<span className="browser-save-status" role="status" aria-label={st('saveStatusLabel')} data-failed={localSave.errors.length>0} title={st('saveStatusTitle')}>{!restored?st('stOpening'):localSave.errors.length?st('stFailed'):localSave.pending?st('stSaving'):localSave.lastSavedAt?st('stOk'):st('stWaiting')}</span></footer></div>{(openingProject||saving)&&<div className="modal-backdrop"><section className="modal" role="status" aria-live="polite"><div className="spinner"/><h2>{openingProject?st('openingProject'):st('savingProject')}</h2><p>{st('pleaseWait')}</p></section></div>}{destinationBusy&&!openingProject&&!saving&&<div className="workspace-switch-status" role="status"><span className="spinner"/> {st('preparing')}</div>}{message&&<div className="toast" role="status">{message}<button onClick={()=>setMessage('')} aria-label={st('dismiss')}><X size={16}/></button></div>}
 <Dialog open={Boolean(restoreError)} labelledBy="workspace-restore-title" className="modal"><h2 id="workspace-restore-title">{st('restoreTitle')}</h2><p>{st('restoreBody')}</p><p role="alert">{restoreError?.key?st(restoreError.key):restoreError?.text}</p><button className="button primary" onClick={()=>setRestoreAttempt(value=>value+1)}>{st('restoreRetry')}</button></Dialog>
 <Dialog open={help} onClose={()=>setHelp(false)} labelledBy="about-title" className="modal"><button className="modal-close icon-button" aria-label={st('closeHelp')} onClick={()=>setHelp(false)}><X/></button><div className="eyebrow">{st('helpEyebrow')}</div><h2 id="about-title">{st('helpTitle')}</h2><p>{st('helpBody')}</p><ul className="help-list"><li>{st(ANDROID?'appHelp1':'help1')}</li><li>{st(ANDROID?'appHelp2':'help2')}</li><li>{st(ANDROID?'appHelp3':'help3')}</li><li>{st('help4')}</li><li>{st('help5')}</li></ul><a href={appPath('/source/duetblox-source.zip')} download className="button secondary"><Download size={16}/> {st('downloadSource')}</a><br/><a href={appPath('/source/')} target="_blank" rel="noreferrer" className="text-button">{st('allSource')}</a><br/><a href={appPath('/THIRD_PARTY_NOTICES.txt')} target="_blank" rel="noreferrer" className="text-button">{st('licences')} <ArrowUpRight size={15}/></a><p className="hint">{st('independent')}</p></Dialog>
 </div>;
}

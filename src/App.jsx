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
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Home,Shapes,Blocks,BrainCircuit,Cpu,FolderOpen,Plus,ArrowUpRight,ArrowRight,Upload,Download,HelpCircle,ChevronDown,Check,Camera,Code2,X,Save,BookOpen,Play,Sparkles,Turtle,Trophy,Baby} from 'lucide-react';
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
import {parseWorkspace,validateScratchArchive,replaceScratchProject} from './workspace';
// Python Blocks (Blockly + turtle drawing) loads only when its page opens.
const PyBlocksStudio=React.lazy(()=>import('./pyblocks/PyBlocksStudio.jsx'));
const ChallengeStudio=React.lazy(()=>import('./challenge/ChallengeStudio.jsx')); // the DUET STEM Challenge (Build 9)
const KGCourse=React.lazy(()=>import('./kg/KGCourse.jsx')); // DUETBlox Junior KG picture course (Build 10): Nursery, LKG, UKG
const models=[['image',imageModel,'ml/','duetblox:dataset-import'],['sound',soundModel,'ml/sound/','duetblox:sound-dataset-import'],['pose',poseModel,'ml/pose/','duetblox:pose-dataset-import'],['text',textModel,'ml/text/','duetblox:text-dataset-import'],['numbers',numbersModel,'ml/numbers/','duetblox:numbers-dataset-import'],['objects',objectModel,'ml/objects/','duetblox:objects-dataset-import']];
const nav=[['home','Workspace',Home],['junior','Titli Blocks',Shapes],['kg','KG picture course',Baby],['blocks','Blocks',Blocks],['learn','Learn step by step',BookOpen],['projects','My projects',FolderOpen],['ml','ML Studio',BrainCircuit],['boards','Boards & robots',Cpu],['circuits','Circuit Lab',Cpu],['python','Python',Code2],['pyblocks','Python Blocks',Turtle],['challenge','Challenge',Trophy],['spice','Analog / SPICE',Code2],['classroom','Classroom',BookOpen],['offline','Offline',Download]];
export default function App(){
 const [requestedMLMode,setRequestedMLMode]=useState(null);
 const localSave=useSyncExternalStore(localWrites.subscribe,localWrites.snapshot,localWrites.snapshot);
 const [virtualBoard]=useState(()=>new CircuitBoardService());const [simulationEnabled,setSimulationEnabled]=useState(false);const [destinationBusy,setDestinationBusy]=useState(false);const destinationLock=useRef(false);const hardwareSuspended=useRef(false);
 const [circuitProject,setCircuitProject]=useState(emptyCircuit);const circuitRevision=useRef(-1);const [circuitLibrary,setCircuitLibrary]=useState(()=>virtualBoard.getCircuitLibrary());
 const [spiceProject,setSpiceProject]=useState(defaultSpiceProject);
 const [pythonProject,setPythonProject]=useState(defaultPythonProject);const [pythonWorkspaceRevision,setPythonWorkspaceRevision]=useState(0);
 const [editorGeneration,setEditorGeneration]=useState(0);
 const [page,setCurrentPage]=useState(initialWorkspacePage);const [restoreError,setRestoreError]=useState('');const [restoreAttempt,setRestoreAttempt]=useState(0);const projectId=useRef(crypto.randomUUID());const [recoveries,setRecoveries]=useState([]);const navigationHandler=useRef(null);const pendingNavigation=useRef(null);const [pyblocksOpened,setPyblocksOpened]=useState(false);useEffect(()=>{if(page==='pyblocks')setPyblocksOpened(true);},[page]);
 const setPage=(next,options)=>{if(next!==page)window.dispatchEvent(new Event('duetblox:workspace-navigation'));rememberWorkspacePage(next,options?.navigate===false?{replace:true}:options);setCurrentPage(next);};const [openingProject,setOpeningProject]=useState(false);const workspaceOperation=useRef(false);const workspaceEpoch=useRef(0);const editorReady=useRef(false);const editorWaiters=useRef([]);const [hardwareBusy,setHardwareBusy]=useState(false);const [boardConnection,setBoardConnection]=useState(boardService.getState());const [name,setName]=useState('My first project');const [junior,setJunior]=useState(makeJuniorProject);const [board,setBoard]=useState('arduino-uno');const [message,setMessage]=useState('');const [ready,setReady]=useState(false);const [editorStarted,setEditorStarted]=useState(false);const [help,setHelp]=useState(false);const [saving,setSaving]=useState(false);const [projects,setProjects]=useState([]);const [restored,setRestored]=useState(false);const iframe=useRef(null);const fileInput=useRef(null);const pendingProject=useRef(null);const lastProject=useRef(null);const scratchEdits=useRef({seq:0,saved:0,timer:0});const latestWorkspace=useRef(null);const modelState=useSyncExternalStore(imageModel.subscribe,imageModel.snapshot);const soundState=useSyncExternalStore(soundModel.subscribe,soundModel.snapshot);const poseState=useSyncExternalStore(poseModel.subscribe,poseModel.snapshot);const textState=useSyncExternalStore(textModel.subscribe,textModel.snapshot);const numbersState=useSyncExternalStore(numbersModel.subscribe,numbersModel.snapshot);const objectState=useSyncExternalStore(objectModel.subscribe,objectModel.snapshot);const modelBusy=objectState.busy||modelState.busy||soundState.busy||poseState.busy||textState.busy||numbersState.busy;
 useEffect(()=>boardService.subscribe(setBoardConnection),[]);
 useEffect(()=>{const unsubscribe=virtualBoard.subscribe(state=>{setSimulationEnabled(state.enabled);if(state.circuitRevision!==circuitRevision.current){circuitRevision.current=state.circuitRevision;setCircuitProject(virtualBoard.getCircuit());setCircuitLibrary(virtualBoard.getCircuitLibrary());}});return()=>{unsubscribe();virtualBoard.disable();};},[virtualBoard]);
 useEffect(()=>{if(!['connected','connecting','disconnecting'].includes(boardConnection.status)||!virtualBoard.enabled)return;hardwareSuspended.current=true;virtualBoard.disable();sendEditor(iframe.current,'stopAll').then(()=>{hardwareSuspended.current=false;}).catch(()=>{});setMessage('Virtual Board Lab stopped because a physical board connection started.');},[boardConnection.status,virtualBoard]);
 useEffect(()=>{
  let cancelled=false;setRestoreError('');for(const [,service] of models)service.restore();
  Promise.all([readRecord('current-workspace'),readRecord('projects'),readRecord('workspace-recovery')]).then(([saved,library,recovery])=>{
   if(cancelled)return;
   if(library!==undefined&&!Array.isArray(library)||recovery!==undefined&&!Array.isArray(recovery))throw new Error('The project library could not be read.');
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
  }).catch(error=>{if(!cancelled)setRestoreError(error.message||'Browser storage is unavailable.');});
  return()=>{cancelled=true;};
 },[restoreAttempt]);
 useEffect(()=>{const navigate=()=>navigationHandler.current?.(pageFromHash(window.location.hash)||'home',{navigate:false});window.addEventListener('popstate',navigate);const requested=pageFromHash(window.location.hash);if(requested&&requested!==page)navigate();else rememberWorkspacePage(page,{replace:true});return()=>window.removeEventListener('popstate',navigate);},[]);
 useEffect(()=>{if(!restored)return;const pending=pendingNavigation.current;pendingNavigation.current=null;if(pending)navigationHandler.current?.(pending.next,pending.options);},[restored]);
 useEffect(()=>{if(restored&&page==='blocks')setEditorStarted(true);},[restored,page]);
 useEffect(()=>{if(!restored||openingProject||saving)return;const epoch=workspaceEpoch.current;const timer=setTimeout(()=>{if(workspaceOperation.current||epoch!==workspaceEpoch.current)return;writeRecord('current-workspace',{projectId:projectId.current,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:lastProject.current,updatedAt:Date.now()}).catch(e=>setMessage(`Could not save locally: ${e.message}`));},600);return()=>clearTimeout(timer);},[name,junior,board,pythonProject,circuitProject,circuitLibrary,spiceProject,restored,openingProject,saving]);
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),7000);return()=>clearTimeout(timer);},[message]);
 useEffect(()=>{window.scrollTo({top:0,left:0,behavior:'instant'});},[page]);
 const notify=e=>setMessage(typeof e==='string'?e:e.message);
 const editorCommand=(type,payload)=>sendEditor(iframe.current,type,payload);
 const changeDestination=async(action)=>{if(destinationLock.current||workspaceOperation.current||hardwareBusy)return;destinationLock.current=true;setDestinationBusy(true);try{await editorCommand('stopAll');hardwareSuspended.current=false;await action();}catch(e){hardwareSuspended.current=true;if(virtualBoard.enabled)await virtualBoard.stop();notify(e);}finally{destinationLock.current=false;setDestinationBusy(false);}};
 const setSimulation=enabled=>changeDestination(async()=>{if(enabled){if(page!=='blocks'||!editorReady.current)throw new Error('Open Blocks and wait for the editor first.');if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error('Disconnect the physical board before using Virtual Board Lab.');virtualBoard.enable({boardId:board});await editorCommand('addExtension',{id:'duetHardware'});}else virtualBoard.disable();});
 const changeCodingBoard=id=>{if(['connected','connecting','disconnecting'].includes(boardService.getState().status)){notify('Disconnect the physical board before choosing another board.');return;}if(virtualBoard.enabled)return changeDestination(()=>{virtualBoard.setBoard(id);setBoard(id);});try{virtualBoard.setBoard(id);setBoard(id);}catch(error){notify(error);}};
 const virtualAction=action=>changeDestination(()=>virtualBoard[action]());
 const ensureEditorReady=()=>{if(editorReady.current)return Promise.resolve();setEditorStarted(true);return new Promise((resolve,reject)=>{const waiter={resolve:()=>{clearTimeout(timer);resolve();},reject:error=>{clearTimeout(timer);reject(error);}};const timer=setTimeout(()=>{editorWaiters.current=editorWaiters.current.filter(v=>v!==waiter);reject(new Error('The block editor is still loading. Try opening the project again.'));},60000);editorWaiters.current.push(waiter);});};
 const go=async(next,options)=>{
  if(!restored){if(options?.navigate===false)pendingNavigation.current={next,options};else rememberWorkspacePage(page,{replace:true});return false;}
  pendingNavigation.current=null;
  if(workspaceOperation.current||destinationLock.current){rememberWorkspacePage(page,{replace:true});return false;}
  const epoch=workspaceEpoch.current,leavingBlocks=page==='blocks'&&next!==page&&ready,leavingJunior=page==='junior'&&next!==page,leavingCircuit=page==='circuits'&&next!==page&&virtualBoard.enabled,leaving=leavingBlocks||leavingJunior||leavingCircuit;
  if(leaving){destinationLock.current=true;setDestinationBusy(true);}
  try{
   if(leavingCircuit){await editorCommand('stopAll');virtualBoard.disable();hardwareSuspended.current=false;}
   if(leavingJunior){
    const stage=document.querySelector('iframe[data-duet-editor="junior"]');
    try{if(stage)await sendEditor(stage,'stopAll',{},5000);}catch{notify('The Titli Blocks stage did not respond. Closing it keeps your editable story.');}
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
  const {type,payload,requestId}=event.data;if(type==='changed'&&event.source===iframe.current?.contentWindow){scratchEdits.current.seq++;saveScratchSoon();}if(type==='ready'&&event.source===iframe.current?.contentWindow){guardLeaving();const pending=pendingProject.current;try{if(pending){await replaceScratchProject((command,args)=>sendEditor(iframe.current,command,args),pending);pendingProject.current=null;}}catch(error){if(pendingProject.current===pending)pendingProject.current=null;if(lastProject.current===pending)lastProject.current=null;try{await sendEditor(iframe.current,'resetProject');const recovered=await sendEditor(iframe.current,'saveProject');lastProject.current=recovered.base64;const saved=await readRecord('current-workspace');if(saved)await writeRecord('current-workspace',{...saved,sb3:recovered.base64,updatedAt:Date.now()});}catch(recovery){notify(`The saved Scratch program could not be loaded. Recovery: ${recovery.message}`);}notify(`The saved Scratch program could not be loaded. You can open another project. ${error.message}`);}finally{hardwareSuspended.current=false;editorReady.current=true;setReady(true);for(const waiter of editorWaiters.current.splice(0))waiter.resolve();}}
  if(type==='status'&&payload?.stopped===true){if(event.source===iframe.current?.contentWindow)hardwareSuspended.current=false;if(event.source===iframe.current?.contentWindow&&virtualBoard.enabled)virtualBoard.stop().catch(notify);else if(boardService.getState().status==='connected')boardService.stop().catch(notify);}
  if(type==='extensionRequest'){try{let result;if(['ml','sound','pose','text','numbers','objects'].includes(payload.extension))result=await ({ml:imageModel,sound:soundModel,pose:poseModel,text:textModel,numbers:numbersModel,objects:objectModel}[payload.extension]).rpc(payload.method,payload.args);else if(payload.extension==='data')result=dataListRpc(payload.method,payload.args);else if(payload.extension==='classroom')result=await classroomService.rpc(payload.method,payload.args);else if(payload.extension==='hardware'){if(destinationLock.current||hardwareSuspended.current)throw new Error('Board commands are paused while the workspace changes. Stop the program before trying again.');result=await dispatchHardware({method:payload.method,args:payload.args||[],sourceIsNormal:event.source===iframe.current?.contentWindow,virtualBoard,realService:boardService});}else throw new Error('Unknown extension.');event.source.postMessage({channel:'duetblox',requestId,type:'extensionResult',payload:{result}},event.origin);}catch(e){notify(e);event.source.postMessage({channel:'duetblox',requestId,type:'extensionResult',payload:{error:e.message}},event.origin);}}
  if(type==='extensionError')notify(payload?.message||'Extension error.');
  if(type==='warning')notify(payload?.message||'Check the current program.');
  if(type==='error'&&!requestId)notify(payload?.message||payload?.error||'Editor error.');};window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive);},[]);
 const getScratch=async()=>{let project;if(editorReady.current){const result=await editorCommand('getProject');project=result.project;}else{const saved=lastProject.current||pendingProject.current;if(!saved)throw new Error('Open Blocks and create a program first.');project=await validateScratchArchive(saved,{base64:true});}return {...project,duetbloxModels:{numbers:await numbersModel.exportArtifact()}};};
 const useExtension=async id=>{try{await go('blocks');await ensureEditorReady();await editorCommand('addExtension',{id});}catch(e){notify(e);}};
 const openVirtualLab=async(boardId=board)=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;try{if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error('Disconnect the physical board before trying the virtual lab.');await go('blocks');await ensureEditorReady();await changeDestination(async()=>{virtualBoard.enable({boardId});setBoard(boardId);await editorCommand('addExtension',{id:'duetHardware'});});}catch(e){notify(e);}};
 const enableCircuit=async()=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;destinationLock.current=true;setDestinationBusy(true);try{if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error('Disconnect the physical board before starting the circuit simulation.');await ensureEditorReady();await editorCommand('stopAll');if(['connected','connecting','disconnecting'].includes(boardService.getState().status))throw new Error('Disconnect the physical board before starting the circuit simulation.');virtualBoard.enable();setBoard(virtualBoard.getCircuit().boardId);hardwareSuspended.current=false;}catch(error){notify(error);}finally{destinationLock.current=false;setDestinationBusy(false);}};
 const addCodingStarter=async kind=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);try{await editorCommand('stopAll');const previous=await editorCommand('saveProject');const zip=await JSZip.loadAsync(previous.base64,{base64:true});const data=addStarter(JSON.parse(await zip.file('project.json').async('string')),kind,board);zip.file('project.json',JSON.stringify(data.project));const base64=await zip.generateAsync({type:'base64'});await replaceScratchProject(editorCommand,base64,()=>writeRecord('current-workspace',{projectId:projectId.current,name,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:base64,updatedAt:Date.now()}));lastProject.current=base64;if(kind==='blink'||kind==='sensor'){virtualBoard.setBoard(board);if(!virtualBoard.getCircuit().components.length)virtualBoard.loadStarter(kind==='blink'?'led':'sensor');}await editorCommand('showBlock',{blockId:'start',targetName:data.name});notify(`${data.name} added as a separate sprite. ${kind==='motion'?'Press Run.':'Enable Virtual Board Lab, then Run. Output pin: '+data.pin+'.'}`);}catch(e){notify(e);}finally{workspaceOperation.current=false;setOpeningProject(false);}};
 const restartEditor=async()=>{if(workspaceOperation.current||hardwareBusy||destinationLock.current)return;workspaceOperation.current=true;workspaceEpoch.current++;destinationLock.current=true;setDestinationBusy(true);hardwareSuspended.current=true;const saved=lastProject.current;try{if(boardService.getState().status==='connected')await boardService.stop();virtualBoard.disable();hardwareSuspended.current=true;editorReady.current=false;setReady(false);pendingProject.current=saved;for(const waiter of editorWaiters.current.splice(0))waiter.reject(new Error('Editor restarted. Try your action again.'));setEditorGeneration(value=>value+1);notify('Restarting the editor from its last saved snapshot.');}catch(e){notify(e);}finally{workspaceOperation.current=false;destinationLock.current=false;setDestinationBusy(false);}};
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
  const {manifest,blob}=await captureWorkspace();try{await parseWorkspace(await blob.arrayBuffer());}catch(error){throw new Error(`Your current workspace needs a correction before another project can open: ${error.message} Nothing was replaced.`);}const records=[{...manifest,id:crypto.randomUUID(),blob},...recoveries];
  // If the copy cannot be persisted, abort replacement rather than lose the old work.
  try{await writeRecord('workspace-recovery',records);}catch(error){throw new Error(`Could not protect your current workspace, so nothing was opened. Use Save project to download a backup. ${error.message}`);}setRecoveries(records);
 };
 const startActivity=async(lessonId,circuitRequest=null,{character='fox'}={})=>{
  const plan=circuitRequest?{type:'scratch',kind:circuitRequest.kind,circuitRequest}:ACTIVITY_STARTERS[lessonId];
  if(!plan||!restored||workspaceOperation.current||hardwareBusy||destinationLock.current||modelBusy)return false;
  workspaceOperation.current=true;destinationLock.current=true;workspaceEpoch.current++;setOpeningProject(true);setMessage('');const locks=new Map();let committed=false;
  try{
   const hardware=plan.type==='scratch'&&['blink','sensor','button','traffic'].includes(plan.kind);
   const connected=()=>['connected','connecting','disconnecting'].includes(boardService.getState().status);
   if(hardware&&connected())throw new Error('Disconnect the physical board before opening a virtual circuit lesson.');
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
    if(hardware&&connected())throw new Error('Disconnect the physical board before opening this virtual lesson.');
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
   notify('Your activity is ready. Run it when you are ready. Your previous workspace is in My projects · Recovery copies.');return true;
  }catch(error){if(plan.type==='scratch'&&!committed)setPage(page,{replace:true});notify(error);return false;}
  finally{for(const [service,token] of locks)service.endWorkspaceImport(token);workspaceOperation.current=false;destinationLock.current=false;setOpeningProject(false);}
 };
 // A KG lesson opened in the full Junior Blocks editor (teacher area of the KG course). Same safety as a lesson
 // starter: the current workspace is kept as a recovery copy before the Junior story is replaced.
 const openJuniorProject=async project=>{
  if(!restored||workspaceOperation.current||hardwareBusy||destinationLock.current||modelBusy)return false;
  workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);
  try{const junior=parseJuniorProject(project);const stage=document.querySelector('iframe[data-duet-editor="junior"]');if(stage)await sendEditor(stage,'stopAll');await preserveWorkspace();const next={...latestWorkspace.current,junior,sb3:lastProject.current,updatedAt:Date.now()};delete next.busy;await writeRecord('current-workspace',next);setJunior(junior);setPage('junior');notify('The KG lesson is open in Titli Blocks. Your previous workspace is in My projects · Recovery copies.');return true;}
  catch(error){notify(error);return false;}finally{workspaceOperation.current=false;setOpeningProject(false);}
 };
 const startJuniorStarter=()=>startActivity('junior-story');
 const startCircuitLesson=request=>startActivity(request.id,request);
 const save=async(copy=false)=>{if(!restored||workspaceOperation.current||hardwareBusy)return;workspaceOperation.current=true;workspaceEpoch.current++;const locks=new Map();setSaving(true);try{
  for(const [,service] of models)locks.set(service,service.beginOperation('Saving workspace…'));
  const id=copy?crypto.randomUUID():projectId.current;const {manifest,sb3,blob}=await captureWorkspace(id);
  try{await parseWorkspace(await blob.arrayBuffer());}catch(error){throw new Error(`Before saving, correct the current workspace: ${error.message} Your work remains open.`);}
  const records=saveLibraryProject(projects,{...manifest,id,blob});
  try{await writeRecords([['projects',records],['current-workspace',{...manifest,sb3}]]);}catch(error){downloadBlob(blob,`${name.replace(/[^\w\- ]/g,'').trim()||'DUET Jugnu project'}.duet`);notify(`Project downloaded, but this browser could not save it. Keep the downloaded file. ${error.message}`);return;}projectId.current=id;setProjects(records);
  downloadBlob(blob,`${name.replace(/[^\w\- ]/g,'').trim()||'DUET Jugnu project'}.duet`);notify(copy?'Separate project copy saved to your computer and this browser.':'Project updated in this browser and downloaded to your computer.');
 }catch(e){notify(e);}finally{for(const [service,token] of locks)service.endOperation(token);workspaceOperation.current=false;setSaving(false);}};
 const moveProject=async(id,deleted)=>{if(workspaceOperation.current)return;workspaceOperation.current=true;try{const records=setProjectDeleted(projects,id,deleted);await writeRecord('projects',records);setProjects(records);notify(deleted?'Project moved to Trash. You can restore it in My projects.':'Project restored.');}catch(error){notify(error);}finally{workspaceOperation.current=false;}};
 const openBlob=async(file,filename=file.name,libraryId)=>{if(!restored||workspaceOperation.current||destinationLock.current)return;if(hardwareBusy){notify('Wait for the board operation to finish.');return;}workspaceOperation.current=true;workspaceEpoch.current++;setOpeningProject(true);const candidates=new Map(),operations=new Map();const nextProjectId=libraryId||crypto.randomUUID();let importError;try{
   if(file.size>100*1024*1024)throw new Error('Choose a project smaller than 100 MB.');
   if(virtualBoard.enabled){await editorCommand('stopAll');virtualBoard.disable();hardwareSuspended.current=false;}
   for(const [,service] of models)operations.set(service,service.beginWorkspaceImport());
   if(filename?.toLowerCase().endsWith('.sb3')){
    const bytes=new Uint8Array(await file.arrayBuffer());await validateScratchArchive(bytes);const base64=bytesBase64(bytes),nextName=filename.replace(/\.sb3$/i,'');await ensureEditorReady();await preserveWorkspace();
    await replaceScratchProject(editorCommand,base64,()=>writeRecord('current-workspace',{projectId:nextProjectId,name:nextName,junior,board,python:pythonProject,circuit:circuitProject,circuitLibrary,spice:spiceProject,sb3:base64,updatedAt:Date.now()}));
    projectId.current=nextProjectId;pendingProject.current=null;lastProject.current=base64;setName(nextName);setPage('blocks');notify('Scratch project opened. Previous workspace is in My projects · Recovery copies.');return;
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
   for(const [,,,event] of models)window.dispatchEvent(new Event(event));window.dispatchEvent(new Event('duetblox:evaluation-import'));notify('DUET Jugnu project opened. Previous workspace is in My projects · Recovery copies.');
  }catch(e){importError=e;for(const [service,candidate] of candidates)service.disposeModel(candidate);notify(e);}finally{for(const [service,operation] of operations)service.endWorkspaceImport(operation,importError);workspaceOperation.current=false;setOpeningProject(false);}};

 return <div className={`app ${page==='blocks'||page==='junior'||page==='pyblocks'||page==='challenge'?'editor-mode':''} ${page==='junior'?'junior-focus':''} ${page==='kg'?'kg-focus':''}`}><aside className="sidebar"><button className="brand" onClick={()=>go('home')} aria-label="DUET Jugnu workspace"><img src={appPath('/favicon.svg')} alt=""/><span>DUET<span className="brand-light"> Jugnu</span><small>CODE THAT LIGHTS UP IDEAS</small></span></button><div className="workspace-label">YOUR WORKSPACE</div><nav aria-label="Workspaces">{nav.map(([id,label,Icon])=><React.Fragment key={id}>{id==='ml'&&<div className="workspace-nav-heading">More to explore</div>}<button className={`nav-item ${page===id?'active':''}`} onClick={()=>go(id)} title={label} aria-label={label} aria-current={page===id?'page':undefined}><Icon size={20}/><span>{label}</span></button></React.Fragment>)}</nav><div className="sidebar-bottom"><div className="local-badge"><Save size={16}/><span>Keep a downloaded backup of your work.</span></div><button className="nav-item" aria-label="Help & about" title="Help & about" onClick={()=>setHelp(true)}><HelpCircle size={19}/><span>Help & about</span></button><span className="build-label">DUET Jugnu · browser edition</span></div></aside><div className="app-main"><header className="topbar"><div className="breadcrumb"><span>{nav.find(n=>n[0]===page)?.[1]}</span><i>/</i><input aria-label="Project name" disabled={!restored||openingProject||saving} value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></div><div className="topbar-actions">{(modelState.camera||poseState.camera||soundState.microphone)&&<button className="camera-indicator" onClick={()=>{imageModel.stopCamera();soundModel.stopInput();poseModel.stopInput();}} title="Stop camera and microphone"><Camera size={15}/> {soundState.microphone?'Microphone on':'Camera on'} <X size={13}/></button>}<button className="button ghost" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>fileInput.current.click()}><FolderOpen size={16}/> Open</button><button className="button primary" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy||['loading','training','extracting'].includes(modelState.phase)} onClick={()=>save(false)}><Save size={16}/>{saving?'Saving…':'Save project'}</button><button className="button ghost save-copy-button" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>save(true)}>Save a copy</button><input ref={fileInput} type="file" accept=".duet,.sb3" hidden onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)openBlob(file);}}/></div></header>
 {localSave.errors.length>0&&<aside className="workspace-save-warning" role="alert"><p><strong>Browser save failed.</strong> Your open work is still here. Download a project backup before closing this tab.</p><button className="button secondary" disabled={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy} onClick={()=>save(false)}>Download project backup</button></aside>}
 <main className="main-content" inert={!restored||openingProject||saving||destinationBusy?'':undefined}>
 {page==='learn'&&<LearnCenter onNavigate={go} onStartStarter={startActivity} busy={openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/>}
 {page==='offline'&&<OfflineCenter/>}
 {page==='circuits'&&<CircuitLab onStartLesson={startCircuitLesson} busy={openingProject||saving||modelBusy||hardwareBusy||destinationBusy} service={virtualBoard} disabled={destinationBusy||hardwareBusy||openingProject||saving} onStatus={notify} onUseBlocks={()=>openVirtualLab(virtualBoard.getCircuit().boardId)} onEnable={enableCircuit} boardLocked={['connected','connecting','disconnecting'].includes(boardConnection.status)} onBoardChange={changeCodingBoard}/>}
 <div hidden={page!=='spice'}><SpiceStudio project={spiceProject} onProjectChange={setSpiceProject} onStatus={notify} active={page==='spice'&&!openingProject&&!saving}/></div>
 {page==='home'&&<div className="home-page"><div className="home-intro"><div><div className="eyebrow">A LITTLE CURIOSITY. ENDLESS POSSIBILITIES.</div><h1>What will you<br/><span>create today?</span></h1><p>A story, a clever machine, or your next big idea. Start small. Make something wonderful.</p></div><ZuniWelcome onStart={()=>startActivity('junior-story',null,{character:'zuni'})} busy={!restored||openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/></div><StudentStart onStartStory={startJuniorStarter} onLearn={()=>go('learn')} onCircuits={()=>go('circuits')} busy={!restored||openingProject||saving||modelBusy||hardwareBusy||destinationBusy}/><button className="home-learn pyblocks-banner kg-banner" onClick={()=>go('kg')}><Baby size={24}/><div><strong>New: KG picture coding (Nursery, LKG, UKG)</strong><p>43 picture lessons for ages 3–6: no reading needed, stars for every child, a teacher area with lesson plans in English, हिन्दी and Hinglish.</p></div><span className="button primary">Open KG course <ArrowRight size={16}/></span></button><button className="home-learn pyblocks-banner" onClick={()=>go('pyblocks')}><Turtle size={24}/><div><strong>New: Python Blocks — draw with code</strong><p>64 drawing activities in 11 levels, with live Python, a turtle canvas and stars. English, हिन्दी and Hinglish.</p></div><span className="button primary">Start drawing <ArrowRight size={16}/></span></button><div className="section-heading"><h2>Open a workspace</h2><span>Continue your current work</span></div><div className="creation-cards"><button className="creation-card junior-card" onClick={()=>go('junior')}><div className="card-visual junior-visual"><span><Play size={25} fill="currentColor"/></span><span><ArrowRight size={28}/></span><span><Sparkles size={26}/></span></div><div className="card-meta"><span className="pill">LITTLE EXPLORERS</span><ArrowUpRight size={22}/></div><h2>Titli Blocks</h2><p>Big ideas start with little blocks.<br/>Make characters move and stories unfold.</p><span className="card-link">Let’s play <ArrowRight size={16}/></span></button><button className="creation-card blocks-card" onClick={()=>go('blocks')}><div className="card-visual blocks-visual"><span>when <Play size={14} fill="currentColor"/> clicked</span><span>move <b>10</b> steps</span><span>say <b>Hello, world!</b></span></div><div className="card-meta"><span className="pill">CREATIVE CODERS</span><ArrowUpRight size={22}/></div><h2>Blocks</h2><p>Snap your imagination into place.<br/>Build games, animations, and inventions.</p><span className="card-link">Start coding <ArrowRight size={16}/></span></button><button className="creation-card ml-card" onClick={()=>go('ml')}><div className="card-visual ml-visual"><div><span>●</span><span>■</span><span>▲</span></div><BrainCircuit size={49}/><div className="mini-bars"><i/><i/><i/></div></div><div className="card-meta"><span className="pill">CURIOUS MINDS</span><ArrowUpRight size={22}/></div><h2>ML Studio</h2><p>Teach your computer to see patterns.<br/>Collect, train, and put it to the test.</p><span className="card-link">Teach a machine <ArrowRight size={16}/></span></button></div><div className="hardware-banner"><div className="banner-icon"><Cpu size={33}/></div><div><span className="eyebrow">CODE BEYOND THE SCREEN</span><h3>Give your ideas a life of their own.</h3><p>Try Circuit Lab without a board, or connect supported Arduino and ESP32 hardware.</p></div><button className="button secondary" onClick={()=>go('boards')}>Explore boards <ArrowRight size={16}/></button></div><a className="hardware-banner lab-banner" href="https://duetpower.in/robotics/lab/" target="_blank" rel="noopener"><div className="banner-icon"><Shapes size={33}/></div><div><span className="eyebrow">ROBOTICS LAB 360 · DUET STEM</span><h3>Wire it up in 3D before you touch a real part.</h3><p>Explore wiring with virtual breadboards, sensors and robots. Check real hardware separately before classroom use.</p></div><span className="button secondary">Open Robotics Lab <ArrowUpRight size={16}/></span></a><div className="home-footer"><span><Check size={15}/> No account needed</span><span><Check size={15}/> Projects stay on your device</span><span><Check size={15}/> Built with official Scratch components</span></div></div>}
 <div className={`editor-panel ${page==='blocks'?'visible':''}`} hidden={page!=='blocks'}>{editorStarted&&<><CodingTools onAddStarter={addCodingStarter} onRestartEditor={restartEditor} getHardwareProject={getScratch} modelRevision={numbersState} iframe={iframe} ready={ready} active={page==='blocks'} boardId={board} onBoardChange={changeCodingBoard} boardLocked={hardwareBusy||destinationBusy||['connected','connecting','disconnecting'].includes(boardConnection.status)} onOpenBoards={()=>go('boards')} onStatus={notify} virtualBoard={virtualBoard} simulationEnabled={simulationEnabled} destinationBusy={destinationBusy} onSimulationChange={setSimulation} onVirtualStop={()=>virtualAction('stop')} onVirtualReset={()=>virtualAction('reset')} connected={boardConnection.status==='connected'}/>{!ready&&<div className="editor-loading"><div className="spinner"/><h2>Opening your coding studio…</h2><p>Loading the official Scratch editor and project tools.</p></div>}<iframe key={editorGeneration} ref={iframe} title="DUET Jugnu block editor" data-duet-editor="normal" src={scratchEntryURL('?studio=1')} allow="camera; microphone; serial"/></>}</div>
 {page==='kg'&&<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>Opening the KG picture course…</h2></div>}><KGCourse onExit={()=>go('home')} onOpenJunior={openJuniorProject}/></React.Suspense>}
 {page==='challenge'&&<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>Opening the DUET STEM Challenge…</h2></div>}><ChallengeStudio active={!openingProject&&!saving}/></React.Suspense>}
 {(pyblocksOpened||page==='pyblocks')&&<div style={{display:page==='pyblocks'?'contents':'none'}}>{/* stays mounted once opened, so Python does not reload after a visit to another page */}<React.Suspense fallback={<div className="editor-loading"><div className="spinner"/><h2>Opening Python Blocks…</h2><p>Loading the block editor and drawing canvas.</p></div>}><PyBlocksStudio active={page==='pyblocks'&&!openingProject&&!saving} onStatus={notify}/></React.Suspense></div>}
 <div hidden={page!=='python'}><PythonStudio key={pythonWorkspaceRevision} project={pythonProject} onProjectChange={setPythonProject} active={page==='python'&&!openingProject&&!saving} onStatus={notify}/></div>
 {page==='classroom'&&<ClassroomPanel onStatus={notify} onUseBlocks={()=>useExtension('duetClassroom')}/>}
 {page==='junior'&&<JuniorEditor project={junior} onProjectChange={setJunior} onExit={()=>go('home')} onNavigate={go} onOpenKG={()=>go('kg')} onSaveWorkspace={()=>save(false)} onOpenWorkspace={()=>fileInput.current?.click()} workspaceBusy={destinationBusy||hardwareBusy||openingProject||saving||modelBusy} inputStatus={(modelState.camera||poseState.camera||soundState.microphone)?(soundState.microphone?'Microphone on':'Camera on'):null} onStopInput={()=>{imageModel.stopCamera();soundModel.stopInput();poseModel.stopInput();}}/>}
 <div hidden={page!=='ml'}><MLWorkspace requestedMode={requestedMLMode} visible={page==='ml'} active={['ml','blocks','junior'].includes(page)} onUseModel={useExtension} onStatus={notify}/></div>
 <div hidden={page!=='boards'}><BoardPanel onTryVirtual={()=>{try{virtualBoard.setBoard(board);go('circuits');}catch(error){notify(error);}}} active={page==='boards'} selected={board} onSelect={setBoard} getScratchProject={getScratch} onBusyChange={setHardwareBusy} onUseBlocks={()=>useExtension('duetHardware')} onStatus={notify}/></div>
 {page==='projects'&&<ProjectLibrary projects={projects} recoveries={recoveries} onOpen={openBlob} onImport={()=>fileInput.current.click()} onCreate={()=>go('blocks')} onSaveCopy={()=>save(true)} onDelete={moveProject} busy={!restored||destinationBusy||hardwareBusy||openingProject||saving||modelBusy}/>}

 </main>{!openingProject&&!saving&&page!=='kg'&&<LessonCompanion page={page} onNavigate={go} onOpenLearn={()=>go('learn')}/>}<footer className="statusbar"><OfflineStatus onOpen={()=>go('offline')}/><span className="browser-save-status" role="status" aria-label="Browser save status" data-failed={localSave.errors.length>0} title="This reports local storage writes. Save project also downloads a backup of your programs, circuits and models.">{!restored?'Opening saved work…':localSave.errors.length?'Browser save failed':localSave.pending?'Saving in this browser…':localSave.lastSavedAt?'Last browser save succeeded':'Waiting for the first local save'}</span></footer></div>{(openingProject||saving)&&<div className="modal-backdrop"><section className="modal" role="status" aria-live="polite"><div className="spinner"/><h2>{openingProject?'Opening project…':'Saving project…'}</h2><p>Please wait while your workspace is prepared.</p></section></div>}{destinationBusy&&!openingProject&&!saving&&<div className="workspace-switch-status" role="status"><span className="spinner"/> Preparing the coding workspace…</div>}{message&&<div className="toast" role="status">{message}<button onClick={()=>setMessage('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
 <Dialog open={Boolean(restoreError)} labelledBy="workspace-restore-title" className="modal"><h2 id="workspace-restore-title">Your saved work could not be opened.</h2><p>Nothing has been overwritten. Editing and saving are paused until your browser storage can be read safely.</p><p role="alert">{restoreError}</p><button className="button primary" onClick={()=>setRestoreAttempt(value=>value+1)}>Retry restoration</button></Dialog>
 <Dialog open={help} onClose={()=>setHelp(false)} labelledBy="about-title" className="modal"><button className="modal-close icon-button" aria-label="Close help" onClick={()=>setHelp(false)}><X/></button><div className="eyebrow">DUET JUGNU – CODE THAT LIGHTS UP IDEAS</div><h2 id="about-title">A place for curious minds.</h2><p>Titli Blocks uses picture-based programs. Blocks provides the official Scratch editor. ML Studio trains image, sound, pose, text and numerical models locally. Circuit Lab connects components to board pins. Analog / SPICE runs ngspice in an isolated worker. Python runs in an isolated worker. Classroom connects to your private room server.</p><ul className="help-list"><li>Save project downloads a .duet file with your programs, wired circuit, SPICE netlist, training datasets, and trained models. Keep a backup: clearing browser data removes local saves.</li><li>Use an HTTPS or localhost address for camera and serial access.</li><li>Arduino and ESP32 live control requires the supplied DUET Jugnu firmware. Other boards are listed with their implementation status.</li><li>DUET Jugnu (जुगनू – a firefly) was formerly called DUETBlox. Your saved projects, links and offline pack keep working.</li></ul><a href={appPath('/source/duetblox-source.zip')} download className="button secondary"><Download size={16}/> Download source code</a><br/><a href={appPath('/source/')} target="_blank" rel="noreferrer" className="text-button">All source components and build instructions</a><br/><a href={appPath('/THIRD_PARTY_NOTICES.txt')} target="_blank" rel="noreferrer" className="text-button">Open-source licenses and acknowledgements <ArrowUpRight size={15}/></a><p className="hint">DUET Jugnu is an independent project, not affiliated with or endorsed by Scratch or Google.</p></Dialog>
 </div>;
}

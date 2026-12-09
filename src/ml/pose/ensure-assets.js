import {isAppWorker,offlineWorker} from '../../offline/client.js';
import {ANDROID} from '../../app-gate/gate.js';
import {appNote} from '../../app-gate/android.js';

// The public build can obtain large pinned checkpoints through its offline worker.
// Wait for control before PoseNet starts its parallel weight requests on first use.
export async function ensurePoseAssets(settings,{serviceWorker=globalThis.navigator?.serviceWorker,secure=globalThis.isSecureContext,development=import.meta.env?.DEV,register=offlineWorker,timeout=15000,origin=globalThis.location?.origin}={}){
  // Build 27: the Android app leaves out the 95 MB ResNet50 pose checkpoint (it has no offline worker to fetch it): a clear note
  if(ANDROID&&settings.architecture==='ResNet50')throw new Error(appNote('pose'));
  if(settings.architecture!=='ResNet50'||development||!secure||!serviceWorker)return;
  await register();
  if(isAppWorker(serviceWorker.controller,origin))return;
  await new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);serviceWorker.removeEventListener('controllerchange',check);};
    const check=()=>{if(isAppWorker(serviceWorker.controller,origin)){cleanup();resolve();}};
    const timer=setTimeout(()=>{cleanup();reject(new Error('Pose model files are still preparing. Reload DUET Jugnu and import the pose model again.'));},timeout);
    serviceWorker.addEventListener('controllerchange',check);check();
  });
}

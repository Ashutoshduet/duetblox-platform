import './ct/boot.js';import React from 'react';import {createRoot} from 'react-dom/client';import App from './App';import './styles.css';
import {ANDROID,startGate} from './app-gate/gate.js';import {installAndroid} from './app-gate/android.js';
import {startFitZoom} from './fit-zoom.js';
// Build 28: big classroom panels zoom the whole page with the screen (see fit-zoom.js)
startFitZoom();
const render=()=>createRoot(document.getElementById('root')).render(<App/>);
// Build 27: the Android app knows first whether a school code is active (its code screen opens over the app); the website draws at once
if(ANDROID){installAndroid();startGate().finally(render);}else render();

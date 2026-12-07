import React, {useState} from 'react';
import {Blocks, Download, FolderOpen, RotateCcw, Trash2, Upload} from 'lucide-react';
import {downloadBlob} from './storage';
import {useLang} from './i18n/lang.js';
import {st, dateLocale} from './i18n/shell.js';
import './project-library.css';

const fileName = name => `${name.replace(/[^\w\- ]/g, '').trim() || 'DUET Jugnu project'}.duet`;

export default function ProjectLibrary({projects, recoveries, onOpen, onImport, onCreate, onSaveCopy, onDelete, busy}) {
  const lang = useLang(), T = (key, vars) => st(key, vars, lang);
  const [tab, setTab] = useState('saved');
  const saved = projects.filter(project => !project.deletedAt);
  const trash = projects.filter(project => project.deletedAt);
  const records = tab === 'recovery' ? recoveries : tab === 'trash' ? trash : saved;
  const bytes = [...projects, ...recoveries].reduce((total, project) => total + (project.blob?.size || 0), 0);
  return <div className="projects-page">
    <div className="page-heading"><div><div className="eyebrow">{T('plEyebrow')}</div><h1>{T('plTitle')}</h1><p>{T('plLead')}</p></div><div className="project-library-actions"><button className="button secondary" disabled={busy} onClick={onImport}><Upload size={16}/> {T('plOpen')}</button><button className="button primary" disabled={busy} onClick={onSaveCopy}>{T('saveCopy')}</button></div></div>
    <div className="project-library-tabs" role="tablist" aria-label={T('plTabs')}>
      {[['saved', T('plSaved', {n: saved.length})], ['recovery', T('plRecovery', {n: recoveries.length})], ['trash', T('plTrash', {n: trash.length})]].map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} aria-controls="project-library-panel" id={`library-${id}`} onClick={() => setTab(id)}>{label}</button>)}
    </div>
    <p className="project-library-storage">{T('plStorage', {mb: (bytes / 1024 / 1024).toFixed(1)})}</p>
    {tab === 'recovery' && <p className="project-library-notice">{T('plRecoveryNote')}</p>}
    {tab === 'trash' && <p className="project-library-notice">{T('plTrashNote')}</p>}
    <div id="project-library-panel" role="tabpanel" aria-labelledby={`library-${tab}`}>
      {records.length ? <div className="project-grid">{records.map(project => <article className="project-card" key={project.id}><div className="project-art"><Blocks size={48}/></div><h3>{project.name}</h3><p>{new Date(project.updatedAt).toLocaleString(dateLocale(lang))}</p><div className="project-library-actions">
        {tab === 'trash' ? <button className="button secondary" disabled={busy} onClick={() => onDelete(project.id, false)}><RotateCcw size={16}/> {T('plRestoreProject')}</button> : <button className="button secondary" disabled={busy} onClick={() => onOpen(project.blob, 'project.duet', tab === 'saved' ? project.id : undefined)}>{tab === 'recovery' ? T('plRestoreCopy') : T('plOpenProject')}</button>}
        <button className="button ghost" onClick={() => downloadBlob(project.blob, fileName(project.name))}><Download size={16}/> {T('plDownload')}</button>
        {tab === 'saved' && <button className="button ghost" disabled={busy} aria-label={T('plMoveTrashLabel', {name: project.name})} onClick={() => onDelete(project.id, true)}><Trash2 size={16}/> {T('plMoveTrash')}</button>}
      </div></article>)}</div> : <div className="empty-projects"><FolderOpen size={45}/><h2>{tab === 'saved' ? T('plEmptySaved') : tab === 'recovery' ? T('plEmptyRecovery') : T('plEmptyTrash')}</h2><p>{tab === 'saved' ? T('plEmptySavedBody') : tab === 'recovery' ? T('plEmptyRecoveryBody') : T('plEmptyTrashBody')}</p>{tab === 'saved' && <button className="button primary" onClick={onCreate}>{T('plCreate')}</button>}</div>}
    </div>
  </div>;
}

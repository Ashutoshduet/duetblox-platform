// "Hand in to my LMS" (Build 17): gets the work from the editor that is open (getWork → {title, files: [{name, blob}], shot}),
// then the LMS's own panel takes over (see handin.js).
import React, {useState} from 'react';
import {Send} from 'lucide-react';
import {st} from '../i18n/shell.js';
import {handIn, lmsRoot} from './handin.js';
import {ANDROID} from '../app-gate/gate.js'; // Build 27: the Android app has no LMS beside it (hand in from the website)

export default function HandInButton({getWork, onStatus, disabled, className = 'button secondary'}) {
  const [busy, setBusy] = useState(false);
  if (ANDROID || !lmsRoot()) return null;
  const go = async () => {
    if (busy) return; setBusy(true);
    try {
      const work = await getWork();
      if (!work || !work.files?.length) throw Object.assign(new Error('nothing'), {key: 'handInNothing'});
      await handIn(work);
    } catch (error) { onStatus?.(error.key ? st(error.key) : st('handInFailed', {e: error.message})); }
    finally { setBusy(false); }
  };
  return <button type="button" className={`${className} handin-button`} onClick={go} disabled={disabled || busy} aria-busy={busy} title={st('handInTitle')} data-handin>
    <Send size={16}/> {busy ? st('handInBusy') : st('handIn')}
  </button>;
}

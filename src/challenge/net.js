// DUET STEM Challenge (Build 9): DUETBlox's link to the challenge's server, the DUET STEM LMS on the same website
// (duetpower.in/lms/api/challenge.php, signed in with the LMS session; the CSRF token comes from api/index.php?a=me).
// A submission that cannot be sent (no internet) waits in localStorage "duet.dc.q" – the same queue Robotics Lab 360
// and the challenge page use – under the LMS account that made it, and is sent later with off: true (the server then
// gives no time bonus, and counts it only for a task started before the round closed). On a shared device only the
// signed-in account's own items are sent; the server refuses an item of another account ("who").
export const QKEY = 'duet.dc.q';
const WHO = 'duet.dc.who', STARTS = 'duet.dc.start';
const API = '/lms/api/';
let token = null;

/** the challenge's website (rounds, sign-in): duetpower.in, or a local test copy of it */
export const onSite = () => /(^|\.)duetpower\.in$/.test(location.hostname) || /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

const read = (k, d) => {try {const v = JSON.parse(localStorage.getItem(k)); return v ?? d;} catch {return d;}};
const write = (k, v) => {try {localStorage.setItem(k, JSON.stringify(v));} catch { /* private window: this visit only */ }};
export function readQueue() {const q = read(QKEY, []); return Array.isArray(q) ? q : [];}
function writeQueue(q) {write(QKEY, q.slice(-100));}
export function enqueue(item) {writeQueue([...readQueue(), item]);}

/** who is signed in to the LMS on this browser now ('' = nobody); remembered for use without internet. "at" is when the
    request was sent: an older answer that arrives later never overwrites a newer one (the LMS's pages and the challenge
    page write it too, at every sign-in and sign-out); a time from the future (a clock put back) does not count */
export async function whoNow() {
  const t = Date.now(), me = await api('me', {}, 'index.php');
  token = me.csrf;
  const uid = me.user && me.user.role !== 'general' ? String(me.user.id) : '';
  const o = read(WHO, null);
  if (!(o && o.at > t && o.at <= Date.now() + 300000)) write(WHO, {uid, at: t});
  return uid;
}
/** the account last seen signed in on this browser (without internet the session is still theirs) */
export const lastWho = () => String(read(WHO, {})?.uid || '');

export async function api(action, body, file = 'challenge.php', again = true) {
  if (!token && file === 'challenge.php') {
    const uid = await whoNow();
    if (!uid) throw Object.assign(new Error('Sign in on the challenge page first.'), {code: 'login', status: 401});
  }
  let response;
  try {
    response = await fetch(`${API}${file}?a=${encodeURIComponent(action)}`, {method: 'POST', credentials: 'same-origin',
      headers: {'content-type': 'application/json', ...(token ? {'x-csrf': token} : {})}, body: JSON.stringify(body || {})});
  } catch {throw Object.assign(new Error('offline'), {net: true});}
  let data = null;
  try {data = await response.json();} catch { /* not JSON: a captive portal or a proxy page */ }
  if (again && file === 'challenge.php' && data?.code === 'csrf') {token = null; return api(action, body, file, false);}
  if (!response.ok || !data) throw Object.assign(new Error(data?.error || `HTTP ${response.status}`), {status: response.status, code: data?.code, key: data?.key, args: data?.args, net: !data && response.status >= 500});
  return data;
}

/** sends the signed-in account's waiting submissions, oldest first; stops at the first that cannot go yet.
    Returns {sent, others}: how many were sent, and how many of other accounts still wait on this device. */
export async function flushQueue() {
  if (!onSite() || !readQueue().length) return {sent: 0, others: 0};
  let uid = '';
  try {uid = await whoNow();} catch {return {sent: 0, others: 0};}
  let sent = 0;
  for (const item of readQueue().filter(x => uid && x.uid === uid)) {
    try {await api('sub.save', {...item.body, off: true, qid: item.qid, uid}); sent++;}
    catch (error) {if (error.net || error.status === 401 || error.status === 429 || error.status >= 500 || error.code === 'who') break; /* refused for good: dropped */}
    writeQueue(readQueue().filter(other => other.qid !== item.qid));
  }
  return {sent, others: readQueue().filter(x => x.uid !== uid).length};
}

/** a round task's start as the server gave it, kept per account (an offline reload can still time and queue the work) */
export function keepStart(uid, rid, task, start) {
  const all = read(STARTS, {}); all[`${uid}|${rid}|${task}`] = {...start, at: Date.now()};
  const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 100);
  write(STARTS, Object.fromEntries(keys.map(k => [k, all[k]])));
}
export const startOf = (uid, rid, task) => (uid ? read(STARTS, {})[`${uid}|${rid}|${task}`] || null : null);

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

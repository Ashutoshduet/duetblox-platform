// DUET STEM Challenge (Build 9): DUETBlox's link to the challenge's server, the DUET STEM LMS on the same website
// (duetpower.in/lms/api/challenge.php, signed in with the LMS session; the CSRF token comes from api/index.php?a=me).
// A submission that cannot be sent (no internet) waits in localStorage "duet.dc.q" – the same queue Robotics Lab 360
// and the challenge page use – and is sent later with off: true (the server then gives no time bonus, and counts it
// only for a task started before the round closed).
export const QKEY = 'duet.dc.q';
const API = '/lms/api/';
let token = null;

/** the challenge's website (rounds, sign-in): duetpower.in, or a local test copy of it */
export const onSite = () => /(^|\.)duetpower\.in$/.test(location.hostname) || /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

export function readQueue() {try {const q = JSON.parse(localStorage.getItem(QKEY)); return Array.isArray(q) ? q : [];} catch {return [];}}
function writeQueue(q) {try {localStorage.setItem(QKEY, JSON.stringify(q.slice(-50)));} catch { /* private window: this visit only */ }}
export function enqueue(item) {writeQueue([...readQueue(), item]);}

export async function api(action, body, file = 'challenge.php', again = true) {
  if (!token && file === 'challenge.php') {
    const me = await api('me', {}, 'index.php');
    token = me.csrf;
    if (!me.user) throw Object.assign(new Error('Sign in on the challenge page first.'), {code: 'login', status: 401});
  }
  let response;
  try {
    response = await fetch(`${API}${file}?a=${encodeURIComponent(action)}`, {method: 'POST', credentials: 'same-origin',
      headers: {'content-type': 'application/json', ...(token ? {'x-csrf': token} : {})}, body: JSON.stringify(body || {})});
  } catch {throw Object.assign(new Error('offline'), {net: true});}
  let data = null;
  try {data = await response.json();} catch { /* not JSON: a captive portal or a proxy page */ }
  if (again && file === 'challenge.php' && data?.code === 'csrf') {token = null; return api(action, body, file, false);}
  if (!response.ok || !data) throw Object.assign(new Error(data?.error || `HTTP ${response.status}`), {status: response.status, code: data?.code, net: !data && response.status >= 500});
  return data;
}

/** sends the waiting submissions, oldest first; stops at the first that cannot go yet. Returns how many were sent. */
export async function flushQueue() {
  if (!onSite()) return 0;
  let sent = 0;
  for (;;) {
    const [item] = readQueue();
    if (!item) break;
    try {await api('sub.save', {...item.body, off: true, qid: item.qid}); sent++;}
    catch (error) {if (error.net || error.status === 401 || error.status === 429 || error.status >= 500) break; /* refused for good: dropped */}
    writeQueue(readQueue().filter(other => other.qid !== item.qid));
  }
  return sent;
}

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

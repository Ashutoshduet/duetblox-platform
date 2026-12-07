// Server answers of the DUET STEM Challenge (challenge.php) in English, हिन्दी and Hinglish (Build 12). The server sends
// its error code (the same codes as always: older pages and apps act on them) and, when that code covers more than one
// message, a key naming the exact one. Shown: the key's words, else the code's (written to fit every message of that
// code), else the server's own text – also when the words need a number the server did not send (an older server).
// The same rows as the LMS challenge page (lms-build/challenge/hub.js E) and Robotics Lab 360 (robotics/js/dcui.js E).
export const SERVER_TEXT = {
  admins_only: {en: "Admins only", hi: "यह सिर्फ़ एडमिन के लिए है", hg: "Yeh sirf admin ke liye hai"},
  bad_op: {en: "Bad request id", hi: "अनुरोध की पहचान ग़लत है", hg: "Request ki ID galat hai"},
  band: {en: "Check the band", hi: "बैंड जाँचें", hg: "Band check karo"},
  band_empty: {en: "This round has no tasks for that band", hi: "इस राउंड में उस बैंड के लिए कोई काम नहीं है", hg: "Is round mein us band ke liye koi task nahi hai"},
  band_pick: {en: "Which band? Nova (Class 3-5), Orbit (6-8) or Zenith (9-12)", hi: "कौन-सा बैंड? नोवा (कक्षा 3-5), ऑर्बिट (6-8) या ज़ेनिथ (9-12)", hg: "Kaun sa band? Nova (Class 3-5), Orbit (6-8) ya Zenith (9-12)"},
  certs: {en: "The certificates of this round have been made", hi: "इस राउंड के सर्टिफ़िकेट बन चुके हैं", hg: "Is round ke certificates ban chuke hain"},
  certs_after: {en: "Certificates are made after the round closes", hi: "सर्टिफ़िकेट राउंड बंद होने के बाद बनते हैं", hg: "Certificates round band hone ke baad bante hain"},
  certs_late: {en: "The certificates of this round have been made: late work can no longer be decided", hi: "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब देर से आए काम पर फ़ैसला नहीं हो सकता", hg: "Is round ke certificates ban chuke hain: ab der se aaye kaam par faisla nahi ho sakta"},
  certs_sent: {en: "The certificates of this round have been made: work sent now cannot count", hi: "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब भेजा गया काम नहीं गिना जाएगा", hg: "Is round ke certificates ban chuke hain: ab bheja gaya kaam nahi gina jayega"},
  circuit_bad: {en: "Bad circuit", hi: "सर्किट ठीक नहीं है", hg: "Circuit theek nahi hai"},
  closed: {en: "This round has closed", hi: "यह राउंड बंद हो चुका है", hg: "Yeh round band ho chuka hai"},
  code_long: {en: "The code is too long", hi: "कोड बहुत लंबा है", hg: "Code bahut lamba hai"},
  csrf: {en: "Session expired – please reload the page", hi: "सत्र ख़त्म हो गया – कृपया पेज दोबारा खोलें", hg: "Session khatam ho gaya – page reload karo"},
  data: {en: "This work cannot be sent as it is – check it and try again", hi: "यह काम ऐसे नहीं भेजा जा सकता – जाँचकर फिर कोशिश करें", hg: "Yeh kaam aise nahi bheja ja sakta – check karke phir try karo"},
  data_big: {en: "This submission is too big", hi: "भेजा गया काम बहुत बड़ा है", hg: "Bheja gaya kaam bahut bada hai"},
  data_empty: {en: "Nothing to submit", hi: "भेजने को कुछ नहीं है", hg: "Bhejne ko kuch nahi hai"},
  dates: {en: "Check the opening and closing times", hi: "खुलने और बंद होने का समय जाँचें", hg: "Khulne aur band hone ka time check karo"},
  db: {en: "Database error", hi: "डेटाबेस में गड़बड़ी", hg: "Database mein gadbad"},
  decided: {en: "This late work has already been decided", hi: "देर से आए इस काम पर फ़ैसला हो चुका है", hg: "Der se aaye is kaam par faisla ho chuka hai"},
  entry: {en: "No such student in this round", hi: "इस राउंड में ऐसा कोई छात्र नहीं है", hg: "Is round mein aisa koi student nahi hai"},
  forbidden: {en: "Not allowed", hi: "इसकी अनुमति नहीं है", hg: "Iski permission nahi hai"},
  join: {en: "Join the round first", hi: "पहले राउंड में शामिल हों", hg: "Pehle round join karo"},
  json: {en: "Bad request", hi: "अनुरोध ठीक नहीं है", hg: "Request theek nahi hai"},
  json_only: {en: "JSON only", hi: "सिर्फ़ JSON अनुरोध", hg: "Sirf JSON request"},
  late: {en: "Late work needs your decision first", hi: "देर से आए काम पर पहले आपका फ़ैसला चाहिए", hg: "Der se aaye kaam par pehle aapka faisla chahiye"},
  late_list: {en: "Work sent after the close needs your decision in the list of late work", hi: "बंद होने के बाद आए काम पर \"देर से भेजा काम\" सूची में आपका फ़ैसला चाहिए", hg: "Band hone ke baad aaye kaam par \"Der se bheja kaam\" list mein aapka faisla chahiye"},
  late_wait: {en: "{n} late submission(s) still wait for your decision (Organiser → late work)", hi: "देर से भेजे {n} काम अभी आपके फ़ैसले का इंतज़ार कर रहे हैं (आयोजक → देर से भेजा काम)", hg: "{n} late submissions abhi aapke faisle ka intezaar kar rahe hain (Organiser → Der se bheja kaam)"},
  login: {en: "Login required", hi: "पहले साइन इन करें", hg: "Pehle sign in karo"},
  method: {en: "POST only", hi: "ग़लत तरह का अनुरोध (सिर्फ़ POST)", hg: "Galat tarah ki request (sirf POST)"},
  name: {en: "Give the round a name", hi: "राउंड का नाम लिखें", hg: "Round ka naam likho"},
  named: {en: "Only teacher accounts created by the admin can see the school's results", hi: "स्कूल के नतीजे सिर्फ़ एडमिन के बनाए टीचर अकाउंट देख सकते हैं", hg: "School ke results sirf admin ke banaye teacher account dekh sakte hain"},
  no_school: {en: "Your account has no school. Ask the admin to add your school to your account.", hi: "आपके अकाउंट में कोई स्कूल नहीं है। एडमिन से अपना स्कूल जुड़वाएँ।", hg: "Aapke account mein koi school nahi hai. Admin se apna school judwao."},
  not_allowed: {en: "Not allowed", hi: "इसकी अनुमति नहीं है", hg: "Iski permission nahi hai"},
  not_installed: {en: "Not installed", hi: "LMS अभी इंस्टॉल नहीं हुआ है", hg: "LMS abhi install nahi hua hai"},
  open: {en: "The round has not closed yet", hi: "राउंड अभी बंद नहीं हुआ है", hg: "Round abhi band nahi hua hai"},
  open_after: {en: "A student's work can be opened by their teacher once the round has closed", hi: "राउंड बंद होने के बाद ही टीचर छात्र का काम खोल सकते हैं", hg: "Round band hone ke baad hi teacher student ka kaam khol sakte hain"},
  origin: {en: "Not allowed from this website", hi: "इस वेबसाइट से इसकी अनुमति नहीं है", hg: "Is website se iski permission nahi hai"},
  perm: {en: "The server cannot write its files – check the folder permissions", hi: "सर्वर अपनी फ़ाइलें नहीं लिख पा रहा – फ़ोल्डर की अनुमति जाँचें", hg: "Server apni files nahi likh pa raha – folder ki permission check karo"},
  profile: {en: "Please tell us who you are first", hi: "पहले बताइए कि आप कौन हैं", hg: "Pehle batao ki aap kaun ho"},
  rate: {en: "Too many requests – please wait and try again", hi: "बहुत ज़्यादा अनुरोध – थोड़ा रुककर फिर कोशिश करें", hg: "Bahut zyada requests – thoda ruk kar phir try karo"},
  rate_day: {en: "Too many submissions today", hi: "आज बहुत बार भेजा जा चुका है", hg: "Aaj bahut baar bheja ja chuka hai"},
  rate_lookup: {en: "Too many look-ups – try again in a few minutes", hi: "बहुत बार खोजा गया – कुछ मिनट बाद फिर कोशिश करें", hg: "Bahut baar search hua – kuch minute baad phir try karo"},
  rate_wait: {en: "Please wait a moment before sending again", hi: "दोबारा भेजने से पहले थोड़ा रुकें", hg: "Dobara bhejne se pehle thoda ruko"},
  round: {en: "No such round", hi: "ऐसा कोई राउंड नहीं है", hg: "Aisa koi round nahi hai"},
  school: {en: "No school is set – pick a school, or ask the admin to add one to your account", hi: "कोई स्कूल तय नहीं है – स्कूल चुनें, या एडमिन से अपने अकाउंट में स्कूल जुड़वाएँ", hg: "Koi school set nahi hai – school chuno, ya admin se apne account mein school judwao"},
  score: {en: "Bad score", hi: "स्कोर ठीक नहीं है", hg: "Score theek nahi hai"},
  server: {en: "Server error", hi: "सर्वर में गड़बड़ी", hg: "Server mein gadbad"},
  soon: {en: "This round has not opened yet", hi: "यह राउंड अभी खुला नहीं है", hg: "Yeh round abhi khula nahi hai"},
  start: {en: "Start this task from the challenge page first (it needs the internet to start)", hi: "पहले चैलेंज पेज से यह काम शुरू करें (शुरू करने के लिए इंटरनेट चाहिए)", hg: "Pehle challenge page se yeh task shuru karo (shuru karne ke liye internet chahiye)"},
  started_late: {en: "This task was started after the round closed", hi: "यह काम राउंड बंद होने के बाद शुरू हुआ था", hg: "Yeh task round band hone ke baad shuru hua tha"},
  student: {en: "Students take part; teachers see their school's results", hi: "हिस्सा छात्र लेते हैं; टीचर अपने स्कूल के नतीजे देखते हैं", hg: "Hissa students lete hain; teachers apne school ke results dekhte hain"},
  sub: {en: "No such submission", hi: "ऐसा कोई भेजा गया काम नहीं है", hg: "Aisa koi bheja gaya kaam nahi hai"},
  task: {en: "This task cannot be opened", hi: "यह काम खोला नहीं जा सकता", hg: "Yeh task khola nahi ja sakta"},
  task_band: {en: "This task is not in your band of the round", hi: "यह काम इस राउंड में आपके बैंड का नहीं है", hg: "Yeh task is round mein aapke band ka nahi hai"},
  task_none: {en: "No such task", hi: "ऐसा कोई काम नहीं है", hg: "Aisa koi task nahi hai"},
  tasks: {en: "Check the tasks of the round", hi: "राउंड के काम जाँचें", hg: "Round ke tasks check karo"},
  tasks_max: {en: "At most {n} tasks in a band", hi: "एक बैंड में ज़्यादा से ज़्यादा {n} काम", hg: "Ek band mein max {n} tasks"},
  tasks_pick: {en: "Pick the tasks of at least one band", hi: "कम से कम एक बैंड के काम चुनें", hg: "Kam se kam ek band ke tasks chuno"},
  tasks_used: {en: "A task with students' work in it cannot be taken out of the round", hi: "जिस काम में छात्रों का काम जमा है, उसे राउंड से हटाया नहीं जा सकता", hg: "Jis task mein students ka kaam jama hai, use round se hataya nahi ja sakta"},
  teachers_only: {en: "Teachers only", hi: "यह सिर्फ़ टीचर के लिए है", hg: "Yeh sirf teacher ke liye hai"},
  tries: {en: "Not possible with this number of tries", hi: "मौक़ों की इस संख्या के साथ यह नहीं हो सकता", hg: "Itne chances ke saath yeh nahi ho sakta"},
  tries_left: {en: "No tries left for this task", hi: "इस काम के लिए कोई मौक़ा नहीं बचा", hg: "Is task ke liye koi chance nahi bacha"},
  tries_range: {en: "Tries per task: 1 to {n}", hi: "हर काम के मौक़े: 1 से {n}", hg: "Har task ke chances: 1 se {n}"},
  type: {en: "JSON only", hi: "सिर्फ़ JSON अनुरोध", hg: "Sirf JSON request"},
  unknown: {en: "Unknown action", hi: "सर्वर यह काम नहीं पहचानता", hg: "Server yeh kaam nahi pehchanta"},
  which_school: {en: "Which school?", hi: "कौन-सा स्कूल?", hg: "Kaun sa school?"},
  who: {en: "This work belongs to another student: it is sent when they sign in", hi: "यह किसी दूसरे छात्र का काम है: उनके साइन इन करने पर भेजा जाएगा", hg: "Yeh kisi doosre student ka kaam hai: unke sign in karne par bheja jayega"}
};
/** {en, hi, hg} for an error thrown by net.js api(): the words of its key or code with {n} filled, else the server's text. */
export function serverText(error) {
  const own = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(SERVER_TEXT, k);   // a code like "constructor" is not a word of ours
  const row = error && ((own(error.key) && SERVER_TEXT[error.key]) || (own(error.code) && SERVER_TEXT[error.code]));
  const args = (error && error.args) || {};
  if (!row || (row.en.match(/\{\w+\}/g) || []).some(h => args[h.slice(1, -1)] == null)) return {en: error?.message || ''};
  const fill = s => s.replace(/\{(\w+)\}/g, (m, k) => String(args[k]));
  return {en: fill(row.en), hi: fill(row.hi), hg: fill(row.hg)};
}

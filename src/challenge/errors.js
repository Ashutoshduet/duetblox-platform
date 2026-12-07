// Server answers of the DUET STEM Challenge (challenge.php) in English, हिन्दी and Hinglish (Build 12). The server sends
// a short stable code beside its English text; a code not listed here shows the server's text as it is.
// The same words are in the LMS challenge page (lms-build/challenge/hub.js) and Robotics Lab 360 (robotics/js/dcui.js).
export const SERVER_TEXT = {
  csrf: {en: "Session expired – please reload the page", hi: "सत्र ख़त्म हो गया – कृपया पेज दोबारा खोलें", hg: "Session khatam ho gaya – page reload karo"},
  login: {en: "Login required", hi: "पहले साइन इन करें", hg: "Pehle sign in karo"},
  profile: {en: "Please tell us who you are first", hi: "पहले बताइए कि आप कौन हैं", hg: "Pehle batao ki aap kaun ho"},
  server: {en: "Server error", hi: "सर्वर में गड़बड़ी", hg: "Server mein gadbad"},
  school: {en: "Your account has no school. Ask the admin to add your school to your account.", hi: "आपके अकाउंट में कोई स्कूल नहीं है। एडमिन से अपना स्कूल जुड़वाएँ।", hg: "Aapke account mein koi school nahi hai. Admin se apna school judwao."},
  round: {en: "No such round", hi: "ऐसा कोई राउंड नहीं है", hg: "Aisa koi round nahi hai"},
  student: {en: "Students take part; teachers see their school's results", hi: "हिस्सा छात्र लेते हैं; टीचर अपने स्कूल के नतीजे देखते हैं", hg: "Hissa students lete hain; teachers apne school ke results dekhte hain"},
  closed: {en: "This round has closed", hi: "यह राउंड बंद हो चुका है", hg: "Yeh round band ho chuka hai"},
  soon: {en: "This round has not opened yet", hi: "यह राउंड अभी खुला नहीं है", hg: "Yeh round abhi khula nahi hai"},
  band: {en: "Which band? Chingari (Class 3-5), Jwala (6-8) or Mashaal (9-12)", hi: "कौन-सा बैंड? चिंगारी (कक्षा 3-5), ज्वाला (6-8) या मशाल (9-12)", hg: "Kaun sa band? Chingari (Class 3-5), Jwala (6-8) ya Mashaal (9-12)"},
  band_empty: {en: "This round has no tasks for that band", hi: "इस राउंड में उस बैंड के लिए कोई काम नहीं है", hg: "Is round mein us band ke liye koi task nahi hai"},
  task: {en: "No such task", hi: "ऐसा कोई काम नहीं है", hg: "Aisa koi task nahi hai"},
  join: {en: "Join the round first", hi: "पहले राउंड में शामिल हों", hg: "Pehle round join karo"},
  task_band: {en: "This task is not in your band of the round", hi: "यह काम इस राउंड में आपके बैंड का नहीं है", hg: "Yeh task is round mein aapke band ka nahi hai"},
  tries: {en: "No tries left for this task", hi: "इस काम के लिए कोई मौक़ा नहीं बचा", hg: "Is task ke liye koi chance nahi bacha"},
  data_empty: {en: "Nothing to submit", hi: "भेजने को कुछ नहीं है", hg: "Bhejne ko kuch nahi hai"},
  code_long: {en: "The code is too long", hi: "कोड बहुत लंबा है", hg: "Code bahut lamba hai"},
  circuit_bad: {en: "Bad circuit", hi: "सर्किट ठीक नहीं है", hg: "Circuit theek nahi hai"},
  data: {en: "This submission is too big", hi: "भेजा गया काम बहुत बड़ा है", hg: "Bheja gaya kaam bahut bada hai"},
  who: {en: "This work belongs to another student: it is sent when they sign in", hi: "यह किसी दूसरे छात्र का काम है: उनके साइन इन करने पर भेजा जाएगा", hg: "Yeh kisi doosre student ka kaam hai: unke sign in karne par bheja jayega"},
  score: {en: "Bad score", hi: "स्कोर ठीक नहीं है", hg: "Score theek nahi hai"},
  rate_day: {en: "Too many submissions today", hi: "आज बहुत बार भेजा जा चुका है", hg: "Aaj bahut baar bheja ja chuka hai"},
  start: {en: "Start this task from the challenge page first (it needs the internet to start)", hi: "पहले चैलेंज पेज से यह काम शुरू करें (शुरू करने के लिए इंटरनेट चाहिए)", hg: "Pehle challenge page se yeh task shuru karo (shuru karne ke liye internet chahiye)"},
  started_late: {en: "This task was started after the round closed", hi: "यह काम राउंड बंद होने के बाद शुरू हुआ था", hg: "Yeh task round band hone ke baad shuru hua tha"},
  certs: {en: "The certificates of this round have been made: work sent now cannot count", hi: "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब भेजा गया काम नहीं गिना जाएगा", hg: "Is round ke certificates ban chuke hain: ab bheja gaya kaam nahi gina jayega"},
  rate: {en: "Please wait a moment before sending again", hi: "दोबारा भेजने से पहले थोड़ा रुकें", hg: "Dobara bhejne se pehle thoda ruko"},
  sub: {en: "No such submission", hi: "ऐसा कोई भेजा गया काम नहीं है", hg: "Aisa koi bheja gaya kaam nahi hai"},
  not_allowed: {en: "Not allowed", hi: "इसकी अनुमति नहीं है", hg: "Iski permission nahi hai"},
  open_after: {en: "A student's work can be opened by their teacher once the round has closed", hi: "राउंड बंद होने के बाद ही टीचर छात्र का काम खोल सकते हैं", hg: "Round band hone ke baad hi teacher student ka kaam khol sakte hain"},
  rate_lookup: {en: "Too many look-ups – try again in a few minutes", hi: "बहुत बार खोजा गया – कुछ मिनट बाद फिर कोशिश करें", hg: "Bahut baar search hua – kuch minute baad phir try karo"},
  late: {en: "Work sent after the close needs your decision in the list of late work", hi: "बंद होने के बाद आए काम पर \"देर से भेजा काम\" सूची में आपका फ़ैसला चाहिए", hg: "Band hone ke baad aaye kaam par \"Der se bheja kaam\" list mein aapka faisla chahiye"},
  decided: {en: "This late work has already been decided", hi: "देर से आए इस काम पर फ़ैसला हो चुका है", hg: "Der se aaye is kaam par faisla ho chuka hai"},
  certs_late: {en: "The certificates of this round have been made: late work can no longer be decided", hi: "इस राउंड के सर्टिफ़िकेट बन चुके हैं: अब देर से आए काम पर फ़ैसला नहीं हो सकता", hg: "Is round ke certificates ban chuke hain: ab der se aaye kaam par faisla nahi ho sakta"},
  teachers_only: {en: "Teachers only", hi: "यह सिर्फ़ टीचर के लिए है", hg: "Yeh sirf teacher ke liye hai"},
  admins_only: {en: "Admins only", hi: "यह सिर्फ़ एडमिन के लिए है", hg: "Yeh sirf admin ke liye hai"},
  named: {en: "Only teacher accounts created by the admin can see the school's results", hi: "स्कूल के नतीजे सिर्फ़ एडमिन के बनाए टीचर अकाउंट देख सकते हैं", hg: "School ke results sirf admin ke banaye teacher account dekh sakte hain"}
};
/** {en, hi, hg} for an error thrown by net.js api(): the code's words with {n} filled, else the server's own text. */
export function serverText(error) {
  const row = error && SERVER_TEXT[error.code];
  if (!row) return {en: error?.message || ''};
  const fill = s => s.replace(/\{(\w+)\}/g, (m, k) => (error.args && error.args[k] != null ? String(error.args[k]) : m));
  return {en: fill(row.en), hi: fill(row.hi), hg: fill(row.hg)};
}

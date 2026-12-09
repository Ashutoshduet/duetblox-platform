// Titli Blocks (DUET Jugnu's picture-block editor) in English, हिन्दी and Hinglish (Build 12).
// English block names, units and help stay in model.js (saved projects and the compiler use them); this file only
// gives the words a child sees. Rows are [English, हिन्दी, Hinglish]; {name} placeholders are filled by jt().
import {BLOCK_TYPES, CONDITION_TYPES, JUNIOR_BLOCK_HELP, JUNIOR_MODEL_TYPES, TRIGGERS, findJuniorBlocks} from './model.js';
import {getLang, text, LANGS} from '../i18n/lang.js';
import {JUNIOR_CHALLENGES} from '../celebrations/junior-milestones.js';

const I = lang => Math.max(0, LANGS.indexOf(lang));

// block names [हिन्दी, Hinglish] (English is BLOCK_TYPES[type].label)
export const BLOCK_TEXT = {
  bounce: ['किनारे से लौटो', 'Kinare se lauto'], direction: ['दिशा चुनो', 'Disha chuno'], setX: ['X रखो', 'X rakho'], setY: ['Y रखो', 'Y rakho'],
  rotationStyle: ['मुड़ने का तरीका', 'Mudne ka tareeka'], move: ['आगे बढ़ो', 'Aage badho'], turn: ['घूमो', 'Ghoomo'],
  right: ['दाएँ जाओ', 'Right jao'], left: ['बाएँ जाओ', 'Left jao'], up: ['ऊपर जाओ', 'Upar jao'], down: ['नीचे जाओ', 'Neeche jao'],
  turnLeft: ['बाएँ घूमो', 'Left ghoomo'], hop: ['कूदो', 'Koodo'], home: ['घर लौटो', 'Ghar lauto'], random: ['कहीं भी जाओ', 'Kahin bhi jao'],
  say: ['बोलो', 'Bolo'], grow: ['बड़ा हो', 'Bada ho'], shrink: ['छोटा हो', 'Chhota ho'], resetSize: ['असली आकार', 'Asli size'],
  show: ['दिखो', 'Dikho'], hide: ['छिपो', 'Chhupo'], nextCostume: ['अगली पोशाक', 'Agla costume'], costume: ['पोशाक', 'Costume'],
  wait: ['रुको', 'Ruko'], repeat: ['दोहराओ', 'Dohrao'], forever: ['हमेशा दोहराओ', 'Hamesha dohrao'], stop: ['रोको', 'Roko'],
  speed: ['रफ़्तार', 'Speed'], end: ['स्क्रिप्ट ख़त्म', 'Script khatam'], scene: ['दृश्य पर जाओ', 'Scene par jao'],
  waitUntil: ['तब तक रुको', 'Tab tak ruko'], repeatUntil: ['तब तक दोहराओ', 'Tab tak dohrao'], if: ['अगर', 'Agar'], ifElse: ['अगर / वरना', 'Agar / warna'],
  message: ['संदेश भेजो', 'Message bhejo'], messageWait: ['भेजो और रुको', 'Bhejo aur ruko'], startSound: ['आवाज़ शुरू करो', 'Awaaz shuru karo'],
  stopSounds: ['आवाज़ें बंद करो', 'Awaazein band karo'], volume: ['आवाज़ कितनी तेज़', 'Awaaz kitni tez'], sound: ['आवाज़ बजाओ', 'Awaaz bajao'],
  penDown: ['पेन नीचे', 'Pen neeche'], penUp: ['पेन ऊपर', 'Pen upar'], clear: ['ड्रॉइंग मिटाओ', 'Drawing mitao'], penColor: ['पेन का रंग', 'Pen ka rang'],
  penSize: ['पेन की मोटाई', 'Pen ki motai'], stamp: ['छाप लगाओ', 'Chhaap lagao'], predict: ['पहचानो', 'Pehchano'], sayPrediction: ['पहचान बोलो', 'Pehchaan bolo'],
  pinHigh: ['पिन चालू', 'Pin on'], pinLow: ['पिन बंद', 'Pin off'], pwm: ['PWM आउटपुट', 'PWM output'], servo: ['सर्वो कोण', 'Servo angle'],
  tone: ['सुर बजाओ', 'Tone bajao'], noTone: ['सुर बंद', 'Tone band'], analogSay: ['एनालॉग बोलो', 'Analog bolo'], digitalSay: ['डिजिटल बोलो', 'Digital bolo'],
};
export const UNIT_TEXT = {degrees: ['डिग्री', 'degree'], pixels: ['पिक्सेल', 'pixel'], squares: ['खाने', 'khaane'], seconds: ['सेकंड', 'second'], percent: ['प्रतिशत', 'percent'], times: ['बार', 'baar'], power: ['ताकत', 'power'], hertz: ['हर्ट्ज़', 'hertz']};
export const HELP_TEXT = {
  bounce: ['स्टेज का किनारा छूते ही मुड़ जाओ। इसे लूप के अंदर "आगे बढ़ो" के बाद लगाओ।', 'Stage ka kinara chhoote hi mud jao. Ise loop ke andar "Aage badho" ke baad lagao.'],
  direction: ['किस ओर मुँह करना है, चुनो: 90 दाएँ, −90 बाएँ, 0 ऊपर, 180 नीचे।', 'Kis taraf mooh karna hai, chuno: 90 right, −90 left, 0 upar, 180 neeche.'],
  setX: ['किरदार को दाएँ-बाएँ रखो। X = 0 बीच में है।', 'Character ko right-left rakho. X = 0 beech mein hai.'],
  setY: ['किरदार को ऊपर-नीचे रखो। Y = 0 बीच में है।', 'Character ko upar-neeche rakho. Y = 0 beech mein hai.'],
  rotationStyle: ['दाएँ-बाएँ पलटना, पूरा घूमना या बिल्कुल न मुड़ना चुनो।', 'Right-left palatna, poora ghoomna ya bilkul na mudna chuno.'],
  move: ['किरदार जिस ओर देख रहा है, उसी ओर आगे बढ़ो।', 'Character jis taraf dekh raha hai, usi taraf aage badho.'],
  turn: ['घड़ी की सुई की ओर इतनी डिग्री घूमो।', 'Ghadi ki sui ki taraf itni degree ghoomo.'],
  right: ['खानों में दाएँ खिसको। हर खाना 20 पिक्सेल का है।', 'Khaanon mein right khisko. Har khaana 20 pixel ka hai.'],
  left: ['खानों में बाएँ खिसको। हर खाना 20 पिक्सेल का है।', 'Khaanon mein left khisko. Har khaana 20 pixel ka hai.'],
  up: ['खानों में ऊपर खिसको। हर खाना 20 पिक्सेल का है।', 'Khaanon mein upar khisko. Har khaana 20 pixel ka hai.'],
  down: ['खानों में नीचे खिसको। हर खाना 20 पिक्सेल का है।', 'Khaanon mein neeche khisko. Har khaana 20 pixel ka hai.'],
  turnLeft: ['घड़ी की सुई से उलटी ओर इतनी डिग्री घूमो।', 'Ghadi ki sui se ulti taraf itni degree ghoomo.'],
  hop: ['ऊपर कूदो और उसी ऊँचाई पर लौट आओ।', 'Upar koodo aur usi oonchai par laut aao.'],
  home: ['किरदार की शुरुआती जगह पर लौटो।', 'Character ki shuruaati jagah par lauto.'],
  random: ['स्टेज पर किसी भी जगह कूद जाओ।', 'Stage par kisi bhi jagah kood jao.'],
  say: ['कुछ सेकंड के लिए बोलने वाला गुब्बारा दिखाओ।', 'Kuch second ke liye bolne wala gubbara dikhao.'],
  grow: ['किरदार को बड़ा करो।', 'Character ko bada karo.'], shrink: ['किरदार को छोटा करो।', 'Character ko chhota karo.'],
  resetSize: ['किरदार को शुरुआती आकार में लाओ।', 'Character ko shuruaati size mein lao.'],
  show: ['किरदार को दिखाओ।', 'Character ko dikhao.'], hide: ['किरदार को छिपाओ।', 'Character ko chhupao.'],
  nextCostume: ['अगली पोशाक पहनो।', 'Agla costume pehno.'], costume: ['पहले से बनी या अपनी अपलोड की हुई पोशाक चुनो।', 'Pehle se bana ya apna upload kiya costume chuno.'],
  wait: ['इस स्क्रिप्ट को कुछ सेकंड रोको।', 'Is script ko kuch second roko.'],
  repeat: ['अंदर के कदम तय बार चलाओ।', 'Andar ke kadam tay baar chalao.'],
  forever: ['"रोको" दबाने तक अंदर के कदम दोहराते रहो।', '"Roko" dabane tak andar ke kadam dohraate raho.'],
  stop: ['सारी स्क्रिप्ट, यह स्क्रिप्ट, या इस किरदार की बाकी स्क्रिप्ट रोको।', 'Saari scripts, yeh script, ya is character ki baaki scripts roko.'],
  speed: ['खानों वाली चाल और कूदने की रफ़्तार बदलो।', 'Khaanon wali chaal aur koodne ki speed badlo.'],
  end: ['यह स्क्रिप्ट अभी ख़त्म करो।', 'Yeh script abhi khatam karo.'],
  scene: ['दृश्य बदलो और उसके किरदार शुरू करो।', 'Scene badlo aur uske characters shuru karo.'],
  waitUntil: ['शर्त सही होने तक रुको। बाकी स्क्रिप्ट चलती रहती हैं।', 'Shart sahi hone tak ruko. Baaki scripts chalti rehti hain.'],
  repeatUntil: ['जब तक शर्त ग़लत है, अंदर के कदम दोहराओ। सही होते ही रुक जाओ।', 'Jab tak shart galat hai, andar ke kadam dohrao. Sahi hote hi ruk jao.'],
  if: ['शर्त सही हो, तभी "तो" वाले कदम चलाओ।', 'Shart sahi ho, tabhi "To" wale kadam chalao.'],
  ifElse: ['शर्त देखकर "तो" या "वरना" वाले कदम चलाओ।', 'Shart dekh kar "To" ya "Warna" wale kadam chalao.'],
  message: ['रंगीन संदेश भेजो, उसी रंग वाली स्क्रिप्ट शुरू होंगी।', 'Rangeen message bhejo, usi rang wali scripts shuru hongi.'],
  messageWait: ['रंगीन संदेश भेजो और उसी रंग वाली स्क्रिप्ट ख़त्म होने तक रुको।', 'Rangeen message bhejo aur usi rang wali scripts khatam hone tak ruko.'],
  startSound: ['आवाज़ शुरू करो और तुरंत अगले ब्लॉक पर जाओ।', 'Awaaz shuru karo aur turant agle block par jao.'],
  stopSounds: ['बजती हुई सारी आवाज़ें बंद करो।', 'Bajti hui saari awaazein band karo.'],
  volume: ['इस किरदार की आवाज़ कितनी तेज़ हो: 0 यानी चुप, 100 सबसे तेज़।', 'Is character ki awaaz kitni tez ho: 0 yaani chup, 100 sabse tez.'],
  sound: ['आवाज़ बजाओ और उसके ख़त्म होने तक रुको।', 'Awaaz bajao aur uske khatam hone tak ruko.'],
  penDown: ['किरदार के चलते ही ड्रॉइंग शुरू करो।', 'Character ke chalte hi drawing shuru karo.'],
  penUp: ['किरदार के चलने पर ड्रॉइंग बंद करो।', 'Character ke chalne par drawing band karo.'],
  clear: ['पेन की सारी ड्रॉइंग और छापें मिटाओ।', 'Pen ki saari drawing aur chhaapein mitao.'],
  penColor: ['ड्रॉइंग का रंग चुनो।', 'Drawing ka rang chuno.'], penSize: ['पेन की मोटाई चुनो।', 'Pen ki motai chuno.'],
  stamp: ['स्टेज पर किरदार की एक छाप बनाओ।', 'Stage par character ki ek chhaap banao.'],
  predict: ['अपने सिखाए मॉडल से अभी का चित्र, आवाज़ या मुद्रा (pose) पहचानो।', 'Apne sikhaye model se abhi ki image, awaaz ya pose pehchano.'],
  sayPrediction: ['आख़िरी पहचान का नाम बोलने वाले गुब्बारे में दिखाओ।', 'Aakhiri pehchaan ka naam bolne wale gubbare mein dikhao.'],
  pinHigh: ['जुड़े हुए बोर्ड का डिजिटल आउटपुट चालू करो।', 'Jude hue board ka digital output on karo.'],
  pinLow: ['जुड़े हुए बोर्ड का डिजिटल आउटपुट बंद करो।', 'Jude hue board ka digital output off karo.'],
  pwm: ['PWM वाली पिन की ताकत तय करो।', 'PWM wali pin ki taakat tay karo.'],
  servo: ['जुड़ी हुई सर्वो मोटर का कोण तय करो।', 'Judi hui servo motor ka angle tay karo.'],
  tone: ['जुड़े हुए बज़र से सुर बजाओ।', 'Jude hue buzzer se tone bajao.'], noTone: ['जुड़ा हुआ बज़र बंद करो।', 'Juda hua buzzer band karo.'],
  analogSay: ['एनालॉग सेंसर वाली पिन पढ़ो और उसका मान दिखाओ।', 'Analog sensor wali pin padho aur uski value dikhao.'],
  digitalSay: ['डिजिटल इनपुट पिन पढ़ो और उसका मान दिखाओ।', 'Digital input pin padho aur uski value dikhao.'],
};
export const TRIGGER_TEXT = {flag: ['जब खेल शुरू हो', 'Jab play shuru ho'], tap: ['जब किरदार को टैप करें', 'Jab character ko tap karein'], bump: ['जब किरदार टकराएँ', 'Jab characters takrayein'], message: ['जब संदेश आए', 'Jab message aaye'], key: ['जब कोई बटन दबे', 'Jab koi key dabe']};
export const CONDITION_TEXT = {touchingEdge: ['किनारे को छू रहा है', 'Kinare ko chhoo raha hai'], touchingCharacter: ['दूसरे किरदार को छू रहा है', 'Doosre character ko chhoo raha hai'], keyPressed: ['कोई बटन दबा है', 'Koi key dabi hai'], mlAccepted: ['पहचान मान ली गई', 'Pehchaan maan li gayi'], mlLabel: ['मानी गई पहचान का यह नाम है', 'Maani gayi pehchaan ka yeh naam hai']};
export const MODEL_TEXT = {image: ['चित्र', 'Image'], sound: ['आवाज़', 'Sound'], pose: ['मुद्रा (pose)', 'Pose']};
export const CATEGORY_TEXT = {motion: ['Motion', 'चाल', 'Chaal'], looks: ['Looks', 'रूप', 'Roop'], events: ['Events', 'घटनाएँ', 'Events'], control: ['Control', 'नियंत्रण', 'Control'], sound: ['Sound', 'आवाज़', 'Awaaz'], pen: ['Pen', 'पेन', 'Pen'], ai: ['AI', 'AI', 'AI'], devices: ['Devices', 'डिवाइस', 'Devices'], all: ['All blocks', 'सारे ब्लॉक', 'Saare blocks']};
export const CHOICE_TEXT = {
  'Flip left / right': ['दाएँ-बाएँ पलटो', 'Right-left palto'], 'Turn all around': ['पूरा घूमो', 'Poora ghoomo'], 'Stay upright': ['सीधे रहो', 'Seedhe raho'],
  Slow: ['धीमी', 'Dheemi'], Normal: ['सामान्य', 'Normal'], Fast: ['तेज़', 'Tez'], 'All scripts': ['सारी स्क्रिप्ट', 'Saari scripts'], 'This script': ['यह स्क्रिप्ट', 'Yeh script'],
  'Other scripts here': ['यहाँ की बाकी स्क्रिप्ट', 'Yahan ki baaki scripts'], Chime: ['घंटी', 'Ghanti'], Image: ['चित्र', 'Image'], Sound: ['आवाज़', 'Sound'], Pose: ['मुद्रा (pose)', 'Pose'],
  orange: ['नारंगी', 'naarangi'], red: ['लाल', 'laal'], blue: ['नीला', 'neela'], green: ['हरा', 'hara'], purple: ['बैंगनी', 'baingani'], yellow: ['पीला', 'peela'],
  space: ['स्पेस', 'Space'], any: ['कोई भी बटन', 'Koi bhi key'], 'up arrow': ['ऊपर वाला तीर', 'Upar wala arrow'], 'down arrow': ['नीचे वाला तीर', 'Neeche wala arrow'], 'left arrow': ['बाएँ वाला तीर', 'Left wala arrow'], 'right arrow': ['दाएँ वाला तीर', 'Right wala arrow'],
  meadow: ['घास का मैदान', 'Ghaas ka maidan'], studio: ['स्टूडियो', 'Studio'], 'space-backdrop': ['अंतरिक्ष', 'Antariksh'],
  fox: ['लोमड़ी', 'Lomdi'], robot: ['रोबोट', 'Robot'], star: ['तारा', 'Taara'], zuni: ['ज़ूनी', 'Zuni'],
};
export const CHALLENGE_TEXT = {
  right: {title: ['3 खाने दाएँ चलो', '3 khaane right chalo'], hint: ['चाल → "दाएँ जाओ" में 3 खाने लगाओ। उसी पंक्ति में 60 पिक्सेल दाईं ओर पहुँचो।', 'Chaal → "Right jao" mein 3 khaane lagao. Usi line mein 60 pixel right pahuncho.'], success: ['तुम्हारा किरदार ठीक 3 खाने दाईं ओर पहुँच गया।', 'Aapka character theek 3 khaane right pahunch gaya.']},
  turn: {title: ['चौथाई चक्कर घूमो', 'Chauthai chakkar ghoomo'], hint: ['"घूमो" में 90 डिग्री लगाओ। शुरुआती दिशा से घड़ी की सुई की ओर चौथाई चक्कर घूमकर रुको।', '"Ghoomo" mein 90 degree lagao. Shuruaati disha se ghadi ki sui ki taraf chauthai chakkar ghoom kar ruko.'], success: ['तुम्हारा किरदार घड़ी की सुई की ओर चौथाई चक्कर घूम गया।', 'Aapka character ghadi ki sui ki taraf chauthai chakkar ghoom gaya.']},
};

// the editor's own words
export const JT = {
  langTitle: ['Language', 'भाषा', 'Bhasha'],
  check: ['Check', 'जाँचो', 'Check'], decisionCondition: ['Decision condition', 'फ़ैसले की शर्त', 'Faisle ki shart'], model: ['Model', 'मॉडल', 'Model'],
  decisionModel: ['Decision model', 'फ़ैसले का मॉडल', 'Faisle ka model'], classLabel: ['Class label', 'पहचान का नाम', 'Pehchaan ka naam'],
  decisionClassLabel: ['Decision class label', 'फ़ैसले वाली पहचान का नाम', 'Faisle wali pehchaan ka naam'], key: ['Key', 'बटन', 'Key'], decisionKey: ['Decision key', 'फ़ैसले का बटन', 'Faisle ki key'],
  mlWaiting: ['This checks the latest result. Use Recognize in a running script to update it; this condition does not sample the camera or microphone.', 'यह सबसे नया नतीजा जाँचता है। उसे नया करने के लिए चलती स्क्रिप्ट में "पहचानो" लगाओ; यह शर्त ख़ुद कैमरा या माइक नहीं देखती।', 'Yeh sabse naya result check karta hai. Use naya karne ke liye chalti script mein "Pehchano" lagao; yeh shart khud camera ya mic nahi dekhti.'],
  mlBefore: ['Put Recognize before this block. A rejected prediction does not run Then.', 'इस ब्लॉक से पहले "पहचानो" लगाओ। जो पहचान नहीं मानी गई, उस पर "तो" नहीं चलता।', 'Is block se pehle "Pehchano" lagao. Jo pehchaan nahi maani gayi, us par "To" nahi chalta.'],
  keyWaiting: ['Click the stage before pressing a key. This block keeps checking until the key is pressed.', 'बटन दबाने से पहले स्टेज पर क्लिक करो। यह ब्लॉक बटन दबने तक जाँचता रहता है।', 'Key dabane se pehle stage par click karo. Yeh block key dabne tak check karta rehta hai.'],
  keyLoop: ['Click the stage before pressing a key. Put this check in a loop to keep listening.', 'बटन दबाने से पहले स्टेज पर क्लिक करो। लगातार सुनने के लिए इस जाँच को लूप में रखो।', 'Key dabane se pehle stage par click karo. Lagataar sunne ke liye is check ko loop mein rakho.'],
  editBranch: ['Edit {b} branch', '"{b}" वाले कदम बदलो', '"{b}" wale kadam badlo'],
  oneStep: ['{n} step', '{n} कदम', '{n} kadam'], manySteps: ['{n} steps', '{n} कदम', '{n} kadam'],
  addStepsHere: ['Add steps here', 'यहाँ कदम जोड़ो', 'Yahan kadam jodo'], then: ['Then', 'तो', 'To'], otherwise: ['Otherwise', 'वरना', 'Warna'],
  ifFalse: ['If false, go to the next block.', 'शर्त ग़लत हो तो अगले ब्लॉक पर जाओ।', 'Shart galat ho to agle block par jao.'],
  oneInside: ['{n} step inside', 'अंदर {n} कदम', 'Andar {n} kadam'], manyInside: ['{n} steps inside', 'अंदर {n} कदम', 'Andar {n} kadam'],
  blockAria: ['{i}. {b} block', '{i}. {b} ब्लॉक', '{i}. {b} block'],
  moveEarlier: ['Move block earlier', 'ब्लॉक पहले ले जाओ', 'Block pehle le jao'], moveEarlierAria: ['Move {b} earlier', '{b} को पहले ले जाओ', '{b} ko pehle le jao'],
  moveLater: ['Move block later', 'ब्लॉक बाद में ले जाओ', 'Block baad mein le jao'], moveLaterAria: ['Move {b} later', '{b} को बाद में ले जाओ', '{b} ko baad mein le jao'],
  duplicate: ['Duplicate block', 'ब्लॉक की कॉपी बनाओ', 'Block ki copy banao'], duplicateAria: ['Duplicate {b} block', '{b} ब्लॉक की कॉपी बनाओ', '{b} block ki copy banao'],
  remove: ['Remove block', 'ब्लॉक हटाओ', 'Block hatao'], removeAria: ['Remove {b} block', '{b} ब्लॉक हटाओ', '{b} block hatao'],
  wordsToSay: ['Words to say', 'बोलने के शब्द', 'Bolne ke shabd'], choiceAria: ['{b} choice', '{b} का विकल्प', '{b} ka option'],
  penColorAria: ['Pen color', 'पेन का रंग', 'Pen ka rang'], pin: ['Pin', 'पिन', 'Pin'], pinAria: ['{b} pin', '{b} पिन', '{b} pin'],
  added: ['Added {b}.', '{b} जुड़ गया।', '{b} jud gaya.'], addedInside: ['Added {b} inside this branch.', '{b} इस हिस्से के अंदर जुड़ गया।', '{b} is hisse ke andar jud gaya.'],
  movedInto: ['Moved the block into this script.', 'ब्लॉक इस स्क्रिप्ट में आ गया।', 'Block is script mein aa gaya.'],
  movedBlock: ['Moved block. The story runs from left to right.', 'ब्लॉक खिसक गया। कहानी बाएँ से दाएँ चलती है।', 'Block khisak gaya. Kahani left se right chalti hai.'],
  scriptPlaced: ['Script placed. Add more blocks, then press the green flag.', 'स्क्रिप्ट रख दी गई। और ब्लॉक जोड़ो, फिर हरा झंडा दबाओ।', 'Script rakh di gayi. Aur blocks jodo, phir hara jhanda dabao.'],
  noFullscreen: ['This browser cannot show the stage in full screen.', 'यह ब्राउज़र स्टेज को पूरी स्क्रीन पर नहीं दिखा सकता।', 'Yeh browser stage ko poori screen par nahi dikha sakta.'],
  copiedScript: ['Copied this script. You are editing the new copy.', 'स्क्रिप्ट की कॉपी बन गई। अब तुम नई कॉपी बदल रहे हो।', 'Script ki copy ban gayi. Ab aap nayi copy badal rahe ho.'],
  chooseScene: ['Choose a scene before adding media.', 'चित्र या आवाज़ जोड़ने से पहले कोई दृश्य चुनो।', 'Image ya awaaz jodne se pehle koi scene chuno.'],
  max20Costumes: ['A character can have up to 20 custom costumes.', 'एक किरदार की अपनी 20 पोशाकें तक हो सकती हैं।', 'Ek character ke apne 20 costumes tak ho sakte hain.'],
  max12Chars: ['A scene can have up to 12 characters.', 'एक दृश्य में 12 किरदार तक हो सकते हैं।', 'Ek scene mein 12 characters tak ho sakte hain.'],
  max100Media: ['Use at most 100 custom media assets.', 'ज़्यादा से ज़्यादा 100 अपने चित्र और आवाज़ें जोड़ो।', 'Zyada se zyada 100 apni images aur awaazein jodo.'],
  addedSound: ['Added {name}. Choose it in a Play sound block.', '{name} जुड़ गई। इसे "आवाज़ बजाओ" ब्लॉक में चुनो।', '{name} jud gayi. Ise "Awaaz bajao" block mein chuno.'],
  addedMedia: ['Added {name}.', '{name} जुड़ गया।', '{name} jud gaya.'],
  stageNotReady: ['The Scratch stage is not ready.', 'Scratch स्टेज अभी तैयार नहीं है।', 'Scratch stage abhi taiyaar nahi hai.'],
  stageSlow: ['The Scratch stage took too long to respond. Try resetting it.', 'Scratch स्टेज ने जवाब देने में बहुत देर की। इसे रीसेट करके देखो।', 'Scratch stage ne jawab dene mein bahut der ki. Ise reset karke dekho.'],
  restarted: ['Stage restarted. Your story and edits are safe. Press Play when it is ready.', 'स्टेज फिर से शुरू हुआ। तुम्हारी कहानी और बदलाव सुरक्षित हैं। तैयार होने पर "चलाओ" दबाओ।', 'Stage phir se shuru hua. Aapki kahani aur badlav safe hain. Taiyaar hone par "Chalao" dabao.'],
  wasRestarted: ['The stage was restarted.', 'स्टेज फिर से शुरू किया गया।', 'Stage phir se shuru kiya gaya.'],
  oldStage: ['This coding stage is an older version. Save your project, reconnect to the internet, then update DUET Jugnu.', 'यह कोडिंग स्टेज पुराना है। प्रोजेक्ट सेव करो, इंटरनेट से जुड़ो, फिर DUET जुगनू अपडेट करो।', 'Yeh coding stage purana hai. Project save karo, internet se judo, phir DUET Jugnu update karo.'],
  readyNotice: ['Ready to make something wonderful.', 'कुछ शानदार बनाने के लिए तैयार।', 'Kuch shaandaar banane ke liye taiyaar.'],
  startingEngine: ['Starting the Scratch engine…', 'Scratch इंजन शुरू हो रहा है…', 'Scratch engine shuru ho raha hai…'],
  goalReached: ['You reached your goal!', 'तुमने लक्ष्य पा लिया!', 'Aapne goal pa liya!'],
  goalHelped: ['{s} What helped your code work?', '{s} तुम्हारे कोड के चलने में किस बात ने मदद की?', '{s} Aapke code ke chalne mein kis baat ne madad ki?'],
  tryThis: ['Your story ran to the end. Try this: {hint}', 'तुम्हारी कहानी आख़िर तक चली। यह करके देखो: {hint}', 'Aapki kahani aakhir tak chali. Yeh karke dekho: {hint}'],
  storyLife: ['You brought your story to life!', 'तुमने अपनी कहानी में जान डाल दी!', 'Aapne apni kahani mein jaan daal di!'],
  storyEnd: ['Your story ran to the end. What would you like to try next?', 'तुम्हारी कहानी आख़िर तक चली। अब आगे क्या करके देखोगे?', 'Aapki kahani aakhir tak chali. Ab aage kya karke dekhoge?'],
  running: ['Story is running. Tap Stop to end it.', 'कहानी चल रही है। रोकने के लिए "रोको" दबाओ।', 'Kahani chal rahi hai. Rokne ke liye "Roko" dabao.'],
  finished: ['Story finished. Play again or try another block.', 'कहानी ख़त्म। फिर से चलाओ या कोई और ब्लॉक आज़माओ।', 'Kahani khatam. Phir se chalao ya koi aur block try karo.'],
  cantStart: ['The stage could not start. Try Restart stage.', 'स्टेज शुरू नहीं हो सका। "स्टेज फिर शुरू करो" दबाओ।', 'Stage shuru nahi ho saka. "Stage phir shuru karo" dabao.'],
  cantRun: ['The Scratch stage could not run this project.', 'Scratch स्टेज यह प्रोजेक्ट नहीं चला सका।', 'Scratch stage yeh project nahi chala saka.'],
  closed: ['The Titli Blocks stage was closed.', 'तितली ब्लॉक्स का स्टेज बंद हो गया।', 'Titli Blocks ka stage band ho gaya.'],
  slowStart: ['The stage is taking longer to start. Use Restart stage to try again; your story is kept.', 'स्टेज शुरू होने में देर लग रही है। "स्टेज फिर शुरू करो" दबाओ; तुम्हारी कहानी सुरक्षित है।', 'Stage shuru hone mein der lag rahi hai. "Stage phir shuru karo" dabao; aapki kahani safe hai.'],
  runningScene: ['Running {scene}. All characters start together.', '{scene} चल रहा है। सारे किरदार एक साथ शुरू होते हैं।', '{scene} chal raha hai. Saare characters ek saath shuru hote hain.'],
  backToStart: ['Back to the starting positions.', 'सब शुरुआती जगह पर वापस।', 'Sab shuruaati jagah par wapas.'],
  stopped: ['Program stopped.', 'प्रोग्राम रुक गया।', 'Program ruk gaya.'],
  didNotStop: ['The stage did not stop in time, so it was restarted. Your story and edits are safe.', 'स्टेज समय पर नहीं रुका, इसलिए फिर से शुरू किया गया। तुम्हारी कहानी और बदलाव सुरक्षित हैं।', 'Stage time par nahi ruka, isliye phir se shuru kiya gaya. Aapki kahani aur badlav safe hain.'],
  savedDevice: ['Titli Blocks project saved to your device.', 'तितली ब्लॉक्स प्रोजेक्ट तुम्हारे डिवाइस पर सेव हो गया।', 'Titli Blocks project aapke device par save ho gaya.'],
  tooBig35: ['Choose a Titli Blocks project smaller than 35 MB.', '35 MB से छोटा तितली ब्लॉक्स प्रोजेक्ट चुनो।', '35 MB se chhota Titli Blocks project chuno.'],
  opened: ['Opened {title}.', '{title} खुल गया।', '{title} khul gaya.'],
  blocksInside: ['Blocks inside {b}', '{b} के अंदर के ब्लॉक', '{b} ke andar ke blocks'], programBlocks: ['Program blocks for script {n}', 'स्क्रिप्ट {n} के ब्लॉक', 'Script {n} ke blocks'],
  start: ['Start', 'शुरू', 'Shuru'], duplicated: ['Duplicated {b}.', '{b} की कॉपी बन गई।', '{b} ki copy ban gayi.'],
  addNext: ['Add the next block', 'अगला ब्लॉक जोड़ो', 'Agla block jodo'], findFirst: ['Find your first block', 'अपना पहला ब्लॉक ढूँढो', 'Apna pehla block dhoondho'],
  editorLabel: ['Titli Blocks coding editor', 'तितली ब्लॉक्स कोडिंग एडिटर', 'Titli Blocks coding editor'], workspace: ['Workspace', 'वर्कस्पेस', 'Workspace'],
  backWorkspace: ['Back to Workspace', 'वर्कस्पेस पर वापस', 'Workspace par wapas'], back: ['Back', 'वापस', 'Wapas'], explore: ['Explore', 'और देखो', 'Aur dekho'],
  openProject: ['Open project', 'प्रोजेक्ट खोलो', 'Project kholo'], projectTitle: ['Titli Blocks project title', 'तितली ब्लॉक्स प्रोजेक्ट का नाम', 'Titli Blocks project ka naam'],
  kgCourseTitle: ['KG picture course: 43 lessons for Nursery, LKG and UKG', 'KG चित्र कोर्स: नर्सरी, LKG और UKG के 43 पाठ', 'KG picture course: Nursery, LKG aur UKG ke 43 lessons'],
  kgCourse: ['KG course', 'KG कोर्स', 'KG course'], kgCourseAria: ['KG picture course', 'KG चित्र कोर्स', 'KG picture course'],
  openStory: ['Open story', 'कहानी खोलो', 'Kahani kholo'], saveStory: ['Save story', 'कहानी सेव करो', 'Kahani save karo'],
  saveProject: ['Save project', 'प्रोजेक्ट सेव करो', 'Project save karo'], saveProjectTitle: ['Save the complete DUET Jugnu project', 'पूरा DUET जुगनू प्रोजेक्ट सेव करो', 'Poora DUET Jugnu project save karo'],
  stopInputs: ['Stop camera and microphone', 'कैमरा और माइक बंद करो', 'Camera aur mic band karo'],
  help: ['Titli Blocks help', 'तितली ब्लॉक्स: मदद', 'Titli Blocks: madad'], helpTitle: ['Your first story', 'तुम्हारी पहली कहानी', 'Aapki pehli kahani'],
  helpSteps: ['1. Drag a picture block onto the canvas. 2. Connect more blocks from left to right. 3. Press the green flag to play.', '1. एक चित्र वाला ब्लॉक खींचकर कैनवास पर रखो। 2. बाएँ से दाएँ और ब्लॉक जोड़ो। 3. चलाने के लिए हरा झंडा दबाओ।', '1. Ek picture wala block kheench kar canvas par rakho. 2. Left se right aur blocks jodo. 3. Chalane ke liye hara jhanda dabao.'],
  helpMore: ['Click a number to change it. Drag a yellow start block to move its whole script. Use Events for tap, keyboard and message starts. Click a palette block to add it without dragging.', 'संख्या बदलने के लिए उस पर क्लिक करो। पूरी स्क्रिप्ट खिसकाने के लिए पीला "शुरू" ब्लॉक खींचो। टैप, कीबोर्ड या संदेश से शुरू करने के लिए "घटनाएँ" देखो। बिना खींचे जोड़ने के लिए ब्लॉक पर क्लिक करो।', 'Number badalne ke liye us par click karo. Poori script khiskane ke liye peela "Shuru" block kheencho. Tap, keyboard ya message se shuru karne ke liye "Events" dekho. Bina kheenche jodne ke liye block par click karo.'],
  gotIt: ['Got it', 'ठीक है', 'Theek hai'],
  viewAndPlay: ['Titli Blocks view and playback', 'तितली ब्लॉक्स: क्या दिखे और चलाना', 'Titli Blocks: kya dikhe aur chalana'], view: ['Titli Blocks view', 'तितली ब्लॉक्स: क्या दिखे', 'Titli Blocks: kya dikhe'],
  code: ['Code', 'कोड', 'Code'], stage: ['Stage', 'स्टेज', 'Stage'], playStory: ['Play story', 'कहानी चलाओ', 'Kahani chalao'], wait: ['Wait…', 'रुको…', 'Ruko…'],
  play: ['Play', 'चलाओ', 'Chalao'], stopStory: ['Stop story', 'कहानी रोको', 'Kahani roko'], playing: ['Playing', 'चल रही है', 'Chal rahi hai'],
  ready: ['Ready', 'तैयार', 'Taiyaar'], loading: ['Loading', 'लोड हो रहा है', 'Load ho raha hai'],
  charCode: ['{name}’s code', '{name} का कोड', '{name} ka code'], connectHint: ['Connect blocks. Make something happen.', 'ब्लॉक जोड़ो। कुछ कमाल करो।', 'Blocks jodo. Kuch kamaal karo.'],
  addScript: ['Add script', 'स्क्रिप्ट जोड़ो', 'Script jodo'], scriptStart: ['Script start event', 'स्क्रिप्ट कब शुरू हो', 'Script kab shuru ho'],
  startMsgColor: ['Start message color', 'शुरू करने वाले संदेश का रंग', 'Shuru karne wale message ka rang'], startKey: ['Start key', 'शुरू करने वाला बटन', 'Shuru karne wali key'],
  copyScript: ['Copy script', 'स्क्रिप्ट की कॉपी बनाओ', 'Script ki copy banao'], removeScript: ['Remove selected script', 'चुनी हुई स्क्रिप्ट हटाओ', 'Chuni hui script hatao'],
  nestedPath: ['Nested block path', 'ब्लॉक के अंदर का रास्ता', 'Block ke andar ka raasta'], script: ['Script', 'स्क्रिप्ट', 'Script'], backOne: ['Back one level', 'एक कदम पीछे', 'Ek kadam peeche'],
  branchTrue: ['These steps run when the condition is true (Then).', 'ये कदम तब चलते हैं जब शर्त सही हो ("तो")।', 'Yeh kadam tab chalte hain jab shart sahi ho ("To").'],
  branchFalse: ['These steps run when the condition is false (Otherwise).', 'ये कदम तब चलते हैं जब शर्त ग़लत हो ("वरना")।', 'Yeh kadam tab chalte hain jab shart galat ho ("Warna").'],
  branchUntil: ['These steps repeat while the condition is false. They stop when it becomes true.', 'जब तक शर्त ग़लत है, ये कदम दोहराए जाते हैं। शर्त सही होते ही रुक जाते हैं।', 'Jab tak shart galat hai, yeh kadam dohraaye jaate hain. Shart sahi hote hi ruk jaate hain.'],
  branchRepeat: ['These steps repeat together.', 'ये कदम एक साथ दोहराए जाते हैं।', 'Yeh kadam ek saath dohraaye jaate hain.'],
  branchAfter: ['Add blocks below, then go back to continue your story.', 'नीचे ब्लॉक जोड़ो, फिर कहानी आगे बढ़ाने के लिए वापस जाओ।', 'Neeche blocks jodo, phir kahani aage badhane ke liye wapas jao.'],
  undoEdit: ['Undo edit', 'बदलाव वापस लो', 'Badlav wapas lo'], redoEdit: ['Redo edit', 'बदलाव फिर करो', 'Badlav phir karo'], undo: ['Undo', 'वापस', 'Wapas'], redo: ['Redo', 'फिर करो', 'Phir karo'],
  findBlock: ['Find a block…', 'ब्लॉक ढूँढो…', 'Block dhoondho…'], findBlockAria: ['Find a Titli Blocks block', 'तितली ब्लॉक्स का कोई ब्लॉक ढूँढो', 'Titli Blocks ka koi block dhoondho'],
  clearSearch: ['Clear search', 'खोज हटाओ', 'Search hatao'], results: ['{n} results across all categories', 'सारी श्रेणियों में {n} नतीजे', 'Saari categories mein {n} results'],
  counts: ['{b} blocks · {t} start events', '{b} ब्लॉक · शुरू करने के {t} तरीके', '{b} blocks · shuru karne ke {t} tareeke'],
  categories: ['Block categories', 'ब्लॉक की श्रेणियाँ', 'Block categories'], prevBlocks: ['Previous blocks', 'पिछले ब्लॉक', 'Pichhle blocks'],
  searchResults: ['Titli Blocks block search results', 'तितली ब्लॉक्स: खोज के नतीजे', 'Titli Blocks: search results'], catBlocks: ['{c} blocks', '{c} ब्लॉक', '{c} blocks'],
  addedScript: ['Added a script: {t}.', 'एक स्क्रिप्ट जुड़ी: {t}।', 'Ek script judi: {t}.'], startNewScript: ['Start a new script', 'नई स्क्रिप्ट शुरू करो', 'Nayi script shuru karo'],
  max1000: ['Use no more than 1,000 blocks in a Titli Blocks project', 'तितली ब्लॉक्स प्रोजेक्ट में 1,000 से ज़्यादा ब्लॉक मत लगाओ', 'Titli Blocks project mein 1,000 se zyada blocks mat lagao'],
  max8: ['Use no more than eight nested loops or decisions', 'एक के अंदर एक, आठ से ज़्यादा लूप या फ़ैसले मत लगाओ', 'Ek ke andar ek, aath se zyada loops ya faisle mat lagao'],
  addBlockAria: ['Add {b} block', '{b} ब्लॉक जोड़ो', '{b} block jodo'],
  noMatch: ['No matching blocks. Try “move”, “wait”, “sound” or choose All blocks.', 'ऐसा कोई ब्लॉक नहीं मिला। “आगे”, “रुको”, “आवाज़” लिखकर देखो या "सारे ब्लॉक" चुनो।', 'Aisa koi block nahi mila. “aage”, “ruko”, “awaaz” likh kar dekho ya "Saare blocks" chuno.'],
  controlNote: ['If chooses what happens next. Put steps in Then for a true condition, and Otherwise for a false one. After that, the story continues.', '"अगर" तय करता है कि आगे क्या होगा। शर्त सही हो तो कदम "तो" में रखो, ग़लत हो तो "वरना" में। उसके बाद कहानी आगे चलती है।', '"Agar" tay karta hai ki aage kya hoga. Shart sahi ho to kadam "To" mein rakho, galat ho to "Warna" mein. Uske baad kahani aage chalti hai.'],
  recordSounds: ['Record or upload sounds', 'आवाज़ रिकॉर्ड करो या अपलोड करो', 'Awaaz record karo ya upload karo'], yourSounds: ['Your sounds', 'तुम्हारी आवाज़ें', 'Aapki awaazein'],
  aiNote: ['Train or import a model in ML Studio first. Recognition uses the latest test sample or a microphone/camera started there. To react to a result, add Recognize, then a Control → If / otherwise block. This palette does not turn devices on.', 'पहले ML स्टूडियो में मॉडल सिखाओ या लाओ। पहचान वहाँ के आख़िरी टेस्ट या वहीं चालू किए माइक/कैमरे से होती है। नतीजे पर कुछ करवाने के लिए "पहचानो" लगाओ, फिर नियंत्रण → "अगर / वरना" ब्लॉक। यह हिस्सा कोई डिवाइस चालू नहीं करता।', 'Pehle ML Studio mein model sikhao ya lao. Pehchaan wahan ke aakhiri test ya wahin chalu kiye mic/camera se hoti hai. Result par kuch karwane ke liye "Pehchano" lagao, phir Control → "Agar / warna" block. Yeh hissa koi device on nahi karta.'],
  devicesNote: ['Connect and configure a supported board in Boards & robots first. Pin numbers depend on the selected board.', 'पहले "बोर्ड और रोबोट" में कोई चलने वाला बोर्ड जोड़ो और सेट करो। पिन नंबर चुने हुए बोर्ड पर निर्भर हैं।', 'Pehle "Boards aur robots" mein koi supported board jodo aur set karo. Pin number chune hue board par depend karte hain.'],
  dragConnect: ['Drag to connect.', 'जोड़ने के लिए खींचो।', 'Jodne ke liye kheencho.'], clickAdd: ['Click to add.', 'जोड़ने के लिए क्लिक करो।', 'Jodne ke liye click karo.'],
  moreBlocks: ['More blocks', 'और ब्लॉक', 'Aur blocks'], more: ['More', 'और', 'Aur'],
  stagePanel: ['Stage and character settings', 'स्टेज और किरदार की सेटिंग', 'Stage aur character ki settings'],
  readyPlay: ['Ready to play', 'चलाने को तैयार', 'Chalane ko taiyaar'], updateNeeded: ['Update needed', 'अपडेट चाहिए', 'Update chahiye'], gettingReady: ['Getting ready', 'तैयार हो रहा है', 'Taiyaar ho raha hai'],
  stageTitle: ['Titli Blocks Scratch stage', 'तितली ब्लॉक्स का Scratch स्टेज', 'Titli Blocks ka Scratch stage'], gridScale: ['20 pixels per square', 'हर खाना 20 पिक्सेल', 'Har khaana 20 pixel'],
  needsUpdate: ['This stage needs an update', 'इस स्टेज को अपडेट चाहिए', 'Is stage ko update chahiye'], stageLoading: ['Getting the stage ready…', 'स्टेज तैयार हो रहा है…', 'Stage taiyaar ho raha hai…'],
  oneMoment: ['One moment…', 'एक पल…', 'Ek pal…'], resetPositions: ['Reset starting positions', 'शुरुआती जगह पर लाओ', 'Shuruaati jagah par lao'],
  showGrid: ['Show stage grid', 'स्टेज पर खाने दिखाओ', 'Stage par khaane dikhao'], expandStage: ['Expand stage', 'स्टेज बड़ा करो', 'Stage bada karo'],
  editsSaved: ['Edits saved. They appear after Stop or the next Play.', 'बदलाव सेव हो गए। "रोको" या अगली बार "चलाओ" के बाद दिखेंगे।', 'Badlav save ho gaye. "Roko" ya agli baar "Chalao" ke baad dikhenge.'],
  restartStage: ['Restart stage', 'स्टेज फिर शुरू करो', 'Stage phir shuru karo'], updateJugnu: ['Update DUET Jugnu', 'DUET जुगनू अपडेट करो', 'DUET Jugnu update karo'],
  tryChallenge: ['Try a small challenge', 'एक छोटा चैलेंज आज़माओ', 'Ek chhota challenge try karo'], storyGoal: ['Story goal', 'कहानी का लक्ष्य', 'Kahani ka goal'],
  freePlay: ['Free play · your own ideas', 'खुला खेल · अपने आइडिया', 'Khula khel · apne ideas'],
  exploreFreely: ['Explore freely. A finished story earns a first-run celebration; it is not a score or a test.', 'खुलकर खोजो। कहानी पूरी चलने पर पहली बार जश्न होता है; यह कोई नंबर या टेस्ट नहीं है।', 'Khul kar explore karo. Kahani poori chalne par pehli baar celebration hota hai; yeh koi number ya test nahi hai.'],
  goalsNote: ['Goals check the selected character’s position or direction after a finished run. Your blocks stay as you made them.', 'कहानी पूरी चलने के बाद लक्ष्य चुने हुए किरदार की जगह या दिशा जाँचते हैं। तुम्हारे ब्लॉक वैसे ही रहते हैं जैसे तुमने बनाए।', 'Kahani poori chalne ke baad goal chune hue character ki jagah ya disha check karte hain. Aapke blocks waise hi rehte hain jaise aapne banaye.'],
  characters: ['Characters', 'किरदार', 'Characters'], paintChar: ['Paint selected character', 'चुने हुए किरदार को रंगो', 'Chune hue character ko paint karo'],
  addChar: ['Add character', 'किरदार जोड़ो', 'Character jodo'], add: ['Add', 'जोड़ो', 'Jodo'], chooseChar: ['Choose a character', 'किरदार चुनो', 'Character chuno'],
  pickFriend: ['Pick a new friend', 'एक नया दोस्त चुनो', 'Ek naya dost chuno'], uploadChar: ['Upload character', 'किरदार अपलोड करो', 'Character upload karo'],
  closePicker: ['Close character picker', 'किरदार चुनना बंद करो', 'Character chunna band karo'], scenes: ['Scenes', 'दृश्य', 'Scenes'],
  paintBackdrop: ['Paint selected backdrop', 'चुनी हुई पृष्ठभूमि रंगो', 'Chuna hua backdrop paint karo'], addScene: ['Add scene', 'दृश्य जोड़ो', 'Scene jodo'],
  editCharScene: ['Edit character & scene', 'किरदार और दृश्य बदलो', 'Character aur scene badlo'], yourCharacter: ['YOUR CHARACTER', 'तुम्हारा किरदार', 'AAPKA CHARACTER'],
  characterName: ['Character name', 'किरदार का नाम', 'Character ka naam'], removeChar: ['Remove character', 'किरदार हटाओ', 'Character hatao'],
  removeCharAria: ['Remove selected character', 'चुना हुआ किरदार हटाओ', 'Chuna hua character hatao'],
  startX: ['Start X', 'शुरुआती X', 'Shuruaati X'], startY: ['Start Y', 'शुरुआती Y', 'Shuruaati Y'], sizePct: ['Size %', 'आकार %', 'Size %'], directionDeg: ['Direction °', 'दिशा °', 'Disha °'],
  startingCostume: ['Starting costume', 'शुरुआती पोशाक', 'Shuruaati costume'], uploadCostume: ['Upload costume', 'पोशाक अपलोड करो', 'Costume upload karo'], paintCostume: ['Paint costume', 'पोशाक रंगो', 'Costume paint karo'],
  scene: ['Scene', 'दृश्य', 'Scene'], sceneName: ['Scene name', 'दृश्य का नाम', 'Scene ka naam'], removeScene: ['Remove scene', 'दृश्य हटाओ', 'Scene hatao'],
  removeSceneAria: ['Remove selected scene', 'चुना हुआ दृश्य हटाओ', 'Chuna hua scene hatao'], uploadBackdrop: ['Upload backdrop', 'पृष्ठभूमि अपलोड करो', 'Backdrop upload karo'],
  paintBackdropBtn: ['Paint backdrop', 'पृष्ठभूमि रंगो', 'Backdrop paint karo'], savedImage: ['Saved image', 'सेव किया चित्र', 'Save ki hui image'],
  savedBackdrop: ['Saved backdrop image', 'सेव की हुई पृष्ठभूमि', 'Save kiya hua backdrop'], builtInBackdrop: ['Built-in backdrop', 'पहले से बनी पृष्ठभूमि', 'Pehle se bana backdrop'],
  stageNote: ['Play starts at the selected scene. Go to scene blocks switch scenes and stop the old scene’s scripts. Tap characters to run their tap scripts. Click the stage, then press a key to run key scripts.', '"चलाओ" चुने हुए दृश्य से शुरू होता है। "दृश्य पर जाओ" ब्लॉक दृश्य बदलते हैं और पुराने दृश्य की स्क्रिप्ट रोक देते हैं। टैप वाली स्क्रिप्ट चलाने के लिए किरदार पर टैप करो। बटन वाली स्क्रिप्ट के लिए पहले स्टेज पर क्लिक करो, फिर बटन दबाओ।', '"Chalao" chune hue scene se shuru hota hai. "Scene par jao" blocks scene badalte hain aur purane scene ki scripts rok dete hain. Tap wali scripts chalane ke liye character par tap karo. Key wali scripts ke liye pehle stage par click karo, phir key dabao.'],
  seqWarnOne: ['1 block after {b} will not run in this script.', '{b} के बाद का 1 ब्लॉक इस स्क्रिप्ट में नहीं चलेगा।', '{b} ke baad ka 1 block is script mein nahi chalega.'],
  seqWarnMany: ['{n} blocks after {b} will not run in this script.', '{b} के बाद के {n} ब्लॉक इस स्क्रिप्ट में नहीं चलेंगे।', '{b} ke baad ke {n} blocks is script mein nahi chalenge.'],
  seqForever: ['Move those steps inside Forever or into another script.', 'उन कदमों को "हमेशा दोहराओ" के अंदर या किसी दूसरी स्क्रिप्ट में ले जाओ।', 'Un kadmon ko "Hamesha dohrao" ke andar ya kisi doosri script mein le jao.'],
  seqOther: ['Move those steps before it or into another script.', 'उन कदमों को उससे पहले या किसी दूसरी स्क्रिप्ट में ले जाओ।', 'Un kadmon ko usse pehle ya kisi doosri script mein le jao.'],
  // Build 27: the "Your sounds" dialog in English, हिन्दी and Hinglish (the Android app adds sound files only: no microphone)
  auLead: ['Upload audio or record up to 30 seconds. Sounds stay in this project on your device.', 'ऑडियो अपलोड करो या 30 सेकंड तक रिकॉर्ड करो। आवाज़ें इसी प्रोजेक्ट में तुम्हारे डिवाइस पर रहती हैं।', 'Audio upload karo ya 30 second tak record karo. Awaazein isi project mein aapke device par rehti hain.'],
  auLeadApp: ['Add a sound file from this device. Sounds stay in this project on your device.', 'इस डिवाइस से कोई साउंड फ़ाइल जोड़ो। आवाज़ें इसी प्रोजेक्ट में तुम्हारे डिवाइस पर रहती हैं।', 'Is device se koi sound file jodo. Awaazein isi project mein aapke device par rehti hain.'],
  auName: ['Recording name', 'रिकॉर्डिंग का नाम', 'Recording ka naam'],
  auDefaultName: ['My recording', 'मेरी रिकॉर्डिंग', 'Meri recording'],
  auRecord: ['Record microphone', 'माइक से रिकॉर्ड करो', 'Mic se record karo'],
  auStop: ['Stop recording', 'रिकॉर्डिंग रोको', 'Recording roko'],
  auUpload: ['Upload sound', 'आवाज़ अपलोड करो', 'Sound upload karo'],
  auError: ['Could not add this sound: {e} Try another audio file.', 'यह आवाज़ नहीं जुड़ सकी: {e} कोई दूसरी ऑडियो फ़ाइल आज़माओ।', 'Yeh sound nahi jud saki: {e} Koi doosri audio file try karo.'],
  auRecording: ['Recording… stops automatically at 30 seconds.', 'रिकॉर्डिंग हो रही है… 30 सेकंड पर अपने-आप रुक जाएगी।', 'Recording ho rahi hai… 30 second par apne-aap ruk jayegi.'],
  auPreparing: ['Preparing sound…', 'आवाज़ तैयार हो रही है…', 'Sound taiyaar ho raha hai…'],
  auChoose: ['Choose your sound in a Play sound block.', 'अपनी आवाज़ "आवाज़ बजाओ" ब्लॉक में चुनो।', 'Apni awaaz "Awaaz bajao" block mein chuno.'],
  auDone: ['Done', 'हो गया', 'Ho gaya'],
};

export const jt = (key, vars, lang = getLang()) => text(JT, key, vars, lang);
/** A status line kept as {k, v} instead of finished words, so it is said again in the language of the moment;
    a value of v may be a function (a block's name, say), asked at that moment too. words() also takes plain text. */
export const say = (k, v) => ({k, v});
export const words = (m, lang = getLang()) => (m && typeof m === 'object' && m.k ? jt(m.k, Object.fromEntries(Object.entries(m.v || {}).map(([a, x]) => [a, typeof x === 'function' ? x() : x])), lang) : m || '');
const pick = (row, lang, en) => (lang === 'en' || !row ? en : row[I(lang) - 1] || en);
export const blockLabel = (type, lang = getLang()) => pick(BLOCK_TEXT[type], lang, BLOCK_TYPES[type]?.label || type);
export const blockHelp = (type, lang = getLang()) => pick(HELP_TEXT[type], lang, JUNIOR_BLOCK_HELP[type] || '');
export const unitLabel = (unit, lang = getLang()) => pick(UNIT_TEXT[unit], lang, unit || '');
export const triggerLabel = (id, lang = getLang()) => pick(TRIGGER_TEXT[id], lang, TRIGGERS[id] || id);
export const conditionLabel = (id, lang = getLang()) => pick(CONDITION_TEXT[id], lang, CONDITION_TYPES[id] || id);
export const modelLabel = (id, lang = getLang()) => pick(MODEL_TEXT[id], lang, JUNIOR_MODEL_TYPES[id] || id);
export const categoryLabel = (id, lang = getLang()) => text(CATEGORY_TEXT, id, {}, lang);
/** A fixed choice word (dropdown entry, colour, key, backdrop, character kind); names a child typed stay as they are. */
export const choiceLabel = (label, lang = getLang()) => pick(CHOICE_TEXT[label], lang, label);
// the palette shows a block's first choice by its id ('chime', 'left-right' …): English keeps the id, Hindi / Hinglish get the word
const CHOICE_IDS = {chime: 'Chime', image: 'Image', sound: 'Sound', pose: 'Pose', 'left-right': 'Flip left / right', 'all around': 'Turn all around', "don't rotate": 'Stay upright', slow: 'Slow', normal: 'Normal', fast: 'Fast', all: 'All scripts', 'this script': 'This script', 'other scripts in sprite': 'Other scripts here'};
export const choiceIdLabel = (id, lang = getLang()) => (lang === 'en' ? id : choiceLabel(CHOICE_IDS[id] || id, lang));
export const challengeText = (id, part, lang = getLang()) => pick(CHALLENGE_TEXT[id]?.[part], lang, JUNIOR_CHALLENGES[id]?.[part] || '');

/** Block search in the child's language as well as English (the English words always work too). */
export function findBlocks(query = '', category = 'all', lang = getLang()) {
  const english = findJuniorBlocks(query, category);
  if (lang === 'en' || !String(query).trim()) return english;
  const seen = new Set(english.map(([type]) => type));
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const extra = findJuniorBlocks('', category).filter(([type]) => !seen.has(type) && terms.every(term => `${blockLabel(type, lang)} ${blockHelp(type, lang)}`.toLowerCase().includes(term)));
  return english.concat(extra);
}
/** The "blocks after Forever/End/Stop will not run" warning, in the child's language. */
export function sequenceWarning(blocks, lang = getLang()) {
  const index = blocks.findIndex(block => ['forever', 'end', 'scene'].includes(block.type) || (block.type === 'stop' && block.choice !== 'other scripts in sprite'));
  if (index < 0 || index === blocks.length - 1) return '';
  const block = blocks[index], remaining = blocks.length - index - 1;
  return `${jt(remaining === 1 ? 'seqWarnOne' : 'seqWarnMany', {n: remaining, b: blockLabel(block.type, lang)}, lang)} ${jt(block.type === 'forever' ? 'seqForever' : 'seqOther', {}, lang)}`;
}

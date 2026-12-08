// NCF-FS goal tags for the KG picture course (Build 18): which goals of the National Curriculum Framework for the
// Foundational Stage every lesson builds, the words a teacher or parent reads, and ideas to try at home.
//
// Source: National Curriculum Framework for Foundational Stage 2022 (NCF-FS), Ministry of Education, Government of
// India / NCERT, released 20 October 2022 – the curricular goals CG-1 … CG-13 under the domains of development, and the
// competencies (C-x.y) under each goal: https://ncert.nic.in/pdf/NCF_for_Foundational_Stage_20_October_2022.pdf
// The English goal and competency texts below are NCF-FS's own words (checked against the NCF-FS goals and
// competencies as reprinted in the Samagra Shiksha Chandigarh "Preschool-I" syllabus,
// https://ssachd.nic.in/sites/default/files/Preschool-I.pdf); two long competencies are shortened where marked.
// The Hindi and Hinglish texts are our own plain translations for teachers and parents.
// Only the competencies our lessons build are listed; a tag is a competency code, and its goal is the code's CG.

import {LESSONS, UNITS} from './lessons.js';
import {totalStars} from './store.js';

export const NCF_SOURCE = 'NCF-FS 2022 (Ministry of Education / NCERT, 20 Oct 2022)';

export const NCF_DOMAINS = {
  phy: ['Physical development', 'शारीरिक विकास', 'Physical development'],
  sed: ['Socio-emotional and ethical development', 'सामाजिक-भावनात्मक और नैतिक विकास', 'Socio-emotional aur naitik vikas'],
  cog: ['Cognitive development', 'संज्ञानात्मक विकास', 'Cognitive vikas'],
  lan: ['Language and literacy development', 'भाषा और साक्षरता विकास', 'Bhasha aur literacy vikas'],
  aes: ['Aesthetic and cultural development', 'सौंदर्य और सांस्कृतिक विकास', 'Aesthetic aur cultural vikas'],
  plh: ['Positive learning habits', 'सीखने की अच्छी आदतें', 'Seekhne ki achhi aadatein'],
};

// [domain, full goal text in 3 languages, short name in 3 languages]
const G = (domain, text, short) => ({domain, text, short});
export const NCF_GOALS = {
  'CG-1': G('phy', ['Children develop habits that keep them healthy and safe', 'बच्चे ऐसी आदतें बनाते हैं जो उन्हें स्वस्थ और सुरक्षित रखें', 'Bachche aisi aadatein banate hain jo unhe healthy aur safe rakhein'],
    ['Healthy and safe habits', 'स्वस्थ और सुरक्षित आदतें', 'Healthy aur safe aadatein']),
  'CG-2': G('phy', ['Children develop sharpness in sensorial perceptions', 'बच्चों की इंद्रियों से पहचानने की क्षमता तेज़ होती है', 'Bachchon ki indriyon se pehchanne ki kshamata tez hoti hai'],
    ['Sharp senses: seeing and hearing', 'तेज़ इंद्रियाँ: देखना और सुनना', 'Tez indriyan: dekhna aur sunna']),
  'CG-3': G('phy', ['Children develop a fit and flexible body', 'बच्चों का शरीर स्वस्थ और लचीला बनता है', 'Bachchon ka shareer fit aur lachila banta hai'],
    ['A fit and flexible body', 'स्वस्थ और लचीला शरीर', 'Fit aur lachila shareer']),
  'CG-4': G('sed', ['Children develop emotional intelligence, i.e., the ability to understand and manage their own emotions, and respond positively to social norms', 'बच्चे अपनी भावनाओं को समझना और सँभालना सीखते हैं, और सामाजिक नियमों को अच्छे से अपनाते हैं', 'Bachche apni bhavnaon ko samajhna aur sambhalna seekhte hain, aur social niyamon ko achhe se apnate hain'],
    ['Feelings and getting along', 'भावनाएँ और मिल-जुलकर रहना', 'Bhavnayein aur mil-julkar rehna']),
  'CG-5': G('sed', ['Children develop a positive attitude towards productive work and service or \'Seva\'', 'बच्चों में उपयोगी काम और सेवा के प्रति अच्छा भाव बनता है', 'Bachchon mein upyogi kaam aur seva ke liye achha bhaav banta hai'],
    ['Useful work and seva', 'उपयोगी काम और सेवा', 'Upyogi kaam aur seva']),
  'CG-6': G('sed', ['Children develop a positive regard for the natural environment around them', 'बच्चे अपने आसपास की प्रकृति का सम्मान करना सीखते हैं', 'Bachche apne aas-paas ki prakriti ka samman karna seekhte hain'],
    ['Caring for nature', 'प्रकृति की देखभाल', 'Prakriti ki dekhbhaal']),
  'CG-7': G('cog', ['Children make sense of world around through observation and logical thinking', 'बच्चे देखकर और तर्क से सोचकर अपने आसपास की दुनिया समझते हैं', 'Bachche dekhkar aur logic se sochkar apne aas-paas ki duniya samajhte hain'],
    ['Observing and thinking logically', 'देखना और तर्क से सोचना', 'Dekhna aur logic se sochna']),
  'CG-8': G('cog', ['Children develop mathematical understanding and abilities to recognize the world through quantities, shapes, and measures', 'बच्चे मात्रा, आकार और माप से दुनिया को पहचानने की गणितीय समझ बनाते हैं', 'Bachche quantity, shape aur maap se duniya ko pehchanne ki maths ki samajh banate hain'],
    ['Numbers, shapes and space', 'संख्या, आकार और जगह', 'Number, shape aur jagah']),
  'CG-9': G('lan', ['Children develop effective communication skills for day-to-day interactions in two languages', 'बच्चे रोज़ की बातचीत के लिए दो भाषाओं में अच्छे से बात करना सीखते हैं', 'Bachche roz ki baatcheet ke liye do bhashaon mein achhe se baat karna seekhte hain'],
    ['Talking and listening in two languages', 'दो भाषाओं में बोलना और सुनना', 'Do bhashaon mein bolna aur sunna']),
  'CG-10': G('lan', ['Children develop fluency in reading and writing in Language 1', 'बच्चे पहली भाषा में धाराप्रवाह पढ़ना-लिखना सीखते हैं', 'Bachche pehli bhasha mein fluently padhna-likhna seekhte hain'],
    ['Reading and writing in Language 1', 'पहली भाषा में पढ़ना-लिखना', 'Pehli bhasha mein padhna-likhna']),
  'CG-11': G('lan', ['Children begin to read and write in Language 2', 'बच्चे दूसरी भाषा में पढ़ना-लिखना शुरू करते हैं', 'Bachche doosri bhasha mein padhna-likhna shuru karte hain'],
    ['Starting Language 2', 'दूसरी भाषा की शुरुआत', 'Doosri bhasha ki shuruaat']),
  'CG-12': G('aes', ['Children develop abilities and sensibilities in visual and performing arts, and express their emotions through art in meaningful and joyful ways', 'बच्चे दृश्य और प्रदर्शन कलाओं में क्षमता और रुचि बनाते हैं, और कला से खुशी-खुशी अपनी भावनाएँ व्यक्त करते हैं', 'Bachche visual aur performing arts mein kshamata aur ruchi banate hain, aur art se khushi-khushi apni bhavnayein dikhate hain'],
    ['Art, music and imagination', 'कला, संगीत और कल्पना', 'Art, music aur kalpana']),
  'CG-13': G('plh', ['Children develop habits of learning that allow them to engage actively in formal learning environments like a school classroom', 'बच्चे सीखने की ऐसी आदतें बनाते हैं जिनसे वे स्कूल की कक्षा में सक्रिय होकर भाग ले सकें', 'Bachche seekhne ki aisi aadatein banate hain jinse woh school ki class mein active hokar hissa le sakein'],
    ['Focus, memory and curiosity', 'ध्यान, याद और जिज्ञासा', 'Dhyaan, yaad aur jigyaasa']),
};

// the competencies our lessons build (NCF-FS wording; * = shortened)
export const NCF_COMPETENCIES = {
  'C-2.1': ['Differentiates between shapes, colours, and their shades', 'आकार, रंग और उनके हल्के-गहरे रूप पहचानता है', 'Shapes, rang aur unke halke-gehre roop pehchaanta hai'],
  'C-2.3': ['Differentiates sounds and sound patterns by their pitch, volume, and tempo', 'आवाज़ों और उनके पैटर्न में ऊँचाई, तेज़ी और लय से फ़र्क़ करता है', 'Awaazon aur unke pattern mein oonchai, tezi aur laya se farq karta hai'],
  'C-4.4': ['Shows cooperative behaviour with other children', 'दूसरे बच्चों के साथ मिलकर काम करता है', 'Doosre bachchon ke saath milkar kaam karta hai'],
  'C-7.1': ['Observes and understands different categories of objects and relationships between them', 'चीज़ों की अलग-अलग श्रेणियाँ और उनके आपसी संबंध देखकर समझता है', 'Cheezon ki alag-alag categories aur unke aapsi sambandh dekhkar samajhta hai'],
  'C-7.2': ['Observes and understands cause and effect relationships in nature by forming simple hypothesis and uses observations to explain their hypothesis', 'सरल अनुमान लगाकर कारण और असर को देखता-समझता है, और देखी बातों से अपना अनुमान समझाता है', 'Saral anumaan lagakar kaaran aur asar ko dekhta-samajhta hai, aur dekhi baaton se apna anumaan samjhaata hai'],
  'C-7.3': ['Uses appropriate tools and technology in daily life situations and for learning', 'रोज़ के कामों और सीखने में सही औज़ार और तकनीक का उपयोग करता है', 'Roz ke kaamon aur seekhne mein sahi tools aur technology ka use karta hai'],
  'C-8.2': ['Identifies and extends simple patterns in their surroundings, shapes, and numbers', 'आसपास, आकारों और संख्याओं में सरल पैटर्न पहचानता और आगे बढ़ाता है', 'Aas-paas, shapes aur numbers mein saral pattern pehchaanta aur aage badhata hai'],
  'C-8.3': ['Counts up to 99 both forwards and backwards and in groups of 10s and 20s', '99 तक आगे-पीछे और 10-20 के समूहों में गिनता है', '99 tak aage-peeche aur 10-20 ke groups mein ginta hai'],
  'C-8.8': ['Recognises basic geometric shapes and their observable properties', 'मूल ज्यामितीय आकार और उनकी दिखने वाली विशेषताएँ पहचानता है', 'Basic geometric shapes aur unki dikhne wali visheshtayein pehchaanta hai'],
  'C-8.12': ['Develops adequate and appropriate vocabulary for comprehending and expressing concepts and procedures related to quantities, shapes, space, and measurements', 'मात्रा, आकार, जगह और माप की बातें समझने और कहने के लिए सही शब्द सीखता है', 'Quantity, shape, jagah aur maap ki baatein samajhne aur kehne ke liye sahi shabd seekhta hai'],
  'C-8.13': ['Formulates and solves simple mathematical problems related to quantities, shapes, space, and measurements', 'मात्रा, आकार, जगह और माप से जुड़े सरल गणित के सवाल बनाता और हल करता है', 'Quantity, shape, jagah aur maap se jude saral maths ke sawaal banata aur hal karta hai'],
  'C-9.4': ['Understands oral instructions for a complex task and gives clear oral instructions for the same to others', 'कठिन काम के बोले गए निर्देश समझता है और दूसरों को साफ़ निर्देश देता है', 'Mushkil kaam ke bole gaye nirdesh samajhta hai aur doosron ko saaf nirdesh deta hai'],
  'C-9.6': ['Narrates short stories with clear plot and characters', 'साफ़ कहानी और किरदारों वाली छोटी कहानियाँ सुनाता है', 'Saaf kahani aur kirdaaron wali chhoti kahaniyan sunata hai'],
  'C-12.2': ['Explores and plays with own voice, body, spaces, and a variety of objects to create music, role-play, dance and movement', 'आवाज़, शरीर, जगह और चीज़ों से संगीत, अभिनय, नाच और हलचल बनाकर खेलता है', 'Awaaz, shareer, jagah aur cheezon se music, acting, dance aur movement banakar khelta hai'],
  'C-12.3': ['Innovates and works imaginatively to express a range of ideas and emotions through the arts', 'कला से तरह-तरह के विचार और भावनाएँ कल्पना से नए ढंग में व्यक्त करता है', 'Art se tarah-tarah ke vichaar aur bhavnayein kalpana se naye dhang mein dikhata hai'],
  'C-13.1': ['Attention and intentional action: acquires skills to plan, focus attention, and direct activities to achieve specific goals', 'ध्यान और सोचा-समझा काम: लक्ष्य पाने के लिए योजना बनाना, ध्यान लगाना और काम को दिशा देना सीखता है', 'Dhyaan aur socha-samjha kaam: goal paane ke liye plan banana, dhyaan lagana aur kaam ko disha dena seekhta hai'],
  'C-13.2': ['Memory and mental flexibility: develops working memory, mental flexibility and self-control that help learning in a classroom (*)', 'याद और लचीली सोच: कक्षा में सीखने में मदद करने वाली याददाश्त, लचीली सोच और आत्म-नियंत्रण बनाता है', 'Yaad aur lachili soch: class mein seekhne mein madad karne wali yaaddasht, lachili soch aur self-control banata hai'],
  'C-13.3': ['Observation, wonder, curiosity, and exploration: observes minute details of objects, explores with the senses, tinkers with objects, asks questions (*)', 'अवलोकन, आश्चर्य, जिज्ञासा और खोज: चीज़ों की बारीकियाँ देखता है, इंद्रियों से खोजता है, चीज़ों से जोड़-तोड़ करता है, सवाल पूछता है', 'Observation, aashcharya, jigyaasa aur khoj: cheezon ki baarikiyan dekhta hai, indriyon se khojta hai, cheezon se jod-tod karta hai, sawaal poochhta hai'],
};

// every lesson's competencies (the goal of each is its CG): what the child practises, not a test of it
const T = {
  dir: 'C-8.12 C-8.13 C-13.1', order: 'C-7.1 C-9.6 C-13.1', loop: 'C-8.2 C-13.2', sound: 'C-2.3 C-8.2 C-12.2', colour: 'C-2.1 C-12.3 C-13.1',
  count: 'C-8.3 C-8.13 C-13.1', shape: 'C-8.8 C-8.12 C-8.13', event: 'C-7.2 C-13.3', story: 'C-12.3 C-9.6 C-13.1', fix: 'C-13.2 C-13.3 C-7.2',
};
export const NCF_TAGS = {
  w1: 'C-7.3 C-2.1 C-13.1', w2: 'C-7.3 C-13.1', w3: 'C-7.3 C-13.3',
  'u1-1': T.dir, 'u1-2': 'C-8.3 C-8.12 C-13.1', 'u1-3': T.dir, 'u1-4': T.dir, 'u1-5': T.dir, 'u1-6': T.dir, 'u1-7': T.dir, 'u1-8': 'C-8.13 C-7.2 C-13.3', 'u1-9': 'C-8.12 C-8.2 C-13.1', 'u1-10': 'C-8.13 C-13.1 C-9.4',
  'u2-1': T.order, 'u2-2': 'C-7.1 C-13.2 C-13.1', 'u2-3': T.order, 'u2-4': T.order, 'u2-5': 'C-12.2 C-13.2', 'u2-6': T.order, 'u2-7': 'C-7.2 C-9.6 C-13.1', 'u2-8': T.order, 'u2-9': 'C-9.4 C-7.1 C-13.1', 'u2-10': 'C-9.6 C-12.2 C-13.1',
  'u3-1': T.loop, 'u3-2': 'C-8.2 C-8.3 C-13.2', 'u3-3': T.sound, 'u3-4': 'C-8.2 C-8.12 C-13.2', 'u3-5': T.loop, 'u3-6': 'C-8.2 C-12.2', 'u3-7': 'C-8.3 C-2.3 C-13.2', 'u3-8': 'C-8.2 C-8.3 C-13.2', 'u3-9': 'C-8.2 C-8.12 C-13.2', 'u3-10': 'C-8.2 C-8.13 C-13.2', 'u3-11': 'C-8.2 C-12.2 C-13.2',
  'u4-1': T.sound, 'u4-2': 'C-2.3 C-8.12 C-13.1', 'u4-3': T.colour, 'u4-4': 'C-2.1 C-12.3 C-8.2', 'u4-5': T.colour, 'u4-6': T.sound, 'u4-7': T.sound, 'u4-8': 'C-2.3 C-9.6 C-12.2', 'u4-9': 'C-2.1 C-8.2 C-12.3', 'u4-10': T.colour,
  'u5-1': T.count, 'u5-2': T.count, 'u5-3': T.count, 'u5-4': T.shape, 'u5-5': T.count, 'u5-6': T.shape, 'u5-7': T.count, 'u5-8': T.count, 'u5-9': 'C-8.3 C-8.12 C-8.13', 'u5-10': T.shape, 'u5-11': 'C-8.2 C-8.3 C-8.13',
  'u6-1': T.event, 'u6-2': T.event, 'u6-3': 'C-7.2 C-9.6 C-13.3', 'u6-4': T.event, 'u6-5': 'C-7.2 C-13.2', 'u6-6': T.event, 'u6-7': 'C-7.2 C-8.2 C-13.3', 'u6-8': T.event, 'u6-9': 'C-7.2 C-7.1 C-13.3', 'u6-10': 'C-7.2 C-13.2 C-9.6',
  'u7-1': T.story, 'u7-2': 'C-12.3 C-12.2 C-13.1', 'u7-3': T.story, 'u7-4': 'C-9.6 C-12.3 C-4.4', 'u7-5': T.story, 'u7-6': 'C-12.2 C-12.3 C-8.2',
  'u8-1': T.fix, 'u8-2': 'C-13.2 C-8.3 C-7.2', 'u8-3': T.fix, 'u8-4': 'C-13.2 C-2.1 C-7.2',
};
export const tagsOf = (lessonId) => (NCF_TAGS[lessonId] || '').split(' ').filter(Boolean);
export const goalOf = (code) => 'CG-' + code.slice(2).split('.')[0];
/** the goals a lesson builds, in CG order: ['CG-7', 'CG-8', 'CG-13'] */
export function goalsOf(lessonId) {
  const set = new Set(tagsOf(lessonId).map(goalOf));
  return Object.keys(NCF_GOALS).filter((g) => set.has(g));
}
const IDX = {en: 0, hi: 1, hg: 2};
export const goalShort = (lang, g) => NCF_GOALS[g]?.short[IDX[lang] ?? 0] || g;
export const goalText = (lang, g) => NCF_GOALS[g]?.text[IDX[lang] ?? 0] || g;
export const domainName = (lang, d) => NCF_DOMAINS[d]?.[IDX[lang] ?? 0] || d;
export const competencyText = (lang, c) => NCF_COMPETENCIES[c]?.[IDX[lang] ?? 0] || c;

// 2–3 things to try at home after each unit: everyday Indian homes, no screen and nothing to buy
export const HOME_IDEAS = {
  w: [['Let your child tap and drag gently on any picture book app or photo – one finger, soft taps.', 'बच्चे को किसी भी फ़ोटो या चित्र पर एक उँगली से हल्का टैप करने और खिसकाने दीजिए।', 'Bachche ko kisi bhi photo ya picture par ek ungli se halka tap karne aur khiskane dijiye.'],
    ['Play "stop at the ball": roll a ball, your child walks and stops exactly at it.', '"गेंद पर रुको" खेलिए: गेंद लुढ़काइए, बच्चा चलकर ठीक उसी पर रुके।', '"Ball par ruko" khelein: ball ludhkaiye, bachcha chalkar theek usi par ruke.']],
  u1: [['At home, give walking directions: "two steps right, one step up (towards the door)".', 'घर पर चलने के निर्देश दीजिए: "दो कदम दाएँ, एक कदम ऊपर (दरवाज़े की ओर)"।', 'Ghar par chalne ke nirdesh dijiye: "do kadam right, ek kadam upar (darwaze ki taraf)".'],
    ['Hide a spoon and guide your child to it only with words: left, right, up, down.', 'एक चम्मच छिपाइए और सिर्फ़ शब्दों से बच्चे को वहाँ ले जाइए: बाएँ, दाएँ, ऊपर, नीचे।', 'Ek chammach chhipaiye aur sirf shabdon se bachche ko wahan le jaiye: left, right, upar, neeche.'],
    ['Let your child be the guide and you be the "robot" who follows exactly.', 'बच्चे को रास्ता बताने दीजिए और आप "रोबोट" बनकर ठीक वैसा ही चलिए।', 'Bachche ko raasta batane dijiye aur aap "robot" bankar theek waisa hi chaliye.']],
  u2: [['Talk through the morning: what comes first, next and last? Brush, bath, breakfast, bag.', 'सुबह की बातें कीजिए: पहले क्या, फिर क्या, आख़िर में क्या? ब्रश, नहाना, नाश्ता, बस्ता।', 'Subah ki baatein kijiye: pehle kya, phir kya, aakhir mein kya? Brush, nahana, naashta, bag.'],
    ['Make a sandwich or roti roll together and ask: what if we change the order?', 'साथ में सैंडविच या रोटी रोल बनाइए और पूछिए: क्रम बदल दें तो क्या होगा?', 'Saath mein sandwich ya roti roll banaiye aur poochhiye: kram badal dein to kya hoga?'],
    ['Ask your child to retell a short story in order: first, then, last.', 'बच्चे से कोई छोटी कहानी क्रम से सुनवाइए: पहले, फिर, आख़िर में।', 'Bachche se koi chhoti kahani kram se sunwaiye: pehle, phir, aakhir mein.']],
  u3: [['Find patterns at home: tiles, a rangoli, a bead necklace. Ask "what comes next?"', 'घर में पैटर्न ढूँढिए: टाइल्स, रंगोली, मोतियों की माला। पूछिए "आगे क्या आएगा?"', 'Ghar mein pattern dhoondiye: tiles, rangoli, motiyon ki maala. Poochhiye "aage kya aayega?"'],
    ['Clap a short beat and say "again, three times" – your child repeats it like a loop.', 'छोटी ताल बजाइए और कहिए "फिर से, तीन बार" – बच्चा लूप की तरह दोहराए।', 'Chhoti taal bajaiye aur kahiye "phir se, teen baar" – bachcha loop ki tarah dohraye.'],
    ['While folding clothes, count "fold, press – again" together.', 'कपड़े तह करते हुए साथ में बोलिए "मोड़ो, दबाओ – फिर से"।', 'Kapde tah karte hue saath mein boliye "modo, dabao – phir se".']],
  u4: [['Make music with pots and spoons: play a sound order and let your child copy it.', 'बर्तन और चम्मच से संगीत बनाइए: आवाज़ों का क्रम बजाइए और बच्चे से दोहरवाइए।', 'Bartan aur chammach se music banaiye: awaazon ka kram bajaiye aur bachche se dohrawaiye.'],
    ['Draw a small rangoli together with two colours and name the colours in order.', 'साथ में दो रंगों से छोटी रंगोली बनाइए और रंगों के नाम क्रम से बोलिए।', 'Saath mein do rangon se chhoti rangoli banaiye aur rangon ke naam kram se boliye.'],
    ['Listen outside: which animal or vehicle sound came first?', 'बाहर सुनिए: कौन-से जानवर या गाड़ी की आवाज़ पहले आई?', 'Bahar suniye: kaun se jaanwar ya gaadi ki awaaz pehle aayi?']],
  u5: [['Count steps everywhere: "how many steps to the door?" Then walk and check.', 'हर जगह कदम गिनिए: "दरवाज़े तक कितने कदम?" फिर चलकर देखिए।', 'Har jagah kadam giniye: "darwaze tak kitne kadam?" Phir chalkar dekhiye.'],
    ['Ask for exactly 3 spoons or 4 onions from the kitchen – not more, not less.', 'रसोई से ठीक 3 चम्मच या 4 प्याज़ माँगिए – न ज़्यादा, न कम।', 'Rasoi se theek 3 chammach ya 4 pyaaz maangiye – na zyada, na kam.'],
    ['Find squares and rectangles at home: a window, a book, a tile.', 'घर में चौकोर और आयत ढूँढिए: खिड़की, किताब, टाइल।', 'Ghar mein square aur rectangle dhoondiye: khidki, kitaab, tile.']],
  u6: [['Talk about "when … then …": when the switch is pressed, then the light comes on.', '"जब … तब …" की बात कीजिए: जब स्विच दबाते हैं, तब बत्ती जलती है।', '"Jab … tab …" ki baat kijiye: jab switch dabate hain, tab light jalti hai.'],
    ['Play a signal game: when you clap, your child jumps; when you ring a bell, they sit.', 'इशारे का खेल खेलिए: आप ताली बजाएँ तो बच्चा कूदे; घंटी बजाएँ तो बैठ जाए।', 'Ishare ka khel khelein: aap taali bajayein to bachcha koode; bell bajayein to baith jaaye.'],
    ['Ask "what will happen if …?" before pouring water or pushing a toy car.', 'पानी डालने या गाड़ी धकेलने से पहले पूछिए "अगर … तो क्या होगा?"', 'Paani daalne ya gaadi dhakelne se pehle poochhiye "agar … to kya hoga?"']],
  u7: [['Ask your child to tell you the story they made, with a beginning and an end.', 'बच्चे से उसकी बनाई कहानी शुरू से आख़िर तक सुनिए।', 'Bachche se uski banayi kahani shuru se aakhir tak suniye.'],
    ['Act out the story together with toys or puppets.', 'खिलौनों या कठपुतलियों से कहानी का अभिनय कीजिए।', 'Khilaunon ya kathputliyon se kahani ka abhinay kijiye.'],
    ['Praise new ideas: "that is a different way – and it works!"', 'नए विचारों की तारीफ़ कीजिए: "यह अलग तरीका है – और चलता है!"', 'Naye vichaaron ki tareef kijiye: "yeh alag tareeka hai – aur chalta hai!"']],
  u8: [['Make a "silly mistake" on purpose (shoes on the wrong feet) and let your child fix it.', 'जानबूझकर "मज़ेदार गलती" कीजिए (उल्टे जूते) और बच्चे से ठीक करवाइए।', 'Jaanboojhkar "mazedaar galti" kijiye (ulte joote) aur bachche se theek karwaiye.'],
    ['When something does not work, ask "which part went wrong?" before starting again.', 'कुछ न चले तो दोबारा शुरू करने से पहले पूछिए "कौन-सा हिस्सा गलत हुआ?"', 'Kuch na chale to dobara shuru karne se pehle poochhiye "kaun sa hissa galat hua?"'],
    ['Praise trying again: mistakes help us learn.', 'फिर से कोशिश करने की तारीफ़ कीजिए: गलतियों से हम सीखते हैं।', 'Phir se koshish karne ki tareef kijiye: galtiyon se hum seekhte hain.']],
};

/** what a child has done, from the stars on this device only: lessons, stars, units, NCF-FS goals, the unit now */
export function cardFacts(profile, storyCount = 0) {
  const done = LESSONS.filter((l) => profile.stars[l.id]);
  const goals = new Map();
  for (const l of done) for (const g of goalsOf(l.id)) goals.set(g, (goals.get(g) || 0) + 1);
  const top = [...goals.entries()].sort((a, b) => b[1] - a[1] || Object.keys(NCF_GOALS).indexOf(a[0]) - Object.keys(NCF_GOALS).indexOf(b[0])).slice(0, 5).map(([g, n]) => ({goal: g, lessons: n}));
  const last = LESSONS.find((l) => l.id === profile.last) || done[done.length - 1] || LESSONS[0];
  const units = UNITS.map((u) => { const ls = LESSONS.filter((l) => l.unit === u.id); return {unit: u.id, got: ls.reduce((n, l) => n + (profile.stars[l.id] || 0), 0), all: ls.length * 3}; });
  return {done: done.length, stars: totalStars(profile), stories: storyCount, goals: top, unitNow: last.unit, units};
}

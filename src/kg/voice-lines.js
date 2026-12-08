// Every line a child hears in the KG course (Build 18 voice pack): menus, every lesson, hints, "well done", "try again",
// the story maker and the two-child turns. Children's screens have no words; these recorded lines carry the meaning
// with the pictures. Each line: English, Hindi, Hinglish as it is spoken (in Devanagari, so the Hindi voice says the
// Hindi words right, as Solar System 360 does) and the same Hinglish in Roman letters (for teachers and reviewers).
//
// The clips are made once with Google Cloud Text-to-Speech on the owner's computer (tools/kg-voice/gen_kg_voice.py) and
// shipped in the offline pack (public/kg-voice/<en|hi>/<name>.mp3). A clip's name is a hash of its voice, pace and text,
// so a changed text needs a new clip (the unit test lists any that is missing) and Hindi and Hinglish lines that are
// word for word the same share one clip.
export const VOICES = {en: 'en-IN-Chirp3-HD-Kore', hi: 'hi-IN-Chirp3-HD-Kore'};   // the same narrator in both languages
export const VOICE_RATE = 0.88;   // a little slower than normal, for 3–6 year olds
export const VOICE_LANGS = ['en', 'hi', 'hg'];
export const voiceOf = (lang) => (lang === 'en' ? 'en' : 'hi');   // Hinglish is spoken by the Hindi voice

const V = (en, hi, hg, hgRoman) => ({en, hi, hg, hgRoman});
export const VOICE_LINES = {
  // ---------- menus ----------
  'm.pick': V('Who is playing? Tap your picture.', 'कौन खेल रहा है? अपना चित्र छुओ।', 'कौन खेल रहा है? अपनी पिक्चर पर टैप करो।', 'Kaun khel raha hai? Apni picture par tap karo.'),
  'm.animal': V('Choose your animal.', 'अपना जानवर चुनो।', 'अपना एनिमल चुनो।', 'Apna animal chuno.'),
  'm.colour': V('Now choose a colour.', 'अब एक रंग चुनो।', 'अब एक कलर चुनो।', 'Ab ek colour chuno.'),
  'm.hello': V('Hello, friend! Let\'s play.', 'नमस्ते दोस्त! चलो खेलें।', 'हेलो फ्रेंड! चलो खेलते हैं।', 'Hello friend! Chalo khelte hain.'),
  'm.map': V('Tap the shining stone to play.', 'चमकते पत्थर को छुओ और खेलो।', 'चमकते स्टोन पर टैप करो और खेलो।', 'Chamakte stone par tap karo aur khelo.'),
  // ---------- lesson steps ----------
  's.build': V('Now drag the blocks. Then press the green button.', 'अब ब्लॉक खींचो। फिर हरा बटन दबाओ।', 'अब ब्लॉक्स ड्रैग करो। फिर ग्रीन बटन दबाओ।', 'Ab blocks drag karo. Phir green button dabao.'),
  's.buildTap': V('Put the blocks in the line. Then tap the friend.', 'ब्लॉक लाइन में लगाओ। फिर दोस्त को छुओ।', 'ब्लॉक्स लाइन में लगाओ। फिर फ्रेंड पर टैप करो।', 'Blocks line mein lagao. Phir friend par tap karo.'),
  's.play': V('Press the green button.', 'हरा बटन दबाओ।', 'ग्रीन बटन दबाओ।', 'Green button dabao.'),
  's.tapFriend': V('Now tap the friend.', 'अब दोस्त को छुओ।', 'अब फ्रेंड पर टैप करो।', 'Ab friend par tap karo.'),
  's.full': V('The line is full.', 'लाइन भर गई।', 'लाइन फुल हो गई।', 'Line full ho gayi.'),
  's.free': V('Free play! Make anything you like.', 'खुला खेल! जो मन करे वो बनाओ।', 'फ्री प्ले! जो मन करे वो बनाओ।', 'Free play! Jo man kare wo banao.'),
  'h.hand': V('Look at the hand. Do the same.', 'हाथ को देखो। वैसा ही करो।', 'हाथ को देखो। सेम वैसा ही करो।', 'Haath ko dekho. Same waisa hi karo.'),
  'h.number': V('Tap the number to change it.', 'संख्या बदलने के लिए उसे छुओ।', 'नंबर बदलने के लिए उस पर टैप करो।', 'Number badalne ke liye us par tap karo.'),
  'h.bin': V('Drag this block to the bin.', 'यह ब्लॉक कूड़ेदान में डालो।', 'ये ब्लॉक डस्टबिन में डालो।', 'Ye block dustbin mein daalo.'),
  't.again': V('Almost! Try again.', 'बस थोड़ा-सा! फिर से करो।', 'बस थोड़ा सा! फिर से ट्राई करो।', 'Bas thoda sa! Phir se try karo.'),
  't.bump': V('Bump! Something is in the way. Try another way.', 'धप! रास्ते में कुछ है। दूसरा रास्ता लो।', 'ओह! रास्ते में कुछ है। दूसरा रास्ता ट्राई करो।', 'Oh! Raaste mein kuch hai. Doosra raasta try karo.'),
  't.look': V('Let\'s watch the goal picture again.', 'चलो लक्ष्य वाला चित्र फिर से देखें।', 'चलो गोल वाली पिक्चर फिर से देखें।', 'Chalo goal wali picture phir se dekhein.'),
  'w.3': V('Wonderful! Three stars!', 'वाह! तीन तारे!', 'वाह! तीन स्टार्स!', 'Waah! Teen stars!'),
  'w.2': V('Well done! Two stars!', 'शाबाश! दो तारे!', 'वेल डन! दो स्टार्स!', 'Well done! Do stars!'),
  'w.1': V('You did it! One star!', 'तुमने कर दिखाया! एक तारा!', 'तुमने कर दिया! एक स्टार!', 'Tumne kar diya! Ek star!'),
  // ---------- two children, one board ----------
  'p.choose': V('Two friends! Tap the first picture, then the second picture.', 'दो दोस्त! पहले एक चित्र छुओ, फिर दूसरा।', 'दो फ्रेंड्स! पहले एक पिक्चर पर टैप करो, फिर दूसरी पर।', 'Do friends! Pehle ek picture par tap karo, phir doosri par.'),
  'p.start': V('Two friends, one board. Take turns!', 'दो दोस्त, एक बोर्ड। बारी-बारी से खेलो!', 'दो फ्रेंड्स, एक बोर्ड। बारी-बारी खेलो!', 'Do friends, ek board. Baari-baari khelo!'),
  'p.turn.lion': V('Lion\'s turn!', 'शेर की बारी!', 'शेर की बारी!', 'Sher ki baari!'),
  'p.turn.elephant': V('Elephant\'s turn!', 'हाथी की बारी!', 'हाथी की बारी!', 'Haathi ki baari!'),
  'p.turn.tiger': V('Tiger\'s turn!', 'बाघ की बारी!', 'टाइगर की बारी!', 'Tiger ki baari!'),
  'p.turn.monkey': V('Monkey\'s turn!', 'बंदर की बारी!', 'बंदर की बारी!', 'Bandar ki baari!'),
  'p.turn.rabbit': V('Rabbit\'s turn!', 'खरगोश की बारी!', 'खरगोश की बारी!', 'Khargosh ki baari!'),
  'p.turn.cat': V('Cat\'s turn!', 'बिल्ली की बारी!', 'बिल्ली की बारी!', 'Billi ki baari!'),
  'p.turn.dog': V('Dog\'s turn!', 'कुत्ते की बारी!', 'डॉगी की बारी!', 'Doggy ki baari!'),
  'p.turn.owl': V('Owl\'s turn!', 'उल्लू की बारी!', 'उल्लू की बारी!', 'Ullu ki baari!'),
  'p.turn.frog': V('Frog\'s turn!', 'मेंढक की बारी!', 'मेंढक की बारी!', 'Mendhak ki baari!'),
  'p.turn.panda': V('Panda\'s turn!', 'पांडा की बारी!', 'पांडा की बारी!', 'Panda ki baari!'),
  'p.turn.bear': V('Bear\'s turn!', 'भालू की बारी!', 'भालू की बारी!', 'Bhaalu ki baari!'),
  'p.turn.parrot': V('Parrot\'s turn!', 'तोते की बारी!', 'तोते की बारी!', 'Tote ki baari!'),
  // when both children chose the same animal: the colour of their picture
  'p.col.0': V('Orange friend\'s turn!', 'नारंगी वाले दोस्त की बारी!', 'ऑरेंज वाले फ्रेंड की बारी!', 'Orange wale friend ki baari!'),
  'p.col.1': V('Blue friend\'s turn!', 'नीले वाले दोस्त की बारी!', 'ब्लू वाले फ्रेंड की बारी!', 'Blue wale friend ki baari!'),
  'p.col.2': V('Green friend\'s turn!', 'हरे वाले दोस्त की बारी!', 'ग्रीन वाले फ्रेंड की बारी!', 'Green wale friend ki baari!'),
  'p.col.3': V('Purple friend\'s turn!', 'बैंगनी वाले दोस्त की बारी!', 'पर्पल वाले फ्रेंड की बारी!', 'Purple wale friend ki baari!'),
  'p.col.4': V('Pink friend\'s turn!', 'गुलाबी वाले दोस्त की बारी!', 'पिंक वाले फ्रेंड की बारी!', 'Pink wale friend ki baari!'),
  'p.col.5': V('Yellow friend\'s turn!', 'पीले वाले दोस्त की बारी!', 'येलो वाले फ्रेंड की बारी!', 'Yellow wale friend ki baari!'),
  // ---------- story maker ----------
  'st.shelf': V('Your stories! Tap one to play it, or tap plus for a new story.', 'तुम्हारी कहानियाँ! चलाने के लिए एक को छुओ, या नई कहानी के लिए प्लस छुओ।', 'तुम्हारी स्टोरीज़! प्ले करने के लिए एक पर टैप करो, या नई स्टोरी के लिए प्लस पर।', 'Tumhari stories! Play karne ke liye ek par tap karo, ya nayi story ke liye plus par.'),
  'st.place': V('Let\'s make a story! Choose a place.', 'चलो कहानी बनाएँ! एक जगह चुनो।', 'चलो स्टोरी बनाते हैं! एक जगह चुनो।', 'Chalo story banate hain! Ek jagah chuno.'),
  'st.cast': V('Now choose up to three friends. Then tap the tick.', 'अब तीन तक दोस्त चुनो। फिर सही के निशान को छुओ।', 'अब तीन तक फ्रेंड्स चुनो। फिर टिक पर टैप करो।', 'Ab teen tak friends chuno. Phir tick par tap karo.'),
  'st.make': V('Drag blocks to make your friends move. Press the green button to watch.', 'ब्लॉक खींचकर अपने दोस्तों को चलाओ। देखने के लिए हरा बटन दबाओ।', 'ब्लॉक्स ड्रैग करके अपने फ्रेंड्स को मूव कराओ। देखने के लिए ग्रीन बटन दबाओ।', 'Blocks drag karke apne friends ko move karao. Dekhne ke liye green button dabao.'),
  'st.saved': V('Your story is saved.', 'तुम्हारी कहानी रख ली गई है।', 'तुम्हारी स्टोरी सेव हो गई।', 'Tumhari story save ho gayi.'),
  'st.end': V('The end! Clap, clap!', 'कहानी ख़त्म! ताली बजाओ!', 'द एंड! ताली बजाओ!', 'The end! Taali bajao!'),
  'st.full': V('Your story shelf is full. Ask a grown-up to make space.', 'कहानियों की अलमारी भर गई। किसी बड़े से जगह बनवाओ।', 'स्टोरी शेल्फ़ फुल है। किसी बड़े से जगह बनवाओ।', 'Story shelf full hai. Kisi bade se jagah banwao.'),
  // ---------- every lesson: what to do (said when the lesson opens) ----------
  'L.w1': V('Pop the balloons! Tap each balloon with one finger.', 'गुब्बारे फोड़ो! हर गुब्बारे को एक उँगली से छुओ।', 'बलून्स फोड़ो! हर बलून को एक उँगली से टैप करो।', 'Balloons phodo! Har balloon ko ek ungli se tap karo.'),
  'L.w2': V('Zuni wants the mangoes. Drag one more arrow, then press the green button.', 'ज़ूनी को आम चाहिए। एक और तीर खींचो, फिर हरा बटन दबाओ।', 'ज़ूनी को मैंगो चाहिए। एक और ऐरो ड्रैग करो, फिर ग्रीन बटन दबाओ।', 'Zuni ko mango chahiye. Ek aur arrow drag karo, phir green button dabao.'),
  'L.w3': V('Oh no, Zuni walks too far! Drag one arrow to the bin.', 'अरे, ज़ूनी बहुत आगे चला जाता है! एक तीर कूड़ेदान में डालो।', 'अरे, ज़ूनी बहुत आगे चला जाता है! एक ऐरो डस्टबिन में डालो।', 'Arre, Zuni bahut aage chala jaata hai! Ek arrow dustbin mein daalo.'),
  'L.u1-1': V('Walk Zuni to the mango tree. One arrow is one step.', 'ज़ूनी को आम के पेड़ तक ले चलो। एक तीर, एक कदम।', 'ज़ूनी को मैंगो ट्री तक ले चलो। एक ऐरो, एक स्टेप।', 'Zuni ko mango tree tak le chalo. Ek arrow, ek step.'),
  'L.u1-2': V('The ball is far away. Count the squares and walk to the ball.', 'गेंद दूर है। खाने गिनो और गेंद तक चलो।', 'बॉल दूर है। बॉक्स गिनो और बॉल तक चलो।', 'Ball door hai. Box gino aur ball tak chalo.'),
  'L.u1-3': V('Time to go home! Walk Zuni the other way, to the house.', 'घर चलने का समय! ज़ूनी को उल्टी तरफ़, घर तक ले चलो।', 'घर जाने का टाइम! ज़ूनी को उल्टी साइड, घर तक ले चलो।', 'Ghar jaane ka time! Zuni ko ulti side, ghar tak le chalo.'),
  'L.u1-4': V('The kite is up in the sky. Go up, up, up!', 'पतंग ऊपर आसमान में है। ऊपर, ऊपर, ऊपर चलो!', 'काइट ऊपर स्काई में है। ऊपर, ऊपर, ऊपर जाओ!', 'Kite upar sky mein hai. Upar, upar, upar jaao!'),
  'L.u1-5': V('Let\'s get water. Walk down to the well.', 'चलो पानी लाएँ। नीचे कुएँ तक चलो।', 'चलो पानी लाते हैं। नीचे कुएँ तक जाओ।', 'Chalo paani laate hain. Neeche kuen tak jaao.'),
  'L.u1-6': V('School time! Walk right, then up, to the school.', 'स्कूल का समय! पहले दाएँ, फिर ऊपर, स्कूल तक चलो।', 'स्कूल टाइम! पहले राइट, फिर ऊपर, स्कूल तक चलो।', 'School time! Pehle right, phir upar, school tak chalo.'),
  'L.u1-7': V('The ball rolled away. Walk left, then down, to the ball.', 'गेंद लुढ़क गई। बाएँ, फिर नीचे चलकर गेंद तक पहुँचो।', 'बॉल लुढ़क गई। लेफ़्ट, फिर नीचे जाकर बॉल तक पहुँचो।', 'Ball ludhak gayi. Left, phir neeche jaakar ball tak pahuncho.'),
  'L.u1-8': V('A big rock is in the way. Walk around it to the tree.', 'रास्ते में बड़ा पत्थर है। घूमकर पेड़ तक जाओ।', 'रास्ते में बड़ा रॉक है। घूमकर ट्री तक जाओ।', 'Raaste mein bada rock hai. Ghoomkar tree tak jaao.'),
  'L.u1-9': V('Climb to the kite! Up, then right, like steps.', 'पतंग तक चढ़ो! ऊपर, फिर दाएँ, सीढ़ी की तरह।', 'काइट तक चढ़ो! ऊपर, फिर राइट, सीढ़ी की तरह।', 'Kite tak chadho! Upar, phir right, seedhi ki tarah.'),
  'L.u1-10': V('First get water from the well. Then walk home.', 'पहले कुएँ से पानी लो। फिर घर चलो।', 'पहले कुएँ से पानी लो। फिर घर वापस चलो।', 'Pehle kuen se paani lo. Phir ghar wapas chalo.'),
  'L.u2-1': V('Morning time! Brush your teeth, eat breakfast, then take your bag.', 'सुबह हो गई! पहले ब्रश, फिर नाश्ता, फिर बस्ता।', 'मॉर्निंग हो गई! पहले ब्रश, फिर ब्रेकफ़ास्ट, फिर बैग।', 'Morning ho gayi! Pehle brush, phir breakfast, phir bag.'),
  'L.u2-2': V('These blocks are in the wrong order. Fix them so Zuni gets the flower.', 'ये ब्लॉक गलत क्रम में हैं। ठीक करो ताकि ज़ूनी फूल तक पहुँचे।', 'ये ब्लॉक्स गलत ऑर्डर में हैं। ठीक करो ताकि ज़ूनी फ्लावर तक पहुँचे।', 'Ye blocks galat order mein hain. Theek karo taaki Zuni flower tak pahunche.'),
  'L.u2-3': V('First take the watering can. Then water the little plant.', 'पहले पानी का डिब्बा उठाओ। फिर छोटे पौधे को पानी दो।', 'पहले वॉटरिंग कैन उठाओ। फिर छोटे प्लांट को पानी दो।', 'Pehle watering can uthao. Phir chhote plant ko paani do.'),
  'L.u2-4': V('Beep beep! Pick up the passenger, then drive to the market.', 'पीं पीं! पहले सवारी लो, फिर बाज़ार चलो।', 'पीं पीं! पहले पैसेंजर लो, फिर मार्केट चलो।', 'Peen peen! Pehle passenger lo, phir market chalo.'),
  'L.u2-5': V('Dance time! Hop, spin, hop. Watch the order.', 'नाचने का समय! कूदो, घूमो, कूदो। क्रम देखो।', 'डांस टाइम! हॉप, स्पिन, हॉप। ऑर्डर देखो।', 'Dance time! Hop, spin, hop. Order dekho.'),
  'L.u2-6': V('The school bus stops at the bus stop first, then goes to school.', 'स्कूल बस पहले बस स्टॉप पर रुकती है, फिर स्कूल जाती है।', 'स्कूल बस पहले बस स्टॉप पे रुकती है, फिर स्कूल जाती है।', 'School bus pehle bus stop pe rukti hai, phir school jaati hai.'),
  'L.u2-7': V('Pick a mango on the way. Then give it to Nani.', 'रास्ते में एक आम तोड़ो। फिर नानी को दो।', 'रास्ते में एक मैंगो तोड़ो। फिर नानी को दे दो।', 'Raaste mein ek mango todo. Phir Nani ko de do.'),
  'L.u2-8': V('Take your school bag first. Then walk to school.', 'पहले अपना बस्ता लो। फिर स्कूल चलो।', 'पहले अपना स्कूल बैग लो। फिर स्कूल चलो।', 'Pehle apna school bag lo. Phir school chalo.'),
  'L.u2-9': V('Pick up the passenger first. Then drive to the bus stop.', 'पहले सवारी लो। फिर बस स्टॉप तक चलो।', 'पहले पैसेंजर को पिक करो। फिर बस स्टॉप तक चलो।', 'Pehle passenger ko pick karo. Phir bus stop tak chalo.'),
  'L.u2-10': V('Diwali! Walk to the diya, light it, then hop with joy.', 'दीवाली! दीये तक चलो, उसे जलाओ, फिर खुशी से कूदो।', 'दिवाली! दीये तक जाओ, उसे लाइट करो, फिर हैप्पी होकर जंप करो।', 'Diwali! Diye tak jaao, use light karo, phir happy hokar jump karo.'),
  'L.u3-1': V('The frog hops three times. Use the loop block!', 'मेंढक तीन बार कूदता है। लूप ब्लॉक लगाओ!', 'मेंढक तीन बार कूदता है। लूप ब्लॉक यूज़ करो!', 'Mendhak teen baar koodta hai. Loop block use karo!'),
  'L.u3-2': V('Walk to the tree with one loop. Tap the number to change it.', 'एक लूप से पेड़ तक चलो। संख्या बदलने के लिए उसे छुओ।', 'एक लूप से ट्री तक चलो। नंबर बदलने के लिए उस पर टैप करो।', 'Ek loop se tree tak chalo. Number badalne ke liye us par tap karo.'),
  'L.u3-3': V('Make music: drum, clap, drum, clap. A loop makes it easy!', 'संगीत बनाओ: ढोल, ताली, ढोल, ताली। लूप से आसान है!', 'म्यूज़िक बनाओ: ड्रम, ताली, ड्रम, ताली। लूप से ईज़ी है!', 'Music banao: drum, taali, drum, taali. Loop se easy hai!'),
  'L.u3-4': V('Climb the steps to the kite: right, up, again and again.', 'सीढ़ियाँ चढ़कर पतंग तक जाओ: दाएँ, ऊपर, बार-बार।', 'स्टेप्स चढ़कर काइट तक जाओ: राइट, ऊपर, बार-बार।', 'Steps chadhkar kite tak jaao: right, upar, baar-baar.'),
  'L.u3-5': V('Light all the diyas! Walk and light, again and again.', 'सारे दीये जलाओ! चलो और जलाओ, बार-बार।', 'सारे दीये लाइट करो! चलो और लाइट करो, बार-बार।', 'Saare diye light karo! Chalo aur light karo, baar-baar.'),
  'L.u3-6': V('Dance party! Hop and spin, three times.', 'नाच पार्टी! कूदो और घूमो, तीन बार।', 'डांस पार्टी! हॉप और स्पिन, तीन बार।', 'Dance party! Hop aur spin, teen baar.'),
  'L.u3-7': V('Ring the temple bell four times. Change the loop number.', 'मंदिर की घंटी चार बार बजाओ। लूप की संख्या बदलो।', 'मंदिर की बेल चार बार बजाओ। लूप का नंबर बदलो।', 'Mandir ki bell chaar baar bajao. Loop ka number badlo.'),
  'L.u3-8': V('Collect all five mangoes with one loop.', 'एक लूप से पाँचों आम इकट्ठा करो।', 'एक लूप से पाँचों मैंगो कलेक्ट करो।', 'Ek loop se paanchon mango collect karo.'),
  'L.u3-9': V('Go down the garden steps: right, down, again and again.', 'बगीचे की सीढ़ियाँ उतरो: दाएँ, नीचे, बार-बार।', 'गार्डन की स्टेप्स उतरो: राइट, नीचे, बार-बार।', 'Garden ki steps utro: right, neeche, baar-baar.'),
  'L.u3-10': V('The diyas are two steps apart. Walk two, light one, again.', 'दीये दो कदम दूर हैं। दो कदम चलो, एक दीया जलाओ, फिर से।', 'दीये दो स्टेप दूर हैं। दो स्टेप चलो, एक दीया लाइट करो, फिर से।', 'Diye do step door hain. Do step chalo, ek diya light karo, phir se.'),
  'L.u3-11': V('The peacock dances: big, spin, small. Do it two times.', 'मोर नाचता है: बड़ा, घूमो, छोटा। दो बार करो।', 'पीकॉक डांस करता है: बड़ा, स्पिन, छोटा। दो बार करो।', 'Peacock dance karta hai: bada, spin, chhota. Do baar karo.'),
  'L.u4-1': V('Listen! Drum, drum, bell. Make the same music.', 'सुनो! ढोल, ढोल, घंटी। वैसा ही संगीत बनाओ।', 'सुनो! ड्रम, ड्रम, बेल। सेम म्यूज़िक बनाओ।', 'Suno! Drum, drum, bell. Same music banao.'),
  'L.u4-2': V('Walk to the cow and say moo. Then go up to the duck and say quack.', 'गाय के पास जाओ और मू बोलो। फिर ऊपर बत्तख के पास जाकर क्वैक बोलो।', 'काउ के पास जाओ और मू बोलो। फिर ऊपर डक के पास जाकर क्वैक बोलो।', 'Cow ke paas jaao aur moo bolo. Phir upar duck ke paas jaakar quack bolo.'),
  'L.u4-3': V('Paint the red dots. Walk, pick red, then paint.', 'लाल बिंदु रंगो। चलो, लाल चुनो, फिर रंग भरो।', 'रेड डॉट्स पेंट करो। चलो, रेड चुनो, फिर पेंट करो।', 'Red dots paint karo. Chalo, red chuno, phir paint karo.'),
  'L.u4-4': V('Make a rangoli: yellow here, pink there.', 'रंगोली बनाओ: यहाँ पीला, वहाँ गुलाबी।', 'रंगोली बनाओ: यहाँ येलो, वहाँ पिंक।', 'Rangoli banao: yahan yellow, wahan pink.'),
  'L.u4-5': V('Make a green path all the way to the house.', 'घर तक पूरा हरा रास्ता बनाओ।', 'घर तक पूरा ग्रीन पाथ बनाओ।', 'Ghar tak poora green path banao.'),
  'L.u4-6': V('The peacock\'s song: bell, drum, bell, then a hop.', 'मोर का गाना: घंटी, ढोल, घंटी, फिर एक कूद।', 'पीकॉक का सॉन्ग: बेल, ड्रम, बेल, फिर एक जंप।', 'Peacock ka song: bell, drum, bell, phir ek jump.'),
  'L.u4-7': V('Dholak beat! Drum, clap, clap, drum.', 'ढोलक की ताल! ढोल, ताली, ताली, ढोल।', 'ढोलक बीट! ड्रम, ताली, ताली, ड्रम।', 'Dholak beat! Drum, taali, taali, drum.'),
  'L.u4-8': V('Good morning, village! First the rooster, then the cow, then the duck.', 'सुप्रभात, गाँव! पहले मुर्गा, फिर गाय, फिर बत्तख।', 'गुड मॉर्निंग, गाँव! पहले मुर्गा, फिर काउ, फिर डक।', 'Good morning, gaon! Pehle murga, phir cow, phir duck.'),
  'L.u4-9': V('Paint three yellow flowers in a row. Use a loop!', 'एक लाइन में तीन पीले फूल रंगो। लूप लगाओ!', 'एक लाइन में तीन येलो फ्लावर्स पेंट करो। लूप यूज़ करो!', 'Ek line mein teen yellow flowers paint karo. Loop use karo!'),
  'L.u4-10': V('Make a blue stream to the duck pond.', 'बत्तख के तालाब तक नीली धारा बनाओ।', 'बत्तख के तालाब तक ब्लू रास्ता बनाओ।', 'Battakh ke taalaab tak blue raasta banao.'),
  'L.u5-1': V('Count the squares to the ball. Put that number on one arrow.', 'गेंद तक खाने गिनो। वही संख्या एक तीर पर लगाओ।', 'बॉल तक बॉक्स गिनो। वही नंबर एक ऐरो पर लगाओ।', 'Ball tak box gino. Wahi number ek arrow par lagao.'),
  'L.u5-2': V('Up to the kite with numbers: how many up, how many right?', 'संख्याओं से पतंग तक: कितना ऊपर, कितना दाएँ?', 'नंबर्स से काइट तक: कितना ऊपर, कितना राइट?', 'Numbers se kite tak: kitna upar, kitna right?'),
  'L.u5-3': V('Look at the card. Collect exactly that many mangoes.', 'कार्ड देखो। ठीक उतने ही आम इकट्ठा करो।', 'कार्ड देखो। एग्ज़ैक्टली उतने ही मैंगो कलेक्ट करो।', 'Card dekho. Exactly utne hi mango collect karo.'),
  'L.u5-4': V('Draw a square with blue flowers. Four sides!', 'नीले फूलों से चौकोर बनाओ। चार भुजाएँ!', 'ब्लू फ्लावर्स से स्क्वेयर बनाओ। चार साइड्स!', 'Blue flowers se square banao. Chaar sides!'),
  'L.u5-5': V('Look at the card. Paint that many pink flowers.', 'कार्ड देखो। उतने ही गुलाबी फूल रंगो।', 'कार्ड देखो। उतने ही पिंक फ्लावर्स पेंट करो।', 'Card dekho. Utne hi pink flowers paint karo.'),
  'L.u5-6': V('Draw a long rectangle with orange flowers.', 'नारंगी फूलों से लंबा आयत बनाओ।', 'ऑरेंज फ्लावर्स से लंबा रेक्टैंगल बनाओ।', 'Orange flowers se lamba rectangle banao.'),
  'L.u5-7': V('Count the squares down to the well. One arrow, one number.', 'कुएँ तक नीचे खाने गिनो। एक तीर, एक संख्या।', 'कुएँ तक नीचे बॉक्स गिनो। एक ऐरो, एक नंबर।', 'Kuen tak neeche box gino. Ek arrow, ek number.'),
  'L.u5-8': V('Look at the card. Walk left and collect exactly that many mangoes.', 'कार्ड देखो। बाएँ चलो और ठीक उतने आम लो।', 'कार्ड देखो। लेफ़्ट चलो और एग्ज़ैक्टली उतने मैंगो लो।', 'Card dekho. Left chalo aur exactly utne mango lo.'),
  'L.u5-9': V('Two arrows, two numbers. Go up, then right, to the kite.', 'दो तीर, दो संख्याएँ। ऊपर, फिर दाएँ, पतंग तक।', 'दो ऐरो, दो नंबर। ऊपर, फिर राइट, काइट तक।', 'Do arrow, do number. Upar, phir right, kite tak.'),
  'L.u5-10': V('Draw a tall rectangle with green flowers.', 'हरे फूलों से ऊँचा आयत बनाओ।', 'ग्रीन फ्लावर्स से लंबा खड़ा रेक्टैंगल बनाओ।', 'Green flowers se lamba khada rectangle banao.'),
  'L.u5-11': V('Paint a flower on every second square. Use a loop and a number.', 'हर दूसरे खाने पर फूल रंगो। लूप और संख्या लगाओ।', 'हर दूसरे बॉक्स पर फ्लावर पेंट करो। लूप और नंबर लगाओ।', 'Har doosre box par flower paint karo. Loop aur number lagao.'),
  'L.u6-1': V('Put blocks under the drum. Then tap the drum: dum, dum!', 'ढोल के नीचे ब्लॉक लगाओ। फिर ढोल को छुओ: ढम, ढम!', 'ड्रम के नीचे ब्लॉक्स लगाओ। फिर ड्रम पर टैप करो: ढम, ढम!', 'Drum ke neeche blocks lagao. Phir drum par tap karo: dhum, dhum!'),
  'L.u6-2': V('When you tap the cat, it hops and says meow.', 'बिल्ली को छूने पर वह कूदे और म्याऊँ बोले।', 'कैट पर टैप करो तो वो जंप करे और म्याऊँ बोले।', 'Cat par tap karo to wo jump kare aur meow bole.'),
  'L.u6-3': V('Tap the parrot: it says hello. Tap the cow: it says moo.', 'तोते को छुओ: वह नमस्ते कहे। गाय को छुओ: वह मू बोले।', 'पैरट पर टैप करो: वो हेलो बोले। काउ पर टैप करो: वो मू बोले।', 'Parrot par tap karo: wo hello bole. Cow par tap karo: wo moo bole.'),
  'L.u6-4': V('When the bus reaches the child, the child hops with joy.', 'जब बस बच्चे तक पहुँचे, बच्चा खुशी से कूदे।', 'जब बस बच्चे तक पहुँचे, बच्चा हैप्पी होकर जंप करे।', 'Jab bus bachche tak pahunche, bachcha happy hokar jump kare.'),
  'L.u6-5': V('The rooster crows and sends an orange message. Then the sun rises.', 'मुर्गा बाँग देता है और नारंगी संदेश भेजता है। फिर सूरज उगता है।', 'मुर्गा बाँग देता है और ऑरेंज मैसेज भेजता है। फिर सूरज ऊपर आता है।', 'Murga baang deta hai aur orange message bhejta hai. Phir sooraj upar aata hai.'),
  'L.u6-6': V('Tap the rabbit: it hides, waits, then peeks out!', 'खरगोश को छुओ: वह छिपे, रुके, फिर झाँके!', 'रैबिट पर टैप करो: वो छिपे, वेट करे, फिर झाँके!', 'Rabbit par tap karo: wo chhipe, wait kare, phir jhaanke!'),
  'L.u6-7': V('Tap the drum: it plays three times. Use a loop.', 'ढोल को छुओ: वह तीन बार बजे। लूप लगाओ।', 'ड्रम पर टैप करो: वो तीन बार बजे। लूप यूज़ करो।', 'Drum par tap karo: wo teen baar baje. Loop use karo.'),
  'L.u6-8': V('When the frog bumps into the parrot, the parrot says hello.', 'जब मेंढक तोते से टकराए, तोता नमस्ते कहे।', 'जब फ्रॉग पैरट से टकराए, पैरट हेलो बोले।', 'Jab frog parrot se takraaye, parrot hello bole.'),
  'L.u6-9': V('Two friends: tap the cat for meow, tap the rabbit to hide and peek.', 'दो दोस्त: बिल्ली को छुओ तो म्याऊँ, खरगोश को छुओ तो छिपे और झाँके।', 'दो फ्रेंड्स: कैट पर टैप करो तो म्याऊँ, रैबिट पर टैप करो तो छिपे और झाँके।', 'Do friends: cat par tap karo to meow, rabbit par tap karo to chhipe aur jhaanke.'),
  'L.u6-10': V('Morning chain: the rooster crows, the sun rises, then the child hops.', 'सुबह की कड़ी: मुर्गा बोले, सूरज उगे, फिर बच्चा कूदे।', 'मॉर्निंग चेन: मुर्गा बोले, सूरज ऊपर आए, फिर बच्चा जंप करे।', 'Morning chain: murga bole, sooraj upar aaye, phir bachcha jump kare.'),
  'L.u7-1': V('Drive the auto to the market and honk. Find your own way!', 'ऑटो को बाज़ार ले जाओ और हॉर्न बजाओ। अपना रास्ता खुद ढूँढो!', 'ऑटो को मार्केट ले जाओ और हॉर्न बजाओ। अपना रास्ता खुद ढूँढो!', 'Auto ko market le jaao aur horn bajao. Apna raasta khud dhoondo!'),
  'L.u7-2': V('Make the peacock dance your way. Use a loop and a sound.', 'मोर को अपने तरीके से नचाओ। लूप और एक आवाज़ लगाओ।', 'पीकॉक को अपने स्टाइल में डांस कराओ। लूप और एक साउंड लगाओ।', 'Peacock ko apne style mein dance karao. Loop aur ek sound lagao.'),
  'L.u7-3': V('Light the three diyas. You choose the path!', 'तीनों दीये जलाओ। रास्ता तुम चुनो!', 'तीनों दीये लाइट करो। रास्ता तुम चुनो!', 'Teenon diye light karo. Raasta tum chuno!'),
  'L.u7-4': V('Make a farm story: Zuni walks, and the friends do two things when tapped.', 'खेत की कहानी बनाओ: ज़ूनी चले, और दोस्त छूने पर दो काम करें।', 'फ़ार्म स्टोरी बनाओ: ज़ूनी चले, और फ्रेंड्स टैप करने पर दो काम करें।', 'Farm story banao: Zuni chale, aur friends tap karne par do kaam karein.'),
  'L.u7-5': V('Your own Diwali: light both diyas and ring a bell.', 'अपनी दीवाली: दोनों दीये जलाओ और घंटी बजाओ।', 'अपनी दिवाली: दोनों दीये लाइट करो और बेल बजाओ।', 'Apni Diwali: dono diye light karo aur bell bajao.'),
  'L.u7-6': V('Your own music show: four sounds, two dance moves and a loop.', 'अपना संगीत शो: चार आवाज़ें, दो डांस और एक लूप।', 'अपना म्यूज़िक शो: चार साउंड्स, दो डांस मूव्स और एक लूप।', 'Apna music show: chaar sounds, do dance moves aur ek loop.'),
  'L.u8-1': V('Oops, Zuni turns back! Find the wrong block and take it away.', 'अरे, ज़ूनी वापस मुड़ जाता है! गलत ब्लॉक ढूँढो और हटाओ।', 'ऊप्स, ज़ूनी वापस मुड़ जाता है! गलत ब्लॉक ढूँढो और हटाओ।', 'Oops, Zuni wapas mud jaata hai! Galat block dhoondo aur hatao.'),
  'L.u8-2': V('Zuni hops only two times. Fix the loop number to four.', 'ज़ूनी सिर्फ़ दो बार कूदता है। लूप की संख्या चार करो।', 'ज़ूनी सिर्फ़ दो बार जंप करता है। लूप का नंबर चार करो।', 'Zuni sirf do baar jump karta hai. Loop ka number chaar karo.'),
  'L.u8-3': V('Breakfast first, then the school bag. Fix the order!', 'पहले नाश्ता, फिर बस्ता। क्रम ठीक करो!', 'पहले ब्रेकफ़ास्ट, फिर स्कूल बैग। ऑर्डर ठीक करो!', 'Pehle breakfast, phir school bag. Order theek karo!'),
  'L.u8-4': V('The colours are mixed up. Yellow first, then pink!', 'रंग उलट गए हैं। पहले पीला, फिर गुलाबी!', 'कलर्स मिक्स हो गए हैं। पहले येलो, फिर पिंक!', 'Colours mix ho gaye hain. Pehle yellow, phir pink!'),
};

/** FNV-1a (64 bit) of the UTF-8 bytes, as 16 hex digits – the same in the browser, in Node and in the generator. */
export function fnv64(text) {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(String(text))) { h ^= BigInt(b); h = (h * 0x100000001b3n) & 0xffffffffffffffffn; }
  return h.toString(16).padStart(16, '0');
}
/** the clip of a text in a language: public/kg-voice/<en|hi>/<hash of voice, pace and text>.mp3 */
export function clipFile(lang, text) {
  const v = voiceOf(lang);
  return `kg-voice/${v}/${fnv64(`${VOICES[v]}|${VOICE_RATE}|${text}`)}.mp3`;
}
/** what a line says in a language and its clip, or null */
export function lineFor(key, lang) {
  const row = VOICE_LINES[key]; if (!row) return null;
  const text = row[VOICE_LANGS.includes(lang) ? lang : 'en'];
  return {key, lang, text, file: clipFile(lang, text)};
}

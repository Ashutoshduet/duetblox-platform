// DUETBlox Python Blocks activities: original drawing challenges written for
// DUET STEM classes 3–10 (Build 21: Level 12, Data and AI, for Classes 6–8).  Every activity has English, Hindi and Hinglish text,
// a starter program, a solution program (used to draw the faint target and as
// the teacher's answer), up to three hints and an automatic check.
//
// check: {}                     compare with the solution picture (any position)
//        {colours: true}        … and the colours must match
//        {flips: true}          … a mirror image also counts (left/right turns)
//        {rules: {...}}         open activities: counted conditions instead
// idea:  the key idea for the second star (loop, nested, variable, list, if,
//        function, random, fill, input).
import {
  program, fd, bk, lt, rt, pu, pd, go, seth, home, circle, arc, dot, pc, fc, ps, bg, write, fill, hide,
  repeat, count, forEach, set, change, ifElse, cmp, op, mod, v, list, item, randInt, randColour, randomItem,
  def, call, ask, join, str, print, colour, len, ifChain, and, append, listMath
} from './dsl.js';

const T = (en, hi, hg) => ({en, hi, hg});
export const LEVELS = [
  {id: 1, title: T('First steps', 'पहले कदम', 'Pehle kadam')},
  {id: 2, title: T('Loops', 'लूप', 'Loops')},
  {id: 3, title: T('Circles and arcs', 'गोले और चाप', 'Gole aur arc')},
  {id: 4, title: T('Spinning patterns', 'घूमते पैटर्न', 'Ghoomte patterns')},
  {id: 5, title: T('Variables and lists', 'वेरिएबल और सूचियाँ', 'Variables aur lists')},
  {id: 6, title: T('Rangoli and Indian designs', 'रंगोली और भारतीय डिज़ाइन', 'Rangoli aur Bharatiya design')},
  {id: 7, title: T('Pictures and scenes', 'चित्र और दृश्य', 'Chitra aur scenes')},
  {id: 8, title: T('Letters and words', 'अक्षर और शब्द', 'Akshar aur shabd')},
  {id: 9, title: T('Functions', 'फ़ंक्शन', 'Functions')},
  {id: 10, title: T('Random art and decisions', 'रैंडम कला और फ़ैसले', 'Random art aur faisle')},
  {id: 11, title: T('Challenge projects', 'चुनौती प्रोजेक्ट', 'Challenge projects')},
  {id: 12, title: T('Data and AI', 'डेटा और AI', 'Data aur AI')}   // Build 21: Classes 6–8, CBSE CT & AI units
];

const A = [];
function act(id, level, title, goal, explain, hints, spec) {
  A.push({id, level, title, goal, explain, hints, check: {}, ...spec});
}
const square = n => repeat(4, fd(n), lt(90));
const petal = (r, angle = 90) => repeat(2, arc(r, angle), lt(180 - angle));
const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', '#4b0082', 'violet'];

// ---------------------------------------------------------------- Level 1
act('line', 1, T('Hello, turtle!', 'नमस्ते, कछुए!', 'Namaste, kachhue!'),
  T('Make the line 150 steps long.', 'लकीर को 150 कदम लंबा बनाओ।', 'Line ko 150 kadam lamba banaiye.'),
  T('The turtle walks and draws with its pen. Change the number in the green block, then press Run. Watch the Python code change too: turtle.forward(150).', 'कछुआ चलते हुए पेन से लकीर बनाता है। हरे ब्लॉक की संख्या बदलो और Run दबाओ। Python कोड भी बदलता है: turtle.forward(150)।', 'Kachhua chalte hue pen se line banata hai. Hare block ka number badliye aur Run dabaiye. Python code bhi badalta hai: turtle.forward(150).'),
  [T('Click the number 50 on the block and type 150.', 'ब्लॉक पर 50 को छूकर 150 लिखो।', 'Block par 50 ko chhookar 150 likhiye.')],
  {starter: program([fd(50)]), solution: program([fd(150)])});

act('corner', 1, T('Turn a corner', 'मोड़ पर मुड़ो', 'Mod par mudiye'),
  T('Draw an L: forward 100, turn 90°, forward 100.', 'L बनाओ: 100 आगे, 90° मुड़ो, 100 आगे।', 'L banaiye: 100 aage, 90° mudo, 100 aage.'),
  T('A right angle is 90 degrees, like the corner of your notebook. "turn left" turns the turtle on the spot.', 'समकोण 90 डिग्री का होता है, जैसे कॉपी का कोना। "बाएँ मुड़ो" कछुए को उसी जगह घुमाता है।', 'Right angle 90 degree ka hota hai, jaise copy ka kona. "left mudo" kachhue ko usi jagah ghumata hai.'),
  [T('Add a turn block under the first move, then another move block.', 'पहले चलने वाले ब्लॉक के नीचे मुड़ने का ब्लॉक, फिर एक और चलने का ब्लॉक जोड़ो।', 'Pehle chalne wale block ke neeche mudne ka block, phir ek aur chalne ka block jodiye.')],
  {check: {flips: true}, starter: program([fd(100)]), solution: program([fd(100), lt(90), fd(100)])});

act('square', 1, T('Draw a square', 'वर्ग बनाओ', 'Square banaiye'),
  T('Draw a square with sides of 100 steps.', '100 कदम की भुजाओं वाला वर्ग बनाओ।', '100 kadam ki bhujaon wala square banaiye.'),
  T('A square has 4 equal sides and 4 corners of 90°. Move, turn, move, turn… until the turtle is back home.', 'वर्ग की 4 बराबर भुजाएँ और 90° के 4 कोने होते हैं। चलो, मुड़ो, चलो, मुड़ो… जब तक कछुआ वापस न आ जाए।', 'Square ki 4 barabar bhujayein aur 90° ke 4 kone hote hain. Chalo, mudo, chalo, mudo… jab tak kachhua wapas na aa jaye.'),
  [T('You need 4 move blocks and 4 turn blocks.', 'तुम्हें 4 चलने वाले और 4 मुड़ने वाले ब्लॉक चाहिए।', 'Aapko 4 chalne wale aur 4 mudne wale blocks chahiye.'), T('Right-click a block and choose Duplicate to copy it quickly.', 'ब्लॉक पर right-click करके Duplicate चुनो, जल्दी कॉपी होगा।', 'Block par right-click karke Duplicate chuniye, jaldi copy hoga.')],
  {check: {flips: true}, starter: program([fd(100), lt(90)]), solution: program([fd(100), lt(90), fd(100), lt(90), fd(100), lt(90), fd(100), lt(90)])});

act('rectangle', 1, T('Rectangle door', 'आयताकार दरवाज़ा', 'Rectangle darwaza'),
  T('Draw a rectangle 160 steps wide and 80 steps tall.', '160 कदम चौड़ा और 80 कदम ऊँचा आयत बनाओ।', '160 kadam chauda aur 80 kadam ooncha rectangle banaiye.'),
  T('Opposite sides of a rectangle are equal. The corners are still 90°.', 'आयत की आमने-सामने की भुजाएँ बराबर होती हैं। कोने अब भी 90° के हैं।', 'Rectangle ki aamne-saamne ki bhujayein barabar hoti hain. Kone ab bhi 90° ke hain.'),
  [T('Order: 160, turn, 80, turn, 160, turn, 80.', 'क्रम: 160, मुड़ो, 80, मुड़ो, 160, मुड़ो, 80।', 'Kram: 160, mudo, 80, mudo, 160, mudo, 80.')],
  {check: {flips: true}, starter: program([fd(160), lt(90)]), solution: program([fd(160), lt(90), fd(80), lt(90), fd(160), lt(90), fd(80), lt(90)])});

act('triangle', 1, T('Triangle', 'त्रिभुज', 'Tribhuj (triangle)'),
  T('Draw a triangle with three sides of 120 steps.', '120 कदम की तीन भुजाओं वाला त्रिभुज बनाओ।', '120 kadam ki teen bhujaon wala triangle banaiye.'),
  T('To close a triangle the turtle turns 120° at each corner. Three turns of 120° make one full turn of 360°.', 'त्रिभुज बंद करने के लिए कछुआ हर कोने पर 120° मुड़ता है। 120° के तीन मोड़ मिलकर पूरा 360° बनाते हैं।', 'Triangle band karne ke liye kachhua har kone par 120° mudta hai. 120° ke teen mod milkar poora 360° banate hain.'),
  [T('Try turning 60° first and see why it does not close.', 'पहले 60° मुड़कर देखो कि आकृति बंद क्यों नहीं होती।', 'Pehle 60° mudkar dekhiye ki shape band kyun nahi hoti.'), T('Each turn should be 120°.', 'हर मोड़ 120° का होना चाहिए।', 'Har mod 120° ka hona chahiye.')],
  {check: {flips: true}, starter: program([fd(120)]), solution: program([fd(120), lt(120), fd(120), lt(120), fd(120), lt(120)])});

act('stairs', 1, T('Staircase', 'सीढ़ियाँ', 'Seedhiyan'),
  T('Draw 3 steps going up, each 40 wide and 40 tall.', 'ऊपर जाती 3 सीढ़ियाँ बनाओ, हर एक 40 चौड़ी और 40 ऊँची।', 'Upar jaati 3 seedhiyan banaiye, har ek 40 chaudi aur 40 oonchi.'),
  T('Up a step: turn left, move. Along the step: turn right, move. Left and right turns undo each other.', 'सीढ़ी पर ऊपर: बाएँ मुड़ो, चलो। सीढ़ी के साथ: दाएँ मुड़ो, चलो। बाएँ और दाएँ मोड़ एक-दूसरे को बराबर कर देते हैं।', 'Seedhi par upar: left mudo, chalo. Seedhi ke saath: right mudo, chalo. Left aur right mod ek-doosre ko barabar kar dete hain.'),
  [T('The starter makes one step. Copy those 4 blocks twice more.', 'शुरुआती ब्लॉक एक सीढ़ी बनाते हैं। उन 4 ब्लॉक को दो बार और कॉपी करो।', 'Starter ek seedhi banata hai. Un 4 blocks ko do baar aur copy kariye.')],
  {check: {flips: true}, starter: program([fd(40), lt(90), fd(40), rt(90)]), solution: program([fd(40), lt(90), fd(40), rt(90), fd(40), lt(90), fd(40), rt(90), fd(40), lt(90), fd(40), rt(90)])});

act('plus', 1, T('Thick red plus', 'मोटा लाल प्लस', 'Mota laal plus'),
  T('Draw a red plus sign with pen width 8. Each arm is 50 steps.', 'पेन की मोटाई 8 रखकर लाल प्लस (+) बनाओ। हर भुजा 50 कदम की हो।', 'Pen ki motai 8 rakhkar laal plus (+) banaiye. Har arm 50 kadam ki ho.'),
  T('"move back" walks backwards without turning around. Pen colour and width change every line drawn after them.', '"पीछे चलो" बिना घूमे उल्टा चलता है। पेन का रंग और मोटाई उसके बाद की सभी लकीरों पर लगती है।', '"peeche chalo" bina ghoome ulta chalta hai. Pen ka rang aur motai uske baad ki sabhi lines par lagti hai.'),
  [T('Set colour and width first, then: forward 100, back 50, turn 90, forward 50, back 100.', 'पहले रंग और मोटाई, फिर: 100 आगे, 50 पीछे, 90 मुड़ो, 50 आगे, 100 पीछे।', 'Pehle rang aur motai, phir: 100 aage, 50 peeche, 90 mudo, 50 aage, 100 peeche.')],
  {check: {colours: true, flips: true}, starter: program([fd(100), bk(50)]), solution: program([pc('red'), ps(8), fd(100), bk(50), lt(90), fd(50), bk(100)])});

act('dashes', 1, T('Jump without drawing', 'बिना लकीर के कूदो', 'Bina line ke koodo'),
  T('Draw a dashed line with 3 dashes of 30 steps and gaps of 20.', '30 कदम के 3 टुकड़ों और 20 की खाली जगह वाली टूटी लकीर बनाओ।', '30 kadam ke 3 tukdon aur 20 ki khaali jagah wali tooti line banaiye.'),
  T('"pen up" lifts the pen so the turtle moves without drawing. "pen down" starts drawing again.', '"पेन ऊपर" से कछुआ बिना लकीर बनाए चलता है। "पेन नीचे" से फिर लकीर बनती है।', '"pen upar" se kachhua bina line banaye chalta hai. "pen neeche" se phir line banti hai.'),
  [T('Pattern: draw 30, pen up, move 20, pen down. Do it three times.', 'पैटर्न: 30 बनाओ, पेन ऊपर, 20 चलो, पेन नीचे। तीन बार करो।', 'Pattern: 30 banao, pen upar, 20 chalo, pen neeche. Teen baar kariye.')],
  {check: {flips: true}, starter: program([fd(30), pu(), fd(20), pd()]), solution: program([fd(30), pu(), fd(20), pd(), fd(30), pu(), fd(20), pd(), fd(30)])});

// ---------------------------------------------------------------- Level 2
act('square-loop', 2, T('Square with a loop', 'लूप से वर्ग', 'Loop se square'),
  T('Use the repeat block to draw the square in just 3 blocks.', 'repeat ब्लॉक से सिर्फ़ 3 ब्लॉक में वर्ग बनाओ।', 'Repeat block se sirf 3 blocks mein square banaiye.'),
  T('A loop repeats the blocks inside it. Python writes this loop as "for count in range(4):" and the moved lines start with 4 spaces.', 'लूप अपने अंदर के ब्लॉक दोहराता है। Python इसे "for count in range(4):" लिखता है और अंदर की पंक्तियाँ 4 spaces से शुरू होती हैं।', 'Loop apne andar ke blocks dohrata hai. Python ise "for count in range(4):" likhta hai aur andar ki lines 4 spaces se shuru hoti hain.'),
  [T('The loop already moves forward. What else must happen 4 times?', 'लूप पहले से आगे चलता है। और क्या 4 बार होना चाहिए?', 'Loop pehle se aage chalta hai. Aur kya 4 baar hona chahiye?'), T('Put "turn left 90" inside the loop, under the move.', '"बाएँ मुड़ो 90" को लूप के अंदर, चलने वाले ब्लॉक के नीचे रखो।', '"left mudo 90" ko loop ke andar, chalne wale block ke neeche rakhiye.')],
  {idea: 'loop', check: {flips: true}, starter: program([repeat(4, fd(100))]), solution: program([square(100)])});

act('pentagon', 2, T('Pentagon', 'पंचभुज', 'Pentagon (panchbhuj)'),
  T('Draw a pentagon: 5 sides of 100 steps.', 'पंचभुज बनाओ: 100 कदम की 5 भुजाएँ।', 'Pentagon banaiye: 100 kadam ki 5 bhujayein.'),
  T('For any closed shape the turns add up to 360°. With 5 corners, each turn is 360 ÷ 5.', 'किसी भी बंद आकृति के सारे मोड़ मिलकर 360° होते हैं। 5 कोनों में हर मोड़ 360 ÷ 5 होगा।', 'Kisi bhi band shape ke saare mod milkar 360° hote hain. 5 konon mein har mod 360 ÷ 5 hoga.'),
  [T('360 ÷ 5 = 72.', '360 ÷ 5 = 72।', '360 ÷ 5 = 72.')],
  {idea: 'loop', check: {flips: true}, starter: program([repeat(5, fd(100), lt(90))]), solution: program([repeat(5, fd(100), lt(72))])});

act('hexagon', 2, T('Honeycomb cell', 'छत्ते का एक खाना', 'Chhatte ka ek khaana'),
  T('Draw an orange hexagon (6 sides of 80) with pen width 4.', 'नारंगी षट्भुज (80 की 6 भुजाएँ) पेन मोटाई 4 से बनाओ।', 'Narangi hexagon (80 ki 6 bhujayein) pen motai 4 se banaiye.'),
  T('Bees build hexagons because they fit together with no gaps. How many degrees is each turn?', 'मधुमक्खियाँ षट्भुज बनाती हैं क्योंकि वे बिना जगह छोड़े जुड़ जाते हैं। हर मोड़ कितने डिग्री का होगा?', 'Madhumakkhiyan hexagon banati hain kyunki woh bina jagah chhode jud jaate hain. Har mod kitne degree ka hoga?'),
  [T('360 ÷ 6 = 60.', '360 ÷ 6 = 60।', '360 ÷ 6 = 60.'), T('Pen colour and width go before the loop.', 'पेन का रंग और मोटाई लूप से पहले लगाओ।', 'Pen ka rang aur motai loop se pehle lagaiye.')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([repeat(6)]), solution: program([pc('orange'), ps(4), repeat(6, fd(80), lt(60))])});

act('octagon', 2, T('Stop-sign octagon', 'रुको वाला अष्टभुज', 'Stop sign octagon'),
  T('Fill the octagon red.', 'अष्टभुज में लाल रंग भरो।', 'Octagon mein laal rang bhariye.'),
  T('Shapes drawn inside the "fill with" block are coloured in. Python writes begin_fill() before and end_fill() after the shape.', '"रंग भरो" ब्लॉक के अंदर बनी आकृति में रंग भर जाता है। Python आकृति से पहले begin_fill() और बाद में end_fill() लिखता है।', '"rang bharo" block ke andar bani shape mein rang bhar jaata hai. Python shape se pehle begin_fill() aur baad mein end_fill() likhta hai.'),
  [T('Find "fill with" in Pen & colour. Drag the whole loop inside it.', '"रंग भरो" ब्लॉक पेन और रंग में है। पूरा लूप उसके अंदर डालो।', '"rang bharo" block Pen aur rang mein hai. Poora loop uske andar daaliye.')],
  {idea: 'fill', check: {colours: true, flips: true}, starter: program([repeat(8, fd(60), lt(45))]), solution: program([fill('red', repeat(8, fd(60), lt(45)))])});

act('dash-loop', 2, T('Long dashed road', 'लंबी टूटी सड़क', 'Lambi tooti sadak'),
  T('Use a loop to draw 8 dashes of 15 steps with gaps of 10.', 'लूप से 15 कदम के 8 टुकड़े और 10 की खाली जगह बनाओ।', 'Loop se 15 kadam ke 8 tukde aur 10 ki khaali jagah banaiye.'),
  T('Loops are perfect for patterns. Put pen down, move, pen up, move inside one repeat.', 'पैटर्न के लिए लूप सबसे अच्छे हैं। पेन नीचे, चलो, पेन ऊपर, चलो — सब एक repeat के अंदर।', 'Pattern ke liye loop sabse achhe hain. Pen neeche, chalo, pen upar, chalo — sab ek repeat ke andar.'),
  [T('Inside the loop: pen down, forward 15, pen up, forward 10.', 'लूप के अंदर: पेन नीचे, 15 आगे, पेन ऊपर, 10 आगे।', 'Loop ke andar: pen neeche, 15 aage, pen upar, 10 aage.')],
  {idea: 'loop', check: {flips: true}, starter: program([repeat(8, fd(15))]), solution: program([repeat(8, pd(), fd(15), pu(), fd(10))])});

act('star', 2, T('Five-point star', 'पाँच कोनों वाला तारा', 'Paanch kono wala tara'),
  T('Draw a star: 5 lines of 200 steps, turning right 144° each time.', 'तारा बनाओ: 200 कदम की 5 लकीरें, हर बार दाएँ 144° मुड़ो।', 'Tara banaiye: 200 kadam ki 5 lines, har baar right 144° mudiye.'),
  T('A star turns more than a pentagon. 5 turns of 144° make 720°, which is two full turns.', 'तारा पंचभुज से ज़्यादा मुड़ता है। 144° के 5 मोड़ = 720°, यानी दो पूरे चक्कर।', 'Tara pentagon se zyada mudta hai. 144° ke 5 mod = 720°, yaani do poore chakkar.'),
  [T('Change the 72 in the turn block to 144.', 'मुड़ने वाले ब्लॉक में 72 को 144 करो।', 'Mudne wale block mein 72 ko 144 kariye.')],
  {idea: 'loop', check: {flips: true}, starter: program([repeat(5, fd(200), rt(72))]), solution: program([repeat(5, fd(200), rt(144))])});

act('gold-star', 2, T('Golden star', 'सुनहरा तारा', 'Sunehra tara'),
  T('Draw a star with sides of 160, filled gold, with an orange pen.', '160 भुजा वाला तारा बनाओ, अंदर सुनहरा रंग और पेन नारंगी।', '160 bhuja wala tara banaiye, andar sunehra rang aur pen narangi.'),
  T('Combine what you know: pen colour, the fill block and a loop.', 'जो सीखा उसे जोड़ो: पेन का रंग, रंग भरो ब्लॉक और लूप।', 'Jo seekha use jodiye: pen ka rang, rang bharo block aur loop.'),
  [T('pen colour orange → fill with gold → repeat 5 inside it.', 'पेन का रंग नारंगी → सुनहरा रंग भरो → उसके अंदर repeat 5।', 'Pen ka rang narangi → sunehra rang bharo → uske andar repeat 5.')],
  {idea: 'fill', check: {colours: true, flips: true}, starter: program([repeat(5, fd(160), rt(144))]), solution: program([pc('orange'), fill('gold', repeat(5, fd(160), rt(144)))])});

act('mountains', 2, T('Mountain range', 'पहाड़ों की कतार', 'Pahadon ki qatar'),
  T('Draw 4 pointed mountains in a row, each side 60 steps.', 'कतार में 4 नुकीले पहाड़ बनाओ, हर भुजा 60 कदम।', 'Qatar mein 4 nukile pahad banaiye, har bhuja 60 kadam.'),
  T('One mountain: turn left 60, go up 60, turn right 120, go down 60, turn left 60. Repeat it!', 'एक पहाड़: बाएँ 60, ऊपर 60, दाएँ 120, नीचे 60, बाएँ 60। इसे दोहराओ!', 'Ek pahad: left 60, upar 60, right 120, neeche 60, left 60. Ise dohraiye!'),
  [T('The last "turn left 60" makes the turtle face right again for the next mountain.', 'आख़िरी "बाएँ मुड़ो 60" से कछुआ अगले पहाड़ के लिए फिर दाईं ओर देखता है।', 'Aakhri "left mudo 60" se kachhua agle pahad ke liye phir right taraf dekhta hai.')],
  {idea: 'loop', check: {flips: true}, starter: program([repeat(4, lt(60), fd(60))]), solution: program([repeat(4, lt(60), fd(60), rt(120), fd(60), lt(60))])});

// ---------------------------------------------------------------- Level 3
act('circle', 3, T('Blue circle', 'नीला गोला', 'Neela gola'),
  T('Draw a blue circle with radius 80 and pen width 3.', '80 त्रिज्या वाला नीला गोला, पेन मोटाई 3।', '80 radius wala neela gola, pen motai 3.'),
  T('The radius is the distance from the centre to the edge. The turtle draws the circle to its left.', 'त्रिज्या केंद्र से किनारे तक की दूरी है। कछुआ अपनी बाईं ओर गोला बनाता है।', 'Radius centre se kinare tak ki doori hai. Kachhua apni left taraf gola banata hai.'),
  [T('Change the radius from 30 to 80, and add pen colour and width before it.', 'त्रिज्या 30 से 80 करो और उससे पहले पेन का रंग और मोटाई जोड़ो।', 'Radius 30 se 80 kariye aur usse pehle pen ka rang aur motai jodiye.')],
  {check: {colours: true}, starter: program([circle(30)]), solution: program([pc('blue'), ps(3), circle(80)])});

act('bullseye', 3, T('Target board', 'निशाने का बोर्ड', 'Nishane ka board'),
  T('Make a target: dots of size 160 red, 120 white, 80 red and 40 white.', 'निशाना बनाओ: 160 लाल, 120 सफ़ेद, 80 लाल और 40 सफ़ेद बिंदु।', 'Nishana banaiye: 160 laal, 120 safed, 80 laal aur 40 safed dot.'),
  T('A dot is drawn centred on the turtle. Bigger dots first, smaller dots on top.', 'बिंदु कछुए की जगह पर बीच में बनता है। पहले बड़े बिंदु, फिर उनके ऊपर छोटे।', 'Dot kachhue ki jagah par beech mein banta hai. Pehle bade dot, phir unke upar chhote.'),
  [T('If you draw the small dot first, the big one hides it. Order matters!', 'अगर छोटा बिंदु पहले बनाओगे तो बड़ा उसे ढक देगा। क्रम ज़रूरी है!', 'Agar chhota dot pehle banayenge to bada use dhak dega. Kram zaroori hai!')],
  {check: {colours: true}, starter: program([dot(160, 'red')]), solution: program([dot(160, 'red'), dot(120, 'white'), dot(80, 'red'), dot(40, 'white')])});

act('rings', 3, T('Three rings', 'तीन छल्ले', 'Teen chhalle'),
  T('Draw three rings of radius 50 in a row: blue, black and red, pen width 5.', '50 त्रिज्या के तीन छल्ले एक कतार में: नीला, काला, लाल, पेन मोटाई 5।', '50 radius ke teen chhalle ek qatar mein: neela, kaala, laal, pen motai 5.'),
  T('Use "go to x y" with the pen up to jump to each new place. x is left–right, y is up–down.', 'हर नई जगह पर कूदने के लिए पेन ऊपर करके "x y पर जाओ" इस्तेमाल करो। x बाएँ-दाएँ है, y ऊपर-नीचे।', 'Har nayi jagah par koodne ke liye pen upar karke "x y par jao" use kariye. x left-right hai, y upar-neeche.'),
  [T('Ring centres are at x = -110, 0 and 110. Start each circle at y = -50.', 'छल्लों के केंद्र x = -110, 0 और 110 पर हैं। हर गोला y = -50 से शुरू करो।', 'Chhallon ke centre x = -110, 0 aur 110 par hain. Har gola y = -50 se shuru kariye.'), T('pen up → go to → pen down → colour → circle.', 'पेन ऊपर → जाओ → पेन नीचे → रंग → गोला।', 'Pen upar → jao → pen neeche → rang → gola.')],
  {check: {colours: true}, starter: program([ps(5), pu(), go(-110, -50), pd(), pc('blue'), circle(50)]),
    solution: program([ps(5), pu(), go(-110, -50), pd(), pc('blue'), circle(50), pu(), go(0, -50), pd(), pc('black'), circle(50), pu(), go(110, -50), pd(), pc('red'), circle(50)])});

act('smile', 3, T('Smiley face', 'मुस्कुराता चेहरा', 'Muskurata chehra'),
  T('Add two black eyes (size 25) and a smile to the yellow face.', 'पीले चेहरे पर दो काली आँखें (आकार 25) और मुस्कान जोड़ो।', 'Peele chehre par do kaali aankhein (size 25) aur muskaan jodiye.'),
  T('An arc is part of a circle. To draw a smile, point the turtle down-right (heading -60) and draw an arc of 120°.', 'चाप गोले का एक हिस्सा है। मुस्कान के लिए कछुए को नीचे-दाईं ओर (दिशा -60) घुमाकर 120° का चाप बनाओ।', 'Arc gole ka ek hissa hai. Muskaan ke liye kachhue ko neeche-right (direction -60) karke 120° ka arc banaiye.'),
  [T('Eyes: go to (-35, 30) and (35, 30), then dot 25 black.', 'आँखें: (-35, 30) और (35, 30) पर जाकर काला बिंदु 25।', 'Aankhein: (-35, 30) aur (35, 30) par jaakar kaala dot 25.'), T('Smile: go to (-50, -20), direction -60, pen down, width 5, arc radius 58 angle 120.', 'मुस्कान: (-50, -20) पर जाओ, दिशा -60, पेन नीचे, मोटाई 5, चाप त्रिज्या 58 कोण 120।', 'Muskaan: (-50, -20) par jao, direction -60, pen neeche, motai 5, arc radius 58 angle 120.')],
  {check: {colours: true}, starter: program([pu(), go(0, -100), pd(), fill('yellow', circle(100))]),
    solution: program([pu(), go(0, -100), pd(), fill('yellow', circle(100)), pu(), go(-35, 30), dot(25, 'black'), go(35, 30), dot(25, 'black'), go(-50, -20), seth(-60), pd(), ps(5), arc(58, 120)])});

act('umbrella', 3, T('Umbrella', 'छाता', 'Chhata'),
  T('Draw a red half-circle umbrella (radius 100) with a brown handle.', 'लाल अर्धगोले वाला छाता (त्रिज्या 100) और भूरा हत्था बनाओ।', 'Laal adh-gole wala chhata (radius 100) aur bhoora hattha banaiye.'),
  T('An arc of 180° is half a circle. After the arc, turn and walk back to close the shape so it can be filled.', '180° का चाप आधा गोला है। चाप के बाद मुड़कर वापस चलो ताकि आकृति बंद हो और रंग भर सके।', '180° ka arc aadha gola hai. Arc ke baad mudkar wapas chaliye taaki shape band ho aur rang bhar sake.'),
  [T('Inside "fill with red": arc radius 100 angle 180, turn left 90, forward 200.', '"लाल रंग भरो" के अंदर: चाप त्रिज्या 100 कोण 180, बाएँ 90, 200 आगे।', '"laal rang bharo" ke andar: arc radius 100 angle 180, left 90, 200 aage.'), T('Handle: go to (0, 0), direction 270, brown pen width 6, forward 110.', 'हत्था: (0, 0) पर जाओ, दिशा 270, भूरा पेन मोटाई 6, 110 आगे।', 'Hattha: (0, 0) par jao, direction 270, bhoora pen motai 6, 110 aage.')],
  {check: {colours: true}, starter: program([pu(), go(100, 0), seth(90), pd()]),
    solution: program([pu(), go(100, 0), seth(90), pd(), fill('red', arc(100, 180), lt(90), fd(200)), pu(), go(0, 0), seth(270), pd(), pc('brown'), ps(6), fd(110), arc(-20, 180)])});

act('sun', 3, T('Shining sun', 'चमकता सूरज', 'Chamakta suraj'),
  T('Give the gold sun 12 orange rays of length 40 that start 75 steps from the centre.', 'सुनहरे सूरज को 12 नारंगी किरणें दो, लंबाई 40, जो केंद्र से 75 कदम पर शुरू हों।', 'Sunehre suraj ko 12 narangi kirnein dijiye, lambai 40, jo centre se 75 kadam par shuru hon.'),
  T('From the centre, jump out with the pen up, draw a ray, come back and turn 30°. 12 × 30° = 360°.', 'केंद्र से पेन ऊपर करके बाहर कूदो, किरण बनाओ, वापस आओ और 30° मुड़ो। 12 × 30° = 360°।', 'Centre se pen upar karke bahar koodo, kiran banao, wapas aao aur 30° mudo. 12 × 30° = 360°.'),
  [T('Go home first: the turtle returns to (0, 0).', 'पहले "घर जाओ": कछुआ (0, 0) पर लौटता है।', 'Pehle "ghar jao": kachhua (0, 0) par lautta hai.'), T('Loop: pen up, forward 75, pen down, forward 40, pen up, back 115, turn left 30.', 'लूप: पेन ऊपर, 75 आगे, पेन नीचे, 40 आगे, पेन ऊपर, 115 पीछे, बाएँ 30।', 'Loop: pen upar, 75 aage, pen neeche, 40 aage, pen upar, 115 peeche, left 30.')],
  {idea: 'loop', check: {colours: true}, starter: program([pu(), go(0, -60), pd(), fill('gold', circle(60))]),
    solution: program([pu(), go(0, -60), pd(), pc('orange'), fill('gold', circle(60)), pu(), home(), ps(4), repeat(12, pu(), fd(75), pd(), fd(40), pu(), bk(115), lt(30))])});

// ---------------------------------------------------------------- Level 4
act('spin-squares', 4, T('Spinning squares', 'घूमते वर्ग', 'Ghoomte squares'),
  T('Draw 12 squares of 100, turning right 30° after each one.', '100 के 12 वर्ग बनाओ, हर वर्ग के बाद दाएँ 30° मुड़ो।', '100 ke 12 squares banaiye, har square ke baad right 30° mudiye.'),
  T('A loop can hold another loop. The inner loop draws one square; the outer loop turns and repeats it.', 'एक लूप के अंदर दूसरा लूप हो सकता है। अंदर वाला एक वर्ग बनाता है; बाहर वाला मोड़कर उसे दोहराता है।', 'Ek loop ke andar doosra loop ho sakta hai. Andar wala ek square banata hai; bahar wala mod kar use dohrata hai.'),
  [T('Put the square loop inside "repeat 12", then add "turn right 30".', 'वर्ग वाले लूप को "repeat 12" के अंदर रखो, फिर "दाएँ मुड़ो 30" जोड़ो।', 'Square wale loop ko "repeat 12" ke andar rakhiye, phir "right mudo 30" jodiye.')],
  {idea: 'nested', check: {flips: true}, starter: program([square(100)]), solution: program([pc('navy'), repeat(12, square(100), rt(30))])});

act('circle-flower', 4, T('Circle flower', 'गोलों का फूल', 'Golon ka phool'),
  T('Draw 12 purple circles of radius 60, turning left 30° after each.', '60 त्रिज्या के 12 बैंगनी गोले बनाओ, हर गोले के बाद बाएँ 30° मुड़ो।', '60 radius ke 12 purple gole banaiye, har gole ke baad left 30° mudiye.'),
  T('Turning a little after each circle spreads the circles around like petals.', 'हर गोले के बाद थोड़ा मुड़ने से गोले पंखुड़ियों की तरह फैल जाते हैं।', 'Har gole ke baad thoda mudne se gole pankhudiyon ki tarah phail jaate hain.'),
  [T('repeat 12 → circle 60 → turn left 30.', 'repeat 12 → गोला 60 → बाएँ 30।', 'repeat 12 → gola 60 → left 30.')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([circle(60)]), solution: program([pc('purple'), repeat(12, circle(60), lt(30))])});

act('petal', 4, T('One petal', 'एक पंखुड़ी', 'Ek pankhudi'),
  T('Make a pink petal from two quarter-circle arcs of radius 80.', '80 त्रिज्या के दो चौथाई-गोले चापों से गुलाबी पंखुड़ी बनाओ।', '80 radius ke do chauthai-gole arcs se gulabi pankhudi banaiye.'),
  T('Arc 90°, turn 90°, arc 90° again: the two curves meet in a leaf shape.', '90° का चाप, 90° मुड़ो, फिर 90° का चाप: दोनों वक्र मिलकर पत्ती बनाते हैं।', '90° ka arc, 90° mudo, phir 90° ka arc: dono curves milkar patti banate hain.'),
  [T('Inside "fill with pink": repeat 2 [arc 80, 90 → turn left 90].', '"गुलाबी रंग भरो" के अंदर: repeat 2 [चाप 80, 90 → बाएँ 90]।', '"gulabi rang bharo" ke andar: repeat 2 [arc 80, 90 → left 90].')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([arc(80, 90)]), solution: program([fill('pink', petal(80))])});

act('flower', 4, T('Eight-petal flower', 'आठ पंखुड़ियों का फूल', 'Aath pankhudiyon ka phool'),
  T('Turn your petal into a flower with 8 petals and a gold centre dot of size 30.', 'पंखुड़ी से 8 पंखुड़ियों वाला फूल बनाओ और बीच में 30 का सुनहरा बिंदु।', 'Pankhudi se 8 pankhudiyon wala phool banaiye aur beech mein 30 ka sunehra dot.'),
  T('8 petals share 360°, so turn 45° after each petal.', '8 पंखुड़ियाँ 360° बाँटती हैं, इसलिए हर पंखुड़ी के बाद 45° मुड़ो।', '8 pankhudiyan 360° baant-ti hain, isliye har pankhudi ke baad 45° mudiye.'),
  [T('repeat 8 [petal, turn left 45], then dot 30 gold.', 'repeat 8 [पंखुड़ी, बाएँ 45], फिर सुनहरा बिंदु 30।', 'repeat 8 [pankhudi, left 45], phir sunehra dot 30.')],
  {idea: 'nested', check: {colours: true, flips: true}, starter: program([fill('pink', petal(80))]), solution: program([repeat(8, fill('pink', petal(80)), lt(45)), dot(30, 'gold')])});

act('triangle-wheel', 4, T('Triangle wheel', 'त्रिभुजों का पहिया', 'Tribhujon ka pahiya'),
  T('Draw 9 green triangles (side 120), turning right 40° after each.', '120 भुजा के 9 हरे त्रिभुज बनाओ, हर एक के बाद दाएँ 40° मुड़ो।', '120 bhuja ke 9 hare triangles banaiye, har ek ke baad right 40° mudiye.'),
  T('9 turns of 40° add up to 360°, so the last triangle meets the first.', '40° के 9 मोड़ मिलकर 360° होते हैं, इसलिए आख़िरी त्रिभुज पहले से मिल जाता है।', '40° ke 9 mod milkar 360° hote hain, isliye aakhri triangle pehle se mil jaata hai.'),
  [T('Inner loop: repeat 3 [forward 120, left 120]. Outer loop: repeat 9 and turn right 40.', 'अंदर का लूप: repeat 3 [120 आगे, बाएँ 120]। बाहर का लूप: repeat 9 और दाएँ 40।', 'Andar ka loop: repeat 3 [120 aage, left 120]. Bahar ka loop: repeat 9 aur right 40.')],
  {idea: 'nested', check: {colours: true, flips: true}, starter: program([pc('green'), repeat(3, fd(120), lt(120))]), solution: program([pc('green'), repeat(9, repeat(3, fd(120), lt(120)), rt(40))])});

act('chakra', 4, T('Wheel with 24 spokes', '24 तीलियों वाला पहिया', '24 teeliyon wala pahiya'),
  T('Add 24 navy spokes of length 100 inside the wheel, and a navy centre dot of size 20.', 'पहिए के अंदर 100 लंबी 24 गहरी नीली तीलियाँ और बीच में 20 का गहरा नीला बिंदु जोड़ो।', 'Pahiye ke andar 100 lambi 24 gehri neeli teeliyan aur beech mein 20 ka gehra neela dot jodiye.'),
  T('Like the wheel in our national flag, the spokes are evenly spaced: 360 ÷ 24 = 15°.', 'हमारे राष्ट्रीय ध्वज के चक्र की तरह तीलियाँ बराबर दूरी पर हैं: 360 ÷ 24 = 15°।', 'Hamare rashtriya dhwaj ke chakra ki tarah teeliyan barabar doori par hain: 360 ÷ 24 = 15°.'),
  [T('Go home, then repeat 24 [forward 100, back 100, turn left 15].', 'घर जाओ, फिर repeat 24 [100 आगे, 100 पीछे, बाएँ 15]।', 'Ghar jao, phir repeat 24 [100 aage, 100 peeche, left 15].')],
  {idea: 'loop', check: {colours: true}, starter: program([pc('navy'), ps(3), pu(), go(0, -100), pd(), circle(100)]),
    solution: program([pc('navy'), ps(3), pu(), go(0, -100), pd(), circle(100), pu(), home(), pd(), repeat(24, fd(100), bk(100), lt(15)), dot(20, 'navy')])});

act('pinwheel', 4, T('Paper pinwheel (phirki)', 'कागज़ की फिरकी', 'Kagaz ki phirki'),
  T('Make a pinwheel with 4 blades: red and blue triangles one after another.', '4 पंखों वाली फिरकी बनाओ: लाल और नीले त्रिभुज बारी-बारी से।', '4 pankhon wali phirki banaiye: laal aur neele triangle baari-baari se.'),
  T('Repeat 2 times: a red blade, turn 90, a blue blade, turn 90. One loop makes two colours alternate.', '2 बार दोहराओ: लाल पंख, 90 मुड़ो, नीला पंख, 90 मुड़ो। एक लूप से दो रंग बारी-बारी आते हैं।', '2 baar dohraiye: laal pankh, 90 mudo, neela pankh, 90 mudo. Ek loop se do rang baari-baari aate hain.'),
  [T('A blade: forward 100, left 135, forward 71, left 90, forward 71, left 135.', 'एक पंख: 100 आगे, बाएँ 135, 71 आगे, बाएँ 90, 71 आगे, बाएँ 135।', 'Ek pankh: 100 aage, left 135, 71 aage, left 90, 71 aage, left 135.')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([fill('red', fd(100), lt(135), fd(71), lt(90), fd(71), lt(135))]),
    solution: program([repeat(2, fill('red', fd(100), lt(135), fd(71), lt(90), fd(71), lt(135)), lt(90), fill('blue', fd(100), lt(135), fd(71), lt(90), fd(71), lt(135)), lt(90))])});

// ---------------------------------------------------------------- Level 5
act('square-spiral', 5, T('Square spiral', 'चौकोर घुमावदार रेखा', 'Square spiral'),
  T('Make each side 6 steps longer than the last, for 30 sides.', 'हर भुजा पिछली से 6 कदम लंबी बनाओ, 30 भुजाओं तक।', 'Har bhuja pichhli se 6 kadam lambi banaiye, 30 bhujaon tak.'),
  T('A variable is a named box that holds a value. "side" starts at 10; "change side by 6" makes it grow every time.', 'वेरिएबल एक नाम वाला डिब्बा है जिसमें मान रहता है। "side" 10 से शुरू होता है; "side को 6 से बदलो" हर बार उसे बढ़ाता है।', 'Variable ek naam wala dabba hai jismein value rehti hai. "side" 10 se shuru hota hai; "side ko 6 se badlo" har baar use badhata hai.'),
  [T('Find "change side by 1" in Variables and put it inside the loop. Set it to 6.', 'Variables में "change side by 1" ढूँढो, लूप के अंदर रखो और 6 करो।', 'Variables mein "change side by 1" dhoondhiye, loop ke andar rakhiye aur 6 kariye.')],
  {idea: 'variable', check: {flips: true}, starter: program([set('side', 10), repeat(30, fd(v('side')), lt(90))]),
    solution: program([set('side', 10), repeat(30, fd(v('side')), lt(90), change('side', 6))])});

act('count-spiral', 5, T('Counting spiral', 'गिनती वाली घुमावदार रेखा', 'Ginti wali spiral'),
  T('Count i from 1 to 60 and move forward i × 3 each time, turning left 91°.', 'i को 1 से 60 तक गिनो, हर बार i × 3 आगे चलो और बाएँ 91° मुड़ो।', 'i ko 1 se 60 tak gino, har baar i × 3 aage chalo aur left 91° mudo.'),
  T('The "count with i" loop changes i by itself: 1, 2, 3 … Python writes it as "for i in range(1, 61):".', '"count with i" लूप ख़ुद i बदलता है: 1, 2, 3 … Python इसे "for i in range(1, 61):" लिखता है।', '"count with i" loop khud i badalta hai: 1, 2, 3 … Python ise "for i in range(1, 61):" likhta hai.'),
  [T('Replace 30 with a multiply block: i × 3.', '30 की जगह गुणा का ब्लॉक लगाओ: i × 3।', '30 ki jagah multiply ka block lagaiye: i × 3.')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([pc('purple'), count('i', 1, 60, 1, fd(30), lt(91))]), solution: program([pc('purple'), count('i', 1, 60, 1, fd(op(v('i'), '*', 3)), lt(91))])});

act('any-polygon', 5, T('Any polygon', 'कोई भी बहुभुज', 'Koi bhi polygon'),
  T('Use the variable "sides" (7) for both the number of repeats and the turn: 360 ÷ sides.', 'वेरिएबल "sides" (7) से दोहराने की संख्या और मोड़ दोनों बनाओ: 360 ÷ sides।', 'Variable "sides" (7) se dohrane ki sankhya aur mod dono banaiye: 360 ÷ sides.'),
  T('Change sides to 3, 5 or 9 and the same program draws a new shape. That is the power of variables.', 'sides को 3, 5 या 9 करो, वही प्रोग्राम नई आकृति बनाएगा। यही वेरिएबल की ताक़त है।', 'sides ko 3, 5 ya 9 kariye, wahi program nayi shape banayega. Yahi variable ki taqat hai.'),
  [T('Turn left by a divide block: 360 ÷ sides.', 'भाग वाले ब्लॉक से बाएँ मुड़ो: 360 ÷ sides।', 'Divide wale block se left mudiye: 360 ÷ sides.')],
  {idea: 'variable', check: {flips: true}, starter: program([set('sides', 7), repeat(v('sides'), fd(80))]), solution: program([set('sides', 7), repeat(v('sides'), fd(80), lt(op(360, '/', v('sides'))))])});

act('growing-squares', 5, T('Growing squares', 'बढ़ते वर्ग', 'Badhte squares'),
  T('Draw squares of size 20, 40, 60, 80, 100 and 120 from the same corner.', 'एक ही कोने से 20, 40, 60, 80, 100 और 120 के वर्ग बनाओ।', 'Ek hi kone se 20, 40, 60, 80, 100 aur 120 ke squares banaiye.'),
  T('"count with size from 20 to 120 by 20" gives size the values 20, 40 … 120 one by one.', '"count with size 20 से 120 तक 20 के कदम से" size को एक-एक करके 20, 40 … 120 देता है।', '"count with size 20 se 120 tak 20 ke kadam se" size ko ek-ek karke 20, 40 … 120 deta hai.'),
  [T('Inside the count loop, draw a square with side size.', 'गिनती वाले लूप के अंदर size भुजा वाला वर्ग बनाओ।', 'Ginti wale loop ke andar size bhuja wala square banaiye.')],
  {idea: 'nested', check: {flips: true}, starter: program([count('size', 20, 120, 20)]), solution: program([count('size', 20, 120, 20, repeat(4, fd(v('size')), lt(90)))])});

act('polygon-family', 5, T('Polygon family', 'बहुभुज परिवार', 'Polygon parivaar'),
  T('Draw polygons with 3 to 8 sides (side 60), all from the same start.', '3 से 8 भुजाओं वाले बहुभुज (भुजा 60) एक ही जगह से बनाओ।', '3 se 8 bhujaon wale polygons (bhuja 60) ek hi jagah se banaiye.'),
  T('The outer loop counts n = 3, 4 … 8. The inner loop repeats n times and turns 360 ÷ n.', 'बाहर का लूप n = 3, 4 … 8 गिनता है। अंदर का लूप n बार दोहराता है और 360 ÷ n मुड़ता है।', 'Bahar ka loop n = 3, 4 … 8 ginta hai. Andar ka loop n baar dohrata hai aur 360 ÷ n mudta hai.'),
  [T('Use n in two places: "repeat n" and "turn left 360 ÷ n".', 'n को दो जगह लगाओ: "repeat n" और "बाएँ 360 ÷ n"।', 'n ko do jagah lagaiye: "repeat n" aur "left 360 ÷ n".')],
  {idea: 'nested', check: {flips: true}, starter: program([count('n', 3, 8, 1, repeat(3, fd(60), lt(120)))]), solution: program([count('n', 3, 8, 1, repeat(v('n'), fd(60), lt(op(360, '/', v('n')))))])});

act('rainbow', 5, T('Rainbow (VIBGYOR)', 'इंद्रधनुष (बैं जा नी ह पी ना ला)', 'Indradhanush (VIBGYOR)'),
  T('Draw 7 rainbow arcs with a list of colours: radius 150 for red, then 12 smaller each time.', 'रंगों की सूची से इंद्रधनुष के 7 चाप बनाओ: लाल की त्रिज्या 150, फिर हर बार 12 कम।', 'Rangon ki list se indradhanush ke 7 arc banaiye: laal ka radius 150, phir har baar 12 kam.'),
  T('A list holds many values. "for each c in list" runs the loop once for every colour in it.', 'सूची में कई मान रहते हैं। "for each c in list" सूची के हर रंग के लिए एक बार लूप चलाता है।', 'List mein kai values rehti hain. "for each c in list" list ke har rang ke liye ek baar loop chalata hai.'),
  [T('For each colour: pen colour c, pen up, go to (r, -80), direction 90, pen down, arc r 180, change r by -12.', 'हर रंग के लिए: पेन रंग c, पेन ऊपर, (r, -80) पर जाओ, दिशा 90, पेन नीचे, चाप r 180, r को -12 से बदलो।', 'Har rang ke liye: pen rang c, pen upar, (r, -80) par jao, direction 90, pen neeche, arc r 180, r ko -12 se badlo.')],
  {idea: 'list', check: {colours: true}, starter: program([set('r', 150), ps(12), forEach('c', list(RAINBOW.map(colour)), pc(v('c')))]),
    solution: program([set('r', 150), ps(12), forEach('c', list(RAINBOW.map(colour)), pc(v('c')), pu(), go(v('r'), -80), seth(90), pd(), arc(v('r'), 180), change('r', -12))])});

act('colour-spiral', 5, T('Colourful spiral', 'रंग-बिरंगी घुमावदार रेखा', 'Rang-birangi spiral'),
  T('Pick the pen colour from the list with item i % 6 so the spiral cycles through 6 colours.', 'सूची से item i % 6 द्वारा पेन का रंग चुनो ताकि घुमावदार रेखा 6 रंग बदले।', 'List se item i % 6 se pen ka rang chuniye taaki spiral 6 rang badle.'),
  T('% gives the remainder: 7 % 6 is 1. Python counts list items from 0, so i % 6 is always a valid position.', '% शेषफल देता है: 7 % 6 = 1। Python सूची में गिनती 0 से करता है, इसलिए i % 6 हमेशा सही जगह है।', '% remainder deta hai: 7 % 6 = 1. Python list mein ginti 0 se karta hai, isliye i % 6 hamesha sahi jagah hai.'),
  [T('Add "pen colour" at the top of the loop and put "item i % 6 of colours" in it.', 'लूप में सबसे ऊपर "पेन का रंग" लगाओ और उसमें "colours का आइटम i % 6" रखो।', 'Loop mein sabse upar "pen ka rang" lagaiye aur usmein "colours ka item i % 6" rakhiye.')],
  {idea: 'list', check: {colours: true, flips: true}, starter: program([set('colours', list(['red', 'orange', 'yellow', 'green', 'blue', 'purple'].map(colour))), ps(2), count('i', 0, 71, 1, fd(op(v('i'), '*', 4)), lt(59))]),
    solution: program([set('colours', list(['red', 'orange', 'yellow', 'green', 'blue', 'purple'].map(colour))), ps(2), count('i', 0, 71, 1, pc(item(v('colours'), mod(v('i'), 6))), fd(op(v('i'), '*', 4)), lt(59))])});

// ---------------------------------------------------------------- Level 6
act('dot-grid', 6, T('Rangoli dot grid', 'रंगोली बिंदु जाल', 'Rangoli dot grid'),
  T('Make a 5 × 5 grid of red dots (size 14), 50 steps apart.', '50 कदम की दूरी पर लाल बिंदुओं (आकार 14) का 5 × 5 जाल बनाओ।', '50 kadam ki doori par laal dots (size 14) ka 5 × 5 grid banaiye.'),
  T('Rangoli often starts with a grid of dots. One loop makes a row; a loop around it makes the rows.', 'रंगोली अक्सर बिंदुओं के जाल से शुरू होती है। एक लूप एक पंक्ति बनाता है; उसके बाहर का लूप सारी पंक्तियाँ।', 'Rangoli aksar dots ke grid se shuru hoti hai. Ek loop ek row banata hai; uske bahar ka loop saari rows.'),
  [T('Put the row loop inside "count with r from 0 to 4".', 'पंक्ति वाले लूप को "count with r 0 से 4 तक" के अंदर रखो।', 'Row wale loop ko "count with r 0 se 4 tak" ke andar rakhiye.'), T('Use y = r × 50 − 100 instead of -100.', '-100 की जगह y = r × 50 − 100 लगाओ।', '-100 ki jagah y = r × 50 − 100 lagaiye.')],
  {idea: 'nested', check: {colours: true}, starter: program([pu(), count('c', 0, 4, 1, go(op(op(v('c'), '*', 50), '-', 100), -100), dot(14, 'red'))]),
    solution: program([pu(), count('r', 0, 4, 1, count('c', 0, 4, 1, go(op(op(v('c'), '*', 50), '-', 100), op(op(v('r'), '*', 50), '-', 100)), dot(14, 'red')))])});

act('rangoli-flower', 6, T('Rangoli flower', 'रंगोली फूल', 'Rangoli phool'),
  T('Finish the rangoli: a gold centre (size 40) and a ring of 16 purple dots (size 12) at distance 130.', 'रंगोली पूरी करो: बीच में सुनहरा बिंदु (40) और 130 की दूरी पर 16 बैंगनी बिंदुओं (12) का घेरा।', 'Rangoli poori kariye: beech mein sunehra dot (40) aur 130 ki doori par 16 purple dots (12) ka ghera.'),
  T('For the ring: jump out 130, make a dot, jump back, turn 360 ÷ 16 = 22.5°.', 'घेरे के लिए: 130 बाहर कूदो, बिंदु बनाओ, वापस आओ, 360 ÷ 16 = 22.5° मुड़ो।', 'Ghere ke liye: 130 bahar koodo, dot banao, wapas aao, 360 ÷ 16 = 22.5° mudo.'),
  [T('Pen up first, so jumping out does not draw a line.', 'पहले पेन ऊपर करो ताकि बाहर कूदते समय लकीर न बने।', 'Pehle pen upar kariye taaki bahar koodte samay line na bane.'), T('repeat 16 [forward 130, dot 12 purple, back 130, left 22.5].', 'repeat 16 [130 आगे, बैंगनी बिंदु 12, 130 पीछे, बाएँ 22.5]।', 'repeat 16 [130 aage, purple dot 12, 130 peeche, left 22.5].')],
  {idea: 'nested', check: {colours: true}, starter: program([repeat(4, fill('orange', petal(90)), lt(45), fill('red', petal(90)), lt(45))]),
    solution: program([repeat(4, fill('orange', petal(90)), lt(45), fill('red', petal(90)), lt(45)), dot(40, 'gold'), pu(), repeat(16, fd(130), dot(12, 'purple'), bk(130), lt(22.5))])});

act('diya', 6, T('Diwali diya', 'दिवाली का दीया', 'Diwali ka diya'),
  T('Add a gold flame above the orange diya: a petal of radius 40 starting at (0, 5), direction 45.', 'नारंगी दीये के ऊपर सुनहरी लौ जोड़ो: (0, 5) से दिशा 45 में 40 त्रिज्या की पंखुड़ी।', 'Narangi diye ke upar sunehri lau jodiye: (0, 5) se direction 45 mein 40 radius ki pankhudi.'),
  T('The flame is the petal shape from Level 4, pointing up. Pointing the turtle to 45° makes the petal stand straight.', 'लौ लेवल 4 वाली पंखुड़ी है, ऊपर की ओर। कछुए को 45° पर घुमाने से पंखुड़ी सीधी खड़ी होती है।', 'Lau level 4 wali pankhudi hai, upar ki taraf. Kachhue ko 45° par ghumane se pankhudi seedhi khadi hoti hai.'),
  [T('pen up, go to (0, 5), direction 45, pen down, fill with gold: repeat 2 [arc 40, 90, left 90].', 'पेन ऊपर, (0, 5) पर जाओ, दिशा 45, पेन नीचे, सुनहरा रंग भरो: repeat 2 [चाप 40, 90, बाएँ 90]।', 'Pen upar, (0, 5) par jao, direction 45, pen neeche, sunehra rang bharo: repeat 2 [arc 40, 90, left 90].')],
  {check: {colours: true}, starter: program([pc('brown'), ps(3), pu(), go(-80, 0), seth(270), pd(), fill('#ff9933', arc(80, 180), lt(90), fd(160))]),
    solution: program([pc('brown'), ps(3), pu(), go(-80, 0), seth(270), pd(), fill('#ff9933', arc(80, 180), lt(90), fd(160)), pu(), go(0, 5), seth(45), pd(), fill('gold', petal(40))])});

act('kite', 6, T('Kite (patang)', 'पतंग', 'Patang'),
  T('Draw a red diamond kite with corners (0,-100), (70,0), (0,140), (-70,0), brown sticks and a tail.', 'लाल पतंग बनाओ जिसके कोने (0,-100), (70,0), (0,140), (-70,0) हों, भूरी तीलियाँ और पूँछ।', 'Laal patang banaiye jiske kone (0,-100), (70,0), (0,140), (-70,0) hon, bhoori teeliyan aur poonchh.'),
  T('"go to x y" draws a straight line to a point when the pen is down. Coordinates make shapes easy to plan on paper first.', 'पेन नीचे हो तो "x y पर जाओ" सीधी लकीर बनाता है। निर्देशांकों से पहले काग़ज़ पर योजना बनाना आसान है।', 'Pen neeche ho to "x y par jao" seedhi line banata hai. Coordinates se pehle kagaz par plan banana aasaan hai.'),
  [T('Fill with red: go to (70,0), (0,140), (-70,0), (0,-100).', 'लाल रंग भरो: (70,0), (0,140), (-70,0), (0,-100) पर जाओ।', 'Laal rang bharo: (70,0), (0,140), (-70,0), (0,-100) par jao.'), T('Sticks: pen up, go to (0,-100), pen down, go to (0,140); then (-70,0) to (70,0). Tail: (10,-130), (-10,-160), (10,-190).', 'तीलियाँ: पेन ऊपर, (0,-100), पेन नीचे, (0,140); फिर (-70,0) से (70,0)। पूँछ: (10,-130), (-10,-160), (10,-190)।', 'Teeliyan: pen upar, (0,-100), pen neeche, (0,140); phir (-70,0) se (70,0). Poonchh: (10,-130), (-10,-160), (10,-190).')],
  {check: {colours: true}, starter: program([pu(), go(0, -100), pd()]),
    solution: program([pu(), go(0, -100), pd(), fill('red', go(70, 0), go(0, 140), go(-70, 0), go(0, -100)), pc('brown'), ps(3), go(0, 140), pu(), go(-70, 0), pd(), go(70, 0), pu(), go(0, -100), pd(), pc('orange'), go(10, -130), go(-10, -160), go(10, -190)])});

act('tiranga', 6, T('Tiranga', 'तिरंगा', 'Tiranga'),
  T('Draw the flag: saffron, white and green bands (240 × 50), a navy wheel of radius 22 with 24 spokes, and a pole.', 'झंडा बनाओ: केसरिया, सफ़ेद और हरी पट्टियाँ (240 × 50), बीच में 22 त्रिज्या का गहरा नीला चक्र और 24 तीलियाँ, और डंडा।', 'Jhanda banaiye: kesariya, safed aur hari pattiyan (240 × 50), beech mein 22 radius ka gehra neela chakra aur 24 teeliyan, aur danda.'),
  T('Each band is a filled rectangle that starts at its top-left corner. The bands start at y = 75, 25 and -25.', 'हर पट्टी एक भरा हुआ आयत है जो ऊपर-बाएँ कोने से शुरू होता है। पट्टियाँ y = 75, 25 और -25 से शुरू होती हैं।', 'Har patti ek bhara hua rectangle hai jo upar-left kone se shuru hota hai. Pattiyan y = 75, 25 aur -25 se shuru hoti hain.'),
  [T('Copy the saffron band twice and change the y value and colour.', 'केसरिया पट्टी के ब्लॉक दो बार कॉपी करो और y व रंग बदलो।', 'Kesariya patti ke blocks do baar copy kariye aur y aur rang badliye.'), T('Wheel: go to (0, -22), circle 22, go home, repeat 24 [forward 22, back 22, left 15].', 'चक्र: (0, -22) पर जाओ, गोला 22, घर जाओ, repeat 24 [22 आगे, 22 पीछे, बाएँ 15]।', 'Chakra: (0, -22) par jao, gola 22, ghar jao, repeat 24 [22 aage, 22 peeche, left 15].'), T('Pole: brown, width 6, from (-120, 75) to (-120, -220).', 'डंडा: भूरा, मोटाई 6, (-120, 75) से (-120, -220) तक।', 'Danda: bhoora, motai 6, (-120, 75) se (-120, -220) tak.')],
  {check: {colours: true}, starter: program([pc('gray'), pu(), go(-120, 75), pd(), fill('#ff9933', repeat(2, fd(240), rt(90), fd(50), rt(90)))]),
    solution: program([pc('gray'), pu(), go(-120, 75), pd(), fill('#ff9933', repeat(2, fd(240), rt(90), fd(50), rt(90))), pu(), go(-120, 25), pd(), fill('white', repeat(2, fd(240), rt(90), fd(50), rt(90))), pu(), go(-120, -25), pd(), fill('#138808', repeat(2, fd(240), rt(90), fd(50), rt(90))),
      pc('navy'), ps(2), pu(), go(0, -22), pd(), circle(22), pu(), home(), pd(), repeat(24, fd(22), bk(22), lt(15)), pc('brown'), ps(6), pu(), go(-120, 75), pd(), go(-120, -220)])});

act('kolam', 6, T('Kolam loops', 'कोलम के फंदे', 'Kolam ke phande'),
  T('On the brown floor, draw a white kolam: repeat 4 [forward 80, arc radius 40 angle 270].', 'भूरे फ़र्श पर सफ़ेद कोलम बनाओ: repeat 4 [80 आगे, चाप त्रिज्या 40 कोण 270]।', 'Bhoore farsh par safed kolam banaiye: repeat 4 [80 aage, arc radius 40 angle 270].'),
  T('Kolam is drawn in South India with one continuous line. Here 4 loops of 270° add up to 3 full turns, so the line closes.', 'कोलम दक्षिण भारत में एक ही लगातार लकीर से बनता है। यहाँ 270° के 4 फंदे मिलकर 3 पूरे चक्कर होते हैं, इसलिए लकीर बंद हो जाती है।', 'Kolam Dakshin Bharat mein ek hi lagaataar line se banta hai. Yahan 270° ke 4 phande milkar 3 poore chakkar hote hain, isliye line band ho jaati hai.'),
  [T('Inside repeat 4: forward 80, then arc 40, 270.', 'repeat 4 के अंदर: 80 आगे, फिर चाप 40, 270।', 'repeat 4 ke andar: 80 aage, phir arc 40, 270.')],
  {idea: 'loop', check: {colours: true, flips: true}, starter: program([bg('brown'), pc('white'), ps(5)]), solution: program([bg('brown'), pc('white'), ps(5), repeat(4, fd(80), arc(40, 270))])});

// ---------------------------------------------------------------- Level 7
act('house', 7, T('Little house', 'छोटा घर', 'Chhota ghar'),
  T('Put a red triangle roof (side 120) on the house and a brown door (30 × 50).', 'घर पर लाल त्रिभुज की छत (भुजा 120) और भूरा दरवाज़ा (30 × 50) लगाओ।', 'Ghar par laal triangle ki chhat (bhuja 120) aur bhoora darwaza (30 × 50) lagaiye.'),
  T('Plan with coordinates: the walls start at (-60, -100). The roof starts at the top-left corner (-60, 20).', 'निर्देशांकों से योजना बनाओ: दीवारें (-60, -100) से शुरू हैं। छत ऊपर-बाएँ कोने (-60, 20) से शुरू होगी।', 'Coordinates se plan banaiye: deewarein (-60, -100) se shuru hain. Chhat upar-left kone (-60, 20) se shuru hogi.'),
  [T('Roof: pen up, go to (-60, 20), pen down, fill with red: repeat 3 [forward 120, left 120].', 'छत: पेन ऊपर, (-60, 20), पेन नीचे, लाल रंग भरो: repeat 3 [120 आगे, बाएँ 120]।', 'Chhat: pen upar, (-60, 20), pen neeche, laal rang bharo: repeat 3 [120 aage, left 120].'), T('Door: go to (-15, -100), fill with brown: repeat 2 [forward 30, left 90, forward 50, left 90].', 'दरवाज़ा: (-15, -100) पर जाओ, भूरा रंग भरो: repeat 2 [30 आगे, बाएँ 90, 50 आगे, बाएँ 90]।', 'Darwaza: (-15, -100) par jao, bhoora rang bharo: repeat 2 [30 aage, left 90, 50 aage, left 90].')],
  {check: {colours: true}, starter: program([pu(), go(-60, -100), pd(), fill('orange', square(120))]),
    solution: program([pu(), go(-60, -100), pd(), fill('orange', square(120)), pu(), go(-60, 20), pd(), fill('red', repeat(3, fd(120), lt(120))), pu(), go(-15, -100), pd(), fill('brown', repeat(2, fd(30), lt(90), fd(50), lt(90)))])});

act('tree', 7, T('Shady tree', 'छायादार पेड़', 'Chhayadaar ped'),
  T('Add a green round top: a filled circle of radius 70 starting at (0, -50).', 'हरी गोल चोटी जोड़ो: (0, -50) से 70 त्रिज्या का भरा गोला।', 'Hari gol choti jodiye: (0, -50) se 70 radius ka bhara gola.'),
  T('The circle grows upwards from where the turtle stands when it faces right.', 'जब कछुआ दाईं ओर देखता है, तो गोला उसकी जगह से ऊपर की ओर बनता है।', 'Jab kachhua right taraf dekhta hai, to gola uski jagah se upar ki taraf banta hai.'),
  [T('pen up, go to (0, -50), pen down, fill with green: circle 70.', 'पेन ऊपर, (0, -50), पेन नीचे, हरा रंग भरो: गोला 70।', 'Pen upar, (0, -50), pen neeche, hara rang bharo: gola 70.')],
  {check: {colours: true}, starter: program([pu(), go(-15, -150), pd(), fill('brown', repeat(2, fd(30), lt(90), fd(100), lt(90)))]),
    solution: program([pu(), go(-15, -150), pd(), fill('brown', repeat(2, fd(30), lt(90), fd(100), lt(90))), pu(), go(0, -50), pd(), fill('green', circle(70))])});

act('boat', 7, T('Sailing boat', 'पाल वाली नाव', 'Paal wali naav'),
  T('Add a mast from (0, -60) to (0, 120) and an orange triangle sail: (0, 110), (90, -40), (0, -40).', '(0, -60) से (0, 120) तक मस्तूल और नारंगी त्रिभुज पाल जोड़ो: (0, 110), (90, -40), (0, -40)।', '(0, -60) se (0, 120) tak mast aur narangi triangle paal jodiye: (0, 110), (90, -40), (0, -40).'),
  T('Shapes made with "go to" can be filled too. The fill closes the shape back to where it started.', '"जाओ" से बनी आकृतियों में भी रंग भरता है। रंग भरते समय आकृति शुरुआत तक बंद हो जाती है।', '"jao" se bani shapes mein bhi rang bharta hai. Rang bharte samay shape shuruaat tak band ho jaati hai.'),
  [T('Mast: pen up, go to (0, -60), pen down, width 4, go to (0, 120).', 'मस्तूल: पेन ऊपर, (0, -60), पेन नीचे, मोटाई 4, (0, 120) पर जाओ।', 'Mast: pen upar, (0, -60), pen neeche, motai 4, (0, 120) par jao.'), T('Sail: pen up, go to (0, 110), pen down, fill with orange: go to (90, -40), go to (0, -40).', 'पाल: पेन ऊपर, (0, 110), पेन नीचे, नारंगी रंग भरो: (90, -40), फिर (0, -40)।', 'Paal: pen upar, (0, 110), pen neeche, narangi rang bharo: (90, -40), phir (0, -40).')],
  {check: {colours: true}, starter: program([pu(), go(-120, -60), pd(), fill('brown', go(120, -60), go(80, -110), go(-80, -110), go(-120, -60))]),
    solution: program([pu(), go(-120, -60), pd(), fill('brown', go(120, -60), go(80, -110), go(-80, -110), go(-120, -60)), pu(), go(0, -60), pd(), ps(4), go(0, 120), pu(), go(0, 110), pd(), ps(1), fill('orange', go(90, -40), go(0, -40))])});

act('night', 7, T('Moon and stars', 'चाँद और तारे', 'Chaand aur taare'),
  T('Turn the full moon into a crescent with a navy dot (size 80) at (140, 135), then add 4 white star dots.', 'पूरे चाँद को अर्धचंद्र बनाओ: (140, 135) पर गहरा नीला बिंदु (80), फिर 4 सफ़ेद तारे।', 'Poore chaand ko crescent banaiye: (140, 135) par gehra neela dot (80), phir 4 safed taare.'),
  T('A dot in the same colour as the sky hides part of the moon. Painters call this layering.', 'आसमान के रंग का बिंदु चाँद का एक हिस्सा छिपा देता है। चित्रकार इसे परतें बनाना कहते हैं।', 'Aasmaan ke rang ka dot chaand ka ek hissa chhupa deta hai. Chitrakar ise layers banana kehte hain.'),
  [T('Stars at (-150, 100) size 8, (-60, 160) size 6, (-200, -20) size 10 and (20, 40) size 6.', 'तारे: (-150, 100) आकार 8, (-60, 160) आकार 6, (-200, -20) आकार 10 और (20, 40) आकार 6।', 'Taare: (-150, 100) size 8, (-60, 160) size 6, (-200, -20) size 10 aur (20, 40) size 6.')],
  {check: {colours: true}, starter: program([bg('navy'), pu(), go(120, 120), dot(90, 'white')]),
    solution: program([bg('navy'), pu(), go(120, 120), dot(90, 'white'), go(140, 135), dot(80, 'navy'), go(-150, 100), dot(8, 'white'), go(-60, 160), dot(6, 'white'), go(-200, -20), dot(10, 'white'), go(20, 40), dot(6, 'white')])});

// ---------------------------------------------------------------- Level 8
act('letters-lt', 8, T('Letters L and T', 'अक्षर L और T', 'Akshar L aur T'),
  T('Next to the blue L, draw a T: top bar 100 wide from (20, 60), stem 120 down from its middle.', 'नीले L के पास T बनाओ: (20, 60) से 100 चौड़ी ऊपरी पट्टी, उसके बीच से 120 नीचे डंडी।', 'Neele L ke paas T banaiye: (20, 60) se 100 chaudi upar ki patti, uske beech se 120 neeche dandi.'),
  T('Letters are just lines. Use direction 0 for right and 270 for down.', 'अक्षर बस लकीरें हैं। दाईं ओर के लिए दिशा 0 और नीचे के लिए 270।', 'Akshar bas lines hain. Right ke liye direction 0 aur neeche ke liye 270.'),
  [T('pen up, go to (20, 60), direction 0, pen down, forward 100, pen up, back 50, direction 270, pen down, forward 120.', 'पेन ऊपर, (20, 60), दिशा 0, पेन नीचे, 100 आगे, पेन ऊपर, 50 पीछे, दिशा 270, पेन नीचे, 120 आगे।', 'Pen upar, (20, 60), direction 0, pen neeche, 100 aage, pen upar, 50 peeche, direction 270, pen neeche, 120 aage.')],
  {check: {colours: true}, starter: program([pc('blue'), ps(8), pu(), go(-120, 60), seth(270), pd(), fd(120), lt(90), fd(70)]),
    solution: program([pc('blue'), ps(8), pu(), go(-120, 60), seth(270), pd(), fd(120), lt(90), fd(70), pu(), go(20, 60), seth(0), pd(), fd(100), pu(), bk(50), seth(270), pd(), fd(120)])});

act('letters-hi', 8, T('Say HI', 'HI लिखो', 'HI likhiye'),
  T('Draw the word HI in purple with pen width 8. Letters are 120 tall.', 'बैंगनी रंग और पेन मोटाई 8 से HI शब्द बनाओ। अक्षर 120 ऊँचे हों।', 'Purple rang aur pen motai 8 se HI shabd banaiye. Akshar 120 oonche hon.'),
  T('H has two tall lines joined in the middle. I is one tall line. Lift the pen between strokes.', 'H में दो लंबी लकीरें बीच में जुड़ी होती हैं। I एक लंबी लकीर है। हर लकीर के बीच पेन ऊपर करो।', 'H mein do lambi lines beech mein judi hoti hain. I ek lambi line hai. Har line ke beech pen upar kariye.'),
  [T('Lines: (-110, 60)→down 120, (-110, 0)→right 70, (-40, 60)→down 120, (20, 60)→down 120.', 'लकीरें: (-110, 60)→120 नीचे, (-110, 0)→70 दाएँ, (-40, 60)→120 नीचे, (20, 60)→120 नीचे।', 'Lines: (-110, 60)→120 neeche, (-110, 0)→70 right, (-40, 60)→120 neeche, (20, 60)→120 neeche.')],
  {check: {colours: true}, starter: program([pc('purple'), ps(8), pu(), go(-110, 60), seth(270), pd(), fd(120)]),
    solution: program([pc('purple'), ps(8), pu(), go(-110, 60), seth(270), pd(), fd(120), pu(), go(-110, 0), seth(0), pd(), fd(70), pu(), go(-40, 60), seth(270), pd(), fd(120), pu(), go(20, 60), pd(), fd(120)])});

act('write-name', 8, T('Write your name', 'अपना नाम लिखो', 'Apna naam likhiye'),
  T('Use the write block to put your own name on the canvas in size 36.', 'write ब्लॉक से कैनवास पर अपना नाम आकार 36 में लिखो।', 'Write block se canvas par apna naam size 36 mein likhiye.'),
  T('Text in quotes is called a string. turtle.write() puts it where the turtle stands.', 'उद्धरण चिह्नों के अंदर के टेक्स्ट को string कहते हैं। turtle.write() उसे कछुए की जगह पर लिखता है।', 'Quotes ke andar ke text ko string kehte hain. turtle.write() use kachhue ki jagah par likhta hai.'),
  [T('Change "Hello" to your name and choose size 36.', '"Hello" को अपना नाम करो और आकार 36 चुनो।', '"Hello" ko apna naam kariye aur size 36 chuniye.')],
  {check: {rules: {minText: 2}}, starter: program([pu(), go(-120, 0), pc('purple')]), solution: program([pu(), go(-120, 0), pc('purple'), write('Asha', 36), hide()])});

act('ask-name', 8, T('Ask and greet', 'पूछो और स्वागत करो', 'Poochho aur swagat karo'),
  T('Ask "What is your name?", keep the answer in the variable name, and write "Hello " joined with it.', '"What is your name?" पूछो, जवाब को वेरिएबल name में रखो और "Hello " के साथ जोड़कर लिखो।', '"What is your name?" poochhiye, jawab ko variable name mein rakhiye aur "Hello " ke saath jodkar likhiye.'),
  T('input() waits for an answer. In DUET Jugnu, type answers in the "Answers for input()" box before you run.', 'input() जवाब का इंतज़ार करता है। DUET जुगनू में Run से पहले "Answers for input()" बॉक्स में जवाब लिखो।', 'input() jawab ka intezaar karta hai. DUET Jugnu mein Run se pehle "Answers for input()" box mein jawab likhiye.'),
  [T('set name to (ask "What is your name?"), then write (join "Hello " name).', 'name को (पूछो "What is your name?") रखो, फिर लिखो (जोड़ो "Hello " name)।', 'name ko (poochho "What is your name?") rakhiye, phir likhiye (jodo "Hello " name).')],
  {idea: 'input', input: 'Asha', check: {rules: {minText: 7, uses: ['input']}}, starter: program([set('name', 'friend'), pu(), go(-150, 0)]),
    solution: program([set('name', ask('What is your name?')), pu(), go(-150, 0), pc('blue'), write(join('Hello ', v('name')), 36), print(join('Hello ', v('name')))])});

// ---------------------------------------------------------------- Level 9
act('fn-square', 9, T('My first function', 'मेरा पहला फ़ंक्शन', 'Mera pehla function'),
  T('Call square three times in a row, moving 90 steps (pen up) between them.', 'square को तीन बार कतार में बुलाओ, बीच में पेन ऊपर करके 90 कदम चलो।', 'square ko teen baar qatar mein bulaiye, beech mein pen upar karke 90 kadam chaliye.'),
  T('A function is a named set of blocks. Define it once, then call it whenever you need it. Python starts it with "def".', 'फ़ंक्शन ब्लॉकों का एक नाम वाला समूह है। एक बार बनाओ, फिर जब चाहो बुलाओ। Python इसे "def" से शुरू करता है।', 'Function blocks ka ek naam wala group hai. Ek baar banaiye, phir jab chahein bulaiye. Python ise "def" se shuru karta hai.'),
  [T('The "square" call block is in Functions.', '"square" बुलाने वाला ब्लॉक Functions में है।', '"square" bulane wala block Functions mein hai.'), T('After each call: pen up, forward 90, pen down.', 'हर बार बुलाने के बाद: पेन ऊपर, 90 आगे, पेन नीचे।', 'Har call ke baad: pen upar, 90 aage, pen neeche.')],
  {idea: 'function', check: {flips: true}, starter: program([call('square', [])], def('square', [], square(60))),
    solution: program([call('square', []), pu(), fd(90), pd(), call('square', []), pu(), fd(90), pd(), call('square', [])], def('square', [], square(60)))});

act('fn-size', 9, T('Function with a size', 'आकार वाला फ़ंक्शन', 'Size wala function'),
  T('Make square use its size input, then call square 40, 80 and 120 from the same corner.', 'square में उसका size इनपुट इस्तेमाल करो, फिर एक ही कोने से square 40, 80 और 120 बुलाओ।', 'square mein uska size input use kariye, phir ek hi kone se square 40, 80 aur 120 bulaiye.'),
  T('An input (parameter) lets one function draw many sizes. Python writes it inside the brackets: def square(size).', 'इनपुट (पैरामीटर) से एक ही फ़ंक्शन कई आकार बनाता है। Python इसे ब्रैकेट में लिखता है: def square(size)।', 'Input (parameter) se ek hi function kai size banata hai. Python ise bracket mein likhta hai: def square(size).'),
  [T('Inside the function, replace 100 with the "size" variable block.', 'फ़ंक्शन के अंदर 100 की जगह "size" वेरिएबल ब्लॉक लगाओ।', 'Function ke andar 100 ki jagah "size" variable block lagaiye.')],
  {idea: 'function', check: {flips: true}, starter: program([call('square', ['size'], 40)], def('square', ['size'], square(100))),
    solution: program([call('square', ['size'], 40), call('square', ['size'], 80), call('square', ['size'], 120)], def('square', ['size'], repeat(4, fd(v('size')), lt(90))))});

act('fn-polygon', 9, T('Polygon function', 'बहुभुज फ़ंक्शन', 'Polygon function'),
  T('Fill in polygon(sides, length), then call it for 3, 4 and 6 sides with length 100.', 'polygon(sides, length) पूरा करो, फिर 3, 4 और 6 भुजाओं के लिए length 100 से बुलाओ।', 'polygon(sides, length) poora kariye, phir 3, 4 aur 6 bhujaon ke liye length 100 se bulaiye.'),
  T('Functions can have more than one input. Each call can give different values.', 'फ़ंक्शन के एक से ज़्यादा इनपुट हो सकते हैं। हर बार अलग मान दे सकते हो।', 'Function ke ek se zyada input ho sakte hain. Har baar alag values de sakte hain.'),
  [T('Body: repeat sides [forward length, turn left 360 ÷ sides].', 'अंदर: repeat sides [length आगे, बाएँ 360 ÷ sides]।', 'Andar: repeat sides [length aage, left 360 ÷ sides].')],
  {idea: 'function', check: {flips: true}, starter: program([call('polygon', ['sides', 'length'], 3, 100)], def('polygon', ['sides', 'length'])),
    solution: program([call('polygon', ['sides', 'length'], 3, 100), call('polygon', ['sides', 'length'], 4, 100), call('polygon', ['sides', 'length'], 6, 100)], def('polygon', ['sides', 'length'], repeat(v('sides'), fd(v('length')), lt(op(360, '/', v('sides'))))))});

act('fn-flower', 9, T('Flower function', 'फूल फ़ंक्शन', 'Phool function'),
  T('Draw a red flower at (-120, 0) and a blue flower at (120, 0) with the same function.', 'एक ही फ़ंक्शन से (-120, 0) पर लाल फूल और (120, 0) पर नीला फूल बनाओ।', 'Ek hi function se (-120, 0) par laal phool aur (120, 0) par neela phool banaiye.'),
  T('The colour is an input too. A function call can pass text such as \'red\'.', 'रंग भी एक इनपुट है। फ़ंक्शन को \'red\' जैसा टेक्स्ट भी दे सकते हो।', 'Rang bhi ek input hai. Function ko \'red\' jaisa text bhi de sakte hain.'),
  [T('Before each call: pen up, go to the place, pen down.', 'हर बार बुलाने से पहले: पेन ऊपर, जगह पर जाओ, पेन नीचे।', 'Har call se pehle: pen upar, jagah par jao, pen neeche.')],
  {idea: 'function', check: {colours: true}, starter: program([pu(), go(-120, 0), pd(), call('flower', ['colour'], 'red')], def('flower', ['colour'], repeat(6, fill(v('colour'), petal(50)), lt(60)))),
    solution: program([pu(), go(-120, 0), pd(), call('flower', ['colour'], 'red'), pu(), go(120, 0), pd(), call('flower', ['colour'], 'blue')], def('flower', ['colour'], repeat(6, fill(v('colour'), petal(50)), lt(60))))});

act('fn-stars', 9, T('Star sky function', 'तारों वाला फ़ंक्शन', 'Taaron wala function'),
  T('Make star(x, y, size) use size, then draw 4 stars: (-150,100,60), (50,150,40), (100,-50,80), (-100,-120,50).', 'star(x, y, size) में size इस्तेमाल करो, फिर 4 तारे बनाओ: (-150,100,60), (50,150,40), (100,-50,80), (-100,-120,50)।', 'star(x, y, size) mein size use kariye, phir 4 taare banaiye: (-150,100,60), (50,150,40), (100,-50,80), (-100,-120,50).'),
  T('With x and y as inputs, the function also chooses where to draw.', 'x और y इनपुट होने से फ़ंक्शन यह भी तय करता है कि कहाँ बनाना है।', 'x aur y input hone se function ye bhi tay karta hai ki kahan banana hai.'),
  [T('Replace 50 inside the function with size.', 'फ़ंक्शन के अंदर 50 की जगह size लगाओ।', 'Function ke andar 50 ki jagah size lagaiye.'), T('Right-click the call block and Duplicate it three times.', 'बुलाने वाले ब्लॉक पर right-click करके तीन बार Duplicate करो।', 'Call block par right-click karke teen baar Duplicate kariye.')],
  {idea: 'function', check: {colours: true}, starter: program([bg('navy'), call('star', ['x', 'y', 'size'], -150, 100, 60)], def('star', ['x', 'y', 'size'], pu(), go(v('x'), v('y')), pd(), fill('gold', repeat(5, fd(50), rt(144))))),
    solution: program([bg('navy'), call('star', ['x', 'y', 'size'], -150, 100, 60), call('star', ['x', 'y', 'size'], 50, 150, 40), call('star', ['x', 'y', 'size'], 100, -50, 80), call('star', ['x', 'y', 'size'], -100, -120, 50)], def('star', ['x', 'y', 'size'], pu(), go(v('x'), v('y')), pd(), fill('gold', repeat(5, fd(v('size')), rt(144)))))});

// ---------------------------------------------------------------- Level 10
act('confetti', 10, T('Confetti', 'रंगीन काग़ज़ की बौछार', 'Confetti'),
  T('Make 60 dots at random places, with random sizes from 10 to 30 and random colours.', 'कोई भी जगह, 10 से 30 तक कोई भी आकार और कोई भी रंग लेकर 60 बिंदु बनाओ।', 'Random jagah, 10 se 30 tak random size aur random rang lekar 60 dots banaiye.'),
  T('random.randint(a, b) picks a surprise number. Every run looks different, so the check counts dots and colours.', 'random.randint(a, b) कोई अचानक संख्या चुनता है। हर Run अलग दिखता है, इसलिए जाँच बिंदु और रंग गिनती है।', 'random.randint(a, b) koi surprise number chunta hai. Har Run alag dikhta hai, isliye check dots aur rang ginta hai.'),
  [T('Inside the loop: go to (random -250..250, random -250..250), then dot (random 10..30) (random colour).', 'लूप के अंदर: (random -250..250, random -250..250) पर जाओ, फिर बिंदु (random 10..30) (कोई भी रंग)।', 'Loop ke andar: (random -250..250, random -250..250) par jao, phir dot (random 10..30) (koi bhi rang).')],
  {idea: 'random', check: {rules: {minDots: 40, minColours: 3, spread: 250, uses: ['random', 'loop']}}, starter: program([repeat(60, pu())]),
    solution: program([pu(), repeat(60, go(randInt(-250, 250), randInt(-250, 250)), dot(randInt(10, 30), randColour()))])});

act('random-walk', 10, T('Random walk', 'अनजानी सैर', 'Random sair'),
  T('Walk 150 steps of 15, turning by a random choice of 0, 90, 180 or 270 degrees, with a random colour each step.', '15 के 150 कदम चलो, हर बार 0, 90, 180 या 270 में से कोई भी मोड़ और कोई भी रंग लो।', '15 ke 150 kadam chaliye, har baar 0, 90, 180 ya 270 mein se random mod aur random rang lijiye.'),
  T('Scientists use random walks to study how tiny particles move. Your turtle never knows where it will go next!', 'वैज्ञानिक छोटे कणों की चाल समझने के लिए random walk का इस्तेमाल करते हैं। तुम्हारा कछुआ नहीं जानता कि आगे कहाँ जाएगा!', 'Scientists chhote kanon ki chaal samajhne ke liye random walk use karte hain. Aapka kachhua nahi jaanta ki aage kahan jayega!'),
  [T('Turn left by "random item of list [0, 90, 180, 270]".', '"सूची [0, 90, 180, 270] का random आइटम" जितना बाएँ मुड़ो।', '"list [0, 90, 180, 270] ka random item" jitna left mudiye.')],
  {idea: 'random', check: {rules: {minLines: 100, minColours: 3, uses: ['random', 'loop']}}, starter: program([ps(3), repeat(150, fd(15), lt(90))]),
    solution: program([ps(3), repeat(150, pc(randColour()), fd(15), lt(randomItem(list([0, 90, 180, 270]))))])});

act('stripes', 10, T('Even and odd stripes', 'सम और विषम धारियाँ', 'Sam aur visham dhaariyan'),
  T('Count i from 1 to 10. If i is even use red, otherwise blue, and draw a stripe 300 long.', 'i को 1 से 10 तक गिनो। i सम हो तो लाल, नहीं तो नीला, और 300 लंबी धारी बनाओ।', 'i ko 1 se 10 tak gino. i sam (even) ho to laal, nahi to neela, aur 300 lambi dhaari banaiye.'),
  T('"if … else" lets the program decide. i % 2 == 0 is true for even numbers.', '"if … else" से प्रोग्राम फ़ैसला करता है। सम संख्याओं के लिए i % 2 == 0 सच होता है।', '"if … else" se program faisla karta hai. Even numbers ke liye i % 2 == 0 sach hota hai.'),
  [T('Put an if-else block at the top of the loop: if i % 2 == 0 → pen colour red, else → pen colour blue.', 'लूप में सबसे ऊपर if-else लगाओ: अगर i % 2 == 0 → लाल पेन, वरना → नीला पेन।', 'Loop mein sabse upar if-else lagaiye: agar i % 2 == 0 → laal pen, warna → neela pen.')],
  {idea: 'if', check: {colours: true}, starter: program([ps(12), count('i', 1, 10, 1, pu(), go(-150, op(op(v('i'), '*', 25), '-', 140)), pd(), fd(300))]),
    solution: program([ps(12), count('i', 1, 10, 1, ifElse(cmp(mod(v('i'), 2), '==', 0), [pc('red')], [pc('blue')]), pu(), go(-150, op(op(v('i'), '*', 25), '-', 140)), pd(), fd(300))])});

act('random-stars', 10, T('Random starry night', 'रैंडम तारों भरी रात', 'Random taaron bhari raat'),
  T('Use a star function to draw 20 gold stars with random places and random sizes from 10 to 40.', 'star फ़ंक्शन से 20 सुनहरे तारे बनाओ, जगह और आकार (10 से 40) random हों।', 'star function se 20 sunehre taare banaiye, jagah aur size (10 se 40) random hon.'),
  T('Functions and random numbers together can paint a whole sky with only a few blocks.', 'फ़ंक्शन और random संख्याएँ मिलकर कुछ ही ब्लॉक से पूरा आसमान बना देते हैं।', 'Function aur random numbers milkar kuch hi blocks se poora aasmaan bana dete hain.'),
  [T('Call star(random 10..40) inside repeat 20, after jumping to a random place.', 'repeat 20 के अंदर किसी random जगह पर कूदकर star(random 10..40) बुलाओ।', 'repeat 20 ke andar kisi random jagah par koodkar star(random 10..40) bulaiye.')],
  {idea: 'random', check: {rules: {minFills: 15, uses: ['random', 'function']}}, starter: program([bg('navy')], def('star', ['size'], fill('gold', repeat(5, fd(v('size')), rt(144))))),
    solution: program([bg('navy'), repeat(20, pu(), go(randInt(-250, 250), randInt(-250, 250)), pd(), call('star', ['size'], randInt(10, 40)))], def('star', ['size'], fill('gold', repeat(5, fd(v('size')), rt(144)))))});

act('chessboard', 10, T('Chessboard 4 × 4', 'शतरंज बोर्ड 4 × 4', 'Shatranj board 4 × 4'),
  T('Colour the squares black when (row + col) % 2 == 0, otherwise white.', 'जब (row + col) % 2 == 0 हो तो खाना काला, वरना सफ़ेद भरो।', 'Jab (row + col) % 2 == 0 ho to khaana kaala, warna safed bhariye.'),
  T('Chess was invented in India as "chaturanga". Neighbouring squares always have different colours.', 'शतरंज की शुरुआत भारत में "चतुरंग" के रूप में हुई। पास-पास के खानों का रंग हमेशा अलग होता है।', 'Shatranj ki shuruaat Bharat mein "chaturanga" ke roop mein hui. Paas-paas ke khaanon ka rang hamesha alag hota hai.'),
  [T('Set a variable c with if-else, then use "fill with c".', 'if-else से वेरिएबल c बनाओ, फिर "c रंग भरो" लगाओ।', 'if-else se variable c banaiye, phir "c rang bharo" lagaiye.')],
  {idea: 'if', check: {colours: true}, starter: program([count('row', 0, 3, 1, count('col', 0, 3, 1, pu(), go(op(op(v('col'), '*', 50), '-', 100), op(op(v('row'), '*', 50), '-', 100)), pd(), fill('black', square(50))))]),
    solution: program([count('row', 0, 3, 1, count('col', 0, 3, 1, pu(), go(op(op(v('col'), '*', 50), '-', 100), op(op(v('row'), '*', 50), '-', 100)), pd(), ifElse(cmp(mod(op(v('row'), '+', v('col')), 2), '==', 0), [set('c', 'black')], [set('c', 'white')]), fill(v('c'), square(50))))])});

// ---------------------------------------------------------------- Level 11
act('honeycomb', 11, T('Honeycomb', 'मधुमक्खी का छत्ता', 'Madhumakkhi ka chhatta'),
  T('Draw a row of 4 gold hexagons (side 40) at x = -180, -60, 60, 180 and a second row of 3 at x = -120, 0, 120 with y = 35.', '4 सुनहरे षट्भुज (भुजा 40) x = -180, -60, 60, 180 पर और दूसरी कतार में 3, x = -120, 0, 120 और y = 35 पर बनाओ।', '4 sunehre hexagon (bhuja 40) x = -180, -60, 60, 180 par aur doosri qatar mein 3, x = -120, 0, 120 aur y = 35 par banaiye.'),
  T('Two count loops place the rows. The cells fit together because hexagons tile a flat surface.', 'दो गिनती वाले लूप कतारें रखते हैं। षट्भुज सतह को बिना जगह छोड़े ढक लेते हैं, इसलिए खाने जुड़ जाते हैं।', 'Do ginti wale loop qataarein rakhte hain. Hexagon surface ko bina jagah chhode dhak lete hain, isliye khaane jud jaate hain.'),
  [T('Row 1: count c from 0 to 3, go to (c × 120 − 180, 0).', 'कतार 1: c को 0 से 3 गिनो, (c × 120 − 180, 0) पर जाओ।', 'Qatar 1: c ko 0 se 3 gino, (c × 120 − 180, 0) par jao.'), T('Row 2: count c from 0 to 2, go to (c × 120 − 120, 35).', 'कतार 2: c को 0 से 2 गिनो, (c × 120 − 120, 35) पर जाओ।', 'Qatar 2: c ko 0 se 2 gino, (c × 120 − 120, 35) par jao.')],
  {idea: 'nested', check: {colours: true}, starter: program([pc('brown'), ps(3), pu(), go(-180, 0), pd(), fill('gold', repeat(6, fd(40), lt(60)))]),
    solution: program([pc('brown'), ps(3), count('c', 0, 3, 1, pu(), go(op(op(v('c'), '*', 120), '-', 180), 0), pd(), fill('gold', repeat(6, fd(40), lt(60)))), count('c', 0, 2, 1, pu(), go(op(op(v('c'), '*', 120), '-', 120), 35), pd(), fill('gold', repeat(6, fd(40), lt(60))))])});

act('clock', 11, T('Clock face', 'घड़ी', 'Ghadi'),
  T('Add 12 tick marks (from 100 to 115) and hands showing 3 o’clock: minute hand 90 up, hour hand 60 right.', '12 निशान (100 से 115 तक) और 3 बजे की सुइयाँ जोड़ो: मिनट की सुई 90 ऊपर, घंटे की सुई 60 दाएँ।', '12 nishaan (100 se 115 tak) aur 3 baje ki suiyan jodiye: minute ki sui 90 upar, ghante ki sui 60 right.'),
  T('A clock has 12 hours around 360°, so each hour mark is 30° apart.', 'घड़ी में 360° पर 12 घंटे होते हैं, इसलिए हर घंटे का निशान 30° दूर है।', 'Ghadi mein 360° par 12 ghante hote hain, isliye har ghante ka nishaan 30° door hai.'),
  [T('Ticks: home, repeat 12 [pen up, forward 100, pen down, forward 15, pen up, back 115, right 30].', 'निशान: घर जाओ, repeat 12 [पेन ऊपर, 100 आगे, पेन नीचे, 15 आगे, पेन ऊपर, 115 पीछे, दाएँ 30]।', 'Nishaan: ghar jao, repeat 12 [pen upar, 100 aage, pen neeche, 15 aage, pen upar, 115 peeche, right 30].'), T('Hands: home, direction 90, pen down, forward 90; home, direction 0, forward 60; red dot 14.', 'सुइयाँ: घर, दिशा 90, पेन नीचे, 90 आगे; घर, दिशा 0, 60 आगे; लाल बिंदु 14।', 'Suiyan: ghar, direction 90, pen neeche, 90 aage; ghar, direction 0, 60 aage; laal dot 14.')],
  {idea: 'loop', check: {colours: true}, starter: program([ps(4), pu(), go(0, -120), pd(), circle(120)]),
    solution: program([ps(4), pu(), go(0, -120), pd(), circle(120), pu(), home(), repeat(12, pu(), fd(100), pd(), fd(15), pu(), bk(115), rt(30)), home(), seth(90), pd(), fd(90), pu(), home(), pd(), ps(6), fd(60), pu(), home(), dot(14, 'red')])});

act('snowflake', 11, T('Snowflake', 'हिमकण (बर्फ़ का फूल)', 'Himkan (snowflake)'),
  T('Give each of the 6 arms two small branches of 25, at 70 steps from the centre.', '6 भुजाओं में से हर एक पर केंद्र से 70 कदम पर 25 की दो छोटी शाखाएँ बनाओ।', '6 arms mein se har ek par centre se 70 kadam par 25 ki do chhoti shaakhaayein banaiye.'),
  T('Real snowflakes have 6-fold symmetry. Draw one arm with its branches and the loop copies it around.', 'असली बर्फ़ के फूल में 6 तरफ़ की समरूपता होती है। एक भुजा शाखाओं के साथ बनाओ, लूप उसे चारों ओर दोहरा देगा।', 'Asli barf ke phool mein 6 taraf ki samroopta hoti hai. Ek arm shaakhaon ke saath banaiye, loop use chaaron taraf dohra dega.'),
  [T('Arm: forward 100, back 30, left 45, forward 25, back 25, right 90, forward 25, back 25, left 45, back 70, right 60.', 'भुजा: 100 आगे, 30 पीछे, बाएँ 45, 25 आगे, 25 पीछे, दाएँ 90, 25 आगे, 25 पीछे, बाएँ 45, 70 पीछे, दाएँ 60।', 'Arm: 100 aage, 30 peeche, left 45, 25 aage, 25 peeche, right 90, 25 aage, 25 peeche, left 45, 70 peeche, right 60.')],
  {idea: 'loop', check: {colours: true}, starter: program([pc('skyblue'), ps(4), repeat(6, fd(100), bk(100), rt(60))]),
    solution: program([pc('skyblue'), ps(4), repeat(6, fd(100), bk(30), lt(45), fd(25), bk(25), rt(90), fd(25), bk(25), lt(45), bk(70), rt(60))])});

act('free', 11, T('Free drawing', 'अपनी मर्ज़ी का चित्र', 'Apni marzi ka chitra'),
  T('Draw anything you like with at least 10 drawing steps and 2 colours. Make it yours!', 'जो चाहो बनाओ, कम से कम 10 चित्र-कदम और 2 रंगों के साथ। इसे अपना बनाओ!', 'Jo chahein banaiye, kam se kam 10 drawing steps aur 2 rangon ke saath. Ise apna banaiye!'),
  T('Mix everything: loops, functions, colours and random numbers. Download your picture with "Save PNG".', 'सब मिलाओ: लूप, फ़ंक्शन, रंग और random संख्याएँ। "Save PNG" से अपना चित्र डाउनलोड करो।', 'Sab milaiye: loops, functions, rang aur random numbers. "Save PNG" se apna chitra download kariye.'),
  [T('Start with a shape you know, then repeat it with turns and colours.', 'कोई जानी हुई आकृति से शुरू करो, फिर उसे मोड़ और रंगों के साथ दोहराओ।', 'Koi jaani hui shape se shuru kariye, phir use mod aur rangon ke saath dohraiye.')],
  {check: {rules: {minItems: 10, minColours: 2}}, starter: program(), solution: program([repeat(12, pc(randColour()), fill(randColour(), petal(70)), lt(30))])});

// ---------------------------------------------------------------- Level 12 (Build 21): Data and AI, Classes 6–8
// Our own data stories from Indian classrooms and villages. Every program turns data into a picture, so the usual
// picture check gives the stars; check.numbers also asks for the same printed numbers (any words around them).
const BAR = ['x', 'h', 'c'];
const barDef = () => def('bar', BAR, pu(), go(v('x'), -150), pd(), fill(v('c'), repeat(2, fd(40), lt(90), fd(v('h')), lt(90))));
const bar = (x, h, c) => call('bar', BAR, x, h, c);
const RAIN = [30, 120, 160, 110, 50];
act('rain-chart', 12, T('Monsoon rain chart', 'मानसून बारिश का चार्ट', 'Monsoon barish ka chart'),
  T('Draw one sky-blue bar for each month of rain, 80 steps apart.', 'बारिश के हर महीने के लिए एक आसमानी पट्टी बनाओ, हर पट्टी 80 कदम दूर।', 'Barish ke har mahine ke liye ek aasmani bar banaiye, har bar 80 kadam door.'),
  T('A list keeps many values under one name: rain = [30, 120, 160, 110, 50] is the rain from June to October. "for each" takes the values one by one and the bar function draws each one. Data turned into a picture is called a chart.', 'सूची (list) एक नाम में कई मान रखती है: rain = [30, 120, 160, 110, 50] जून से अक्टूबर तक की बारिश है। "for each" मान एक-एक करके लेता है और bar फ़ंक्शन हर मान की पट्टी बनाता है। चित्र में बदले डेटा को चार्ट कहते हैं।', 'List ek naam mein kai values rakhti hai: rain = [30, 120, 160, 110, 50] June se October tak ki barish hai. "for each" values ek-ek karke leta hai aur bar function har value ka bar banata hai. Picture mein badle data ko chart kehte hain.'),
  [T('All the bars are drawn in the same place. After each bar, change x by 80.', 'सारी पट्टियाँ एक ही जगह बन रही हैं। हर पट्टी के बाद x को 80 से बदलो।', 'Saare bars ek hi jagah ban rahe hain. Har bar ke baad x ko 80 se badliye.')],
  {idea: 'list', check: {colours: true}, starter: program([set('rain', list(RAIN)), set('x', -200), forEach('m', v('rain'), bar(v('x'), v('m'), 'skyblue'))], barDef()),
    solution: program([set('rain', list(RAIN)), set('x', -200), forEach('m', v('rain'), bar(v('x'), v('m'), 'skyblue'), change('x', 80))], barDef())});

const SALES = [45, 80, 60, 120, 75];
act('top-seller', 12, T('Best mango stall', 'सबसे ज़्यादा आम वाली दुकान', 'Sabse zyada aam wali dukaan'),
  T('Find the biggest sale with "largest of", colour that bar gold and the others sky blue, and print it.', '"सबसे बड़ा" ब्लॉक से सबसे बड़ी बिक्री ढूँढो, उस पट्टी को सुनहरा और बाकी को आसमानी रंग दो, और उसे print करो।', '"sabse bada" block se sabse badi bikri dhoondhiye, us bar ko sunehra aur baaki ko aasmani rang dijiye, aur use print kariye.'),
  T('max(sales) finds the largest number in a list. An if / else inside the loop compares each value with it and picks the colour. This is how a chart points to what matters.', 'max(sales) सूची की सबसे बड़ी संख्या ढूँढता है। लूप के अंदर if / else हर मान की उससे तुलना करके रंग चुनता है। ऐसे ही चार्ट ज़रूरी बात की ओर इशारा करता है।', 'max(sales) list ka sabse bada number dhoondhta hai. Loop ke andar if / else har value ko usse compare karke rang chunta hai. Aise hi chart zaroori baat ki taraf ishara karta hai.'),
  [T('Before the loop: set top to (largest of sales).', 'लूप से पहले: top को (sales का सबसे बड़ा) रखो।', 'Loop se pehle: top ko (sales ka sabse bada) rakhiye.'),
    T('Inside the loop: if s == top set c to gold, else set c to sky blue. Then bar(x, s, c).', 'लूप के अंदर: अगर s == top तो c को सुनहरा, वरना आसमानी रखो। फिर bar(x, s, c)।', 'Loop ke andar: agar s == top to c ko sunehra, warna aasmani rakhiye. Phir bar(x, s, c).'),
    T('At the end, print "Most mangoes: " joined with top.', 'आख़िर में "Most mangoes: " के साथ top जोड़कर print करो।', 'Aakhir mein "Most mangoes: " ke saath top jodkar print kariye.')],
  {idea: 'if', check: {colours: true, numbers: true}, starter: program([set('sales', list(SALES)), set('x', -200), forEach('s', v('sales'), bar(v('x'), v('s'), 'skyblue'), change('x', 80))], barDef()),
    solution: program([set('sales', list(SALES)), set('top', listMath('max', v('sales'))), set('x', -200), forEach('s', v('sales'), ifElse(cmp(v('s'), '==', v('top')), [set('c', 'gold')], [set('c', 'skyblue')]), bar(v('x'), v('s'), v('c')), change('x', 80)), print(join('Most mangoes: ', v('top')))], barDef())});

const SLEEP = [8, 9, 7, 8, 10, 6, 9, 7];
const sleepDots = extra => forEach('h', v('sleep'), pu(), go(v('x'), op(op(v('h'), '*', 20), '-', 100)), dot(16, 'blue'), ...extra, change('x', 60));
const avgLine = (scale, shift) => [pc('red'), ps(3), pu(), go(-240, op(op(v('avg'), '*', scale), '-', shift)), pd(), go(240, op(op(v('avg'), '*', scale), '-', shift))];
act('sleep-survey', 12, T('Class sleep survey', 'कक्षा का नींद सर्वे', 'Class ka neend survey'),
  T('Add up the hours, print the average, and draw a red line at the average height.', 'घंटों को जोड़ो, औसत print करो, और औसत की ऊँचाई पर लाल रेखा बनाओ।', 'Ghanton ko jodiye, average print kariye, aur average ki oonchai par laal line banaiye.'),
  T('8 friends said how many hours they sleep. The average is the total divided by how many values there are: total / len(sleep). Each dot is one friend; the red line shows the average, so you can see who sleeps more and who sleeps less.', '8 दोस्तों ने बताया कि वे कितने घंटे सोते हैं। औसत = कुल जोड़ ÷ मानों की गिनती: total / len(sleep)। हर बिंदु एक दोस्त है; लाल रेखा औसत दिखाती है, जिससे दिखता है कि कौन ज़्यादा और कौन कम सोता है।', '8 doston ne bataya ki woh kitne ghante sote hain. Average = total ÷ values ki ginti: total / len(sleep). Har dot ek dost hai; laal line average dikhati hai, jisse dikhta hai ki kaun zyada aur kaun kam sota hai.'),
  [T('Set total to 0 before the loop, and change total by h inside it.', 'लूप से पहले total को 0 रखो, और लूप के अंदर total को h से बदलो।', 'Loop se pehle total ko 0 rakhiye, aur loop ke andar total ko h se badliye.'),
    T('After the loop: avg = total / (length of sleep), then print it.', 'लूप के बाद: avg = total / (sleep की लंबाई), फिर उसे print करो।', 'Loop ke baad: avg = total / (sleep ki lambai), phir use print kariye.'),
    T('Red line: pen colour red, go to (-240, avg × 20 − 100) with the pen up, pen down, go to (240, avg × 20 − 100).', 'लाल रेखा: पेन लाल, पेन ऊपर करके (-240, avg × 20 − 100) पर जाओ, पेन नीचे, (240, avg × 20 − 100) पर जाओ।', 'Laal line: pen laal, pen upar karke (-240, avg × 20 − 100) par jao, pen neeche, (240, avg × 20 − 100) par jao.')],
  {idea: 'loop', check: {colours: true, numbers: true}, starter: program([set('sleep', list(SLEEP)), set('x', -210), sleepDots([])]),
    solution: program([set('sleep', list(SLEEP)), set('total', 0), set('x', -210), sleepDots([change('total', v('h'))]), set('avg', op(v('total'), '/', len(v('sleep')))), print(join('Average sleep: ', v('avg'))), ...avgLine(20, 100)])});

const VOTES = ['mango', 'banana', 'mango', 'guava', 'mango', 'banana', 'guava', 'mango'];
const fruitBars = (names, colours, scale) => names.map((name, k) => bar(-150 + 100 * k, op(v(name), '*', scale), colours[k]));
act('fruit-votes', 12, T('Favourite fruit votes', 'पसंदीदा फल के वोट', 'Pasandida phal ke vote'),
  T('Count the votes for mango, banana and guava, then see the three bars.', 'आम, केला और अमरूद के वोट गिनो, फिर तीनों पट्टियाँ देखो।', 'Aam, kela aur amrood ke vote giniye, phir teeno bars dekhiye.'),
  T('Counting is the first step of every survey. For each vote, if / else if / else decides which counter goes up by 1. Python writes "else if" as "elif".', 'गिनती हर सर्वे का पहला कदम है। हर वोट के लिए if / else if / else तय करता है कि कौन सा गिनती-वेरिएबल 1 बढ़ेगा। Python "else if" को "elif" लिखता है।', 'Ginti har survey ka pehla kadam hai. Har vote ke liye if / else if / else tay karta hai ki kaunsa counter 1 badhega. Python "else if" ko "elif" likhta hai.'),
  [T('The loop already counts mangoes. Add an "else if" for banana and an "else" for guava.', 'लूप पहले से आम गिनता है। केले के लिए "else if" और अमरूद के लिए "else" जोड़ो।', 'Loop pehle se aam ginta hai. Kele ke liye "else if" aur amrood ke liye "else" jodiye.'),
    T('The gear on the if block adds "else if" and "else" parts.', 'if ब्लॉक का गियर "else if" और "else" हिस्से जोड़ता है।', 'If block ka gear "else if" aur "else" hisse jodta hai.')],
  {idea: 'if', check: {colours: true}, starter: program([set('votes', list(VOTES)), set('mango', 0), set('banana', 0), set('guava', 0), forEach('f', v('votes'), ifElse(cmp(v('f'), '==', 'mango'), [change('mango', 1)])), ...fruitBars(['mango', 'banana', 'guava'], ['orange', 'yellow', 'green'], 40)], barDef()),
    solution: program([set('votes', list(VOTES)), set('mango', 0), set('banana', 0), set('guava', 0), forEach('f', v('votes'), ifChain([[cmp(v('f'), '==', 'mango'), [change('mango', 1)]], [cmp(v('f'), '==', 'banana'), [change('banana', 1)]]], [change('guava', 1)])), ...fruitBars(['mango', 'banana', 'guava'], ['orange', 'yellow', 'green'], 40)], barDef())});

const slices = angle => [set('hours', list([8, 7, 3, 2, 4])), set('colours', list(['navy', 'orange', 'green', 'gold', 'pink'].map(colour))), set('k', 0),
  forEach('h', v('hours'), fill(item(v('colours'), v('k')), fd(120), lt(90), arc(120, op(v('h'), '*', angle)), lt(90), fd(120), lt(180)), change('k', 1))];
act('day-pie', 12, T('My day as a pie chart', 'मेरा दिन: पाई चार्ट', 'Mera din: pie chart'),
  T('Make each slice h × 15 degrees, so the 24 hours fill the whole circle.', 'हर टुकड़ा h × 15 डिग्री का बनाओ, ताकि 24 घंटे पूरा गोला भर दें।', 'Har tukda h × 15 degree ka banaiye, taaki 24 ghante poora gola bhar dein.'),
  T('A pie chart shows the parts of a whole. A day has 24 hours and a circle has 360°, so one hour is 360 ÷ 24 = 15°. Sleep 8, school 7, play 3, homework 2, family 4.', 'पाई चार्ट पूरे के हिस्से दिखाता है। दिन में 24 घंटे और गोले में 360° होते हैं, इसलिए एक घंटा = 360 ÷ 24 = 15°। नींद 8, स्कूल 7, खेल 3, होमवर्क 2, परिवार 4।', 'Pie chart poore ke hisse dikhata hai. Din mein 24 ghante aur gole mein 360° hote hain, isliye ek ghanta = 360 ÷ 24 = 15°. Neend 8, school 7, khel 3, homework 2, parivaar 4.'),
  [T('In the arc block, change the angle from h × 10 to h × 15.', 'चाप वाले ब्लॉक में कोण h × 10 से बदलकर h × 15 करो।', 'Arc wale block mein angle h × 10 se badalkar h × 15 kariye.')],
  {idea: 'list', check: {colours: true}, starter: program(slices(10)), solution: program(slices(15))});

const LOOK = [2, 8, 5, 9, 3, 7, 6, 1, 8, 4], TOUCH = [3, 7, 8, 9, 2, 4, 7, 2, 8, 6];
const mangoAt = i => go(op(op(item(v('look'), i), '*', 40), '-', 200), op(op(item(v('touch'), i), '*', 40), '-', 200));
act('mango-sorter', 12, T('Ripe mango sorter', 'पके आम छाँटने वाला', 'Pake aam chhaantne wala'),
  T('Colour a mango gold when look ≥ 5 and touch ≥ 6, otherwise green.', 'जब look ≥ 5 और touch ≥ 6 हो तो आम सुनहरा, वरना हरा रंगो।', 'Jab look ≥ 5 aur touch ≥ 6 ho to aam sunehra, warna hara rangiye.'),
  T('A sorter that follows rules is a simple kind of AI. Each mango has two numbers: look (how yellow) and touch (how soft). The rule "look ≥ 5 and touch ≥ 6" decides ripe or not, and the dots show on which side of the rule each mango falls.', 'नियमों पर चलने वाला छँटाई-यंत्र AI का एक सरल रूप है। हर आम की दो संख्याएँ हैं: look (कितना पीला) और touch (कितना नरम)। नियम "look ≥ 5 और touch ≥ 6" तय करता है कि आम पका है या नहीं, और बिंदु दिखाते हैं कि हर आम नियम की किस तरफ़ है।', 'Rules par chalne wala sorter AI ka ek simple roop hai. Har aam ke do numbers hain: look (kitna peela) aur touch (kitna naram). Rule "look ≥ 5 aur touch ≥ 6" tay karta hai ki aam paka hai ya nahi, aur dots dikhate hain ki har aam rule ki kis taraf hai.'),
  [T('Inside the loop, before the dot: if (look[i] ≥ 5 and touch[i] ≥ 6) set c to gold, else set c to green.', 'लूप के अंदर, बिंदु से पहले: अगर (look[i] ≥ 5 और touch[i] ≥ 6) तो c को सुनहरा, वरना हरा रखो।', 'Loop ke andar, dot se pehle: agar (look[i] ≥ 5 aur touch[i] ≥ 6) to c ko sunehra, warna hara rakhiye.'),
    T('The "and" block is in Decisions.', '"और" (and) ब्लॉक फ़ैसले में है।', '"aur" (and) block Faisle mein hai.')],
  {idea: 'if', check: {colours: true}, starter: program([set('look', list(LOOK)), set('touch', list(TOUCH)), count('i', 0, 9, 1, pu(), mangoAt(v('i')), set('c', 'green'), dot(24, v('c')))]),
    solution: program([set('look', list(LOOK)), set('touch', list(TOUCH)), count('i', 0, 9, 1, pu(), mangoAt(v('i')),
      ifElse(and(cmp(item(v('look'), v('i')), '>=', 5), cmp(item(v('touch'), v('i')), '>=', 6)), [set('c', 'gold')], [set('c', 'green')]), dot(24, v('c')))])});

const predictor = limit => program([set('humidity', list([40, 85, 70, 90, 30, 75, 95, 50, 65, 88])), set('rained', list([0, 1, 0, 1, 0, 1, 1, 0, 0, 1])), set('limit', limit), set('right', 0),
  count('i', 0, 9, 1, ifElse(cmp(item(v('humidity'), v('i')), '>', v('limit')), [set('guess', 1)], [set('guess', 0)]),
    ifElse(cmp(v('guess'), '==', item(v('rained'), v('i'))), [set('c', 'green'), change('right', 1)], [set('c', 'red')]), pu(), go(op(op(v('i'), '*', 50), '-', 225), 0), dot(30, v('c'))),
  print(join('Right guesses: ', v('right')))]);
act('rain-predictor', 12, T('Will it rain? Test your rule', 'बारिश होगी? अपना नियम जाँचो', 'Barish hogi? Apna rule check kariye'),
  T('Change limit until all 10 days turn green. The program prints how many guesses are right.', 'limit को तब तक बदलो जब तक सारे 10 दिन हरे न हो जाएँ। प्रोग्राम print करता है कि कितने अनुमान सही हैं।', 'Limit ko tab tak badliye jab tak saare 10 din hare na ho jayein. Program print karta hai ki kitne guess sahi hain.'),
  T('The rule guesses rain when the humidity is more than limit. A green dot means the guess matched what really happened; red means it was wrong. Counting the right guesses tells you how accurate the rule is: this is how people test an AI model.', 'नियम तब बारिश का अनुमान लगाता है जब नमी limit से ज़्यादा हो। हरा बिंदु मतलब अनुमान सच से मेल खाया, लाल मतलब गलत। सही अनुमान गिनने से पता चलता है कि नियम कितना सटीक है: AI मॉडल को ऐसे ही जाँचा जाता है।', 'Rule tab barish ka guess lagata hai jab humidity limit se zyada ho. Hara dot matlab guess sach se match hua, laal matlab galat. Sahi guess ginne se pata chalta hai ki rule kitna accurate hai: AI model ko aise hi check kiya jaata hai.'),
  [T('Look at the red days: their humidity is 70 and 65, and it did not rain.', 'लाल दिन देखो: उनकी नमी 70 और 65 है, और बारिश नहीं हुई।', 'Laal din dekhiye: unki humidity 70 aur 65 hai, aur barish nahi hui.'),
    T('Every rainy day has humidity 75 or more. Try limit = 72.', 'हर बारिश वाले दिन नमी 75 या ज़्यादा है। limit = 72 आज़माओ।', 'Har barish wale din humidity 75 ya zyada hai. Limit = 72 try kariye.')],
  {idea: 'if', check: {colours: true, numbers: true}, starter: predictor(50), solution: predictor(72)});

const EXAMPLES = ['mango', 'mango', 'mango', 'mango', 'mango', 'mango', 'banana', 'apple'];
const fairCount = adding => program([set('examples', list(EXAMPLES)), ...adding, set('mango', 0), set('banana', 0), set('apple', 0),
  forEach('f', v('examples'), ifChain([[cmp(v('f'), '==', 'mango'), [change('mango', 1)]], [cmp(v('f'), '==', 'banana'), [change('banana', 1)]]], [change('apple', 1)])),
  ...fruitBars(['mango', 'banana', 'apple'], ['orange', 'yellow', 'red'], 25), pu(), go(170, 100),
  ifElse(and(cmp(v('banana'), '==', v('mango')), cmp(v('apple'), '==', v('mango'))), [dot(50, 'green')], [dot(50, 'red')])], barDef());
act('fair-data', 12, T('Is the data fair?', 'क्या डेटा निष्पक्ष है?', 'Kya data fair hai?'),
  T('Add 5 bananas and 5 apples to the examples, so every fruit has 6 and the light turns green.', 'उदाहरणों में 5 केले और 5 सेब जोड़ो, ताकि हर फल के 6 हों और बत्ती हरी हो जाए।', 'Examples mein 5 kele aur 5 seb jodiye, taaki har phal ke 6 hon aur light hari ho jaye.'),
  T('A computer learns from examples. If it sees 6 mangoes but only 1 banana and 1 apple, it becomes good at mangoes and poor at the rest. That is called bias. Fair data has enough examples of every kind.', 'कंप्यूटर उदाहरणों से सीखता है। अगर वह 6 आम पर सिर्फ़ 1 केला और 1 सेब देखे, तो आम में अच्छा और बाकी में कमज़ोर बनता है। इसे पक्षपात (bias) कहते हैं। निष्पक्ष डेटा में हर तरह के काफ़ी उदाहरण होते हैं।', 'Computer examples se seekhta hai. Agar woh 6 aam par sirf 1 kela aur 1 seb dekhe, to aam mein achha aur baaki mein kamzor banta hai. Ise bias kehte hain. Fair data mein har tarah ke kaafi examples hote hain.'),
  [T('Use "repeat 5" with two "add … to the end of examples" blocks inside: one for banana, one for apple.', '"repeat 5" के अंदर दो "examples के अंत में … जोड़ो" ब्लॉक रखो: एक banana, एक apple।', '"repeat 5" ke andar do "… ko examples ke end mein jodo" blocks rakhiye: ek banana, ek apple.'),
    T('Put them before the counting starts.', 'इन्हें गिनती शुरू होने से पहले रखो।', 'Inhe ginti shuru hone se pehle rakhiye.')],
  {idea: 'loop', check: {colours: true}, starter: fairCount([]), solution: fairCount([repeat(5, append('examples', 'banana'), append('examples', 'apple'))])});

const YIELDS = [22, 25, 24, 30, 33, 31, 36];
const yieldAt = k => op(op(item(v('yields'), k), '*', 8), '-', 200);
act('harvest-trend', 12, T('Wheat harvest trend', 'गेहूँ की फ़सल का रुझान', 'Gehun ki fasal ka trend'),
  T('Draw each part of the line green when the harvest went up and red when it went down, and print how many years went up.', 'रेखा का हर हिस्सा हरा बनाओ जब फ़सल बढ़ी और लाल जब घटी, और print करो कि कितने साल फ़सल बढ़ी।', 'Line ka har hissa hara banaiye jab fasal badhi aur laal jab ghati, aur print kariye ki kitne saal fasal badhi.'),
  T('A line graph shows how data changes over time. Comparing each year with the year before, yields[k] > yields[k − 1], finds the pattern: mostly up, with a few dips.', 'रेखा ग्राफ़ दिखाता है कि डेटा समय के साथ कैसे बदलता है। हर साल की पिछले साल से तुलना, yields[k] > yields[k − 1], पैटर्न दिखाती है: ज़्यादातर बढ़त, कहीं-कहीं गिरावट।', 'Line graph dikhata hai ki data time ke saath kaise badalta hai. Har saal ko pichhle saal se compare karna, yields[k] > yields[k − 1], pattern dikhata hai: zyadatar badhat, kahin-kahin giravat.'),
  [T('Inside the loop, before "go to": if yields[k] > yields[k − 1], pen colour green and change ups by 1; else pen colour red.', 'लूप के अंदर, "जाओ" से पहले: अगर yields[k] > yields[k − 1] तो पेन हरा और ups को 1 से बदलो; वरना पेन लाल।', 'Loop ke andar, "jao" se pehle: agar yields[k] > yields[k − 1] to pen hara aur ups ko 1 se badliye; warna pen laal.'),
    T('Set ups to 0 at the start and print it after the loop.', 'शुरू में ups को 0 रखो और लूप के बाद उसे print करो।', 'Shuru mein ups ko 0 rakhiye aur loop ke baad use print kariye.')],
  {idea: 'if', check: {colours: true, numbers: true}, starter: program([set('yields', list(YIELDS)), ps(4), pu(), go(-210, yieldAt(0)), pd(), count('k', 1, 6, 1, go(op(op(v('k'), '*', 70), '-', 210), yieldAt(v('k'))))]),
    solution: program([set('yields', list(YIELDS)), set('ups', 0), ps(4), pu(), go(-210, yieldAt(0)), pd(),
      count('k', 1, 6, 1, ifElse(cmp(item(v('yields'), v('k')), '>', item(v('yields'), op(v('k'), '-', 1))), [pc('green'), change('ups', 1)], [pc('red')]), go(op(op(v('k'), '*', 70), '-', 210), yieldAt(v('k')))),
      print(join('Years with a bigger harvest: ', v('ups')))])});

const studyLine = (slope, start) => program([set('hours', list([1, 2, 3, 4, 5, 6, 7])), set('marks', list([35, 42, 50, 58, 66, 70, 80])), set('k', 0),
  forEach('h', v('hours'), pu(), go(op(op(v('h'), '*', 60), '-', 240), op(op(item(v('marks'), v('k')), '*', 4), '-', 200)), dot(14, 'blue'), change('k', 1)),
  set('slope', slope), set('start', start), pc('purple'), ps(3), pu(), go(-240, op(op(v('start'), '*', 4), '-', 200)), pd(),
  go(240, op(op(op(op(v('slope'), '*', 8), '+', v('start')), '*', 4), '-', 200)), print(join('Guess for 9 hours: ', op(op(v('slope'), '*', 9), '+', v('start'))))]);
act('study-line', 12, T('Predict marks with a line', 'रेखा से अंकों का अनुमान', 'Line se marks ka anumaan'),
  T('Set slope and start so the purple line runs through the dots. The program prints its guess for 9 hours.', 'slope और start ऐसे रखो कि बैंगनी रेखा बिंदुओं के बीच से जाए। प्रोग्राम 9 घंटे का अनुमान print करता है।', 'Slope aur start aise rakhiye ki baingani line dots ke beech se jaye. Program 9 ghante ka anumaan print karta hai.'),
  T('Each dot is a student: hours of study and marks. The line marks = slope × hours + start is a tiny prediction model. When it fits the dots well, it can guess the marks for hours nobody has tried yet.', 'हर बिंदु एक विद्यार्थी है: पढ़ाई के घंटे और अंक। रेखा marks = slope × hours + start एक छोटा अनुमान-मॉडल है। जब यह बिंदुओं पर ठीक बैठती है, तो उन घंटों के अंकों का अनुमान भी लगा सकती है जो अभी किसी ने नहीं आज़माए।', 'Har dot ek student hai: padhai ke ghante aur marks. Line marks = slope × hours + start ek chhota prediction model hai. Jab ye dots par theek baithti hai, to un ghanton ke marks ka anumaan bhi laga sakti hai jo abhi kisi ne try nahi kiye.'),
  [T('Each extra hour adds about 7 marks: try slope = 7.', 'हर एक घंटा लगभग 7 अंक जोड़ता है: slope = 7 आज़माओ।', 'Har ek ghanta lagbhag 7 marks jodta hai: slope = 7 try kariye.'),
    T('With 1 hour the marks are about 36, so start is about 36 − 7 = 29.', '1 घंटे पर अंक लगभग 36 हैं, तो start लगभग 36 − 7 = 29 है।', '1 ghante par marks lagbhag 36 hain, to start lagbhag 36 − 7 = 29 hai.')],
  {idea: 'variable', check: {colours: true}, starter: studyLine(2, 60), solution: studyLine(7, 29)});

const HEART = ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'];
const cell = () => [pu(), go(op(op(v('c'), '*', 30), '-', 120), op(90, '-', op(v('r'), '*', 30))), pd(), fill('red', square(30))];
act('pixel-heart', 12, T('A picture made of numbers', 'संख्याओं से बना चित्र', 'Numbers se bani picture'),
  T('Fill a square only where the row has a "1", to show the hidden picture.', 'सिर्फ़ वहीं खाना भरो जहाँ पंक्ति में "1" है, ताकि छिपा चित्र दिखे।', 'Sirf wahin khaana bhariye jahan row mein "1" hai, taaki chhupi picture dikhe.'),
  T('A camera keeps a picture as numbers, one for each tiny square (a pixel). Here 1 means coloured and 0 means empty. AI that "sees" photos starts from numbers like these.', 'कैमरा चित्र को संख्याओं के रूप में रखता है, हर छोटे खाने (पिक्सेल) के लिए एक संख्या। यहाँ 1 मतलब रंगीन और 0 मतलब खाली। फ़ोटो "देखने" वाला AI ऐसी ही संख्याओं से शुरू करता है।', 'Camera picture ko numbers ke roop mein rakhta hai, har chhote khaane (pixel) ke liye ek number. Yahan 1 matlab rangeen aur 0 matlab khaali. Photo "dekhne" wala AI aisi hi numbers se shuru karta hai.'),
  [T('rows[r][c] is the character in row r, column c.', 'rows[r][c] पंक्ति r, स्तंभ c का अक्षर है।', 'rows[r][c] row r, column c ka character hai.'),
    T('Put the square blocks inside: if rows[r][c] == "1".', 'खाने वाले ब्लॉक इसके अंदर रखो: अगर rows[r][c] == "1"।', 'Square wale blocks iske andar rakhiye: agar rows[r][c] == "1".')],
  {idea: 'nested', check: {colours: true}, starter: program([set('rows', list(HEART)), count('r', 0, 5, 1, count('c', 0, 7, 1, ...cell()))]),
    solution: program([set('rows', list(HEART)), count('r', 0, 5, 1, count('c', 0, 7, 1, ifElse(cmp(item(item(v('rows'), v('r')), v('c')), '==', '1'), cell())))])});

const nearest = search => program([set('cx', list([150, -150, 60])), set('cy', list([-100, 100, 150])), set('colours', list(['orange', 'blue', 'green'].map(colour))),
  set('sx', 100), set('sy', 50), set('best', 0), set('bestd', 1000000),
  count('i', 0, 2, 1, pu(), go(item(v('cx'), v('i')), item(v('cy'), v('i'))), dot(40, item(v('colours'), v('i'))), ...search),
  go(v('sx'), v('sy')), dot(20, 'black'), pd(), pc(item(v('colours'), v('best'))), ps(4), go(item(v('cx'), v('best')), item(v('cy'), v('best')))]);
const square2 = a => op(a, '**', 2);
act('nearest-club', 12, T('Which club? Find the nearest', 'कौन सा क्लब? सबसे पास वाला ढूँढो', 'Kaunsa club? Sabse paas wala dhoondhiye'),
  T("Find the club closest to the new student and draw the line to it in that club's colour.", 'नए विद्यार्थी के सबसे पास वाला क्लब ढूँढो और उस तक उसी क्लब के रंग में रेखा बनाओ।', 'Naye student ke sabse paas wala club dhoondhiye aur us tak usi club ke rang mein line banaiye.'),
  T('Each club is a point: x shows how much its members like sport, y how much they like puzzles. The new student joins the nearest club. Distance² = (x2 − x1)² + (y2 − y1)². Choosing by the nearest example is a real AI method called "nearest neighbour".', 'हर क्लब एक बिंदु है: x बताता है कि सदस्यों को खेल कितना पसंद है, y कि पहेलियाँ कितनी। नया विद्यार्थी सबसे पास वाले क्लब में जाता है। दूरी² = (x2 − x1)² + (y2 − y1)²। सबसे पास वाले उदाहरण से चुनना AI का एक असली तरीका है, जिसे "nearest neighbour" कहते हैं।', 'Har club ek point hai: x batata hai ki members ko khel kitna pasand hai, y ki puzzles kitni. Naya student sabse paas wale club mein jaata hai. Doori² = (x2 − x1)² + (y2 − y1)². Sabse paas wale example se chunna AI ka ek asli tareeka hai, jise "nearest neighbour" kehte hain.'),
  [T('Inside the loop: d = (cx[i] − sx)² + (cy[i] − sy)². If d < bestd, set best to i and bestd to d.', 'लूप के अंदर: d = (cx[i] − sx)² + (cy[i] − sy)²। अगर d < bestd, तो best को i और bestd को d रखो।', 'Loop ke andar: d = (cx[i] − sx)² + (cy[i] − sy)². Agar d < bestd, to best ko i aur bestd ko d rakhiye.'),
    T('The line at the end already goes to club "best".', 'आख़िर की रेखा पहले से क्लब "best" तक जाती है।', 'Aakhir ki line pehle se club "best" tak jaati hai.')],
  {idea: 'if', check: {colours: true}, starter: nearest([]),
    solution: nearest([set('d', op(square2(op(item(v('cx'), v('i')), '-', v('sx'))), '+', square2(op(item(v('cy'), v('i')), '-', v('sy'))))), ifElse(cmp(v('d'), '<', v('bestd')), [set('best', v('i')), set('bestd', v('d'))])])});

const READINGS = [31, 32, 999, 30, 33, -40, 34, 32];
const cleanData = keep => program([set('readings', list(READINGS)), set('good', list([])), forEach('t', v('readings'), ...keep),
  set('x', -210), forEach('t', v('good'), pu(), go(v('x'), op(op(v('t'), '*', 5), '-', 100)), dot(16, 'blue'), change('x', 60)),
  set('avg', op(listMath('sum', v('good')), '/', len(v('good')))), print(join('Average temperature: ', v('avg'))), ...avgLine(5, 100)]);
act('clean-sensor', 12, T('Clean the sensor data', 'सेंसर का डेटा साफ़ करो', 'Sensor ka data saaf kariye'),
  T('Keep only readings from 0 to 50 in the list good, then plot them and print their average.', 'सूची good में सिर्फ़ 0 से 50 तक की रीडिंग रखो, फिर उन्हें बिंदुओं से दिखाओ और उनका औसत print करो।', 'List good mein sirf 0 se 50 tak ki readings rakhiye, phir unhe dots se dikhaiye aur unka average print kariye.'),
  T('Our school weather station sent 999 and -40 by mistake: a loose wire. Wrong readings spoil the average, and any AI that learns from them. Checking data before using it is called cleaning the data.', 'हमारे स्कूल के मौसम-स्टेशन ने गलती से 999 और -40 भेज दिए: एक ढीला तार। गलत रीडिंग औसत को बिगाड़ देती हैं, और उनसे सीखने वाले किसी भी AI को भी। इस्तेमाल से पहले डेटा जाँचने को डेटा साफ़ करना कहते हैं।', 'Hamare school ke weather station ne galti se 999 aur -40 bhej diye: ek dheela taar. Galat readings average ko bigaad deti hain, aur unse seekhne wale kisi bhi AI ko bhi. Use karne se pehle data check karne ko data saaf karna kehte hain.'),
  [T('In the first loop, add t to good only if t ≥ 0 and t ≤ 50.', 'पहले लूप में t को good में तभी जोड़ो जब t ≥ 0 और t ≤ 50 हो।', 'Pehle loop mein t ko good mein tabhi jodiye jab t ≥ 0 aur t ≤ 50 ho.')],
  {idea: 'if', check: {colours: true, numbers: true}, starter: cleanData([append('good', v('t'))]),
    solution: cleanData([ifElse(and(cmp(v('t'), '>=', 0), cmp(v('t'), '<=', 50)), [append('good', v('t'))])])});

export const ACTIVITIES = A.map((activity, index) => ({...activity, number: index + 1}));
export const activityById = id => ACTIVITIES.find(activity => activity.id === id);
export const FREE_PLAY = {id: 'sandbox', level: 0, number: 0, title: T('Free play', 'खुला खेल', 'Khula khel'), goal: T('Build anything. There is no check here.', 'कुछ भी बनाओ। यहाँ कोई जाँच नहीं है।', 'Kuch bhi banaiye. Yahan koi check nahi hai.'), explain: T('Use any blocks or switch to text and write Python yourself.', 'कोई भी ब्लॉक लगाओ या टेक्स्ट में जाकर ख़ुद Python लिखो।', 'Koi bhi block lagaiye ya text mein jaakar khud Python likhiye.'), hints: [], check: null, starter: program([repeat(4, fd(100), lt(90))]), solution: null};
export const text = (value, locale) => value ? (value[locale] || value.en) : '';

// CBSE Computational Thinking & AI map (Build 13, DUET Sopaan): [classes, strands, minutes] for every activity.
// Strands: abs = Abstract Thinking, pat = Pattern Recognition, dec = Decomposition, alg = Algorithmic Thinking (CBSE's
// names). tools/ctai of duet-lms-source merges every app's tags into the one map the LMS serves.
export const CT_TAGS = {
  line: ['4-6', 'alg', 20], corner: ['4-6', 'alg', 20], square: ['4-6', 'alg', 20], rectangle: ['4-6', 'alg', 20],
  triangle: ['4-6', 'alg', 20], stairs: ['4-6', 'alg', 20], plus: ['4-6', 'alg', 20], dashes: ['4-6', 'alg', 20],
  'square-loop': ['5-7', 'pat alg', 25], pentagon: ['5-7', 'pat alg', 25], hexagon: ['5-7', 'pat alg', 25], octagon: ['5-7', 'pat alg', 25],
  'dash-loop': ['5-7', 'pat alg', 25], star: ['5-7', 'pat alg', 25], 'gold-star': ['5-7', 'pat alg', 25], mountains: ['5-7', 'pat alg', 25],
  circle: ['5-7', 'abs alg', 25], bullseye: ['5-7', 'abs alg', 25], rings: ['5-7', 'abs alg', 25], smile: ['5-7', 'abs alg', 25],
  umbrella: ['5-7', 'abs alg', 25], sun: ['5-7', 'abs alg', 25], 'spin-squares': ['6-8', 'pat alg', 30], 'circle-flower': ['6-8', 'pat alg', 30],
  petal: ['6-8', 'pat alg', 30], flower: ['6-8', 'pat alg', 30], 'triangle-wheel': ['6-8', 'pat alg', 30], chakra: ['6-8', 'pat alg', 30],
  pinwheel: ['6-8', 'pat alg', 30], 'square-spiral': ['6-8', 'abs pat', 30], 'count-spiral': ['6-8', 'abs pat', 30], 'any-polygon': ['6-8', 'abs pat', 30],
  'growing-squares': ['6-8', 'abs pat', 30], 'polygon-family': ['6-8', 'abs pat', 30], rainbow: ['6-8', 'abs pat', 30], 'colour-spiral': ['6-8', 'abs pat', 30],
  'dot-grid': ['5-8', 'pat dec', 30], 'rangoli-flower': ['5-8', 'pat dec', 30], diya: ['5-8', 'pat dec', 30], kite: ['5-8', 'pat dec', 30],
  tiranga: ['5-8', 'pat dec', 30], kolam: ['5-8', 'pat dec', 30], house: ['5-7', 'dec abs', 30], tree: ['5-7', 'dec abs', 30],
  boat: ['5-7', 'dec abs', 30], night: ['5-7', 'dec abs', 30], 'letters-lt': ['6-8', 'dec alg', 25], 'letters-hi': ['6-8', 'dec alg', 25],
  'write-name': ['6-8', 'dec', 25], 'ask-name': ['6-8', 'alg', 25], 'fn-square': ['7-8', 'abs dec', 30], 'fn-size': ['7-8', 'abs dec', 30],
  'fn-polygon': ['7-8', 'abs dec', 30], 'fn-flower': ['7-8', 'abs dec', 30], 'fn-stars': ['7-8', 'abs dec', 30], confetti: ['7-8', 'alg', 30],
  'random-walk': ['7-8', 'alg', 30], stripes: ['7-8', 'alg pat', 30], 'random-stars': ['7-8', 'alg', 30], chessboard: ['7-8', 'alg pat', 30],
  honeycomb: ['7-8', 'dec pat', 40], clock: ['7-8', 'dec pat', 40], snowflake: ['7-8', 'dec pat', 40], free: ['5-8', 'dec abs', 30],
  // Build 21 – Level 12 "Data and AI" (CBSE AI units: ai6-1 AI around us, ai6-2 data basics, ai6-3 patterns and
  // decisions, ai7-1 how AI predicts, ai7-3 charts, ai7-4 fair AI, ai8-1 project steps, ai8-2 AI tools, ai8-3 fair data)
  'rain-chart': ['6-7', 'ai6-2 ai7-3', 30], 'top-seller': ['6-8', 'ai6-3 ai7-3', 30], 'sleep-survey': ['6-7', 'ai6-2 ai7-3', 35],
  'fruit-votes': ['6-7', 'ai6-2 ai6-3', 30], 'day-pie': ['7-8', 'ai7-3', 35], 'mango-sorter': ['6-8', 'ai6-3 ai7-1', 35],
  'rain-predictor': ['7-8', 'ai7-1 ai8-1', 35], 'fair-data': ['7-8', 'ai7-4 ai8-3', 35], 'harvest-trend': ['7-8', 'ai6-3 ai7-3', 35],
  'study-line': ['8', 'ai7-1 ai7-3', 35], 'pixel-heart': ['6-7', 'ai6-1 ai7-1', 30], 'nearest-club': ['8', 'ai7-1 ai8-2', 40],
  'clean-sensor': ['8', 'ai6-2 ai8-3', 35]
};

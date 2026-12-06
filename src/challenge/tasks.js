// DUET STEM Challenge (Build 9): the DUETBlox tasks of season 1 and the practice set, solved in Python Blocks (blocks
// with live Python, or Python text) and checked automatically. Our own tasks and words.
//   kind 'draw'  the turtle picture is compared with the target (the same picture check as Python Blocks: any order of
//                drawing, any position; mirror images where flips is on), plus the key idea in the code;
//                'inputs' tasks draw from typed answers: every hidden case gets its own target picture
//   kind 'io'    the program reads answers (input()) and prints: hidden cases, a fresh set at every check and at the
//                organiser's re-verify (a seed), so a program that only prints remembered answers fails
// Each task: id, band (J = Class 3-5, M = 6-8, S = 9-12), practice, v (checker version), pts, bonus, mins,
// title / story / goal / hints (English, Hindi, Hinglish), mode ('blocks' | 'text'), starter (blocks) or text.
// No solution programs here: targets are drawn by the small pen below, answers by plain JavaScript.
import {program, fd, lt, rt, repeat, set, ask, print, v} from '../pyblocks/dsl.js';

const T = (en, hi, hg) => ({en, hi, hg});
export {T as t3};

/* ---------------------------------------------------------------- a pen for target pictures (like turtle.py) */
export function pen() {
  let x = 0, y = 0, h = 0, down = true, c = '#000000', w = 1;
  const items = [];
  const P = {
    fd(d) {const r = h * Math.PI / 180, nx = x + d * Math.cos(r), ny = y + d * Math.sin(r); if (down) items.push({k: 'line', x1: x, y1: y, x2: nx, y2: ny, c, w}); x = nx; y = ny; return P;},
    lt(a) {h = ((h + a) % 360 + 360) % 360; return P;},
    rt(a) {return P.lt(-a);},
    pu() {down = false; return P;},
    pd() {down = true; return P;},
    go(nx, ny) {if (down) items.push({k: 'line', x1: x, y1: y, x2: nx, y2: ny, c, w}); x = nx; y = ny; return P;},
    seth(a) {h = a; return P;},
    colour(cc) {c = cc; return P;},
    width(ww) {w = ww; return P;},
    times(n, fn) {for (let i = 0; i < n; i++) fn(P, i); return P;},
    items
  };
  return P;
}

/* ---------------------------------------------------------------- comparing printed answers */
const lines = out => String(out).replace(/\r/g, '').split('\n').map(line => line.trim()).filter(Boolean);
const numbers = out => (String(out).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
/** the last printed line has this word (and not the other one) */
const lastWord = (want, not = []) => out => {
  const last = (lines(out).pop() || '').toLowerCase();
  const ok = last.includes(want.toLowerCase()) && !not.some(word => last.includes(word.toLowerCase()));
  return {ok, got: lines(out).pop() || ''};
};
/** the printed numbers end with these numbers */
const endsWithNumbers = want => out => {
  const got = numbers(out);
  const tail = got.slice(-want.length);
  return {ok: tail.length === want.length && tail.every((n, i) => Math.abs(n - want[i]) < 1e-6), got: lines(out).slice(-3).join(' / ')};
};

const pick = (R, list) => list[Math.floor(R() * list.length) % list.length];
const int = (R, a, b) => a + Math.floor(R() * (b - a + 1));

/* ---------------------------------------------------------------- the tasks */
export const BLOX_TASKS = [
  // ============================== Junior (Class 3-5): picture tasks with blocks
  {id: 'j-blox-kite', band: 'J', practice: true, v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', idea: 'loop', check: {flips: true},
    title: T('Kite for Makar Sankranti', 'मकर संक्रांति की पतंग', 'Makar Sankranti ki patang'),
    story: T('On Makar Sankranti the sky is full of kites. Draw a kite: a square standing on its corner.', 'मकर संक्रांति पर आसमान पतंगों से भर जाता है। पतंग बनाओ: कोने पर खड़ा एक वर्ग।', 'Makar Sankranti par aasmaan patangon se bhar jaata hai. Patang banaiye: kone par khada ek square.'),
    goal: T('Turn 45°, then draw a square with sides of 100 using a repeat block.', '45° मुड़ो, फिर "दोहराओ" ब्लॉक से 100 भुजा वाला वर्ग बनाओ।', '45° mudiye, phir repeat block se 100 bhuja wala square banaiye.'),
    hints: [T('A square: repeat 4 times: move 100, turn left 90.', 'वर्ग: 4 बार दोहराओ: 100 चलो, 90 बाएँ मुड़ो।', 'Square: 4 baar dohraiye: 100 chalo, 90 left mudo.'), T('Put the 45° turn before the repeat block.', '45° वाला मोड़ "दोहराओ" से पहले रखो।', '45° wala mod repeat se pehle rakhiye.')],
    starter: program([lt(45)]), target: () => pen().lt(45).times(4, P => P.fd(100).lt(90)).items},

  {id: 'j-blox-house', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', check: {flips: true},
    title: T('A house for everyone', 'सबके लिए घर', 'Sabke liye ghar'),
    story: T('Every family needs a safe home (SDG 11). Draw a house: a square with a triangle roof.', 'हर परिवार को सुरक्षित घर चाहिए (SDG 11)। घर बनाओ: वर्ग और ऊपर त्रिभुज की छत।', 'Har parivaar ko surakshit ghar chahiye (SDG 11). Ghar banaiye: square aur upar triangle ki chhat.'),
    goal: T('A square with sides of 100, and on its top side a triangle with sides of 100.', '100 भुजा वाला वर्ग, और उसकी ऊपरी भुजा पर 100 भुजा वाला त्रिभुज।', '100 bhuja wala square, aur uski upar wali bhuja par 100 bhuja wala triangle.'),
    hints: [T('Draw the square first. The turtle ends where it started.', 'पहले वर्ग बनाओ। कछुआ वहीं लौट आता है जहाँ से चला था।', 'Pehle square banaiye. Kachhua wahin laut aata hai jahan se chala tha.'), T('For the roof: go up 100, turn right 30, then 100 and turn right 120, then 100.', 'छत के लिए: 100 ऊपर जाओ, 30 दाएँ मुड़ो, फिर 100 चलो, 120 दाएँ मुड़ो, फिर 100।', 'Chhat ke liye: 100 upar jaiye, 30 right mudiye, phir 100 chaliye, 120 right mudiye, phir 100.')],
    starter: program([fd(100), lt(90)]), target: () => pen().times(4, P => P.fd(100).lt(90)).lt(90).fd(100).rt(30).fd(100).rt(120).fd(100).items},

  {id: 'j-blox-star', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', idea: 'loop', check: {flips: true},
    title: T('Diwali star', 'दिवाली का तारा', 'Diwali ka taara'),
    story: T('Hang a star lantern for Diwali. A five-pointed star is drawn without lifting the pen.', 'दिवाली के लिए तारे वाली कंदील टाँगो। पाँच कोनों वाला तारा पेन उठाए बिना बनता है।', 'Diwali ke liye taare wali kandeel taangiye. Paanch konon wala taara pen uthaye bina banta hai.'),
    goal: T('Draw a five-pointed star with lines of 150, using a repeat block.', '"दोहराओ" ब्लॉक से 150 लंबी रेखाओं वाला पाँच कोनों का तारा बनाओ।', 'Repeat block se 150 lambi lines wala paanch konon ka taara banaiye.'),
    hints: [T('Repeat 5 times: move 150, turn right.', '5 बार दोहराओ: 150 चलो, दाएँ मुड़ो।', '5 baar dohraiye: 150 chaliye, right mudiye.'), T('The turn is 144°: two full turns (720°) shared by 5 points.', 'मोड़ 144° है: दो पूरे चक्कर (720°) बाँटो 5 कोनों में।', 'Mod 144° hai: do poore chakkar (720°) baanto 5 konon mein.')],
    starter: program([repeat(5, fd(150))]), target: () => pen().times(5, P => P.fd(150).rt(144)).items},

  {id: 'j-blox-stairs', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', idea: 'loop', check: {flips: true},
    title: T('Steps to the school', 'स्कूल की सीढ़ियाँ', 'School ki seedhiyan'),
    story: T('A ramp is best for wheelchairs, but these stairs need a drawing first. Draw 4 steps going up.', 'व्हीलचेयर के लिए रैंप सबसे अच्छा है, पर इन सीढ़ियों का पहले चित्र चाहिए। ऊपर जाती 4 सीढ़ियाँ बनाओ।', 'Wheelchair ke liye ramp sabse achchha hai, par in seedhiyon ka pehle chitra chahiye. Upar jaati 4 seedhiyan banaiye.'),
    goal: T('4 steps: each step goes up 30 and then right 30.', '4 सीढ़ियाँ: हर सीढ़ी 30 ऊपर और फिर 30 दाएँ।', '4 seedhiyan: har seedhi 30 upar aur phir 30 right.'),
    hints: [T('Start by turning left 90 so the turtle faces up.', 'पहले 90 बाएँ मुड़ो ताकि कछुआ ऊपर की ओर देखे।', 'Pehle 90 left mudiye taaki kachhua upar ki or dekhe.'), T('Inside repeat 4: move 30, turn right 90, move 30, turn left 90.', '4 बार दोहराओ के अंदर: 30 चलो, 90 दाएँ, 30 चलो, 90 बाएँ।', 'Repeat 4 ke andar: 30 chalo, 90 right, 30 chalo, 90 left.')],
    starter: program([lt(90)]), target: () => pen().lt(90).times(4, P => P.fd(30).rt(90).fd(30).lt(90)).items},

  {id: 'j-blox-solar', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', check: {flips: true},
    title: T('Solar panel on the roof', 'छत पर सोलर पैनल', 'Chhat par solar panel'),
    story: T('Our school puts solar panels on its roof (SDG 7: clean energy). Draw one panel with 6 cells.', 'हमारा स्कूल छत पर सोलर पैनल लगाता है (SDG 7: स्वच्छ ऊर्जा)। 6 सेलों वाला एक पैनल बनाओ।', 'Hamara school chhat par solar panel lagata hai (SDG 7: swachh urja). 6 cells wala ek panel banaiye.'),
    goal: T('A rectangle 120 wide and 80 tall, cut into 3 × 2 cells of 40 × 40.', '120 चौड़ा और 80 ऊँचा आयत, 40 × 40 के 3 × 2 सेलों में बँटा।', '120 chauda aur 80 ooncha rectangle, 40 × 40 ke 3 × 2 cells mein bata.'),
    hints: [T('Draw 6 small squares of 40 side by side in two rows.', 'दो पंक्तियों में 40 के 6 छोटे वर्ग पास-पास बनाओ।', 'Do rows mein 40 ke 6 chhote square paas-paas banaiye.'), T('Pen up, go to the next cell\'s corner, pen down.', 'पेन उठाओ, अगले सेल के कोने पर जाओ, पेन नीचे।', 'Pen uthaiye, agle cell ke kone par jaiye, pen neeche.')],
    starter: program([fd(120), lt(90), fd(80), lt(90), fd(120), lt(90), fd(80), lt(90)]),
    target: () => {const P = pen(); P.times(2, Q => Q.fd(120).lt(90).fd(80).lt(90)); P.pu().go(40, 0).pd().go(40, 80).pu().go(80, 0).pd().go(80, 80).pu().go(0, 40).pd().go(120, 40); return P.items;}},

  {id: 'j-blox-flower', band: 'J', v: 1, pts: 100, bonus: 20, mins: 20, kind: 'draw', mode: 'blocks', idea: 'nested', check: {flips: true},
    title: T('Rangoli flower', 'रंगोली का फूल', 'Rangoli ka phool'),
    story: T('Make a rangoli for the school gate: 8 squares turned a little each time make a flower.', 'स्कूल के गेट के लिए रंगोली बनाओ: हर बार थोड़ा घूमे 8 वर्ग मिलकर फूल बनाते हैं।', 'School ke gate ke liye rangoli banaiye: har baar thoda ghoome 8 square milkar phool banate hain.'),
    goal: T('8 squares with sides of 60; turn left 45 after each square. Use a repeat inside a repeat.', '60 भुजा वाले 8 वर्ग; हर वर्ग के बाद 45 बाएँ मुड़ो। "दोहराओ" के अंदर "दोहराओ" लगाओ।', '60 bhuja wale 8 square; har square ke baad 45 left mudiye. Repeat ke andar repeat lagaiye.'),
    hints: [T('One square: repeat 4: move 60, turn left 90.', 'एक वर्ग: 4 बार: 60 चलो, 90 बाएँ।', 'Ek square: 4 baar: 60 chalo, 90 left.'), T('Put that inside repeat 8, and add turn left 45 after it.', 'उसे 8 बार वाले दोहराओ में रखो, और उसके बाद 45 बाएँ जोड़ो।', 'Use 8 baar wale repeat mein rakhiye, aur uske baad 45 left jodiye.')],
    starter: program([repeat(4, fd(60), lt(90))]), target: () => pen().times(8, P => P.times(4, Q => Q.fd(60).lt(90)).lt(45)).items},

  // ============================== Middle (Class 6-8)
  {id: 'm-blox-hexagon', band: 'M', practice: true, v: 1, pts: 100, bonus: 20, mins: 25, kind: 'draw', mode: 'blocks', idea: 'loop', check: {flips: true},
    title: T('Honeycomb cell', 'मधुमक्खी के छत्ते का खाना', 'Madhumakkhi ke chhatte ka khaana'),
    story: T('Bees build hexagons because they hold the most honey with the least wax. Draw one cell.', 'मधुमक्खियाँ षट्भुज बनाती हैं क्योंकि उनमें कम मोम से सबसे ज़्यादा शहद आता है। एक खाना बनाओ।', 'Madhumakkhiyan hexagon banati hain kyunki unmein kam mom se sabse zyada shahad aata hai. Ek khaana banaiye.'),
    goal: T('A hexagon with sides of 80, using a loop.', 'लूप से 80 भुजा वाला षट्भुज।', 'Loop se 80 bhuja wala hexagon.'),
    hints: [T('A hexagon has 6 sides; the turtle turns 360 ÷ 6 at each corner.', 'षट्भुज की 6 भुजाएँ हैं; हर कोने पर कछुआ 360 ÷ 6 मुड़ता है।', 'Hexagon ki 6 bhujayein hain; har kone par kachhua 360 ÷ 6 mudta hai.')],
    starter: program([fd(80), lt(60)]), target: () => pen().times(6, P => P.fd(80).lt(60)).items},

  {id: 'm-blox-polygon', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, kind: 'draw', mode: 'blocks', idea: 'input', check: {flips: true}, ideaPts: 10,
    title: T('Any-shape machine', 'कोई भी आकार बनाने वाली मशीन', 'Koi bhi aakaar banane wali machine'),
    story: T('The art teacher wants a program that draws any regular shape: a triangle, a pentagon, an octagon…', 'कला शिक्षक को ऐसा प्रोग्राम चाहिए जो कोई भी सम आकार बनाए: त्रिभुज, पंचभुज, अष्टभुज…', 'Art teacher ko aisa program chahiye jo koi bhi regular shape banaye: triangle, pentagon, octagon…'),
    goal: T('Ask "How many sides?" and draw a regular shape with that many sides of 80.', '"कितनी भुजाएँ?" पूछो और उतनी 80 लंबी भुजाओं वाला सम आकार बनाओ।', '"Kitni bhujayein?" poochhiye aur utni 80 lambi bhujaon wala regular shape banaiye.'),
    hints: [T('Keep the answer in a variable: sides = ask "How many sides?" (as a number).', 'जवाब एक वेरिएबल में रखो: sides = "कितनी भुजाएँ?" पूछो (संख्या)।', 'Jawab ek variable mein rakhiye: sides = "How many sides?" poochho (number).'), T('Repeat sides times: move 80, turn 360 / sides.', 'sides बार दोहराओ: 80 चलो, 360 / sides मुड़ो।', 'sides baar dohraiye: 80 chalo, 360 / sides mudo.')],
    starter: program([set('sides', ask('How many sides?', true))]),
    inputs: R => [3, pick(R, [4, 5, 6]), pick(R, [7, 8, 9, 10])].map(n => ({input: `${n}\n`, n})),
    target: c => pen().times(c.n, P => P.fd(80).lt(360 / c.n)).items},

  {id: 'm-blox-table', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, kind: 'io', mode: 'blocks',
    title: T('Times-table helper', 'पहाड़ा सहायक', 'Pahada sahayak'),
    story: T('Your little brother is learning tables. Write a program that prints any table.', 'आपका छोटा भाई पहाड़े सीख रहा है। ऐसा प्रोग्राम लिखो जो कोई भी पहाड़ा छापे।', 'Aapka chhota bhai pahade seekh raha hai. Aisa program likhiye jo koi bhi pahada chhape.'),
    goal: T('Ask for a number n and print 10 lines: "n x 1 = n" up to "n x 10 = …".', 'एक संख्या n पूछो और 10 लाइनें छापो: "n x 1 = n" से "n x 10 = …" तक।', 'Ek number n poochhiye aur 10 lines chhapiye: "n x 1 = n" se "n x 10 = …" tak.'),
    hints: [T('Use a "count with i from 1 to 10" loop.', '"i को 1 से 10 तक गिनो" लूप लगाओ।', '"count with i from 1 to 10" loop lagaiye.'), T('print(n, "x", i, "=", n * i)', 'print(n, "x", i, "=", n * i)', 'print(n, "x", i, "=", n * i)')],
    starter: program([set('n', ask('Which table?', true))]),
    cases: R => [int(R, 2, 9), int(R, 11, 19), int(R, 21, 99), 1].map(n => ({input: `${n}\n`, show: String(n), n})),
    judge: (out, c) => {
      const rows = lines(out).map(numbers).filter(nums => nums.length >= 3);
      const want = Array.from({length: 10}, (_, i) => [c.n, i + 1, c.n * (i + 1)]);
      const last10 = rows.slice(-10);
      const ok = last10.length === 10 && last10.every((nums, i) => {const t = nums.slice(-3); return t[0] === want[i][0] && t[1] === want[i][1] && t[2] === want[i][2];});
      return {ok, got: lines(out).slice(-2).join(' / '), want: `${c.n} x 1 = ${c.n} … ${c.n} x 10 = ${c.n * 10}`};
    }},

  {id: 'm-blox-bars', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, kind: 'draw', mode: 'blocks', idea: 'loop', ideaPts: 10, check: {position: false},
    title: T('Rainfall bar chart', 'वर्षा का बार चार्ट', 'Baarish ka bar chart'),
    story: T('The school weather club measured the rain for 4 weeks of the monsoon. Turn the numbers into a bar chart.', 'स्कूल के मौसम क्लब ने मानसून के 4 हफ़्तों की बारिश नापी। संख्याओं को बार चार्ट में बदलो।', 'School ke mausam club ne monsoon ke 4 hafton ki baarish naapi. Numbers ko bar chart mein badliye.'),
    goal: T('Ask for 4 rainfall numbers (cm). Draw 4 bars side by side: width 30, height = rain × 4, a gap of 10 between bars.', '4 बारिश की संख्याएँ (cm) पूछो। 4 बार पास-पास बनाओ: चौड़ाई 30, ऊँचाई = बारिश × 4, बारों के बीच 10 की जगह।', '4 baarish ke numbers (cm) poochhiye. 4 bars paas-paas banaiye: chaudai 30, oonchai = baarish × 4, bars ke beech 10 ki jagah.'),
    hints: [T('One bar: turn left 90, move h, turn right 90, move 30, turn right 90, move h, turn left 90.', 'एक बार: 90 बाएँ, h चलो, 90 दाएँ, 30 चलो, 90 दाएँ, h चलो, 90 बाएँ।', 'Ek bar: 90 left, h chalo, 90 right, 30 chalo, 90 right, h chalo, 90 left.'), T('Then pen up, move 10, pen down for the next bar.', 'फिर पेन उठाओ, 10 चलो, अगले बार के लिए पेन नीचे।', 'Phir pen uthaiye, 10 chaliye, agle bar ke liye pen neeche.')],
    starter: program([repeat(4, set('rain', ask('Rain this week (cm)?', true)))]),
    inputs: R => [0, 1].map(() => {const vals = [int(R, 5, 30), int(R, 5, 30), int(R, 5, 30), int(R, 5, 30)]; return {input: vals.join('\n') + '\n', vals, show: vals.join(', ')};}),
    target: c => {const P = pen(); c.vals.forEach(r => {const h = r * 4; P.lt(90).fd(h).rt(90).fd(30).rt(90).fd(h).lt(90).pu().fd(10).pd();}); return P.items;}},

  {id: 'm-blox-evenodd', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, kind: 'io', mode: 'blocks',
    title: T('Fair turns for the tiffin', 'टिफ़िन बाँटने की बारी', 'Tiffin baantne ki baari'),
    story: T('On even dates the girls\' row shares the tiffin first, on odd dates the boys\' row. Let the computer decide.', 'सम तारीख़ को लड़कियों की पंक्ति पहले टिफ़िन बाँटती है, विषम को लड़कों की। कंप्यूटर से तय कराओ।', 'Even date ko girls ki row pehle tiffin baant-ti hai, odd ko boys ki. Computer se tay karaiye.'),
    goal: T('Ask for a whole number and print "Even" or "Odd".', 'एक पूर्ण संख्या पूछो और "Even" या "Odd" छापो।', 'Ek poorna sankhya poochhiye aur "Even" ya "Odd" chhapiye.'),
    hints: [T('n % 2 is the remainder after dividing by 2.', 'n % 2, 2 से भाग देने पर शेषफल है।', 'n % 2, 2 se bhaag dene par shesh-phal hai.'), T('Use an if / else block.', '"अगर / वरना" ब्लॉक लगाओ।', 'if / else block lagaiye.')],
    starter: program([set('n', ask('Number?', true))]),
    cases: R => [int(R, 1, 50) * 2, int(R, 1, 50) * 2 + 1, 0, pick(R, [77, 101, 333, 999])].map(n => ({input: `${n}\n`, show: String(n), n})),
    judge: (out, c) => ({...lastWord(c.n % 2 === 0 ? 'even' : 'odd', [c.n % 2 === 0 ? 'odd' : 'even'])(out), want: c.n % 2 === 0 ? 'Even' : 'Odd'})},

  {id: 'm-blox-water', band: 'M', v: 1, pts: 100, bonus: 20, mins: 25, kind: 'io', mode: 'blocks',
    title: T('Water saved', 'बचाया हुआ पानी', 'Bachaya hua paani'),
    story: T('Closing the tap while brushing saves water every day (SDG 6). How much in a term?', 'ब्रश करते समय नल बंद करने से रोज़ पानी बचता है (SDG 6)। एक टर्म में कितना?', 'Brush karte samay nal band karne se roz paani bachta hai (SDG 6). Ek term mein kitna?'),
    goal: T('Ask for litres saved per day and the number of days. Print the total. If it is 1000 or more, also print "Tank full!".', 'रोज़ बचे लीटर और दिनों की संख्या पूछो। कुल छापो। अगर 1000 या ज़्यादा हो, तो "Tank full!" भी छापो।', 'Roz bache litre aur dinon ki sankhya poochhiye. Total chhapiye. Agar 1000 ya zyada ho, to "Tank full!" bhi chhapiye.'),
    hints: [T('total = litres * days', 'total = litres * days', 'total = litres * days'), T('Print the total first, then the tank message.', 'पहले कुल छापो, फिर टंकी वाला संदेश।', 'Pehle total chhapiye, phir tanki wala sandesh.')],
    starter: program([set('litres', ask('Litres saved a day?', true)), set('days', ask('How many days?', true))]),
    cases: R => [[int(R, 2, 9), int(R, 10, 60)], [int(R, 10, 20), int(R, 60, 120)], [10, 100], [int(R, 1, 5), int(R, 2, 9)]].map(([l, d]) => ({input: `${l}\n${d}\n`, show: `${l}, ${d}`, l, d})),
    judge: (out, c) => {
      const total = c.l * c.d, full = total >= 1000, text = lines(out).join('\n').toLowerCase();
      const nums = numbers(out); const hasTotal = nums.includes(total);
      const ok = hasTotal && full === /tank\s*full/.test(text);
      return {ok, got: lines(out).slice(-2).join(' / '), want: full ? `${total} · Tank full!` : String(total)};
    }},

  // ============================== Senior (Class 9-12): Python text with hidden tests
  {id: 's-blox-digits', band: 'S', practice: true, v: 1, pts: 100, bonus: 20, mins: 30, kind: 'io', mode: 'text',
    title: T('Digit sum check', 'अंकों का योग', 'Digits ka jod'),
    story: T('Shopkeepers once checked long bills by adding the digits. Write the digit-sum checker.', 'दुकानदार पहले लंबे बिल अंकों को जोड़कर जाँचते थे। अंकों का योग निकालने वाला प्रोग्राम लिखो।', 'Dukaandaar pehle lambe bill digits jod kar jaanchte the. Digits ka jod nikalne wala program likhiye.'),
    goal: T('Read a whole number (0 or more) and print the sum of its digits.', 'एक पूर्ण संख्या (0 या ज़्यादा) पढ़ो और उसके अंकों का योग छापो।', 'Ek poorna sankhya (0 ya zyada) padhiye aur uske digits ka jod chhapiye.'),
    hints: [T('n % 10 is the last digit; n // 10 drops it.', 'n % 10 आख़िरी अंक है; n // 10 उसे हटा देता है।', 'n % 10 aakhri digit hai; n // 10 use hata deta hai.'), T('Or loop over the characters of input().', 'या input() के अक्षरों पर लूप चलाओ।', 'Ya input() ke characters par loop chalaiye.')],
    text: 'n = int(input())\n# add the digits of n\n',
    cases: R => [int(R, 10, 99), int(R, 1000, 99999), 0, int(R, 100000, 9999999)].map(n => ({input: `${n}\n`, show: String(n), n})),
    judge: (out, c) => ({...endsWithNumbers([String(c.n).split('').reduce((s, d) => s + Number(d), 0)])(out), want: String(String(c.n).split('').reduce((s, d) => s + Number(d), 0))})},

  {id: 's-blox-bill', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, kind: 'io', mode: 'text',
    title: T('Electricity bill', 'बिजली का बिल', 'Bijli ka bill'),
    story: T('Slab rates reward saving power: the first units are cheap, extra units cost more.', 'स्लैब दरें बिजली बचाने का इनाम देती हैं: पहली इकाइयाँ सस्ती, ज़्यादा इकाइयाँ महँगी।', 'Slab rates bijli bachane ka inaam deti hain: pehli units sasti, zyada units mehngi.'),
    goal: T('Read the units used. Units 1-100 cost ₹3 each, 101-200 cost ₹5 each, above 200 cost ₹7 each. Print the bill in rupees.', 'इस्तेमाल हुई इकाइयाँ पढ़ो। 1-100 इकाई ₹3 प्रति, 101-200 ₹5 प्रति, 200 से ऊपर ₹7 प्रति। बिल रुपयों में छापो।', 'Use hui units padhiye. 1-100 unit ₹3 each, 101-200 ₹5 each, 200 se upar ₹7 each. Bill rupees mein chhapiye.'),
    hints: [T('250 units = 100 × 3 + 100 × 5 + 50 × 7 = 1150.', '250 इकाई = 100 × 3 + 100 × 5 + 50 × 7 = 1150।', '250 unit = 100 × 3 + 100 × 5 + 50 × 7 = 1150.'), T('Check the edges: 100 and 200 units.', 'किनारे जाँचो: 100 और 200 इकाई।', 'Kinaare jaanchiye: 100 aur 200 unit.')],
    text: 'units = int(input())\n# work out the bill\n',
    cases: R => [int(R, 1, 99), 100, int(R, 101, 199), 200, int(R, 201, 900)].map(u => ({input: `${u}\n`, show: String(u), u})),
    judge: (out, c) => {const u = c.u, bill = Math.min(u, 100) * 3 + Math.max(0, Math.min(u, 200) - 100) * 5 + Math.max(0, u - 200) * 7; return {...endsWithNumbers([bill])(out), want: String(bill)};}},

  {id: 's-blox-palin', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, kind: 'io', mode: 'text',
    title: T('Palindrome finder', 'पैलिंड्रोम खोजक', 'Palindrome khojak'),
    story: T('"Nitin", "Malayalam" and "Never odd or even" read the same both ways. Build a checker for the word game club.', '"Nitin", "Malayalam" और "Never odd or even" दोनों ओर से एक जैसे पढ़े जाते हैं। शब्द-खेल क्लब के लिए जाँचने वाला बनाओ।', '"Nitin", "Malayalam" aur "Never odd or even" dono taraf se ek jaise padhe jaate hain. Word game club ke liye checker banaiye.'),
    goal: T('Read a line. Ignoring spaces and capital letters, print "Palindrome" or "Not palindrome".', 'एक लाइन पढ़ो। स्पेस और बड़े अक्षरों को छोड़कर, "Palindrome" या "Not palindrome" छापो।', 'Ek line padhiye. Spaces aur capital letters chhod kar, "Palindrome" ya "Not palindrome" chhapiye.'),
    hints: [T('s.replace(" ", "").lower()', 's.replace(" ", "").lower()', 's.replace(" ", "").lower()'), T('s[::-1] is s backwards.', 's[::-1] उल्टा s है।', 's[::-1] ulta s hai.')],
    text: 's = input()\n# palindrome or not?\n',
    cases: R => [pick(R, ['Malayalam', 'Nitin', 'Racecar', 'Level']), pick(R, ['Never odd or even', 'Was it a car or a cat I saw', 'Step on no pets']), pick(R, ['Python', 'Robotics', 'Banana', 'India']), pick(R, ['Never odd or evens', 'Step on no pet', 'Abc cbaa'])].map(s => ({input: `${s}\n`, show: s, s})),
    judge: (out, c) => {const t = c.s.replace(/ /g, '').toLowerCase(), yes = t === [...t].reverse().join(''); const last = (lines(out).pop() || '').toLowerCase(); const not = /\bnot\b/.test(last); return {ok: /palindrome/.test(last) && not === !yes, got: lines(out).pop() || '', want: yes ? 'Palindrome' : 'Not palindrome'};}},

  {id: 's-blox-primes', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, kind: 'io', mode: 'text',
    title: T('Prime number hunt', 'अभाज्य संख्याओं की खोज', 'Prime numbers ki khoj'),
    story: T('Prime numbers keep online banking safe. Start small: find the primes in a range.', 'अभाज्य संख्याएँ ऑनलाइन बैंकिंग को सुरक्षित रखती हैं। छोटे से शुरू करो: एक दायरे की अभाज्य संख्याएँ ढूँढो।', 'Prime numbers online banking ko surakshit rakhte hain. Chhote se shuru kariye: ek range ke primes dhoondhiye.'),
    goal: T('Read a and b (two lines). Print every prime from a to b on one line, separated by spaces, or "None" if there are none.', 'a और b पढ़ो (दो लाइनें)। a से b तक की सारी अभाज्य संख्याएँ एक लाइन में स्पेस से अलग छापो, कोई न हो तो "None"।', 'a aur b padhiye (do lines). a se b tak ke saare primes ek line mein space se alag chhapiye, koi na ho to "None".'),
    hints: [T('A prime has no divisor from 2 up to its square root.', 'अभाज्य संख्या का 2 से उसके वर्गमूल तक कोई भाजक नहीं होता।', 'Prime ka 2 se uske square root tak koi divisor nahi hota.'), T('1 is not a prime.', '1 अभाज्य नहीं है।', '1 prime nahi hai.')],
    text: 'a = int(input())\nb = int(input())\n# print the primes from a to b\n',
    cases: R => [[1, 20], [int(R, 20, 60), 0], [24, 28], [int(R, 90, 200), 0]].map(([a, d]) => {const b = d ? d : a + 30; return {input: `${a}\n${b}\n`, show: `${a}, ${b}`, a, b};}),
    judge: (out, c) => {
      const want = []; for (let n = Math.max(2, c.a); n <= c.b; n++) {let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) {p = false; break;} if (p) want.push(n);}
      const last = lines(out).pop() || '';
      const ok = want.length ? numbers(last).join(' ') === want.join(' ') : /none/i.test(last) && !numbers(last).length;
      return {ok, got: last, want: want.length ? want.join(' ') : 'None'};
    }},

  {id: 's-blox-caesar', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, kind: 'io', mode: 'text',
    title: T('Secret messages', 'गुप्त संदेश', 'Gupt sandesh'),
    story: T('The Caesar cipher shifts every letter. Shift 3: "Hello" → "Khoor". Write the encoder for the coding club.', 'सीज़र सिफ़र हर अक्षर को खिसकाता है। 3 खिसकाने पर "Hello" → "Khoor"। कोडिंग क्लब के लिए एनकोडर लिखो।', 'Caesar cipher har letter ko khiskata hai. 3 khiskane par "Hello" → "Khoor". Coding club ke liye encoder likhiye.'),
    goal: T('Read the shift (a number) and then a message. Shift every English letter forward, wrapping Z to A, keep capitals and leave other characters as they are. Print the result.', 'खिसकाव (संख्या) और फिर संदेश पढ़ो। हर अंग्रेज़ी अक्षर आगे खिसकाओ, Z के बाद A, बड़े अक्षर बड़े रहें, बाक़ी चिह्न जैसे के तैसे। नतीजा छापो।', 'Shift (number) aur phir message padhiye. Har English letter aage khiskaiye, Z ke baad A, capital capital rahein, baaki characters jaise ke taise. Result chhapiye.'),
    hints: [T('ord("A") is 65; chr(65) is "A".', 'ord("A") 65 है; chr(65) "A" है।', 'ord("A") 65 hai; chr(65) "A" hai.'), T('(position + shift) % 26 wraps around.', '(स्थान + खिसकाव) % 26 घूमकर वापस आता है।', '(position + shift) % 26 ghoom kar wapas aata hai.')],
    text: 'shift = int(input())\nmessage = input()\n# encode the message\n',
    cases: R => [[3, 'Hello World'], [int(R, 1, 25), pick(R, ['Meet at 5 pm!', 'Zebra crossing', 'DUET STEM 2026'])], [13, pick(R, ['Why did the chicken cross the road?', 'Abc xyz'])], [int(R, 27, 60), 'Keep it secret.']].map(([k, m]) => ({input: `${k}\n${m}\n`, show: `${k}, "${m}"`, k, m})),
    judge: (out, c) => {const want = c.m.replace(/[A-Za-z]/g, ch => {const base = ch <= 'Z' ? 65 : 97; return String.fromCharCode((ch.charCodeAt(0) - base + c.k) % 26 + base);}); const got = lines(out).pop() || ''; return {ok: got === want || got.endsWith(' ' + want) || got.endsWith(':' + want), got, want};}},

  {id: 's-blox-spiral', band: 'S', v: 1, pts: 100, bonus: 20, mins: 30, kind: 'draw', mode: 'text', idea: 'loop', check: {flips: true},
    title: T('Spiral of growth', 'बढ़ता हुआ घुमाव', 'Badhta hua ghumaav'),
    story: T('A growing square spiral shows how savings grow week by week. Draw it with a loop and a variable.', 'बढ़ता चौकोर घुमाव दिखाता है कि बचत हफ़्ते-दर-हफ़्ते कैसे बढ़ती है। इसे लूप और वेरिएबल से बनाओ।', 'Badhta chaukor ghumaav dikhata hai ki bachat hafte-dar-hafte kaise badhti hai. Ise loop aur variable se banaiye.'),
    goal: T('40 lines: the first is 5 long, each next one 5 longer; turn left 90 after each line.', '40 रेखाएँ: पहली 5 लंबी, हर अगली 5 ज़्यादा लंबी; हर रेखा के बाद 90 बाएँ मुड़ो।', '40 lines: pehli 5 lambi, har agli 5 zyada lambi; har line ke baad 90 left mudiye.'),
    hints: [T('for i in range(1, 41): turtle.forward(i * 5) …', 'for i in range(1, 41): turtle.forward(i * 5) …', 'for i in range(1, 41): turtle.forward(i * 5) …')],
    text: 'import turtle\n\n# draw the spiral\n',
    target: () => {const P = pen(); for (let i = 1; i <= 40; i++) P.fd(i * 5).lt(90); return P.items;}},
];

export const bloxTaskById = id => BLOX_TASKS.find(task => task.id === id) || null;
// (kept for the blocks starters that print: the toolbox has print/ask/variables)
void print; void v; void rt;

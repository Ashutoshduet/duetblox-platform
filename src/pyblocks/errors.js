export const PROGRAM_NAME = 'my_drawing.py';

// Turns a Python traceback into the student's line, the error kind and a short
// message.  Only frames from the student's own program are kept for display.
export function describeError(text) {
  const lines = String(text || '').split('\n');
  let line = null;
  for (const entry of lines) {
    const match = /File "my_drawing\.py", line (\d+)/.exec(entry);
    if (match) line = Number(match[1]);
  }
  const last = [...lines].reverse().find(entry => entry.trim() && !/^\s/.test(entry) && !/^Traceback/.test(entry)) || 'Python stopped with an error.';
  const kind = /^([A-Za-z_][\w.]*?)(?::|$)/.exec(last)?.[1]?.split('.').pop() || 'Error';
  const shown = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/File "my_drawing\.py"/.test(lines[i])) continue;
    shown.push(lines[i].trim());
    if (lines[i + 1] && /^\s{4,}\S/.test(lines[i + 1])) shown.push(lines[i + 1].trim());
  }
  return {line, kind, message: last.replace(/^turtle\./, '').slice(0, 600), detail: shown.join('\n').slice(0, 2000)};
}

// Friendly explanations for the errors beginners meet most often.
const HELP = {
  NameError: ['Python does not know this name. Check the spelling, or set the variable before you use it.', 'Python यह नाम नहीं जानता। स्पेलिंग जाँचें, या इस्तेमाल से पहले वेरिएबल बनाएँ।', 'Python ye naam nahi jaanta. Spelling check kariye, ya use karne se pehle variable banaiye.'],
  SyntaxError: ['Python could not read this line. Look for a missing bracket, quote or colon (:).', 'Python यह पंक्ति नहीं पढ़ सका। छूटा हुआ ब्रैकेट, quote या colon (:) देखें।', 'Python ye line padh nahi saka. Chhoota hua bracket, quote ya colon (:) dekhiye.'],
  IndentationError: ['The spaces at the start of a line are not right. Lines inside a loop, if or def move 4 spaces to the right.', 'पंक्ति की शुरुआत की जगह (spaces) सही नहीं है। loop, if या def के अंदर की पंक्तियाँ 4 spaces अंदर होती हैं।', 'Line ke shuru ke spaces sahi nahi hain. Loop, if ya def ke andar ki lines 4 spaces andar hoti hain.'],
  TypeError: ['A value is the wrong kind here, for example text where a number is needed.', 'यहाँ गलत तरह का मान है, जैसे संख्या की जगह टेक्स्ट।', 'Yahan galat type ki value hai, jaise number ki jagah text.'],
  ValueError: ['The value cannot be used here. If you typed an answer for input(), check that it is a number.', 'यह मान यहाँ काम नहीं करता। input() का जवाब संख्या है या नहीं, जाँचें।', 'Ye value yahan kaam nahi karti. input() ka jawab number hai ya nahi, check kariye.'],
  ZeroDivisionError: ['Something was divided by zero. Python cannot do that.', 'किसी संख्या को शून्य से भाग दिया गया। Python ऐसा नहीं कर सकता।', 'Kisi number ko zero se divide kiya gaya. Python aisa nahi kar sakta.'],
  TurtleGraphicsError: ['The turtle did not understand a value, such as a colour name. Check the highlighted line.', 'कछुआ कोई मान नहीं समझ सका, जैसे रंग का नाम। चमकती पंक्ति जाँचें।', 'Kachhua koi value nahi samajh saka, jaise rang ka naam. Highlighted line check kariye.'],
  EOFError: ['input() needs an answer. Type answers in the "Answers for input()" box, one per line.', 'input() को जवाब चाहिए। "Answers for input()" बॉक्स में हर पंक्ति में एक जवाब लिखें।', 'input() ko jawab chahiye. "Answers for input()" box mein har line mein ek jawab likhiye.'],
  IndexError: ['The list does not have an item at that position. Python counts from 0.', 'सूची में उस जगह कोई आइटम नहीं है। Python 0 से गिनता है।', 'List mein us jagah koi item nahi hai. Python 0 se ginta hai.'],
  RecursionError: ['A function kept calling itself without stopping.', 'एक फ़ंक्शन बिना रुके ख़ुद को बुलाता रहा।', 'Ek function bina ruke khud ko bulata raha.']
};
export function errorHelp(kind, locale) {
  const entry = HELP[kind];
  if (!entry) return '';
  return entry[locale === 'hi' ? 1 : locale === 'hg' ? 2 : 0];
}

// Python Blocks: original DUETBlox turtle blocks, messages, toolbox and theme.
// Built-in Blockly blocks supply variables, loops, logic, maths, text, lists and
// functions; this module adds drawing blocks and child-friendly code output.
// Everything here works in a headless Blockly workspace so tests can generate the
// same Python that the browser shows.

export const LOCALES = ['en', 'hi', 'hg'];

// Colour values are standard Python turtle colour strings, so generated code also
// runs in desktop Python.  Labels are what children see on the block.
export const COLOURS = [
  ['red', '#ff0000', 'Red', 'लाल', 'Laal'],
  ['orange', '#ffa500', 'Orange', 'नारंगी', 'Narangi'],
  ['yellow', '#ffff00', 'Yellow', 'पीला', 'Peela'],
  ['green', '#008000', 'Green', 'हरा', 'Hara'],
  ['blue', '#0000ff', 'Blue', 'नीला', 'Neela'],
  ['#4b0082', '#4b0082', 'Indigo', 'जामुनी', 'Jamuni'],
  ['violet', '#ee82ee', 'Violet', 'बैंगनी', 'Baingani'],
  ['purple', '#800080', 'Purple', 'गहरा बैंगनी', 'Gehra baingani'],
  ['pink', '#ffc0cb', 'Pink', 'गुलाबी', 'Gulabi'],
  ['brown', '#a52a2a', 'Brown', 'भूरा', 'Bhoora'],
  ['black', '#000000', 'Black', 'काला', 'Kaala'],
  ['white', '#ffffff', 'White', 'सफ़ेद', 'Safed'],
  ['gray', '#808080', 'Grey', 'स्लेटी', 'Sleti'],
  ['skyblue', '#87ceeb', 'Sky blue', 'आसमानी', 'Aasmani'],
  ['gold', '#ffd700', 'Gold', 'सुनहरा', 'Sunehra'],
  ['navy', '#000080', 'Navy blue', 'गहरा नीला', 'Gehra neela'],
  ['#ff9933', '#ff9933', 'Saffron', 'केसरिया', 'Kesariya'],
  ['#138808', '#138808', 'Flag green', 'झंडे का हरा', 'Jhande ka hara']
];
export const RANDOM_COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'pink', 'skyblue'];
const swatch = hex => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="8.5" fill="${hex}" stroke="#ffffff" stroke-width="2"/></svg>`)}`;
export const colourHex = value => COLOURS.find(item => item[0] === value)?.[1] || value;

// %1, %2 … mark block inputs.  Python names stay in English inside code.
const M = {
  en: {
    CAT_TURTLE: 'Turtle', CAT_PEN: 'Pen & colour', CAT_LOOPS: 'Loops', CAT_LOGIC: 'Decisions', CAT_MATH: 'Numbers', CAT_TEXT: 'Text & print', CAT_LISTS: 'Lists', CAT_VARIABLES: 'Variables', CAT_FUNCTIONS: 'Functions',
    FORWARD: 'move forward %1', BACKWARD: 'move back %1', LEFT: 'turn left %1 °', RIGHT: 'turn right %1 °', PENUP: 'pen up', PENDOWN: 'pen down',
    GOTO: 'go to x %1 y %2', SETHEADING: 'point in direction %1 °', HOME: 'go home (centre)', CIRCLE: 'circle with radius %1', ARC: 'arc with radius %1 angle %2 °',
    DOT: 'dot size %1 colour %2', SPEED: 'turtle speed %1', HIDE: 'hide turtle', SHOW: 'show turtle', CLEAR: 'clear drawing', XCOR: 'x position', YCOR: 'y position', HEADING: 'direction',
    PENCOLOR: 'pen colour %1', FILLCOLOR: 'fill colour %1', COLOR: 'pen and fill colour %1', PENSIZE: 'pen width %1', BEGIN_FILL: 'begin fill', END_FILL: 'end fill',
    FILL: 'fill with %1', FILL_DO: 'draw', BGCOLOR: 'background colour %1', WRITE: 'write %1 size %2', RANDOM_COLOUR: 'random colour', LIST_ITEM: 'item %2 of %1 (count from 0)',
    SPEED_FASTEST: 'fastest', SPEED_FAST: 'fast', SPEED_NORMAL: 'normal', SPEED_SLOW: 'slow',
    TIP_FORWARD: 'Walk forward this many steps (pixels).', TIP_TURN: 'Turn on the spot by this many degrees.', TIP_PEN: 'Lift the pen to move without drawing, or put it down to draw.',
    TIP_GOTO: 'Move straight to a point. The centre is x 0, y 0.', TIP_CIRCLE: 'Draw a circle to the turtle’s left. A negative radius draws to the right.', TIP_FILL: 'Shapes drawn inside this block are filled with the colour.',
    TIP_COLOUR: 'Choose a colour.', TIP_WRITE: 'Write text where the turtle is.', TIP_DOT: 'Draw a round dot where the turtle is.', TIP_LIST_ITEM: 'Python counts list positions from 0.',
    APPEND: 'add %1 to the end of %2', LIST_MATH: '%1 of %2', LIST_SUM: 'total', LIST_MIN: 'smallest', LIST_MAX: 'largest',
    TIP_APPEND: 'Puts a value at the end of the list (Python: list.append).', TIP_LIST_MATH: 'Adds up all the numbers in a list, or finds the smallest or the largest.',
    RAW_LABEL: 'Python as you typed it', NOTE_LABEL: 'Note', RAW_MORE: '… %1 more lines',
    TIP_RAW: 'Text-only block: this Python could not become blocks, so it is kept exactly as you typed it, and it still runs. Switch to text to change it.',
    TIP_NOTE: 'A note (# comment). Python skips it.'
  },
  hi: {
    CAT_TURTLE: 'कछुआ', CAT_PEN: 'पेन और रंग', CAT_LOOPS: 'लूप', CAT_LOGIC: 'फ़ैसले', CAT_MATH: 'संख्याएँ', CAT_TEXT: 'टेक्स्ट और print', CAT_LISTS: 'सूचियाँ', CAT_VARIABLES: 'वेरिएबल', CAT_FUNCTIONS: 'फ़ंक्शन',
    FORWARD: '%1 कदम आगे चलो', BACKWARD: '%1 कदम पीछे चलो', LEFT: 'बाएँ मुड़ो %1 °', RIGHT: 'दाएँ मुड़ो %1 °', PENUP: 'पेन ऊपर', PENDOWN: 'पेन नीचे',
    GOTO: 'x %1 y %2 पर जाओ', SETHEADING: '%1 ° दिशा में मुँह करो', HOME: 'घर (बीच) जाओ', CIRCLE: '%1 त्रिज्या का गोला', ARC: 'चाप: त्रिज्या %1 कोण %2 °',
    DOT: 'बिंदु आकार %1 रंग %2', SPEED: 'कछुए की गति %1', HIDE: 'कछुआ छिपाओ', SHOW: 'कछुआ दिखाओ', CLEAR: 'चित्र मिटाओ', XCOR: 'x स्थिति', YCOR: 'y स्थिति', HEADING: 'दिशा',
    PENCOLOR: 'पेन का रंग %1', FILLCOLOR: 'भरने का रंग %1', COLOR: 'पेन और भरने का रंग %1', PENSIZE: 'पेन की मोटाई %1', BEGIN_FILL: 'रंग भरना शुरू', END_FILL: 'रंग भरना ख़त्म',
    FILL: '%1 रंग भरो', FILL_DO: 'बनाओ', BGCOLOR: 'पृष्ठभूमि का रंग %1', WRITE: '%1 लिखो आकार %2', RANDOM_COLOUR: 'कोई भी रंग', LIST_ITEM: '%1 का आइटम %2 (0 से गिनती)',
    SPEED_FASTEST: 'सबसे तेज़', SPEED_FAST: 'तेज़', SPEED_NORMAL: 'सामान्य', SPEED_SLOW: 'धीमा',
    TIP_FORWARD: 'इतने कदम (पिक्सेल) आगे चलो।', TIP_TURN: 'अपनी जगह पर इतने डिग्री मुड़ो।', TIP_PEN: 'पेन ऊपर: बिना लकीर चलो। पेन नीचे: लकीर बनाओ।',
    TIP_GOTO: 'सीधे इस बिंदु पर जाओ। बीच का बिंदु x 0, y 0 है।', TIP_CIRCLE: 'कछुए के बाएँ गोला बनता है। उल्टी (ऋण) त्रिज्या से दाएँ बनता है।', TIP_FILL: 'इस ब्लॉक के अंदर बनी आकृति इस रंग से भरेगी।',
    TIP_COLOUR: 'एक रंग चुनो।', TIP_WRITE: 'कछुए की जगह पर लिखो।', TIP_DOT: 'कछुए की जगह पर गोल बिंदु बनाओ।', TIP_LIST_ITEM: 'Python सूची की गिनती 0 से करता है।',
    APPEND: '%2 के अंत में %1 जोड़ो', LIST_MATH: '%2 का %1', LIST_SUM: 'जोड़', LIST_MIN: 'सबसे छोटा', LIST_MAX: 'सबसे बड़ा',
    TIP_APPEND: 'सूची के अंत में एक मान जोड़ता है (Python: list.append)।', TIP_LIST_MATH: 'सूची की सारी संख्याएँ जोड़ता है, या सबसे छोटी या सबसे बड़ी ढूँढता है।',
    RAW_LABEL: 'जैसा लिखा, वैसा Python', NOTE_LABEL: 'नोट', RAW_MORE: '… %1 पंक्तियाँ और',
    TIP_RAW: 'सिर्फ़-टेक्स्ट ब्लॉक: यह Python ब्लॉक नहीं बन सका, इसलिए जैसा लिखा था वैसा ही रखा है, और यह चलता भी है। बदलने के लिए टेक्स्ट में जाओ।',
    TIP_NOTE: 'एक नोट (# टिप्पणी)। Python इसे छोड़ देता है।'
  },
  hg: {
    CAT_TURTLE: 'Kachhua', CAT_PEN: 'Pen aur rang', CAT_LOOPS: 'Loops', CAT_LOGIC: 'Faisle', CAT_MATH: 'Numbers', CAT_TEXT: 'Text aur print', CAT_LISTS: 'Lists', CAT_VARIABLES: 'Variables', CAT_FUNCTIONS: 'Functions',
    FORWARD: '%1 kadam aage chalo', BACKWARD: '%1 kadam peeche chalo', LEFT: 'left mudo %1 °', RIGHT: 'right mudo %1 °', PENUP: 'pen upar', PENDOWN: 'pen neeche',
    GOTO: 'x %1 y %2 par jao', SETHEADING: '%1 ° direction mein muh karo', HOME: 'ghar (beech) jao', CIRCLE: 'radius %1 ka gola', ARC: 'arc: radius %1 angle %2 °',
    DOT: 'dot size %1 rang %2', SPEED: 'kachhue ki speed %1', HIDE: 'kachhua chhupao', SHOW: 'kachhua dikhao', CLEAR: 'drawing mitao', XCOR: 'x position', YCOR: 'y position', HEADING: 'direction',
    PENCOLOR: 'pen ka rang %1', FILLCOLOR: 'bharne ka rang %1', COLOR: 'pen aur bharne ka rang %1', PENSIZE: 'pen ki motai %1', BEGIN_FILL: 'rang bharna shuru', END_FILL: 'rang bharna khatam',
    FILL: '%1 rang bharo', FILL_DO: 'banao', BGCOLOR: 'background rang %1', WRITE: '%1 likho size %2', RANDOM_COLOUR: 'koi bhi rang', LIST_ITEM: '%1 ka item %2 (0 se ginti)',
    SPEED_FASTEST: 'sabse tez', SPEED_FAST: 'tez', SPEED_NORMAL: 'normal', SPEED_SLOW: 'dheema',
    TIP_FORWARD: 'Itne kadam (pixels) aage chalo.', TIP_TURN: 'Apni jagah par itne degree mudo.', TIP_PEN: 'Pen upar: bina line ke chalo. Pen neeche: line banao.',
    TIP_GOTO: 'Seedhe is point par jao. Beech ka point x 0, y 0 hai.', TIP_CIRCLE: 'Kachhue ke left mein gola banta hai. Minus radius se right mein.', TIP_FILL: 'Is block ke andar bani shape is rang se bharegi.',
    TIP_COLOUR: 'Ek rang chuniye.', TIP_WRITE: 'Kachhue ki jagah par likho.', TIP_DOT: 'Kachhue ki jagah par gol dot banao.', TIP_LIST_ITEM: 'Python list ki ginti 0 se karta hai.',
    APPEND: '%1 ko %2 ke end mein jodo', LIST_MATH: '%2 ka %1', LIST_SUM: 'total', LIST_MIN: 'sabse chhota', LIST_MAX: 'sabse bada',
    TIP_APPEND: 'List ke end mein ek value jodta hai (Python: list.append).', TIP_LIST_MATH: 'List ke saare numbers jodta hai, ya sabse chhota ya sabse bada dhoondhta hai.',
    RAW_LABEL: 'Jaisa likha, waisa Python', NOTE_LABEL: 'Note', RAW_MORE: '… %1 lines aur',
    TIP_RAW: 'Sirf-text block: ye Python block nahi ban saka, isliye jaisa likha tha waisa hi rakha hai, aur ye chalta bhi hai. Badalne ke liye text mein jaiye.',
    TIP_NOTE: 'Ek note (# comment). Python ise chhod deta hai.'
  }
};

// Hinglish wording for the built-in blocks shown in the toolbox (English Blockly
// messages remain the fallback for anything rarer, such as context menus).
const HINGLISH_BUILTIN = {
  CONTROLS_REPEAT_TITLE: '%1 baar dohraiye', CONTROLS_REPEAT_INPUT_DO: 'karo', CONTROLS_IF_MSG_THEN: 'to karo', CONTROLS_FOREACH_INPUT_DO: 'karo', CONTROLS_WHILEUNTIL_INPUT_DO: 'karo', CONTROLS_FOR_INPUT_DO: 'karo',
  CONTROLS_WHILEUNTIL_OPERATOR_WHILE: 'jab tak sach hai, dohraiye', CONTROLS_WHILEUNTIL_OPERATOR_UNTIL: 'jab tak na ho, dohraiye',
  CONTROLS_FOR_TITLE: '%1 ko %2 se %3 tak %4 ke kadam se gino', CONTROLS_FOREACH_TITLE: 'list %2 ki har item %1 ke liye',
  CONTROLS_FLOW_STATEMENTS_OPERATOR_BREAK: 'loop se bahar niklo', CONTROLS_FLOW_STATEMENTS_OPERATOR_CONTINUE: 'agle round par jao',
  CONTROLS_IF_MSG_IF: 'agar', CONTROLS_IF_MSG_ELSEIF: 'warna agar', CONTROLS_IF_MSG_ELSE: 'warna',
  LOGIC_OPERATION_AND: 'aur', LOGIC_OPERATION_OR: 'ya', LOGIC_NEGATE_TITLE: '%1 nahi', LOGIC_BOOLEAN_TRUE: 'sach', LOGIC_BOOLEAN_FALSE: 'jhooth',
  MATH_RANDOM_INT_TITLE: '%1 se %2 tak koi random number', MATH_CHANGE_TITLE: '%1 ko %2 se badlo', MATH_MODULO_TITLE: '%1 ÷ %2 ka remainder', MATH_RANDOM_FLOAT_TITLE_RANDOM: 'random fraction',
  VARIABLES_SET: '%1 ko %2 rakho', TEXT_PRINT_TITLE: '%1 print karo', TEXT_PROMPT_TYPE_TEXT: 'sawaal poochho (text)', TEXT_PROMPT_TYPE_NUMBER: 'sawaal poochho (number)',
  TEXT_JOIN_TITLE_CREATEWITH: 'text jodo', TEXT_LENGTH_TITLE: '%1 ki lambai', LISTS_CREATE_WITH_INPUT_WITH: 'list banao', LISTS_CREATE_EMPTY_TITLE: 'khaali list banao', LISTS_LENGTH_TITLE: '%1 ki lambai',
  LISTS_GET_INDEX_GET: 'lo', LISTS_GET_INDEX_RANDOM: 'random',
  PROCEDURES_DEFNORETURN_TITLE: 'function', PROCEDURES_DEFRETURN_TITLE: 'function', PROCEDURES_DEFNORETURN_PROCEDURE: 'kuch_karo', PROCEDURES_DEFRETURN_PROCEDURE: 'kuch_nikalo',
  PROCEDURES_BEFORE_PARAMS: 'inke saath:', PROCEDURES_CALL_BEFORE_PARAMS: 'inke saath:', PROCEDURES_DEFRETURN_RETURN: 'wapas do',
  NEW_VARIABLE: 'Naya variable banaiye…', NEW_VARIABLE_TITLE: 'Naye variable ka naam:'
};

export function messages(locale) {
  const table = M[LOCALES.includes(locale) ? locale : 'en'];
  return Object.fromEntries(Object.entries({...M.en, ...table}).map(([key, value]) => [`DUET_${key}`, value]));
}

// Applies Blockly's own messages for the locale, then DUETBlox's.  Workspaces must
// be rebuilt afterwards because existing blocks keep the text they were made with.
export function applyLocale(Blockly, locale, {en, hi}) {
  Blockly.setLocale(locale === 'hi' ? hi : en);
  Blockly.Msg.DUET_LOCALE = LOCALES.includes(locale) ? locale : 'en';
  if (locale === 'hg') Object.assign(Blockly.Msg, HINGLISH_BUILTIN);
  Object.assign(Blockly.Msg, messages(locale));
}

export function colourOptions(locale) {
  const index = locale === 'hi' ? 3 : locale === 'hg' ? 4 : 2;
  return COLOURS.map(item => [item[index], item[0]]);
}

const statement = (type, message, args, style, tooltip, extra = {}) => ({type, message0: `%{BKY_DUET_${message}}`, args0: args, previousStatement: null, nextStatement: null, inputsInline: true, style, tooltip: tooltip ? `%{BKY_DUET_TIP_${tooltip}}` : '', ...extra});
const number = name => ({type: 'input_value', name, check: 'Number'});
const colour = name => ({type: 'input_value', name, check: ['String', 'Colour']});
const reporter = (type, message) => ({type, message0: `%{BKY_DUET_${message}}`, output: 'Number', style: 'turtle_blocks'});

export const BLOCK_JSON = [
  statement('turtle_forward', 'FORWARD', [number('DISTANCE')], 'turtle_blocks', 'FORWARD'),
  statement('turtle_backward', 'BACKWARD', [number('DISTANCE')], 'turtle_blocks', 'FORWARD'),
  statement('turtle_left', 'LEFT', [number('ANGLE')], 'turtle_blocks', 'TURN'),
  statement('turtle_right', 'RIGHT', [number('ANGLE')], 'turtle_blocks', 'TURN'),
  statement('turtle_penup', 'PENUP', [], 'turtle_blocks', 'PEN'),
  statement('turtle_pendown', 'PENDOWN', [], 'turtle_blocks', 'PEN'),
  statement('turtle_goto', 'GOTO', [number('X'), number('Y')], 'turtle_blocks', 'GOTO'),
  statement('turtle_setheading', 'SETHEADING', [number('ANGLE')], 'turtle_blocks', 'TURN'),
  statement('turtle_home', 'HOME', [], 'turtle_blocks', 'GOTO'),
  statement('turtle_circle', 'CIRCLE', [number('RADIUS')], 'turtle_blocks', 'CIRCLE'),
  statement('turtle_arc', 'ARC', [number('RADIUS'), number('EXTENT')], 'turtle_blocks', 'CIRCLE'),
  statement('turtle_speed', 'SPEED', [{type: 'field_dropdown', name: 'SPEED', options: [['1', '1'], ['3', '3'], ['6', '6'], ['10', '10'], ['%{BKY_DUET_SPEED_FASTEST}', '0']]}], 'turtle_blocks'),
  statement('turtle_hide', 'HIDE', [], 'turtle_blocks'),
  statement('turtle_show', 'SHOW', [], 'turtle_blocks'),
  statement('turtle_clear', 'CLEAR', [], 'turtle_blocks'),
  reporter('turtle_xcor', 'XCOR'), reporter('turtle_ycor', 'YCOR'), reporter('turtle_heading', 'HEADING'),
  statement('turtle_pencolor', 'PENCOLOR', [colour('COLOUR')], 'pen_blocks', 'COLOUR'),
  statement('turtle_fillcolor', 'FILLCOLOR', [colour('COLOUR')], 'pen_blocks', 'COLOUR'),
  statement('turtle_color', 'COLOR', [colour('COLOUR')], 'pen_blocks', 'COLOUR'),
  statement('turtle_pensize', 'PENSIZE', [number('WIDTH')], 'pen_blocks'),
  statement('turtle_begin_fill', 'BEGIN_FILL', [], 'pen_blocks', 'FILL'),
  statement('turtle_end_fill', 'END_FILL', [], 'pen_blocks', 'FILL'),
  {...statement('turtle_fill', 'FILL', [colour('COLOUR')], 'pen_blocks', 'FILL'), message1: '%{BKY_DUET_FILL_DO} %1', args1: [{type: 'input_statement', name: 'DO'}], inputsInline: true},
  statement('turtle_dot', 'DOT', [number('SIZE'), colour('COLOUR')], 'pen_blocks', 'DOT'),
  statement('turtle_bgcolor', 'BGCOLOR', [colour('COLOUR')], 'pen_blocks', 'COLOUR'),
  statement('turtle_write', 'WRITE', [{type: 'input_value', name: 'TEXT'}, {type: 'field_dropdown', name: 'SIZE', options: [['12', '12'], ['18', '18'], ['24', '24'], ['36', '36'], ['48', '48']]}], 'pen_blocks', 'WRITE'),
  {type: 'turtle_random_colour', message0: '%{BKY_DUET_RANDOM_COLOUR}', output: 'String', style: 'pen_blocks'},
  {type: 'py_list_item', message0: '%{BKY_DUET_LIST_ITEM}', args0: [{type: 'input_value', name: 'LIST', check: 'Array'}, {type: 'input_value', name: 'INDEX', check: 'Number'}], output: null, inputsInline: true, style: 'list_blocks', tooltip: '%{BKY_DUET_TIP_LIST_ITEM}'},
  // Build 21: data blocks for the Data and AI level (Python: marks.append(x), sum(marks), min(marks), max(marks))
  {type: 'py_list_append', message0: '%{BKY_DUET_APPEND}', args0: [{type: 'input_value', name: 'ITEM'}, {type: 'input_value', name: 'LIST', check: 'Array'}], previousStatement: null, nextStatement: null, inputsInline: true, style: 'list_blocks', tooltip: '%{BKY_DUET_TIP_APPEND}'},
  {type: 'py_list_math', message0: '%{BKY_DUET_LIST_MATH}', args0: [{type: 'field_dropdown', name: 'OP', options: [['%{BKY_DUET_LIST_SUM}', 'sum'], ['%{BKY_DUET_LIST_MIN}', 'min'], ['%{BKY_DUET_LIST_MAX}', 'max']]}, {type: 'input_value', name: 'LIST', check: 'Array'}], output: 'Number', inputsInline: true, style: 'list_blocks', tooltip: '%{BKY_DUET_TIP_LIST_MATH}'}
];

const PYTHON_CALLS = {
  turtle_forward: ['forward', 'DISTANCE'], turtle_backward: ['backward', 'DISTANCE'], turtle_left: ['left', 'ANGLE'], turtle_right: ['right', 'ANGLE'],
  turtle_penup: ['penup'], turtle_pendown: ['pendown'], turtle_goto: ['goto', 'X', 'Y'], turtle_setheading: ['setheading', 'ANGLE'], turtle_home: ['home'],
  turtle_circle: ['circle', 'RADIUS'], turtle_arc: ['circle', 'RADIUS', 'EXTENT'], turtle_hide: ['hideturtle'], turtle_show: ['showturtle'], turtle_clear: ['clear'],
  turtle_pencolor: ['pencolor', 'COLOUR'], turtle_fillcolor: ['fillcolor', 'COLOUR'], turtle_color: ['color', 'COLOUR'], turtle_pensize: ['pensize', 'WIDTH'],
  turtle_begin_fill: ['begin_fill'], turtle_end_fill: ['end_fill'], turtle_dot: ['dot', 'SIZE', 'COLOUR'], turtle_bgcolor: ['bgcolor', 'COLOUR']
};
const DEFAULTS = {DISTANCE: '0', ANGLE: '0', X: '0', Y: '0', RADIUS: '50', EXTENT: '180', WIDTH: '1', SIZE: '10', COLOUR: "'black'"};

let defined = false;
export function defineBlocks(Blockly, pythonGenerator, Order) {
  if (defined) return;
  defined = true;
  Blockly.common.defineBlocksWithJsonArray(BLOCK_JSON);
  // A colour swatch with a dropdown of named colours.  The swatch follows the choice.
  Blockly.Blocks.turtle_colour = {
    init() {
      const locale = Blockly.Msg.DUET_LOCALE || 'en';
      const swatchField = new Blockly.FieldImage(swatch('#ff0000'), 18, 18, '');
      const dropdown = new Blockly.FieldDropdown(colourOptions(locale), value => {swatchField.setValue(swatch(colourHex(value))); return value;});
      this.appendDummyInput().appendField(swatchField, 'SWATCH').appendField(dropdown, 'COLOUR');
      this.setOutput(true, ['String', 'Colour']);
      this.setStyle('pen_blocks');
      this.setTooltip(Blockly.Msg.DUET_TIP_COLOUR || '');
    },
    saveExtraState: () => null
  };
  defineTextOnlyBlocks(Blockly);
  const gen = pythonGenerator.forBlock;
  const turtleImport = generator => {generator.definitions_.import_turtle = 'import turtle';};
  for (const [type, [method, ...inputs]] of Object.entries(PYTHON_CALLS)) {
    gen[type] = (block, generator) => {
      turtleImport(generator);
      const args = inputs.map(name => generator.valueToCode(block, name, Order.NONE) || DEFAULTS[name]);
      return `turtle.${method}(${args.join(', ')})\n`;
    };
  }
  gen.turtle_speed = (block, generator) => {turtleImport(generator); return `turtle.speed(${Number(block.getFieldValue('SPEED')) || 0})\n`;};
  gen.turtle_write = (block, generator) => {
    turtleImport(generator);
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || "''";
    return `turtle.write(${text}, font=('Arial', ${Number(block.getFieldValue('SIZE')) || 18}, 'normal'))\n`;
  };
  gen.turtle_fill = (block, generator) => {
    turtleImport(generator);
    const colourCode = generator.valueToCode(block, 'COLOUR', Order.NONE) || "'black'";
    const body = generator.statementToCode(block, 'DO');
    // Repeat this block's line marker so begin/end lines highlight the fill block.
    const marker = generator.STATEMENT_PREFIX ? generator.injectId(generator.STATEMENT_PREFIX, block) : '';
    return `turtle.fillcolor(${colourCode})\n${marker}turtle.begin_fill()\n${body.replace(new RegExp(`^${generator.INDENT}`, 'gm'), '')}${marker}turtle.end_fill()\n`;
  };
  for (const [type, method] of [['turtle_xcor', 'xcor'], ['turtle_ycor', 'ycor'], ['turtle_heading', 'heading']]) {
    gen[type] = (block, generator) => {turtleImport(generator); return [`turtle.${method}()`, Order.FUNCTION_CALL];};
  }
  gen.turtle_colour = block => [pythonString(block.getFieldValue('COLOUR')), Order.ATOMIC];
  gen.turtle_random_colour = (block, generator) => {
    generator.definitions_.import_random = 'import random';
    return [`random.choice([${RANDOM_COLOURS.map(pythonString).join(', ')}])`, Order.FUNCTION_CALL];
  };
  gen.py_list_append = (block, generator) => {
    const list = generator.valueToCode(block, 'LIST', Order.MEMBER) || '[]';
    const item = generator.valueToCode(block, 'ITEM', Order.NONE) || 'None';
    return `${list}.append(${item})\n`;
  };
  gen.py_list_math = (block, generator) => {
    const op = ['sum', 'min', 'max'].includes(block.getFieldValue('OP')) ? block.getFieldValue('OP') : 'sum';
    return [`${op}(${generator.valueToCode(block, 'LIST', Order.NONE) || '[]'})`, Order.FUNCTION_CALL];
  };
  // Build 21: text-only blocks write their Python exactly as it was typed; each line keeps this block's line marker,
  // so the running line and the step debugger point at the block.
  gen.py_raw = (block, generator) => {
    const code = String(block.code_ || '').replace(/\s+$/, '');
    if (!code) return '';
    rawImports(code, generator);
    const marker = generator.STATEMENT_PREFIX ? generator.injectId(generator.STATEMENT_PREFIX, block) : '';
    return code.split('\n').map((line, k) => k && marker && line.trim() ? `${/^\s*/.exec(line)[0]}${marker}${line}` : line).join('\n') + '\n';
  };
  gen.py_raw_value = (block, generator) => {
    const code = String(block.code_ || '').trim() || 'None';
    rawImports(code, generator);
    return [code, Number.isFinite(block.order_) ? block.order_ : Order.NONE];
  };
  gen.py_list_item = (block, generator) => {
    const list = generator.valueToCode(block, 'LIST', Order.MEMBER) || '[]';
    const index = generator.valueToCode(block, 'INDEX', Order.NONE) || '0';
    return [`${list}[${index}]`, Order.MEMBER];
  };
  // Outer loops get the first loop name ("count"), inner loops "count2", …
  gen.controls_repeat_ext = (block, generator) => {
    const times = block.getField('TIMES') ? String(Number(block.getFieldValue('TIMES'))) : generator.valueToCode(block, 'TIMES', Order.NONE) || '0';
    const loopVar = generator.nameDB_.getDistinctName('count', Blockly.Names.NameType.VARIABLE);
    let branch = generator.statementToCode(block, 'DO');
    branch = generator.addLoopTrap(branch, block) || generator.PASS;
    const count = /^\d+$/.test(times) ? times : /^-?\d+(\.\d+)?$/.test(times) ? String(parseInt(times, 10)) : `int(${times})`;
    return `for ${loopVar} in range(${count}):\n${branch}`;
  };
  // Children read "size = size + 10" more easily than Blockly's type-checking form.
  gen.math_change = (block, generator) => {
    const name = generator.getVariableName(block.getFieldValue('VAR'));
    const delta = generator.valueToCode(block, 'DELTA', Order.ADDITIVE) || '0';
    return /^-\d/.test(delta) ? `${name} = ${name} - ${delta.slice(1)}\n` : `${name} = ${name} + ${delta}\n`;
  };
  pythonGenerator.INDENT = '    ';
  const finish = pythonGenerator.finish;
  pythonGenerator.finish = function finishWithoutPlaceholders(code) {
    // Blockly declares "name = None" for every variable; Python does not need it.
    delete this.definitions_.variables;
    const usesTurtle = Boolean(this.definitions_.import_turtle);
    let result = finish.call(this, code).replace(/^\n+/, '');
    // Two blank lines are only needed around function definitions (PEP 8).
    if (!/^def /m.test(result)) result = result.replace(/\n{3,}/g, '\n\n');
    if (usesTurtle) result = result.replace(/\n*$/, '\n') + '\nturtle.done()\n';
    return result;
  };
}

// Imports that text-only Python needs (import turtle / random / math lines become blocks' own imports).
function rawImports(code, generator) {
  if (/\bturtle\s*\./.test(code)) generator.definitions_.import_turtle = 'import turtle';
  if (/\brandom\s*\./.test(code)) generator.definitions_.import_random = 'import random';
  if (/\bmath\s*\./.test(code)) generator.definitions_.import_math = 'import math';
}

// Build 21: "text-only" blocks keep Python that could not become blocks (py_raw: whole lines; py_raw_value: a value
// inside a block). They show the text and write it back unchanged. A block of # lines is a note.
export const RAW_SHOWN_LINES = 10;
const RAW_SHOWN_CHARS = 64;
const shownLine = line => {
  const text = line.length > RAW_SHOWN_CHARS ? `${line.slice(0, RAW_SHOWN_CHARS - 1)}…` : line;
  return text.replace(/^[ \t]+/, lead => '\u00a0'.repeat(lead.replace(/\t/g, '    ').length)) || '\u00a0';
};
export const isNoteCode = code => String(code).split('\n').every(line => !line.trim() || /^\s*#/.test(line));
function defineTextOnlyBlocks(Blockly) {
  const Msg = () => Blockly.Msg;
  Blockly.Blocks.py_raw = {
    init() {
      this.code_ = '';
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.renderCode_();
    },
    saveExtraState() {return {code: this.code_};},
    loadExtraState(state) {this.code_ = typeof state?.code === 'string' ? state.code.slice(0, 200000) : ''; this.renderCode_();},
    renderCode_() {
      for (const input of [...this.inputList]) this.removeInput(input.name, true);
      const note = isNoteCode(this.code_) && this.code_.trim() !== '';
      this.setStyle(note ? 'note_blocks' : 'raw_blocks');
      this.setTooltip(note ? Msg().DUET_TIP_NOTE || '' : Msg().DUET_TIP_RAW || '');
      const lines = this.code_.split('\n');
      if (!note) this.appendDummyInput('HEAD').appendField(new Blockly.FieldLabel(Msg().DUET_RAW_LABEL || 'Python', 'pyb-raw-head'));
      lines.slice(0, RAW_SHOWN_LINES).forEach((line, k) => this.appendDummyInput(`L${k}`).appendField(new Blockly.FieldLabel(shownLine(line), 'pyb-raw-code')));
      if (lines.length > RAW_SHOWN_LINES) this.appendDummyInput('MORE').appendField(new Blockly.FieldLabel(String(Msg().DUET_RAW_MORE || '… %1').replace('%1', lines.length - RAW_SHOWN_LINES), 'pyb-raw-head'));
    }
  };
  Blockly.Blocks.py_raw_value = {
    init() {
      this.code_ = '';
      this.order_ = 99;
      this.setOutput(true, null);
      this.setStyle('raw_blocks');
      this.setTooltip(() => Msg().DUET_TIP_RAW || '');
      this.renderCode_();
    },
    saveExtraState() {return {code: this.code_, order: this.order_};},
    loadExtraState(state) {
      this.code_ = typeof state?.code === 'string' ? state.code.slice(0, 20000) : '';
      this.order_ = Number.isFinite(state?.order) && state.order >= 0 && state.order <= 99 ? state.order : 99;
      this.renderCode_();
    },
    renderCode_() {
      if (this.getInput('CODE')) this.removeInput('CODE');
      this.appendDummyInput('CODE').appendField(new Blockly.FieldLabel(shownLine(this.code_.replace(/\s*\n\s*/g, ' ')), 'pyb-raw-code'));
    }
  };
}

export const pythonString = value => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;

// Keep "global" only for names a function really assigns. Blockly lists every
// workspace variable, which is correct Python but confusing to beginners.
// Returns the lines with changed "global" lines; removed lines become null.
export function tidyGlobalLines(lines) {
  const result = lines.slice();
  for (let i = 0; i < lines.length; i++) {
    if (!/^def \w+\(/.test(lines[i])) continue;
    let end = i + 1;
    while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++;
    const body = lines.slice(i + 1, end), at = body.findIndex(line => /^\s+global /.test(line));
    if (at < 0) continue;
    const names = body[at].trim().slice(7).split(',').map(name => name.trim()).filter(Boolean);
    const rest = body.filter((_, index) => index !== at).join('\n');
    const kept = names.filter(name => new RegExp(`^\\s*(?:${name}\\s*(?:[-+*/%]|//)?=(?!=)|for\\s+${name}\\s+in\\b)`, 'm').test(rest));
    result[i + 1 + at] = kept.length ? body[at].replace(/global .*/, `global ${kept.join(', ')}`) : null;
  }
  return result;
}

const MARKER = '#@duet ';
// Generates Python and a map from each 1-based code line to the block that made it.
export function generatePython(workspace, pythonGenerator) {
  pythonGenerator.STATEMENT_PREFIX = `${MARKER}%1\n`;
  let raw;
  try {raw = pythonGenerator.workspaceToCode(workspace);}
  finally {pythonGenerator.STATEMENT_PREFIX = null;}
  const lines = [], ids = [];
  let pending = null;
  for (const line of raw.split('\n')) {
    const indent = line.length - line.trimStart().length, trimmed = line.trim();
    if (trimmed.startsWith(MARKER)) {pending = {id: trimmed.slice(MARKER.length).replace(/^'|'$/g, '').replace(/\\'/g, "'"), indent}; continue;}
    ids.push(pending && trimmed && pending.indent === indent ? pending.id : null);
    if (trimmed) pending = null;
    lines.push(line);
  }
  const tidied = tidyGlobalLines(lines), code = [], lineBlocks = [null];
  tidied.forEach((line, index) => {if (line !== null) {code.push(line); lineBlocks.push(ids[index]);}});
  // An empty loop or if still needs a body in Python.  (Blockly adds "pass" itself,
  // except when line markers are on, so add it back here.)
  for (let i = code.length - 1; i >= 0; i--) {
    if (!/^\s*(for|while|if|elif|else|def)\b.*:\s*$/.test(code[i])) continue;
    const indent = code[i].length - code[i].trimStart().length;
    let next = i + 1;
    while (next < code.length && (!code[next].trim() || /^\s*#/.test(code[next]))) next++;
    if (next < code.length && code[next].length - code[next].trimStart().length > indent) continue;
    code.splice(i + 1, 0, `${' '.repeat(indent)}${pythonGenerator.INDENT}pass`);
    lineBlocks.splice(i + 2, 0, lineBlocks[i + 1]);
  }
  for (const [line, id] of Object.entries(defLines(code, workspace))) lineBlocks[line] = id;
  return {code: code.join('\n'), lineBlocks};
}

function defLines(lines, workspace) {
  // Function definition lines map to their block by name.
  const map = {};
  lines.forEach((line, index) => {
    const name = /^def (\w+)\(/.exec(line)?.[1];
    if (!name) return;
    const block = workspace.getTopBlocks(false).find(item => item.type.startsWith('procedures_def') && item.getFieldValue('NAME') === name);
    if (block) map[index + 1] = block.id;
  });
  return map;
}

export function countBlocks(workspace) {
  return workspace.getAllBlocks(false).filter(block => !block.isShadow()).length;
}

const shadowNumber = value => ({shadow: {type: 'math_number', fields: {NUM: value}}});
const shadowColour = value => ({shadow: {type: 'turtle_colour', fields: {COLOUR: value}}});
const shadowText = value => ({shadow: {type: 'text', fields: {TEXT: value}}});
const b = (type, inputs) => ({kind: 'block', type, ...(inputs ? {inputs} : {})});

export function toolbox() {
  return {
    kind: 'categoryToolbox',
    contents: [
      {kind: 'category', name: '%{BKY_DUET_CAT_TURTLE}', categorystyle: 'turtle_category', contents: [
        b('turtle_forward', {DISTANCE: shadowNumber(100)}), b('turtle_backward', {DISTANCE: shadowNumber(50)}),
        b('turtle_left', {ANGLE: shadowNumber(90)}), b('turtle_right', {ANGLE: shadowNumber(90)}),
        b('turtle_penup'), b('turtle_pendown'), b('turtle_circle', {RADIUS: shadowNumber(50)}), b('turtle_arc', {RADIUS: shadowNumber(50), EXTENT: shadowNumber(180)}),
        b('turtle_goto', {X: shadowNumber(0), Y: shadowNumber(0)}), b('turtle_setheading', {ANGLE: shadowNumber(90)}), b('turtle_home'),
        b('turtle_speed'), b('turtle_hide'), b('turtle_show'), b('turtle_clear'), b('turtle_xcor'), b('turtle_ycor'), b('turtle_heading')
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_PEN}', categorystyle: 'pen_category', contents: [
        b('turtle_pencolor', {COLOUR: shadowColour('red')}), b('turtle_pensize', {WIDTH: shadowNumber(4)}),
        b('turtle_fill', {COLOUR: shadowColour('yellow')}), b('turtle_fillcolor', {COLOUR: shadowColour('yellow')}), b('turtle_begin_fill'), b('turtle_end_fill'),
        b('turtle_color', {COLOUR: shadowColour('blue')}), b('turtle_dot', {SIZE: shadowNumber(20), COLOUR: shadowColour('red')}),
        b('turtle_write', {TEXT: shadowText('Hello')}), b('turtle_bgcolor', {COLOUR: shadowColour('skyblue')}), b('turtle_colour'), b('turtle_random_colour')
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_LOOPS}', categorystyle: 'loop_category', contents: [
        b('controls_repeat_ext', {TIMES: shadowNumber(4)}), b('controls_for', {FROM: shadowNumber(1), TO: shadowNumber(10), BY: shadowNumber(1)}),
        b('controls_whileUntil'), b('controls_forEach'), b('controls_flow_statements')
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_LOGIC}', categorystyle: 'logic_category', contents: [
        b('controls_if'), {kind: 'block', type: 'controls_if', extraState: {hasElse: true}}, b('logic_compare'), b('logic_operation'), b('logic_negate'), b('logic_boolean')
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_MATH}', categorystyle: 'math_category', contents: [
        b('math_number'), b('math_arithmetic', {A: shadowNumber(1), B: shadowNumber(1)}), b('math_random_int', {FROM: shadowNumber(1), TO: shadowNumber(100)}),
        b('math_modulo', {DIVIDEND: shadowNumber(10), DIVISOR: shadowNumber(3)}), b('math_round', {NUM: shadowNumber(3.5)}), b('math_single', {NUM: shadowNumber(9)})
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_TEXT}', categorystyle: 'text_category', contents: [
        b('text_print', {TEXT: shadowText('Namaste!')}), b('text'), b('text_join'), b('text_prompt_ext', {TEXT: shadowText('What is your name?')}), b('text_length', {VALUE: shadowText('DUET')})
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_LISTS}', categorystyle: 'list_category', contents: [
        b('lists_create_with'), b('py_list_item', {INDEX: shadowNumber(0)}), b('lists_length'),
        {kind: 'block', type: 'lists_getIndex', fields: {MODE: 'GET', WHERE: 'RANDOM'}}, b('controls_forEach'),
        b('py_list_append', {ITEM: shadowNumber(10)}), b('py_list_math')
      ]},
      {kind: 'category', name: '%{BKY_DUET_CAT_VARIABLES}', categorystyle: 'variable_category', custom: 'VARIABLE'},
      {kind: 'category', name: '%{BKY_DUET_CAT_FUNCTIONS}', categorystyle: 'procedure_category', custom: 'PROCEDURE'}
    ]
  };
}

export const BLOCK_COLOURS = {turtle: '#0f9a76', pen: '#e0603a', loop: '#e39b12', logic: '#4d6fd6', math: '#2f93d1', text: '#7b5cc4', list: '#c64382', variable: '#ef7f1a', procedure: '#a54bbd', raw: '#5f6f69', note: '#9a7a22'};

export function makeTheme(Blockly) {
  const style = colour => ({colourPrimary: colour});
  const c = BLOCK_COLOURS;
  return Blockly.Theme.defineTheme('duetblox-python', {
    base: Blockly.Themes.Classic,
    blockStyles: {
      turtle_blocks: style(c.turtle), pen_blocks: style(c.pen), loop_blocks: style(c.loop), logic_blocks: style(c.logic), math_blocks: style(c.math),
      text_blocks: style(c.text), list_blocks: style(c.list), variable_blocks: style(c.variable), variable_dynamic_blocks: style(c.variable), procedure_blocks: style(c.procedure),
      raw_blocks: style(c.raw), note_blocks: style(c.note)
    },
    categoryStyles: {
      turtle_category: {colour: c.turtle}, pen_category: {colour: c.pen}, loop_category: {colour: c.loop}, logic_category: {colour: c.logic}, math_category: {colour: c.math},
      text_category: {colour: c.text}, list_category: {colour: c.list}, variable_category: {colour: c.variable}, procedure_category: {colour: c.procedure}
    },
    componentStyles: {workspaceBackgroundColour: '#f6faf7', toolboxBackgroundColour: '#ffffff', toolboxForegroundColour: '#243c35', flyoutBackgroundColour: '#e9f2ec', flyoutForegroundColour: '#243c35', flyoutOpacity: 0.97, scrollbarColour: '#a9c2b4', scrollbarOpacity: 0.7, insertionMarkerColour: '#163f33', insertionMarkerOpacity: 0.3},
    fontStyle: {family: "'DM Sans', 'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', sans-serif", weight: '600', size: 12},
    startHats: false
  });
}

// Generates Python for a saved workspace state without showing it (used for
// targets, block counts and tests).
export function codeFromState(Blockly, pythonGenerator, state) {
  const workspace = new Blockly.Workspace();
  try {
    Blockly.Events.disable();
    try {Blockly.serialization.workspaces.load(state, workspace);} finally {Blockly.Events.enable();}
    return {...generatePython(workspace, pythonGenerator), blocks: countBlocks(workspace)};
  } finally {
    workspace.dispose();
  }
}

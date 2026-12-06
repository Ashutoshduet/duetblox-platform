// DUETBlox KG picture course – 43 lessons: a warm-up and seven picture units for Nursery, LKG and UKG.
// Our own lessons, scenes and stories (Indian everyday themes). Every lesson has a picture goal (played from our
// own solution), a small palette, a real task checked by engine.js, and test programs (partly right and wrong) that
// src/kg/engine.test.js runs for every lesson.
const R = (n = 1) => ({type: 'right', value: n}), L = (n = 1) => ({type: 'left', value: n});
const U = (n = 1) => ({type: 'up', value: n}), D = (n = 1) => ({type: 'down', value: n});
const B = (type) => ({type}), S = (choice) => ({type: 'sound', choice}), C = (choice) => ({type: 'color', choice});
const SAY = (choice) => ({type: 'say', choice}), MSG = (choice) => ({type: 'message', choice});
const rep = (n, ...children) => ({type: 'repeat', value: n, children});
const zuni = (x, y) => ({id: 'hero', art: 'zuni', x, y});
const flag = [{actor: 'hero', trigger: 'flag'}];
const P = {
  rl: [R(), L()], rlud: [R(), L(), U(), D()], ud: [U(), D()],
};

export const UNITS = [
  {id: 'w', n: 0, icon: 'hand', color: '#8b5cf6', level: 'nursery'},
  {id: 'u1', n: 1, icon: 'arrows', color: '#3b82f6', level: 'nursery'},
  {id: 'u2', n: 2, icon: 'story', color: '#14b8a6', level: 'nursery'},
  {id: 'u3', n: 3, icon: 'loop', color: '#f59e0b', level: 'lkg'},
  {id: 'u4', n: 4, icon: 'music', color: '#ec4899', level: 'lkg'},
  {id: 'u5', n: 5, icon: 'count', color: '#22c55e', level: 'ukg'},
  {id: 'u6', n: 6, icon: 'tap', color: '#ef6c35', level: 'ukg'},
  {id: 'u7', n: 7, icon: 'magic', color: '#a855f7', level: 'ukg'},
];

export const LESSONS = [
  // ---------- Warm-up: using the tablet ----------
  {id: 'w1', unit: 'w', icon: 'balloon', kind: 'tap',
    scene: {cols: 5, rows: 3, bg: 'sky', actors: [zuni(0, 2)], taps: [{kind: 'balloon', x: 1, y: 0}, {kind: 'balloon', x: 3, y: 1}, {kind: 'balloon', x: 4, y: 0}]},
    strips: [], palette: [], solution: [], goal: [{popped: 3}],
    trial: ['tapcell:1,0', 'tapcell:3,1', 'tapcell:4,0'],
    check: {partial: ['tapcell:1,0', 'tapcell:3,1'], wrong: ['tapcell:0,0', 'tapcell:2,2']}},
  {id: 'w2', unit: 'w', icon: 'mango',
    scene: {cols: 3, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'tree', x: 2, y: 0}]},
    strips: flag, palette: [R()], starter: [[R()]], solution: [[R(), R()]], goal: [{reach: [2, 0]}],
    check: {partial: [[R()]], wrong: [[]]}},
  {id: 'w3', unit: 'w', icon: 'bin',
    scene: {cols: 4, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'ball', x: 2, y: 0}]},
    strips: flag, palette: [R()], starter: [[R(), R(), R()]], solution: [[R(), R()]], goal: [{reach: [2, 0]}],
    check: {partial: [[R()]], wrong: [[R(), R(), R()]]}},

  // ---------- Unit 1: move and direction ----------
  {id: 'u1-1', unit: 'u1', icon: 'tree',
    scene: {cols: 4, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'tree', x: 2, y: 0}]},
    strips: flag, palette: [R()], solution: [[R(), R()]], goal: [{reach: [2, 0]}],
    check: {partial: [[R()]], wrong: [[R(), R(), R()]]}},
  {id: 'u1-2', unit: 'u1', icon: 'ball',
    scene: {cols: 5, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'ball', x: 4, y: 0}]},
    strips: flag, palette: [R()], solution: [[R(), R(), R(), R()]], goal: [{reach: [4, 0]}],
    check: {partial: [[R(), R()]], wrong: [[]]}},
  {id: 'u1-3', unit: 'u1', icon: 'house',
    scene: {cols: 5, rows: 1, bg: 'village', actors: [zuni(4, 0)], marks: [{kind: 'house', x: 1, y: 0}]},
    strips: flag, palette: P.rl, solution: [[L(), L(), L()]], goal: [{reach: [1, 0]}],
    check: {partial: [[L(), L()]], wrong: [[R(), R(), R()]]}},
  {id: 'u1-4', unit: 'u1', icon: 'kite',
    scene: {cols: 3, rows: 4, bg: 'sky', actors: [zuni(1, 3)], marks: [{kind: 'kite', x: 1, y: 0}]},
    strips: flag, palette: [U(), D(), R()], solution: [[U(), U(), U()]], goal: [{reach: [1, 0]}],
    check: {partial: [[U(), U()]], wrong: [[D()]]}},
  {id: 'u1-5', unit: 'u1', icon: 'well',
    scene: {cols: 3, rows: 3, bg: 'village', actors: [zuni(1, 0)], marks: [{kind: 'well', x: 1, y: 2}]},
    strips: flag, palette: P.ud, solution: [[D(), D()]], goal: [{reach: [1, 2]}],
    check: {partial: [[D()]], wrong: [[U()]]}},
  {id: 'u1-6', unit: 'u1', icon: 'school',
    scene: {cols: 4, rows: 3, bg: 'school', actors: [zuni(0, 2)], marks: [{kind: 'school', x: 2, y: 0}]},
    strips: flag, palette: P.rlud, solution: [[R(), R(), U(), U()]], goal: [{reach: [2, 0]}],
    check: {partial: [[R(), R()]], wrong: [[U(), U(), U()]], also: [[U(), U(), R(), R()]]}},

  // ---------- Unit 2: sequence and story order ----------
  {id: 'u2-1', unit: 'u2', icon: 'brush',
    scene: {cols: 3, rows: 2, bg: 'village', actors: [zuni(0, 1)], marks: [{kind: 'bed', x: 0, y: 1}, {kind: 'brush', x: 1, y: 1}, {kind: 'plate', x: 2, y: 1}, {kind: 'bag', x: 2, y: 0}]},
    strips: flag, palette: P.rlud, solution: [[R(), R(), U()]], goal: [{visit: [[1, 1], [2, 1], [2, 0]]}, {reach: [2, 0]}],
    check: {partial: [[R(), R()]], wrong: [[U(), R(), R()]]}},
  {id: 'u2-2', unit: 'u2', icon: 'rock',
    scene: {cols: 3, rows: 2, bg: 'meadow', actors: [zuni(0, 1)], marks: [{kind: 'flower', x: 2, y: 0}], rocks: [{kind: 'rock', x: 0, y: 0}, {kind: 'rock', x: 1, y: 0}]},
    strips: flag, palette: P.rlud, starter: [[U(), R(), R()]], solution: [[R(), R(), U()]], goal: [{reach: [2, 0]}],
    check: {partial: [[R(), R()]], wrong: [[U(), R(), R()]]}},
  {id: 'u2-3', unit: 'u2', icon: 'can',
    scene: {cols: 3, rows: 2, bg: 'garden', actors: [zuni(0, 1)], items: [{kind: 'can', x: 2, y: 1}], marks: [{kind: 'sprout', x: 1, y: 0}]},
    strips: flag, palette: P.rlud, solution: [[R(), R(), U(), L()]], goal: [{visit: [[2, 1], [1, 0]]}, {reach: [1, 0]}],
    check: {partial: [[R(), R()]], wrong: [[U(), R()]]}},
  {id: 'u2-4', unit: 'u2', icon: 'auto',
    scene: {cols: 4, rows: 2, bg: 'road', actors: [{id: 'hero', art: 'auto', x: 0, y: 0}], marks: [{kind: 'person', x: 1, y: 0}, {kind: 'market', x: 3, y: 1}]},
    strips: flag, palette: P.rlud, solution: [[R(), R(), R(), D()]], goal: [{visit: [[1, 0], [3, 1]]}, {reach: [3, 1]}],
    check: {partial: [[R()]], wrong: [[D(), R(), R(), R()]], also: [[R(), D(), R(), R()]]}},
  {id: 'u2-5', unit: 'u2', icon: 'dance',
    scene: {cols: 3, rows: 1, bg: 'stage', actors: [zuni(1, 0)]},
    strips: flag, palette: [B('hop'), B('spin')], solution: [[B('hop'), B('spin'), B('hop')]], goal: [{actions: ['hop', 'spin', 'hop']}],
    check: {partial: [[B('hop'), B('spin')]], wrong: [[B('spin'), B('hop'), B('hop')]]}},
  {id: 'u2-6', unit: 'u2', icon: 'bus',
    scene: {cols: 4, rows: 2, bg: 'road', actors: [{id: 'hero', art: 'bus', x: 0, y: 0}], marks: [{kind: 'busstop', x: 2, y: 0}, {kind: 'school', x: 3, y: 1}]},
    strips: flag, palette: P.rlud, solution: [[R(), R(), D(), R()]], goal: [{visit: [[2, 0], [3, 1]]}, {reach: [3, 1]}],
    check: {partial: [[R(), R()]], wrong: [[D(), R(), R(), R()]]}},

  // ---------- Unit 3: repeat (loops) ----------
  {id: 'u3-1', unit: 'u3', icon: 'frog', mustUse: ['repeat'],
    scene: {cols: 3, rows: 1, bg: 'pond', actors: [{id: 'hero', art: 'frog', x: 1, y: 0}]},
    strips: flag, palette: [B('hop'), B('spin'), rep(3)], solution: [[rep(3, B('hop'))]], goal: [{actions: ['hop', 'hop', 'hop']}],
    check: {partial: [[rep(2, B('hop'))]], wrong: [[B('spin')]], also: [[B('hop'), B('hop'), B('hop')]]}},
  {id: 'u3-2', unit: 'u3', icon: 'tree', mustUse: ['repeat'], loopNumber: true,
    scene: {cols: 5, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'tree', x: 4, y: 0}]},
    strips: flag, palette: [R(), L(), rep(2)], solution: [[rep(4, R())]], goal: [{reach: [4, 0]}],
    check: {partial: [[rep(2, R())]], wrong: [[rep(4, L())]]}},
  {id: 'u3-3', unit: 'u3', icon: 'drum', mustUse: ['repeat'],
    scene: {cols: 3, rows: 1, bg: 'stage', actors: [zuni(1, 0)]},
    strips: flag, palette: [S('drum'), S('clap'), rep(2)], solution: [[rep(2, S('drum'), S('clap'))]], goal: [{sounds: ['drum', 'clap', 'drum', 'clap']}],
    check: {partial: [[S('drum'), S('clap')]], wrong: [[S('clap'), S('drum')]]}},
  {id: 'u3-4', unit: 'u3', icon: 'stairs', mustUse: ['repeat'],
    scene: {cols: 4, rows: 4, bg: 'sky', actors: [zuni(0, 3)], marks: [{kind: 'kite', x: 3, y: 0}],
      rocks: [{kind: 'bush', x: 0, y: 2}, {kind: 'bush', x: 2, y: 3}, {kind: 'bush', x: 1, y: 1}, {kind: 'bush', x: 3, y: 2}, {kind: 'bush', x: 2, y: 0}]},
    strips: flag, palette: [R(), U(), rep(3)], solution: [[rep(3, R(), U())]], goal: [{reach: [3, 0]}],
    check: {partial: [[rep(2, R(), U())]], wrong: [[rep(3, U(), R())]]}},
  {id: 'u3-5', unit: 'u3', icon: 'diya', mustUse: ['repeat'],
    scene: {cols: 5, rows: 1, bg: 'night', actors: [zuni(0, 0)], items: [1, 2, 3, 4].map((x) => ({kind: 'diya', x, y: 0}))},
    strips: flag, palette: [R(), B('light'), rep(4)], solution: [[rep(4, R(), B('light'))]], goal: [{lit: 4}],
    check: {partial: [[rep(2, R(), B('light'))]], wrong: [[rep(4, R())]]}},
  {id: 'u3-6', unit: 'u3', icon: 'dance', mustUse: ['repeat'],
    scene: {cols: 3, rows: 1, bg: 'stage', actors: [zuni(1, 0)]},
    strips: flag, palette: [B('hop'), B('spin'), rep(3)], solution: [[rep(3, B('hop'), B('spin'))]], goal: [{actions: ['hop', 'spin', 'hop', 'spin', 'hop', 'spin']}],
    check: {partial: [[rep(2, B('hop'), B('spin'))]], wrong: [[B('hop'), B('hop'), B('hop')]]}},

  // ---------- Unit 4: sounds and colours ----------
  {id: 'u4-1', unit: 'u4', icon: 'bell',
    scene: {cols: 3, rows: 1, bg: 'stage', actors: [zuni(1, 0)]},
    strips: flag, palette: [S('drum'), S('bell'), S('horn')], solution: [[S('drum'), S('drum'), S('bell')]], goal: [{sounds: ['drum', 'drum', 'bell']}],
    check: {partial: [[S('drum'), S('drum')]], wrong: [[S('bell'), S('drum'), S('drum')]]}},
  {id: 'u4-2', unit: 'u4', icon: 'cow',
    scene: {cols: 3, rows: 2, bg: 'farm', actors: [zuni(0, 1)], marks: [{kind: 'cowpen', x: 2, y: 1}, {kind: 'duckpond', x: 2, y: 0}]},
    strips: flag, palette: [R(), U(), D(), S('moo'), S('quack')], solution: [[R(), R(), S('moo'), U(), S('quack')]],
    goal: [{soundAt: [{sound: 'moo', at: [2, 1]}, {sound: 'quack', at: [2, 0]}]}],
    check: {partial: [[R(), R(), S('moo')]], wrong: [[S('moo'), S('quack')]]}},
  {id: 'u4-3', unit: 'u4', icon: 'paint',
    scene: {cols: 3, rows: 1, bg: 'courtyard', actors: [zuni(0, 0)], marks: [{kind: 'dots', x: 1, y: 0, color: 'red'}]},
    strips: flag, palette: [R(), L(), C('red'), C('yellow'), B('paint')], solution: [[R(), C('red'), B('paint')]], goal: [{paint: [[1, 0, 'red']]}],
    check: {partial: [[R(), B('paint')]], wrong: [[C('red'), B('paint')]], also: [[C('red'), R(), B('paint')]]}},
  {id: 'u4-4', unit: 'u4', icon: 'rangoli',
    scene: {cols: 3, rows: 1, bg: 'courtyard', actors: [zuni(0, 0)], marks: [{kind: 'dots', x: 0, y: 0, color: 'yellow'}, {kind: 'dots', x: 1, y: 0, color: 'pink'}]},
    strips: flag, palette: [R(), C('yellow'), C('pink'), B('paint')], solution: [[C('yellow'), B('paint'), R(), C('pink'), B('paint')]], goal: [{paint: [[0, 0, 'yellow'], [1, 0, 'pink']]}],
    check: {partial: [[C('yellow'), B('paint')]], wrong: [[C('pink'), B('paint'), R(), C('yellow'), B('paint')]]}},
  {id: 'u4-5', unit: 'u4', icon: 'path',
    scene: {cols: 5, rows: 1, bg: 'garden', trail: true, actors: [zuni(0, 0)], marks: [{kind: 'house', x: 4, y: 0}]},
    strips: flag, palette: [R(), C('green'), C('blue'), rep(4)], solution: [[C('green'), rep(4, R())]], goal: [{paint: [0, 1, 2, 3, 4].map((x) => [x, 0, 'green'])}],
    check: {partial: [[C('green'), rep(2, R())]], wrong: [[rep(4, R())]], also: [[C('green'), R(), R(), R(), R()]]}},
  {id: 'u4-6', unit: 'u4', icon: 'peacock',
    scene: {cols: 3, rows: 1, bg: 'garden', actors: [{id: 'hero', art: 'peacock', x: 1, y: 0}]},
    strips: flag, palette: [S('bell'), S('drum'), B('hop'), B('spin')], solution: [[S('bell'), S('drum'), S('bell'), B('hop')]],
    goal: [{actions: ['sound:bell', 'sound:drum', 'sound:bell', 'hop']}],
    check: {partial: [[S('bell'), S('drum'), S('bell')]], wrong: [[B('hop'), S('bell'), S('drum'), S('bell')]]}},

  // ---------- Unit 5: counting and shapes (numbers on the blocks) ----------
  {id: 'u5-1', unit: 'u5', icon: 'ball', numbers: true,
    scene: {cols: 5, rows: 1, bg: 'meadow', actors: [zuni(0, 0)], marks: [{kind: 'ball', x: 3, y: 0}]},
    strips: flag, palette: [R(), L()], solution: [[R(3)]], goal: [{reach: [3, 0]}],
    check: {partial: [[R(2)]], wrong: [[L(3)]], also: [[R(), R(), R()]]}},
  {id: 'u5-2', unit: 'u5', icon: 'kite', numbers: true,
    scene: {cols: 4, rows: 3, bg: 'sky', actors: [zuni(0, 2)], marks: [{kind: 'kite', x: 3, y: 0}], rocks: [{kind: 'bush', x: 1, y: 2}]},
    strips: flag, palette: P.rlud, solution: [[U(2), R(3)]], goal: [{reach: [3, 0]}],
    check: {partial: [[U(2)]], wrong: [[R(3), U(2)]]}},
  {id: 'u5-3', unit: 'u5', icon: 'basket', numbers: true,
    scene: {cols: 6, rows: 1, bg: 'orchard', actors: [zuni(0, 0)], items: [1, 2, 3, 4, 5].map((x) => ({kind: 'mango', x, y: 0})), card: {kind: 'mango', n: 4}},
    strips: flag, palette: [R(), L()], solution: [[R(4)]], goal: [{collect: {kind: 'mango', count: 4, exact: true}}],
    check: {partial: [[R(2)]], wrong: [[L(1)]], over: [[R(5)]]}},
  {id: 'u5-4', unit: 'u5', icon: 'square', numbers: true,
    scene: {cols: 4, rows: 4, bg: 'courtyard', trail: true, startColor: 'blue', actors: [zuni(0, 0)], marks: [{kind: 'outline', x: 0, y: 0, w: 3, h: 3}]},
    strips: flag, palette: P.rlud, solution: [[R(2), D(2), L(2), U(2)]],
    goal: [{paint: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]].map(([x, y]) => [x, y, 'blue'])}, {reach: [0, 0]}],
    check: {partial: [[R(2), D(2)]], wrong: [[D(3), R(3)]]}},
  {id: 'u5-5', unit: 'u5', icon: 'flower', numbers: true, mustUse: ['repeat'],
    scene: {cols: 5, rows: 1, bg: 'courtyard', startColor: 'pink', actors: [zuni(0, 0)], card: {kind: 'flower', n: 3}},
    strips: flag, palette: [R(), B('paint'), rep(2)], solution: [[rep(3, R(), B('paint'))]], goal: [{paint: [[1, 0, 'pink'], [2, 0, 'pink'], [3, 0, 'pink']]}],
    check: {partial: [[rep(2, R(), B('paint'))]], wrong: [[rep(4, R(), B('paint'))]]}},
  {id: 'u5-6', unit: 'u5', icon: 'rectangle', numbers: true,
    scene: {cols: 5, rows: 3, bg: 'courtyard', trail: true, startColor: 'orange', actors: [zuni(0, 0)], marks: [{kind: 'outline', x: 0, y: 0, w: 4, h: 3}]},
    strips: flag, palette: P.rlud, solution: [[R(3), D(2), L(3), U(2)]],
    goal: [{paint: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2], [0, 1]].map(([x, y]) => [x, y, 'orange'])}, {reach: [0, 0]}],
    check: {partial: [[R(3), D(2)]], wrong: [[R(2), D(2), L(2), U(2)]]}},

  // ---------- Unit 6: cause and effect (events) ----------
  {id: 'u6-1', unit: 'u6', icon: 'drum', numbers: true,
    scene: {cols: 3, rows: 1, bg: 'stage', actors: [{id: 'drum', art: 'drum', x: 1, y: 0}]},
    strips: [{actor: 'drum', trigger: 'tap'}], palette: [S('drum'), S('bell'), S('clap')], solution: [[S('drum'), S('drum')]],
    trial: ['tap:drum'], goal: [{onEvent: 'tap', actor: 'drum', actions: ['sound:drum', 'sound:drum']}],
    check: {partial: [[S('drum')]], wrong: [[S('bell')]]}},
  {id: 'u6-2', unit: 'u6', icon: 'cat', numbers: true,
    scene: {cols: 3, rows: 1, bg: 'village', actors: [{id: 'cat', art: 'cat', x: 1, y: 0}]},
    strips: [{actor: 'cat', trigger: 'tap'}], palette: [B('hop'), B('spin'), S('meow'), S('drum')], solution: [[B('hop'), S('meow')]],
    trial: ['tap:cat'], goal: [{onEvent: 'tap', actor: 'cat', actions: ['hop', 'sound:meow']}],
    check: {partial: [[B('hop')]], wrong: [[B('spin')]]}},
  {id: 'u6-3', unit: 'u6', icon: 'parrot', numbers: true,
    scene: {cols: 4, rows: 1, bg: 'farm', actors: [{id: 'parrot', art: 'parrot', x: 0, y: 0}, {id: 'cow', art: 'cow', x: 3, y: 0}]},
    strips: [{actor: 'parrot', trigger: 'tap'}, {actor: 'cow', trigger: 'tap'}], palette: [SAY('hello'), S('moo'), S('quack'), B('hop')],
    solution: [[SAY('hello')], [S('moo')]], trial: ['tap:parrot', 'tap:cow'],
    goal: [{onEvent: 'tap', actor: 'parrot', actions: ['say:hello']}, {onEvent: 'tap', actor: 'cow', actions: ['sound:moo']}],
    check: {partial: [[SAY('hello')], []], wrong: [[S('moo')], [SAY('hello')]]}},
  {id: 'u6-4', unit: 'u6', icon: 'busstop', numbers: true,
    scene: {cols: 4, rows: 1, bg: 'road', actors: [{id: 'hero', art: 'bus', x: 0, y: 0}, {id: 'kid', art: 'kid', x: 3, y: 0}]},
    strips: [{actor: 'hero', trigger: 'flag'}, {actor: 'kid', trigger: 'bump'}], palette: [R(), L(), B('hop'), S('clap')],
    solution: [[R(3)], [B('hop')]], goal: [{reach: [3, 0]}, {onEvent: 'bump', actor: 'kid', actions: ['hop']}],
    check: {partial: [[R(3)], []], wrong: [[R(1)], [B('hop')]]}},
  {id: 'u6-5', unit: 'u6', icon: 'sun', numbers: true,
    scene: {cols: 4, rows: 3, bg: 'dawn', actors: [{id: 'hero', art: 'rooster', x: 0, y: 2}, {id: 'sun', art: 'sun', x: 2, y: 2}]},
    strips: [{actor: 'hero', trigger: 'flag'}, {actor: 'sun', trigger: 'message', message: 'orange'}], palette: [S('crow'), MSG('orange'), U(), D()],
    solution: [[S('crow'), MSG('orange')], [U(2)]],
    goal: [{reach: [2, 0], actor: 'sun'}, {order: [['hero', 'sound:crow'], ['sun', 'move']]}],
    check: {partial: [[S('crow'), MSG('orange')], []], wrong: [[S('crow')], [U(2)]]}},
  {id: 'u6-6', unit: 'u6', icon: 'rabbit', numbers: true,
    scene: {cols: 3, rows: 1, bg: 'garden', actors: [{id: 'rabbit', art: 'rabbit', x: 1, y: 0}]},
    strips: [{actor: 'rabbit', trigger: 'tap'}], palette: [B('hide'), B('show'), B('wait'), B('hop')], solution: [[B('hide'), B('wait'), B('show')]],
    trial: ['tap:rabbit'], goal: [{onEvent: 'tap', actor: 'rabbit', kinds: ['hide', 'show'], actions: ['hide', 'show']}],
    check: {partial: [[B('hide')]], wrong: [[B('show')]]}},

  // ---------- Unit 7: make your own story (more than one right answer) ----------
  {id: 'u7-1', unit: 'u7', icon: 'market', numbers: true,
    scene: {cols: 4, rows: 3, bg: 'road', actors: [{id: 'hero', art: 'auto', x: 0, y: 2}], marks: [{kind: 'market', x: 3, y: 0}], rocks: [{kind: 'rock', x: 1, y: 1}]},
    strips: flag, palette: [...P.rlud, S('horn'), S('bell'), B('hop')], solution: [[R(3), U(2), S('horn')]],
    goal: [{reach: [3, 0]}, {soundAt: [{sound: 'horn', at: [3, 0]}]}],
    check: {partial: [[R(3), U(2)]], wrong: [[S('horn')]], also: [[U(2), R(3), S('horn')]]}},
  {id: 'u7-2', unit: 'u7', icon: 'peacock', numbers: true,
    scene: {cols: 3, rows: 1, bg: 'garden', actors: [{id: 'hero', art: 'peacock', x: 1, y: 0}]},
    strips: flag, palette: [B('hop'), B('spin'), B('grow'), B('shrink'), S('bell'), S('drum'), rep(2)], solution: [[rep(3, B('hop'), B('spin')), S('bell')]],
    goal: [{dance: 3}, {anySound: 1}, {usesRepeat: true}],
    check: {partial: [[B('hop'), B('spin')]], wrong: [[]], also: [[rep(2, B('grow'), B('shrink')), S('drum')]]}},
  {id: 'u7-3', unit: 'u7', icon: 'diya', numbers: true,
    scene: {cols: 4, rows: 3, bg: 'night', actors: [zuni(0, 0)], items: [{kind: 'diya', x: 2, y: 0}, {kind: 'diya', x: 2, y: 2}, {kind: 'diya', x: 0, y: 2}]},
    strips: flag, palette: [...P.rlud, B('light')], solution: [[R(2), B('light'), D(2), B('light'), L(2), B('light')]], goal: [{lit: 3}],
    check: {partial: [[R(2), B('light')]], wrong: [[B('light')]], also: [[D(2), B('light'), R(2), B('light'), U(2), B('light')]]}},
  {id: 'u7-4', unit: 'u7', icon: 'friends', numbers: true,
    scene: {cols: 4, rows: 2, bg: 'farm', actors: [zuni(0, 1), {id: 'parrot', art: 'parrot', x: 1, y: 0}, {id: 'cow', art: 'cow', x: 3, y: 0}]},
    strips: [{actor: 'hero', trigger: 'flag'}, {actor: 'parrot', trigger: 'tap'}, {actor: 'cow', trigger: 'tap'}],
    palette: [R(), L(), B('hop'), B('spin'), S('bell'), S('moo'), SAY('heart'), SAY('hello')],
    solution: [[R(2), S('bell')], [B('hop'), SAY('heart')], [S('moo'), B('spin')]],
    trial: ['flag', 'tap:parrot', 'tap:cow'],
    goal: [{moved: 1, trigger: 'flag'}, {onEvent: 'tap', actor: 'parrot', atLeast: 2}, {onEvent: 'tap', actor: 'cow', atLeast: 2}],
    check: {partial: [[R(2), S('bell')], [], []], wrong: [[], [], []]}},
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id) || null;
export const unitLessons = (unitId) => LESSONS.filter((l) => l.unit === unitId);
/** Free play after a lesson: the same picture place, every block of the unit (and the ones before), no checking. */
export function freePalette(lesson) {
  const upto = UNITS.findIndex((u) => u.id === lesson.unit);
  const seen = new Map();
  for (const p of lesson.palette) seen.set(p.type + ':' + (p.choice || ''), p);
  for (const l of LESSONS) {
    if (UNITS.findIndex((u) => u.id === l.unit) > upto) continue;
    if (l.unit !== lesson.unit && l.unit !== UNITS[Math.max(0, upto - 1)].id) continue;
    for (const p of l.palette) { const key = p.type + ':' + (p.choice || ''); if (!seen.has(key)) seen.set(key, p); }
  }
  // a few fun pictures for every free play: jump, spin, a drum and a heart
  for (const p of [B('hop'), B('spin'), S('drum'), SAY('heart')]) { const key = p.type + ':' + (p.choice || ''); if (!seen.has(key)) seen.set(key, p); }
  return [...seen.values()].slice(0, 14);
}

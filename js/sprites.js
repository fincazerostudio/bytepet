/*
  sprites.js - THE DRAWINGS
  -------------------------
  Each picture is made of text. One letter is one dot on the screen:
    #  dark     +  grey     o  blank, but hides what is behind it     .  see-through
  Creatures are symmetrical, so only the LEFT half is drawn here. The code in
  screen.js mirrors it. ink holds the two colours used in the sticker album.
  Change a letter, refresh the page, and the pet changes.
*/
const SPRITES = {
  egg: { ink: ['#fff3d6', '#ff8a5c'], half: [
    '......###', '....##ooo', '...#ooooo', '..#oooo++', '..#ooo+++', '.#oooo+++', '.#ooooo++',
    '.#ooooooo', '#oo+ooooo', '#o+++oooo', '#o+++oooo', '#oo+ooo++', '#oooooo++', '#oooooooo',
    '.#ooooooo', '.#ooooooo', '..#oooooo', '...##oooo', '.....####'] },

  bit: { ink: ['#ffffff', '#ff9db8'], eyes: 4, gap: 2, small: true, half: [
    '....###', '..##ooo', '.#ooooo', '#oooooo', '#oooooo', '#oooooo', '#o+oooo', '#oooooo', '.#ooooo', '..#####'] },

  nibble: { ink: ['#ffd84d', '#ff8f3f'], eyes: 9, gap: 3, half: [
    '........#', '.......#+', '.......#+', '........#', '.....####', '...##oooo', '..#oooooo', '.#ooooooo',
    '.#ooooooo', '#oooooooo', '#oooooooo', '#oooooooo', '#o++ooooo', '#o++ooooo', '.#ooooooo', '..##ooooo',
    '....#####', '...###...'] },

  byte: { ink: ['#ffb0c4', '#e8557f'], eyes: 7, gap: 4, half: [
    '..##......', '.#++#.....', '.#+++#....', '.#+++o####', '..#ooooooo', '.#oooooooo', '#ooooooooo', '#ooooooooo',
    '#ooooooooo', '#ooooooooo', '#o++oooooo', '.#++oooooo', '..##oooooo', '...#######', '..#ooooo++', '.#+oooo+++',
    '.#+oooo+++', '..##oooo++', '...#oooooo', '...#######', '...####...'] },

  cache: { ink: ['#ffe2c2', '#7a4a2b'], eyes: 8, gap: 4, half: [
    '....#..#..', '...#+##+#.', '.#.#+++++#', '#+##++++++', '.#++++++++', '.#++++#+++', '#+++##o#++', '#+##oooo##',
    '##oooooooo', '#ooooooooo', '#ooooooooo', '#o++oooooo', '.#++oooooo', '..#ooooooo', '..########', '.#++oo++++',
    '.#o+oo++++', '..##oo++++', '...#oooooo', '...#######', '..####....'] },

  packet: { ink: ['#fdf6e3', '#e2483d'], eyes: 9, gap: 4, half: [
    '............', '..##########', '..##oooooooo', '..#o##oooooo', '..#ooo##oooo', '##.#oooo##oo', '#+##oooooo##',
    '#++#oooooooo', '#o+#oooooooo', '#++#oooooooo', '#o+#oooooooo', '.#+#oooooooo', '.#o#o++ooooo', '..##o++ooooo',
    '..#ooooooooo', '..#ooooooooo', '..##########', '.....#o#....', '.....#o#....', '....####....'] },

  patch: { ink: ['#d9a066', '#8f5a2f'], eyes: 7, gap: 4, half: [
    '..###......', '.#+++#.....', '#++o++#####', '#+oo#oooooo', '.###ooooooo', '..#oooooooo', '.#ooooooooo', '.#ooooooooo',
    '.#ooooooooo', '.#ooooooooo', '.#o++oooooo', '.#o++oooooo', '..#oooooooo', '...########', '..#oo+ooooo', '.#+oo++oo++',
    '.#+ooo++o++', '.#++ooo++++', '..##oo++o++', '...#o++oooo', '...########', '..#####....'] },

  daemon: { ink: ['#ffc9b0', '#d42a3c'], eyes: 9, gap: 4, half: [
    '.#.........', '#+#........', '#++#.......', '#+++#.#####', '.#+++#+++++', '..###++++++', '..#++++++++', '.#+++++++++',
    '.#++ooo++++', '.#+ooooo+oo', '.#+oooooooo', '.#+oooooooo', '.#+oooooooo', '..#ooooooo#', '...##oooooo', '....#######',
    '..##+++++++', '.#++#+++ooo', '.#++#+++ooo', '..##.#+++oo', '.....######', '....####...'] },

  guardian: { ink: ['#ffe0bd', '#2f7fd1'], eyes: 9, gap: 4, half: [
    '..........##', '.......###++', '.....##+++++', '....#+++++++', '...#++++++++', '..#+++++++++', '..##########',
    '.#oooooooooo', '#ooooooooooo', '#ooooooooooo', '#ooooooooooo', '#ooooooooooo', '#o++oooooooo', '.#++oooooooo',
    '..##oooooooo', '..##########', '.#+ooo#+++++', '.#++oo#++++o', '..##oo#+++oo', '...#oo#++++o', '...#ooo#++++',
    '...#oooo##++', '....########', '....####....'] },

  kernel: { ink: ['#ffd23f', '#f39a1e'], eyes: 8, gap: 3, half: [
    '.....###...', '....#ooo##.', '..##ooooo##', '.#ooooooooo', '#oooooooooo', '#oooooooooo', '.#ooooooooo',
    '.#ooooooooo', '#oooooooooo', '#oooooooooo', '#oooooooooo', '#o++ooooooo', '.#++ooooooo', '..#oooooooo',
    '..##ooo++++', '...#oo+++++', '...#oo+++++', '....#oo++++', '....##ooooo', '......#####', '.....####..'] },

  glitch: { ink: ['#a8f0dc', '#e23fa0'], eyes: 8, gap: 4, half: [
    '.#........', '#+#.....##', '.#+#..##oo', '..#+##oooo', '..#ooooooo', '.#oooooooo', '#ooooooooo', '#ooooooooo',
    '#ooooooooo', '#ooooooooo', '#o+o+ooooo', '.#+o+ooooo', '..#ooooooo', '...#######', '..#oo+oo+o', '.#+ooo+oo+',
    '.#+oo+oo+o', '..##oo+oo+', '...#oooooo', '...#######', '...##.#...'] },

  root: { ink: ['#e8c9a0', '#4f9a4a'], eyes: 10, gap: 4, half: [
    '....##....##', '...#++#..#++', '...#+++##+++', '....#++++#++', '.##..#+++#++', '#++##.#++#++', '#+++#######+', '.###oooooooo',
    '..#ooooooooo', '.#oooooooooo', '.#oooooooooo', '#ooooooooooo', '#ooooooooooo', '#oo+++++oooo', '#o+++++++ooo',
    '.#++++++++++', '.#++++++++++', '..#+++++++++', '..##++++++++', '...#o#++++++', '...#oo#+++++', '..#ooo##++++',
    '.#oo#ooo##++', '#####o##..##', '....###.....'] },
};

// These are drawn in full, not mirrored.
const PROPS = {
  poop: ['...#...', '..#o#..', '.#oo+#.', '.#o++#.', '#oo+++#', '#######'],
  meal: ['...oo.oo...', '..#######..', '.#oo+oo+o#.', '###########', '.#+++++++#.', '..#+++++#..', '...#####...'],
  snack: ['..####..', '.#oo#o#.', '#o#oooo#', '#oooo#o#', '#o#oooo#', '#ooo#oo#', '.#oooo#.', '..####..'],
  medicine: ['..###..', '..#+#..', '.#####.', '.#ooo#.', '.#o#o#.', '.####..', '.#o#o#.', '.#ooo#.', '.#####.'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  noHeart: ['.#.#.', '#.#.#', '#...#', '.#.#.', '..#..'],
  minis: {
    food: ['.....', '.###.', '#####', '#####', '.###.'],
    fun: ['..###', '..#.#', '..#..', '###..', '###..'],
    fuss: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  },
  bubble: ['.#########.', '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '.###oo####.', '...#o#.....', '....#......'],
  arrow: ['...#...', '..##...', '.######', '#######', '.######', '..##...', '...#...'],
  skull: ['.#####.', '#ooooo#', '#o#o#o#', '#ooooo#', '.#o#o#.', '..###..'],
  packet: ['#########', '##ooooo##', '#o#ooo#o#', '#oo#o#oo#', '#ooo#ooo#', '#########'],
  bug: ['#..#..#', '.#####.', '##+#+##', '.#####.', '##+#+##', '.#####.', '#.....#'],
  sun: ['..#..', '#...#', '..#..', '#...#', '..#..'],
  note: ['###########', '#ooooooooo#', '#o#####ooo#', '#ooooooooo#', '#o#######o#', '#ooooooooo#', '#o####oo+o#', '#oooooo+++#', '#ooooooo+o#', '###########'],
};

// Colours for the props, in the order: blank, grey, dark.
const INKS = new Map([
  [PROPS.poop, ['#d99a5b', '#a8652f', '#3a2012']],
  [PROPS.meal, ['#ffffff', '#e2483d', '#4a1512']],
  [PROPS.snack, ['#f0bd74', '#c98a45', '#5a3214']],
  [PROPS.medicine, ['#ffffff', '#e2483d', '#24505c']],
  [PROPS.heart, ['#ffffff', '#ffffff', '#f0365a']],
  [PROPS.noHeart, ['#ffffff', '#ffffff', '#b7a48c']],
  [PROPS.skull, ['#ffffff', '#c8c8d8', '#2b2440']],
  [PROPS.note, ['#ffffff', '#f0365a', '#2f7fd1']],
  [PROPS.packet, ['#fff6d8', '#ffd23f', '#1f6fb5']],
  [PROPS.bug, ['#ffffff', '#ffd23f', '#8d1f2f']],
  [PROPS.arrow, ['#ffffff', '#ffffff', '#e8532f']],
  [PROPS.minis.food, ['#ffffff', '#ffffff', '#e2483d']],
  [PROPS.minis.fun, ['#ffffff', '#ffffff', '#2f7fd1']],
  [PROPS.minis.fuss, ['#ffffff', '#ffffff', '#e8532f']],
]);

// Colour pictures for the action buttons. One letter is one dot, and COLOURS
// below says what each letter means.
const COLOURS = {
  k: '#1b1512', w: '#ffffff', r: '#f0365a', R: '#b81f42', y: '#ffd23f', o: '#ff9b2f',
  g: '#4fd07a', b: '#2f7fd1', l: '#e4e0ee', L: '#b3abc8', s: '#8d96a3',
};
const ICONS = {
  feed: ['....w..w....', '...w..w.....', '....w..w....', '..kkkkkkkk..', '.kwwwwwwwwk.', 'kwwowwwwgwwk', 'kkkkkkkkkkkk', 'krrrrrrrrrrk', '.kRRrrrrrrk.', '..kRRrrrrk..', '...kkkkkk...'],
  play: ['..kkk..kkk..', '.klllkklllk.', 'kllkllllrllk', 'klkkkllylglk', 'kllkllllbllk', 'kllllllllllk', 'kLllkkkkllLk', 'kLlk....klLk', '.kk......kk.'],
  clean: ['...kkkk.....', '..kyyyyk....', '.kyykyyk....', 'koyyyyyk..k.', 'kooyyyyk.kyk', '.kkyyyykkyyk', '..kyyyyyyyyk', '..kyyoooyyyk', '..kyyyooyyk.', '...kyyyyyk..', '....kkkkk...'],
  light: ['....kkkk....', '...kyyyyk...', '..kywwyyyk..', '..kywyyyyk..', '..kyyyyyyk..', '..kyyyyyok..', '...kyyyok...', '....kyyk....', '....kssk....', '....kssk....', '.....kk.....'],
  medicine: ['.......kkk..', '......krrrk.', '.....krwrrrk', '....krwrrrRk', '...kwrrrrRk.', '..kwwwrrRk..', '.kwwwwwRk...', 'kwwwwwlk....', 'kwwwwlk.....', '.kwllk......', '..kkk.......'],
  stats: ['..kkk..kkk..', '.krrrkkrrrk.', 'krwwrrrrrrrk', 'krwrrrrrrrRk', 'krrrrrrrrrRk', '.krrrrrrrRk.', '..krrrrrRk..', '...krrrRk...', '....krRk....', '.....kk.....'],
  scold: ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwwwwrrwwwwk', 'kwwwwrrwwwwk', 'kwwwwrrwwwwk', 'kwwwwwwwwwwk', 'kwwwwrrwwwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwk......', '...kk.......'],
  egg: ['....kkkk....', '...kwwwwk...', '..kwwwwwwk..', '..kwbwwwwk..', '.kwbbbwwwwk.', '.kwwbwwwrwk.', '.kwwwwwrrrk.', '.kwwwwwwrwk.', '..kwwgwwwk..', '...kgggwk...', '....kkkk....'],
  cookie: ['...kkkkkk...', '..koooookk..', '.koookooook.', 'kookoooookok', 'kooooookoook', 'kookooooooyk', 'koooookooyyk', '.kooooooyyk.', '..kkyyyykk..', '....kkkk....'],
  catch: ['kkkkkkkkkkkk', 'kkwwwwwwwwkk', 'kwkwwwwwwkwk', 'kwwkwwwwkwwk', 'kwwwkwwkwwwk', 'kwwwwkkwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'],
  quiz: ['...kkkkkk...', '..kyyyyyyk..', '.kyykkkkyyk.', '.kkkk..kyyk.', '......kyyk..', '.....kyyk...', '....kyyk....', '....kkkk....', '....kyyk....', '....kkkk....'],
  guess: ['..kk....kk..', '.kwk....kwk.', 'kwwkkkkkkwwk', 'kwwwwwwwwwwk', 'kwwkkkkkkwwk', '.kwk....kwk.', '..kk....kk..'],
  left: ['.....kk.....', '....kwk.....', '...kwwk.....', '..kwwwkkkkkk', '.kwwwwwwwwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwwk', '..kwwwkkkkkk', '...kwwk.....', '....kwk.....', '.....kk.....'],
  right: ['.....kk.....', '.....kwk....', '.....kwwk...', 'kkkkkkwwwk..', 'kwwwwwwwwwk.', 'kwwwwwwwwwwk', 'kwwwwwwwwwk.', 'kkkkkkwwwk..', '.....kwwk...', '.....kwk....', '.....kk.....'],
};

// A tiny 3 by 5 alphabet. Each letter is five rows of three dots.
const FONT = {};
`A.#.#.#####.##.# B##.#.###.#.###. C.###..#..#...## D##.#.##.##.###. E####..##.#..### F####..##.#..#..
G.###..#.##.#.## H#.##.#####.##.# I###.#..#..#.### J..#..#..##.#.#. K#.##.###.#.##.# L#..#..#..#..###
M#.#####.##.##.# N##.#.##.##.##.# O.#.#.##.##.#.#. P##.#.###.#..#.. Q.#.#.##.##.#.## R##.#.###.#.##.#
S.###...#...###. T###.#..#..#..#. U#.##.##.##.#### V#.##.##.##.#.#. W#.##.##.#####.# X#.##.#.#.#.##.#
Y#.##.#.#..#..#. Z###..#.#.#..### 0####.##.##.#### 1.#.##..#..#.### 2##...#.#.#..### 3##...#.#...###.
4#.##.####..#..# 5####..##...###. 6.###..####.#### 7###..#.#..#..#. 8####.#####.#### 9####.####..###.
?##...#.#.....#. !.#..#..#.....#. .............#. ,..........#.#.. :....#.....#.... +....#.###.#....
-......###...... /..#..#.#.#..#.. '.#..#......... >#...#...#.#.#..`
  .split(/\s+/).forEach((g) => { FONT[g[0]] = g.slice(1).padEnd(15, '.').match(/.../g); });

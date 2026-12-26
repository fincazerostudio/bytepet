/*
  creatures.js - THE OTHER FAMILIES
  ---------------------------------
  Four more eggs, drawn the same way as in sprites.js, with one extra letter:
    *  a third colour
  ink holds the colours in this order: blank, grey, outline, third colour.
  Which creature grows into which is decided in pet.js, under FAMILIES.
*/
const LINE = '#1b1512';

// Every egg has the same shape, in its own colours.
const EGG = SPRITES.egg.half;
Object.assign(SPRITES, {
  pawEgg: { ink: ['#ffe3b8', '#c9703a', LINE], half: EGG },
  tideEgg: { ink: ['#c9f4ff', '#2f9fd1', LINE], half: EGG },
  spookEgg: { ink: ['#d9c8ff', '#6b3fc0', LINE], half: EGG },
  starEgg: { ink: ['#3a3f7a', '#ffd23f', LINE], half: EGG },

  /* ---------- Paw family: furry animals ---------- */
  puff: { eyes: 4, gap: 3, small: true, ink: ['#fff3dc', '#ffb48a', LINE], half: [
    '...#..##', '..#o##oo', '.#oooooo', '#ooooooo', '.#oooooo', '#ooooooo', '#o++oooo', '.#oooooo', '..#o#ooo', '...#.###'] },
  kit: { eyes: 6, gap: 3, ink: ['#ffd9a0', '#f2894e', LINE, '#fff6e6'], half: [
    '.##......', '#+o#.....', '#++o#####', '#+ooooo++', '#oooooo++', '#oooooooo', '#oooooooo', '#oooooooo', '#o++ooooo',
    '.#ooooooo', '..#######', '..#oooo**', '..#oooo**', '..#ooooo*', '..##ooooo', '...######', '...###...'] },
  scamp: { eyes: 7, gap: 4, ink: ['#ff9a45', '#5a2a1c', LINE, '#fff6e6'], half: [
    '.#.........', '#+#........', '#++#.......', '#+++#.#####', '#+oo##ooooo', '#oooooooooo', '#oooooooooo', '#oooooooooo',
    '#oooooooooo', '#**ooooooo*', '.#****oo***', '..#********', '...########', '...#oooo***', '..#+ooo****', '..#+ooo****',
    '..##oooo***', '...#ooooo**', '...########', '...####....'] },
  panko: { eyes: 8, gap: 4, ink: ['#f08a2c', '#7a2e18', LINE, '#fff2d8'], half: [
    '.###........', '#***##......', '#**+*##.####', '#**++o##oooo', '.#**oooooooo', '..#ooo**oooo', '.#oooo**oooo', '.#oooooooooo',
    '#**ooooooooo', '#***oooooooo', '#****oooo***', '.#***ooo****', '..##oooo****', '....########', '...#++++++++', '..#+#+++++++',
    '..#+#+++++++', '..##++++++++', '...#++++++++', '...#########', '...#+++#....', '...####.....'] },
  mochi: { eyes: 7, gap: 4, ink: ['#ffffff', '#f2a04e', LINE, '#ff9db8'], half: [
    '.##........', '#++#.......', '#+*+#.#####', '#+**+#ooooo', '#+++ooooo++', '#++oooooo++', '#oooooooooo', '#oooooooooo',
    '#oooooooooo', '#oooooooooo', '#o**ooooooo', '.#**ooooooo', '..##ooooooo', '...########', '..#oooooooo', '.#+oooooooo',
    '.#++ooooooo', '.#+oooooooo', '..#oooooooo', '..##ooo#ooo', '...########'] },
  bandit: { eyes: 7, gap: 4, eyeInk: '#ffffff', ink: ['#b9bfca', '#3d424e', LINE, '#ffffff'], half: [
    '.##........', '#++#.......', '#+**#.#####', '.#+*##ooooo', '..#oooooooo', '.#ooooooooo', '.#**ooooooo', '#**++++++oo', '#*+++++++oo',
    '#*+++++++oo', '#**++++***o', '.#*****o***', '..##***o***', '....#######', '...#+oooooo', '..#+#oooo**', '..#+#ooo***', '..##ooooo**',
    '...#ooooooo', '...########', '...####....'] },

  /* ---------- Tide family: sea creatures ---------- */
  drip: { eyes: 6, gap: 2, small: true, ink: ['#7fd4ff', '#4aa8e8', LINE, '#e6f8ff'], half: [
    '.....#', '....#o', '...#oo', '..#ooo', '.#oooo', '#o*ooo', '#*oooo', '#ooooo', '#ooooo', '#ooooo', '.#o+++', '..####'] },
  guppy: { eyes: 5, gap: 3, ink: ['#ffcf5a', '#ff7f3f', LINE, '#ffa6a0'], half: [
    '.......###', '......#+++', '....###+++', '...#oooooo', '..#ooooooo', '###ooooooo', '#+#ooooooo', '#++ooooooo', '#+#o**oooo',
    '###ooooooo', '..#ooo++++', '...#oo++++', '....######', '.....##...'] },
  jelly: { eyes: 6, gap: 4, ink: ['#f3c4ff', '#b46be0', LINE, '#ffffff'], half: [
    '......#####', '....##ooooo', '...#oo**ooo', '..#oo*ooooo', '.#ooooooooo', '.#ooooooooo', '#oooooooooo', '#oooooooooo', '#o++ooooooo',
    '#oooooooooo', '#+o+o+o+o+o', '.##########', '..#+#.#+#.#', '..#+#.#+#.#', '...#+#.#+#.', '...#+#.#+#.', '..#+#.#+#..', '..##..##...'] },
  axel: { eyes: 6, gap: 4, ink: ['#ffc6d8', '#e84d8a', LINE, '#fff0f4'], half: [
    '##..........', '#+#.........', '.#+#..######', '##+#.#oooooo', '#++##ooooooo', '.#+#oooooooo', '####oooooooo', '#+++oooooooo',
    '.###oooooooo', '##+#o++ooooo', '#++#o++ooooo', '.##.#ooooooo', '.....#######', '....#ooooooo', '...#+#oo****', '...#+#oo****',
    '....##oo****', '.....#oooooo', '.....#######', '....###.....'] },
  inky: { eyes: 7, gap: 4, ink: ['#ff8a7a', '#d1453f', LINE, '#ffd0c4'], half: [
    '......######', '....##oooooo', '...#oo*ooooo', '..#oo**ooooo', '..#ooooooooo', '.#oooooooooo', '.#oooooooooo', '.#oooooooooo',
    '.#oooooooooo', '.#o++ooooooo', '..#ooooooooo', '..#ooooooooo', '.##ooooooooo', '#oo#oo##oo##', '#ooooo#ooo#o', '#o#oo##oo##o',
    '#+#o+##o+##o', '.#.#+#.#+#.#', '....#...#...'] },
  crabby: { eyes: 7, gap: 4, ink: ['#ff6a4a', '#c22f22', LINE, '#ffb09a'], half: [
    '.###.##.....', '#oo#o#......', '#oo#o#......', '#ooooo#.....', '.#ooo#.#####', '..#o#.#ooooo', '..#o##oooooo', '...#oooooooo',
    '...#oooooooo', '...#oooooooo', '...#o**ooooo', '...#oooooooo', '..###+++++++', '.#+#+#++++++', '.#.#+#######', '...#.#+#....',
    '......#.....'] },

  /* ---------- Spook family: friendly monsters ---------- */
  blob: { eyes: 5, gap: 3, small: true, ink: ['#8ff07a', '#4fb84a', LINE, '#e6ffd8'], half: [
    '....####', '..##oooo', '.#o**ooo', '.#o*oooo', '#ooooooo', '#ooooooo', '#ooooooo', '#+oooooo', '#++++ooo', '########'] },
  boo: { eyes: 5, gap: 3, ink: ['#ffffff', '#c3c0e6', LINE, '#ffb4d0'], half: [
    '....#####', '..##ooooo', '.#ooooooo', '.#ooooooo', '#oooooooo', '#oooooooo', '#oooooooo', '#oooooooo', '#o**ooooo', '#oooooooo',
    '#oooooooo', '#+ooooooo', '#+ooooooo', '#++oo++oo', '#o##oo##o', '.#..##..#'] },
  blink: { eyes: 5, gap: 0, one: true, ink: ['#b98bff', '#7a45d1', LINE, '#ffe9b8'], half: [
    '.#........', '#*#..#####', '#**##ooooo', '.#*ooooooo', '..#ooooooo', '.#oooooooo', '.#oooooooo', '.#oooooooo', '.#oooooooo',
    '.#oooooooo', '.#o+oooooo', '.#oooooooo', '#+#ooooooo', '#++#oooo++', '.##oooo+++', '..#ooooo++', '..########', '..####....'] },
  scorch: { eyes: 5, gap: 4, ink: ['#5fd68a', '#1f8f5a', LINE, '#ffe08a'], half: [
    '...##.......', '..#**#......', '...#**######', '....#ooooooo', '...#oooooooo', '...#oooooooo', '...#oooooooo', '...#oooooooo',
    '...#oooooooo', '...#o+oooooo', '#..#oooooo+o', '##..########', '#+#.#ooo****', '#++##oo*****', '#+++#oo*****', '#+#+#oo*****',
    '##.##ooo****', '....#ooooooo', '...#oooooooo', '...#########', '...#*#*#....'] },
  bolts: { eyes: 6, gap: 4, ink: ['#a8d88a', '#33415c', LINE, '#d5dae2'], half: [
    '..#########', '..#++++++++', '..#++++++++', '..#+o++oo++', '..#oooooooo', '..#oooooooo', '###oooooooo', '#*#oooooooo', '###oooooooo',
    '..#oooooooo', '..#oooooooo', '..#ooo+o+o+', '..#########', '.#++++++***', '#oo#+++++**', '#oo#++++++*', '.##++++++++',
    '..#++++++++', '..#########', '..#####....'] },
  bones: { eyes: 4, gap: 4, ink: ['#fbf6e6', '#c9bfa4', LINE], half: [
    '...#######', '..#ooooooo', '.#oooooooo', '#ooooooooo', '#ooooooooo', '#ooooooooo', '#ooooooooo', '#ooooooooo', '#+oooooooo',
    '.#+ooooooo', '..##oooooo', '....######', '..##.#++++', '.#o##ooooo', '#o#..#++++', '#o#.#ooooo', '.#...#++++', '....######',
    '...#oo#...', '...####...'] },

  /* ---------- Star family: from outer space ---------- */
  spark: { eyes: 5, gap: 2, small: true, ink: ['#ffe36a', '#ffb52e', LINE, '#fffbe0'], half: [
    '.......#', '......#o', '......#*', '.#####oo', '#ooooooo', '.#oooooo', '..#ooooo', '..#ooooo', '.#oooooo', '.#+oo###', '..###...'] },
  comet: { eyes: 8, gap: 3, ink: ['#bfe9ff', '#ff7a4a', LINE, '#ff9db8'], half: [
    '#........', '##..#....', '#+#.##..#', '.#+##+##+', '.#+++++++', '..#++oooo', '.#++ooooo', '.#+oooooo', '#+ooooooo', '#+ooooooo',
    '#+ooooooo', '#+o**oooo', '.#+oooooo', '.#+oooooo', '..##ooooo', '....#####'] },
  zorp: { eyes: 8, gap: 4, ink: ['#7af0c0', '#5a4fd0', LINE, '#ff86b4'], half: [
    '...##.....', '..#**#....', '..#**#....', '...##.....', '....#.####', '..###ooooo', '.#oooooooo', '#ooooooooo', '#ooooooooo',
    '#ooooooooo', '#ooooooooo', '.#o**ooooo', '..#ooooooo', '...#######', '..#+#+++++', '.#o##+++*+', '.#o##+++++', '..#.#+++++',
    '....######', '....###...'] },
  nova: { eyes: 7, gap: 3, ink: ['#ffd84d', '#ff9b2f', LINE, '#fff6c8'], half: [
    '...........#', '..........#*', '.........#**', '.........#oo', '#########ooo', '#**ooooooooo', '.#*ooooooooo', '..#ooooooooo',
    '...#oooooooo', '...#oooooooo', '...#oooooooo', '..#oo+oooooo', '..#ooooooooo', '.#*ooooooooo', '.#*ooooooooo', '.#oooooo####',
    '#ooooo##....', '######......'] },
  rover: { eyes: 8, gap: 3, eyeInk: '#7af0ff', ink: ['#e6eaf0', '#1c2f4a', LINE, '#ff5a4f'], half: [
    '..........#', '.........#*', '..........#', '..........#', '..#########', '.#ooooooooo', '.#o########', '##o#+++++++', '#*o#+++++++',
    '#*o#+++++++', '##o#+++++++', '.#o#+++++++', '.#o########', '..#########', '...#ooooooo', '.###oo**o*o', '#o##ooooooo', '#o##ooooooo',
    '.#.########', '..#+o+o+o+o', '..#########'] },
  void: { eyes: 5, gap: 4, eyeInk: '#ffffff', ink: ['#45308a', '#ff7a3d', LINE, '#ffd23f'], half: [
    '......######', '....##oooooo', '...#oooooooo', '..#ooooooooo', '..#ooooooooo', '.#oooooooooo', '.#oooooooooo', '.#oooooooooo',
    '##oooooooooo', '#*#ooooooooo', '#**#oooooooo', '#+**########', '.#++********', '..##++++++++', '..#o########', '...#oooooooo',
    '....##oooooo', '......######'] },
});

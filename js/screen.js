/*
  screen.js - THE DISPLAY
  -----------------------
  Pretends to be a cheap 1990s LCD: a grid of dots, each one blank, grey or
  dark. The room uses 64 by 51 dots so the pet looks big. Menus and games use
  80 by 64 so that words fit.

  It has two styles. "colour" is like a late 1990s handheld. "classic" is the
  grey-green 1996 look. Every colour below also says which classic tone (0 blank,
  1 grey, 2 dark) stands in for it, so one drawing works for both. We "light" dots in a list called dots[], then paint() copies
  the list to the <canvas> on the page.
*/
const Screen = (() => {
  let W = 80, H = 64, SIZE = 8;   // SIZE is canvas pixels per dot
  let FLOOR = 57;
  const TONE = { '.': null, o: 0, '+': 1, '#': 2 };
  const CLASSIC = ['#c9d6a3', '#8b9c72', '#1d2a22'];

  // palette[number] = { hex, tone }. The first three are paper, grey and ink.
  const palette = [{ hex: '#fff4d9', tone: 0 }, { hex: '#a08f76', tone: 1 }, { hex: '#1b1512', tone: 2 }];
  const numbers = new Map();
  function color(hex, tone) {
    const key = hex + tone;
    if (!numbers.has(key)) numbers.set(key, palette.push({ hex, tone }) - 1);
    return numbers.get(key);
  }
  let style = 'colour';

  const canvas = document.getElementById('lcd');
  const ctx = canvas.getContext('2d');
  canvas.width = 640;
  canvas.height = 512;
  const dots = new Uint16Array(80 * 64);
  // A small picture with one pixel per dot, stretched to fill the screen.
  const small = document.createElement('canvas');
  const smallCtx = small.getContext('2d');

  function view(name) {
    [W, H, SIZE, FLOOR] = name === 'room' ? [64, 51, 10, 45] : [80, 64, 8, 57];
    clear();
  }

  function dot(x, y, tone) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) dots[y * W + x] = tone;
  }
  function box(x, y, w, h, tone) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, tone);
  }
  function draw(rows, x, y, ink = INKS.get(rows)) {
    const inks = ink ? ink.map((hex, tone) => color(hex, tone)) : [0, 1, 2];
    rows.forEach((row, j) => [...row].forEach((letter, i) => {
      if (TONE[letter] != null) dot(x + i, y + j, inks[TONE[letter]]);
    }));
  }
  function text(words, x, y, tone = 2) {
    for (const letter of String(words).toUpperCase()) {
      const glyph = FONT[letter];
      if (glyph) glyph.forEach((row, j) => [...row].forEach((d, i) => { if (d === '#') dot(x + i, y + j, tone); }));
      x += 4;
    }
  }
  // Large text for the clock: every dot becomes a 3 by 3 block.
  function bigText(words, x, y) {
    for (const letter of words) {
      FONT[letter]?.forEach((row, j) => [...row].forEach((d, i) => { if (d === '#') box(x + i * 3, y + j * 3, 3, 3, 2); }));
      x += letter === ':' ? 9 : 12;
    }
  }
  const centered = (words, y, tone) => text(words, Math.round((W - String(words).length * 4 + 1) / 2), y, tone);

  // Split a sentence into lines that fit the screen.
  function wrap(words, max = 19) {
    const lines = [''];
    for (const word of words.split(' ')) {
      const last = lines.length - 1;
      if ((lines[last] + ' ' + word).trim().length <= max) lines[last] = (lines[last] + ' ' + word).trim();
      else lines.push(word);
    }
    return lines;
  }

  // Draw a creature standing with its feet at y, centred on x.
  function creature(form, x, y, mood, frame) {
    const sprite = SPRITES[form];
    const top = y - sprite.half.length;
    const width = sprite.half[0].length;
    sprite.half.forEach((half, j) => {
      const row = half + [...half].reverse().join('');
      const slip = form === 'glitch' && (j + frame) % 9 === 0 ? 2 : 0; // rows slide sideways
      draw([row], x - width + slip, top + j, [...sprite.ink, '#1b1512']);
    });
    if (sprite.eyes) face(sprite, x, top + sprite.eyes, mood, frame);
  }

  function face(sprite, x, y, mood, frame) {
    const right = x + sprite.gap - 1, left = x - sprite.gap - 1;
    const blink = mood === 'ok' && frame % 9 === 0;
    for (const ex of [left, right]) {
      if (mood === 'sleep' || blink) box(ex, y + 1, 2, 1, 2);
      else if (mood === 'happy') { dot(ex - 1, y + 1, 2); box(ex, y, 2, 1, 2); dot(ex + 2, y + 1, 2); }
      else if (mood === 'sick') { dot(ex, y, 2); dot(ex + 1, y + 1, 2); dot(ex + 1, y, 1); dot(ex, y + 1, 1); }
      else box(ex, y, 2, sprite.small ? 2 : 3, 2);
    }
    const my = y + (sprite.small ? 3 : 4);
    if (mood === 'sad' || mood === 'sick') { box(x - 1, my, 2, 1, 2); dot(x - 2, my + 1, 2); dot(x + 1, my + 1, 2); }
    else if (mood === 'eat' && frame % 2) box(x - 1, my - 1, 2, 2, 2);
    else if (mood === 'sleep') box(x - 1, my, 2, 1, 1);
    else { dot(x - 2, my - 1, 2); box(x - 1, my, 2, 1, 2); dot(x + 1, my - 1, 2); }
  }

  function room(frame, hour) {
    const day = hour >= 7 && hour < 19;
    // Wallpaper with a dotted pattern.
    box(0, 0, W, FLOOR, color(day ? '#8fd0c4' : '#3d5f7a', 0));
    for (let y = 2; y < FLOOR; y += 6) for (let i = (y % 12 === 2 ? 2 : 6); i < W; i += 8) dot(i, y, color(day ? '#a9dfd4' : '#4b7090', 0));

    // The poster from the homelab: a green moon over a pink skyline.
    box(20, 3, 15, 15, color('#e9dfc4', 1)); box(21, 4, 13, 13, color('#4a2a78', 0));
    box(25, 6, 5, 3, color('#a6e05a', 0)); box(26, 5, 3, 5, color('#a6e05a', 0));
    for (let i = 0; i < 13; i++) box(21 + i, 17 - [1, 3, 2, 4, 2, 3, 5, 3, 2, 4, 2, 3, 1][i], 1, [1, 3, 2, 4, 2, 3, 5, 3, 2, 4, 2, 3, 1][i], color('#f0528f', 1));

    // A small server rack with blinking lights.
    box(1, 17, 13, 28, color('#1f262d', 1)); box(2, 18, 11, 26, color('#2f3942', 0));
    for (let i = 0; i < 5; i++) {
      box(3, 19 + i * 5, 9, 4, color('#4c5a66', 1));
      dot(4 + ((frame + i * 3) % 5), 20 + i * 5, color('#7dff8e', 2));
      dot(10, 21 + i * 5, (frame + i) % 3 ? color('#2f3942', 0) : color('#ffb52e', 2));
    }

    // A window, with the sun by day and a moon by night.
    box(44, 3, 18, 15, color('#f7ecd0', 1)); box(45, 4, 16, 13, color(day ? '#7fd6ff' : '#182050', 0));
    if (day) draw(PROPS.sun, 46, 8, ['#ffd23f', '#ffd23f', '#ffc21a']);
    else { draw(['.##.', '##..', '##..', '.##.'], 47, 7, ['#fff', '#fff', '#fff0b8']); dot(57, 6, color('#ffffff', 2)); dot(55, 13, color('#ffffff', 2)); }
    box(53, 4, 1, 13, color('#f7ecd0', 1)); box(42, 18, 22, 1, color('#d8c79c', 1));
    floor();
  }

  function floor() {
    box(0, FLOOR, W, H - FLOOR, color('#c5834c', 0));
    box(0, FLOOR, W, 1, color('#5c3219', 2));
    for (let i = 0; i < W; i += 8) box(i, FLOOR + 3, 4, 1, color('#9c5f31', 1));
  }

  // Lights off: swap every dot for a darker, bluer version of itself.
  function dim() {
    dots.forEach((number, i) => {
      const { hex, tone } = palette[number];
      const [r, g, b] = hex.length === 4 ? [15, 15, 15].map((v) => v * 17) : hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
      const dark = [r * 0.22 + 8, g * 0.24 + 10, b * 0.32 + 30].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
      dots[i] = color('#' + dark, tone);
    });
  }

  function clear(tone = 0) { dots.fill(tone); }

  function paint() {
    if (style === 'classic') return paintClassic();
    small.width = W;
    small.height = H;
    for (let i = 0; i < W * H; i++) {
      smallCtx.fillStyle = palette[dots[i]].hex;
      smallCtx.fillRect(i % W, Math.floor(i / W), 1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, W * SIZE, H * SIZE);
    // Thin dark lines between the dots, like a handheld's colour screen.
    ctx.fillStyle = 'rgba(20, 10, 30, .13)';
    for (let x = 1; x <= W; x++) ctx.fillRect(x * SIZE - 1, 0, 1, canvas.height);
    for (let y = 1; y <= H; y++) ctx.fillRect(0, y * SIZE - 1, canvas.width, 1);
  }

  function paintClassic() {
    ctx.fillStyle = CLASSIC[0];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const count = W * H;
    // Each dark dot casts a faint shadow, like the glass on a real LCD.
    ctx.fillStyle = 'rgba(60, 80, 50, .16)';
    for (let i = 0; i < count; i++) if (palette[dots[i]].tone) ctx.fillRect((i % W) * SIZE + 3, Math.floor(i / W) * SIZE + 4, SIZE - 1, SIZE - 1);
    for (let i = 0; i < count; i++) {
      const { tone } = palette[dots[i]];
      if (!tone) continue;
      ctx.fillStyle = CLASSIC[tone];
      ctx.fillRect((i % W) * SIZE, Math.floor(i / W) * SIZE, SIZE - 1, SIZE - 1);
    }
  }

  // Turn icon text into an SVG picture for the action buttons.
  function iconSvg(name) {
    const rows = ICONS[name];
    const rects = rows.flatMap((row, y) => [...row].map((d, x) => d === '.' ? '' :
      `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${COLOURS[d]}"/>`));
    return `<svg viewBox="0 ${(rows.length - 12) / 2} 12 12" aria-hidden="true">${rects.join('')}</svg>`;
  }

  // The same drawings as an SVG picture, for the album.
  function spriteSvg(form, hidden) {
    const { half } = SPRITES[form];
    const w = half[0].length * 2, h = half.length;
    const rows = half.map((row) => row + [...row].reverse().join(''));
    const [body, shade] = SPRITES[form].ink;
    const colour = { '#': '#1b1512', '+': shade, o: body };
    const rects = rows.flatMap((row, y) => [...row].map((d, x) => d === '.' ? '' :
      `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${hidden ? 'currentColor' : colour[d]}"/>`));
    const { eyes, gap, small } = SPRITES[form];
    if (eyes && !hidden) {
      for (const x of [w / 2 - gap - 1, w / 2 + gap - 1]) rects.push(`<rect x="${x}" y="${eyes}" width="2" height="${small ? 2 : 3}" fill="#1b1512"/>`);
      const my = eyes + (small ? 3 : 4);
      rects.push(`<path d="M${w / 2 - 2} ${my - 1}h1v1h2v-1h1v1h-1v1h-2v-1h-1z" fill="#1b1512"/>`);
    }
    return `<svg viewBox="${(w - 26) / 2} ${h - 26} 26 27" aria-hidden="true">${rects.join('')}</svg>`;
  }

  return { get W() { return W; }, get H() { return H; }, get FLOOR() { return FLOOR; }, get style() { return style; }, set style(name) { style = name; }, view, bigText, color, floor, dim, spriteSvg, canvas, clear, dot, paint, box, draw, text, centered, wrap, creature, room, iconSvg };
})();

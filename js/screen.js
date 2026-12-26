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
  const TONE = { '.': null, o: 0, '+': 1, '#': 2, '*': 3 };
  const CLASSIC = ['#c9d6a3', '#8b9c72', '#1d2a22'];

  // palette[number] = { hex, tone, packed }. The first three are paper, grey and ink.
  const palette = [];
  const numbers = new Map();
  function color(hex, tone) {
    const key = hex + tone;
    if (!numbers.has(key)) {
      const [red, green, blue] = hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
      // The screen's memory wants each dot as one number: alpha, blue, green, red.
      const packed = (255 << 24 | blue << 16 | green << 8 | red) >>> 0;
      numbers.set(key, palette.push({ hex, tone, packed }) - 1);
    }
    return numbers.get(key);
  }
  color('#fff4d9', 0); color('#a08f76', 1); color('#1b1512', 2);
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
    const inks = ink ? ink.map((hex, tone) => color(hex, tone === 3 ? 0 : tone)) : [0, 1, 2, 0];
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

  // Shiny creatures use the same colours, turned part of the way round the
  // colour wheel. Red becomes green, green becomes blue, and so on.
  function shine(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
    const mix = [0.25 * r + 0.75 * b, 0.25 * g + 0.75 * r, 0.25 * b + 0.75 * g];
    return '#' + mix.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  }
  function inkOf(sprite, shiny) {
    const [body, shade, , extra = body] = sprite.ink;
    const inks = [body, shade, '#1b1512', extra];
    return shiny ? inks.map((hex, i) => (i === 2 ? hex : shine(hex))) : inks;
  }

  // Draw a creature standing with its feet at y, centred on x.
  // Mood "shadow" draws only its outline shape, for the growing-up animation.
  function creature(form, x, y, mood, frame, shiny = false) {
    const sprite = SPRITES[form];
    const top = y - sprite.half.length;
    const width = sprite.half[0].length;
    const inks = mood === 'shadow' ? Array(4).fill('#ffffff') : inkOf(sprite, shiny);
    sprite.half.forEach((half, j) => {
      const row = half + [...half].reverse().join('');
      const slip = form === 'glitch' && (j + frame) % 9 === 0 ? 2 : 0; // rows slide sideways
      draw([row], x - width + slip, top + j, inks);
    });
    if (sprite.eyes && mood !== 'shadow') face(sprite, x, top + sprite.eyes, mood, frame);
  }

  function face(sprite, x, y, mood, frame) {
    const ink = sprite.eyeInk ? color(sprite.eyeInk, 2) : 2;
    const blink = mood === 'ok' && frame % 9 === 0;
    const shut = mood === 'sleep' || blink;
    if (sprite.one) {
      // One big eye.
      if (shut || mood === 'happy') { box(x - 3, y + 2, 6, 1, ink); if (mood === 'happy') box(x - 2, y + 1, 4, 1, ink); }
      else { box(x - 3, y, 6, 5, color('#ffffff', 0)); box(x - 2, y - 1, 4, 7, color('#ffffff', 0)); box(x - 1, y + 1, 2, 3, mood === 'sick' ? 1 : ink); }
      y += 3;
    } else {
      for (const ex of [x - sprite.gap - 1, x + sprite.gap - 1]) {
        if (shut) box(ex, y + 1, 2, 1, ink);
        else if (mood === 'happy') { dot(ex - 1, y + 1, ink); box(ex, y, 2, 1, ink); dot(ex + 2, y + 1, ink); }
        else if (mood === 'sick') { dot(ex, y, ink); dot(ex + 1, y + 1, ink); dot(ex + 1, y, 1); dot(ex, y + 1, 1); }
        else {
          box(ex, y, 2, sprite.small ? 2 : 3, ink);
          if (style !== 'classic' && !sprite.eyeInk) dot(ex, y, color('#ffffff', 2)); // a glint
        }
      }
    }
    const my = y + (sprite.small ? 3 : 4);
    if (mood === 'sad' || mood === 'sick') { box(x - 1, my, 2, 1, ink); dot(x - 2, my + 1, ink); dot(x + 1, my + 1, ink); }
    else if (mood === 'eat' && frame % 2) box(x - 1, my - 1, 2, 2, ink);
    else if (mood === 'sleep') box(x - 1, my, 2, 1, 1);
    else { dot(x - 2, my - 1, ink); box(x - 1, my, 2, 1, ink); dot(x + 1, my - 1, ink); }
  }

  /* ---------- rooms, one for each family ---------- */
  function room(frame, hour, name = 'lab') {
    const day = hour >= 7 && hour < 19;
    ({ lab, forest, sea, castle, space })[name](frame, day);
  }

  // Fill the wall from top to bottom with bands of colour.
  function sky(...hexes) {
    hexes.forEach((hex, i) => box(0, Math.round(i * FLOOR / hexes.length), W, Math.ceil(FLOOR / hexes.length), color(hex, 0)));
  }
  function ground(top, main, mark) {
    box(0, FLOOR, W, H - FLOOR, color(main, 0));
    box(0, FLOOR, W, 1, color(top, 2));
    for (let i = 0; i < W; i += 7) box(i + 2, FLOOR + 3, 2, 1, color(mark, 1));
  }
  function moonOrSun(x, y, day) {
    const hex = day ? '#ffe15a' : '#fff6d0';
    box(x + 1, y, 5, 7, color(hex, 1)); box(x, y + 1, 7, 5, color(hex, 1));
    if (!day) box(x + 3, y + 1, 3, 3, color('#e6dcae', 1));
  }
  function stars(frame, count) {
    for (let i = 0; i < count; i++) if ((frame + i * 5) % 11) dot((i * 23 + 5) % W, (i * 13 + 2) % (FLOOR - 14), color('#ffffff', 2));
  }

  function forest(frame, day) {
    if (day) sky('#8fdcff', '#aee6ff', '#c9f0ff', '#dcf6e4'); else { sky('#18244a', '#1f3058', '#284068', '#2f5268'); stars(frame, 9); }
    moonOrSun(50, 4, day);
    const back = color(day ? '#8fcf8a' : '#2f6a5a', 0), leaf = color(day ? '#4fae5e' : '#1f5a48', 1), trunk = color('#6a4128', 1);
    for (let i = 0; i < W; i++) { const h = Math.round(9 + 4 * Math.sin(i / 7) + 2 * Math.sin(i / 3)); box(i, FLOOR - h, 1, h, back); }
    for (const [x, size] of [[7, 9], [58, 8]]) {
      box(x - 1, FLOOR - 10, 3, 10, trunk);
      for (let t = 0; t < 3; t++) for (let k = 0; k < size; k++) box(x - Math.floor(k * 0.8), FLOOR - 32 + t * 7 + k + (9 - size), Math.floor(k * 0.8) * 2 + 1, 1, leaf);
    }
    ground('#2f6a34', day ? '#7cc96a' : '#3a7a54', '#4fa04a');
  }

  function sea(frame, day) {
    if (day) sky('#5fd0f0', '#48b8e6', '#349fd8', '#2a86c4'); else sky('#1d4a80', '#183e70', '#143460', '#102a52');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 20; k++) dot(8 + i * 15 - Math.floor(k / 3), k, color(day ? '#8fe4f8' : '#2f6498', 0)); // light rays
    for (const [x, h] of [[5, 22], [9, 15], [55, 18], [60, 25]]) for (let k = 0; k < h; k++) box(x + Math.round(Math.sin((k + frame) / 3)), FLOOR - k, 2, 1, color(day ? '#2fae7a' : '#1f7a60', 1));
    for (const [x, speed, off] of [[16, 1, 0], [48, 2, 17], [27, 1, 29]]) {
      const y = FLOOR - 4 - ((frame * speed + off) % (FLOOR - 4));
      box(x, y, 2, 2, color('#d8f6ff', 1));
    }
    const fish = (frame * 1 + 10) % (W + 14) - 7;
    draw(['.##.#', '#####', '.##.#'], W - fish, 11, ['#ffffff', '#ffffff', '#ffb03f']);
    ground('#b88a4a', '#f0d492', '#cfa860');
  }

  function castle(frame, day) {
    sky('#4a3a78', '#54428a', '#5e4a98', '#6a55a6');
    for (let y = 3; y < FLOOR; y += 7) for (let i = (y % 2 ? 0 : 6); i < W; i += 12) { box(i, y, 9, 1, color('#6f5cae', 0)); box(i, y, 1, 5, color('#6f5cae', 0)); }
    // An arched window with the moon.
    box(42, 4, 17, 21, color('#2a2050', 1)); box(44, 2, 13, 3, color('#2a2050', 1)); box(44, 5, 13, 19, color(day ? '#ff9f6a' : '#141a44', 0));
    moonOrSun(47, 8, day);
    box(50, 5, 1, 19, color('#2a2050', 1)); box(44, 15, 13, 1, color('#2a2050', 1));
    // A candle with a flickering flame.
    box(5, 28, 9, 2, color('#3a2c5e', 1)); box(8, 19, 4, 9, color('#fff0d0', 1));
    box(9, 15 + frame % 2, 2, 4 - frame % 2, color('#ffb52e', 2)); dot(9, 14, color('#ffe98a', 2));
    // A bat passing by.
    const bat = (frame * 2) % (W + 60);
    draw(frame % 2 ? ['#...#', '##.##', '.###.'] : ['.###.', '##.##', '#...#'], bat - 6, 9, ['#ffffff', '#ffffff', '#1c1438']);
    ground('#1f1740', '#7d6a4e', '#5e4e38');
  }

  function space(frame) {
    sky('#0f1236', '#14184a', '#1c1f5c', '#2a2470');
    stars(frame, 26);
    // A ringed planet.
    box(45, 6, 9, 11, color('#ff8f6a', 1)); box(44, 7, 11, 9, color('#ff8f6a', 1)); box(44, 10, 11, 2, color('#ffb890', 0));
    box(40, 12, 19, 1, color('#ffe6a8', 1));
    // A rocket on its pad.
    draw(['...#...', '..#o#..', '..#o#..', '.#ooo#.', '.#o*o#.', '.#ooo#.', '.#ooo#.', '.#ooo#.', '##+++##', '#+###+#', '##.#.##'], 5, FLOOR - 11, ['#f2f4fa', '#f0365a', '#1b1512', '#4aa8ff']);
    if (frame % 40 < 6) for (let k = 0; k < 5; k++) dot(34 - (frame % 40) * 3 + k, 3 + (frame % 40) * 2 - k, color('#ffffff', 2)); // shooting star
    ground('#5a5f8a', '#a3a8cc', '#7f84ac');
  }

  function lab(frame, day) {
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
    else { draw(['.##.', '##..', '##..', '.##.'], 47, 7, ['#ffffff', '#ffffff', '#fff0b8']); dot(57, 6, color('#ffffff', 2)); dot(55, 13, color('#ffffff', 2)); }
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
      const [r, g, b] = hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
      const dark = [r * 0.22 + 8, g * 0.24 + 10, b * 0.32 + 30].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
      dots[i] = color('#' + dark, tone);
    });
  }

  function clear(tone = 0) { dots.fill(tone); }

  function paint() {
    if (style === 'classic') return paintClassic();
    small.width = W;
    small.height = H;
    const picture = smallCtx.createImageData(W, H);
    const memory = new Uint32Array(picture.data.buffer);
    for (let i = 0; i < W * H; i++) memory[i] = palette[dots[i]].packed;
    smallCtx.putImageData(picture, 0, 0);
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
  function spriteSvg(form, hidden, shiny) {
    const { half } = SPRITES[form];
    const w = half[0].length * 2, h = half.length;
    const rows = half.map((row) => row + [...row].reverse().join(''));
    const [o, plus, line, star] = inkOf(SPRITES[form], shiny);
    const colour = { '#': line, '+': plus, o, '*': star };
    const rects = rows.flatMap((row, y) => [...row].map((d, x) => d === '.' ? '' :
      `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${hidden ? 'currentColor' : colour[d]}"/>`));
    const { eyes, gap, small, one, eyeInk = '#1b1512' } = SPRITES[form];
    if (eyes && !hidden) {
      const block = (x, y, wide, high, fill = eyeInk) => rects.push(`<rect x="${x}" y="${y}" width="${wide}" height="${high}" fill="${fill}"/>`);
      const c = w / 2;
      if (one) { block(c - 3, eyes, 6, 5, '#fff'); block(c - 2, eyes - 1, 4, 7, '#fff'); block(c - 1, eyes + 1, 2, 3); }
      else for (const x of [c - gap - 1, c + gap - 1]) { block(x, eyes, 2, small ? 2 : 3); if (eyeInk === '#1b1512') block(x, eyes, 1, 1, '#fff'); }
      const my = eyes + (small ? 3 : one ? 7 : 4);
      block(c - 2, my - 1, 1, 1); block(c + 1, my - 1, 1, 1); block(c - 1, my, 2, 1);
    }
    return `<svg viewBox="${(w - 26) / 2} ${h - 26} 26 27" aria-hidden="true">${rects.join('')}</svg>`;
  }

  return { get W() { return W; }, get H() { return H; }, get FLOOR() { return FLOOR; }, get style() { return style; }, set style(name) { style = name; }, view, bigText, color, floor, dim, spriteSvg, canvas, clear, dot, paint, box, draw, text, centered, wrap, creature, room, iconSvg };
})();

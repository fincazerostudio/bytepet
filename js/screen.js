/*
  screen.js - THE DISPLAY
  -----------------------
  Pretends to be a cheap 1990s LCD: a grid of 80 by 64 dots, each one blank,
  grey or dark. We "light" dots in a list called dots[], then paint() copies
  the list to the <canvas> on the page.
*/
const Screen = (() => {
  const W = 80, H = 64, SIZE = 8;   // SIZE is canvas pixels per dot
  const FLOOR = 57;
  const TONE = { '.': null, o: 0, '+': 1, '#': 2 };
  const COLORS = ['#c9d6a3', '#8b9c72', '#1d2a22'];

  const canvas = document.getElementById('lcd');
  const ctx = canvas.getContext('2d');
  canvas.width = W * SIZE;
  canvas.height = H * SIZE;
  const dots = new Uint8Array(W * H);

  function dot(x, y, tone) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) dots[y * W + x] = tone;
  }
  function box(x, y, w, h, tone) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, tone);
  }
  function draw(rows, x, y) {
    rows.forEach((row, j) => [...row].forEach((letter, i) => {
      if (TONE[letter] != null) dot(x + i, y + j, TONE[letter]);
    }));
  }
  function text(words, x, y, tone = 2) {
    for (const letter of String(words).toUpperCase()) {
      const glyph = FONT[letter];
      if (glyph) glyph.forEach((row, j) => [...row].forEach((d, i) => { if (d === '#') dot(x + i, y + j, tone); }));
      x += 4;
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
      draw([row], x - width + slip, top + j);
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
    // A small server rack with blinking lights.
    box(3, 29, 13, 28, 1); box(4, 30, 11, 26, 0);
    for (let i = 0; i < 5; i++) {
      box(5, 31 + i * 5, 9, 4, 1);
      dot(6 + ((frame + i * 3) % 5), 32 + i * 5, 2);
      dot(12, 33 + i * 5, (frame + i) % 3 ? 0 : 2);
    }
    // A window, with the sun by day and a moon by night.
    box(58, 7, 18, 16, 1); box(59, 8, 16, 14, 0);
    if (hour >= 7 && hour < 19) draw(PROPS.sun, 64, 11);
    else { draw(['.##.', '##..', '##..', '.##.'], 63, 11); dot(71, 10, 2); dot(68, 18, 2); }
    box(67, 8, 1, 14, 1);
    box(0, FLOOR, W, 1, 2);
    for (let i = 0; i < W; i += 8) box(i, FLOOR + 3, 4, 1, 1);
  }

  function clear(tone = 0) { dots.fill(tone); }

  function paint() {
    ctx.fillStyle = COLORS[0];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Each dark dot casts a faint shadow, like the glass on a real LCD.
    ctx.fillStyle = 'rgba(60, 80, 50, .16)';
    dots.forEach((t, i) => { if (t) ctx.fillRect((i % W) * SIZE + 3, Math.floor(i / W) * SIZE + 4, SIZE - 1, SIZE - 1); });
    dots.forEach((t, i) => {
      if (!t) return;
      ctx.fillStyle = COLORS[t];
      ctx.fillRect((i % W) * SIZE, Math.floor(i / W) * SIZE, SIZE - 1, SIZE - 1);
    });
  }

  // Turn icon text into an SVG picture for the buttons around the screen.
  function iconSvg(rows) {
    const rects = rows.flatMap((row, y) => [...row].map((d, x) => d === '#' ? `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>` : ''));
    return `<svg viewBox="0 0 10 10" aria-hidden="true">${rects.join('')}</svg>`;
  }

  return { W, H, FLOOR, canvas, clear, dot, paint, box, draw, text, centered, wrap, creature, room, iconSvg };
})();

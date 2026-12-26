/*
  main.js - THE BOSS
  ------------------
  Connects everything: it listens for button presses, asks pet.js what happens,
  and tells screen.js what to draw. Twice a second it runs tick().
*/
{
  const $ = (id) => document.getElementById(id);
  const MENU = ['feed', 'light', 'play', 'medicine', 'clean', 'stats', 'scold'];
  const LABELS = { feed: 'Feed', light: 'Light', play: 'Play', medicine: 'Medicine', clean: 'Clean', stats: 'Health meter', scold: 'Discipline' };
  // Two icons open a small menu. Each line is [what to run, title, note, picture].
  const LISTS = {
    feed: [['meal', 'RICE BOWL', '+1 FOOD', 'meal'], ['snack', 'COOKIE', '+1 FUN', 'snack']],
    play: [['catch', 'CATCH', 'DODGE BUGS', 'packet'], ['guess', 'LEFT OR RIGHT', 'THE CLASSIC', 'arrow'], ['quiz', 'QUIZ', 'GET SMART', 'note']],
  };
  const LANES = [16, 40, 64]; // the three columns of the catch game
  const ROUNDS = 3;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const stored = Save.load();
  let pet = stored || Pet.create(Date.now());
  let touched = Boolean(stored);  // false until you do something with a new egg
  let mode = 'home';     // home, feed, play, stats, clock, quiz, catch or guess
  let icon = -1;         // which icon is highlighted, -1 for none
  let row = 0;           // which line of a menu is highlighted
  let quiz = null;       // the quiz being played, if any
  let game = null;       // the catch game being played, if any
  let guess = null;      // the left or right game being played, if any
  let calling = false;   // was the pet calling a moment ago?
  let anim = null;       // { name, left } while an animation plays
  let frame = 1;
  let lastForm = pet.form;
  let sound = true;
  try { sound = localStorage.getItem('bytepet-sound') !== 'off'; } catch { /* keep default */ }

  /* ---------- sound ---------- */
  let audio;
  function beep(...notes) {
    if (!sound) return;
    try {
      audio ??= new AudioContext();
      audio.resume();
      notes.forEach((hz, i) => {
        const start = audio.currentTime + i * 0.09;
        const tone = audio.createOscillator(), volume = audio.createGain();
        tone.type = 'square';
        tone.frequency.value = hz;
        volume.gain.setValueAtTime(0.04, start);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 0.09);
      });
    } catch { /* no sound on this device */ }
  }

  /* ---------- doing things ---------- */
  function say(words) { $('say').textContent = words; }

  // Run one action from pet.js, then save, animate and redraw.
  function act(name, ...extra) {
    const now = Date.now();
    Pet.advance(pet, now);
    const result = Pet.actions[name](pet, now, ...extra);
    if (result.ok || name.startsWith('finish')) save();
    if (result.say) say(result.say);
    if (result.anim) anim = { name: result.anim, left: 5 };
    if (result.ok) beep(880, 1175); else beep(220);
    render();
    return result;
  }
  function save() { touched = true; Save.store(pet); }

  function openIcon(name) {
    icon = MENU.indexOf(name);
    row = 0;
    mode = 'home';
    anim = null;
    if (name === 'feed') { mode = 'feed'; say('Rice fills food. A cookie adds fun.'); beep(660); }
    else if (name === 'stats') { mode = 'stats'; say(`${pet.name} at a glance. Press A for the next page.`); beep(660); }
    else if (name === 'play') { if (canPlay()) { mode = 'play'; say('Pick a game.'); beep(660); } }
    else act(name);
    render();
  }

  function choose(line) {
    const [name] = LISTS[mode][line];
    mode = 'home';
    if (name === 'quiz') startQuiz();
    else if (name === 'catch') startCatch();
    else if (name === 'guess') startGuess();
    else return act(name);
    render();
  }

  function canPlay() {
    const now = Date.now();
    Pet.advance(pet, now);
    const allowed = Pet.actions.canPlay(pet, now);
    if (!allowed.ok) { say(allowed.say); anim = { name: 'no', left: 4 }; beep(220); }
    return allowed.ok;
  }

  /* ---------- game 1: catch the packets, dodge the bugs ---------- */
  function startCatch() {
    mode = 'catch';
    game = { lane: 1, things: [], score: 0, lives: 3, wait: 10 };
    game.timer = setInterval(stepCatch, 50);
    say('Catch the packets, dodge the bugs. A goes left, C goes right, B stops.');
    beep(523, 784);
  }

  function moveCatch(by) {
    game.lane = Math.max(0, Math.min(2, game.lane + by));
    render();
  }

  // Runs 20 times a second. Everything falls a little, and it speeds up as you score.
  function stepCatch() {
    if (document.hidden) return;
    const speed = Math.min(2.6, 0.9 + game.score * 0.05);
    if (--game.wait <= 0) {
      const bug = Math.random() < Math.min(0.5, 0.25 + game.score * 0.01);
      game.things.push({ lane: Math.floor(Math.random() * 3), y: 8, bug });
      game.wait = 24 / speed;
    }
    const petTop = Screen.FLOOR - SPRITES[pet.form].half.length;
    for (const thing of game.things) {
      thing.y += speed;
      if (thing.lane !== game.lane || thing.y + 6 < petTop || thing.y > Screen.FLOOR - 4) continue;
      thing.done = true;
      if (thing.bug) { game.lives--; beep(180); } else { game.score++; beep(1175); }
    }
    game.things = game.things.filter((thing) => !thing.done && thing.y < Screen.FLOOR - 6);
    if (game.lives > 0) return render();
    const { score } = game;
    goHome();
    act('finishCatch', score);
  }

  /* ---------- game 2: left or right, as on the 1996 original ---------- */
  function startGuess() {
    mode = 'guess';
    guess = { round: 1, right: 0, turn: 0, won: false };
    say('Which way will it look? A is left, B is right. Win 3 of 5.');
    beep(523, 784);
  }

  function makeGuess(side) {
    if (guess.turn) return; // still showing the last answer
    guess.turn = Math.random() < 0.5 ? -1 : 1;
    guess.won = guess.turn === side;
    if (guess.won) { guess.right++; beep(988, 1319); } else beep(330, 220);
    render();
    const current = guess;
    setTimeout(() => {
      if (guess !== current) return; // the game was stopped in the meantime
      guess.turn = 0;
      if (++guess.round <= 5) return render();
      const { right } = guess;
      goHome();
      act('finishGuess', right, 5);
    }, 1100);
  }

  /* ---------- game 3: the quiz ---------- */
  function startQuiz() {
    const deck = [...QUESTIONS];
    const picked = [];
    while (picked.length < ROUNDS) picked.push(deck.splice(Math.floor(Math.random() * deck.length), 1)[0]);
    quiz = { picked, round: 0, right: 0, flipped: Math.random() < 0.5, answer: null };
    mode = 'quiz';
    say(`Question 1 of ${ROUNDS}. Press A or B.`);
    beep(660, 880);
  }

  function answerQuiz(choice) {
    if (quiz.answer !== null) return nextQuestion();
    const correct = (choice === 0) !== quiz.flipped;
    quiz.answer = correct;
    if (correct) { quiz.right++; beep(988, 1319); } else beep(330, 220);
    say(`${correct ? 'Yes!' : 'Not quite.'} ${quiz.picked[quiz.round][3]}`);
    render();
  }

  function nextQuestion() {
    quiz.round++;
    if (quiz.round < ROUNDS) {
      quiz.answer = null;
      quiz.flipped = Math.random() < 0.5;
      say(`Question ${quiz.round + 1} of ${ROUNDS}. Press A or B.`);
      beep(660);
      return render();
    }
    const { right } = quiz;
    goHome();
    act('finishQuiz', right, ROUNDS);
  }

  function goHome() {
    if (game) clearInterval(game.timer);
    mode = 'home'; quiz = null; game = null; guess = null; icon = -1;
  }

  /* ---------- the three buttons ---------- */
  function press(button) {
    if (mode === 'clock') { goHome(); beep(440); return render(); }
    if (pet.stage === 'egg' && button !== 'B') return act('warmEgg');
    if (mode === 'guess') {
      if (button === 'C') { goHome(); say('Game stopped.'); beep(440); return render(); }
      return makeGuess(button === 'A' ? -1 : 1);
    }
    if (mode === 'catch') {
      if (button === 'B') { goHome(); say('Game stopped.'); beep(440); return render(); }
      return moveCatch(button === 'A' ? -1 : 1);
    }
    if (mode === 'quiz') {
      if (button === 'C') { goHome(); say('Quiz stopped.'); beep(440); return render(); }
      return answerQuiz(button === 'A' ? 0 : 1);
    }
    if (button === 'C') { goHome(); say(greeting()); beep(440); return render(); }
    if (LISTS[mode]) {
      if (button === 'A') { row = (row + 1) % LISTS[mode].length; beep(660); return render(); }
      return choose(row);
    }
    if (mode === 'stats') { row = 1 - row; beep(660); return render(); }
    if (button === 'A') { icon = (icon + 1) % MENU.length; say(LABELS[MENU[icon]] + '. Press B to choose it.'); beep(660); return render(); }
    if (icon >= 0) return openIcon(MENU[icon]);
    // B with nothing picked shows the clock, like the real one.
    mode = 'clock';
    say('The time. Press any button to go back.');
    beep(660);
    render();
  }

  // Tapping the screen itself also works.
  function tapScreen(event) {
    const area = Screen.canvas.getBoundingClientRect();
    const y = (event.clientY - area.top) / area.height * Screen.H;
    if (pet.stage === 'egg') return act('warmEgg');
    const side = event.clientX < area.left + area.width / 2 ? -1 : 1;
    if (mode === 'clock') { goHome(); return render(); }
    if (mode === 'catch') return moveCatch(side);
    if (mode === 'guess') return makeGuess(side);
    if (LISTS[mode]) return choose(Math.max(0, Math.min(LISTS[mode].length - 1, Math.floor((y - 11) / 17))));
    if (mode === 'quiz') {
      if (quiz.answer !== null) return nextQuestion();
      if (y >= 28) answerQuiz(y < 43 ? 0 : 1);
      return;
    }
    if (mode === 'stats') { row = 1 - row; return render(); }
    // Show what it needs first. If it needs nothing, tapping pets it.
    if (Pet.need(pet, Date.now()) || pet.stage === 'gone' || Pet.isAsleep(pet, Date.now())) { say(greeting()); return render(); }
    act('cuddle');
  }

  function greeting() {
    const now = Date.now();
    if (pet.stage === 'egg') return 'An egg! Tap the screen to keep it warm.';
    if (pet.stage === 'gone') return `${pet.name} packed a little bag and left at age ${pet.years}. You can start a new egg below.`;
    if (pet.paused) return `${pet.name} is on pause.`;
    if (Pet.need(pet, now)) return Pet.need(pet, now);
    if (Pet.isAsleep(pet, now)) return `${pet.name} is fast asleep.`;
    return `${pet.name} is doing fine.`;
  }

  /* ---------- drawing ---------- */
  function mood(now) {
    if (Pet.isAsleep(pet, now)) return 'sleep';
    if (anim?.name === 'meal' || anim?.name === 'snack') return 'eat';
    if (anim?.name === 'happy') return 'happy';
    if (pet.sick) return 'sick';
    if (anim?.name === 'no' || pet.food === 0 || pet.fun === 0) return 'sad';
    return pet.food + pet.fun >= 7 ? 'happy' : 'ok';
  }

  function drawHome(now) {
    const S = Screen;
    const asleep = Pet.isAsleep(pet, now);
    if (pet.stage === 'gone') {
      S.draw(PROPS.note, 26, 8);
      S.centered('AGE ' + pet.years, 25);
      S.centered('LOVE, ' + pet.name, 34);
      return;
    }
    if (asleep && !pet.lights) {
      S.clear(2);
      const z = frame % 4;
      S.text('Z', 45, 24 - z, 0); S.text('Z', 51, 16 - z, 1); S.text('Z', 57, 8 - z, 0);
      S.creature(pet.form, 30, S.FLOOR, 'sleep', 1);
      return;
    }
    S.room(frame, new Date(now).getHours());
    const step = asleep || pet.sick || pet.paused || anim || calm.matches ? 0 : [0, 1, 2, 3, 3, 2, 1, 0, -1, -2, -2, -1][Math.floor(frame / 2) % 12];
    let x = 32 + step * 2, y = S.FLOOR;
    if (!calm.matches && !pet.paused) {
      if (anim?.name === 'happy') y -= frame % 2 * 5;
      else if (anim?.name === 'no') x += frame % 2 ? 2 : -2;
      else if (anim?.name === 'wobble') x += frame % 2 ? 1 : -1;
      else if (!asleep && pet.stage !== 'egg') y -= frame % 2;
    }
    if (pet.stage === 'egg') { S.creature('egg', x, S.FLOOR, 'ok', frame); return; }
    for (let i = 0; i < pet.poops; i++) S.draw(PROPS.poop, 56 - (i % 2) * 8, i < 2 ? 39 : 32);
    S.creature(pet.form, x, y, mood(now), frame);
    const head = S.FLOOR - SPRITES[pet.form].half.length;
    if (asleep) S.text('ZZZ', 46, head - 4 + frame % 2);
    if (pet.sick && !asleep) S.draw(PROPS.skull, 47, 22);
    if (['meal', 'snack', 'medicine'].includes(anim?.name)) S.draw(PROPS[anim.name], 9, 36);
    if (anim?.name === 'happy') { S.draw(PROPS.heart, 17, head - 5 + frame % 2); S.draw(PROPS.heart, 45, head - 2 - frame % 2); }
    if (anim?.name === 'scold') { S.box(16, 3, 31, 9, 2); S.text('LISTEN!', 18, 5, 0); }
    // A thought bubble shows what is on its mind.
    const wish = pet.fussing ? 'fuss' : pet.food <= 1 ? 'food' : pet.fun <= 1 ? 'fun' : null;
    if (wish && !anim && !asleep && !pet.sick && !pet.paused && frame % 12 < 8) {
      S.draw(PROPS.bubble, x + 6, Math.max(0, head - 12));
      S.draw(PROPS.minis[wish], x + 9, Math.max(0, head - 12) + 2);
    }
    if (anim?.name === 'clean') S.box(60 - (5 - anim.left) * 13, 0, 3, S.H, 2);
    if (pet.paused) { S.box(16, 2, 27, 9, 2); S.text('PAUSED', 18, 4, 0); }
  }

  function drawMenu() {
    const S = Screen;
    S.centered(mode === 'feed' ? 'FEED ' + pet.name : 'PLAY A GAME', 4);
    LISTS[mode].forEach(([, label, note, picture], i) => {
      const y = 11 + i * 17;
      if (row === i) S.text('>', 3, y + 6);
      S.draw(PROPS[picture], 10 + Math.floor((11 - PROPS[picture][0].length) / 2), y + 8 - Math.floor(PROPS[picture].length / 2));
      S.text(label, 25, y + 2);
      S.text(note, 25, y + 9, 1);
    });
  }

  function drawStats() {
    const S = Screen;
    S.centered(pet.name, 3);
    S.text(`${row + 1}/2`, 66, 3, 1);
    S.box(4, 10, 72, 1, 1);
    if (row === 1) return drawMoreStats();
    [['FOOD', pet.food], ['FUN', pet.fun]].forEach(([label, hearts], j) => {
      S.text(label, 6, 15 + j * 9);
      for (let i = 0; i < Pet.MAX_HEARTS; i++) S.draw(i < hearts ? PROPS.heart : PROPS.noHeart, 40 + i * 8, 15 + j * 9);
    });
    S.text('MANNERS', 6, 33);
    S.box(40, 33, 32, 5, 2); S.box(41, 34, 30, 3, 0);
    S.box(41, 34, Math.round(pet.discipline * 0.3), 3, 2);
    [['AGE', pet.years + (pet.years === 1 ? ' YEAR' : ' YEARS')], ['WEIGHT', pet.weight]].forEach(([label, value], j) => {
      S.text(label, 6, 42 + j * 9);
      S.text(value, 40, 42 + j * 9);
    });
  }

  function drawMoreStats() {
    [['STAGE', Pet.NAMES[pet.form]], ['SMARTS', pet.smarts], ['RECORD', pet.best], ['ALBUM', `${pet.album.length}/${Object.keys(SPRITES).length}`]].forEach(([label, value], j) => {
      Screen.text(label, 6, 16 + j * 11);
      Screen.text(value, 40, 16 + j * 11);
    });
  }

  function drawClock(now) {
    const time = new Date(now);
    const hour = String(time.getHours() % 12 || 12);
    const words = `${hour}:${String(time.getMinutes()).padStart(2, '0')}`;
    Screen.centered('TIME', 10, 1);
    Screen.bigText(words, hour.length > 1 ? 12 : 18, 22);
    Screen.centered(time.getHours() < 12 ? 'AM' : 'PM', 46);
  }

  function drawGuess() {
    const S = Screen;
    S.text(`ROUND ${guess.round}`, 3, 2);
    S.text(`WINS ${guess.right}`, 53, 2);
    S.box(0, S.FLOOR, S.W, 1, 2);
    const { turn } = guess;
    S.creature(pet.form, 40 + turn * 14, S.FLOOR, turn ? (guess.won ? 'happy' : 'ok') : 'ok', turn ? 1 : frame);
    if (turn) S.centered(guess.won ? 'YOU GOT IT!' : 'FOOLED YOU!', 16);
    else { S.text('A LEFT', 3, 16 + frame % 2); S.text('RIGHT B', 50, 16 + frame % 2); S.text('?', 39, 24 + frame % 2); }
  }

  function drawCatch() {
    const S = Screen;
    S.text(game.score, 3, 2);
    for (let i = 0; i < 3; i++) S.draw(i < game.lives ? PROPS.heart : PROPS.noHeart, 57 + i * 7, 2);
    for (let y = 10; y < S.FLOOR; y += 4) { S.dot(28, y, 1); S.dot(52, y, 1); }
    S.box(0, S.FLOOR, S.W, 1, 2);
    S.creature(pet.form, LANES[game.lane], S.FLOOR, 'eat', Math.floor(game.wait / 5));
    for (const thing of game.things) S.draw(PROPS[thing.bug ? 'bug' : 'packet'], LANES[thing.lane] - 4, thing.y);
  }

  function drawQuiz() {
    const S = Screen;
    const [question, right, wrong] = quiz.picked[quiz.round];
    if (quiz.answer !== null) {
      S.centered(quiz.answer ? 'YES!' : 'NOT QUITE', 5);
      S.creature(pet.form, 40, 42, quiz.answer ? 'happy' : 'sad', frame);
      S.centered(right, 47);
      S.centered('PRESS B', 56, 1);
      return;
    }
    S.wrap(question).forEach((line, i) => S.centered(line, 4 + i * 8));
    const answers = quiz.flipped ? [wrong, right] : [right, wrong];
    answers.forEach((words, i) => {
      const y = 30 + i * 15;
      S.box(3, y, 9, 11, 2);
      S.text('AB'[i], 6, y + 3, 0);
      S.text(words, 15, y + 3);
    });
  }

  function render() {
    const now = Date.now();
    Screen.view(mode === 'home' ? 'room' : 'words');
    if (LISTS[mode]) drawMenu();
    else if (mode === 'catch') drawCatch();
    else if (mode === 'stats') drawStats();
    else if (mode === 'clock') drawClock(now);
    else if (mode === 'guess') drawGuess();
    else if (mode === 'quiz') drawQuiz();
    else drawHome(now);
    Screen.paint();

    MENU.forEach((name, i) => $('icon-' + name).classList.toggle('on', i === icon));
    const need = Boolean(Pet.need(pet, now));
    $('call').classList.toggle('on', need);
    $('toy').classList.toggle('calling', need && mode === 'home');
    $('pause').textContent = pet.paused ? 'Resume' : 'Pause';
    $('sound').textContent = sound ? 'Sound is on' : 'Sound is off';
    $('sound').setAttribute('aria-pressed', sound);
    document.documentElement.dataset.shell = pet.shell;
    document.querySelectorAll('[name=shell]').forEach((r) => { r.checked = r.value === pet.shell; });
    if (document.activeElement !== $('name')) $('name').value = pet.name;
    renderAlbum();
    renderPeek(now);
  }

  /* ---------- the album: every character, hidden until you raise it ---------- */
  let albumShown = '';
  function renderAlbum() {
    const found = pet.album.join();
    if (found === albumShown) return;
    albumShown = found;
    $('album').innerHTML = Object.keys(SPRITES).map((form) => {
      const known = pet.album.includes(form);
      return `<li class="${known ? 'known' : ''}">${Screen.spriteSvg(form, !known)}<span>${known ? Pet.NAMES[form] : form === 'root' ? 'Secret' : 'Not yet'}</span></li>`;
    }).join('');
    $('album-count').textContent = `${pet.album.length} of ${Object.keys(SPRITES).length} found`;
  }

  /* ---------- the "peek inside" table: the pet's real variables ---------- */
  const PEEK = [
    ['stage', () => pet.stage, 'How grown up it is. Data has sizes too: bit, nibble, byte.'],
    ['food', () => pet.food, 'Hearts from 0 to 4. Goes down as time passes.'],
    ['fun', () => pet.fun, 'Hearts from 0 to 4. Games and cookies raise it.'],
    ['discipline', () => pet.discipline, 'Up 25 when you scold it for a false alarm.'],
    ['fussing', () => pet.fussing, 'True when it calls but nothing is wrong.'],
    ['poops', () => pet.poops, 'Three or more for three hours makes it sick.'],
    ['sick', () => pet.sick, 'A boolean: it can only be true or false.'],
    ['asleep', (now) => Pet.isAsleep(pet, now), 'Not saved. Worked out from the clock, 11 PM to 8 AM.'],
    ['smarts', () => pet.smarts, 'Quiz answers right so far. One of the things that decides which adult you get.'],
    ['mistakes', () => pet.mistakes, 'Goes up when a need is ignored for too long.'],
    ['lastTick', () => new Date(pet.lastTick).toLocaleTimeString(), 'When the rules last ran. This is how it ages while the page is closed.'],
  ];
  const HELP = {
    feed: 'Rice fills food, cookies add fun.', light: 'Turn it off at bedtime, 11 PM.',
    play: 'Catch, Left or Right, and a quiz.', medicine: 'For when the skull appears.',
    clean: 'Three messes make it sick.', stats: 'Hearts, manners, age and more.',
    scold: 'Only when it calls for no reason.', call: 'Lights up when it needs you.',
  };
  $('guide').innerHTML = Object.entries(HELP).map(([name, words]) =>
    `<div><dt>${Screen.iconSvg(ICONS[name])}${LABELS[name] || 'Attention'}</dt><dd>${words}</dd></div>`).join('');

  const peekBody = $('peek');
  for (const [name, , meaning] of PEEK) {
    const line = peekBody.insertRow();
    const head = document.createElement('th');
    head.scope = 'row';
    head.append(Object.assign(document.createElement('code'), { textContent: name }));
    line.append(head);
    line.insertCell().id = 'peek-' + name;
    line.insertCell().textContent = meaning;
  }
  function renderPeek(now) {
    for (const [name, value] of PEEK) {
      const cell = $('peek-' + name), words = String(value(now));
      if (cell.textContent !== words) cell.textContent = words;
    }
  }

  /* ---------- the heartbeat ---------- */
  function tick() {
    if (document.hidden) return;
    frame++;
    Pet.advance(pet, Date.now());
    if (anim && --anim.left <= 0) anim = null;
    if (pet.form !== lastForm) {
      if (pet.stage === 'gone') goHome();
      else if (lastForm === 'egg') { say(`It hatched! Say hello to ${pet.name}.`); save(); }
      else { say(`${pet.name} grew into a ${Pet.NAMES[pet.form]}!`); save(); }
      if (pet.stage === 'gone') say(greeting());
      else { anim = { name: 'happy', left: 8 }; beep(523, 659, 784, 1047); }
      lastForm = pet.form;
    }
    // Beep when it starts calling.
    const need = Boolean(Pet.need(pet, Date.now()));
    if (need && !calling && mode === 'home') { say(greeting()); beep(1047, 1047, 1047); }
    calling = need;
    render();
  }

  // Use another copy of the pet, for example one saved from your phone.
  function adopt(other) {
    pet = other;
    touched = true;
    Pet.advance(pet, Date.now());
    lastForm = pet.form;
    goHome();
    say(greeting());
    render();
  }

  /* ---------- wiring up the page ---------- */
  MENU.forEach((name) => {
    const button = $('icon-' + name);
    button.innerHTML = Screen.iconSvg(ICONS[name]);
    button.addEventListener('click', () => openIcon(name));
  });
  $('call').innerHTML = Screen.iconSvg(ICONS.call);
  // A and C together turn the sound on or off, like the real one.
  const held = new Set();
  function hold(letter) {
    held.add(letter);
    if (held.has('A') && held.has('C')) { toggleSound(); return true; }
    return false;
  }
  for (const letter of 'ABC') {
    const button = $('btn-' + letter);
    let both = false;
    button.addEventListener('pointerdown', () => { both = hold(letter); });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, () => held.delete(letter));
    button.addEventListener('click', () => { if (both) both = false; else press(letter); });
  }
  document.addEventListener('keyup', (event) => held.delete(event.key.toUpperCase()));
  window.addEventListener('blur', () => held.clear());

  // The toy leans a little towards the mouse, so the plastic catches the light.
  const toy = $('toy');
  if (!calm.matches && matchMedia('(hover: hover)').matches) {
    toy.parentElement.addEventListener('pointermove', (event) => {
      const area = toy.getBoundingClientRect();
      toy.style.setProperty('--lean-x', ((event.clientX - area.left) / area.width - 0.5).toFixed(3));
      toy.style.setProperty('--lean-y', ((event.clientY - area.top) / area.height - 0.5).toFixed(3));
    });
    toy.parentElement.addEventListener('pointerleave', () => { toy.style.setProperty('--lean-x', 0); toy.style.setProperty('--lean-y', 0); });
  }

  Screen.canvas.addEventListener('click', tapScreen);
  document.addEventListener('keydown', (event) => {
    if (event.target.matches('input') || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const letter = event.key.toUpperCase();
    if ('ABC'.includes(letter)) { if (!hold(letter)) press(letter); }
    else if (mode === 'catch' && letter === 'ARROWLEFT') moveCatch(-1);
    else if (mode === 'catch' && letter === 'ARROWRIGHT') moveCatch(1);
  });

  $('name').addEventListener('change', () => {
    pet.name = $('name').value.trim() || 'Byte';
    save();
    say(`Its name is ${pet.name}.`);
    render();
  });
  document.querySelectorAll('[name=shell]').forEach((r) => r.addEventListener('change', () => { pet.shell = r.value; save(); render(); }));
  $('pause').addEventListener('click', () => { goHome(); act('pause'); });
  $('skip').addEventListener('click', () => { goHome(); act('skipHour'); });
  $('sound').addEventListener('click', toggleSound);
  function toggleSound() {
    sound = !sound;
    try { localStorage.setItem('bytepet-sound', sound ? 'on' : 'off'); } catch { /* fine */ }
    say(sound ? 'Sound on.' : 'Sound off.');
    beep(880);
    render();
  }
  // Starting over needs a second click, because it cannot be undone.
  $('restart').addEventListener('click', () => { $('confirm').hidden = false; $('restart-yes').focus(); });
  $('restart-no').addEventListener('click', () => { $('confirm').hidden = true; $('restart').focus(); });
  $('restart-yes').addEventListener('click', () => {
    $('confirm').hidden = true;
    const { shell, album, best } = pet; // these outlive the pet
    pet = { ...Pet.create(Date.now(), 'Byte', shell), album, best };
    lastForm = 'egg';
    goHome();
    save();
    say(greeting());
    render();
  });

  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return;
    const other = await Save.latest();
    if (other && other.savedAt > pet.savedAt) adopt(other);
  });

  Pet.advance(pet, Date.now());
  lastForm = pet.form;
  say(greeting());
  render();
  setInterval(tick, 500);

  Save.connect().then((online) => {
    if (online && (!stored || online.savedAt > pet.savedAt)) adopt(online);
    else if (touched) Save.pushOnline(JSON.stringify(pet));
  });
}

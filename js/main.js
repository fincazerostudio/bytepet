/*
  main.js - THE BOSS
  ------------------
  Connects everything: it listens for button presses, asks pet.js what happens,
  and tells screen.js what to draw. Twice a second it runs tick().
*/
if (!CSS.supports('color', 'color-mix(in oklab, red, blue)')) {
  // An old browser would draw the toy wrongly, so say what to do instead.
  document.body.textContent = 'Byte Pet needs a newer browser. On Android, update "Android System WebView" and Chrome in the Play Store, then open it again.';
} else {
  const $ = (id) => document.getElementById(id);
  // Feed and Play open a small menu. Each line is [what to run, title, note, picture].
  const LISTS = {
    feed: [['meal', 'RICE BOWL', '+1 FOOD', 'meal'], ['snack', 'COOKIE', '+1 FUN', 'snack']],
    play: [['catch', 'CATCH', 'DODGE BUGS', 'packet'], ['guess', 'LEFT OR RIGHT', 'THE CLASSIC', 'arrow'], ['quiz', 'QUIZ', 'GET SMART', 'note']],
  };
  const LANES = [16, 40, 64]; // the three columns of the catch game
  const ROUNDS = 3;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Most eggs are ordinary. About one in twelve hides a shiny creature.
  function newEgg(old = {}) {
    const { shell = 'coral', album = [], shinies = [], best = 0, lesson = 0 } = old; // these outlive the pet
    return { ...Pet.create(Date.now(), 'Byte', shell), album, shinies, best, lesson, shiny: Math.random() < 1 / 12 };
  }

  const stored = Save.load();
  let pet = stored || newEgg();
  let touched = Boolean(stored);  // false until you do something with a new egg
  let mode = 'home';     // home, feed, play, stats, quiz, catch or guess
  let page = 0;          // which page of the health meter is showing
  let quiz = null;       // the quiz being played, if any
  let game = null;       // the catch game being played, if any
  let guess = null;      // the left or right game being played, if any
  let calling = false;   // was the pet calling a moment ago?
  let anim = null;       // { name, left } while an animation plays
  let frame = 1;
  let beat = 0;          // counts eight times a second, for smooth movement
  let growing = null;    // { from, to, step } while the growing-up animation plays
  let tip = null;
  let lastForm = pet.form;
  let sound = true;
  try {
    sound = localStorage.getItem('bytepet-sound') !== 'off';
    if (localStorage.getItem('bytepet-screen') === 'classic') Screen.style = 'classic';
  } catch { /* keep the defaults */ }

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
    if (result.ok || name === 'meal' || name.startsWith('finish')) teach(name); // a full pet still counts
    if (result.ok || name.startsWith('finish')) save();
    if (result.say) say(result.say);
    if (tip) { say(result.say && name !== 'cuddle' ? `${result.say} ${tip}` : tip); tip = null; }
    if (result.anim) anim = { name: result.anim, left: 5 };
    if (result.ok) beep(880, 1175); else beep(220);
    render();
    return result;
  }
  // First-time tips. When one is finished, show the next.
  function teach(name) {
    if (!Pet.learn(pet, name)) return;
    save();
    const next = Pet.LESSONS[pet.lesson];
    tip = next ? next[2] : `That is all you need. The bars show how ${pet.name} feels, and the red light means it needs you.`;
  }

  function save() { touched = true; Save.store(pet); }

  function open(name) {
    page = 0;
    mode = 'home';
    anim = null;
    if (name === 'feed') { mode = 'feed'; say('Rice fills food. A cookie adds fun.'); beep(660); }
    else if (name === 'stats') { mode = 'stats'; say(`${pet.name} at a glance.`); teach('stats'); if (tip) { say(tip); tip = null; } beep(660); }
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
    say('Catch the packets, dodge the bugs. Tap the left or right side to move.');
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
    say('Which way will it look? Win 3 of 5.');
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
    say(`Question 1 of ${ROUNDS}.`);
    beep(660, 880);
  }

  function answerQuiz(choice) {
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
      say(`Question ${quiz.round + 1} of ${ROUNDS}.`);
      beep(660);
      return render();
    }
    const { right } = quiz;
    goHome();
    act('finishQuiz', right, ROUNDS);
  }

  function goHome() {
    if (game) clearInterval(game.timer);
    mode = 'home'; quiz = null; game = null; guess = null;
  }

  function stop(words) { goHome(); say(words || greeting()); beep(440); render(); }

  /* ---------- the buttons on the toy ---------- */
  // Every mode has its own set of buttons, in one or two rows. A button is
  // { name, label, icon, color, run }.
  const button = (name, label, icon, color, run) => ({ name, label, icon, color, run });
  const BACK = button('back', 'Back', null, 'plain', () => stop());

  function deck() {
    if (pet.stage === 'egg') return [[button('warm', 'Keep it warm', 'stats', 'yellow', () => act('warmEgg')), button('swap', 'Other egg', 'egg', 'aqua', () => { act('swapEgg'); lastForm = pet.form; render(); })]];
    if (mode === 'feed') return [[button('meal', 'Rice bowl', 'feed', 'orange', () => choose(0)), button('snack', 'Cookie', 'cookie', 'pink', () => choose(1))], [BACK]];
    if (mode === 'play') return [[button('catch', 'Catch', 'catch', 'blue', () => choose(0)), button('guess', 'Guess', 'guess', 'orange', () => choose(1)), button('quiz', 'Quiz', 'quiz', 'green', () => choose(2))], [BACK]];
    if (mode === 'stats') return [[button('page', 'Next page', null, 'yellow', turnPage)], [BACK]];
    if (mode === 'catch' || mode === 'guess') {
      const go = mode === 'catch' ? moveCatch : makeGuess;
      return [[button('left', 'Left', 'left', 'orange', () => go(-1)), button('right', 'Right', 'right', 'blue', () => go(1))], [button('stop', 'Stop', null, 'plain', () => stop('Game stopped.'))]];
    }
    if (mode === 'quiz') {
      if (quiz.answer !== null) return [[button('next', quiz.round + 1 < ROUNDS ? 'Next question' : 'Finish', null, 'yellow', nextQuestion)]];
      const [, right, wrong] = quiz.picked[quiz.round];
      const [a, b] = quiz.flipped ? [wrong, right] : [right, wrong];
      return [[button('a', a, null, 'orange', () => answerQuiz(0)), button('b', b, null, 'blue', () => answerQuiz(1))], [button('stop', 'Stop', null, 'plain', () => stop('Quiz stopped.'))]];
    }
    return [
      ['feed', 'play', 'clean', 'light'].map((name) => button(name, ...ACTIONS[name], () => open(name))),
      ['medicine', 'stats', 'scold'].map((name) => button(name, ...ACTIONS[name], () => open(name))),
    ];
  }
  const ACTIONS = {
    feed: ['Feed', 'feed', 'orange'], play: ['Play', 'play', 'blue'], clean: ['Clean', 'clean', 'aqua'], light: ['Light', 'light', 'violet'],
    medicine: ['Heal', 'medicine', 'green'], stats: ['Stats', 'stats', 'yellow'], scold: ['Scold', 'scold', 'pink'],
  };

  // Only rebuild the buttons when the set changes, so a press is never lost.
  let deckShown = '';
  function renderDeck() {
    const rows = deck();
    const key = JSON.stringify(rows);
    if (key === deckShown) return;
    deckShown = key;
    const hadFocus = $('deck').contains(document.activeElement);
    $('deck').replaceChildren(...rows.map((row) => {
      const line = document.createElement('div');
      line.append(...row.map(({ name, label, icon, color, run }) => {
        const b = document.createElement('button');
        b.id = 'do-' + name;
        b.className = `key ${color}${icon ? '' : ' wide'}`;
        const face = document.createElement('span');
        if (icon) face.innerHTML = Screen.iconSvg(icon);
        const words = document.createElement('b');
        words.textContent = label;
        face.append(words);
        b.append(face);
        b.addEventListener('click', run);
        return b;
      }));
      return line;
    }));
    $('deck').dataset.mode = pet.stage === 'egg' ? 'egg' : mode;
    if (hadFocus) $('deck').querySelector('button')?.focus();
  }

  function turnPage() { page = (page + 1) % 3; beep(660); render(); }

  // Tapping the screen itself also works.
  function tapScreen(event) {
    const area = Screen.canvas.getBoundingClientRect();
    const y = (event.clientY - area.top) / area.height * Screen.H;
    if (pet.stage === 'egg') return act('warmEgg');
    const side = event.clientX < area.left + area.width / 2 ? -1 : 1;
    if (mode === 'catch') return; // handled by the whole scene, below
    if (mode === 'guess') return makeGuess(side);
    if (LISTS[mode]) return choose(Math.max(0, Math.min(LISTS[mode].length - 1, Math.floor((y - 11) / 17))));
    if (mode === 'quiz') {
      if (quiz.answer !== null) nextQuestion();
      return;
    }
    if (mode === 'stats') return turnPage();
    // Show what it needs first. If it needs nothing, tapping pets it.
    if ((Pet.need(pet, Date.now()) && pet.lesson !== 3) || pet.stage === 'gone' || Pet.isAsleep(pet, Date.now())) { say(greeting()); return render(); }
    act('cuddle');
  }

  function greeting() {
    const now = Date.now();
    if (pet.stage === 'egg') return `${Pet.NAMES[pet.form]}: ${Pet.FAMILIES[pet.family].about.toLowerCase()}. Keep it warm to hatch it, or try another egg.`;
    if (pet.stage === 'gone') return `${pet.name} packed a little bag and left at age ${pet.years}. Start a new egg in Options, under Settings.`;
    if (pet.paused) return `${pet.name} is on pause.`;
    if (Pet.need(pet, now)) return Pet.need(pet, now);
    if (Pet.isAsleep(pet, now)) return `${pet.name} is fast asleep.`;
    if (Pet.LESSONS[pet.lesson]) return Pet.LESSONS[pet.lesson][2];
    if (pet.food === 1) return `${pet.name} is getting hungry.`;
    if (pet.fun === 1) return `${pet.name} is getting bored.`;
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
    const { room } = Pet.FAMILIES[pet.family];
    if (growing) return drawGrowing();
    if (pet.stage === 'gone') {
      S.draw(PROPS.note, 26, 8);
      S.centered('AGE ' + pet.years, 25);
      S.centered('LOVE, ' + pet.name, 34);
      return;
    }
    if (asleep && !pet.lights) {
      const z = frame % 4;
      if (S.style === 'classic') S.clear(2); else S.room(frame, 0, room);
      S.creature(pet.form, 30, S.FLOOR, 'sleep', 1, pet.shiny);
      if (S.style !== 'classic') S.dim();
      S.text('Z', 45, 24 - z, 0); S.text('Z', 51, 16 - z, 1); S.text('Z', 57, 8 - z, 0);
      return;
    }
    S.room(frame, new Date(now).getHours(), room);
    // Movement follows smooth waves rather than fixed steps.
    let x = 32, y = S.FLOOR;
    if (!calm.matches && !pet.paused) {
      const hop = Math.abs(Math.sin(beat * 0.8));
      if (anim?.name === 'happy') y -= Math.round(hop * 6);
      else if (anim?.name === 'no') x += beat % 2 ? 2 : -2;
      else if (anim?.name === 'wobble') x += Math.round(2 * Math.sin(beat * 1.6));
      else if (!asleep && !pet.sick && !anim && pet.stage !== 'egg') {
        const stroll = Math.sin(beat * 0.07);
        x += Math.round(stroll * 6);
        if (Math.abs(Math.cos(beat * 0.07)) > 0.35) y -= Math.round(hop * 2);
      }
    }
    if (pet.stage === 'egg') { S.creature(pet.form, x, S.FLOOR, 'ok', frame); return; }
    for (let i = 0; i < pet.poops; i++) S.draw(PROPS.poop, 56 - (i % 2) * 8, i < 2 ? 39 : 32);
    S.creature(pet.form, x, y, mood(now), frame, pet.shiny);
    if (pet.shiny && !asleep) for (let i = 0; i < 3; i++) if ((beat + i * 5) % 15 < 4) sparkle(x + [-13, 12, 5][i], y - [14, 9, 22][i]);
    const head = S.FLOOR - SPRITES[pet.form].half.length;
    if (asleep) S.text('ZZZ', 46, head - 4 + frame % 2, S.color('#ffffff', 2));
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

  function sparkle(x, y) {
    const white = Screen.color('#ffffff', 2);
    Screen.box(x - 1, y, 3, 1, white);
    Screen.box(x, y - 1, 1, 3, white);
  }

  // Growing up: the old and new shapes swap faster and faster, then a burst.
  function grow(from, to) {
    if (calm.matches || mode !== 'home') return cheer();
    growing = { from, to, step: 0 };
    const timer = setInterval(() => {
      growing.step++;
      if (growing.step % 3 === 0) beep(300 + growing.step * 30);
      if (growing.step >= 26) { clearInterval(timer); growing = null; cheer(); }
      render();
    }, 90);
  }
  function cheer() { anim = { name: 'happy', left: 8 }; beep(523, 659, 784, 1047); }

  function drawGrowing() {
    const S = Screen;
    const { from, to, step } = growing;
    S.clear(S.style === 'classic' ? 2 : S.color('#2a1f5c', 2));
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8 + step * 0.08;
      for (let d = 14 + (step * 2 + i * 3) % 10; d < 44; d += 5) S.dot(32 + Math.cos(angle) * d, 26 + Math.sin(angle) * d, S.color(['#ffd23f', '#ff86b4', '#4fd8d0', '#a08bff'][i % 4], 0));
    }
    const every = step < 9 ? 4 : step < 18 ? 2 : 1;
    const form = Math.floor(step / every) % 2 ? to : from;
    S.creature(form, 32, 27 + Math.ceil(SPRITES[form].half.length / 2), 'shadow', 1);
  }

  function drawMenu() {
    const S = Screen;
    S.centered(mode === 'feed' ? 'FEED ' + pet.name : 'PLAY A GAME', 4);
    LISTS[mode].forEach(([, label, note, picture], i) => {
      const y = 11 + i * 17;
      S.draw(PROPS[picture], 10 + Math.floor((11 - PROPS[picture][0].length) / 2), y + 8 - Math.floor(PROPS[picture].length / 2));
      S.text(label, 25, y + 2);
      S.text(note, 25, y + 9, 1);
    });
  }

  function drawStats() {
    const S = Screen;
    if (page === 2) return drawClock(Date.now());
    S.centered(pet.name, 3);
    S.text(`${page + 1}/3`, 60, 3, 1);
    S.box(4, 10, 72, 1, 1);
    if (page === 1) return drawMoreStats();
    [['FOOD', pet.food], ['FUN', pet.fun]].forEach(([label, hearts], j) => {
      S.text(label, 6, 15 + j * 9);
      for (let i = 0; i < Pet.MAX_HEARTS; i++) S.draw(i < hearts ? PROPS.heart : PROPS.noHeart, 40 + i * 8, 15 + j * 9);
    });
    S.text('MANNERS', 6, 33);
    S.box(40, 33, 32, 5, 2); S.box(41, 34, 30, 3, 0);
    S.box(41, 34, Math.round(pet.discipline * 0.3), 3, S.color('#2f9e6b', 2));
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
    S.box(0, 0, S.W, S.FLOOR, S.color('#ffd9a8', 0));
    S.floor();
    S.text(`ROUND ${guess.round}`, 9, 4);
    S.text(`WINS ${guess.right}`, 48, 4);
    const { turn } = guess;
    S.creature(pet.form, 40 + turn * 14, S.FLOOR, turn ? (guess.won ? 'happy' : 'ok') : 'ok', turn ? 1 : frame, pet.shiny);
    if (turn) S.centered(guess.won ? 'YOU GOT IT!' : 'FOOLED YOU!', 16);
    else { S.centered('LEFT OR RIGHT?', 16 + frame % 2); }
  }

  function drawCatch() {
    const S = Screen;
    S.box(0, 0, S.W, S.FLOOR, S.color('#bfe9ff', 0));
    S.floor();
    S.text(game.score, 9, 4);
    for (let i = 0; i < 3; i++) S.draw(i < game.lives ? PROPS.heart : PROPS.noHeart, 51 + i * 7, 4);
    for (let y = 10; y < S.FLOOR; y += 4) { S.dot(28, y, 1); S.dot(52, y, 1); }
    S.creature(pet.form, LANES[game.lane], S.FLOOR, 'eat', Math.floor(game.wait / 5), pet.shiny);
    for (const thing of game.things) S.draw(PROPS[thing.bug ? 'bug' : 'packet'], LANES[thing.lane] - 4, thing.y);
  }

  function drawQuiz() {
    const S = Screen;
    const [question, right] = quiz.picked[quiz.round];
    if (quiz.answer !== null) {
      S.centered(quiz.answer ? 'YES!' : 'NOT QUITE', 5);
      S.creature(pet.form, 40, 42, quiz.answer ? 'happy' : 'sad', frame, pet.shiny);
      S.centered(right, 47);
      return;
    }
    S.wrap(question).forEach((line, i) => S.centered(line, 5 + i * 8));
    S.floor();
    S.creature(pet.form, 40, S.FLOOR, 'ok', frame, pet.shiny);
  }

  // Only the little screen, so it can move smoothly without redoing the page.
  function paintScreen(now) {
    Screen.view(mode === 'home' ? 'room' : 'words');
    if (LISTS[mode]) drawMenu();
    else if (mode === 'catch') drawCatch();
    else if (mode === 'stats') drawStats();
    else if (mode === 'guess') drawGuess();
    else if (mode === 'quiz') drawQuiz();
    else drawHome(now);
    Screen.paint();
  }

  function render() {
    const now = Date.now();
    paintScreen(now);
    renderDeck();
    renderMeters();
    const need = Boolean(Pet.need(pet, now));
    $('call').classList.toggle('on', need);
    $('toy').classList.toggle('calling', need && mode === 'home');
    // Light up the button that would help.
    if (mode === 'home') for (const name in ACTIONS) $('do-' + name)?.classList.toggle('glow', name === helper(now));
    $('pause').textContent = pet.paused ? 'Resume' : 'Pause';
    $('pause-now').textContent = pet.paused ? `${pet.name} is on pause.` : 'Time is running.';
    $('sound').textContent = sound ? 'Turn off' : 'Turn on';
    $('sound-now').textContent = sound ? 'Beeps are on.' : 'Beeps are off.';
    document.documentElement.dataset.shell = pet.shell;
    document.documentElement.dataset.screen = Screen.style;
    document.querySelectorAll('[name=screen]').forEach((r) => { r.checked = r.value === Screen.style; });
    document.querySelectorAll('[name=shell]').forEach((r) => { r.checked = r.value === pet.shell; });
    if (document.activeElement !== $('name')) $('name').value = pet.name;
    renderAlbum();
    renderPeek(now);
  }

  // The bars beside the toy.
  function renderMeters() {
    const hidden = pet.stage === 'egg' || pet.stage === 'gone';
    $('meters').classList.toggle('empty', hidden);
    for (const name of ['food', 'fun']) {
      const bar = $('bar-' + name);
      bar.setAttribute('aria-valuenow', pet[name]);
      bar.dataset.level = pet[name];
      [...bar.children].forEach((part, i) => part.classList.toggle('full', i < pet[name]));
    }
    const next = Pet.growth(pet);
    const age = `Age ${pet.years}`;
    $('bar-growth').style.setProperty('--part', next ? next.part : 1);
    $('growth-text').textContent = !next ? `Adult. ${age}` : `Grows up in ${next.minutes >= 60 ? Math.round(next.minutes / 60) + 'h' : next.minutes + 'm'}`;
  }

  function helper(now) {
    if (!Pet.need(pet, now)) {
      const lesson = Pet.LESSONS[pet.lesson]; // light up the button a tip talks about
      return lesson && pet.stage !== 'egg' && !Pet.isAsleep(pet, now) ? lesson[0] : null;
    }
    if (Pet.isAsleep(pet, now)) return 'light';
    if (pet.sick) return 'medicine';
    if (pet.food === 0) return 'feed';
    if (pet.fun === 0) return 'play';
    return pet.poops >= 3 ? 'clean' : null; // for a false alarm you must work it out
  }

  /* ---------- the album: every character, hidden until you raise it ---------- */
  let albumShown = '';
  function renderAlbum() {
    const found = pet.album.join() + '|' + pet.shinies.join();
    if (found === albumShown) return;
    if (albumShown) $('open-options').classList.add('fresh'); // a new sticker
    albumShown = found;
    let total = 0;
    $('album').innerHTML = Object.entries(Pet.FAMILIES).map(([key, family]) => {
      const forms = Pet.members(key);
      total += forms.length;
      return `<h3>${family.name}<small>${family.about}</small></h3><ul>${forms.map((form) => {
        const known = pet.album.includes(form), shiny = pet.shinies.includes(form);
        const words = known ? Pet.NAMES[form] + (shiny ? ' (shiny)' : '') : form === 'root' ? 'Secret' : 'Not yet';
        return `<li class="${known ? 'known' : ''}">${Screen.spriteSvg(form, !known, shiny)}<span>${words}</span></li>`;
      }).join('')}</ul>`;
    }).join('');
    $('album-count').textContent = `${pet.album.length} of ${total} found`;
  }

  /* ---------- the "peek inside" table: the pet's real variables ---------- */
  const PEEK = [
    ['stage', () => pet.stage, 'How grown up it is. Data has sizes too: bit, nibble, byte.'],
    ['family', () => pet.family, 'Which egg it came from. Decides what it can grow into.'],
    ['shiny', () => pet.shiny, 'Rare colours. Picked by a random number when the egg is made.'],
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
    feed: 'Rice fills food, cookies add fun.', play: 'Catch, Left or Right, and a quiz.',
    clean: 'Three messes make it sick.', light: 'Turn it off at bedtime, 11 PM.',
    medicine: 'For when the skull appears.', stats: 'Hearts, manners, age and the clock.',
    scold: 'Only when it calls for no reason.',
  };
  $('guide').innerHTML = Object.entries(HELP).map(([name, words]) =>
    `<div><dt>${Screen.iconSvg(name)}${ACTIONS[name][0]}</dt><dd>${words}</dd></div>`).join('');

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
      const before = lastForm;
      if (pet.stage === 'gone') goHome();
      else if (pet.stage === 'bit') { say(`It hatched!${pet.shiny ? ' Wow, a rare shiny one!' : ''} ${greeting()}`); save(); }
      else { say(`${pet.name} grew up! Say hello to ${Pet.NAMES[pet.form]}.`); save(); }
      if (pet.stage === 'gone') say(greeting());
      else grow(before, pet.form);
      lastForm = pet.form;
    }
    // Beep when it starts calling.
    const need = Boolean(Pet.need(pet, Date.now()));
    if (need && !calling && mode === 'home' && !growing) { say(greeting()); beep(1047, 1047, 1047); }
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
  // In the catch game either half of the whole page works, so on a tablet you
  // can play with your thumbs. pointerdown is quicker than click.
  $('scene').addEventListener('pointerdown', (event) => {
    if (mode !== 'catch' || event.target.closest('button, input')) return;
    moveCatch(event.clientX < innerWidth / 2 ? -1 : 1);
  });
  document.addEventListener('keydown', (event) => {
    if ($('options').open || event.target.matches('input') || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (side && mode === 'catch') moveCatch(side);
    else if (side && mode === 'guess') makeGuess(side);
    else if (event.key === 'Escape' && mode !== 'home') stop();
  });

  $('name').addEventListener('change', () => {
    pet.name = $('name').value.trim() || 'Byte';
    save();
    say(`Its name is ${pet.name}.`);
    render();
  });
  document.querySelectorAll('[name=shell]').forEach((r) => r.addEventListener('change', () => { pet.shell = r.value; save(); render(); }));
  document.querySelectorAll('[name=screen]').forEach((r) => r.addEventListener('change', () => {
    Screen.style = r.value;
    try { localStorage.setItem('bytepet-screen', r.value); } catch { /* fine */ }
    render();
  }));
  $('pause').addEventListener('click', () => act('pause'));
  $('skip').addEventListener('click', () => { $('skip-now').textContent = act('skipHour').say; });

  /* ---------- the options menu ---------- */
  const options = $('options');
  const tabs = [...document.querySelectorAll('[role=tab]')];
  function showTab(tab) {
    for (const t of tabs) {
      t.setAttribute('aria-selected', t === tab);
      t.tabIndex = t === tab ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = t !== tab;
    }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => { showTab(tab); beep(660); });
    tab.addEventListener('keydown', (event) => {
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!by) return;
      event.preventDefault();
      const next = tabs[(i + by + tabs.length) % tabs.length];
      showTab(next);
      next.focus();
    });
  });
  $('open-options').addEventListener('click', () => {
    goHome();
    say(greeting());
    render();
    $('open-options').classList.remove('fresh');
    $('confirm').hidden = true;
    $('skip-now').textContent = '';
    options.showModal();
    beep(660, 880);
  });
  $('close-options').addEventListener('click', () => options.close());

  // Full screen only works in some browsers, so the button hides elsewhere.
  $('full-row').hidden = !document.fullscreenEnabled;
  $('full').addEventListener('click', () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => { $('full-row').hidden = true; });
  });
  document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Leave' : 'Go full screen'; });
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
    pet = newEgg(pet);
    lastForm = pet.form;
    goHome();
    save();
    options.close();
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
  setInterval(() => {
    beat++;
    if (mode === 'home' && !growing && !document.hidden && !calm.matches && !options.open) paintScreen(Date.now());
  }, 125);

  Save.connect().then((online) => {
    if (online && (!stored || online.savedAt > pet.savedAt)) adopt(online);
    else if (touched) Save.pushOnline(JSON.stringify(pet));
  });

  // The Android app calls this when the tablet's Back button is pressed.
  // It answers true if there was something here to go back from.
  window.goBack = () => {
    if (options.open) { options.close(); return true; }
    if (mode !== 'home') { stop(); return true; }
    return false;
  };
}

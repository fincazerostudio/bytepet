/*
  pet.js - THE RULES
  ------------------
  This file knows what a pet is and how time changes it. It never touches the
  screen, so the rules can be tested without opening a browser.

  Big idea: the game does not run while the page is closed. We save the time of
  the last update (lastTick). When you come back, advance() replays every minute
  you missed, one by one, so the pet got hungry "while you were away".
*/
const Pet = (() => {
  const MINUTE = 60 * 1000;
  const HOUR = 60; // pet clocks count in minutes, so an hour is 60
  const DAY = 24 * HOUR;

  const MAX_HEARTS = 4;
  const EGG_TIME = MINUTE;
  const BEDTIME = 23;
  const WAKE_UP = 8;

  // How many awake minutes it takes to lose one heart, and when the stage ends.
  const STAGES = {
    bit: { food: 30, fun: 25, poop: 25, endsAt: 1 * HOUR, next: 'nibble' },
    nibble: { food: 75, fun: 90, poop: 200, endsAt: 1 * DAY, next: 'byte' },
    byte: { food: 100, fun: 110, poop: 240, endsAt: 3 * DAY, next: 'adult' },
    adult: { food: 130, fun: 140, poop: 280, endsAt: Infinity },
  };

  // Each egg is a family. An adult depends on care: great, good or poor.
  // The first family is bigger, with rules of its own in adultForm().
  const FAMILIES = {
    bits: { name: 'Bits', about: 'Digital creatures', room: 'lab', egg: 'egg', bit: 'bit', nibble: 'nibble', byte: 'byte',
      more: ['cache', 'guardian', 'packet', 'kernel', 'patch', 'daemon', 'glitch', 'root'] },
    paws: { name: 'Paws', about: 'Furry animals', room: 'forest', egg: 'pawEgg', bit: 'puff', nibble: 'kit', byte: 'scamp', great: 'panko', good: 'mochi', poor: 'bandit' },
    tide: { name: 'Tide', about: 'Sea creatures', room: 'sea', egg: 'tideEgg', bit: 'drip', nibble: 'guppy', byte: 'jelly', great: 'axel', good: 'inky', poor: 'crabby' },
    spooks: { name: 'Spooks', about: 'Friendly monsters', room: 'castle', egg: 'spookEgg', bit: 'blob', nibble: 'boo', byte: 'blink', great: 'scorch', good: 'bolts', poor: 'bones' },
    stars: { name: 'Stars', about: 'Visitors from space', room: 'space', egg: 'starEgg', bit: 'spark', nibble: 'comet', byte: 'zorp', great: 'nova', good: 'rover', poor: 'void' },
  };
  const ORDER = Object.keys(FAMILIES);

  // Every form in a family, from egg to adult.
  function members(family) {
    const f = FAMILIES[family];
    return [f.egg, f.bit, f.nibble, f.byte, ...(f.more || [f.great, f.good, f.poor])];
  }

  // Most names are just the form with a capital letter.
  const NAMES = { pawEgg: 'Paw egg', tideEgg: 'Tide egg', spookEgg: 'Spook egg', starEgg: 'Star egg', egg: 'Bit egg', gone: 'Gone' };
  for (const family of ORDER) for (const form of members(family)) NAMES[form] ??= form[0].toUpperCase() + form.slice(1);

  function create(now, name = 'Byte', shell = 'coral') {
    return {
      version: 1,
      name, shell,
      stage: 'egg',      // egg, bit, nibble, byte, adult or gone
      family: 'bits',    // which egg it came from
      form: 'egg',       // which creature it is right now
      shiny: false,      // rare colours, about 1 egg in 12
      album: [],         // every creature you have ever raised
      shinies: [],       // the ones you have raised in shiny colours
      lesson: 0,         // how far through the first-time tips you are
      hatchAt: now + EGG_TIME,
      lastTick: now,     // the last moment the rules were run
      savedAt: 0,
      age: 0,            // minutes since hatching
      years: 0,          // it turns one year older each morning
      slept: false,
      food: 2, fun: 2,   // hearts, 0 to 4
      weight: 5,
      poops: 0,
      sick: false, doses: 0,
      lights: true, awakeUntil: 0,
      paused: false,
      smarts: 0,         // quiz answers you got right
      discipline: 0,     // 0 to 100, goes up 25 at a time
      fussing: false,    // calling for attention when nothing is wrong
      best: 0,           // high score in the catch game
      mistakes: 0,       // times you left the pet needing something too long
      snackLoad: 0,      // too many snacks close together causes sickness
      // Stopwatches, in awake minutes.
      clock: { food: 0, fun: 0, poop: 0, snack: 0, starving: 0, bored: 0, dirty: 0, sick: 0, lit: 0, fuss: 0, fussing: 0 },
    };
  }

  // Pets saved by an older version of the game lack the newer variables.
  // Start from a fresh pet, then lay the saved values over the top.
  function upgrade(saved) {
    const fresh = create(saved.lastTick);
    const pet = { ...fresh, ...saved, clock: { ...fresh.clock, ...saved.clock } };
    if (saved.album === undefined) pet.album = ['egg'];
    if (!Object.hasOwn(FAMILIES, pet.family)) pet.family = 'bits';
    if (saved.years === undefined) pet.years = Math.floor(saved.age / DAY);
    remember(pet);
    return pet;
  }

  function remember(pet) {
    if (pet.form !== 'gone' && !pet.album.includes(pet.form)) pet.album = [...pet.album, pet.form];
    if (pet.shiny && pet.form !== 'gone' && !pet.shinies.includes(pet.form)) pet.shinies = [...pet.shinies, pet.form];
  }

  function isAsleep(pet, time) {
    if (!['nibble', 'byte', 'adult'].includes(pet.stage)) return false;
    if (time < pet.awakeUntil) return false;
    const hour = new Date(time).getHours();
    return hour >= BEDTIME || hour < WAKE_UP;
  }

  // Bring the pet up to date. Returns true if at least one minute was replayed.
  function advance(pet, now) {
    if (pet.stage === 'gone') return false;
    if (pet.paused) { pet.lastTick = now; return false; }

    if (pet.stage === 'egg') {
      if (now < pet.hatchAt) return false;
      remember(pet);
      pet.stage = 'bit';
      pet.form = FAMILIES[pet.family].bit;
      remember(pet);
      pet.lastTick = pet.hatchAt;
    }

    let changed = false;
    while (pet.lastTick + MINUTE <= now && pet.stage !== 'gone') {
      pet.lastTick += MINUTE;
      liveOneMinute(pet, pet.lastTick);
      changed = true;
    }
    return changed;
  }

  function liveOneMinute(pet, time) {
    const c = pet.clock;
    pet.age++;
    growUp(pet);

    // Sleeping pets do not get hungry. They only want the lights off.
    if (isAsleep(pet, time)) {
      pet.slept = true;
      pet.fussing = false;
      if (pet.lights && ++c.lit === 30) pet.mistakes++;
      return;
    }
    if (pet.slept && time >= pet.awakeUntil) { pet.slept = false; pet.years++; }
    if (c.lit > 0 || !pet.lights) { c.lit = 0; pet.lights = true; }

    const speed = STAGES[pet.stage];
    if (++c.food >= speed.food) { c.food = 0; pet.food = Math.max(0, pet.food - 1); }
    if (++c.fun >= speed.fun) { c.fun = 0; pet.fun = Math.max(0, pet.fun - 1); }
    if (++c.poop >= speed.poop) { c.poop = 0; pet.poops = Math.min(4, pet.poops + 1); }
    if (++c.snack >= 90) { c.snack = 0; pet.snackLoad = Math.max(0, pet.snackLoad - 1); }

    // An empty heart bar for a full hour counts as one care mistake.
    c.starving = pet.food === 0 ? c.starving + 1 : 0;
    c.bored = pet.fun === 0 ? c.bored + 1 : 0;
    c.dirty = pet.poops >= 3 ? c.dirty + 1 : 0;
    if (c.starving === 60) pet.mistakes++;
    if (c.bored === 60) pet.mistakes++;

    // Growing pets test you: now and then they call when nothing is wrong.
    // Scolding them then teaches discipline. After an hour they give up.
    if (pet.fussing) {
      if (++c.fussing >= 60) { pet.fussing = false; c.fuss = 0; }
    } else if (pet.stage !== 'bit' && pet.discipline < 100 && ++c.fuss >= 240 && !realNeed(pet)) {
      pet.fussing = true;
      c.fuss = c.fussing = 0;
    }

    if (!pet.sick && (c.starving >= 6 * HOUR || c.dirty >= 3 * HOUR)) getSick(pet);
    if (pet.sick && ++c.sick >= 30 * HOUR) pet.stage = pet.form = 'gone';
  }

  function growUp(pet) {
    // The secret character: a Guardian that is still thriving after a week.
    if (pet.form === 'guardian' && pet.age >= 7 * DAY) { pet.form = 'root'; remember(pet); }

    if (pet.age < STAGES[pet.stage].endsAt) return;
    pet.stage = STAGES[pet.stage].next;
    pet.form = FAMILIES[pet.family][pet.stage];
    if (pet.stage === 'nibble') pet.clock.fuss = 220; // first test comes early
    if (pet.form === 'byte' && pet.mistakes > 2) pet.form = 'cache';
    if (pet.stage === 'adult') pet.form = adultForm(pet);
    remember(pet);
  }

  // How you raised it decides who it becomes.
  function adultForm({ family, mistakes, discipline, smarts }) {
    if (family !== 'bits') {
      const { great, good, poor } = FAMILIES[family];
      if (mistakes > 8) return poor;
      return mistakes <= 3 && discipline >= 50 ? great : good;
    }
    if (mistakes <= 3) {
      if (discipline >= 75 && smarts >= 15) return 'guardian';
      return discipline >= 50 ? 'packet' : 'kernel';
    }
    if (mistakes <= 8) return discipline >= 50 ? 'patch' : 'daemon';
    return 'glitch';
  }

  function getSick(pet) {
    pet.sick = true;
    pet.doses = 2;
    pet.clock.sick = 0;
  }

  /*
    ACTIONS - what the player can do.
    Each one changes the pet and returns what happened:
      ok      did it work?
      say     the sentence shown under the toy
      anim    which little animation to play
  */
  const yes = (say, anim) => ({ ok: true, say, anim });
  const no = (say) => ({ ok: false, say, anim: 'no' });

  // Checks shared by every action. Returns a refusal, or null if all is well.
  function blocked(pet, now) {
    if (pet.stage === 'gone') return no(`${pet.name} has left. Start a new egg when you are ready.`);
    if (pet.stage === 'egg') return no('It is still an egg. Tap the screen to help it hatch.');
    if (pet.paused) return no(`${pet.name} is on pause. Press Resume first.`);
    if (isAsleep(pet, now)) return no(`${pet.name} is asleep. Use the light to wake it for half an hour.`);
    return null;
  }

  const actions = {
    warmEgg(pet) {
      if (pet.stage !== 'egg') return no('The egg has already hatched.');
      pet.hatchAt -= 6 * 1000;
      return yes('You warm the egg. It wobbles.', 'wobble');
    },

    swapEgg(pet) {
      if (pet.stage !== 'egg') return no('The egg has already hatched.');
      pet.family = ORDER[(ORDER.indexOf(pet.family) + 1) % ORDER.length];
      pet.form = FAMILIES[pet.family].egg;
      return yes(`${NAMES[pet.form]}. ${FAMILIES[pet.family].about} live in this one.`, 'wobble');
    },

    meal(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.sick) return no(`${pet.name} feels too sick to eat. Try medicine.`);
      if (pet.food >= MAX_HEARTS) return no(`${pet.name} is full.`);
      pet.food++;
      pet.weight++;
      pet.clock.food = 0;
      return yes(`${pet.name} eats a rice bowl. Food is now ${pet.food} of 4.`, 'meal');
    },

    snack(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.sick) return no(`${pet.name} feels too sick to eat. Try medicine.`);
      pet.fun = Math.min(MAX_HEARTS, pet.fun + 1);
      pet.weight += 2;
      pet.snackLoad++;
      if (pet.snackLoad >= 5) {
        getSick(pet);
        return yes('That was one cookie too many. Now it has a tummy ache.', 'snack');
      }
      return yes(`${pet.name} munches a cookie. Tasty, but go easy on them.`, 'snack');
    },

    light(pet, now) {
      const asleep = isAsleep(pet, now);
      if (!asleep) {
        const stop = blocked(pet, now);
        if (stop) return stop;
        return no(`${pet.name} is wide awake, so the light stays on. Bedtime is 11 PM.`);
      }
      if (pet.paused) return blocked(pet, now);
      if (pet.lights) {
        pet.lights = false;
        return yes('Lights off. Good night.', null);
      }
      pet.lights = true;
      pet.awakeUntil = now + 30 * MINUTE;
      return yes(`${pet.name} wakes up for half an hour.`, 'happy');
    },

    medicine(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (!pet.sick) return no(`${pet.name} is healthy. No medicine needed.`);
      pet.doses--;
      if (pet.doses > 0) return yes('One more dose should do it.', 'medicine');
      pet.sick = false;
      pet.snackLoad = 0;
      pet.clock.sick = pet.clock.starving = pet.clock.dirty = 0;
      return yes(`${pet.name} feels better!`, 'happy');
    },

    clean(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.poops === 0) return no('The floor is already clean.');
      pet.poops = 0;
      pet.clock.dirty = 0;
      return yes('Whoosh. All clean.', 'clean');
    },

    scold(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.fussing) {
        pet.fussing = false;
        pet.clock.fuss = 0;
        pet.discipline = Math.min(100, pet.discipline + 25);
        return yes(`${pet.name} was only fussing, and learns its lesson. Discipline is ${pet.discipline}%.`, 'scold');
      }
      pet.fun = Math.max(0, pet.fun - 1);
      return { ok: true, say: `${pet.name} did nothing wrong! That cost one fun heart.`, anim: 'no' };
    },

    canPlay(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.sick) return no(`${pet.name} is too sick to play. Try medicine.`);
      return yes('', null);
    },

    finishQuiz(pet, now, right, total) {
      pet.smarts += right;
      pet.weight = Math.max(5, pet.weight - 1);
      if (right * 2 <= total) return no(`${right} of ${total}. Good practice, try again!`);
      pet.fun = Math.min(MAX_HEARTS, pet.fun + (right === total ? 2 : 1));
      pet.clock.fun = 0;
      return yes(`${right} of ${total} right. ${pet.name} had fun!`, 'happy');
    },

    // The original rule: win three of five rounds to fill one heart.
    finishGuess(pet, now, right, total) {
      pet.weight = Math.max(5, pet.weight - 1);
      if (right * 2 <= total) return no(`${right} of ${total}. ${pet.name} fooled you this time.`);
      pet.fun = Math.min(MAX_HEARTS, pet.fun + 1);
      pet.clock.fun = 0;
      return yes(`${right} of ${total}! You read its mind.`, 'happy');
    },

    finishCatch(pet, now, score) {
      const record = score > pet.best;
      if (record) pet.best = score;
      pet.weight = Math.max(5, pet.weight - 1);
      if (score < 8) return no(`You caught ${score}. Catch 8 to cheer ${pet.name} up.`);
      pet.fun = Math.min(MAX_HEARTS, pet.fun + (score >= 20 ? 2 : 1));
      pet.clock.fun = 0;
      return yes(`You caught ${score}! ${record ? 'New high score!' : `The record is ${pet.best}.`}`, 'happy');
    },

    // Petting is free. It changes nothing except your mood.
    cuddle(pet, now) {
      const stop = blocked(pet, now);
      if (stop) return stop;
      if (pet.sick) return no(`${pet.name} leans on you. It needs medicine.`);
      const lines = ['does a happy hop.', 'boops you back.', 'makes a tiny modem noise.', 'thinks you are the best.', 'wiggles.'];
      return yes(`${pet.name} ${lines[Math.floor(Math.random() * lines.length)]}`, 'happy');
    },

    pause(pet, now) {
      if (pet.stage === 'gone') return blocked(pet, now);
      if (pet.paused && pet.stage === 'egg') pet.hatchAt = now + EGG_TIME;
      pet.paused = !pet.paused;
      pet.lastTick = now;
      return yes(pet.paused ? 'Paused. No time passes until you press Resume.' : 'Welcome back! Time is moving again.', null);
    },

    // The time machine: pretend the last update was an hour earlier.
    skipHour(pet, now) {
      if (pet.stage === 'gone' || pet.paused) return blocked(pet, now);
      const hour = 60 * MINUTE;
      if (pet.stage === 'egg') pet.hatchAt = now;
      else { pet.lastTick -= hour; pet.awakeUntil -= hour; }
      advance(pet, now);
      return yes(isAsleep(pet, now)
        ? `An hour passed, but ${pet.name} is asleep, and sleeping pets do not get hungry.`
        : 'You skipped ahead one hour.', null);
    },
  };

  // Tips for someone who has never had a virtual pet. Each one waits for you to
  // do the thing it describes. [button to light up, action that finishes it, words]
  const LESSONS = [
    ['feed', 'meal', 'First, food. Press Feed, then Rice bowl.'],
    ['play', 'finish', 'Now some fun. Press Play and pick any game.'],
    ['stats', 'stats', 'Nice! Press Stats to see its hearts, age and more.'],
    [null, 'cuddle', 'Last one: tap your pet to give it a cuddle.'],
  ];

  // Call this whenever the player does something. Returns true if a tip was finished.
  function learn(pet, action) {
    const lesson = LESSONS[pet.lesson];
    if (!lesson || !action.startsWith(lesson[1])) return false;
    pet.lesson++;
    return true;
  }

  // How far it is to the next stage: { part: 0 to 1, minutes } or null for adults.
  function growth(pet) {
    if (!STAGES[pet.stage] || pet.stage === 'adult') return null;
    const start = { bit: 0, nibble: STAGES.bit.endsAt, byte: STAGES.nibble.endsAt }[pet.stage];
    const { endsAt } = STAGES[pet.stage];
    return { part: (pet.age - start) / (endsAt - start), minutes: endsAt - pet.age };
  }

  // The most urgent thing the pet needs, or null. This lights the call icon.
  function need(pet, now) {
    if (pet.stage === 'egg' || pet.stage === 'gone' || pet.paused) return null;
    if (isAsleep(pet, now)) return pet.lights ? `${pet.name} is asleep with the light on. Turn it off.` : null;
    if (pet.fussing && !realNeed(pet)) return `${pet.name} is calling, but it has food and fun. Is it just being fussy?`;
    return realNeed(pet);
  }

  function realNeed(pet) {
    if (pet.sick) return `${pet.name} is sick and needs medicine.`;
    if (pet.food === 0) return `${pet.name} is starving.`;
    if (pet.fun === 0) return `${pet.name} is bored.`;
    if (pet.poops >= 3) return 'The floor needs cleaning.';
    return null;
  }

  return { create, upgrade, advance, isAsleep, actions, need, learn, growth, members, LESSONS, FAMILIES, NAMES, MAX_HEARTS };
})();

// Browsers ignore this line. It lets the tests (which run in Node) load the file.
if (typeof module !== 'undefined') module.exports = Pet;

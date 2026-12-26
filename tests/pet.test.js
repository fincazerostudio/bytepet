// Run with:  node --test
// Each test sets up a pet, moves time forward, and checks the result.
const test = require('node:test');
const assert = require('node:assert/strict');
const Pet = require('../js/pet.js');
const QUESTIONS = require('../js/quiz.js');

const MIN = 60 * 1000, HOUR = 60 * MIN;
const NOON = new Date(2026, 0, 5, 12, 0).getTime();

function hatched(at = NOON) {
  const pet = Pet.create(at - MIN);
  Pet.advance(pet, at);
  return pet;
}

// Check in every so many minutes and fix whatever is wrong.
function careFor(pet, from, hours, { every = 60, quiz = false, scold = false } = {}) {
  let now = from;
  for (let m = 0; m < hours * 60; m += every) {
    now += every * MIN;
    Pet.advance(pet, now);
    if (Pet.isAsleep(pet, now)) { if (pet.lights) Pet.actions.light(pet, now); continue; }
    if (pet.fussing && scold) Pet.actions.scold(pet, now);
    while (pet.sick) Pet.actions.medicine(pet, now);
    Pet.actions.clean(pet, now);
    while (pet.food < 4) Pet.actions.meal(pet, now);
    while (pet.fun < 4) Pet.actions.finishQuiz(pet, now, quiz ? 3 : 2, 3);
  }
  return now;
}

test('the egg hatches after a minute, or sooner if you warm it', () => {
  const pet = Pet.create(NOON);
  Pet.advance(pet, NOON + 30 * 1000);
  assert.equal(pet.stage, 'egg');
  for (let i = 0; i < 5; i++) Pet.actions.warmEgg(pet);
  Pet.advance(pet, NOON + 30 * 1000);
  assert.equal(pet.stage, 'bit');
});

test('hearts drop while you are away', () => {
  const pet = hatched();
  Pet.advance(pet, NOON + 30 * MIN);
  assert.equal(pet.food, 1);
  assert.equal(pet.fun, 1);
});

test('closing the page gives the same result as leaving it open', () => {
  const closed = hatched(), open = hatched();
  const end = NOON + 40 * HOUR + 1234;
  Pet.advance(closed, end);
  for (let t = NOON; t < end; t += 777 * 100) Pet.advance(open, t);
  Pet.advance(open, end);
  assert.deepEqual(open, closed);
});

test('feeding stops when full, and sick pets refuse food', () => {
  const pet = hatched();
  Pet.actions.meal(pet, NOON);
  Pet.actions.meal(pet, NOON);
  assert.equal(pet.food, 4);
  assert.equal(Pet.actions.meal(pet, NOON).ok, false);
  pet.food = 1; pet.sick = true;
  assert.equal(Pet.actions.meal(pet, NOON).ok, false);
});

test('five quick cookies cause a tummy ache and two doses cure it', () => {
  const pet = hatched();
  for (let i = 0; i < 5; i++) Pet.actions.snack(pet, NOON);
  assert.equal(pet.sick, true);
  Pet.actions.medicine(pet, NOON);
  assert.equal(pet.sick, true);
  Pet.actions.medicine(pet, NOON);
  assert.equal(pet.sick, false);
});

test('it sleeps at night, does not get hungry, and can be woken', () => {
  const pet = hatched();
  const night = careFor(pet, NOON, 11.5, { every: 30 });
  assert.equal(Pet.isAsleep(pet, night), true);
  const food = pet.food;
  Pet.advance(pet, night + 5 * HOUR);
  assert.equal(pet.food, food);
  assert.equal(Pet.actions.light(pet, night + 5 * HOUR).ok, true);
  assert.equal(Pet.isAsleep(pet, night + 5 * HOUR), false);
  Pet.advance(pet, night + 10 * HOUR);
  assert.equal(pet.lights, true, 'lights come back on in the morning');
});

test('good care, manners and quiz scores raise a Guardian, then the secret Root', () => {
  const pet = hatched();
  const now = careFor(pet, NOON, 73, { every: 30, quiz: true, scold: true });
  assert.equal(pet.discipline, 100);
  assert.equal(pet.form, 'guardian');
  careFor(pet, now, 97, { every: 30, quiz: true });
  assert.equal(pet.form, 'root');
  assert.deepEqual(pet.album, ['egg', 'bit', 'nibble', 'byte', 'guardian', 'root']);
});

test('good care with no quiz practice raises a Kernel', () => {
  const pet = hatched();
  careFor(pet, NOON, 71);
  pet.smarts = 0;
  Pet.advance(pet, NOON + 73 * HOUR);
  assert.equal(pet.form, 'kernel');
});

test('a forgotten pet survives a day but leaves within four', () => {
  const pet = hatched();
  Pet.advance(pet, NOON + 24 * HOUR);
  assert.notEqual(pet.stage, 'gone');
  Pet.advance(pet, NOON + 96 * HOUR);
  assert.equal(pet.stage, 'gone');
});

test('the catch game keeps the best score and rewards 8 or more', () => {
  const pet = hatched();
  assert.equal(Pet.actions.finishCatch(pet, NOON, 5).ok, false);
  assert.equal(pet.fun, 2);
  Pet.actions.finishCatch(pet, NOON, 12);
  Pet.actions.finishCatch(pet, NOON, 9);
  assert.equal(pet.best, 12);
  assert.equal(pet.fun, 4);
});

test('scolding only helps when the pet is fussing', () => {
  const pet = hatched();
  careFor(pet, NOON, 2, { every: 10 });
  assert.equal(pet.fussing, true);
  Pet.actions.scold(pet, NOON + 2 * HOUR);
  assert.equal(pet.discipline, 25);
  const fun = pet.fun;
  Pet.actions.scold(pet, NOON + 2 * HOUR);
  assert.equal(pet.discipline, 25);
  assert.equal(pet.fun, fun - 1);
});

test('it turns one year older each morning', () => {
  const pet = hatched();
  careFor(pet, NOON, 48);
  assert.equal(pet.years, 2);
});

test('a pet saved by the first version still loads', () => {
  const old = Pet.create(NOON);
  Object.assign(old, { stage: 'nibble', form: 'nibble', name: 'Zip', age: 100 });
  for (const key of ['years', 'slept', 'discipline', 'fussing', 'album', 'best']) delete old[key];
  delete old.clock.fuss; delete old.clock.fussing;
  const pet = Pet.upgrade(JSON.parse(JSON.stringify(old)));
  Pet.advance(pet, NOON + 5 * HOUR);
  assert.equal(pet.name, 'Zip');
  assert.equal(pet.discipline, 0);
  assert.ok(Number.isFinite(pet.clock.fuss));
  assert.deepEqual(pet.album, ['egg', 'nibble']);
});

test('every family grows from its own egg into its own adults', () => {
  for (const family of Object.keys(Pet.FAMILIES)) {
    const members = Pet.members(family);
    for (const care of ['careful', 'forgetful']) {
      const pet = Pet.create(NOON - MIN);
      while (pet.family !== family) Pet.actions.swapEgg(pet);
      Pet.advance(pet, NOON);
      careFor(pet, NOON, 73, { every: care === 'careful' ? 30 : 480, scold: care === 'careful' });
      assert.equal(pet.stage, 'adult', family);
      assert.ok(pet.album.length >= 5, family);
      assert.ok(pet.album.every((form) => members.includes(form)), `${family}: ${pet.album}`);
      if (family !== 'bits') assert.equal(pet.form, Pet.FAMILIES[family][care === 'careful' ? 'great' : 'poor'], `${family} ${care} ${pet.mistakes}`);
    }
  }
});

test('the first-time tips wait for the right action', () => {
  const pet = hatched();
  assert.equal(Pet.learn(pet, 'snack'), false);
  for (const action of ['meal', 'finishCatch', 'stats', 'cuddle']) assert.equal(Pet.learn(pet, action), true);
  assert.equal(Pet.learn(pet, 'meal'), false);
});

test('every creature has a drawing with even rows', () => {
  const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
  const read = (name) => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8');
  const SPRITES = vm.runInNewContext(`${read('sprites.js')}\n${read('creatures.js')}\nSPRITES`);
  const forms = Object.keys(Pet.FAMILIES).flatMap(Pet.members);
  assert.deepEqual([...forms].sort(), Object.keys(SPRITES).sort());
  for (const form of forms) {
    const { half } = SPRITES[form];
    half.forEach((row, i) => assert.equal(row.length, half[0].length, `${form} row ${i}`));
    assert.ok(half.length <= 25 && half[0].length <= 12, form);
  }
});

test('pause stops time', () => {
  const pet = hatched();
  Pet.actions.pause(pet, NOON);
  Pet.advance(pet, NOON + 500 * HOUR);
  Pet.actions.pause(pet, NOON + 500 * HOUR);
  Pet.advance(pet, NOON + 500 * HOUR);
  assert.equal(pet.food, 2);
  assert.equal(pet.age, 0);
});

test('every quiz question fits on the screen', () => {
  for (const [q, right, wrong, why] of QUESTIONS) {
    assert.ok(q.length <= 38, q);
    assert.ok(right.length <= 16 && wrong.length <= 16, q);
    assert.notEqual(right, wrong);
    assert.ok(why.length > 10);
  }
});

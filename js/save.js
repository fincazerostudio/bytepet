/*
  save.js - THE MEMORY
  --------------------
  Turns the pet into text (JSON) and keeps it in localStorage, a small notebook
  the browser holds for each website. It stays on this device only.

  When the game is opened as a Claude artifact there is also a private online
  copy, so the same pet shows up on your phone and your computer. Anywhere else
  that part quietly does nothing.
*/
const Save = (() => {
  const KEY = 'bytepet-save';
  let cloud = null;   // the online document, once connected
  let queue = Promise.resolve(); // online writes wait here, one at a time

  // Never trust saved data blindly: check it before using it.
  function check(data) {
    const good = data && data.version === 1 && typeof data.name === 'string' &&
      Number.isFinite(data.lastTick) && Number.isFinite(data.savedAt) &&
      Number.isFinite(data.hatchAt) && typeof data.clock === 'object' && data.clock !== null &&
      (data.stage === 'gone' || Object.hasOwn(SPRITES, data.form));
    return good ? Pet.upgrade(data) : null;
  }

  function load() {
    try { return check(JSON.parse(localStorage.getItem(KEY))); }
    catch { return null; }
  }

  function store(pet) {
    pet.savedAt = Date.now();
    const copy = JSON.stringify(pet);
    try { localStorage.setItem(KEY, copy); } catch { /* private window: play on without saving */ }
    pushOnline(copy);
  }

  function pushOnline(copy) {
    if (cloud) queue = queue.then(() => cloud.set(JSON.parse(copy))).catch(() => {});
  }

  async function connect() {
    if (!window.claude?.use) return null;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return null;
      const doc = db.doc(`data/users/${await user.id()}/save`);
      const found = await doc.get();
      if (!found.exists && found.metadata?.fromCache) return null; // not a sure answer
      cloud = doc;
      return found.exists ? check(JSON.parse(JSON.stringify(found.data()))) : null;
    } catch { return null; }
  }

  async function latest() {
    if (!cloud) return null;
    try {
      await queue;
      const found = await cloud.get();
      return found.exists ? check(JSON.parse(JSON.stringify(found.data()))) : null;
    } catch { return null; }
  }

  return { load, store, connect, latest, pushOnline };
})();

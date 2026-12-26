# Byte Pet

My own Tamagotchi. It hatches, gets hungry, makes a mess, falls asleep, and grows
into something different depending on how well it is cared for.

**To play in a browser:** download this repository and double-click `index.html`.

**To play as an Android app:** build `BytePet.apk` with `android/build.sh` (see below), copy it to your
tablet and open it. It works with no internet and asks for no permissions.

## How to play

Press a button to look after your pet, and tap the pet itself to cuddle it. The red light above the
screen comes on when it needs you, and the button that helps will glow. It is made for a tablet,
upright or sideways, and also fits a phone or computer. **Options** holds the sticker album, shells,
screen style, settings and help.

- **Feed** it rice for food, or cookies for fun. Five cookies too close together cause a tummy ache.
- **Play** Catch (grab packets, dodge bugs), Left or Right (the 1996 game) or the Quiz (IT support and security questions).
- **Clean** up, give **medicine** when it is sick, and turn off the **light** at bedtime (11 PM).
- **Discipline** it when it calls for no reason. Scolding it when it did nothing wrong costs a heart.
- **Stats** shows hearts, manners, age and the clock.
- Time passes while the page is closed. Press **Pause** if you are going away.

There are five eggs, and each one is a family with its own room. Press **Other egg** to choose before it hatches.

| Egg | Family | Can grow into |
| --- | --- | --- |
| Bit | Digital creatures | Six adults and a secret one |
| Paw | Furry animals | Panko, Mochi, Bandit |
| Tide | Sea creatures | Axel, Inky, Crabby |
| Spook | Friendly monsters | Scorch, Bolts, Bones |
| Star | Visitors from space | Nova, Rover, Void |

A pet grows after 1 hour, 1 day and 3 days. Which adult you get depends on your care and its manners.
About one egg in twelve is a rare shiny in different colours. The sticker album has all 40 to find.

## How the code is organised

The files are split by job, so each one can be understood on its own.

| File | Its job |
| --- | --- |
| `index.html` | What is on the page (structure) |
| `style.css` | What it looks like (colours, sizes, layout) |
| `js/pet.js` | The rules: hunger, sleep, sickness, growing up |
| `js/quiz.js` | The quiz questions. An easy first file to edit |
| `js/sprites.js` | The drawings, made of text |
| `js/creatures.js` | The drawings for the Paw, Tide, Spook and Star families |
| `js/screen.js` | Draws dots on the little screen, in colour or classic style |
| `js/save.js` | Remembers the pet |
| `js/main.js` | Connects the buttons, the rules and the screen |
| `img/room.webp` | The homelab room behind the toy, from the first version |
| `manifest.webmanifest` | Name and icon, for adding the game to a home screen once it is on a web server |
| `fonts/` | The lettering, kept here so it works offline |
| `android/` | Wraps the game as an Android app |
| `tests/pet.test.js` | Checks that the rules work |

Good first changes to try:

1. Add a question to `js/quiz.js`.
2. Change a creature's colours in `js/creatures.js`.
3. Change a shell's `--main` colour in `style.css`.
4. Change `food: 75` in `js/pet.js` to make a Nibble hungrier or calmer.

## Running the tests

With [Node.js](https://nodejs.org) installed, run this in the project folder:

```
node --test
```

## Building the Android app

`android/build.sh` lists each step and the tools it needs. It asks for a signing key, which proves that
an update comes from you. Keep that key private and never commit it: `.gitignore` already blocks it.
Raise `android:versionCode` in `android/AndroidManifest.xml` each time you build an update.

## The first version

The original Flutter app is still in this repository's history, up to commit `ff7dfd7`.

## Credits

Fonts: Rubik and Titan One, from Google Fonts, under the SIL Open Font License.

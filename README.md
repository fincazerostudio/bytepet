# Byte Pet

My own Tamagotchi. It hatches, gets hungry, makes a mess, falls asleep, and grows
into something different depending on how well it is cared for.

**To play:** download this repository and double-click `index.html`. There is
nothing to install.

## How to play

| Button | What it does |
| --- | --- |
| A | Move to the next icon |
| B | Choose it |
| C | Go back |

You can also tap the icons and the screen, or use the A, B and C keys.

- **Feed** it rice for food, or cookies for fun. Five cookies too close together cause a tummy ache.
- **Play** Catch (grab packets, dodge bugs) or the Quiz (IT support and security questions).
- **Clean** up, give **medicine** when it is sick, and turn off the **light** at bedtime (11 PM).
- When the bell lights up, it needs you.
- Time passes while the page is closed. Press **Pause** if you are going away.

It grows from Bit to Nibble (1 hour) to Byte (1 day) to an adult (3 days). There are three adults.

## How the code is organised

The files are split by job, so each one can be understood on its own.

| File | Its job |
| --- | --- |
| `index.html` | What is on the page (structure) |
| `style.css` | What it looks like (colours, sizes, layout) |
| `js/pet.js` | The rules: hunger, sleep, sickness, growing up |
| `js/quiz.js` | The quiz questions. An easy first file to edit |
| `js/sprites.js` | The drawings, made of text |
| `js/screen.js` | Draws dots on the little LCD |
| `js/save.js` | Remembers the pet |
| `js/main.js` | Connects the buttons, the rules and the screen |
| `tests/pet.test.js` | Checks that the rules work |

Good first changes to try:

1. Add a question to `js/quiz.js`.
2. Change `--shell` in `style.css`.
3. Change `food: 75` in `js/pet.js` to make a Nibble hungrier or calmer.

## Running the tests

With [Node.js](https://nodejs.org) installed, run this in the project folder:

```
node --test
```

## The first version

The original Flutter app is still in this repository's history, up to commit `ff7dfd7`.

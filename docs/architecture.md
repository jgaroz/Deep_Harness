# Architecture

How the game is put together, and where to make a change. For texts and puzzles read [levels.md](levels.md), for
pictures and styles [artwork.md](artwork.md), and for the reasons behind it all [decisions.md](decisions.md).

## The parts

```mermaid
flowchart LR
  levels["levels.js: texts, puzzles, Rules"] --> engines["engines.js: one function per type of puzzle"]
  drawings["icons.js, cast.js, scenes.js: SVG drawings"] --> engines
  engines --> main["main.js: map, dives, progress, hints, dialogs"]
  world["ocean.js: canvas, sound.js: sounds"] --> main
  levels --> solver["tools/solver.js: finds the answers"]
  solver --> tests["tests and tools"]
```

`index.html` loads eight classic scripts, one after the other. Each one adds a few global names that the later ones use:

| Script       | Global names                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `levels.js`  | `ZONES`, `LEVELS`, `Rules`                                                                                 |
| `icons.js`   | `icon`, `badge`, `tone`, `pearl`, `pearls`, `ICONS`                                                        |
| `cast.js`    | `CORES`, `pip`, `bust`, `orb`, `captain`, `crab`, `scout`, `clam`, `crack`, `helm`, `gearArt`              |
| `scenes.js`  | `scene`, `binArt`, `DIAL`, `PROP`, `SCENES`, `BINS`                                                        |
| `ocean.js`   | `Ocean`                                                                                                    |
| `sound.js`   | `Sound`                                                                                                    |
| `engines.js` | `Engines`, `esc`, `sea`                                                                                    |
| `main.js`    | none: it starts the game                                                                                   |

`levels.js` has no page code in it, so the tests and the tools can load it in Node. Keep it that way.

## The life of a dive

1. The player clicks a dive on the map. `brief()` shows the story and three lesson cards.
2. `begin()` fills the hull, and `stage()` hands the first puzzle to `Engines[stage.type]`.
3. Every mistake breaks one helmet of the hull. With none left, `lost()` says why and offers another try.
4. Every solved puzzle calls `api.done()`. From the second puzzle on, a checkpoint is saved, and a lost or interrupted
   dive goes on from there.
5. After the last puzzle, `won()` counts the pearls, saves them, and shows the debriefing.

Pearls depend on the mistakes of the whole dive: three for `par` mistakes or fewer, two for one more, otherwise one.
A better result replaces an old one, and a worse one never does.

## A puzzle

A puzzle is a function `Engines[type](el, stage, api)`. It draws in `el`, takes everything it needs from `stage` (an
object of `levels.js`), and tells the game what happens through `api`:

| Call                               | Use it                                                                             |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| `api.good(text)`                   | after a right answer                                                               |
| `api.bad(text)`                    | after a mistake. It returns `false` when the hull is gone                          |
| `api.over(reason)`                 | then, to end the dive. The player reads the reason                                 |
| `api.done()`                       | when the puzzle is solved                                                          |
| `api.progress(part)`               | to move the pearl in the top bar, from 0 to 1                                      |
| `api.say(text, mood)`              | to make Pip speak                                                                  |
| `api.live()`                       | after every `await`: `false` means that the player has left, so stop               |
| `api.every(fn)`                    | to run `fn(seconds)` on every frame until it returns `false`. Dialogs pause it     |
| `api.timers`, `.core`, `.gear`, `.mood` | to read the settings and how Pip looks right now                              |

Whether an answer is right comes from `Rules` or from the level data, never from the engine. That is what lets
`tools/solver.js` prove that a puzzle can be won, and the tests check the same numbers that the player sees.

### Add a type of puzzle

1. Write `Engines.yourtype` in `engines.js`. Read the two shortest ones first, `pick` and `sort`. Use the shared helpers
   at the top of the file: `head` for the title, `verdict` for the answer strip, `countdown` for a clock, `fly` for
   motion.
2. Put its scoring in `Rules`, and test it in `tests/rules.test.js` with a small made-up puzzle.
3. Style it in its own section of `game.css`, and look at it in every window size.
4. Describe its data in `shape` in `tests/levels.test.js`, and the length of its texts in `FIT` in
   `tests/text.test.js`. If the answer has to be searched for, add a generator to `tools/solver.js` and to `canBeWon`
   in `tests/levels.test.js`.
5. Teach `tools/autoplay.js` to win it (`win`) and to fail it (`blunder`). From then on, the browser tests play it.
6. Describe it in [levels.md](levels.md) and in `tools/balance.js`.

## The map

The map is one tall page. `layout()` in `main.js` measures it: `S` is the water line, `A` the top of the first zone, `B`
the height of a zone and `H` the whole height. `Ocean` draws the world behind it with the same four numbers, on a canvas
that is as large as the window and follows the scroll position like a camera.

There are five zones: their colors, creatures, ranks and gear are drawn by hand. The number of dives in a zone is free.
Dives take their places by themselves, and the zones grow when one has more than four.

A dive opens when the one before it is finished. A zone opens when the zone above it is finished and the player has
enough pearls (`need` in `ZONES`). Whatever a player has reached stays open, even when an update adds a dive further up.

## The save

Progress stays in the browser, in `localStorage` under the key `deep-harness-v1`:

| Field    | Meaning                                                                        |
| -------- | ------------------------------------------------------------------------------ |
| `pearls` | The best result of every finished dive: `{ core: 3, loop: 2 }`                 |
| `mid`    | The checkpoint of an unfinished dive, `{ id, stage, hits }`, or `null`         |
| `core`   | Pip's color                                                                    |
| `sound`  | Whether sounds are on                                                          |
| `timers` | Whether countdowns are on                                                      |

A field that is missing takes its value from `FRESH`, so adding one is safe. Renaming or removing one is not: people
would lose their progress. When the browser blocks storage, the game works and forgets.

The last lines of `main.js` offer the save to the page that hosts the game, if that page can replace the game while it is
open (`self.claude.hot`). That is the only place where the game knows about a host. It is optional: anywhere else, the
game starts by itself.

## Hints

Whatever is only a picture, a number or a short word explains itself with `data-tip="Name|What it is for"`. The part
before the bar may be empty when the name is already visible. The hint appears for the mouse and for the keyboard. For
fingers, add `data-tap` to things that do nothing else when they are touched.

## Styles

`game.css` goes from the general to the particular: palette, the water of the five zones (`.z0` to `.z4`), buttons, map,
top bar, hints, dive window, one section per type of puzzle, dialogs, and small windows at the end.

- Widths: up to 1000 px Pip moves above the puzzle, and up to 720 px the map and the bars take their phone layout. The
  scripts know both numbers: `slim` in `main.js` and `front` in `engines.js`. The least room is at 1001 px, where Pip
  still stands beside the puzzle: look at `--size laptop`.
- Layers, from back to front: ocean, map, dive (2), top bar (3), messages (9), hints (20). Dialogs use the browser's own
  top layer, and a hint inside a dialog is moved into it.

## Motion, sound and access

- With `prefers-reduced-motion`, the styles stop every animation and the scripts skip theirs (`calm.matches`).
- Sounds are synthesized in `sound.js`. Nothing plays before the first click, and the settings turn it all off.
- A countdown can be turned off in the settings, even while it runs. No dive may depend on being fast.
- Drawings that mean something have a name for screen readers, and the others are hidden from them. Verdicts, messages
  and Pip's words are announced.

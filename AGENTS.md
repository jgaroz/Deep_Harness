# Deep Harness: guide for coding agents

Deep Harness is a browser game that teaches agentic engineering in 20 short dives. It is plain HTML, CSS and JavaScript:
opening `index.html` from the disk is enough to play. This file says how to change it without breaking it, and it holds
for any coding agent. People find the same in [CONTRIBUTING.md](CONTRIBUTING.md).

## How to work

1. Find your task in the table and read the page it names, then the code you are about to change.
2. Make the smallest change that solves the task, and leave the rest as it is.
3. Run `npm test`. It takes a second.
4. If anything on screen changed, look at it: `npm run look -- tank settings --size desktop,phone`, then open the
   pictures in `shots/`. A green test does not tell you that a screen looks right.
5. Before you call a change to `index.html`, `css/` or `js/` finished, run `npm run test:browser`. It takes about a
   minute. When a part fails, `shots/failed-*.png` shows what was on screen.
6. Correct the docs that your change makes wrong. Add a line to [CHANGELOG.md](CHANGELOG.md) for anything that players
   or contributors would notice.
7. Report what you changed, what you checked, and what you did not check.

| Your task                                           | Read first                                   |
| --------------------------------------------------- | -------------------------------------------- |
| Texts, puzzles, difficulty, a new dive              | [docs/levels.md](docs/levels.md)             |
| The map, saving, hints, settings, a new puzzle type | [docs/architecture.md](docs/architecture.md) |
| Pictures, icons, colors, styles                     | [docs/artwork.md](docs/artwork.md)           |
| Tests, tools, hooks, CI, this file                  | [docs/harness.md](docs/harness.md)           |
| Something that a rule below forbids                 | [docs/decisions.md](docs/decisions.md)       |

## Commands

There is nothing to install. You need Node 22 or newer, and Chrome, Edge or Chromium for the browser commands.

| Command                       | What it does                                                         |
| ----------------------------- | -------------------------------------------------------------------- |
| `npm start`                   | Serves the game at http://localhost:8123, for this computer only     |
| `npm test`                    | Checks data, rules, texts, artwork, page and docs without a browser  |
| `npm run test:browser`        | Plays every dive in a real browser, in four window sizes             |
| `npm run look -- <screen>...` | Takes pictures of any screen and lists what looks wrong on them      |
| `npm run balance -- <dive>`   | Shows how many answers win each puzzle                               |
| `npm run format`              | Formats the code (downloads the formatter the first time)            |

## Rules

The tests check most of these. When a test stops you, it is usually right.

- **No build step, no dependencies.** The scripts are classic scripts that share global names, in the order of
  `index.html`. No modules, no packages, and no network requests except for the fonts.
- **Progress is never lost.** Do not rename or remove the `id` of a dive or a field of the save. Players see the name:
  change that instead.
- **One source for what is right.** Scoring lives in `Rules`, in `js/levels.js`. The puzzles, the solver and the tests
  all call it. Never write a formula a second time.
- **Any language model.** The game does not name a model, a product or a company. Say "the model" or "the core".
- **American English** in the game, the code, the docs and the commits.
- **Nothing gives the answer away:** no color, no length, no position.
- **Everything says what it is.** An icon comes with a visible word. A picture or a number has a `data-tip`. Buttons are
  at least 44 px high, unless they are drawn to scale, and work with the keyboard. Motion respects `prefers-reduced-motion`.
- **Never weaken a test to make it pass.** Fix the cause. If the rule itself should change, explain why and ask.

## Ask a person first

- Pushing, publishing, releasing, or changing the settings of the repository. Whatever reaches `main` is online for
  players a minute later
- Deleting files or work that you did not make in this task
- Adding a dependency, a service or a network request
- Changing the save, the pearls that open a zone, or a decision in `docs/decisions.md`
- Changing `.claude/settings.json` or `.github/`

## Map

| Path                 | What is in it                                                             |
| -------------------- | ------------------------------------------------------------------------- |
| `index.html`         | The page. It loads the scripts in order                                   |
| `css/game.css`       | All styles: palette first, small windows last                             |
| `js/levels.js`       | Zones, dives, puzzles and every text of the course, and `Rules`           |
| `js/icons.js`        | Line icons, badges and pearls                                             |
| `js/cast.js`         | Pip, the captain, the judge, the scouts and their gear                    |
| `js/scenes.js`       | The porthole picture of every dive, ports, props, pictures for settings   |
| `js/ocean.js`        | The ocean behind everything, drawn on a canvas                            |
| `js/sound.js`        | Synthesized sounds                                                        |
| `js/engines.js`      | One function per type of puzzle                                           |
| `js/main.js`         | The map, dives, progress, hints and dialogs                               |
| `tools/solver.js`    | Finds the winning answers from the level data and `Rules`                 |
| `tools/balance.js`   | The report behind `npm run balance`                                       |
| `tools/serve.js`     | The local server                                                          |
| `tools/browser.js`   | Drives an installed browser                                               |
| `tools/autoplay.js`  | Plays dives inside the page, and inspects every screen on the way         |
| `tools/look.js`      | Takes the pictures                                                        |
| `tools/hook.js`      | Checks your edits, if your agent supports hooks                           |
| `tools/gallery.html` | Every drawing on one page                                                 |
| `tests/`             | The quick tests. `tests/browser/` has the ones that need a browser        |
| `docs/`              | What to read before a change. `docs/images/` belongs to the README        |

## Traps

Each of these has caught somebody already.

- **Small windows are real.** One player uses 513 x 529 px at 150% zoom. The widths 720 and 1000 px are written in the
  CSS, in `main.js` (`slim`) and in `engines.js` (`front`): keep them equal.
- **What floats must not catch clicks.** A message once covered the main button for three seconds and swallowed every
  click on it. Give such things `pointer-events: none`.
- **The player may leave while you wait.** After every `await` in a puzzle, check `api.live()` before you touch the page.
- **Right answers grow.** Every time you make one more precise it gets longer than the wrong ones, and players learn to
  pick the longest. Shorten it, or make the others as rich.
- **Texts are plain text.** Some are escaped and some are not, so a `<` in a text breaks one screen or the other.

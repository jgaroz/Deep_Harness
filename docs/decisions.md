# Decisions

Choices that shape the project, with their reasons and their price. If you want to change one, say so before you start:
it usually touches more than it seems. A decision that changes stays in the list, with a note about what replaced it.

## 1. Plain files, no build step

The game is HTML, CSS and classic scripts. It opens with a double click, from a USB stick or from any web server, and it
will still open in ten years. Modules would be tidier, but browsers refuse to load them from the disk.

**The price:** scripts share global names, and their order in `index.html` matters. A test watches both.

## 2. Nothing to install

The game, the tools and the tests use what the browser and Node bring along. Nobody has to keep packages up to date, and
an agent can run everything right after cloning.

**The price:** a few hundred lines of our own, above all `tools/browser.js`. The formatter is the one exception: it is
downloaded when it runs, in a fixed version, and the game never sees it.

## 3. A real browser, not a simulated one

The browser tests drive an installed Chrome, Edge or Chromium through its DevTools protocol, with real clicks, keys and
touches. A simulated page would not notice that a message covers a button. That has happened.

**The price:** the tests need such a browser, and other browser engines are checked by hand.

## 4. The answers are computed

No list of right answers is kept for the tests. `tools/solver.js` works them out from the level data and `Rules`, and
the autoplayer presses the buttons. New content is tested without writing new tests.

**The price:** every type of puzzle whose answer is not in the data needs a search that is fast enough.

## 5. Progress stays in the browser

There are no accounts, no server, no cookies and no statistics. Pearls live in `localStorage`, under the ids of the
dives. That is why an id never changes.

**The price:** progress does not travel to another device.

## 6. Five zones, any number of dives

The zones are drawn by hand, each with its water, places, animals, rank and gear. The dives in a zone are data. The map
makes room for them, and a new one never locks what a player had opened.

**The price:** a sixth zone is a project of its own.

## 7. No model and no vendor in the game

The lessons hold for any language model, so the game names none. It also keeps the content true for longer.

**The price:** examples are sometimes less concrete than they could be.

## 8. One language: English

The words are part of the puzzles, and their length is part of the layout. English is what most agent documentation is
written in. The texts are written so that people who are still learning it can follow.

**The price:** no translations for now. Somebody who wants one should start with how the texts would be organized, not
with the translating.

## 9. Mistakes cost, but never much

A mistake breaks a helmet and explains itself. Checkpoints save the way so far, a better result is never overwritten, and
the clocks can be turned off. The game should be hard to master and impossible to be stuck in.

**The price:** a patient player can win by trying everything. Three pearls still ask for understanding.

## 10. One look

The game is a painted world with its own light, so there is no dark theme. Contrast, font sizes and reduced motion are
taken care of inside that world.

## 11. Fonts from Google Fonts

Bowlby One and Atkinson Hyperlegible are loaded from Google Fonts. It is the only request that leaves the page. Without a
connection the game uses the fonts of the system, and the tests check that layout as well.

**The price:** Google sees the IP address of every player. Keeping the fonts in the project would avoid that, and the
license of the fonts allows it.

## 12. One set of instructions for every agent

`AGENTS.md` and `docs/` hold for any coding agent. Files for a particular one only point there, so there is nothing to
keep in step.

**The price:** a little less convenience in each of them.

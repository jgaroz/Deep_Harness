---
name: see-the-game
description: Runs Deep Harness and shows any of its screens as pictures, or plays dives automatically. Use it to look at a screen, to reproduce a problem that somebody reported, and to confirm that a change works in the real game.
---

# See the game

- Pictures of any screen: `npm run look -- start map:3 settings logbook tank tank:ready tank:won tank:lost deep:4`. They
  go to `shots/`. The command also lists what sticks out of the window, is cut, or is too small to tap.
- The window of the person who reported the problem: `--size 513x529@1.5` (width, height and zoom).
- The game by hand: `npm start`, then http://localhost:8123.
- Every dive, played to the end: `npm run test:browser`. When a part fails, open `shots/failed-*.png`.
- One group only: `node --test --test-name-pattern="settings" tests/browser/windows.test.js`.

To play a dive up to a certain puzzle in a browser that you control, run the text of `tools/solver.js` and then
`tools/autoplay.js` in the page and call `await autoplay('deep', { stop: 2 })`. The first lines of `tools/autoplay.js`
list everything it can do.

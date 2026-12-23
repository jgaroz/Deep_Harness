---
name: write-a-dive
description: Adds a dive to the Deep Harness course, or changes the lesson, texts, puzzles or difficulty of one. Use it for every change to js/levels.js, and when a puzzle is too hard, too easy or cannot be won.
---

# Write or change a dive

1. Read [docs/levels.md](../../../docs/levels.md): the fields of a dive, the types of puzzle, and how to write.
2. Say in one sentence what a player should be able to do afterwards that they could not do before. If you cannot, stop
   and ask what the dive is for.
3. Read a dive that uses the same type of puzzle in `js/levels.js`, then write yours the same way.
4. Run `npm test`. It checks the data, the length of the texts, and that at least one answer wins.
5. Run `npm run balance -- <dive>`. Compare the number of winning answers with the dives around it.
6. Run `npm run look -- <dive>:brief <dive> <dive>:won <dive>:lost --size desktop,phone`, open the pictures in `shots/`,
   and read every text on them as a player would.
7. Run `npm run test:browser`, then add a line to `CHANGELOG.md`.

Never change the `id` of a dive that has been published: players' progress is saved under it.

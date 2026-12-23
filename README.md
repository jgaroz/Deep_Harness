# Deep Harness

[![Checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

**A browser game that teaches agentic engineering in 20 dives, for any language model.**

[![The first screen: a small diver called Pip hangs from a ship on a rope, next to the title Deep Harness](docs/images/start.webp)](https://jgaroz.github.io/Deep_Harness/)

This is Pip. The light in the helmet is a language model: clever, but with no hands, no memory and no brakes. Everything
around it is the _harness_, and that is your job. Give Pip tools and clear orders, manage its air, guard the gate, lead a
crew and calibrate a judge, all the way down to the deepest place in the ocean.

## Play

**[Play it in your browser](https://jgaroz.github.io/Deep_Harness/)**. There is nothing to install.

You can also download the project and open `index.html`, or run it from a local address with
[Node](https://nodejs.org):

```sh
npm start
```

It works with the mouse, the keyboard and touch, on computers and phones. Your progress stays in your browser.

## What you learn

| Zone                                | Topic                  | Dives                                                                             |
| ----------------------------------- | ---------------------- | --------------------------------------------------------------------------------- |
| **Sunlight zone**, 0 to 200 m       | Foundations            | Meet the core<br>The loop<br>Tools in the belt<br>Clear orders                    |
| **Twilight zone**, 200 to 1,000 m   | Context engineering    | The air tank<br>Fetch on demand<br>Compaction<br>Cloudy water                     |
| **Midnight zone**, 1,000 to 4,000 m | Safety and reliability | The gate<br>The lure<br>Storm proofing<br>Black box recorder                      |
| **Abyss**, 4,000 to 6,000 m         | Multi-agent crews      | Shapes of work<br>Small crew<br>Tangled lines<br>Lost in handoff                  |
| **Hadal trench**, 6,000 to 10,935 m | Evals and production   | Judging the judge<br>The long odds<br>The bill of the deep<br>Challenger Deep     |

Each dive has a short briefing, one or more puzzles, and something to try on a real agent afterwards. There are 10 types
of puzzle, they get harder on the way down, and the last dive needs almost all of it at once. The logbook collects 68
terms, from _agent loop_ to _canary release_.

| | |
| --- | --- |
| ![A crane holds a crate over three ports: model, harness and environment](docs/images/sort.webp)<br>What belongs to what? | ![A glass tank fills up with tokens while the player decides what to keep](docs/images/tank.webp)<br>What is worth its air? |
| ![An anglerfish lures Pip with a letter, and the captain waits to be asked](docs/images/gate.webp)<br>Whose idea was this? | ![A schedule with several divers and a deadline](docs/images/crew.webp)<br>Who does what, and when? |
| ![A crab with a wig grades the answers of an agent](docs/images/judge.webp)<br>Who grades the grader? | ![The map: a rope connects the dives of the midnight zone](docs/images/map.webp)<br>How deep can you go? |

## Change it

The project is made to be changed, by people and by coding agents:

- [CONTRIBUTING.md](CONTRIBUTING.md) is the place to start for people, and [AGENTS.md](AGENTS.md) for agents.
- [docs/levels.md](docs/levels.md) explains how to write a dive. All the texts and puzzles are in one file.
- [docs/architecture.md](docs/architecture.md) and [docs/artwork.md](docs/artwork.md) explain the code and the drawings.
- [docs/harness.md](docs/harness.md) describes the harness of this project: it practices what the game teaches.
- [docs/decisions.md](docs/decisions.md) says why things are the way they are.

## License

Deep Harness is free under the [MIT license](LICENSE).

The game loads its fonts from Google Fonts: [Bowlby One](https://fonts.google.com/specimen/Bowlby+One),
[Atkinson Hyperlegible Next](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next) and
[Atkinson Hyperlegible Mono](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Mono). They are not part of this
repository and have a license of their own, the SIL Open Font License.

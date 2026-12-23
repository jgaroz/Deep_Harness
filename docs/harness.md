# The harness of this project

The game says that a good harness matters more than the model inside it. This project is built with coding agents, so it
follows its own advice. This page explains the parts, how to use them with your agent, and how to keep them in shape.

## What the dives teach, and where it is applied

| Dive                 | The idea                                              | Here                                                                                       |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Clear orders         | Say the goal, the limits and when it is done          | [AGENTS.md](../AGENTS.md)                                                                  |
| Fetch on demand      | Load what the task needs, when it needs it            | AGENTS.md is one page. The guides in `docs/` are read for the task at hand                 |
| Tools in the belt    | Few tools, with clear names and useful errors         | Six `npm` commands. Every error says what to do next                                       |
| The loop             | Every action gets an answer from the real world       | A broken file is reported right after the edit, and the quick tests take a second          |
| Cloudy water         | Look at what really happened                          | `npm run look` takes pictures, and a failed browser test leaves one behind                 |
| The gate             | What cannot be undone needs a person                  | The list "Ask a person first". The project grants no permissions                           |
| Storm proofing       | Survive interruptions                                 | Tests run in any order and side by side, and leave nothing to clean up                     |
| Judging the judge    | A check has to agree with people                      | The tests describe rules that people wrote down, and say why in their messages             |
| The long odds        | A silent failure needs a verifier                     | The browser tests play every dive to the end, and look at every screen on the way          |

## The parts

**Instructions.** `AGENTS.md` is the one place for rules that hold for every task. Most coding agents read it by
themselves. `CLAUDE.md` imports it and adds how the project plugs into Claude Code.

**Knowledge.** The guides in `docs/`, one per kind of task. `docs/decisions.md` keeps the reasons, so that nobody has to
guess whether something odd is a mistake or a choice.

**Tools.** The scripts in `tools/`, all of them without dependencies. The most important idea is in `tools/solver.js`: it
finds the right answers from the data, with the same `Rules` as the game. Because of that, the tests can prove that
every puzzle can be won, and `tools/autoplay.js` can play dives that did not exist when it was written.

**Feedback.** `tools/hook.js` runs after every edit and at the end of every turn, in agents that support hooks. After an
edit it checks that the file parses. At the end it runs the quick tests if anything has changed, and sends the agent
back once if they fail. If they still fail, it tells the person.

**Verification.** Three levels, from fast to thorough:

| Level   | Command                | What it finds                                                                                        |
| ------- | ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Quick   | `npm test`             | Broken data, puzzles that nobody can win, wrong scoring, spelling, broken drawings, docs out of date |
| Browser | `npm run test:browser` | Dives that cannot be finished, buttons out of reach, cut texts, lost progress, missing hints         |
| Eyes    | `npm run look`         | Everything else. Tests do not know what is ugly                                                      |

The first two run on GitHub for every pull request: see `.github/workflows/checks.yml`.

**Delivery.** GitHub Pages serves the `main` branch at https://jgaroz.github.io/Deep_Harness/, about a minute after every
push. It does not wait for the checks. So work on a branch, and merge it when they have passed. The empty file
`.nojekyll` tells GitHub to serve the files as they are.

**Boundaries.** What an agent may do on its own is up to the person who runs it. The project ships hooks that give
feedback, and no rule that allows or blocks anything.

## Use it with your agent

- An agent that reads `AGENTS.md` needs nothing else. If yours looks for another file name, point that file to it.
- If your agent supports hooks, let it run these two commands. Exit code 0 means that all is well, and 2 means that the
  text on standard error is for the agent:

  ```text
  after an edit          node tools/hook.js edited <file>
  at the end of a turn   node tools/hook.js finished
  ```

- With Git alone, `node tools/hook.js finished` works in a pre-commit hook.
- In Claude Code all of this is set up in `.claude/`. The skills there are entry points of a few lines that lead to
  `docs/`.

## Run the browser tests anywhere

They need Chrome, Edge or Chromium. If yours is somewhere else, set `CHROME_PATH` to its program file. `CHROME_FLAGS`
adds options for the browser, for example `--no-sandbox` in a container.

To run a part of them:

```text
node --test tests/browser/hints.test.js
node --test --test-name-pattern="phone" tests/browser/dives.test.js
```

## Keep it in shape

- **When something goes wrong twice, add a check.** A check never forgets. If no check can see it, add a line to "Traps"
  in `AGENTS.md`. Only if it needs explaining, write a guide.
- **A failing test must say what to do.** Write the message for somebody who sees the project for the first time.
- **See a new test fail once.** Break the thing it protects, watch it fail, and put it back.
- **Take lines out as well.** Models improve, and yesterday's warning is today's noise. If a rule has stopped changing
  what agents do, delete it.
- **Say it once.** A rule belongs in `AGENTS.md`, knowledge in `docs/`, and everything else points there.
- **Docs are tested.** `tests/docs.test.js` checks links, commands, numbers, and that every file has its line on the map.

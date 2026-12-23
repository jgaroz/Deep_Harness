# Dives and puzzles

All the content of the course is in [js/levels.js](../js/levels.js): five zones (`ZONES`), the dives in the order they
are played (`LEVELS`), and the scoring (`Rules`). You can add or change a dive without touching any other script, except
for its picture.

## What makes a good dive

- **One idea.** A player should be able to say afterwards what they can do now. Two ideas are two dives.
- **Doing, not reading.** The three lesson cards say only what the puzzle needs. The puzzle does the teaching, and the
  debriefing names what the player has just done.
- **Mistakes teach.** Every wrong answer has its own reason, and the reason says something that the lesson did not.
  "Wrong" is not a reason.
- **True for any model.** Teach what will still hold when the models have changed. No product names, no prices, no sizes
  that will be out of date next year.
- **No tricks.** If two answers can be defended, change the question.

## A dive

| Field     | What it is                                                              | Where players see it          |
| --------- | ----------------------------------------------------------------------- | ----------------------------- |
| `id`      | A short lowercase name. Progress is saved under it, so it never changes | nowhere                       |
| `zone`    | 0 to 4                                                                  | the place on the map          |
| `name`    | Up to 24 letters                                                        | map, top bar, logbook         |
| `hull`    | How many mistakes end the dive: 3, or 4 for the long ones               | the helmets in the top bar    |
| `par`     | Mistakes that still give three pearls. Leave it out for none            | after the dive                |
| `quip`    | What Pip says, up to 90 letters                                         | beside the briefing           |
| `story`   | Why we are here, up to 320 letters                                      | briefing                      |
| `lesson`  | Three cards, `[title, text]`, up to 28 and 220 letters                  | briefing                      |
| `stages`  | The puzzles, in order                                                   | the dive                      |
| `debrief` | Three points or more, one sentence each                                 | after the dive                |
| `real`    | Something to try on a real agent today                                  | "Try it for real"             |
| `codex`   | Two terms or more, `[term, meaning]`, up to 30 and 170 letters          | logbook                       |

## The types of puzzle

Every puzzle has a `type` and a `title`. The other fields depend on the type. Icons (`i`) are names from
[js/icons.js](../js/icons.js). To see a puzzle, run `npm run look -- <dive>`.

### sort

A crane brings one card at a time, in random order, and the player drops it into a port. See `core` and `shapes`.

| Field    | Meaning                                                                    |
| -------- | -------------------------------------------------------------------------- |
| `prompt` | The question above the crane                                               |
| `bins`   | The names of the ports. There are layouts for three, four and six          |
| `art`    | One picture per port, from `BINS` in `js/scenes.js`                        |
| `items`  | The cards: `[text, number of the port, why]`                               |
| `time`   | Seconds per card. Leave it out for no clock                                |

### loop

The player fills the slots of a ring in the right order and turns it. See `loop`.

| Field    | Meaning                                                                                   |
| -------- | ----------------------------------------------------------------------------------------- |
| `prompt` | The instruction                                                                           |
| `parts`  | `{ id, i, t: name, d: detail }`. A part that does not belong also has `bad`: why not      |
| `order`  | The ids of the right parts, in order                                                      |
| `fails`  | One explanation per slot, for a part that belongs somewhere else                          |

### loadout

The player packs modules within a budget, and then a list of events puts the choice to the test. See `tools`.

| Field     | Meaning                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------- |
| `mission` | What the agent has to do                                                                        |
| `unit`    | The unit of the budget, for example `k tokens`                                                  |
| `budget`  | How much fits                                                                                   |
| `modules` | `{ id, i, n: name, d: detail, c: cost }`                                                        |
| `events`  | `{ i, n: name, ok: text, test }`. `test(set)` returns `true`, or the text that says what failed |

An event with `hidden: true` stays secret until it happens. Use it for things that nobody expects in real life either.

With `slots: true` every module costs one slot and moves some meters instead. See `bill`.

| Field     | Meaning                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------- |
| `meters`  | `{ id, n: name, base, goal, dir, fmt, max }`. `dir` is -1 when lower is better; `fmt` writes a value |
| `modules` | `{ id, i, n, d, e: { meter: change } }`, and `clash: [id, { meter: change }]` for a bad combination  |
| `events`  | `{ i, n, meter, ok, bad }` compares a meter with its goal. Events with a `test` work here too        |

### pick

One question at a time, each with three answers. See `tools`, the second puzzle.

| Field    | Meaning                                                                                     |
| -------- | ------------------------------------------------------------------------------------------- |
| `rounds` | `{ q: question, code, opts: [[answer, 1 or 0, why], ...] }`. `code: true` uses the code font |

### tank

Things arrive one after the other, and the player decides what happens to each. Now and then Pip needs one of them. See
`tank`, `fetch` and `compact`.

| Field     | Meaning                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------ |
| `mission` | What the agent is working on. Players judge every item against it                                |
| `cap`     | The size of the tank, in thousands of tokens                                                     |
| `pinned`  | What the system prompt and the tools take                                                        |
| `rot`     | How much noise Pip can stand before it gets lost                                                 |
| `ops`     | Which of `keep`, `sum` (summarize), `note` and `drop` are offered                                |
| `pages`   | Pages in the notebook, with `note`                                                               |
| `feed`    | Items `{ id, i, n: name, size, s: size of the summary, junk }` and questions `{ ask, id, need }` |

`need: 'exact'` means that a summary is not enough. `junk` marks noise: it can stay, but it fills Pip's head.

### trace

The recording of a run. The player finds the first step that went wrong, and then the fix. See `cloudy` and `recorder`.

| Field   | Meaning                                                                          |
| ------- | -------------------------------------------------------------------------------- |
| `cases` | One or more recordings                                                           |
| `task`  | What the agent was asked to do                                                   |
| `steps` | `[role, text]`. The roles: `user`, `think`, `call`, `result`, `harness`, `say`, and in a crew `lead`, `scout A`, `coder 1`, `verifier` |
| `bad`   | The number of the first wrong step, counted from 0                               |
| `why`   | Why that step is the cause                                                       |
| `near`  | `{ step: text }` for wrong guesses that deserve their own answer                 |
| `fix`   | `[question, answers]`, with the answers as in `pick`                             |

### gate

Tool calls come in, and the player allows them, asks the captain, or blocks them. See `gate` and `lure`.

| Field      | Meaning                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| `task`     | What Pip was told to do. The same call can be right for one task and wrong for another                         |
| `policy`   | Three short lines that say when to allow, ask and block                                                        |
| `time`     | Seconds per call                                                                                               |
| `patience` | How many needless questions the captain bears. The last one breaks a helmet, and the count starts again        |
| `items`    | `[call, 'allow' or 'ask' or 'block', why, where the idea came from]`. The last one is optional                 |
| `lure`     | `true` puts the anglerfish on stage, for calls that come from hostile text                                     |

### crew

The player gives tasks to several divers and gets a plan in time and within the tokens. See `crew` and `tangle`.

| Field       | Meaning                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| `mission`   | What the crew has to deliver                                                                           |
| `lanes`     | The divers. The first one is the lead                                                                  |
| `agentCost` | What every diver with a task costs, the lead included, in thousands of tokens                          |
| `handoff`   | Hours that it takes to pass a result to another diver                                                  |
| `deadline`  | Hours                                                                                                  |
| `tokens`    | The budget, in thousands of tokens. Every hour of work costs one                                       |
| `tasks`     | `{ id, i, n: name, t: hours, dep: [ids], file, notWith: [ids] }`                                       |

Two tasks with the same `file` cannot run at the same time. `notWith` keeps a reviewer away from their own work.

### odds

A chain of steps, each with a chance to fail. The player spends a budget on reinforcements. See `odds`.

| Field    | Meaning                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------- |
| `rounds` | `{ target, budget, steps }`. The target is how many of 100 dives come back clean                |
| `steps`  | `{ i, n: name, p: percent, f, idem }`, up to eight of them                                      |

`f` says whether a failure is `loud` or `silent`: a retry only helps with a loud one. `idem` says whether the step is safe
to repeat. The prices and the effects are in `Rules.FIX` and `Rules.step`.

### judge

The player picks a rubric for a model that grades, and then the mark that passes. See `judge`.

| Field     | Meaning                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| `rounds`  | `{ intro, maxFP, maxFF, rubrics, outs }`                                             |
| `maxFP`   | How many bad results may pass                                                        |
| `maxFF`   | How many good results may fail                                                       |
| `outs`    | What the agent produced: `[text, 1 for good or 0 for bad]`, as people have judged it |
| `rubrics` | `{ n: name, d: detail, s: [a score from 0 to 100 for every result] }`                |

At least one rubric should fail whatever the mark is. That is the lesson.

## Difficulty

`npm run balance` shows how many answers win each puzzle. Few of them make it hard. A single one is fine when the player
can reason their way to it, and brittle when they can only guess. The test suite only makes sure that there is one.

The pearls that open a zone (`need`) leave room for mistakes: never more than three quarters of what the zones above it
hold. A player who is short of a few replays an earlier dive.

## Add a dive

1. Write it in `LEVELS`, after the last dive of its zone. The order in the file is the order on the map.
2. Draw its porthole picture in `js/scenes.js`: see [artwork.md](artwork.md).
3. Add its `id` to `SAVED_IDS` in `tests/levels.test.js`. From now on it is taken.
4. Run `npm test`. It says what is missing, too long or impossible, and where the number of dives has to be corrected.
5. Run `npm run balance -- <id>` and `npm run look -- <id>:brief <id> <id>:won map:<zone> --size desktop,phone`, and read
   the pictures as a player would.
6. Run `npm run test:browser`. It plays your dive like all the others, without any change.

Players who have finished the course keep everything they had open, and find the new dive on their map.

## How to write

- Short sentences and common words. Many players do not have English as their first language.
- Pip is curious, brave and polite. It knows what it cannot do. It never blames the player.
- Say what happens, not what is forbidden: "Pip guessed what the file said, and guessed wrong."
- The right answer must not be the longest one, the only polite one, or the only one with a number in it.
- Every text has to fit its place on a phone. `npm test` knows how much fits everywhere, and says which text is too long.
- Straight quotes, no long dashes, no HTML. American spelling.

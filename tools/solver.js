/* Finds the winning answers of every puzzle from the level data alone, with the same Rules as the game.
   It runs in Node (the tests, tools/balance.js) and in the page (tools/autoplay.js).
   Every function is a generator: take the first answer to prove that a puzzle can be won,
   or count them all to see how tight it is. */
(function (g) {
  const { Rules } = g;

  const Solver = {
    /* Yields lists of module ids. */
    *loadout(stage) {
      const ids = stage.modules.map(m => m.id);
      for (let bits = 1; bits < 1 << ids.length; bits++) {
        const set = new Set(ids.filter((_, i) => (bits >> i) & 1));
        if (Rules.cost(stage, set) <= stage.budget && Rules.run(stage, set).every(r => r.ok)) yield [...set];
      }
    },

    /* Yields { item id: operation }, never going back to change an earlier choice. */
    *tank(stage, k = 0, place = {}) {
      const f = stage.feed[k];
      if (!f) return yield place;
      if (f.ask) {
        if (!Rules.tank.fault(stage, place, f)) yield* Solver.tank(stage, k + 1, place);
        return;
      }
      for (const op of stage.ops) {
        if (Rules.tank.fits(stage, place, f.id, op)) yield* Solver.tank(stage, k + 1, { ...place, [f.id]: op });
      }
    },

    /* Yields one list of task ids per diver. The same plan can come up more than once. */
    *crew(stage) {
      const task = Object.fromEntries(stage.tasks.map(t => [t.id, t])),
        lanes = stage.lanes.map(() => []);
      function* place(left, used) {
        if (!left.length) return yield lanes.map(l => [...l]);
        for (const id of left) {
          if ((task[id].dep || []).some(d => left.includes(d))) continue;
          for (let i = 0; i < Math.min(lanes.length, used + 1); i++) {
            lanes[i].push(id);
            /* a plan that is already too slow, too expensive or tangled never gets better */
            const r = Rules.crew(stage, lanes);
            if (!r.issues.length && r.end <= stage.deadline && r.tokens <= stage.tokens)
              yield* place(
                left.filter(x => x !== id),
                Math.max(used, i + 1),
              );
            lanes[i].pop();
          }
        }
      }
      yield* place(
        stage.tasks.map(t => t.id),
        0,
      );
    },

    /* One round. Yields one reinforcement, or null, per step. */
    *odds(round) {
      const fixes = [null, ...Object.keys(Rules.FIX)],
        n = round.steps.length;
      for (let code = 0; code < fixes.length ** n; code++) {
        const pick = round.steps.map((_, i) => fixes[Math.floor(code / fixes.length ** i) % fixes.length]);
        if (Rules.fixCost(pick) <= round.budget && Rules.clean(round.steps, pick) >= round.target) yield pick;
      }
    },

    /* One round. Yields { rubric, mark }. */
    *judge(round) {
      for (let rubric = 0; rubric < round.rubrics.length; rubric++)
        for (let mark = 0; mark <= 100; mark++) if (Rules.judge(round, rubric, mark).ok) yield { rubric, mark };
    },

    first: answers => answers.next().value,
    count(answers, max = Infinity) {
      const seen = new Set();
      for (const a of answers) if (seen.add(JSON.stringify(a)).size >= max) break;
      return seen.size;
    },
  };

  g.Solver = Solver;
})(globalThis);

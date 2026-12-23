/* The teaching content: every dive is complete, can be won, and cannot be won by accident. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  { LEVELS, ZONES, Rules, Solver, ICONS, BINS, SCENES } = require('./helpers');

/* Players' progress is saved under these ids. Add new ids at the end; never rename or remove one. */
const SAVED_IDS =
  'core loop tools orders tank fetch compact cloudy gate lure storm recorder shapes crew tangle handoff judge odds bill deep';

test('the course is five zones, each with room on the map for its dives', () => {
  assert.equal(ZONES.length, 5, 'The map, the ranks and the gear are drawn for five zones. See docs/decisions.md.');
  const zones = LEVELS.map(l => l.zone);
  assert.deepEqual(zones, zones.toSorted(), 'Keep the dives of a zone together, in the order they are played.');
  ZONES.forEach((zone, z) => {
    const n = zones.filter(x => x === z).length;
    assert.ok(n >= 3 && n <= 8, `${zone.name} has ${n} dives, and the map looks right with three to eight`);
  });
});

test('dive ids are unique and none that players have saved is gone', () => {
  const ids = LEVELS.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length, 'two dives share an id');
  for (const id of SAVED_IDS.split(' '))
    assert.ok(
      ids.includes(id),
      `The dive "${id}" is gone. Pearls are saved under this id: change the name, not the id.`,
    );
  for (const id of ids)
    assert.ok(SAVED_IDS.split(' ').includes(id), `Add the new dive "${id}" to SAVED_IDS in this file.`);
});

test('every zone can be opened with the pearls above it, and asks for more than the last one', () => {
  ZONES.forEach((zone, z) => {
    const above = LEVELS.filter(l => l.zone < z).length * 3;
    assert.ok(
      zone.need <= above * 0.75,
      `${zone.name} needs ${zone.need} of the ${above} pearls above it: that leaves no room for mistakes`,
    );
    if (z) assert.ok(zone.need > ZONES[z - 1].need, `${zone.name} is not harder to open than the zone above it`);
  });
});

test('no term is explained twice in the logbook', () => {
  const seen = {};
  for (const l of LEVELS)
    for (const [term] of l.codex) {
      assert.ok(!seen[term], `"${term}" is in ${seen[term]} and in ${l.id}`);
      seen[term] = l.id;
    }
});

const text = (value, what) => assert.ok(typeof value === 'string' && value.trim(), `${what} is missing`);
const icon = (name, what) => assert.ok(ICONS[name], `${what} uses the icon "${name}", which js/icons.js does not have`);
/* three answers, one right, and its length must not give it away */
function choices(options, what) {
  options.forEach(([answer, , why], i) => {
    text(answer, `${what}: answer ${i + 1}`);
    text(why, `${what}: the reason for answer ${i + 1}`);
  });
  const right = options.filter(o => o[1]),
    wrong = options.filter(o => !o[1]);
  assert.equal(right.length, 1, `${what} needs exactly one right answer`);
  assert.ok(wrong.length >= 2, `${what} needs at least two wrong answers`);
  assert.ok(
    right[0][0].length <= 1.2 * Math.max(...wrong.map(o => o[0].length)),
    `${what}: the right answer is much longer than the others, so players can guess it. Shorten it or enrich the others.`,
  );
}

/* What each type of puzzle needs in its data. docs/levels.md describes the same fields. */
const shape = {
  sort(s, at) {
    assert.equal(s.art.length, s.bins.length, `${at} needs one picture per port`);
    s.art.forEach(k => assert.ok(BINS[k], `${at} uses the port picture "${k}", which js/scenes.js does not have`));
    s.items.forEach(([card, bin, why]) => {
      text(why, `${at}: the reason for "${card}"`);
      assert.ok(s.bins[bin], `${at}: "${card}" points to port ${bin}, which does not exist`);
    });
    s.bins.forEach((b, i) =>
      assert.ok(
        s.items.some(x => x[1] === i),
        `${at}: nothing goes into "${b}"`,
      ),
    );
  },
  loop(s, at) {
    const ids = s.parts.map(p => p.id);
    s.order.forEach(id => assert.ok(ids.includes(id), `${at}: the part "${id}" is in the order but not in the parts`));
    assert.equal(s.fails.length, s.order.length, `${at} needs one explanation per slot in "fails"`);
    s.parts.forEach(p => {
      icon(p.i, `${at}: part ${p.id}`);
      if (!s.order.includes(p.id)) text(p.bad, `${at}: why the part "${p.id}" does not belong`);
    });
  },
  loadout(s, at) {
    assert.equal(new Set(s.modules.map(m => m.id)).size, s.modules.length, `${at}: two modules share an id`);
    s.modules.forEach(m => {
      icon(m.i, `${at}: module ${m.id}`);
      text(m.n, `${at}: the name of ${m.id}`);
      text(m.d, `${at}: the description of ${m.id}`);
      assert.ok(s.slots ? m.e : m.c > 0, `${at}: ${m.id} needs ${s.slots ? 'effects (e)' : 'a cost (c)'}`);
    });
    s.events.forEach(e => {
      icon(e.i, `${at}: event ${e.n}`);
      text(e.ok, `${at}: what happens when "${e.n}" goes well`);
    });
    const empty = Rules.run(s, new Set());
    assert.ok(
      empty.some(r => !r.ok),
      `${at} can be won with an empty belt`,
    );
    empty.forEach(r => text(r.text, `${at}: the explanation of "${r.e.n}"`));
  },
  pick(s, at) {
    s.rounds.forEach((r, i) => {
      text(r.q, `${at}: question ${i + 1}`);
      choices(r.opts, `${at}: question ${i + 1}`);
    });
  },
  tank(s, at) {
    const arrived = new Set();
    s.feed.forEach(f => {
      if (f.ask) return assert.ok(arrived.has(f.id), `${at}: "${f.ask}" asks about ${f.id} before it arrives`);
      icon(f.i, `${at}: item ${f.id}`);
      assert.ok(f.size > 0, `${at}: ${f.id} needs a size`);
      if (s.ops.includes('sum')) assert.ok(f.s > 0, `${at}: ${f.id} needs the size of its summary (s)`);
      arrived.add(f.id);
    });
    const greedy = {};
    s.feed.filter(f => !f.ask).forEach(f => (greedy[f.id] = 'keep'));
    assert.ok(Rules.tank.used(s, greedy) > s.cap, `${at}: everything fits, so there is nothing to decide`);
  },
  trace(s, at) {
    s.cases.forEach((c, i) => {
      const n = `${at}: recording ${i + 1}`;
      text(c.task, `${n}: the task`);
      text(c.why, `${n}: why that step is wrong`);
      assert.ok(c.steps[c.bad], `${n} points to step ${c.bad}, which does not exist`);
      Object.keys(c.near || {}).forEach(k => assert.ok(c.steps[k] && +k !== c.bad, `${n}: "near" has a bad step ${k}`));
      choices(c.fix[1], `${n}: the fix`);
    });
  },
  gate(s, at) {
    assert.ok(s.time > 0 && s.patience > 0, `${at} needs a time and a patience`);
    s.items.forEach(([call, answer, why]) => {
      assert.ok(['allow', 'ask', 'block'].includes(answer), `${at}: "${call}" has the answer "${answer}"`);
      text(why, `${at}: the reason for "${call}"`);
    });
    for (const k of ['allow', 'ask', 'block'])
      assert.ok(
        s.items.some(x => x[1] === k),
        `${at} never needs "${k}"`,
      );
  },
  crew(s, at) {
    const ids = s.tasks.map(t => t.id);
    s.tasks.forEach(t => {
      icon(t.i, `${at}: task ${t.id}`);
      [...(t.dep || []), ...(t.notWith || [])].forEach(d =>
        assert.ok(ids.includes(d), `${at}: ${t.id} refers to the task "${d}", which does not exist`),
      );
    });
    const alone = Rules.crew(
      s,
      s.lanes.map((_, i) => (i ? [] : ids)),
    );
    assert.ok(alone.issues.length || alone.end > s.deadline, `${at} can be won with one diver, so it needs no crew`);
  },
  odds(s, at) {
    s.rounds.forEach((r, i) => {
      r.steps.forEach(x => {
        icon(x.i, `${at}: step ${x.n}`);
        assert.ok(['loud', 'silent'].includes(x.f), `${at}: ${x.n} must fail "loud" or "silent"`);
      });
      assert.ok(Rules.clean(r.steps, []) < r.target, `${at}: chain ${i + 1} holds without any reinforcement`);
    });
  },
  judge(s, at) {
    s.rounds.forEach((r, i) => {
      r.rubrics.forEach(x => assert.equal(x.s.length, r.outs.length, `${at}: "${x.n}" needs one score per result`));
      assert.ok(!Rules.judge(r, 0, 50).ok, `${at}: judge ${i + 1} is right before the player touches anything`);
    });
  },
};

/* The puzzles whose answer has to be searched for. Each returns true when at least one answer wins. */
const canBeWon = {
  loadout: s => !!Solver.first(Solver.loadout(s)),
  tank: s => !!Solver.first(Solver.tank(s)),
  crew: s => !!Solver.first(Solver.crew(s)),
  odds: s => s.rounds.every(r => Solver.first(Solver.odds(r))),
  judge: s => s.rounds.every(r => Solver.first(Solver.judge(r))),
};

for (const l of LEVELS) {
  test(`dive ${l.id}: the briefing and the debriefing are complete`, () => {
    for (const k of ['name', 'quip', 'story', 'real']) text(l[k], k);
    assert.equal(l.lesson.length, 3, 'a dive has three lesson cards');
    l.lesson.forEach(([title, body]) => (text(title, 'a lesson title'), text(body, `the lesson "${title}"`)));
    assert.ok(l.debrief.length >= 3, 'a debriefing has at least three points');
    assert.ok(l.codex.length >= 2, 'a dive adds at least two terms to the logbook');
    assert.ok(l.hull > (l.par || 0) + 1, 'the hull must allow one, two and three pearls');
    assert.ok(SCENES[l.id], `js/scenes.js has no porthole picture called "${l.id}"`);
  });
  l.stages.forEach((s, i) =>
    test(`dive ${l.id}: puzzle ${i + 1} (${s.type}) is complete and can be won`, () => {
      assert.ok(shape[s.type], `This test does not know the puzzle type "${s.type}". Describe its data in "shape".`);
      text(s.title, 'the title');
      shape[s.type](s, `${l.id}, ${s.type}`);
      if (canBeWon[s.type]) assert.ok(canBeWon[s.type](s), 'No answer wins this puzzle. See: npm run balance');
    }),
  );
}

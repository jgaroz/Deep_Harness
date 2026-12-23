/* The scoring rules, on small made-up puzzles. When one of these changes, the game plays differently: say so in the changelog. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  { Rules } = require('./helpers');

const crew = {
  lanes: ['Pip', 'Scout'],
  agentCost: 3,
  handoff: 1,
  tasks: [
    { id: 'a', n: 'A', t: 2 },
    { id: 'b', n: 'B', t: 3, dep: ['a'], file: 'web' },
    { id: 'c', n: 'C', t: 3, dep: ['a'], file: 'web' },
    { id: 'r', n: 'R', t: 1, dep: ['b'], notWith: ['b'] },
  ],
};

test('crew: a handoff between divers costs time, staying with one diver does not', () => {
  assert.equal(Rules.crew(crew, [['a', 'b'], []]).out.b.s, 2);
  assert.equal(Rules.crew(crew, [['a'], ['b']]).out.b.s, 3);
});

test('crew: every diver costs tokens', () => {
  assert.equal(Rules.crew(crew, [['a', 'b'], []]).tokens, 5 + 3);
  assert.equal(Rules.crew(crew, [['a'], ['b']]).tokens, 5 + 6);
});

test('crew: two divers cannot write to the same files at the same time', () => {
  assert.match(Rules.crew(crew, [['a', 'b'], ['c']]).issues[0], /same files/);
  assert.deepEqual(Rules.crew(crew, [['a', 'b', 'c'], []]).issues, []);
});

test('crew: a reviewer cannot be the author', () => {
  assert.match(Rules.crew(crew, [['a', 'b', 'r'], []]).issues[0], /fresh eyes/);
  assert.deepEqual(Rules.crew(crew, [['a', 'b'], ['r']]).issues, []);
});

test('crew: a task that waits for something later never starts', () => {
  const r = Rules.crew(crew, [['b', 'a'], []]);
  assert.equal(r.all, false);
  assert.match(r.issues[0], /waiting for "A"/);
});

test('odds: a retry only helps a step that fails loudly and is safe to repeat', () => {
  const safe = { p: 80, f: 'loud', idem: true };
  assert.ok(Math.abs(Rules.step(safe, 'retry') - 0.96) < 1e-9);
  assert.equal(Rules.step({ ...safe, f: 'silent' }, 'retry'), 0.8);
  assert.ok(Rules.step({ ...safe, idem: false }, 'retry') < 0.8);
});

test('odds: a verifier helps every step, and a human check lifts any step to 99 percent', () => {
  for (const f of ['loud', 'silent']) assert.ok(Rules.step({ p: 80, f }, 'verify') > 0.8);
  assert.equal(Rules.step({ p: 60, f: 'silent' }, 'human'), 0.99);
});

test('odds: the chain multiplies its steps, and the count of clean dives rounds down', () => {
  const steps = Array.from({ length: 10 }, () => ({ p: 95, f: 'loud', idem: true }));
  assert.equal(Rules.clean(steps, []), 59);
  assert.equal(Rules.fixCost(['retry', 'verify', null, 'human']), 7);
});

test('judge: false passes and false fails are counted against the humans', () => {
  const round = {
    maxFP: 0,
    maxFF: 1,
    outs: [
      ['good', 1],
      ['good', 1],
      ['bad', 0],
    ],
    rubrics: [{ s: [90, 40, 60] }],
  };
  assert.deepEqual(Rules.judge(round, 0, 50), { fp: 1, ff: 1, ok: false });
  assert.deepEqual(Rules.judge(round, 0, 70), { fp: 0, ff: 1, ok: true });
});

const tank = {
  cap: 20,
  pinned: 4,
  rot: 5,
  pages: 1,
  feed: [
    { id: 'big', n: 'Big log', size: 12, s: 3 },
    { id: 'joke', n: 'Joke', size: 7, s: 7, junk: true },
    { id: 'rule', n: 'Rule', size: 2, s: 1 },
    { id: 'big', ask: 'What did the log say?', need: 'exact' },
  ],
};
const why = place => Rules.tank.fault(tank, place, tank.feed[3]);

test('tank: only what fits can stay, and the notebook has a limited number of pages', () => {
  assert.equal(Rules.tank.used(tank, { big: 'keep', rule: 'note' }), 4 + 12 + 1);
  assert.equal(Rules.tank.fits(tank, { big: 'keep' }, 'joke', 'keep'), false);
  assert.equal(Rules.tank.fits(tank, { big: 'sum' }, 'joke', 'keep'), true);
  assert.equal(Rules.tank.fits(tank, {}, 'joke', 'sum'), false, 'a summary that saves nothing is not offered');
  assert.equal(Rules.tank.fits(tank, { rule: 'note' }, 'big', 'note'), false);
});

test('tank: Pip needs the exact text, room to open the notebook, and little noise', () => {
  assert.equal(why({ big: 'keep' }), '');
  assert.match(why({}), /left it behind/);
  assert.match(why({ big: 'drop' }), /left it behind/);
  assert.match(why({ big: 'sum' }), /lost the exact detail/);
  assert.equal(why({ big: 'note' }), '');
  assert.match(why({ big: 'note', rule: 'keep', joke: 'keep' }), /only 6k is free/);
  assert.match(Rules.tank.fault({ ...tank, cap: 40 }, { big: 'keep', joke: 'keep' }, tank.feed[3]), /lost in noise/);
});

test('loadout: meters add up, and two modules can clash', () => {
  const stage = {
    slots: true,
    budget: 2,
    meters: [{ id: 'cost', base: 10, goal: 8, dir: -1 }],
    modules: [
      { id: 'a', e: { cost: -3 } },
      { id: 'b', e: { cost: -1 }, clash: ['a', { cost: 4 }] },
    ],
    events: [{ n: 'Bill', meter: 'cost', ok: 'cheap', bad: 'dear' }],
  };
  assert.equal(Rules.meters(stage, new Set(['a'])).cost, 7);
  assert.equal(Rules.meters(stage, new Set(['a', 'b'])).cost, 10);
  assert.equal(Rules.cost(stage, new Set(['a', 'b'])), 2);
  assert.equal(Rules.run(stage, new Set(['a']))[0].text, 'cheap');
  assert.equal(Rules.run(stage, new Set(['a', 'b']))[0].text, 'dear');
});

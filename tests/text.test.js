/* The words of the project: American English, neutral across language models, and tidy. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  { LEVELS, ZONES, Rules, read, files } = require('./helpers');

const WRITTEN = files().filter(f => /\.(js|css|html|md|json|ya?ml)$/.test(f) && f !== 'tests/text.test.js');

/* reports every match with its file and line */
function none(names, pattern, advice, allow = () => false) {
  const found = names.flatMap(name =>
    read(name)
      .split('\n')
      .flatMap((line, i) =>
        [...line.matchAll(pattern)].filter(() => !allow(name, line)).map(m => `${name}:${i + 1} "${m[0]}"`),
      ),
  );
  assert.deepEqual(found, [], advice);
}

const BRITISH = new RegExp(
  `\\b(${[
    '(centi|kilo|milli)?metres?',
    'colour\\w*|behaviour\\w*|favour\\w*|honour\\w*|neighbour\\w*|harbour\\w*',
    'centre[ds]?|theatres?|grey\\w*|catalogu\\w+|dialogues?(?= box)|cheques?',
    'licence[sd]?|defence|offence|judgement\\w*|artefacts?|programmes?',
    'cancell(ed|ing)|labell(ed|ing)|modell(ed|ing)|travell(ed|ing)|signall(ed|ing)',
    '(organ|recogn|summar|priorit|optim|synthes|real|minim|maxim|custom|initial|normal|serial|token|author|categor|visual)is(e|ed|es|er|ers|ing|ation)',
    'analys(e|ed|es|ing)|towards|whilst|learnt|spelt',
  ].join('|')})\\b`,
  'gi',
);

test('everything is written in American English', () => {
  none(WRITTEN, BRITISH, 'Use the American spelling.');
  none(WRITTEN, /[\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff\u00bf\u00a1]+/g, 'The project is written in English.');
});

const MODELS =
  /\b(OpenAI|ChatGPT|GPT(-?\d\S*)?|Codex|Anthropic|[Cc]laude|Gemini|Llama|Mistral|Copilot|DeepSeek|Qwen|Grok|Cohere)\b/g;

test('the game does not depend on, or name, one language model', () => {
  /* the only exception is the optional hand-over of progress at the end of main.js; see docs/architecture.md */
  const host = (name, line) => name === 'js/main.js' && line.includes('self.claude');
  none(
    ['index.html', ...files('js')],
    MODELS,
    'Say "the model" or "the core": the lessons must hold for any model.',
    host,
  );
});

/* all the sentences a player reads, with the place they come from */
const SILENT = new Set([
  'id',
  'i',
  'type',
  'art',
  'unit',
  'dep',
  'notWith',
  'file',
  'order',
  'ops',
  'code',
  'f',
  'need',
]);
function* sentences(value, at) {
  if (typeof value === 'string') yield [value, at];
  else if (value && typeof value === 'object')
    for (const k in value) if (!SILENT.has(k)) yield* sentences(value[k], `${at}.${k}`);
}
const ALL = [...ZONES.flatMap(z => [...sentences(z, z.name)]), ...LEVELS.flatMap(l => [...sentences(l, l.id)])];

test('the texts are tidy', () => {
  for (const [s, at] of ALL) {
    assert.equal(s, s.trim(), `${at} starts or ends with a space`);
    assert.doesNotMatch(s, / {2}/, `${at} has a double space`);
    assert.doesNotMatch(
      s,
      /[\u2018\u2019\u201c\u201d\u2013\u2014]/,
      `${at} has curly quotes or long dashes: use ' " - , or a new sentence`,
    );
    assert.doesNotMatch(s, /<\/?[a-z]/i, `${at} has HTML in it; texts are escaped, so players would see the tags`);
  }
});

test('stories, lessons and explanations are whole sentences', () => {
  const whole = (s, at) => assert.match(s, /[.!?]["')]?$/, `${at} does not end like a sentence: "${s.slice(-40)}"`);
  for (const l of LEVELS) {
    for (const k of ['quip', 'story', 'real']) whole(l[k], `${l.id}.${k}`);
    l.lesson.forEach(([title, body]) => whole(body, `${l.id}, lesson "${title}"`));
    l.debrief.forEach(x => whole(x, `${l.id}, debriefing`));
    l.codex.forEach(([term, meaning]) => whole(meaning, `${l.id}, term "${term}"`));
  }
});

/* the texts of every type of puzzle, each with the number of letters that fit its place on a phone */
const EXPLAINED = 220;
const why = options =>
  options.flatMap(([answer, , reason]) => [
    [answer, 160],
    [reason, EXPLAINED],
  ]);
const FIT = {
  sort: s => [
    [s.prompt, 70],
    ...s.bins.map(port => [port, 24]),
    ...s.items.flatMap(([card, , reason]) => [
      [card, 90],
      [reason, EXPLAINED],
    ]),
  ],
  loop: s => [
    [s.prompt, 70],
    ...s.parts.flatMap(p => [
      [p.t, 34],
      [p.d, 34],
      [p.bad, EXPLAINED],
    ]),
    ...s.fails.map(text => [text, EXPLAINED]),
  ],
  loadout: s => [
    [s.mission, 120],
    ...s.modules.flatMap(m => [
      [m.n, 36],
      [m.d, 64],
    ]),
    ...s.events.flatMap(e => [
      [e.n, 50],
      [e.ok, EXPLAINED],
    ]),
    ...Rules.run(s, new Set()).map(r => [r.text, EXPLAINED]),
  ],
  pick: s => s.rounds.flatMap(r => [[r.q, 90], ...why(r.opts)]),
  tank: s => [[s.mission, 120], ...s.feed.map(f => (f.ask ? [f.ask, 60] : [f.n, 52]))],
  trace: s =>
    s.cases.flatMap(c => [
      [c.task, 90],
      [c.why, EXPLAINED],
      ...c.steps.map(([, text]) => [text, 100]),
      ...Object.values(c.near || {}).map(text => [text, EXPLAINED]),
      [c.fix[0], 90],
      ...why(c.fix[1]),
    ]),
  gate: s => [
    [s.task, 90],
    ...s.policy.map(line => [line, 80]),
    ...s.items.flatMap(([call, , reason, from]) => [
      [call, 64],
      [reason, EXPLAINED],
      [from, 80],
    ]),
  ],
  crew: s => [[s.mission, 120], ...s.tasks.map(t => [t.n, 22])],
  odds: s => s.rounds.flatMap(r => r.steps.map(x => [x.n, 20])),
  judge: s =>
    s.rounds.flatMap(r => [
      [r.intro, 170],
      ...r.rubrics.flatMap(x => [
        [x.n, 20],
        [x.d, 80],
      ]),
      ...r.outs.map(([text]) => [text, 50]),
    ]),
};

test('no text is too long for its place on a phone', () => {
  const max = (s, n, at) =>
    assert.ok(s.length <= n, `${at} has ${s.length} letters and the limit is ${n}: "${s.slice(0, 50)}..."`);
  for (const l of LEVELS) {
    max(l.name, 24, `${l.id}.name`);
    max(l.quip, 90, `${l.id}.quip`);
    max(l.story, 320, `${l.id}.story`);
    max(l.real, 170, `${l.id}.real`);
    l.debrief.forEach(text => max(text, 170, `${l.id}, debriefing`));
    l.lesson.forEach(
      ([title, body]) => (max(title, 28, `${l.id}, a lesson title`), max(body, 220, `${l.id}, "${title}"`)),
    );
    l.codex.forEach(([term, meaning]) => (max(term, 30, `${l.id}, a term`), max(meaning, 170, `${l.id}, "${term}"`)));
    for (const s of l.stages) {
      assert.ok(FIT[s.type], `Say how long the texts of the puzzle type "${s.type}" may be, in FIT`);
      for (const [text = '', limit] of [[s.title, 32], ...FIT[s.type](s)]) max(text, limit, `${l.id}, ${s.type}`);
    }
  }
});

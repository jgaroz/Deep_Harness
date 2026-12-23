/* The artwork: every drawing is well-formed SVG, complete, and stands on its own. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  g = require('./helpers');

const { LEVELS, ICONS, CORES, SCENES, BINS, PROP, DIAL } = g,
  MOODS = ['idle', 'happy', 'think', 'alarm', 'star', 'dizzy', 'sleep'],
  drawings = [];
const add = (name, svg) => drawings.push([name, svg]);

for (const k in ICONS) add(`icon ${k}`, g.icon(k));
for (const k in SCENES) add(`scene ${k}`, g.scene(k));
for (const k in BINS) add(`port picture ${k}`, g.binArt(k));
for (const mood of MOODS)
  for (const core in CORES)
    for (let gear = 0; gear <= 5; gear++) add(`Pip ${mood}, ${core}, gear ${gear}`, g.pip(mood, core, gear));
for (const mood of MOODS) add(`helmet ${mood}`, g.bust(mood));
for (const core in CORES) add(`core ${core}`, g.orb(core));
for (const mood of ['calm', 'doubt', 'cross', 'asleep']) add(`captain ${mood}`, g.captain(mood));
for (const mood of ['sure', 'puzzled']) add(`judge ${mood}`, g.crab(mood));
for (const k of [0, 1, 2, 3]) {
  add(`scout ${k}`, g.scout(k));
  add(`clam with ${k} pearls`, g.clam(k));
  add(`${k} pearls`, g.pearls(k));
}
for (const k of [0, 1, 2, 3, 4]) add(`gear ${k}`, g.gearArt(k));
for (const k in DIAL) for (const on of [0, 1]) add(`setting ${k} ${on}`, DIAL[k](on));
for (const k in PROP) add(`prop ${k}`, typeof PROP[k] === 'function' ? PROP[k](1) : PROP[k]);
add('badge', g.badge('gear'));
add('crack', g.crack());
add('hull point', g.helm(true));
add('broken hull point', g.helm(false));

/* a small reader for the kind of markup the drawings use: quoted attributes, every tag closed */
function check(name, svg) {
  assert.equal(typeof svg, 'string', `${name} is not a drawing`);
  assert.match(svg, /<svg /, `${name} has no <svg>`);
  assert.doesNotMatch(svg, /undefined|NaN|null|\[object/, `${name} was drawn with a missing value`);
  assert.doesNotMatch(
    svg.replace(/xmlns="[^"]*"/g, ''),
    /https?:|<image|<script/,
    `${name} loads something from outside`,
  );
  const open = [];
  let end = 0;
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g)) {
    assert.doesNotMatch(
      svg.slice(end, m.index),
      /[<>]/,
      `${name}: broken markup near "${svg.slice(end, m.index + 40)}"`,
    );
    end = m.index + m[0].length;
    const [, closing, tag, , alone] = m;
    if (closing) assert.equal(open.pop(), tag, `${name}: </${tag}> closes another tag`);
    else if (!alone) open.push(tag);
  }
  assert.doesNotMatch(svg.slice(end), /[<>]/, `${name}: broken markup at the end`);
  assert.deepEqual(open, [], `${name}: tags left open`);
}

test(`all ${drawings.length} drawings are well-formed and complete`, () => {
  for (const [name, svg] of drawings) check(name, svg);
});

test('no two dives share a porthole picture', () => {
  const seen = new Map();
  for (const { id } of LEVELS) {
    const other = seen.get(SCENES[id] || SCENES.core);
    assert.ok(!other, `The dives "${other}" and "${id}" show the same picture. Draw one for "${id}" in js/scenes.js.`);
    seen.set(SCENES[id], id);
  }
});

test('drawings that carry meaning have a name, the others are hidden from screen readers', () => {
  for (const [name, svg] of drawings)
    for (const [tag] of svg.matchAll(/<svg [^>]*>/g))
      if (svg.startsWith(tag))
        assert.match(
          tag,
          /aria-hidden="true"|role="img" aria-label="[^"]+"/,
          `${name} has neither a name nor aria-hidden`,
        );
});

test('the color of a badge comes from its icon alone, so it never hints at the answer', () => {
  assert.equal(g.tone.length, 1, 'tone() must know nothing but the name of the icon');
  assert.ok(new Set(Object.keys(ICONS).map(k => g.tone(k))).size > 1, 'all badges have the same color');
});

test('drawings have no ids, because the same drawing can be on the page more than once', () => {
  for (const [name, svg] of drawings) assert.doesNotMatch(svg, /\sid="/, name);
});

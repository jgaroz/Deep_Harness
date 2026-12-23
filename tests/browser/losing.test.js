/* Mistakes: they cost pearls, and too many of them end the dive with a reason and a second try. */
const assert = require('node:assert/strict'),
  { game, progress, together, SIZES } = require('./helpers'),
  { LEVELS } = require('../helpers');

const start = game('losing'),
  SAVED = progress(undefined, 2);

/* the first dive that has each type of puzzle, and where in the dive it comes */
const first = {};
for (const l of LEVELS) l.stages.forEach((s, i) => (first[s.type] ??= [l.id, i]));

together('too many mistakes end the dive', Object.keys(first), async type => {
  const [id, stage] = first[type],
    page = await start({ ...SIZES['small window'], calm: true }, { pearls: SAVED }),
    end = await page.run((i, lose) => autoplay(i, { lose }), id, stage);
  assert.match(end, /^The hull gave way\. .{20,}/, 'The last screen has to say what went wrong.');
  assert.deepEqual((await page.saved()).pearls, SAVED, 'Losing must not change the pearls.');
  await page.click('#again');
  await page.pause(300);
  assert.equal(await page.text('#game h2'), LEVELS.find(l => l.id === id).stages[stage].title);
  assert.ok(await page.run(() => document.querySelectorAll('#hull .helm.on').length), 'The new try needs a hull.');
  await page.fine();
  await page.close();
});

const MISTAKES = ['no mistake', 'one mistake', 'two mistakes'];
together('mistakes cost pearls, and a worse dive never takes any away', MISTAKES, async (_, slips) => {
  const { id, par = 0 } = LEVELS.find(l => l.stages.length === 1 && l.stages[0].type === 'crew'),
    page = await start({ ...SIZES.desktop, calm: true }, { pearls: { ...progress(), [id]: 0 } }),
    play = async n => {
      await page.run((dive, options) => autoplay(dive, options), id, { slips: n });
      await page.click('#up');
      return (await page.saved()).pearls[id];
    };
  assert.equal(await play(par + slips), 3 - slips);
  assert.equal(await play(par + 2), 3 - slips, 'The better result stays.');
  assert.equal(await play(0), 3, 'A better result counts.');
  await page.fine();
  await page.close();
});

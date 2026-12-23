/* The other tests use reduced motion, which skips the animations. This one sees them all. */
const assert = require('node:assert/strict'),
  { game, progress, together, SIZES } = require('./helpers');

const start = game('motion');

const ONE_OF_EACH = ['core', 'loop', 'tools', 'compact', 'cloudy', 'lure', 'tangle', 'judge', 'odds'];
together('every type of puzzle can be won with full motion', ONE_OF_EACH, async id => {
  const page = await start(SIZES.desktop, { pearls: progress(undefined, 2) });
  assert.match(await page.run(i => autoplay(i), id), /No hull damage/);
  await page.fine();
  await page.close();
});

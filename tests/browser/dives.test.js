/* Plays the whole course with the right answers, in every window size, and looks at each screen on the way. */
const assert = require('node:assert/strict'),
  { game, progress, together, SIZES } = require('./helpers'),
  { LEVELS, ZONES } = require('../helpers');

const start = game('dives'),
  PARTS = Object.keys(SIZES).flatMap(size => ZONES.map((zone, z) => ({ name: `${size}: ${zone.name}`, size, z })));

together(
  'the course can be won',
  PARTS.map(p => p.name),
  async (_, i) => {
    const { size, z } = PARTS[i],
      ids = LEVELS.filter(l => l.zone === z).map(l => l.id),
      above = LEVELS.filter(l => l.zone < z).length,
      page = await start({ ...SIZES[size], calm: true }, { pearls: progress(above) }),
      ends = await page.run(list => autoplay.all(list), ids);
    for (const id of ids) assert.match(ends[id], /No hull damage/, `${id} ended with: ${ends[id]}`);
    assert.deepEqual((await page.saved()).pearls, progress(above + ids.length));
    await page.fine();
    await page.close();
  },
);

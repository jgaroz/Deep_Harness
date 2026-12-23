/* Shared by the browser tests: one server and one browser per file, and pages that start from a chosen save. */
const { AsyncLocalStorage } = require('node:async_hooks'),
  { describe, test, before, after } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { launch } = require('../../tools/browser'),
  serve = require('../../tools/serve'),
  { LEVELS, ROOT } = require('../helpers');

const TOOLS = ['solver', 'autoplay'].map(f => fs.readFileSync(path.join(ROOT, `tools/${f}.js`), 'utf8')).join('\n');

/* When the web fonts do not load, the system chooses one, and on Linux it is a wide one. Verdana is as wide. */
const WIDE_FONT = "Verdana, 'DejaVu Sans'";

/* The windows the game must work in. The laptop is the hard case: Pip still stands beside the puzzle, there is the least
   room for both, and the words are wide. The small one is a side panel: narrow, low and zoomed. */
const SIZES = {
  desktop: { width: 1280, height: 800 },
  laptop: { width: 1001, height: 700, font: WIDE_FONT },
  phone: { width: 375, height: 812, touch: true },
  'small window': { width: 513, height: 529, scale: 1.5 },
};

/* a save in which the first n dives have this many pearls */
const progress = (n = LEVELS.length, pearls = 3) => Object.fromEntries(LEVELS.slice(0, n).map(l => [l.id, pearls]));

/* Call it once per test file. start(options, save) opens the game in a page of its own. */
function game(name) {
  let browser, server;
  before(async () => {
    [browser, server] = await Promise.all([launch(name), serve()]);
  });
  after(async () => {
    await browser?.close();
    server?.close();
  });
  return async function start(options, save = {}, first = '') {
    const page = await browser.page(options);
    pages.getStore()?.push(page);

    /* opens the game with this save, an object or raw text; without one it keeps what is stored */
    page.load = async (saved, before = '') => {
      const text = typeof saved === 'string' ? saved : JSON.stringify({ sound: false, ...saved }),
        put = saved === undefined ? '' : `localStorage.setItem('deep-harness-v1', ${JSON.stringify(text)});`;
      await page.open(server.url, put + before);
      await page.run(TOOLS);
      if (options.font) await page.run(f => document.documentElement.style.setProperty('--body', f), options.font);
    };
    page.saved = () => page.run(() => JSON.parse(localStorage.getItem('deep-harness-v1')));
    page.text = selector => page.run(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim(), selector);
    /* nothing looks wrong on this screen or did on the way here, and nothing failed behind it */
    page.fine = async () => {
      assert.deepEqual(await page.run(() => (autoplay.inspect(), [...autoplay.faults])), [], 'Layout faults');
      assert.deepEqual(page.problems, [], 'Errors in the page');
    };

    await page.load(save, first);
    return page;
  };
}

/* One group with a test per name, a few at a time so that a small computer keeps up.
   When one fails, what was on screen is saved in shots/failed-*.png. */
const AT_ONCE = Math.max(2, Math.min(5, Math.floor(os.availableParallelism() / 4))),
  pages = new AsyncLocalStorage();
function together(title, names, run) {
  const part = (name, i) => t =>
    pages.run([], async () => {
      try {
        await run(name, i);
      } catch (e) {
        const file = `shots/failed-${`${title} ${name}`.replace(/\W+/g, '-').toLowerCase()}`;
        for (const [n, page] of pages.getStore().entries())
          await page.picture(path.join(ROOT, `${file}-${n + 1}.png`)).then(
            () => t.diagnostic(`Picture: ${file}-${n + 1}.png`),
            () => {} /* this page was closed already */,
          );
        throw e;
      }
    });
  describe(title, { concurrency: AT_ONCE }, () => names.forEach((name, i) => void test(name, part(name, i))));
}

module.exports = { game, progress, together, SIZES, WIDE_FONT };

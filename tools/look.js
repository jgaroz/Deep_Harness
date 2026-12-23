/* Takes pictures of the game, so that you can see what you changed, and reports what looks wrong on each one.

     npm run look -- start map:3 settings logbook gallery
     npm run look -- tank tank:brief tank:ready tank:won tank:lost deep:4
     npm run look -- gate settings --size desktop,laptop,phone,small,1920x1080,600x500@1.5
     npm run look -- --readme                          takes the pictures of README.md again

   A dive alone shows its first puzzle; a number shows that puzzle of the dive; "ready" prepares the answer first.
   The pictures go to shots/, which Git ignores. */
const fs = require('node:fs'),
  path = require('node:path'),
  { launch } = require('./browser'),
  serve = require('./serve');

require('../js/levels');
const { LEVELS, ZONES } = globalThis,
  ROOT = path.join(__dirname, '..'),
  TOOLS = ['solver', 'autoplay'].map(f => fs.readFileSync(path.join(__dirname, `${f}.js`), 'utf8')).join('\n');

const SIZES = { desktop: '1280x800', laptop: '1001x700', phone: '375x812', small: '513x529@1.5' };
const README = {
  start: 'start',
  map: 'map:3',
  sort: 'core',
  tank: 'compact:ready',
  gate: 'lure',
  crew: 'tangle:ready',
  judge: 'judge:2',
};

function readArguments(list) {
  const names = [],
    sizes = [];
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '--size') sizes.push(...(list[++i] || '').split(','));
    else if (list[i] === '--readme') return { readme: true };
    else if (list[i].startsWith('--')) throw Error(`Unknown option ${list[i]}`);
    else names.push(list[i]);
  }
  if (!names.length) throw Error('Say what to look at, for example: npm run look -- map tank settings');
  names.forEach(checkName);
  sizes.forEach(readSize);
  return { names, sizes: sizes.length ? sizes : ['desktop'] };
}

/* says what there is to see, instead of showing something else */
function checkName(view) {
  const [name, part] = view.split(':'),
    level = LEVELS.find(l => l.id === name),
    numbers = list => list.map((_, i) => `${i + 1}`);
  if (!level && !['start', 'map', 'settings', 'logbook', 'gallery'].includes(name))
    throw Error(
      `"${name}" is not a screen. Use start, map, settings, logbook, gallery or a dive: ${LEVELS.map(l => l.id).join(' ')}`,
    );
  const parts = level
    ? [...numbers(level.stages), 'brief', 'ready', 'won', 'lost']
    : name === 'map'
      ? numbers(ZONES)
      : [];
  if (part !== undefined && !parts.includes(part))
    throw Error(`There is no "${view}". Use ${[name, ...parts.map(p => `${name}:${p}`)].join(' ')}`);
}

function readSize(size) {
  const m = (SIZES[size] || size).match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
  if (!m) throw Error(`"${size}" is not a size. Use ${Object.keys(SIZES).join(', ')} or 1024x768`);
  return { width: +m[1], height: +m[2], scale: +(m[3] || 1), touch: size === 'phone' };
}

/* The dives that are finished in the save behind each screen: map:3 shows the third zone when half of it is done. */
function finished(name, part) {
  if (name === 'start') return [];
  if (name !== 'map') return LEVELS;
  const zone = (part || 3) - 1;
  return LEVELS.slice(0, LEVELS.filter(l => l.zone < zone).length + 2);
}

async function show(page, name, part) {
  if (name === 'start' || name === 'map') return;
  if (name === 'settings' || name === 'logbook')
    return page.click(name === 'settings' ? '[data-open=cog]' : '[data-open=book]');
  const how =
    part === 'brief'
      ? null
      : part === 'won'
        ? {}
        : part === 'lost'
          ? { lose: 0 }
          : part === 'ready'
            ? { ready: 0 }
            : { stop: (part || 1) - 1 };
  if (how) await page.run((id, options) => autoplay(id, options), name, how);
  else await page.run(id => document.querySelector(`.node[data-id=${id}]`).click(), name);
}

async function picture(browser, url, view, size, file) {
  const [name, part] = view.split(':'),
    page = await browser.page(readSize(size));
  if (name === 'gallery') {
    /* the whole sheet, however long it is */
    await page.open(`${url}tools/gallery.html`);
    await page.size(readSize(size).width, await page.run(() => document.documentElement.scrollHeight));
  } else {
    const pearls = Object.fromEntries(finished(name, part).map((l, i) => [l.id, i % 5 === 3 ? 2 : 3]));
    await page.open(
      url,
      `localStorage.setItem('deep-harness-v1', ${JSON.stringify(JSON.stringify({ pearls, sound: false }))})`,
    );
    await page.run(TOOLS);
    await show(page, name, part);
  }
  await page.pause(1500);
  await page.run(async () => {
    /* the drawing before the text above it, and no message on top */
    if (document.querySelector('#crew-go')) document.querySelector('.s-crew').scrollIntoView({ block: 'end' });
    while (document.querySelector('#toast.on')) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 400));
  });
  const faults = name === 'gallery' ? [] : await page.run(() => (autoplay.inspect(), [...autoplay.faults]));
  await page.picture(file);
  await page.close();
  console.log([path.relative(ROOT, file).replaceAll('\\', '/'), ...faults, ...page.problems].join('\n    '));
  return faults.length + page.problems.length;
}

async function main() {
  const { readme, names, sizes } = readArguments(process.argv.slice(2));
  const jobs = readme
    ? Object.entries(README).map(([file, view]) => [view, 'desktop', path.join(ROOT, 'docs', 'images', `${file}.webp`)])
    : names.flatMap(view =>
        sizes.map(size => [view, size, path.join(ROOT, 'shots', `${view.replace(':', '-')}-${size}.png`)]),
      );
  const server = await serve(),
    browser = await launch('look');
  let faults = 0;
  try {
    /* four at a time */
    const work = async () => {
      while (jobs.length) {
        const found = await picture(browser, server.url, ...jobs.shift());
        faults += found;
      }
    };
    await Promise.all([work(), work(), work(), work()]);
  } finally {
    await browser.close();
    server.close();
  }
  if (faults) process.exitCode = 1;
}

main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});

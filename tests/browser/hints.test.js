/* Whatever is only a picture or a number says what it is: to the mouse, to the keyboard and to a finger. */
const assert = require('node:assert/strict'),
  { game, progress, together, SIZES } = require('./helpers');

const start = game('hints');

/* what the hint shows right now, or null */
const hint = page =>
  page.run(() => {
    const tip = document.querySelector('#tip'),
      of = document.querySelector('[aria-describedby=tip]');
    if (!tip || !of) return null;
    const box = el => (({ left, top, right, bottom }) => ({ left, top, right, bottom }))(el.getBoundingClientRect());
    return { text: tip.innerText.replace(/\s+/g, ' '), tip: box(tip), of: box(of), w: innerWidth, h: innerHeight };
  });

/* a good hint says something, stays inside the window and does not cover what it explains */
async function expectHint(page, name) {
  const h = await hint(page);
  assert.ok(h, `${name} shows no hint`);
  assert.ok(h.text.length > 12, `the hint of ${name} says only "${h.text}"`);
  assert.ok(h.tip.left >= 8 && h.tip.right <= h.w - 8, `the hint of ${name} leaves the window at the side`);
  assert.ok(h.tip.top >= 4 && h.tip.bottom <= h.h - 4, `the hint of ${name} leaves the window at the top or bottom`);
  const apart = h.tip.bottom <= h.of.top || h.tip.top >= h.of.bottom;
  assert.ok(apart, `the hint of ${name} covers what it explains`);
}

/* where to look: a save, a puzzle to open first, and the things that must explain themselves there */
const PLACES = {
  'the top bar': { see: ['#depth', '#rank', '#sum', '[data-open=book]', '[data-open=cog]'] },
  'the map': { see: ['.node.shut', '.zs [data-tip]', '.node:not(.shut) .pearls'] },
  'the settings': { click: '[data-open=cog]', see: ['#dx'] },
  'the logbook': { click: '[data-open=book]', see: ['.stamps button', '.stamps i', '#dx'] },
  'the bar of a dive': { dive: ['deep', 0], see: ['#back', '#hull', '#prog'] },
  'the number keys': { dive: ['shapes', 0], see: ['.bins kbd'] },
  'the airlock': { dive: ['gate', 0], see: ['.gatebtns kbd'] },
  'the marks of the judge': { dive: ['judge', 1], see: ['.plot button'] },
};

for (const size of ['desktop', 'small window'])
  together(`hints for the mouse: ${size}`, Object.keys(PLACES), async name => {
    const { click, dive, see } = PLACES[name],
      page = await start(SIZES[size], { pearls: progress(dive ? undefined : 9) });
    if (click) await page.click(click);
    if (dive) await page.run((id, stop) => autoplay(id, { stop }), ...dive);
    for (const selector of see) {
      if (!(await page.run(s => document.querySelector(s)?.getClientRects().length, selector)))
        continue; /* narrow windows leave the rank out */
      await page.hover(selector);
      await page.pause(420);
      await expectHint(page, selector);
      await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 3, y: 3 });
      await page.pause(220);
    }
    assert.equal(await hint(page), null, 'The hint stays after the mouse has left.');
    await page.fine();
    await page.close();
  });

together('hints for the keyboard and for a finger', ['keyboard', 'finger'], async way => {
  if (way === 'keyboard') {
    const page = await start(SIZES.desktop, { pearls: progress(9) }),
      seen = [];
    await page.run(() => document.querySelector('#start').focus());
    for (let i = 0; i < 40 && !seen.includes('cog'); i++) {
      await page.press('Tab');
      const id = await page.run(() => document.activeElement.id || document.activeElement.dataset.open || '');
      if (['depth', 'rank', 'sum', 'book', 'cog'].includes(id)) {
        await expectHint(page, id);
        seen.push(id);
      }
    }
    assert.deepEqual(seen, ['depth', 'rank', 'sum', 'book', 'cog'], 'Tab must reach the whole top bar, in order.');
    await page.press('Enter');
    assert.equal(await page.run(() => document.querySelector('#dlg').open), true, 'Enter opens the settings.');
    await page.press('Escape');
    assert.equal(await page.run(() => document.activeElement.dataset.open), 'cog', 'The focus comes back.');
    await page.fine();
    return page.close();
  }
  const page = await start(SIZES.phone, { pearls: progress() });
  for (const id of ['#depth', '#sum']) {
    await page.tap(id);
    await expectHint(page, id);
  }
  await page.run(() => autoplay('deep', { stop: 0 }));
  await page.tap('#hull');
  await expectHint(page, '#hull');
  await page.tap('[data-open=cog]');
  assert.equal(await page.run(() => document.querySelector('#dlg').open), true, 'A tap opens the settings at once.');
  await page.fine();
  await page.close();
});

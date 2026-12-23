/* Everything around the dives: the settings, the logbook, leaving a dive, saved games, and windows of any width. */
const assert = require('node:assert/strict'),
  { game, progress, together, SIZES, WIDE_FONT } = require('./helpers'),
  { LEVELS } = require('../helpers');

const start = game('windows');
const open = page => page.run(() => document.querySelector('#dlg').open);

const settings = {
  async 'fit without scrolling'() {
    for (const size of [...Object.values(SIZES), { width: 1280, height: 600 }]) {
      const page = await start(size, { pearls: progress(6) });
      await page.click('[data-open=cog]');
      const hidden = await page.run(() => {
        const sheet = document.querySelector('.sheet');
        return [sheet.scrollHeight - sheet.clientHeight, sheet.scrollWidth - sheet.clientWidth];
      });
      assert.deepEqual(hidden, [0, 0], `${size.width}x${size.height}`);
      await page.fine();
      await page.close();
    }
  },
  async 'say their state and save it'() {
    const page = await start(SIZES['small window'], { pearls: progress(3), sound: true, timers: true });
    await page.click('[data-open=cog]');
    for (const [card, field] of [
      ['#o-sound', 'sound'],
      ['#o-timers', 'timers'],
    ]) {
      assert.equal(await page.text(`${card} .flip`), 'On');
      await page.click(`${card} h3`);
      assert.equal(await page.text(`${card} .flip`), 'Off', 'A click anywhere on the card flips the switch.');
      assert.equal((await page.saved())[field], false);
    }
    await page.click('[data-c=ice]');
    assert.equal((await page.saved()).core, 'ice');
    await page.fine();
    await page.close();
  },
  async 'erase the progress only after a second yes'() {
    const page = await start(SIZES['small window'], { pearls: progress(6, 2), core: 'rose' });
    await page.click('[data-open=cog]');
    await page.click('#s-reset');
    assert.match(await page.text('#d-log'), /Erase 12 pearls .* cannot be undone/);
    await page.click('#s-no');
    assert.equal(Object.keys((await page.saved()).pearls).length, 6);
    await page.click('#s-reset');
    await page.click('#s-yes');
    const saved = await page.saved();
    assert.deepEqual([saved.pearls, saved.core], [{}, 'rose'], 'The pearls go, the choices stay.');
    assert.equal(await open(page), false);
    await page.fine();
    await page.close();
  },
  async 'stop a running countdown'() {
    const page = await start(SIZES.desktop, { pearls: progress() });
    await page.run(() => autoplay('gate', { stop: 0 }));
    assert.equal(await page.run(() => document.querySelector('#game .timer').hidden), false);
    await page.click('[data-open=cog]');
    await page.click('#s-timers');
    await page.click('#dx');
    await page.pause(300);
    assert.equal(await page.run(() => document.querySelector('#game .timer').hidden), true);
    await page.fine();
    await page.close();
  },
};
together('the settings', Object.keys(settings), name => settings[name]());

const around = {
  async 'the map and the dialogs look right in every window'() {
    for (const size of [...Object.values(SIZES), { width: 320, height: 568 }, { width: 360, height: 600 }]) {
      const page = await start(size, { pearls: progress(12) });
      await page.fine();
      for (const dialog of ['book', 'cog']) {
        await page.click(`[data-open=${dialog}]`);
        await page.fine();
        await page.click('#dx');
      }
      await page.close();
    }
  },
  async 'every briefing fits where there is least room'() {
    const page = await start({ ...SIZES.desktop, calm: true }, { pearls: progress() });
    for (const width of [320, 721, 1001]) {
      await page.size(width);
      await page.run(async () => {
        const pause = () => new Promise(r => setTimeout(r, 50));
        for (const { id } of LEVELS) {
          document.querySelector(`.node[data-id=${id}]`).click();
          await pause();
          autoplay.inspect();
          document.querySelector('#back').click();
          await pause();
        }
      });
    }
    await page.fine();
    await page.close();
  },
  async 'the logbook filters and searches'() {
    const page = await start(SIZES.desktop, { pearls: progress(4) }),
      terms = () => page.run(() => document.querySelectorAll('#lt dt').length);
    await page.click('[data-open=book]');
    const all = await terms();
    await page.click('.stamps button');
    assert.ok((await terms()) < all, 'A stamp shows only the terms of its dive.');
    await page.click('.stamps button');
    await page.click('#lq');
    for (const key of '99') await page.press(key);
    assert.equal(await terms(), 0);
    assert.match(await page.text('#lt'), /No term matches/);
    await page.fine();
    await page.close();
  },
  async 'leaving a started dive needs a yes'() {
    const page = await start(SIZES.phone, { pearls: progress(4) });
    await page.run(() => autoplay('core', { stop: 0 }));
    await page.click('.bins button');
    await page.click('#back');
    assert.equal(await open(page), true);
    await page.click('#stay');
    assert.equal(await page.run(() => document.querySelector('#dive').hidden), false);
    await page.click('#back');
    await page.click('#out');
    assert.equal(await page.run(() => document.querySelector('#dive').hidden), true);
    await page.fine();
    await page.close();
  },
  async 'leaving while something moves leaves nothing behind'() {
    const page = await start(SIZES.desktop, { pearls: progress(4) }),
      right = LEVELS[0].stages[0].items;
    await page.run(() => autoplay('core', { stop: 0 }));
    await page.run(items => {
      const card = document.querySelector('.card p').textContent,
        port = items.find(x => x[0] === card)[1];
      document.querySelectorAll('.bins button')[(port + 1) % 3].click(); /* a wrong answer, still on its way */
      document.querySelector('#back').click();
      document.querySelector('#out').click();
      document.querySelector('.node[data-id=loop]').click();
    }, right);
    await page.pause(1200);
    assert.equal(await page.text('#panel h2'), LEVELS[1].name, 'The next dive is on screen, untouched.');
    assert.equal(await page.run(() => document.querySelector('#cracks').innerHTML), '', 'It starts without damage.');
    await page.fine();
    await page.close();
  },
  async 'number keys answer and Escape goes back'() {
    const page = await start(SIZES.desktop, { pearls: progress(4) });
    await page.run(() => autoplay('core', { stop: 0 }));
    await page.press('1');
    await page.pause(900);
    assert.ok(await page.text('#game .fb'), 'The key 1 chooses the first port.');
    await page.press('Escape');
    assert.equal(await open(page), true);
    await page.fine();
    await page.close();
  },
};
together('around the dives', Object.keys(around), name => around[name]());

const saves = {
  async 'a save from the first version still works'() {
    const page = await start(SIZES.desktop, { pearls: { core: 3, loop: 2 } });
    assert.equal(await page.text('#sum b'), `5 of ${LEVELS.length * 3}`);
    assert.equal(await page.text('#start'), 'Continue the dive');
    await page.close();
  },
  async 'a broken save starts a new game'() {
    const page = await start(SIZES.desktop, '{"pearls":');
    assert.equal(await page.text('#sum b'), `0 of ${LEVELS.length * 3}`);
    assert.deepEqual(page.problems, []);
    await page.close();
  },
  async 'the game works without storage'() {
    const block = "Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });",
      page = await start({ ...SIZES.desktop, calm: true }, undefined, block);
    assert.match(await page.run(() => autoplay('core')), /No hull damage/);
    await page.fine();
    await page.close();
  },
  async 'a dive goes on at its checkpoint'() {
    const { id, stages } = LEVELS.at(-1),
      page = await start({ ...SIZES.desktop, calm: true }, { pearls: progress(), mid: { id, stage: 3, hits: 1 } });
    await page.run(i => document.querySelector(`.node[data-id=${i}]`).click(), id);
    await page.pause(300);
    assert.equal(await page.text('#go'), `Resume at part 4 of ${stages.length}`);
    await page.click('#go');
    await page.pause(200);
    assert.equal(await page.text('#game h2'), stages[3].title);
    await page.fine();
    await page.close();
  },
  /* what a player sees after an update that adds a dive to the first zone */
  async 'a new dive never locks what the player had reached'() {
    const added = LEVELS.filter(l => l.zone === 0).at(-1),
      { [added.id]: _, ...pearls } = progress(),
      page = await start({ ...SIZES.desktop, calm: true }, { pearls });
    assert.deepEqual(await page.run(() => [...document.querySelectorAll('.node.shut')].map(n => n.dataset.id)), []);
    assert.equal(await page.run(() => document.querySelector('.node.here').dataset.id), added.id);
    assert.equal(await page.text('#rank b'), 'Harness master');
    await page.fine();
    await page.close();
  },
  async 'a zone opens with enough pearls and the zone above it finished'() {
    const first = LEVELS.filter(l => l.zone === 0).length,
      shut = page => page.run(() => document.querySelectorAll('.node.shut').length);
    for (const [pearls, open] of [
      [progress(first - 1), first],
      [progress(first, 1), first],
      [progress(first, 2), first + 1],
    ]) {
      const page = await start({ ...SIZES.desktop, calm: true }, { pearls });
      assert.equal(LEVELS.length - (await shut(page)), open, JSON.stringify(pearls));
      await page.close();
    }
  },
};
together('saved games', Object.keys(saves), name => saves[name]());

/* the two bars never overlap, cut a text or leave the window */
const FONTS = { 'with web fonts': {}, 'without web fonts': { fonts: false }, 'with a wide font': { font: WIDE_FONT } };
together('the bars fit windows of any width', Object.keys(FONTS), async name => {
  const page = await start({ ...SIZES.desktop, calm: true, ...FONTS[name] }, { pearls: progress() });
  const faults = (where, selector) =>
    page.run(
      (at, s) => {
        const box = el => el.getBoundingClientRect(),
          name = el => el.id || el.dataset.open || el.className,
          all = [...document.querySelectorAll(s)].filter(el => box(el).width),
          found = [];
        all.forEach((a, i) => {
          if (box(a).left < 0 || box(a).right > innerWidth) found.push(`${at}: ${name(a)} leaves the window`);
          if (a.scrollWidth > a.clientWidth + 1 && a.id !== 'dt') found.push(`${at}: the text of ${name(a)} is cut`);
          for (const b of all.slice(i + 1)) {
            const over = box(a).left < box(b).right && box(a).right > box(b).left,
              under = box(a).top < box(b).bottom && box(a).bottom > box(b).top;
            if (over && under) found.push(`${at}: ${name(a)} touches ${name(b)}`);
          }
        });
        return found;
      },
      where,
      selector,
    );
  const found = [];
  for (const width of [320, 359, 360, 375, 381, 430, 513, 600, 719, 721, 899, 901, 999, 1001, 1280, 1920]) {
    await page.size(width);
    await page.pause(150);
    await page.run(() => autoplay.inspect());
    found.push(...(await faults(`${width} px, map`, '#top .stat, #top .menu')));
    await page.run(() => autoplay('deep', { stop: 0 }));
    found.push(...(await faults(`${width} px, dive`, '#dh > .ghost, #dt, #hull, #top .menu')));
    await page.run(() => (document.querySelector('#back').click(), document.querySelector('#out')?.click()));
    await page.pause(100);
  }
  assert.deepEqual(found, []);
  await page.fine();
  await page.close();
});

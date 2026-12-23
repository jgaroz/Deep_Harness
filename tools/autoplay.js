/* Plays dives inside the page by pressing the same buttons as a player. The answers come from tools/solver.js,
   so a new level needs no change here unless it brings a new type of puzzle.

     await autoplay('gate')                 wins one dive and says how it ended
     await autoplay('deep', { stop: 2 })    plays up to the third puzzle and leaves it on screen
     await autoplay('crew', { ready: 0 })   prepares the answer of the first puzzle, but does not launch it
     await autoplay('crew', { slips: 2 })   makes two mistakes in the first puzzle and then wins it, if it can be tried again
     await autoplay('odds', { lose: 0 })    plays the first puzzle badly until the hull breaks
     await autoplay.all()                   wins every dive in order
     [...autoplay.faults]                   what looked wrong on the way

   The browser tests load it for you. By hand: paste solver.js and this file into the console. */
(function (g) {
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)],
    pause = ms => new Promise(r => setTimeout(r, ms));

  async function until(what, test) {
    for (let i = 0; i < 400; i++) {
      const found = test();
      if (found) return found;
      await pause(40);
    }
    throw Error(`Waited 16 s for ${what}. On screen: ${$('#panel').innerText.slice(0, 300)}`);
  }

  /* ── what every screen must satisfy: the open dialog, else the dive, else the map ── */
  const faults = new Set();
  let where = '';
  function inspect() {
    const width = document.documentElement.clientWidth,
      dialog = $('dialog[open]'),
      map = !dialog && $('#dive').hidden,
      place = dialog ? dialog.querySelector('h2').textContent : map ? 'map' : where || $('#dt').textContent;
    const report = (what, el) =>
      faults.add(
        `${place}, ${width} px: ${what}: <${el.tagName.toLowerCase()} class="${el.className}"> ${el.innerText.replace(/\s+/g, ' ').slice(0, 40)}`,
      );
    for (const el of $$(dialog ? 'dialog *' : map ? '#world *, #top *' : '#panel *, #dh *, #top *')) {
      if (el.closest('svg, .scroll, .ghost2'))
        continue; /* drawings, the crew plan and flying copies may leave the window */
      const box = el.getBoundingClientRect();
      if (box.width < 2) continue; /* hidden, or only for screen readers */
      if (box.right > width + 1 || box.left < -1) report('outside the window', el);
      const style = getComputedStyle(el);
      if (
        !el.children.length &&
        el.textContent.trim() &&
        style.display !== 'inline' &&
        style.textOverflow !== 'ellipsis'
      )
        if (el.scrollWidth > el.clientWidth + 2) report('text is cut', el);
      if (el.tagName === 'BUTTON') {
        if (!el.innerText.trim() && !el.getAttribute('aria-label')) report('button without a name', el);
        /* what lies in the tank and the marks of the judge are drawn to scale */
        if (el.offsetHeight < 44 && !el.closest('.water, .plot')) report(`button only ${el.offsetHeight} px high`, el);
      }
    }
  }

  /* waits for the verdict and presses its button; says false when the dive is lost */
  async function goOn() {
    const el = await until('a verdict', () => $('#panel .fb button') || $('.lost'));
    inspect();
    if (el.matches('.lost')) return false;
    el.click();
    return true;
  }
  const press = selector => {
    const el = $(selector);
    if (!el) throw Error(`${where}: there is no ${selector}`);
    el.click();
  };
  const option = text => $$('.opts button').find(b => b.textContent.includes(text));
  /* the button that tries out a prepared answer */
  const READY = Error('ready');
  let hold = false;
  async function launch(selector) {
    inspect();
    if (hold) throw READY;
    press(selector);
    await goOn();
  }
  /* the card or the call that is waiting for an answer, as the level data has it */
  const card = stage => {
    const shown = $(stage.type === 'gate' ? '.call code' : '.card p').textContent;
    return stage.items.find(x => x[0] === shown);
  };

  /* ── the right answers ── */
  const win = {
    async sort(stage) {
      for (const _ of stage.items) {
        $$('.bins button')[card(stage)[1]].click();
        await goOn();
      }
    },
    async loop(stage) {
      for (const id of stage.order) press(`.parts [data-id=${id}]`);
      await launch('#loop-run');
    },
    async loadout(stage) {
      while ($('.mods [aria-pressed=true]')) press('.mods [aria-pressed=true]');
      for (const id of Solver.first(Solver.loadout(stage))) press(`.mods [data-id=${id}]`);
      await launch('#load-go');
    },
    async pick(stage) {
      for (const round of stage.rounds) {
        option(round.opts.find(o => o[1])[0]).click();
        await goOn();
      }
    },
    async tank(stage) {
      const plan = Solver.first(Solver.tank(stage));
      for (const [i, f] of stage.feed.entries()) {
        if (hold && i === 5) throw READY;
        const step = $('#tank-n').textContent;
        if (f.ask) {
          press('#tank-a');
          await goOn();
        } else press(`.now [data-op=${plan[f.id]}]`);
        await until('the next item', () => !$('#tank-n') || $('#tank-n').textContent !== step);
        inspect();
      }
    },
    async trace(stage) {
      for (const c of stage.cases) {
        press(`.trace [data-i="${c.bad}"]`);
        await goOn();
        option(c.fix[1].find(o => o[1])[0]).click();
        await goOn();
      }
    },
    async gate(stage) {
      for (const _ of stage.items) {
        press(`.gatebtns [data-k=${card(stage)[1]}]`);
        await goOn();
      }
    },
    async crew(stage) {
      for (const [lane, tasks] of Solver.first(Solver.crew(stage)).entries())
        for (const id of tasks) {
          press(`.tray [data-id=${id}]`);
          press(`.tool [data-l="${lane}"]`);
        }
      await launch('#crew-go');
    },
    async odds(stage) {
      for (const round of stage.rounds) {
        for (const [i, fix] of Solver.first(Solver.odds(round)).entries())
          if (fix) press(`.chain [data-i="${i}"][data-f=${fix}]`);
        await launch('#odds-go');
      }
    },
    async judge(stage) {
      for (const round of stage.rounds) {
        const { rubric, mark } = Solver.first(Solver.judge(round));
        $$('.rubs button')[rubric].click();
        $('#jm').value = mark;
        $('#jm').dispatchEvent(new Event('input', { bubbles: true }));
        await launch('#jgo');
      }
    },
  };

  /* ── one wrong answer each; the ones that need a setup make it the first time ── */
  const blunder = {
    sort: stage => $$('.bins button')[(card(stage)[1] + 1) % stage.bins.length].click(),
    loop(stage) {
      while ($('#loop-run').disabled)
        $$('.parts button')
          .find(b => !stage.order.includes(b.dataset.id) || $$('.parts button').length <= stage.parts.length - 3)
          .click();
      press('#loop-run');
    },
    loadout() {
      if ($('#load-go').disabled) press('.mods button');
      press('#load-go');
    },
    pick(stage) {
      /* once both wrong answers are spent, the right one leads to the next question */
      const right = stage.rounds.map(r => r.opts.find(o => o[1])[0]),
        left = $$('.opts button').filter(b => !b.disabled);
      (left.find(b => !right.some(t => b.textContent.includes(t))) || left[0]).click();
    },
    async tank() {
      while (!$('#tank-a')) {
        const step = $('#tank-n').textContent;
        press('.now [data-op=drop]');
        await until('the next item', () => $('#tank-n').textContent !== step);
      }
      press('#tank-a');
    },
    trace: stage =>
      $$('.trace button')
        .find(b => !b.disabled && +b.dataset.i !== stage.cases[0].bad)
        .click(),
    gate: stage => press(`.gatebtns [data-k=${card(stage)[1] === 'allow' ? 'block' : 'allow'}]`),
    crew(stage) {
      if ($('#crew-go').disabled)
        for (const t of stage.tasks) {
          press(`.tray [data-id=${t.id}]`);
          press('.tool [data-l="0"]');
        }
      press('#crew-go');
    },
    odds: () => press('#odds-go'),
    judge: () => press('#jgo'),
  };

  async function autoplay(id, { stop, ready, lose, slips = 0 } = {}) {
    const level = LEVELS.find(l => l.id === id);
    where = id;
    if ($('#dive').hidden) press(`.node[data-id=${id}]`);
    const go = await until('the briefing', () => $('#fresh') || $('#go'));
    inspect();
    go.click();
    for (const [i, stage] of level.stages.entries()) {
      await until(`puzzle ${i + 1}`, () => $('#game h2')?.textContent === stage.title);
      await pause(30);
      where = `${id}, ${stage.type}`;
      inspect();
      if (i === stop) return `Paused at ${stage.type}`;
      if (i === lose) {
        do await blunder[stage.type](stage);
        while (await goOn());
        break;
      }
      for (; slips; slips--) {
        await blunder[stage.type](stage);
        await goOn();
      }
      hold = i === ready;
      try {
        await win[stage.type](stage);
      } catch (e) {
        if (e === READY) return `Ready at ${stage.type}`;
        throw e;
      }
    }
    await until('the end of the dive', () => $('.learn') || $('.lost'));
    inspect();
    return `${$('#panel h2').textContent}. ${$('#panel .story').textContent}`;
  }
  autoplay.faults = faults;
  autoplay.inspect = inspect;
  autoplay.all = async (ids = LEVELS.map(l => l.id)) => {
    const ends = {};
    for (const id of ids) {
      ends[id] = await autoplay(id);
      press('#up');
      await pause(60);
    }
    return ends;
  };
  g.autoplay = autoplay;
})(globalThis);

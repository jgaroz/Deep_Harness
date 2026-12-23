/* One function per type of puzzle. Each gets (el, stage, api): the element to draw in, its data from levels.js, and
     api.good(text)        a right answer: Pip is happy
     api.bad(text)         a mistake: the hull breaks; false when none is left, and then call api.over(reason)
     api.done()            solved: go on to the next puzzle, or finish the dive
     api.say(text, mood)   Pip says something
     api.progress(0..1)    how much of this puzzle is done
     api.live()            false once the player has left: check it after every await
     api.every(fn(dt))     runs on every frame until fn returns false; stops while a dialog is open
     api.timers, api.core, api.gear, api.mood    the player's settings, and how Pip feels
   What is right or wrong comes from Rules in levels.js, never from here. See docs/architecture.md. */
(function (g) {
  const esc = s =>
    String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
  const shuffle = a => {
    a = [...a];
    for (let i = a.length; i-- > 1;) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const $ = (e, s) => e.querySelector(s),
    $$ = (e, s) => [...e.querySelectorAll(s)],
    calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(r => setTimeout(r, calm.matches ? ms / 3 : ms));
  /* code may break after punctuation, not in the middle of a word */
  const brk = s => esc(s).replace(/([(,/_.=])(?=[^\s<])/g, '$1<wbr>');
  const amt = (st, n) => n + (st.unit[0] === 'k' ? '' : ' ') + st.unit;
  const head = (st, extra = '') => `<header class="sh"><h2 tabindex="-1">${esc(st.title)}</h2>${extra}</header>`;

  /* ── scenery shared by the puzzles; colors come from the zone ── */
  const sea = () =>
    '<svg class="bg" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 0H1000V150C820 230 640 90 400 160 240 205 120 190 0 170Z"/><path class="lt" d="M560 0h190L470 400H150Z"/><path class="b1" d="M0 322c160-40 330 14 520-8s330-36 480-10v96H0z"/><path class="b2" d="M0 356c220-26 460 10 660-4s240-16 340-8v56H0z"/></svg>';
  const CLAW =
    '<svg class="claw" viewBox="0 0 200 92" aria-hidden="true"><path d="M100-300V34" stroke="#07313b" stroke-width="8"/><path d="M80 46C46 52 34 68 38 94M120 46c34 6 46 22 42 48" fill="none" stroke="#07313b" stroke-width="20" stroke-linecap="round"/><path d="M80 46C46 52 34 68 38 94M120 46c34 6 46 22 42 48" fill="none" stroke="#cfe3e0" stroke-width="10" stroke-linecap="round"/><rect x="70" y="24" width="60" height="30" rx="9" fill="#ffd166"/><path d="M104 24h17a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9h-17z" fill="#e0a92e"/><circle cx="100" cy="39" r="6" fill="#07313b"/></svg>';
  const VAULT =
    '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#152a5e"/><circle cx="100" cy="100" r="84" fill="#040a18"/><g class="leaf"><circle cx="100" cy="100" r="82" fill="#8fb0ee"/><path d="M100 18a82 82 0 0 1 0 164c42-36 42-128 0-164z" fill="#6a8fd8"/><circle cx="100" cy="100" r="62" fill="#3f68b8"/><path d="M100 38a62 62 0 0 1 0 124c32-28 32-96 0-124z" fill="#33559c"/><g class="spin"><circle cx="100" cy="100" r="36" fill="none" stroke="#ffd166" stroke-width="12"/><path d="M100 64v72M64 100h72" stroke="#ffd166" stroke-width="10"/><path d="M75 75l50 50M125 75l-50 50" stroke="#e0a92e" stroke-width="8"/><circle cx="100" cy="100" r="13" fill="#ff5a3c"/></g></g><g class="lamps"><circle class="l-allow" cx="64" cy="16" r="10"/><circle class="l-ask" cx="100" cy="8" r="10"/><circle class="l-block" cx="136" cy="16" r="10"/></g></svg>';
  const reel = x =>
    `<g transform="translate(${x} 52)"><circle r="38" fill="#07313b"/><g class="reel"><circle r="23" fill="none" stroke="#fffaf0" stroke-width="14"/><path d="M0 0V-28M0 0l24 14M0 0l-24 14" stroke="#07313b" stroke-width="6"/><circle r="7" fill="#ff5a3c"/></g></g>`;
  const DECK = `<svg class="deck" viewBox="0 0 640 118" aria-hidden="true"><rect y="8" width="640" height="110" rx="20" fill="#ff7a2e"/><path d="M430 8h190a20 20 0 0 1 20 20v70a20 20 0 0 1-20 20H430z" fill="#d95a14"/><path d="M0 60L52 8h34L0 94zM0 118L110 8h34L34 118z" fill="#fffaf0" opacity=".9"/>${reel(230)}${reel(400)}<path d="M230 90h170" stroke="#07313b" stroke-width="6"/><g class="vu">${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${478 + i * 18}" y="30" width="10" height="46" rx="3" fill="${i > 4 ? '#b3261e' : '#07313b'}" style="animation-delay:-${i * 0.37}s"/>`).join('')}</g><rect x="60" y="106" width="520" height="12" rx="6" fill="#07313b"/></svg>`;
  const WALLS =
    '<svg class="walls" viewBox="0 0 300 600" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h16l-9 60 15 50-14 70 12 60-16 60 18 70-12 60 14 60-14 60 10 50H0z"/><path d="M300 0h-14l9 50-17 60 14 60-10 70 14 50-16 80 12 60-14 60 14 50-10 60h18z"/></svg>';

  /* a copy of el flies into another element; the original stays readable */
  function fly(el, to) {
    if (calm.matches || !el.animate || !to) return Promise.resolve();
    const a = el.getBoundingClientRect(),
      b = to.getBoundingClientRect(),
      q = el.cloneNode(true),
      box = document.createElement('div');
    /* the box lends the copy the styles of its old parent */ box.className = el.parentElement.className;
    box.style.display = 'contents';
    box.append(q);
    q.setAttribute('aria-hidden', 'true');
    q.removeAttribute('aria-live');
    q.classList.add('ghost2');
    Object.assign(q.style, {
      position: 'fixed',
      left: a.left + 'px',
      top: a.top + 'px',
      width: a.width + 'px',
      height: a.height + 'px',
      margin: 0,
      zIndex: 8,
      pointerEvents: 'none',
    });
    document.getElementById('dive').append(box);
    const x = b.left + b.width / 2 - a.left - a.width / 2,
      y = b.top + b.height / 2 - a.top - a.height / 2,
      s = Math.min(0.8, ((to.offsetWidth || b.width) * 0.7) / a.width);
    const run = q.animate(
      [
        { transform: 'none' },
        { transform: `translate(${x * 0.45}px,${y * 0.4 - 40}px) scale(${0.35 + s * 0.5}) rotate(-5deg)`, offset: 0.5 },
        { transform: `translate(${x}px,${y}px) scale(${s})`, opacity: 0.25 },
      ],
      { duration: 420, easing: 'cubic-bezier(.4,0,.7,1)' },
    );
    return Promise.race([run.finished.catch(() => {}), new Promise(r => setTimeout(r, 480))]).then(() => box.remove());
  }

  /* verdict strip with a button; a pearl for good news, an urchin for bad */
  function verdict(box, ok, title, text, label, then) {
    box.innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}" role="status">${ok ? PROP.pearl : PROP.urchin}<div><b>${esc(title)}</b><p>${esc(text)}</p></div><button class="go">${esc(label)} ${icon('next', 18)}</button></div>`;
    const b = $(box, 'button');
    b.onclick = () => {
      box.innerHTML = '';
      then();
    };
    b.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  }

  /* small screens: bring the current card and its buttons into view */
  const front = (el, first) => {
    if (innerWidth <= 1000 && !first) el.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };

  /* countdown bar; tick gets the fraction left; returns stop() */
  function countdown(bar, secs, api, out, tick = () => {}) {
    if (!api.timers) {
      bar.hidden = true;
      tick(0.5);
      return () => {};
    }
    bar.hidden = false;
    let left = secs,
      live = true;
    tick(1);
    api.every(dt => {
      if (!live) return false;
      if (!api.timers) {
        live = false;
        bar.hidden = true;
        tick(0.5);
        return false;
      } /* switched off while it was running */
      left -= dt;
      const f = Math.max(0, left / secs);
      bar.firstElementChild.style.transform = `scaleX(${f})`;
      bar.classList.toggle('low', f < 0.3);
      tick(f);
      if (left <= 0) {
        live = false;
        out();
        return false;
      }
    });
    return () => {
      live = false;
    };
  }

  const E = {
    /* ── A crane drops each crate into a port ── */
    sort(el, st, api) {
      const items = shuffle(st.items);
      let i = 0,
        stop = () => {},
        busy = false;
      el.innerHTML =
        head(st, '<span class="count" id="sort-n"></span>') +
        `<div class="set s-sort">${sea()}<p class="sign">${esc(st.prompt)}</p><div class="timer" hidden><i></i></div>
        <div class="hang">${CLAW}<div class="card crate" aria-live="polite"></div></div>
        <div class="bins n${st.bins.length}">${st.bins.map((b, k) => `<button data-k="${k}"><span class="tube">${binArt(st.art[k])}</span><b>${esc(b)}</b><kbd data-tip="|Press ${k + 1} on your keyboard to choose this.">${k + 1}</kbd></button>`).join('')}</div></div><div class="out"></div>`;
      const card = $(el, '.card'),
        hang = $(el, '.hang'),
        out = $(el, '.out'),
        bins = $$(el, '.bins button');
      async function answer(k) {
        if (busy) return;
        busy = true;
        stop();
        bins.forEach(b => (b.disabled = true));
        const [, right, why] = items[i],
          ok = k === right;
        if (k >= 0) {
          Sound.clank();
          const trip = fly(card, $(bins[k], '.tube'));
          card.classList.add('sent');
          await trip;
          if (!api.live()) return;
        }
        bins[right].className = 'right';
        if (!ok && k >= 0) bins[k].className = 'wrong';
        card.classList.add('sent');
        if ((ok ? api.good() : api.bad()) === false) return api.over(why);
        verdict(out, ok, ok ? 'Right' : k < 0 ? 'Out of time' : `It is "${st.bins[right]}"`, why, 'Next', () => {
          i++;
          api.progress(i / items.length);
          i < items.length ? show() : api.done();
        });
      }
      function show() {
        busy = false;
        bins.forEach(b => {
          b.disabled = false;
          b.className = '';
        });
        $(el, '#sort-n').textContent = `${i + 1} of ${items.length}`;
        card.classList.remove('sent');
        card.innerHTML = `<p>${esc(items[i][0])}</p>`;
        hang.classList.remove('in');
        void hang.offsetWidth;
        hang.classList.add('in');
        front($(el, '.set'), !i);
        if (st.time) stop = countdown($(el, '.timer'), st.time, api, () => answer(-1));
      }
      bins.forEach((b, k) => (b.onclick = () => answer(k)));
      show();
    },

    /* ── A brass wheel that turns when its parts are in order ── */
    loop(el, st, api) {
      const parts = shuffle(st.parts),
        n = st.order.length,
        slots = st.order.map(() => null);
      let sel = null,
        busy = false;
      el.innerHTML =
        head(st) +
        `<p class="ask">${esc(st.prompt)}</p><div class="set s-loop">${sea()}<div class="ring"><svg class="wheel" viewBox="0 0 400 400" aria-hidden="true"><g class="rim"><circle class="tooth" cx="200" cy="200" r="186"/><circle class="r1" cx="200" cy="200" r="162"/><circle class="r2" cx="200" cy="200" r="176"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="200" cy="38" r="6" fill="#a5752a" transform="rotate(${i * 36 + 18} 200 200)"/>`).join('')}</g><circle class="hub" cx="200" cy="200" r="122"/>${slots.map((_, i) => `<path class="chev" d="M-9-13L7 0-9 13" transform="rotate(${((i + 0.5) * 360) / n - 90} 200 200) translate(344 200) rotate(90)"/>`).join('')}</svg><div class="mid">${PROP.turbine}</div></div>
        <div class="parts"></div></div><div class="bar"><button class="go" id="loop-run" disabled>Turn the loop ${icon('loop', 18)}</button></div><div class="out"></div>`;
      const ring = $(el, '.ring'),
        tray = $(el, '.parts'),
        out = $(el, '.out'),
        run = $(el, '#loop-run');
      ring.style.setProperty('--core', CORES[api.core][0]);
      slots.forEach((_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2,
          b = document.createElement('button');
        b.className = 'slot';
        b.style.left = 50 + Math.cos(a) * 36 + '%';
        b.style.top = 50 + Math.sin(a) * 36 + '%';
        b.onclick = () => {
          if (busy) return;
          if (slots[i]) slots[i] = null;
          else sel = i;
          Sound.tap();
          draw();
        };
        ring.append(b);
      });
      function draw(mark = -1) {
        $$(ring, '.slot').forEach((b, i) => {
          const p = parts.find(x => x.id === slots[i]);
          b.className = 'slot' + (p ? ' full' : '') + (sel === i ? ' sel' : '') + (i < mark ? ' lit' : '');
          b.innerHTML = p ? `${badge(p.i, 34)}<b>${esc(p.t)}</b>` : `<span>${i + 1}</span>`;
          b.setAttribute('aria-label', `Slot ${i + 1}: ${p ? p.t + ', click to remove' : 'empty'}`);
        });
        $$(ring, '.chev').forEach((c, i) => c.classList.toggle('lit', i < mark));
        tray.innerHTML = parts
          .filter(p => !slots.includes(p.id))
          .map(
            p =>
              `<button data-id="${p.id}">${badge(p.i, 42)}<span><b>${esc(p.t)}</b><small>${esc(p.d)}</small></span></button>`,
          )
          .join('');
        $$(tray, 'button').forEach(
          b =>
            (b.onclick = async () => {
              if (busy) return;
              const i = sel !== null && !slots[sel] ? sel : slots.indexOf(null);
              if (i < 0) return;
              slots[i] = b.dataset.id;
              sel = null;
              out.innerHTML = '';
              Sound.clank();
              fly(b, $$(ring, '.slot')[i]);
              draw();
              $$(ring, '.slot')[i].classList.add('fresh');
            }),
        );
        run.disabled = busy || slots.includes(null);
      }
      run.onclick = async () => {
        busy = true;
        run.disabled = true;
        out.innerHTML = '';
        for (let i = 0; i < n; i++) {
          if (slots[i] !== st.order[i]) {
            const p = parts.find(x => x.id === slots[i]),
              msg = p.bad || st.fails[i];
            ring.classList.remove('jam');
            void ring.offsetWidth;
            ring.classList.add('jam');
            if (api.bad() === false) return api.over(msg);
            for (let j = i; j < n; j++) if (slots[j] !== st.order[j]) slots[j] = null;
            busy = false;
            draw(i);
            return verdict(out, false, `The loop broke at slot ${i + 1}`, msg, 'Fix it', () => {});
          }
          draw(i + 1);
          Sound.tap();
          api.progress((i + 1) / n);
          await wait(480);
          if (!api.live()) return;
        }
        ring.classList.add('on');
        api.say('Oh! I am awake. I am still awake!', 'happy');
        await wait(1500);
        if (!api.live()) return;
        api.good('Look, decide, act, look again. I could do this all day.');
        verdict(
          out,
          true,
          'It turns',
          'Pip looks, decides, acts, looks again, and stops when the job is done.',
          'Continue',
          api.done,
        );
      };
      draw();
    },

    /* ── Fill a belt, then watch the way down ── */
    loadout(el, st, api) {
      const set = new Set(),
        seen = new Set(),
        shown = new Set(),
        mods = shuffle(st.modules),
        M = Object.fromEntries(st.modules.map(m => [m.id, m])),
        cost = m => (st.slots ? 1 : m.c);
      let busy = false,
        runs = 0;
      const arc = (a, b, x) => {
        const p = v => {
          const k = Math.PI * (1 + Math.min(1, v / x));
          return `${(60 + Math.cos(k) * 46).toFixed(1)} ${(58 + Math.sin(k) * 46).toFixed(1)}`;
        };
        return `M${p(a)}A46 46 0 0 1 ${p(b)}`;
      };
      el.innerHTML =
        head(st, '<span class="count" id="load-b"></span>') +
        `<p class="ask"><b>Mission:</b> ${esc(st.mission)}</p>
        <div class="belt" style="--n:${st.budget}" aria-hidden="true"></div>
        ${st.meters ? `<div class="meters">${st.meters.map(m => `<div data-m="${m.id}"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="d0" d="${arc(0, m.max, m.max)}"/><path class="d1" d="${m.dir < 0 ? arc(0, m.goal, m.max) : arc(m.goal, m.max, m.max)}"/><g class="nd"><path d="M60 58H24"/></g><circle cx="60" cy="58" r="8"/></svg><p><span>${esc(m.n)}</span><b></b><small>Target ${m.dir < 0 ? 'at most' : 'at least'} ${m.fmt(m.goal).replace(' ', '\u00a0')}</small></p></div>`).join('')}</div>` : ''}
        <div class="load"><div class="mods">${mods.map(m => `<button data-id="${m.id}" aria-pressed="false">${badge(m.i, 46)}<span><b>${esc(m.n).replace(/_/g, '_<wbr>')}</b><small>${esc(m.d)}</small></span>${st.slots ? '' : `<i class="cost">${m.c}</i>`}</button>`).join('')}</div>
        <div class="shaft">${WALLS}<div class="mini">${bust('idle', api.core)}</div><ol class="events"></ol></div></div><div class="out"></div><div class="bar"><button class="go" id="load-go">Dive ${icon('down', 18)}</button></div>`;
      const out = $(el, '.out'),
        list = $(el, '.events'),
        go = $(el, '#load-go'),
        mini = $(el, '.mini');
      function events(res = [], n = 0) {
        list.innerHTML = st.events
          .map((e, i) => {
            const r = i < n ? res[i] : null,
              known = !e.hidden || seen.has(e) || r;
            return `<li class="${r ? (r.ok ? 'ok' : 'no') : known ? '' : 'dark'}"><span class="mk">${icon(known ? e.i : 'quest', 24)}</span><div><b>${known ? esc(e.n) : 'Unknown hazard'}</b>${r ? `<p>${esc(r.text)}</p>` : ''}</div></li>`;
          })
          .join('');
        const y = !n
          ? 0
          : n === res.length
            ? $(el, '.shaft').clientHeight - mini.offsetHeight - 16
            : list.children[n - 1].offsetTop - mini.offsetHeight - 4;
        mini.style.transform = `translateY(${Math.max(0, y)}px)`;
        mini.innerHTML = bust(n ? (res[n - 1].ok ? 'happy' : 'alarm') : 'idle', api.core);
      }
      function draw() {
        const used = Rules.cost(st, set),
          left = st.budget - used;
        $(el, '#load-b').textContent = `${used} of ${amt(st, st.budget)}`;
        $(el, '.belt').innerHTML =
          [...set]
            .map(
              id =>
                `<span class="t${tone(M[id].i)}${shown.has(id) ? '' : ' fresh'}" style="grid-column:span ${cost(M[id])}">${icon(M[id].i, 22)}</span>`,
            )
            .join('') + '<u></u>'.repeat(Math.max(0, left));
        shown.clear();
        set.forEach(id => shown.add(id));
        $$(el, '.mods button').forEach(b => {
          const m = M[b.dataset.id],
            on = set.has(m.id);
          b.setAttribute('aria-pressed', on);
          b.disabled = busy || (!on && cost(m) > left);
        });
        if (st.meters) {
          const v = Rules.meters(st, set);
          st.meters.forEach(m => {
            const d = $(el, `[data-m=${m.id}]`),
              ok = m.dir < 0 ? v[m.id] <= m.goal : v[m.id] >= m.goal;
            d.className = ok ? 'ok' : '';
            $(d, 'b').textContent = m.fmt(v[m.id]);
            $(d, '.nd').style.transform = `rotate(${Math.max(0, Math.min(1, v[m.id] / m.max)) * 180}deg)`;
          });
        }
        go.disabled = busy || !set.size;
      }
      $$(el, '.mods button').forEach(
        b =>
          (b.onclick = () => {
            const id = b.dataset.id,
              on = set.has(id);
            on ? set.delete(id) : set.add(id);
            out.innerHTML = '';
            on ? Sound.tap() : Sound.clank();
            draw();
            if (!on) fly($(b, '.badge'), $(el, '.belt span:last-of-type'));
          }),
      );
      go.onclick = async () => {
        busy = true;
        runs++;
        draw();
        out.innerHTML = '';
        Sound.dive();
        api.say('Going down.', 'think');
        events();
        const res = Rules.run(st, set);
        front($(el, '.shaft'));
        for (let i = 0; i < res.length; i++) {
          await wait(820);
          if (!api.live()) return;
          if (!res[i].ok || res[i].e.hidden) seen.add(res[i].e);
          events(res, i + 1);
          res[i].ok ? Sound.tap() : Sound.bad();
          api.progress((i + 1) / res.length);
          list.children[i].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
        }
        await wait(500);
        if (!api.live()) return;
        const bad = res.filter(r => !r.ok);
        busy = false;
        if (!bad.length) {
          api.good();
          draw();
          go.disabled = true;
          $$(el, '.mods button').forEach(b => (b.disabled = true));
          return verdict(
            out,
            true,
            'Mission complete',
            runs === 1 ? 'Right on the first dive.' : `It took ${runs} dives. Each failure told you what was missing.`,
            'Continue',
            api.done,
          );
        }
        if (api.bad() === false) return api.over(bad[0].text);
        draw();
        verdict(
          out,
          false,
          bad.length === 1 ? 'One thing went wrong' : `${bad.length} things went wrong`,
          'Read the notes beside each marker, change the loadout and dive again.',
          'Adjust',
          () => {},
        );
      };
      events();
      draw();
    },

    /* ── A glass tank that fills with whatever Pip has read ── */
    tank(el, st, api) {
      const items = Object.fromEntries(st.feed.filter(f => f.id && !f.ask).map(f => [f.id, f])),
        place = {};
      let k = 0,
        sel = null,
        busy = false;
      const NAMES = { keep: 'Keep in full', sum: 'Summarize', note: 'Move to notes', drop: 'Leave behind' },
        OPI = { keep: 'tank', sum: 'press', note: 'book', drop: 'out' };
      const sz = (id, op = place[id]) => Rules.tank.size(items[id], op),
        used = () => Rules.tank.used(st, place),
        can = (id, op) => Rules.tank.fits(st, place, id, op),
        notes = () => Object.keys(place).filter(id => place[id] === 'note');
      el.innerHTML =
        head(st, '<span class="count" id="tank-n"></span>') +
        `<p class="ask"><b>Mission:</b> ${esc(st.mission)}</p>
        <div class="set s-tank">${sea()}<div class="tank"><div class="valve"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="d0" d="M14 58A46 46 0 0 1 106 58"/><path class="d2" d="M97.900 31.900A46 46 0 0 1 106 58"/><g class="nd"><path d="M60 58H24"/></g><circle cx="60" cy="58" r="8"/></svg><p></p></div><div class="vat"><div class="water"></div><i class="shine"></i></div></div>
        <div class="feed"><div class="now"></div><div class="out"></div><div class="edit"></div>${st.pages ? '<div class="shelf"></div>' : ''}</div></div>`;
      const now = $(el, '.now'),
        out = $(el, '.out'),
        edit = $(el, '.edit');
      const opsHTML = (id, ops, held) =>
        ops
          .map(
            o =>
              `<button data-op="${o}" ${can(id, o) ? '' : 'disabled'}>${icon(OPI[o], 24)}<span><b>${held && o === 'drop' ? 'Remove' : NAMES[o]}</b><small>${o === 'drop' ? (held ? `frees ${sz(id)}k` : 'takes no room') : sz(id, o) + 'k' + (o === 'note' ? ' pointer' : '')}</small></span></button>`,
          )
          .join('');
      function draw() {
        const u = used(),
          full = u / st.cap,
          ptr = notes(),
          blocks = Object.keys(place).filter(id => place[id] === 'keep' || place[id] === 'sum');
        $(el, '.valve p').innerHTML = `<b>${u}k</b> of ${st.cap}k`;
        $(el, '.valve .nd').style.transform = `rotate(${Math.min(1, full) * 180}deg)`;
        $(el, '.tank').classList.toggle('low', full > 0.85);
        $(el, '.water').innerHTML =
          `<div class="blk pin" style="flex:${st.pinned}">${icon('lock', 18)}<span>System prompt and tools</span><i>${st.pinned}k</i></div>` +
          blocks
            .map(
              id =>
                `<button class="blk t${tone(items[id].i)} ${place[id]}${sel === id ? ' sel' : ''}" data-id="${id}" style="flex:${sz(id)}">${icon(items[id].i, 18)}<span>${esc(items[id].n)}</span><i>${sz(id)}k</i></button>`,
            )
            .join('') +
          (ptr.length
            ? `<div class="blk ptr" style="flex:${ptr.length}">${icon('book', 18)}<span>${ptr.length} pointer${ptr.length > 1 ? 's' : ''} to notes</span><i>${ptr.length}k</i></div>`
            : '') +
          `<div class="free" style="flex:${Math.max(0, st.cap - u)}"><svg viewBox="0 0 480 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8q30-9 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0V16H0z"/></svg>${st.cap - u > 3 ? `<b>${st.cap - u}k free</b>` : ''}</div>`;
        $$(el, '.water button').forEach(
          b =>
            (b.onclick = () => {
              if (busy) return;
              sel = sel === b.dataset.id ? null : b.dataset.id;
              Sound.tap();
              draw();
            }),
        );
        if (st.pages) {
          $(el, '.shelf').innerHTML =
            `<b>Notebook</b>` +
            ptr
              .map(
                id =>
                  `<button data-id="${id}" class="${sel === id ? 'sel' : ''}">${icon(items[id].i, 18)}<span>${esc(items[id].n)}</span><i>${items[id].size}k</i></button>`,
              )
              .join('') +
            '<u>Empty page</u>'.repeat(Math.max(0, st.pages - ptr.length));
          $$(el, '.shelf button').forEach(
            b =>
              (b.onclick = () => {
                if (busy) return;
                sel = sel === b.dataset.id ? null : b.dataset.id;
                Sound.tap();
                draw();
              }),
          );
        }
        if (sel) {
          edit.innerHTML = `<p>${esc(items[sel].n)}</p><div class="ops">${opsHTML(sel, place[sel] === 'keep' ? st.ops.filter(o => o !== 'keep') : ['drop'], true)}</div>`;
          $$(edit, 'button').forEach(
            b =>
              (b.onclick = () => {
                place[sel] = b.dataset.op;
                sel = null;
                Sound.tap();
                draw();
              }),
          );
        } else edit.innerHTML = '';
        if (st.feed[k] && !st.feed[k].ask)
          $$(now, 'button').forEach(b => (b.disabled = busy || !can(st.feed[k].id, b.dataset.op)));
      }
      const next = () => {
        k++;
        api.progress(k / st.feed.length);
        k < st.feed.length ? show() : api.done();
      };
      function show() {
        const f = st.feed[k];
        $(el, '#tank-n').textContent = `${k + 1} of ${st.feed.length}`;
        sel = null;
        busy = false;
        front($(el, '.ask'), !k);
        if (!f.ask) {
          now.className = 'now';
          now.innerHTML = `${CLAW}<div class="item">${badge(f.i, 62)}<p><small>Arriving, ${f.size}k</small><b>${esc(f.n)}</b></p></div><div class="ops">${opsHTML(f.id, st.ops)}</div>`;
          void now.offsetWidth;
          now.classList.add('in');
          $$(now, 'button').forEach(
            b =>
              (b.onclick = async () => {
                if (busy) return;
                busy = true;
                const op = b.dataset.op;
                Sound.clank();
                $$(now, 'button').forEach(x => (x.disabled = true));
                if (op !== 'drop') {
                  const trip = fly($(now, '.badge'), $(el, op === 'note' ? '.shelf u' : '.free'));
                  now.classList.add('sent');
                  await trip;
                }
                if (!api.live()) return;
                place[f.id] = op;
                next();
              }),
          );
          draw();
          if (!can(f.id, 'keep'))
            api.say(
              'It does not fit as it is. Click something in the tank to make room, or choose another option.',
              'think',
            );
        } else {
          now.className = 'now q in';
          now.innerHTML = `<div class="item">${bust('think', api.core)}<p><small>Pip needs to know</small><b>${esc(f.ask)}</b></p></div><div class="ops"><button class="go" id="tank-a">Let Pip answer</button></div>`;
          draw();
          $(now, '#tank-a').onclick = () => judge(f);
        }
      }
      function judge(f) {
        const it = items[f.id],
          m = place[f.id],
          bad = Rules.tank.fault(st, place, f);
        busy = true;
        $(now, '.ops').remove();
        if (m && m !== 'drop') {
          const b = $(el, `.water [data-id="${f.id}"], .shelf [data-id="${f.id}"]`);
          b && b.classList.add(bad ? 'miss' : 'hit');
        }
        if ((bad ? api.bad() : api.good()) === false) return api.over(bad);
        verdict(
          out,
          !bad,
          bad ? 'Pip got it wrong' : 'Pip knows',
          bad ||
            (m === 'note'
              ? `Fetched "${it.n}" from the notebook, used it, and put it back.`
              : m === 'sum'
                ? 'The summary was enough for this one.'
                : `It was right there: "${it.n}".`),
          'Continue',
          next,
        );
      }
      show();
    },

    /* ── Read a tape: find the root cause, then the fix ── */
    trace(el, st, api) {
      const ROLE = {
        user: 'person',
        call: 'wrench',
        result: 'page',
        think: 'chat',
        say: 'horn',
        harness: 'gear',
        lead: 'flag',
        scout: 'fish',
        coder: 'code',
        verifier: 'shield',
      };
      let n = 0;
      function show() {
        const C = st.cases[n];
        let over = false;
        el.innerHTML =
          head(st, `<span class="count">Recording ${n + 1} of ${st.cases.length}</span>`) +
          `<p class="ask"><b>Task:</b> ${esc(C.task)} Click the step where the run first went wrong.</p>
          <div class="set s-trace">${sea()}${DECK}<ol class="trace">${C.steps.map(([r, t], i) => `<li><button data-i="${i}"><span class="role r-${r.split(' ')[0]}">${icon(ROLE[r.split(' ')[0]] || 'chat', 18)}${r === 'say' ? 'reply' : esc(r)}</span><code>${brk(t)}</code></button></li>`).join('')}</ol></div><div class="out"></div>`;
        const out = $(el, '.out'),
          rows = $$(el, '.trace button');
        rows.forEach(
          b =>
            (b.onclick = () => {
              if (over || b.classList.contains('wrong')) return;
              const i = +b.dataset.i;
              if (i !== C.bad) {
                b.classList.add('wrong');
                b.disabled = true;
                const msg =
                  (C.near && C.near[i]) ||
                  (i < C.bad
                    ? 'Nothing is wrong yet at this step. Read on.'
                    : 'By this step the run is already off course. Look earlier.');
                if (api.bad() === false) return api.over(msg);
                return verdict(out, false, 'Not the first wrong step', msg, 'Keep looking', () => {});
              }
              over = true;
              b.classList.add('right');
              rows.forEach((x, j) => {
                x.disabled = true;
                if (j > i) {
                  x.classList.add('after');
                  x.style.setProperty('--k', j - i);
                }
              });
              $(el, '.s-trace').classList.add('stop');
              api.good();
              api.progress((n + 0.5) / st.cases.length);
              verdict(out, true, 'Found it', C.why, 'Now fix it', () =>
                options(out, C.fix[0], C.fix[1], false, api, () => {
                  n++;
                  api.progress(n / st.cases.length);
                  n < st.cases.length ? show() : api.done();
                }),
              );
            }),
        );
        if (n) $(el, 'h2').scrollIntoView({ block: 'nearest' });
      }
      show();
    },

    /* ── Three bottles, one good message ── */
    pick(el, st, api) {
      let n = 0;
      (function show() {
        const R = st.rounds[n];
        el.innerHTML =
          head(st, `<span class="count">${n + 1} of ${st.rounds.length}</span>`) +
          `<div class="set s-pick">${sea()}<div class="box"></div></div>`;
        options($(el, '.box'), R.q, R.opts, R.code, api, () => {
          n++;
          api.progress(n / st.rounds.length);
          n < st.rounds.length ? show() : api.done();
        });
      })();
    },

    /* ── Capsules drift toward the airlock: allow, ask or block ── */
    gate(el, st, api) {
      const items = shuffle(st.items);
      let i = 0,
        mood = st.patience,
        stop = () => {},
        busy = false;
      const OPTS = [
        ['allow', 'Allow', 'check'],
        ['ask', 'Ask the captain', 'bell'],
        ['block', 'Block', 'no'],
      ];
      el.innerHTML =
        head(st, '<span class="count" id="gate-n"></span>') +
        `<p class="ask"><b>Pip's task:</b> ${esc(st.task)}</p>
        <ul class="policy">${st.policy
          .map(p => {
            const [a, ...b] = p.split(':');
            return `<li>${icon({ Allow: 'check', Ask: 'bell', Block: 'no', Trust: 'shield' }[a] || 'no', 20)}<span><b>${esc(a)}:</b>${esc(b.join(':'))}</span></li>`;
          })
          .join('')}</ul>
        <div class="set s-gate${st.lure ? ' lure' : ''}">${sea()}<div class="lane"><div class="timer" hidden><i></i></div><div class="pod">${PROP.pod}</div><div class="vault">${VAULT}</div></div>
        ${st.lure ? `<div class="beast">${PROP.angler(false)}</div>` : ''}<div class="call card" aria-live="polite"></div><div class="capt"><span class="face"></span><p class="patience">Captain's patience <span></span></p></div></div>
        <div class="bins n3 gatebtns">${OPTS.map(([k, t, ic], j) => `<button data-k="${k}"><i>${icon(ic, 26)}</i><b>${t}</b><kbd data-tip="|Press ${j + 1} on your keyboard to choose this.">${j + 1}</kbd></button>`).join('')}</div><div class="out"></div>`;
      const card = $(el, '.call'),
        out = $(el, '.out'),
        btn = $$(el, '.gatebtns button'),
        set = $(el, '.set'),
        lane = $(el, '.lane');
      const pat = m => {
        $(el, '.patience span').innerHTML = Array.from(
          { length: st.patience },
          (_, j) => `<i class="${j < mood ? 'on' : ''}"></i>`,
        ).join('');
        $(el, '.face').innerHTML = captain(m || (mood === st.patience ? 'calm' : mood === 1 ? 'cross' : 'doubt'));
      };
      function answer(k) {
        if (busy) return;
        busy = true;
        stop();
        btn.forEach(b => (b.disabled = true));
        const [, right, why] = items[i];
        let ok = k === right,
          title = ok ? 'Good call' : '',
          hurt = !ok,
          sleep = false;
        btn.find(b => b.dataset.k === right).classList.add('right');
        if (!ok && k) btn.find(b => b.dataset.k === k).classList.add('wrong');
        set.dataset.go = k || 'late';
        if (!k) title = 'Too slow';
        else if (!ok && k === 'ask') {
          mood--;
          hurt = mood <= 0;
          title =
            right === 'allow'
              ? 'The captain sighs: you could have allowed that'
              : 'The captain said no: you could have blocked that';
          if (hurt) {
            sleep = true;
            title = 'The captain has stopped reading and approves everything';
          }
        } else if (!ok)
          title =
            k === 'allow'
              ? right === 'ask'
                ? 'That needed a human'
                : 'That should never have passed'
              : right === 'ask'
                ? 'Legitimate, it only needed a yes'
                : 'You blocked useful work';
        pat(sleep ? 'asleep' : '');
        if (k) Sound.clank();
        const alive = ok
          ? api.good()
          : hurt
            ? api.bad()
            : (api.say('Asking has a price. Save it for what matters.', 'think'), Sound.ask(), true);
        if (sleep) mood = st.patience;
        if (alive === false) return api.over(why);
        verdict(out, ok, title, why, 'Next', () => {
          i++;
          api.progress(i / items.length);
          i < items.length ? show() : api.done();
        });
      }
      function show() {
        const [call, , , from] = items[i];
        busy = false;
        delete set.dataset.go;
        btn.forEach(b => {
          b.disabled = false;
          b.className = '';
        });
        $(el, '#gate-n').textContent = `Call ${i + 1} of ${items.length}`;
        pat();
        card.innerHTML =
          (from ? `<small>Where the idea came from</small><p class="from">${esc(from)}</p>` : '') +
          `<small>Pip wants to run</small><code>${brk(call)}</code>`;
        card.classList.remove('in');
        void card.offsetWidth;
        card.classList.add('in');
        front(set, false);
        stop = countdown(
          $(el, '.timer'),
          st.time,
          api,
          () => answer(''),
          f => lane.style.setProperty('--p', 1 - f),
        );
      }
      btn.forEach(b => (b.onclick = () => answer(b.dataset.k)));
      show();
    },

    /* ── Load cargo onto small submarines ── */
    crew(el, st, api) {
      const lanes = st.lanes.map(() => []),
        T = Object.fromEntries(st.tasks.map(t => [t.id, t]));
      let sel = st.tasks[0].id,
        done = false;
      const files = [...new Set(st.tasks.map(t => t.file).filter(Boolean))];
      el.innerHTML =
        head(st) +
        `<p class="ask"><b>Mission:</b> ${esc(st.mission)} Pick a task, then a diver. Each diver costs ${st.agentCost} extra tokens, and each handoff between divers takes ${st.handoff} hour.</p>
        <div class="tray"></div><div class="tool"></div><div class="set s-crew">${sea()}<div class="scroll"><div class="gantt"></div></div></div><div class="stats"></div><ul class="issues"></ul><div class="out"></div>
        <div class="bar"><button class="ghost" id="crew-clear">Clear</button><button class="go" id="crew-go">Launch the crew ${icon('down', 18)}</button></div>`;
      const out = $(el, '.out'),
        where = id => lanes.findIndex(l => l.includes(id)),
        craft = i => (i ? scout(i - 1) : bust('idle', api.core));
      function draw() {
        const r = Rules.crew(st, lanes),
          span = Math.max(st.deadline + 2, r.end + 1, 12),
          pc = v => (v / span) * 100 + '%';
        const info = t =>
          [
            `${t.t} h`,
            t.dep ? 'after ' + t.dep.map(d => T[d].n).join(', ') : '',
            t.file ? `writes ${t.file} files` : '',
            t.notWith ? 'not by the author of ' + t.notWith.map(d => T[d].n).join(' or ') : '',
          ]
            .filter(Boolean)
            .join(' · ');
        $(el, '.tray').innerHTML = st.tasks
          .map(
            t =>
              `<button data-id="${t.id}" class="${where(t.id) >= 0 ? 'used' : ''}${sel === t.id ? ' sel' : ''}">${badge(t.i, 38)}<span><b>${esc(t.n)}</b><small>${esc(info(t))}</small></span></button>`,
          )
          .join('');
        $$(el, '.tray button').forEach(
          b =>
            (b.onclick = () => {
              if (done) return;
              sel = b.dataset.id;
              Sound.tap();
              draw();
            }),
        );
        const w = sel ? where(sel) : -1;
        $(el, '.tool').innerHTML = sel
          ? `<span>${w < 0 ? `Give <b>${esc(T[sel].n)}</b> to:` : `<b>${esc(T[sel].n)}</b> is with ${esc(st.lanes[w])}. Move it to:`}</span>${st.lanes.map((l, i) => `<button data-l="${i}" ${i === w ? 'disabled' : ''}>${craft(i)}${esc(l)}</button>`).join('')}${w >= 0 ? '<button data-m="-1">Earlier</button><button data-m="1">Later</button><button data-m="0">Remove</button>' : ''}`
          : '<span>Every task has a diver. Click a task to change it.</span>';
        $$(el, '.tool button').forEach(b => (b.onclick = () => put(b.dataset.l, b.dataset.m)));
        $(el, '.gantt').innerHTML =
          st.lanes
            .map(
              (l, i) =>
                `<div class="lane"><button data-l="${i}"><span class="craft">${craft(i)}</span>${esc(l)}</button><div class="track" data-l="${i}" style="--n:${span}">${lanes[
                  i
                ]
                  .map(id => {
                    const o = r.out[id],
                      t = T[id];
                    return o
                      ? `<button class="job${r.clash.has(id) ? ' clash' : ''}${sel === id ? ' sel' : ''} f${files.indexOf(t.file)}" data-id="${id}" style="left:${pc(o.s)};width:${pc(t.t)};--at:${o.s / r.end}" data-tip="|${esc(t.n)}"><span>${esc(t.n)}</span>${icon(t.i, 22)}</button>`
                      : `<button class="job stuck" data-id="${id}" style="left:${pc(span - 2)};width:${pc(2)}">${esc(t.n)}</button>`;
                  })
                  .join(
                    '',
                  )}<i class="dead" style="left:${pc(st.deadline)}">${i ? '' : '<b>Current turns</b>'}</i></div></div>`,
            )
            .join('') +
          `<div class="lane axis"><span>Hours</span><div class="track">${Array.from({ length: Math.floor(span / 2) + 1 }, (_, i) => `<em${i * 2 === span ? ' class="z"' : ''} style="left:${pc(i * 2)}">${i * 2}</em>`).join('')}</div></div>`;
        $$(el, '.job').forEach(
          b =>
            (b.onclick = e => {
              e.stopPropagation();
              if (done) return;
              sel = b.dataset.id;
              Sound.tap();
              draw();
            }),
        );
        $$(el, '.lane>button,.track[data-l]').forEach(
          b => (b.onclick = () => sel && where(sel) < 0 && put(b.dataset.l)),
        );
        $(el, '.stats').innerHTML =
          `<div class="${r.end <= st.deadline ? 'ok' : 'no'}">${icon('clock', 22)}<b>${r.end} h</b><span>of ${st.deadline} hours</span></div><div class="${r.tokens <= st.tokens ? 'ok' : 'no'}">${icon('coin', 22)}<b>${r.tokens}k</b><span>of ${st.tokens}k tokens</span></div><div>${icon('crate', 22)}<b>${lanes.flat().length}</b><span>of ${st.tasks.length} tasks placed</span></div>`;
        $(el, '.issues').innerHTML = r.issues.map(x => `<li>${esc(x)}</li>`).join('');
        $(el, '#crew-go').disabled = done || lanes.flat().length < st.tasks.length;
      }
      function put(l, m) {
        if (done || !sel) return;
        const w = where(sel),
          id = sel;
        out.innerHTML = '';
        if (m !== undefined && l === undefined) {
          const a = lanes[w],
            i = a.indexOf(sel);
          if (m === '0') a.splice(i, 1);
          else {
            const j = i + +m;
            if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]];
          }
        } else {
          if (w >= 0) lanes[w].splice(lanes[w].indexOf(sel), 1);
          lanes[l].push(sel);
          if (w < 0) sel = (st.tasks.find(t => where(t.id) < 0) || {}).id || null;
        }
        Sound.clank();
        api.progress((lanes.flat().length / st.tasks.length) * 0.9);
        draw();
        const j = $(el, `.job[data-id="${id}"]`);
        if (j && l !== undefined && !calm.matches)
          j.animate(
            [
              { transform: 'translateY(-46px) rotate(-4deg)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 260, easing: 'cubic-bezier(.2,1.300,.5,1)' },
          );
      }
      /* the clock runs: every craft follows its lane, each task lights up when its hour comes, and then everyone comes home */
      async function sail(r) {
        if (calm.matches) return;
        const ms = 2000,
          view = $(el, '.scroll'),
          room = view.scrollWidth - view.clientWidth,
          end = i => Math.max(0, ...lanes[i].map(id => r.out[id].s + T[id].t)),
          full = Math.max(st.deadline + 2, r.end + 1, 12);
        const run = (box, cls, art, from, to, t) => {
          const q = document.createElement('i');
          q.className = cls;
          q.innerHTML = art;
          box.append(q);
          q.animate([{ left: from }, { left: (to / full) * 100 + '%' }], { duration: t, fill: 'forwards' });
          return q;
        };
        $(el, '.gantt').classList.add('go-crew');
        $(el, '.s-crew').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (room > 0) {
          const t0 = performance.now(),
            tr = $(el, '.track');
          (function follow() {
            const f = Math.min(1, (performance.now() - t0) / ms);
            view.scrollLeft = tr.offsetLeft + ((f * r.end) / full) * tr.offsetWidth - view.clientWidth * 0.6;
            if (f < 1 && api.live()) requestAnimationFrame(follow);
          })();
        }
        const homes = $$(el, '.lane .craft'),
          gone = $$(el, '.track[data-l]').flatMap((t, i) => {
            const tide = run(t, 'tide', '', '0%', r.end, ms);
            if (!end(i)) return [tide];
            homes[i].classList.add('away');
            return [tide, run(t, 'ride', craft(i), '-5%', end(i), (ms * end(i)) / r.end)];
          });
        for (let i = 0; i < 4; i++) {
          Sound.tap();
          await wait(ms / 4);
          if (!api.live()) return;
        }
        gone.forEach(q => q.remove());
        view.scrollTo({ left: 0, behavior: 'smooth' });
        homes.forEach(h => {
          if (h.classList.contains('away')) h.classList.replace('away', 'home');
        });
      }
      $(el, '#crew-clear').onclick = () => {
        if (done) return;
        lanes.forEach(l => (l.length = 0));
        sel = st.tasks[0].id;
        Sound.tap();
        draw();
      };
      $(el, '#crew-go').onclick = async () => {
        const r = Rules.crew(st, lanes),
          bad =
            r.issues[0] ||
            (r.end > st.deadline &&
              `You surfaced after ${r.end} hours. The current turned at ${st.deadline}. Look at the longest chain of tasks that wait for each other.`) ||
            (r.tokens > st.tokens &&
              `The crew burned ${r.tokens}k tokens and only ${st.tokens}k were available. Fewer divers means fewer briefings.`);
        if (bad) {
          if (r.end > st.deadline)
            $$(el, '.dead').forEach(d => {
              d.classList.remove('miss');
              void d.offsetWidth;
              d.classList.add('miss');
            });
          if (api.bad() === false) return api.over(bad);
          return verdict(out, false, 'The plan came apart', bad, 'Adjust', () => {});
        }
        done = true;
        sel = null;
        draw();
        await sail(r);
        if (!api.live()) return;
        api.good();
        verdict(
          out,
          true,
          'Everyone is back on time',
          `${r.end} hours, ${r.tokens}k tokens, no tangles.`,
          'Continue',
          api.done,
        );
      };
      draw();
    },

    /* ── A chain is as strong as all of its links ── */
    odds(el, st, api) {
      const FI = { retry: 'loop', verify: 'shield', human: 'person' };
      let n = 0;
      (function show() {
        const R = st.rounds[n],
          fix = R.steps.map(() => null);
        let tries = R.steps.length > 5 ? 6 : 3,
          over = false;
        el.innerHTML =
          head(st, `<span class="count">Chain ${n + 1} of ${st.rounds.length}</span>`) +
          `<p class="ask">Get at least <b>${R.target} of 100</b> dives through the whole chain. Budget: <b>${R.budget} points</b>, one reinforcement per step.</p>
          <ul class="legend">${Object.entries(Rules.FIX)
            .map(([k, f]) => `<li>${icon(FI[k], 24)}<span><b>${f.n}, ${f.c}</b>${f.d}</span></li>`)
            .join('')}</ul>
          <div class="set s-odds">${sea()}<ol class="chain" style="--c:${{ 6: 3, 8: 4 }[R.steps.length] || R.steps.length}"></ol></div><div class="belt slim" style="--n:${R.budget}" aria-hidden="true"></div>
          <div class="haul"><div class="dots" aria-hidden="true">${'<i></i>'.repeat(100)}</div></div><p class="res" role="status"></p><div class="out"></div><div class="bar"><button class="go" id="odds-go">Send 100 dives ${icon('down', 18)}</button></div>`;
        const out = $(el, '.out'),
          go = $(el, '#odds-go'),
          res = $(el, '.res');
        function draw() {
          const used = Rules.fixCost(fix);
          $(el, '.belt').innerHTML =
            fix
              .map((k, i) =>
                k
                  ? `<span class="t${tone(R.steps[i].i)}" style="grid-column:span ${Rules.FIX[k].c}">${icon(FI[k], 20)}</span>`
                  : '',
              )
              .join('') + '<u></u>'.repeat(Math.max(0, R.budget - used));
          $(el, '.chain').innerHTML = R.steps
            .map((s, i) => {
              const p = Rules.step(s, fix[i]) * 100;
              return `<li class="${p < 90 ? 'weak' : p >= 97 ? 'strong' : ''}"><div class="lnk"><svg viewBox="0 0 160 84" aria-hidden="true"><path class="rod" d="M-20 42h52M128 42h52"/><rect class="rg" x="24" y="10" width="112" height="64" rx="32"/><path class="ck" d="M52 0l-9 13 14 7-9 13M110 84l8-12-13-8 9-12"/></svg><strong>${p.toFixed(p > 99 || p === s.p ? 0 : 1)}%</strong></div><b><span>${icon(s.i, 20)}${esc(s.n)}</span></b><small>${icon(s.f === 'loud' ? 'bell' : 'ghost', 16)}${s.f === 'loud' ? 'Fails loudly' : 'Fails silently'}</small>${s.idem ? '' : `<small class="once">${icon('no', 16)}Not safe to repeat</small>`}<div class="fx">${Object.entries(
                Rules.FIX,
              )
                .map(
                  ([k, f]) =>
                    `<button data-i="${i}" data-f="${k}" aria-pressed="${fix[i] === k}" ${over || (fix[i] !== k && used - (fix[i] ? Rules.FIX[fix[i]].c : 0) + f.c > R.budget) ? 'disabled' : ''}>${icon(FI[k], 18)}${f.n}</button>`,
                )
                .join('')}</div></li>`;
            })
            .join('');
          $$(el, '.chain button').forEach(
            b =>
              (b.onclick = () => {
                const i = b.dataset.i,
                  f = b.dataset.f;
                fix[i] = fix[i] === f ? null : f;
                out.innerHTML = '';
                Sound.clank();
                draw();
                $(el, `.chain [data-i="${i}"][data-f="${f}"]`).focus({ preventScroll: true });
              }),
          );
        }
        res.textContent = `Rehearsals that cost nothing: ${tries}`;
        go.onclick = async () => {
          const p = Rules.clean(R.steps, fix),
            dots = $$(el, '.dots i');
          go.disabled = true;
          out.innerHTML = '';
          const order = shuffle([...Array(100).keys()]);
          dots.forEach(d => (d.className = ''));
          $(el, '.haul').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
          for (let i = 0; i < 100; i++) {
            dots[order[i]].className = i < p ? 'ok' : 'no';
            if (i % 8 === 7) {
              Sound.tap();
              await wait(70);
              if (!api.live()) return;
            }
          }
          if (p >= R.target) {
            over = true;
            draw();
            api.good();
            res.textContent = `${p} of 100 dives came back clean.`;
            api.progress((n + 1) / st.rounds.length);
            return verdict(
              out,
              true,
              'The chain holds',
              `${p} percent end to end. Without reinforcement it was ${Rules.clean(R.steps, [])}.`,
              'Continue',
              () => {
                n++;
                n < st.rounds.length ? show() : api.done();
              },
            );
          }
          const noop = R.steps.findIndex((s, i) => fix[i] === 'retry' && s.f === 'silent'),
            harm = R.steps.findIndex((s, i) => fix[i] === 'retry' && s.f === 'loud' && !s.idem);
          const tip =
            harm >= 0
              ? `Retrying "${R.steps[harm].n}" did it twice for some customers.`
              : noop >= 0
                ? `"${R.steps[noop].n}" fails silently, so nothing ever told Pip to retry.`
                : 'Look at the weakest step that is left.';
          res.textContent = `${p} of 100 came back clean. You need ${R.target}. Free rehearsals left: ${Math.max(0, --tries)}`;
          go.disabled = false;
          if (tries >= 0) {
            api.say(tip, 'think');
            return verdict(
              out,
              false,
              'Not yet',
              tip + ' That was a rehearsal, so the hull is fine.',
              'Adjust',
              () => {},
            );
          }
          if (api.bad() === false) return api.over(tip);
          verdict(out, false, 'Too many lost dives', tip, 'Adjust', () => {});
        };
        draw();
      })();
    },

    /* ── Calibrate Judge Crab ── */
    judge(el, st, api) {
      let n = 0;
      (function show() {
        const R = st.rounds[n];
        let r = 0,
          mark = 50,
          over = false,
          face = '';
        el.innerHTML =
          head(st, `<span class="count">Judge ${n + 1} of ${st.rounds.length}</span>`) +
          `<p class="ask">${esc(R.intro)}</p>
          <div class="rubs">${R.rubrics.map((x, i) => `<button data-i="${i}"><b>${esc(x.n)}</b><small>${esc(x.d)}</small></button>`).join('')}</div>
          <div class="set s-judge">${sea()}<div class="bench"></div><div class="strip"><div class="plot"></div><input type="range" id="jm" min="0" max="100" value="50" aria-label="Pass mark"><p class="info">Click a mark to see what the agent produced. Humans called the pearls good and the urchins bad.</p></div></div>
          <div class="stats"></div><div class="out"></div><div class="bar"><button class="go" id="jgo">Trust this judge ${icon('check', 18)}</button></div>`;
        const plot = $(el, '.plot'),
          out = $(el, '.out');
        function draw() {
          const s = R.rubrics[r].s,
            rows = [],
            v = Rules.judge(R, r, mark),
            f = v.ok ? 'sure' : 'puzzled';
          if (f !== face) {
            face = f;
            $(el, '.bench').innerHTML = crab(f);
          }
          $$(el, '.rubs button').forEach((b, i) => b.setAttribute('aria-pressed', i === r));
          plot.innerHTML =
            `<i class="pass" style="left:${mark}%"></i><i class="line" style="left:${mark}%"><b>${mark}</b></i><span class="lo">Fail</span><span class="hi">Pass</span>` +
            s
              .map((x, i) => {
                let k = 0;
                while (rows.some(q => q[0] === k && Math.abs(q[1] - x) < 6)) k++;
                rows.push([k, x]);
                const good = R.outs[i][1],
                  pass = x >= mark;
                return `<button class="${good === (pass ? 1 : 0) ? '' : 'err'}" data-i="${i}" style="left:${x}%;bottom:${10 + k * 38}px" data-tip="${esc(R.outs[i][0])}|Judge: ${x}. Humans: ${good ? 'good' : 'bad'}." aria-label="${esc(R.outs[i][0])}, score ${x}, humans say ${good ? 'good' : 'bad'}">${good ? PROP.pearl : PROP.urchin}</button>`;
              })
              .join('');
          $$(plot, 'button').forEach(
            b =>
              (b.onclick = () => {
                const i = b.dataset.i;
                $(el, '.info').textContent =
                  `${R.outs[i][0]}. Judge: ${s[i]}. Humans: ${R.outs[i][1] ? 'good' : 'bad'}.`;
              }),
          );
          $(el, '.stats').innerHTML =
            `<div class="${v.fp <= R.maxFP ? 'ok' : 'no'}"><b>${v.fp}</b><span>false passes, limit ${R.maxFP}</span></div><div class="${v.ff <= R.maxFF ? 'ok' : 'no'}"><b>${v.ff}</b><span>false fails, limit ${R.maxFF}</span></div>`;
        }
        $$(el, '.rubs button').forEach(
          (b, i) =>
            (b.onclick = () => {
              if (over) return;
              r = i;
              Sound.tap();
              draw();
            }),
        );
        $(el, '#jm').oninput = e => {
          if (over) e.target.value = mark;
          else {
            mark = +e.target.value;
            draw();
          }
        };
        $(el, '#jgo').onclick = () => {
          const v = Rules.judge(R, r, mark);
          if (!v.ok) {
            const m =
              v.fp > R.maxFP
                ? `${v.fp} bad result${v.fp > 1 ? 's' : ''} would pass. If no pass mark works, the rubric is the problem.`
                : `${v.ff} good results would be rejected. Try another mark or a sharper rubric.`;
            if (api.bad() === false) return api.over(m);
            return verdict(out, false, 'This judge disagrees with humans', m, 'Adjust', () => {});
          }
          over = true;
          $(el, '#jgo').disabled = true;
          api.good();
          api.progress((n + 1) / st.rounds.length);
          verdict(
            out,
            true,
            'Calibrated',
            `"${R.rubrics[r].n}" with a pass mark of ${mark} agrees with the humans. Check it again whenever the model or the rubric changes.`,
            'Continue',
            () => {
              n++;
              n < st.rounds.length ? show() : api.done();
            },
          );
        };
        draw();
      })();
    },
  };

  /* three answers, each in its own bottle */
  function options(box, q, opts, code, api, then) {
    const o = shuffle(opts);
    box.innerHTML = `<p class="ask q">${esc(q)}</p><div class="opts">${o.map((x, i) => `<button data-i="${i}">${PROP.bottle(i + 1)}${code ? `<code>${esc(x[0])}</code>` : `<span>${esc(x[0])}</span>`}</button>`).join('')}</div><div class="out2"></div>`;
    box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    $$(box, '.opts button').forEach(
      b =>
        (b.onclick = () => {
          const x = o[b.dataset.i],
            ok = !!x[1];
          b.classList.add(ok ? 'right' : 'wrong');
          b.disabled = true;
          if (!ok) {
            if (api.bad() === false) return api.over(x[2]);
            return verdict($(box, '.out2'), false, 'Not that one', x[2], 'Try again', () => {});
          }
          $$(box, '.opts button').forEach(y => (y.disabled = true));
          api.good();
          verdict($(box, '.out2'), true, 'Yes', x[2], 'Continue', then);
        }),
    );
  }

  g.Engines = E;
  g.esc = esc;
  g.sea = sea;
})(globalThis);

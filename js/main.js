/* The game around the puzzles: map, dives, progress, hints and dialogs. The puzzles themselves are in engines.js. */
{
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)];
  const map = $('#map'),
    world = $('#world'),
    dive = $('#dive'),
    panel = $('#panel'),
    dlg = $('#dlg'),
    me = $('#me'),
    calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* mid = checkpoint of an unfinished dive: { id, stage, hits } */
  const KEY = 'deep-harness-v1',
    FRESH = { pearls: {}, core: 'mint', sound: true, timers: true, mid: null };
  let save = { ...FRESH };
  try {
    save = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    /* storage is blocked: play without saving */
  }
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      /* same */
    }
  };
  const LAST = LEVELS.at(-1);
  const total = () => LEVELS.reduce((a, l) => a + (save.pearls[l.id] || 0), 0);
  const cleared = id => (save.pearls[id] || 0) > 0;
  /* Pearls in a zone prove that the player got there. What they had reached stays open, and they keep their gear,
     even when an update adds a dive further up. */
  const reached = z => LEVELS.some(l => l.zone >= z && cleared(l.id));
  const passed = z => reached(z + 1) || LEVELS.every(l => l.zone !== z || cleared(l.id));
  const zoneOpen = z => !z || reached(z) || (passed(z - 1) && total() >= ZONES[z].need);
  const open = L => {
    const i = LEVELS.indexOf(L);
    return cleared(L.id) || (zoneOpen(L.zone) && (!i || cleared(LEVELS[i - 1].id)));
  };
  const gear = () => {
    let n = 0;
    while (n < ZONES.length && passed(n)) n++;
    return n;
  };
  const RANKS = ['Deckhand', 'Loop builder', 'Context diver', 'Gate keeper', 'Crew lead', 'Harness master'];
  const nextLevel = () =>
    LEVELS.find(l => open(l) && !cleared(l.id)) || LEVELS.find(l => open(l) && save.pearls[l.id] < 3) || LAST;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const shut = L =>
    zoneOpen(L.zone)
      ? 'Finish the dive before this one first.'
      : `This zone opens with ${ZONES[L.zone].need} pearls and every dive above it finished.`;

  /* ── hints: whatever is only a picture or a number says what it is, to the mouse, the keyboard and a tap ──
     data-tip="Name|what it is for"; data-tap = also on a tap or a click, for things that do nothing else */
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.setAttribute('role', 'tooltip');
  let from = null,
    wt;
  function hint(t) {
    clearTimeout(wt);
    if (from) from.removeAttribute('aria-describedby');
    from = t && t.isConnected && t.dataset.tip ? t : null;
    if (!from) return tip.remove();
    const [a, b] = t.dataset.tip.split('|'),
      h = document.createElement('b');
    h.textContent = a;
    tip.replaceChildren(...(a ? [h] : []), b);
    (t.closest('dialog') || document.body).append(tip);
    t.setAttribute('aria-describedby', 'tip');
    const r = t.getBoundingClientRect(),
      w = tip.offsetWidth,
      k = tip.offsetHeight,
      up = r.bottom + k + 24 > innerHeight && r.top > k + 24,
      m = r.left + r.width / 2,
      x = Math.max(12, Math.min(innerWidth - w - 12, m - w / 2));
    tip.className = up ? 'up' : '';
    tip.style.cssText = `left:${x}px;top:${up ? r.top - k - 16 : r.bottom + 16}px;--x:${Math.max(18, Math.min(w - 18, m - x))}px`;
  }
  const soon = (t, ms) => {
    clearTimeout(wt);
    wt = setTimeout(() => hint(t), ms);
  };
  addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const t = e.target.closest('#tip, [data-tip]');
    if (t === from || t === tip) clearTimeout(wt);
    else soon(t, from ? 100 : 300);
  });
  document.documentElement.addEventListener('pointerleave', () => soon(null, 100));
  addEventListener('focusin', e => {
    const t = e.target.closest('[data-tip]');
    hint(t && t.matches(':focus-visible') ? t : null);
  });
  addEventListener('focusout', () => {
    if (from) soon(null, 100);
  });
  addEventListener('pointerdown', e => {
    if (!from || !from.hasAttribute('data-tap') || !from.contains(e.target)) hint(null);
  });
  addEventListener('click', e => {
    const t = e.target.closest('[data-tap]');
    if (t) {
      hint(t);
      if (e.pointerType === 'touch') soon(null, 6000);
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') hint(null);
  });
  addEventListener(
    'scroll',
    () => {
      if (from && !from.closest('#top, #dh')) hint(null);
    },
    { capture: true, passive: true },
  );
  dlg.addEventListener('close', () => hint(null));

  /* ── the map ── */
  const spots = {},
    METERS = [0, 200, 1000, 4000, 6000, 10935];
  let S = 0,
    A = 0,
    B = 1000,
    H = 0,
    home = null,
    nap;
  function layout() {
    const w = map.clientWidth,
      v = map.clientHeight,
      slim = w < 720,
      hero = $('#hero'),
      done = total(),
      here = nextLevel();
    $('#start span').textContent = done ? 'Continue the dive' : 'Start the dive';
    S = Math.round(slim ? Math.max(v * 0.3, Math.min(205, v * 0.4)) : Math.max(v * 0.5, Math.min(330, v * 0.56)));
    const low = Ocean.line(S);
    hero.style.top = low + (slim ? 16 : 24) + 'px';
    A = Math.round(low + Math.max(hero.offsetHeight, slim ? 0 : 230) + (slim ? 90 : 130));
    /* a zone is tall enough for four dives, and grows with every one more */
    const most = Math.max(...ZONES.map((_, z) => LEVELS.filter(l => l.zone === z).length));
    B = Math.max(slim ? 1090 : 1020, Math.round(v * 1.15)) + Math.max(0, most - 4) * 180;
    H = A + B * 5 + 640;
    world.style.height = H + 'px';
    Ocean.world(A, B, H);
    const tip = Ocean.tip(),
      swim = slim ? [w - 58, low + hero.offsetHeight - 20] : [tip[0], S + 196],
      pts = [tip, swim];
    let html = '',
      at = 1;
    ZONES.forEach((Z, z) => {
      const top = A + B * z,
        ok = zoneOpen(z);
      if (slim) pts.push([w - 20, top + 20], [w - 20, top + 322]); /* the rope keeps clear of the text */
      const ls = LEVELS.filter(l => l.zone === z),
        got = ls.reduce((a, l) => a + (save.pearls[l.id] || 0), 0),
        lack = Z.need - done;
      html += `<section class="zone z${z}${ok ? '' : ' shut'}" style="top:${top}px" aria-label="${Z.name}"><h2>${Z.name}</h2><p class="zt">${Z.topic}, ${Z.depth.replace(' m', '\u00a0m')}</p><p>${Z.blurb}</p>
        <div class="zs"><p>${ok ? `${pearl(true)} ${got} of ${ls.length * 3} pearls` : `${icon('lock', 18)} ${lack > 0 ? `Opens with ${Z.need} pearls. You have ${done}.` : 'Finish the zone above to open it.'}`}</p><p data-tap data-tip="${Z.gear}|${gear() > z ? 'You finished this zone, so Pip wears it now.' : `Pip gets it when you finish the ${ls.length} dives of this zone.`}">${gearArt(z)} ${gear() > z ? 'Earned' : 'Reward'}: ${Z.gear.toLowerCase()}</p></div></section>`;
      ls.forEach((L, i) => {
        const x = Math.round(w * (slim ? [0.29, 0.71] : [0.59, 0.82, 0.55, 0.79])[i % (slim ? 2 : 4)]),
          y = Math.round(top + (slim ? 420 : 100) + (i * (B - (slim ? 590 : 330))) / (ls.length - 1)),
          o = open(L),
          n = LEVELS.indexOf(L) + 1;
        spots[L.id] = { x, y };
        pts.push([x, y]);
        if (L === here) at = pts.length - 1;
        html += `<button class="node z${z}${o ? '' : ' shut'}${L === here ? ' here' : ''}${cleared(L.id) ? ' done' : ''}" style="left:${x}px;top:${y}px" data-id="${L.id}" ${o ? '' : `aria-disabled="true" data-tip="Not open yet|${shut(L)}"`} aria-label="Dive ${n}: ${L.name}${o ? (cleared(L.id) ? `, ${save.pearls[L.id]} of 3 pearls` : '') : ', locked'}">
          <span class="port"><span class="glass">${scene(L.id)}</span>${o ? '' : `<i class="lk">${icon('lock', 26)}</i>`}</span><span class="plate"><b>${n}. ${L.name}</b>${o ? pearls(save.pearls[L.id] || 0) : ''}</span></button>`;
      });
    });
    pts.push([w / 2, H - 500]);
    const rope = (i, j) => {
      let d = `M${pts[i]}`;
      for (; i < j; i++) {
        const [a, b] = pts[i],
          [x, y] = pts[i + 1],
          m = (b + y) / 2;
        d += `C${a},${m} ${x},${m} ${x},${y}`;
      }
      return d;
    };
    $('#trail').innerHTML =
      `<svg width="${w}" height="${H}" aria-hidden="true"><path class="r0" d="${rope(at, pts.length - 1)}"/><path class="r1" d="${rope(0, at)}"/><path class="r2" d="${rope(0, at)}"/><path class="r3" d="${rope(0, at)}"/></svg>`;
    $('#nodes').innerHTML =
      html +
      `<div class="end" style="top:${H - 480}px">${cleared(LAST.id) ? `<h2>You reached the bottom</h2><p>${done} of ${LEVELS.length * 3} pearls. ${done === LEVELS.length * 3 ? 'A perfect dive log. It is impressed.' : 'There are still pearls on the way up.'}</p>` : '<h2>Challenger Deep</h2><p>10,935 meters. Nobody gets here without a good harness.</p>'}</div>`;
    $$('.node').forEach(
      b =>
        (b.onclick = () => {
          const L = LEVELS.find(l => l.id === b.dataset.id);
          if (open(L)) brief(L);
          else {
            Sound.bad();
            toast(shut(L));
          }
        }),
    );
    const p = spots[here.id],
      side = p.x > w * 0.5 ? -1 : 1;
    home = { up: [...swim, slim ? 112 : 236], down: [p.x + side * (slim ? 104 : 142), p.y - 8, slim ? 84 : 128] };
    me.innerHTML = pip('idle', save.core, gear());
    const g = gear(),
      Z = ZONES.find((_, z) => !zoneOpen(z));
    $('#rank b').textContent = RANKS[g];
    $('#rank').dataset.tip =
      `Rank: ${RANKS[g]}|${g < 5 ? `Finish every dive of a zone to move up. Next: ${RANKS[g + 1]}.` : 'There is none higher.'}`;
    $('#sum b').innerHTML = `${pearl(true)}${done}<i> of ${LEVELS.length * 3}</i>`;
    $('#sum').dataset.tip =
      `Pearls: ${done} of ${LEVELS.length * 3}|Each dive gives up to three. ${!Z ? 'Every zone is open.' : done < Z.need ? `${Z.name} opens with ${Z.need}.` : `${Z.name} opens when you finish the zone above it.`}`;
    scrolled();
  }
  /* Pip swims from the ship to the next dive as the page scrolls */
  function scrolled() {
    const y = map.scrollTop;
    if (dive.hidden) Ocean.look(y);
    const p = y < S * 0.5 ? home.up : home.down;
    me.style.cssText = `left:${p[0]}px;top:${p[1]}px;width:${p[2]}px`;
    Ocean.home(p[0], p[1]);
    const mid = y + map.clientHeight * 0.5,
      z = Math.max(0, Math.min(4, Math.floor((mid - A) / B))),
      a = z ? A + B * z : S,
      b = z < 4 ? A + B * (z + 1) : H - 420,
      m = METERS[z] + (METERS[z + 1] - METERS[z]) * Math.max(0, Math.min(1, (mid - a) / (b - a)));
    $('#depth b').textContent = (mid < S + 40 || y < 30 ? 0 : Math.round(m)).toLocaleString('en') + ' m';
  }
  map.addEventListener('scroll', scrolled, { passive: true });
  /* leave Pip alone for a while and it falls asleep */
  const wake = () => {
    clearTimeout(nap);
    if (me.dataset.nap) {
      delete me.dataset.nap;
      me.innerHTML = pip('idle', save.core, gear());
    }
    nap = setTimeout(() => {
      if (dive.hidden) {
        me.dataset.nap = 1;
        me.innerHTML = pip('sleep', save.core, gear());
      }
    }, 40000);
  };
  ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, wake, { passive: true }));
  wake();
  world.addEventListener('pointerdown', e => {
    if (!e.target.closest('button')) Ocean.puff(e.clientX, e.clientY, 7);
  });
  const goTo = (id, smooth = true) =>
    map.scrollTo({ top: spots[id].y - map.clientHeight * 0.45, behavior: smooth ? 'smooth' : 'instant' });
  $('#start').onclick = () => {
    Sound.dive();
    const L = nextLevel();
    goTo(L.id);
    setTimeout(() => brief(L), calm.matches ? 0 : 1250);
  };

  let tt;
  function toast(m) {
    const t = $('#toast');
    t.textContent = m;
    t.className = 'on';
    clearTimeout(tt);
    tt = setTimeout(() => (t.className = ''), 3200);
  }

  /* ── one frame clock for countdowns ── */
  let ticks = [],
    prev = 0;
  requestAnimationFrame(function f(n) {
    const dt = Math.min(0.1, (n - prev) / 1000);
    prev = n;
    if (from && !from.isConnected) hint(null);
    if (!document.hidden && !dlg.open) ticks = ticks.filter(t => t(dt) !== false);
    requestAnimationFrame(f);
  });

  /* ── a dive ── */
  let run = 0,
    hull = 0,
    hits = 0,
    stageNo = 0,
    L = null,
    mood = 'idle',
    playing = false,
    touched = false;
  function face(m, text) {
    mood = m;
    $('#pip').innerHTML = pip(m, save.core, gear());
    if (text !== undefined) {
      const s = $('#say');
      s.textContent = text;
      s.classList.remove('pop');
      void s.offsetWidth;
      s.classList.add('pop');
    }
  }
  function hud() {
    $('#dt').textContent = L.name;
    $('#hull').innerHTML = `Hull <b>${Array.from({ length: L.hull }, (_, i) => helm(i < hull)).join('')}</b>`;
    $('#hull').setAttribute('aria-label', `Hull ${hull} of ${L.hull}`);
    $('#hull').dataset.tip =
      `Hull: ${hull} of ${L.hull}|Each mistake breaks a helmet. When none are left, the dive ends and you try again.`;
    if (from === $('#hull')) hint(from);
    $('#cracks').innerHTML = Array.from(
      { length: L.hull - hull },
      (_, i) => `<div class="ck${i}">${crack()}</div>`,
    ).join('');
  }
  let late = 0;
  function screen(html) {
    panel.innerHTML = html;
    panel.scrollTop = 0;
    dive.scrollTop = 0;
    const h = panel.querySelector('h2');
    h && h.focus({ preventScroll: true });
    if (!calm.matches && panel.animate) {
      const t = { duration: late ? 420 : 300, delay: late, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1)' };
      panel.animate(
        [
          { transform: 'translateY(48px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        t,
      );
      if (late)
        $('#who').animate(
          [
            { transform: 'translateX(-150px)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          t,
        );
    }
    late = 0;
  }
  const diveY = () => spots[L.id].y - map.clientHeight / 2;
  const bar = f => {
    const k = (stageNo + f) / L.stages.length;
    $('#prog i').style.width = k * 100 + '%';
    $('#prog').setAttribute('aria-valuenow', Math.round(k * 100));
    $('#prog').dataset.tip =
      `Part ${Math.min(stageNo + 1, L.stages.length)} of ${L.stages.length}|The pearl shows how far you are in this dive.`;
    Ocean.drift(diveY() + k * 150);
  };
  /* the porthole you clicked grows around you until its picture is the whole window; on the way back it shrinks again */
  function porthole(back) {
    const go = () => {
        if (!dive.hidden) {
          document.body.classList.add('diving');
          dive.style.backgroundColor = '';
        }
      },
      p = spots[L.id],
      x = p.x,
      y = p.y - map.scrollTop,
      seen = y > -60 && y < innerHeight + 60;
    if (calm.matches || !dive.animate || !seen) return back || go();
    const d = map.clientWidth < 720 ? 116 : 144,
      eye = d * 0.41,
      r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 30,
      q = document.createElement('div'),
      at = k => ({ transform: `translate(-50%,-50%) scale(${k})` }),
      T = back
        ? { duration: 440, easing: 'cubic-bezier(.35,0,.2,1)', fill: 'forwards' }
        : { duration: 640, easing: 'cubic-bezier(.6,0,.3,1)' };
    q.className = 'port splash';
    q.setAttribute('aria-hidden', 'true');
    q.style.left = x + 'px';
    q.style.top = y + 'px';
    q.innerHTML = `<span class="glass">${scene(L.id)}</span>`;
    document.body.append(q);
    q.animate(
      back
        ? [at(r / eye), at(1)]
        : [
            { ...at(1), opacity: 1 },
            { opacity: 1, offset: 0.72 },
            { ...at(r / eye), opacity: 0 },
          ],
      T,
    );
    setTimeout(() => q.remove(), T.duration);
    if (back) return;
    late = 400;
    dive.style.backgroundColor = Ocean.css(p.y);
    dive.animate(
      [{ clipPath: `circle(${eye}px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }],
      T,
    );
    setTimeout(go, T.duration);
  }
  function enter(l) {
    L = l;
    run++;
    ticks = [];
    hull = L.hull;
    hits = 0;
    stageNo = 0;
    playing = false;
    dive.className = 'z' + L.zone;
    if (dive.hidden) {
      dive.hidden = false;
      map.inert = true;
      document.body.classList.add('dip');
      porthole();
    }
    bar(0);
    hud();
  }

  const lessons = () =>
    `<div class="lesson">${L.lesson.map(([h, t], i) => `<article><i>${i + 1}</i><h3>${h}</h3><p>${t}</p></article>`).join('')}</div>`;
  function brief(l) {
    enter(l);
    $('#hull').innerHTML = '';
    face('idle', L.quip);
    const n = LEVELS.indexOf(L) + 1,
      mid = save.mid && save.mid.id === L.id && save.mid.stage < L.stages.length ? save.mid : null;
    screen(`<div class="brief"><div class="hatch"><span class="glass">${scene(L.id)}</span></div><div><p class="count">Dive ${n} of ${LEVELS.length}, ${ZONES[L.zone].name}</p><h2 tabindex="-1">${L.name}</h2><p class="story">${L.story}</p></div></div>${lessons()}
      <div class="bar">${pearls(save.pearls[L.id] || 0)}${mid ? `<button class="ghost" id="fresh">Start over</button><button class="go" id="go">Resume at part ${mid.stage + 1} of ${L.stages.length} ${icon('down', 18)}</button>` : `<button class="go" id="go">Dive ${icon('down', 18)}</button>`}</div>`);
    const start = (s, h) => {
      Sound.dive();
      Ocean.puff(innerWidth / 2, innerHeight * 0.85, 40);
      begin(s, h);
    };
    $('#go').onclick = () => (mid ? start(mid.stage, mid.hits) : start(0, 0));
    if (mid) $('#fresh').onclick = () => start(0, 0);
  }
  const CHEER = [
      'Nice.',
      'That works.',
      'Clear as glass.',
      'I can feel the difference.',
      'Steady as she goes.',
      'Good thinking up there.',
    ],
    OUCH = [
      'Ouch. The hull took that one.',
      'Something cracked.',
      'I should not have been allowed to do that.',
      'That hurt. What did we learn?',
    ];
  const any = a => a[Math.floor(Math.random() * a.length)];
  const OPEN = {
    trace: 'I recorded everything. Read it from the top.',
    gate: 'I will ask before I act. Be quick, but be careful.',
    loadout: 'Pack for the whole way down, not only for the first meter.',
    tank: 'Everything you keep, I breathe on every turn.',
    crew: 'The scouts know only what we tell them.',
    odds: 'Every link has to hold. All of them, every time.',
    judge: 'Somebody has to grade the grader.',
  };
  function begin(from = 0, kept = 0) {
    enter(L);
    stageNo = from;
    hits = kept;
    hud();
    stage();
  }
  function stage() {
    const st = L.stages[stageNo],
      mine = run;
    ticks = [];
    playing = true;
    touched = false;
    if (stageNo) {
      const had = save.mid && save.mid.id === L.id && save.mid.stage === stageNo;
      save.mid = { id: L.id, stage: stageNo, hits };
      store();
      if (!had) toast('Checkpoint saved. If the hull gives way, you restart from here.');
    }
    face('idle', OPEN[st.type] || 'Ready when you are.');
    screen('<div id="game"></div>');
    bar(0);
    $('#game').addEventListener('click', () => (touched = true), { capture: true });
    const live = () => mine === run && !dive.hidden;
    Engines[st.type]($('#game'), st, {
      get timers() {
        return save.timers;
      },
      core: save.core,
      gear: gear(),
      get mood() {
        return mood;
      },
      live,
      every: f => ticks.push(f),
      progress: f => live() && bar(f),
      say: (t, m = 'idle') => face(m, t),
      good(t) {
        Sound.good();
        face('happy', t || any(CHEER));
        Ocean.puff(innerWidth * 0.16, innerHeight * 0.6, 10);
        return true;
      },
      bad(t) {
        hull--;
        hits++;
        if (save.mid && save.mid.id === L.id && stageNo) {
          save.mid.hits = hits;
          store();
        }
        Sound.bad();
        hud();
        face(
          hull > 1 ? 'alarm' : 'dizzy',
          t || (hull === 1 ? 'One more like that and the hull gives way.' : any(OUCH)),
        );
        dive.classList.remove('shake');
        void dive.offsetWidth;
        dive.classList.add('shake');
        Ocean.puff(innerWidth * 0.5, innerHeight * 0.7, 26);
        return hull > 0;
      },
      over: why => lost(why),
      done() {
        if (!live()) return;
        stageNo++;
        if (stageNo < L.stages.length) {
          bar(0);
          stage();
        } else won();
      },
    });
    const h = panel.querySelector('h2');
    h && h.focus({ preventScroll: true });
  }
  function lost(why) {
    run++;
    ticks = [];
    playing = false;
    const at = stageNo,
      had = hits;
    face('dizzy', 'Pulling the tether. We try again.');
    screen(`<div class="brief lost"><div class="hatch"><span class="glass">${scene(L.id)}</span>${crack()}</div><div><h2 tabindex="-1">The hull gave way</h2><p class="story">${esc(why)}</p>${at ? `<p class="story"><b>Your checkpoint at part ${at + 1} is safe.</b> For three pearls, start over with a clean hull.</p>` : ''}</div></div>${lessons()}
      <div class="bar"><button class="ghost" id="up">Back to the map</button>${at ? '<button class="ghost" id="fresh">Start over</button>' : ''}<button class="go" id="again">Try again${at ? ` from part ${at + 1}` : ''} ${icon('loop', 18)}</button></div>`);
    $('#up').onclick = leave;
    $('#again').onclick = () => begin(at, at ? had : 0);
    if (at) $('#fresh').onclick = () => begin(0, 0);
  }
  function won() {
    run++;
    ticks = [];
    playing = false;
    const par = L.par || 0,
      n = hits <= par ? 3 : hits <= par + 1 ? 2 : 1,
      old = save.pearls[L.id] || 0,
      g0 = gear(),
      was = ZONES.map((_, z) => zoneOpen(z));
    save.pearls[L.id] = Math.max(n, old);
    if (save.mid && save.mid.id === L.id) save.mid = null;
    store();
    const g1 = gear(),
      fresh = ZONES.findIndex((_, z) => zoneOpen(z) && !was[z]),
      last = L === LAST;
    Sound.win();
    for (let i = 0; i < n; i++)
      setTimeout(
        () => {
          if (panel.querySelector('.clam')) Sound.pearl(i);
        },
        650 + i * 240,
      );
    hud();
    $('#prog i').style.width = '100%';
    Ocean.puff(innerWidth / 2, innerHeight, 70);
    face(
      n === 3 ? 'star' : 'happy',
      last
        ? 'We touched the bottom. I could think the whole time, but you are the one who got me here.'
        : g1 > g0
          ? `New gear: ${ZONES[g1 - 1].gear.toLowerCase()}. Thank you!`
          : n === 3
            ? 'Three pearls. Not a scratch that matters.'
            : 'We made it. Come back for the other pearls when you like.',
    );
    const i = LEVELS.indexOf(L),
      N = LEVELS[i + 1],
      can = N && open(N),
      short = N && !can ? ZONES[N.zone].need - total() : 0;
    screen(`<div class="prize"><div class="show">${clam(n)}</div><div><h2 tabindex="-1">${last ? 'You are a harness master' : 'Dive complete'}</h2><p class="story">${hits ? `Hull damage: ${hits}. ${n < 3 ? `Three pearls allow ${par || 'no'} damage.` : ''}` : 'No hull damage at all.'}</p>
      ${g1 > g0 ? `<p class="won">${gearArt(g1 - 1)}<span><b>New gear: ${ZONES[g1 - 1].gear.toLowerCase()}</b>${fresh > 0 ? `${ZONES[fresh].name} is now open.` : ''}</span></p>` : fresh > 0 ? `<p class="won"><span><b>${ZONES[fresh].name} is now open.</b></span></p>` : ''}
      ${short > 0 ? `<p class="story"><b>${ZONES[N.zone].name} opens with ${plural(short, 'more pearl')}.</b> Replay an earlier dive to collect them.</p>` : ''}</div></div>
      <ul class="learn">${L.debrief.map(x => `<li>${icon('check', 20)}<span>${x}</span></li>`).join('')}</ul>
      <aside><h3>Try it for real</h3><p>${L.real}</p></aside>
      <h3>Added to your logbook</h3><dl class="terms">${L.codex.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <div class="bar"><button class="ghost" id="again">Dive again</button><button class="ghost" id="up">Map</button>${can ? `<button class="go" id="nx">Next: ${N.name} ${icon('next', 18)}</button>` : ''}</div>`);
    $('#again').onclick = () => begin(0, 0);
    $('#up').onclick = leave;
    if (can)
      $('#nx').onclick = () => {
        layout();
        brief(N);
      };
  }
  function leave() {
    run++;
    ticks = [];
    playing = false;
    const id = L.id;
    $('#cracks').innerHTML = '';
    dive.hidden = true;
    map.inert = false;
    document.body.classList.remove('diving', 'dip');
    layout();
    goTo(id, false);
    Ocean.look(map.scrollTop);
    porthole(true);
    const b = $(`.node[data-id="${id}"]`);
    b && b.focus({ preventScroll: true });
  }
  /* leaving in the middle of a puzzle needs a yes */
  function askLeave() {
    if (!playing || (!touched && !hits)) return leave();
    dialog(
      'Leave this dive?',
      '',
      `<p>${stageNo ? `Your checkpoint at part ${stageNo + 1} is kept. What you did in this part is not.` : 'It is not finished, so it will not count.'}</p><div class="bar"><button class="ghost" id="out">Back to the map</button><button class="go" id="stay">Keep diving</button></div>`,
      'small',
    );
    $('#stay').onclick = () => dlg.close();
    $('#out').onclick = () => {
      dlg.close();
      leave();
    };
    $('#stay').focus();
  }
  $('#back').onclick = askLeave;

  /* ── dialogs ── */
  function dialog(name, pic, html, cls = '') {
    dlg.className = cls;
    dlg.innerHTML = `<header>${pic ? badge(pic, 44) : ''}<h2 id="dn" tabindex="-1" autofocus>${name}</h2><button class="round" id="dx" aria-label="Close" data-tip="|Close. The Esc key does the same.">${icon('x')}</button></header><div class="sheet">${html}</div>`;
    dlg.setAttribute('aria-labelledby', 'dn');
    if (!dlg.open) dlg.showModal();
    $('#dx').onclick = () => dlg.close();
  }
  dlg.onclick = e => {
    if (e.target === dlg) dlg.close();
  };
  function logbook() {
    const all = LEVELS.flatMap(l => l.codex.map(c => [...c, l])),
      got = all.filter(c => cleared(c[2].id));
    let only = null;
    dialog(
      'Logbook',
      'book',
      `<p>Your rank: ${RANKS[gear()]}. ${got.length === all.length ? `All ${all.length} terms collected.` : `${got.length} of ${all.length} terms collected. Finish a dive to add its stamp and its terms.`}</p>
      <div class="stamps">${LEVELS.map(l => (cleared(l.id) ? `<button data-s="${l.id}" aria-pressed="false" aria-label="${l.name}" data-tip="${l.name}|Show only the terms of this dive.">${scene(l.id)}</button>` : `<i data-tip="Dive ${LEVELS.indexOf(l) + 1}: ${l.name}|Finish it to get this stamp.">${LEVELS.indexOf(l) + 1}</i>`)).join('')}</div>
      ${got.length ? '<label for="lq">Search the logbook</label><input id="lq" type="search" autocomplete="off">' : ''}<dl class="terms" id="lt"></dl>`,
      'wide',
    );
    const show = () => {
      const q = $('#lq') ? $('#lq').value.trim().toLowerCase() : '';
      $('#lt').innerHTML =
        got
          .filter(c => (!only || c[2].id === only) && (c[0] + c[1]).toLowerCase().includes(q))
          .map(([a, b, l]) => `<div><dt>${a}</dt><dd>${b} <small>${l.name}</small></dd></div>`)
          .join('') ||
        `<div><dd>${got.length ? 'No term matches.' : 'Still empty. Your first dive is waiting.'}</dd></div>`;
    };
    dlg.querySelectorAll('[data-s]').forEach(
      b =>
        (b.onclick = () => {
          only = only === b.dataset.s ? null : b.dataset.s;
          dlg.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === only));
          Sound.tap();
          show();
        }),
    );
    show();
    if (got.length) $('#lq').oninput = show;
  }
  /* one card per setting: what it is, what it does, and its state in words */
  function settings() {
    const row = (id, z, name, text, control) =>
      `<section class="opt z${z}" id="o-${id}"><div class="pic">${sea()}<span></span></div><div class="lead"><h3 id="n-${id}">${name}</h3><p id="d-${id}">${text}</p></div>${control}</section>`;
    const flip = id =>
        `<button class="flip" id="s-${id}" role="switch" aria-labelledby="n-${id}" aria-describedby="d-${id}"><b></b></button>`,
      all = LEVELS.length;
    dialog(
      'Settings',
      'cog',
      row('sound', 0, 'Sound effects', 'Bubbles, chimes and hull damage.', flip('sound')) +
        row(
          'timers',
          4,
          'Countdown timers',
          `${LEVELS.filter(l => l.stages.some(s => s.time)).length} of the ${all} dives have a clock. Turn it off to take all the time you need.`,
          flip('timers'),
        ) +
        row(
          'core',
          3,
          "Pip's color",
          'Just for looks: a good harness fits any model.',
          `<div class="cores" role="group" aria-labelledby="n-core">${Object.entries(CORES)
            .map(([k, [, n]]) => `<button data-c="${k}">${orb(k)}${n}<i>${icon('check', 14)}</i></button>`)
            .join('')}</div>`,
        ) +
        row('log', 1, 'Your progress', '', '<div class="wipe"></div>'),
    );
    const wipe = $('#o-log .wipe'),
      art = (id, svg) => ($(`#o-${id} .pic span`).innerHTML = svg);
    function draw() {
      for (const k of ['sound', 'timers']) {
        const b = $('#s-' + k);
        b.setAttribute('aria-checked', save[k]);
        b.firstChild.textContent = save[k] ? 'On' : 'Off';
        art(k, DIAL[k](save[k]));
      }
      art(
        'core',
        pip('idle', save.core, gear())
          .replace(/viewBox="[^"]*"/, 'viewBox="4 -22 192 150"')
          .replace(' role="img" aria-label="Pip the diver"', ' aria-hidden="true"'),
      );
      dlg.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === save.core));
    }
    function progress(sure) {
      const n = total();
      art('log', DIAL.log(n));
      $('#o-log').classList.toggle('sure', !!sure);
      $('#d-log').textContent = sure
        ? `Erase ${n ? plural(n, 'pearl') : 'your checkpoint'} and start again? This cannot be undone.`
        : `${n} of ${all * 3} pearls, saved in this browser only.`;
      wipe.innerHTML = sure
        ? '<button class="go" id="s-yes">Erase</button><button class="ghost" id="s-no">Keep it</button>'
        : n || save.mid
          ? '<button class="ghost" id="s-reset">Erase</button>'
          : '';
      if (sure) {
        $('#s-no').focus();
        $('#s-no').onclick = () => {
          progress();
          $('#s-reset').focus();
        };
        $('#s-yes').onclick = erase;
      } else if (wipe.firstChild) $('#s-reset').onclick = () => progress(true);
    }
    function erase() {
      save.pearls = {};
      save.mid = null;
      store();
      dlg.close();
      if (!dive.hidden) leave();
      layout();
      map.scrollTo({ top: 0 });
      toast('Progress erased. Pip is back at the ship.');
    }
    $('#o-sound').onclick = () => {
      save.sound = !save.sound;
      Sound.set(save.sound);
      store();
      Sound.tap();
      draw();
    };
    $('#o-timers').onclick = () => {
      save.timers = !save.timers;
      store();
      Sound.tap();
      draw();
    };
    dlg.querySelectorAll('[data-c]').forEach(
      b =>
        (b.onclick = () => {
          save.core = b.dataset.c;
          store();
          layout();
          if (!dive.hidden) face(mood);
          Sound.tap();
          draw();
        }),
    );
    draw();
    progress();
  }
  $('#back').insertAdjacentHTML('afterbegin', icon('next', 18));
  $$('[data-open]').forEach(b => {
    b.insertAdjacentHTML('afterbegin', icon(b.dataset.open, 22));
    b.onclick = b.dataset.open === 'book' ? logbook : settings;
  });

  /* number keys answer, Escape goes back */
  addEventListener('keydown', e => {
    if (dlg.open || dive.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) {
      if (panel.querySelector('.fb')) return;
      const set = [...panel.querySelectorAll('.opts button')],
        b = (set.length ? set : [...panel.querySelectorAll('.bins button')])[e.key - 1];
      if (b && !b.disabled) {
        e.preventDefault();
        touched = true;
        b.click();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      askLeave();
    }
  });

  const boot = d => {
    if (d && d.save && !Object.keys(save.pearls).length) save = { ...FRESH, ...d.save };
    Sound.set(save.sound);
    layout();
    if (total()) goTo(nextLevel().id, false);
    const again = () => {
      const f = map.scrollTop / Math.max(1, H);
      layout();
      map.scrollTop = f * H;
    };
    let w = map.clientWidth,
      v = map.clientHeight;
    new ResizeObserver(() => {
      if (map.clientWidth === w && Math.abs(map.clientHeight - v) < 90) return;
      w = map.clientWidth;
      v = map.clientHeight;
      again();
    }).observe(map);
    document.fonts?.ready.then(() => {
      if (dive.hidden) again();
    });
  };
  /* Optional: some hosts replace the page while it is open. If this one offers a hand-over, the new page gets the save.
     Everywhere else this is undefined and the game starts at once. See "The save" in docs/architecture.md. */
  const hot = self.claude?.hot;
  hot?.snapshot?.(() => ({ save }));
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}

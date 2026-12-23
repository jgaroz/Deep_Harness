/* Line icons, enamel badges and pearls. */
(function (g) {
  const p = d => `<path d="${d}"/>`,
    o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const dot = (x, y, r = 1.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
  const box = (x, y, w, h, r = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const P = {
    /* controls */
    x: p('M6 6l12 12M18 6L6 18'),
    check: p('M5 13l4 4L19 7'),
    next: p('M5 12h14M13 6l6 6-6 6'),
    down: p('M12 5v14M6 13l6 6 6-6'),
    lock: box(5, 11, 14, 10, 2) + p('M8 11V8a4 4 0 0 1 8 0v3'),
    sliders: p('M4 7h8M18 7h2M4 17h2M12 17h8') + o(15, 7, 2.6) + o(9, 17, 2.6),
    cog:
      p(
        'M10.1 4.6L10.4 1.9L13.6 1.9L13.9 4.6L15.9 5.5L18 3.7L20.3 6L18.5 8.1L19.4 10.1L22.1 10.4L22.1 13.6L19.4 13.9L18.5 15.9L20.3 18L18 20.3L15.9 18.5L13.9 19.4L13.6 22.1L10.4 22.1L10.1 19.4L8.1 18.5L6 20.3L3.7 18L5.5 15.9L4.6 13.9L1.9 13.6L1.9 10.4L4.6 10.1L5.5 8.1L3.7 6L6 3.7L8.1 5.5z',
      ) + o(12, 12, 3.2),
    book: p('M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14'),
    quest: p('M8.5 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.200-1.500 2.300') + dot(12, 18.5, 1.5),
    loop: p('M19 9a8 8 0 0 0-14 0M5 15a8 8 0 0 0 14 0M19 4v5h-5M5 20v-5h5'),
    /* things a harness is made of */
    tank: box(7, 7, 10, 14, 4) + p('M10 7V4h4v3M7 14h10'),
    out: p('M14 4h6v16h-6M4 12h11M11 8l4 4-4 4'),
    core: o(12, 12, 8) + dot(12, 12, 3),
    corebig: o(12, 12, 9.5) + dot(12, 12, 6),
    coresmall: o(12, 12, 4) + dot(12, 12, 1.6) + p('M12 3v2M12 19v2M3 12h2M19 12h2'),
    wrench: p('M14 7a4 4 0 0 1 5-4l-2.500 3 1.500 2 3-1a4 4 0 0 1-5.500 4L8 19a2 2 0 0 1-3-3l8-7.500'),
    lens: o(10.5, 10.5, 6.5) + p('M15.500 15.500L21 21'),
    page: p('M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6'),
    pencil: p('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
    shield: p('M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4'),
    skull:
      p('M5 11a7 7 0 0 1 14 0c0 3-1 4-3 5v4H8v-4c-2-1-3-2-3-5zM10.500 20v-2M13.500 20v-2') +
      dot(9, 11.5, 1.7) +
      dot(15, 11.5, 1.7),
    wand: p('M4 20L14 10M17 3v4M15 5h4M20 11v3M18.500 12.500h3M8 4v2M7 5h2'),
    horn: p('M4 10v4h3l9 5V5L7 10zM7 14l1 5h2M19 9a4 4 0 0 1 0 6'),
    globe: o(12, 12, 9) + p('M3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18'),
    burst: p('M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z'),
    target: o(12, 12, 9) + o(12, 12, 4.5) + dot(12, 12, 1.3),
    list: p('M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8'),
    fence: p('M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M3 11h18M3 17h18'),
    watch: o(12, 14, 7) + p('M12 14v-4M10 3h4M12 3v4M18 6l1.500 1.500'),
    pin: p('M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z') + o(12, 10, 2),
    rails: p('M8 3L5 21M16 3l3 18M7.500 7h9M7 11h10M6.500 15h11M6 19h12'),
    books: p('M4 4h4v16H4zM8 6h4v14H8zM13 6.500l4-1 3.500 14-4 1zM4 8h4M8 10h4'),
    compass: o(12, 12, 9) + p('M15.500 8.500l-2 5-5 2 2-5z'),
    brush: p('M19 3l-8 9 2 2 8-9zM10 13c-3 0-3 3-6 5 3 2 8 1 8-3z'),
    fork: p('M12 21v-7M12 14c0-4-6-3-6-9M12 14c0-4 6-3 6-9M3 8l3-3 3 3M15 8l3-3 3 3'),
    twin: box(4, 8, 11, 12, 2) + p('M9 8V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4'),
    flag: p('M5 21V4M5 4c5-3 9 3 14 0v9c-5 3-9-3-14 0'),
    steps: p('M3 20h4v-4h5v-5h5V5h4M8 8L4 4M4 4v3M4 4h3'),
    key: o(8, 8, 4.5) + p('M11.500 11.500L20 20M17 17l2-2M14.500 14.500l2-2'),
    save: p('M6 3h12v18l-6-5-6 5z'),
    gauge: p('M4 17a8.500 8.500 0 1 1 16 0M12 14l4-5') + dot(12, 14, 1.7),
    person: o(12, 8, 4) + p('M4 21c0-5 4-7 8-7s8 2 8 7'),
    eye: p('M2 12c5-8 15-8 20 0-5 8-15 8-20 0z') + o(12, 12, 3),
    hammer: p('M13 8L4 17l3 3 9-9M11 6l4-3 6 6-3 4z'),
    plea:
      p('M4 4h16v12h-9l-5 4v-4H4z') +
      p('M12 13c-3-2-3.500-5-1.500-5 1 0 1.500 1.200 1.500 1.200S12.500 8 13.500 8c2 0 1.500 3-1.500 5z'),
    star: p('M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z'),
    three:
      o(12, 7, 3) +
      o(5.5, 10, 2.3) +
      o(18.5, 10, 2.3) +
      p('M6 20c0-5 3-7 6-7s6 2 6 7M2 18c0-3 1.500-4.500 3.500-4.500M22 18c0-3-1.500-4.500-3.500-4.500'),
    sand: p('M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9'),
    storm: p('M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1A3.500 3.500 0 0 1 17 14M12 11l-2.500 5H14l-2.500 5'),
    broken: p(
      'M9 15l-2 2a3.500 3.500 0 0 1-5-5l3-3M15 9l2-2a3.500 3.500 0 0 1 5 5l-3 3M8 3l1 3M3 8l3 1M16 21l-1-3M21 16l-3-1',
    ),
    power: p('M12 3v8M7 6a8 8 0 1 0 10 0'),
    coin: o(12, 12, 8.5) + p('M14.500 9.500c-1-1.500-5-1.500-5 .7s5 1.300 5 3.600-4 2.200-5 .5M12 6.500v11'),
    ghost: p('M5 20V10a7 7 0 0 1 14 0v10l-2.500-2-2.300 2-2.200-2-2.200 2-2.300-2z') + dot(9.5, 11) + dot(14.5, 11),
    layers: p('M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5'),
    para: p(
      'M4 6h12M4 12h12M4 18h12M15 3.500L18.500 6 15 8.500M15 9.500l3.500 2.500-3.500 2.500M15 15.500l3.500 2.500-3.500 2.500',
    ),
    cut: o(6, 7, 3) + o(6, 17, 3) + p('M8.500 8.500L20 18M8.500 15.500L20 6'),
    hook: p('M12 3v11a4 4 0 1 1-8 0l2.500 2M10 3h4M18 7v9') + dot(18, 20),
    crate: p('M3 10h18v10H3zM8 10V6h8v4M3 14h7M14 14h7') + box(10, 12.5, 4, 3, 0.5),
    clock: o(12, 12, 9) + p('M12 7v5l3.500 2'),
    chart: p('M4 4v16h16M7 15l4-5 3 3 5-7'),
    bird:
      p('M3 13c3 0 4-6 9-6 3 0 4 2 4 4l4 1-4 1c-1 4-4 6-8 6 1-1 2-2 2-3-4 1-6-1-7-3zM9 19l-1 3M12 19v3') +
      dot(13, 10.3, 1),
    scales: p('M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z'),
    cal: box(4, 5, 16, 15, 2) + p('M4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2'),
    swap: p('M4 9a8 8 0 0 1 14-3M20 15a8 8 0 0 1-14 3M18 2v4h-4M6 22v-4h4') + dot(12, 12, 2.4),
    press: p('M12 2v7M9 6.500L12 9l3-2.500M12 22v-7M9 17.500L12 15l3 2.500M4 12h16'),
    cage: p('M5 9a7 5 0 0 1 14 0v11H5zM9 5v15M12 4v16M15 5v15M5 14h14'),
    tape: box(3, 6, 18, 12, 2) + o(8.5, 12, 2.5) + o(15.5, 12, 2.5),
    swarm: [
      [5, 6],
      [11, 4],
      [18, 6],
      [8, 11],
      [15, 11],
      [20, 13],
      [4, 16],
      [11, 17],
      [17, 19],
    ]
      .map(a => dot(...a, 1.7))
      .join(''),
    mirror: `<ellipse cx="12" cy="9" rx="6" ry="7"/>` + p('M12 16v6M8 22h8M9 8l3-3M10 11l5-5'),
    tag: p('M3 12V4h8l10 10-8 8z') + o(7.5, 8.5, 1.5),
    code: p('M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'),
    news: p('M4 5h13v14H5a1 1 0 0 1-1-1zM17 9h3v9a1 1 0 0 1-1 1h-2M7 8h7v4H7zM7 15h7'),
    branch: o(6, 5, 2) + o(6, 19, 2) + o(18, 8, 2) + p('M6 7v10M18 10c0 4-8 3-12 6'),
    ticket: p('M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2'),
    chat: p('M3 4h13v10H9l-4 3v-3H3zM19 9h2v9h-2v3l-4-3h-4'),
    grid: p('M4 4h16v16H4zM4 9.500h16M4 15h16M9.500 4v16M15 4v16'),
    map: p('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'),
    ruler: p('M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2'),
    bell: p('M5 17c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7zM10 20h4M12 3v2'),
    fish: p('M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8z') + dot(7.5, 11, 1.1),
    no: o(12, 12, 9) + p('M6 6l12 12'),
    gear:
      o(12, 12, 3.2) +
      p(
        'M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200',
      ),
    lure: p('M4 15c3-6 10-6 13 0-3 6-10 6-13 0zM17 15l4-3v6zM9 10c0-5 5-7 8-4') + dot(18, 7, 1.6),
    door: p('M4 21V8l8-5 8 5v13M9 21v-9h6v9M4 21h16'),
    wall: p('M4 4h16v16H4zM4 9h16M4 15h16M12 4v5M8 9v6M16 9v6M12 15v5'),
    trench: p('M2 5h5l4 14h2l4-14h5M9 5c1 1 2 1 3 0s2-1 3 0'),
  };
  const icon = (n, s = 24) =>
    `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.core}</svg>`;

  /* Enamel badge. The tone comes from the name alone, so the color never hints at the right answer. */
  const tone = n => {
    let h = 7;
    for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h % 5;
  };
  const badge = (n, s = 44) =>
    `<span class="badge t${tone(n)}" style="--s:${s}px" aria-hidden="true">${icon(n, Math.round(s * 0.58))}</span>`;

  const pearl = on =>
    `<svg class="pearl${on ? ' on' : ''}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${on ? '<circle cx="12" cy="12" r="10" fill="#fff3dd"/><path d="M15 2.500a10 10 0 0 1-9 17.500 10 10 0 0 0 16-8 10 10 0 0 0-7-9.500z" fill="#ffb3a1"/><circle cx="8.800" cy="8.300" r="2.800" fill="#fff"/><circle cx="12" cy="12" r="10" fill="none" stroke="#07313b" stroke-width="2"/>' : '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3.500 3.500" opacity=".6"/>'}</svg>`;
  const pearls = n =>
    `<span class="pearls" role="img" aria-label="${n} of 3 pearls" data-tip="${n} of 3 pearls|The fewer mistakes in a dive, the more pearls.">${[1, 2, 3].map(i => pearl(i <= n)).join('')}</span>`;
  Object.assign(g, { icon, badge, tone, pearl, pearls, ICONS: P });
})(globalThis);

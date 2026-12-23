/* The cast: Pip, Captain Walrus, Judge Crab, the scouts, and a few props. Everything is inline SVG. */
(function (g) {
  const CORES = {
    mint: ['#8ff5dc', 'Mint', '#4fc9b3'],
    sun: ['#ffd75e', 'Sun', '#e0a92e'],
    rose: ['#ff9fb2', 'Rose', '#d9708a'],
    ice: ['#a9dcff', 'Ice', '#6db2e8'],
  };
  const INK = '#07313b',
    FOAM = '#fffaf0',
    CORAL = '#ff5a3c',
    RED = '#d9422a',
    DEEP = '#a82c14',
    SUN = '#ffd166',
    GOLD = '#e0a92e';

  /* ── Pip ── */
  const FACE = {
    idle: '<g class="blink"><ellipse cx="84" cy="74" rx="7.500" ry="9.500"/><ellipse cx="116" cy="74" rx="7.500" ry="9.500"/></g><path d="M93 91q7 5 14 0" class="ln"/>',
    happy: '<path d="M73 78q10-15 20 0M107 78q10-15 20 0" class="ln"/><path d="M87 87q13 15 26 0z"/>',
    think:
      '<ellipse cx="88" cy="69" rx="7" ry="8"/><ellipse cx="119" cy="67" rx="7" ry="8"/><path d="M94 91h13M110 51l15-3" class="ln"/>',
    alarm:
      '<circle cx="81" cy="73" r="10.500"/><circle cx="119" cy="73" r="10.500"/><ellipse cx="100" cy="96" rx="7" ry="8"/>',
    star: '<path d="M83 62l4 8 9 1-6.500 6 2 9-8.500-4.500L74.500 86l2-9L70 71l9-1zM117 62l4 8 9 1-6.500 6 2 9-8.500-4.500-8.500 4.500 2-9-6.500-6 9-1z"/><path d="M90 92q10 10 20 0z"/>',
    dizzy:
      '<path d="M84 76a3 3 0 1 1-3-3 7 7 0 1 1-7 8M116 76a3 3 0 1 0 3-3 7 7 0 1 0 7 8M88 96q4-6 8 0t8 0 8 0" class="ln thin"/>',
    sleep: '<path d="M74 77q9 7 18 0M108 77q9 7 18 0" class="ln"/><circle cx="100" cy="94" r="4"/>',
  };
  /* gear = how many zones are finished, 0 to 5: each one adds a piece of harness */
  function pip(mood = 'idle', core = 'mint', gear = 0) {
    const col = (CORES[core] || CORES.mint)[0];
    return `<svg class="pip m-${mood}" viewBox="-34 -46 268 296" role="img" aria-label="Pip the diver" style="--core:${col}">
<path d="M100 20C103 0 96-20 100-46" fill="none" stroke="#ffe7c4" stroke-width="5"/>
${gear > 1 ? `<path d="M26 118a19 19 0 0 1 38 0v58a19 19 0 0 1-38 0z" fill="${SUN}"/><path d="M136 118a19 19 0 0 1 38 0v58a19 19 0 0 1-38 0z" fill="${GOLD}"/><path d="M26 126h38M136 126h38M26 170h38M136 170h38" stroke="${INK}" stroke-width="6"/><path d="M36 92h18v10H36zM146 92h18v10h-18z" fill="#cfe3e0"/>` : `<rect x="42" y="108" width="116" height="70" rx="22" fill="#0b4a56"/><path d="M120 108h16a22 22 0 0 1 22 22v26a22 22 0 0 1-22 22h-16z" fill="#083842"/>`}
<path d="M48 100C22 96 20 70 44 66M152 100c26-4 28-30 4-34" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
<g class="legL"><path d="M74 180c-5 12-7 22-7 36h29c0-14 3-24 5-34z" fill="${RED}"/><path d="M50 234c0-14 8-20 19-20h29v20a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6z" fill="${INK}"/><path d="M50 232h48v2a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6z" fill="${SUN}"/></g>
<g class="legR"><path d="M126 180c5 12 7 22 7 36h-29c0-14-3-24-5-34z" fill="#bf371f"/><path d="M150 234c0-14-8-20-19-20h-29v20a6 6 0 0 0 6 6h36a6 6 0 0 0 6-6z" fill="#052830"/><path d="M150 232h-48v2a6 6 0 0 0 6 6h36a6 6 0 0 0 6-6z" fill="${GOLD}"/></g>
<g class="armL"><path d="M66 134q-28 8-34 36" stroke="${CORAL}" stroke-width="24" stroke-linecap="round" fill="none"/><path d="M22 160l24 6" stroke="${SUN}" stroke-width="7" stroke-linecap="round"/><path d="M14 178c0-9 7-14 15-14s15 6 15 15-6 15-15 15-15-7-15-16z" fill="${INK}"/><path d="M42 170c7-3 12 2 10 7s-8 6-12 4z" fill="${INK}"/></g>
<path d="M58 134c0-15 13-21 26-21h32c13 0 26 6 26 21l5 40c0 14-12 22-27 22H80c-15 0-27-8-27-22z" fill="${CORAL}"/>
<path d="M118 113c13 0 24 7 24 21l5 40c0 14-12 22-27 22h-14c18-22 22-56 12-83z" fill="${RED}"/><path d="M66 136c2-7 8-10 14-11" fill="none" stroke="#ff9c86" stroke-width="6" stroke-linecap="round"/>
<g class="armR"><path d="M134 134q28 8 34 36" stroke="${RED}" stroke-width="24" stroke-linecap="round" fill="none"/>${gear > 2 ? `<path d="M168 166h28l12-11v42l-12-11h-28z" fill="${FOAM}"/><path d="M196 166l12-11v42l-12-11z" fill="${SUN}"/><path class="beam" d="M208 155l26-22v86l-26-22z" fill="#fff1b8" opacity=".55"/>` : ''}<path d="M178 160l-24 6" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/><path d="M186 178c0-9-7-14-15-14s-15 6-15 15 6 15 15 15 15-7 15-16z" fill="#052830"/></g>
<path d="M76 114l46 78M124 114l-46 78" stroke="${INK}" stroke-width="10"/><path d="M76 114l46 78M124 114l-46 78" stroke="#1f5c68" stroke-width="2" stroke-dasharray="5 5"/>
<circle cx="100" cy="154" r="16" fill="${SUN}"/><circle cx="100" cy="154" r="11" fill="${FOAM}"/><path class="needle" d="M100 154l6-6" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="154" r="2.500" fill="${INK}"/>
${gear > 0 ? `<path d="M54 180h92l-1 14H55z" fill="${INK}"/><path d="M62 188h18v22H62zM122 188h17v15h-17zM88 178h24v18H88z" fill="${SUN}"/><path d="M95 183h10v8H95z" fill="${INK}"/><path d="M71 188v22" stroke="${GOLD}" stroke-width="4"/>` : ''}
<path d="M58 116h84l6 15H52z" fill="${SUN}"/><path d="M116 116h26l6 15h-28z" fill="${GOLD}"/><g fill="${INK}"><circle cx="66" cy="124" r="2.600"/><circle cx="83" cy="124" r="2.600"/><circle cx="100" cy="124" r="2.600"/><circle cx="117" cy="124" r="2.600"/><circle cx="134" cy="124" r="2.600"/></g>
<circle cx="100" cy="72" r="58" fill="${FOAM}"/><path d="M116 16.300a58 58 0 0 1 2 111.400c28-28 28-84-2-111.400z" fill="#ead3b0"/><path d="M52 56C58 38 70 27 84 22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
<circle cx="41" cy="76" r="13" fill="${SUN}"/><circle cx="41" cy="76" r="6" fill="${INK}"/><circle cx="159" cy="76" r="13" fill="${GOLD}"/><circle cx="159" cy="76" r="6" fill="${INK}"/>
<circle cx="100" cy="76" r="45" fill="${SUN}"/><path d="M112 32.600a45 45 0 0 1 0 86.800c20-22 20-66 0-86.800z" fill="${GOLD}"/><circle cx="100" cy="76" r="37" fill="#062c36"/><path d="M100 113a37 37 0 0 0 36-29c-12 14-52 22-70 8 6 13 19 21 34 21z" fill="#0b4654"/>
<circle cx="100" cy="76" r="30" fill="${col}" opacity=".16" class="pulse"/><g fill="${col}" class="look"><g class="eyes">${FACE[mood] || FACE.idle}</g></g>
<path d="M73 62q7-15 23-18" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="71" cy="73" r="3" fill="#fff" opacity=".8"/>
${mood === 'dizzy' ? '<path d="M128 46l-12 15 9 7-13 13 8 6" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/>' : ''}
${gear > 4 ? `<path d="M58 28L46-6l24 16L100-22l30 32 24-16-12 34C116 14 84 14 58 28z" fill="${SUN}"/><path d="M130 10l24-16-12 34c-6-4-12-6-20-8z" fill="${GOLD}"/><circle cx="100" cy="4" r="7" fill="${CORAL}"/><circle cx="46" cy="-8" r="5" fill="${CORAL}"/><circle cx="154" cy="-8" r="5" fill="${RED}"/>` : `<path d="M82 12h36v12H82z" fill="${SUN}"/><path d="M106 12h12v12h-12z" fill="${GOLD}"/><path d="M92 4h16v9H92z" fill="${INK}"/>`}
${gear > 3 ? `<g class="drone">${droneBody(col)}</g>` : ''}</svg>`;
  }
  function droneBody(eye, a = FOAM, b = '#e6cfae') {
    return `<path d="M-24 34l-9-8v32l9-8z" fill="${CORAL}"/><ellipse cx="-2" cy="42" rx="23" ry="18" fill="${a}"/><path d="M6 25c10 3 15 9 15 17s-5 14-15 17c6-10 6-24 0-34z" fill="${b}"/><circle cx="4" cy="42" r="10" fill="#062c36"/><circle cx="5" cy="41" r="4.500" fill="${eye}"/><path d="M-6 24h10v-7H-6z" fill="${SUN}"/>`;
  }

  /* a helper craft for multi-agent levels; faces right */
  const HULLS = [
    ['#ff5a3c', '#c93a20'],
    ['#8ff5dc', '#4fc9b3'],
    ['#ffd166', '#e0a92e'],
    ['#ff9fb2', '#d9708a'],
  ];
  const scout = (k = 0) => {
    const [a, b] = HULLS[k % 4];
    return `<svg class="scout" viewBox="-40 8 78 58" aria-hidden="true">${droneBody('#fff', a, b)}<path d="M21 36l12-6v24l-12-6z" fill="#fff1b8" opacity=".6"/></svg>`;
  };

  /* ── Captain Walrus: calm, doubt, cross or asleep ── */
  function captain(mood = 'calm') {
    const E = {
      calm: '<circle cx="60" cy="70" r="5.500"/><circle cx="100" cy="70" r="5.500"/><path d="M50 58q9-6 18-1M92 57q9-5 18 1" class="b"/>',
      doubt:
        '<circle cx="60" cy="71" r="5.500"/><circle cx="100" cy="71" r="5.500"/><path d="M50 62h19M91 53q10-8 20-1" class="b"/>',
      cross:
        '<circle cx="61" cy="73" r="5.500"/><circle cx="99" cy="73" r="5.500"/><path d="M48 56l23 10M112 56l-23 10" class="b"/>',
      asleep: '<path d="M50 70q10 7 20 0M90 70q10 7 20 0" class="b"/>',
    };
    return `<svg class="walrus" viewBox="0 -14 160 176" aria-hidden="true"><path d="M8 162c0-36 28-52 72-52s72 16 72 52z" fill="#0d3f5e"/><path d="M100 111c32 5 52 20 52 51h-40z" fill="#082c44"/><path d="M80 112l-24 18 24 32 24-32z" fill="${FOAM}"/><g fill="${SUN}"><circle cx="46" cy="146" r="4.500"/><circle cx="114" cy="146" r="4.500"/></g>
<path d="M30 80c0-34 20-58 50-58s50 24 50 58c0 30-20 48-50 48S30 110 30 80z" fill="#b37a60"/><path d="M104 30c17 8 26 26 26 50 0 30-20 48-50 48 32-14 40-64 24-98z" fill="#93604a"/>
<g fill="#2a1a20" stroke="none">${E[mood].replace(/class="b"/g, 'fill="none" stroke="#2a1a20" stroke-width="5" stroke-linecap="round"')}</g>
<path d="M66 104l3 34 10-32zM94 104l-3 34-10-32z" fill="${FOAM}"/><ellipse cx="62" cy="96" rx="25" ry="18" fill="#e0b098"/><ellipse cx="98" cy="96" rx="25" ry="18" fill="#c8927a"/><ellipse cx="80" cy="82" rx="12" ry="8" fill="#3b2230"/><ellipse cx="76" cy="79" rx="4" ry="2" fill="#fff" opacity=".6"/>
<g fill="#5a3a34"><circle cx="50" cy="94" r="1.800"/><circle cx="58" cy="100" r="1.800"/><circle cx="66" cy="93" r="1.800"/><circle cx="94" cy="93" r="1.800"/><circle cx="102" cy="100" r="1.800"/><circle cx="110" cy="94" r="1.800"/></g><path d="M40 94l-22-6M41 101l-23 3M120 94l22-6M119 101l23 3" stroke="${FOAM}" stroke-width="2.500" stroke-linecap="round"/>
<g transform="translate(0 -15)"><path d="M28 40C26 16 50 6 80 6s54 10 52 34l-8 10H36z" fill="${FOAM}"/><path d="M106 10c18 5 27 14 26 30l-8 10H96c10-12 14-26 10-40z" fill="#e6d3b8"/><path d="M34 40h92v13H34z" fill="#0d3f5e"/><path d="M42 52h76c-4 9-20 12-38 12s-34-3-38-12z" fill="#06263a"/><circle cx="80" cy="37" r="11" fill="${SUN}"/><path d="M80 30v13M74 38q6 8 12 0M76 33h8" stroke="#0d3f5e" stroke-width="2.600" fill="none" stroke-linecap="round"/></g>
${mood === 'asleep' ? `<g fill="none" stroke="${FOAM}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" class="zz"><path d="M134 62h13l-13 13h13M146 36h9l-9 10h9"/></g>` : ''}</svg>`;
  }

  /* ── Judge Crab: sure or puzzled ── */
  function crab(mood = 'sure') {
    const curl = [
      [40, 58],
      [35, 74],
      [38, 90],
      [120, 58],
      [125, 74],
      [122, 90],
      [52, 46],
      [66, 40],
      [80, 38],
      [94, 40],
      [108, 46],
    ];
    return `<svg class="crab" viewBox="0 0 160 150" aria-hidden="true"><path d="M44 116l-20 18M54 124l-12 20M116 116l20 18M106 124l12 20" stroke="#a82c14" stroke-width="9" stroke-linecap="round"/>
<g class="clawL"><path d="M38 96C22 92 16 78 20 62" fill="none" stroke="${RED}" stroke-width="12" stroke-linecap="round"/><path d="M20 66C4 62-2 44 6 28c4 8 9 11 15 11-2-9 3-17 12-19 6 16 4 38-13 46z" fill="${CORAL}"/></g>
<g class="clawR"><path d="M122 96c14-2 20-12 20-26" fill="none" stroke="${DEEP}" stroke-width="12" stroke-linecap="round"/><path d="M142 72c-12-6-16-20-8-34 4 7 8 9 13 8 0-8 4-13 11-14 4 14 0 34-16 40z" fill="${RED}"/><path d="M118 30l34 14" stroke="#8a4b22" stroke-width="7" stroke-linecap="round"/><rect x="104" y="14" width="20" height="28" rx="4" fill="#b87333" transform="rotate(22 114 28)"/></g>
<path d="M62 60V36M98 60V36" stroke="${RED}" stroke-width="7"/><path d="M28 96c0-28 22-42 52-42s52 14 52 42c0 22-22 34-52 34s-52-12-52-34z" fill="${CORAL}"/><path d="M108 59c15 6 24 18 24 37 0 22-22 34-52 34 34-10 42-44 28-71z" fill="${RED}"/>
<g fill="${FOAM}">${curl.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join('')}</g><g fill="none" stroke="#dcc8a8" stroke-width="2.500">${curl.map(([x, y]) => `<path d="M${x - 5} ${y + 1}a5 5 0 1 1 6 5"/>`).join('')}</g>
<circle cx="62" cy="28" r="14" fill="#fff"/><circle cx="98" cy="28" r="14" fill="#fff"/><circle cx="${mood === 'sure' ? 64 : 58}" cy="${mood === 'sure' ? 29 : 24}" r="6.500" fill="${INK}"/><circle cx="${mood === 'sure' ? 96 : 102}" cy="${mood === 'sure' ? 29 : 32}" r="6.500" fill="${INK}"/>
${mood === 'sure' ? `<path d="M64 98q16 14 32 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : `<path d="M64 104q6-8 11 0t11 0 11 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`}
<path d="M48 88l10 4M112 88l-10 4" stroke="#ff9c86" stroke-width="5" stroke-linecap="round"/></svg>`;
  }

  /* giant clam that opens on n pearls */
  function clam(n) {
    const at = (a, x, y) => [(160 + Math.cos(a) * x).toFixed(1), (150 + Math.sin(a) * y).toFixed(1)].join(' '),
      A = i => Math.PI * (1 + i / 7);
    const fan = (x, y, i0 = 0) => {
      let d = i0 ? 'M160 150L' + at(A(i0), x, y) : 'M' + at(A(0), x, y);
      for (let i = i0; i < 7; i++) d += 'Q' + at(A(i + 0.5), x * 1.13, y * 1.13) + ' ' + at(A(i + 1), x, y);
      return d + 'z';
    };
    const P = (x, y, r, k) =>
      `<g class="pop" style="--k:${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff3dd"/><path d="M${x + r * 0.3} ${y - r * 0.95}a${r} ${r} 0 0 1-${r * 0.9} ${r * 1.75}a${r} ${r} 0 0 0 ${r * 1.6}-${r * 0.8}a${r} ${r} 0 0 0-${r * 0.7}-${r * 0.95}z" fill="#ffb3a1"/><circle cx="${x - r * 0.33}" cy="${y - r * 0.36}" r="${r * 0.27}" fill="#fff"/></g>`;
    return `<svg class="clam" viewBox="0 0 320 236" role="img" aria-label="${n} of 3 pearls"><g class="rays" fill="#fff3c9">${[-78, -56, -34, -12, 12, 34, 56, 78].map(a => `<path d="M160 150l-13-250h26z" transform="rotate(${a} 160 150)"/>`).join('')}</g>
<g class="lid"><path d="${fan(142, 128)}" fill="#8a3357"/><path d="${fan(127, 113)}" fill="#ffc6cf"/><path d="${fan(127, 113, 4)}" fill="#f7a6b6"/><g fill="none" stroke="#e58aa0" stroke-width="5" stroke-linecap="round">${[1, 2, 3, 4, 5, 6].map(i => `<path d="M${at(A(i), 52, 46)}L${at(A(i), 116, 103)}"/>`).join('')}</g></g>
<ellipse cx="160" cy="152" rx="138" ry="16" fill="#4a1a38"/><ellipse cx="160" cy="166" rx="116" ry="24" fill="#ff7d95"/><path d="M196 144c44 4 80 12 80 22 0 13-52 24-116 24 34-10 46-28 36-46z" fill="#dc5a78"/>
${[
  [98, 142, 23],
  [160, 132, 30],
  [222, 142, 23],
]
  .map((a, i) =>
    i < n ? P(...a, i) : `<ellipse cx="${a[0]}" cy="${a[1] + 12}" rx="${a[2] - 5}" ry="7" fill="#a83a58"/>`,
  )
  .join('')}
<path d="M22 152q17 16 34.500 0t34.500 0 34.500 0 34.500 0 34.500 0 34.500 0 34.500 0 34.500 0c4 52-62 80-138 80S18 204 22 152z" fill="#c65b7c"/><path d="M194.500 152q17 16 34.500 0t34.500 0 34.500 0c4 46-46 72-110 78 24-20 36-48 41-78z" fill="#a3436a"/><g fill="none" stroke="#e79ab4" stroke-width="7" stroke-linecap="round" opacity=".6"><path d="M70 176q14 26 44 40M116 180q8 24 22 38M160 180v40M204 180q-8 24-22 38M250 176q-14 26-44 40"/></g></svg>`;
  }

  const GEAR = [
    `<path d="M4 24h56v15H4z" fill="${INK}"/><path d="M9 32h15v21H9zM43 32h13v15H43z" fill="${SUN}"/><path d="M17 32h7v21h-7z" fill="${GOLD}"/><path d="M25 21h16v21H25z" fill="${SUN}"/><path d="M30 27h6v9h-6z" fill="${INK}"/>`,
    `<path d="M9 26a11 11 0 0 1 22 0v20a11 11 0 0 1-22 0z" fill="${SUN}"/><path d="M33 26a11 11 0 0 1 22 0v20a11 11 0 0 1-22 0z" fill="${GOLD}"/><path d="M9 28h22M33 28h22M9 45h22M33 45h22" stroke="${INK}" stroke-width="4"/><path d="M15 9h10v7H15zM39 9h10v7H39z" fill="#cfe3e0"/><path d="M20 9V5h24v4" fill="none" stroke="${INK}" stroke-width="3.500"/>`,
    `<path d="M4 25h22l9-8v30l-9-8H4z" fill="${FOAM}"/><path d="M35 17v30l-9-8V25z" fill="${SUN}"/><path d="M35 17L62 4v56L35 47z" fill="#fff1b8" opacity=".65"/><path d="M8 39h9v14H8z" fill="${INK}"/>`,
    `<g transform="translate(33 -10) scale(1.02)">${droneBody('#8ff5dc')}</g>`,
    `<path d="M8 52L3 16l16 13L32 7l13 22 16-13-5 36z" fill="${SUN}"/><path d="M45 29l16-13-5 36H38c6-6 9-14 7-23z" fill="${GOLD}"/><circle cx="32" cy="38" r="6" fill="${CORAL}"/><circle cx="4" cy="14" r="4" fill="${CORAL}"/><circle cx="60" cy="14" r="4" fill="${RED}"/><circle cx="32" cy="6" r="4" fill="${CORAL}"/>`,
  ];
  const gearArt = i => `<svg class="gear" viewBox="0 0 64 64" aria-hidden="true">${GEAR[i]}</svg>`;

  /* only the helmet, for small places */
  const bust = (mood = 'idle', core = 'mint') =>
    pip(mood, core, 0)
      .replace('viewBox="-34 -46 268 296"', 'viewBox="30 2 140 142"')
      .replace('class="pip', 'class="pip bust')
      .replace(' role="img" aria-label="Pip the diver"', ' aria-hidden="true"');

  /* a core on its own: the ball of light that goes into the helmet */
  const orb = k =>
    `<svg class="orb" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="${CORES[k][0]}"/><path d="M37 3a28 28 0 0 1 0 54c16-14 16-40 0-54z" fill="${CORES[k][2]}"/><g fill="${INK}"><ellipse cx="21" cy="28" rx="4" ry="5.200"/><ellipse cx="39" cy="28" rx="4" ry="5.200"/></g><path d="M24 39q6 6 12 0" fill="none" stroke="${INK}" stroke-width="3.600" stroke-linecap="round"/><circle cx="17" cy="15" r="4.500" fill="#fff" opacity=".9"/></svg>`;

  /* cracked glass, drawn from the corner at 0,0 */
  const crack = () =>
    `<svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMinYMin meet"><g fill="none" stroke="#fff" stroke-linejoin="round"><path d="M0 0l58 34-8 54 62 38-6 62 66 46M58 34l74 4 44-26 70 34 62-10M50 88L6 128l14 66M112 126l86 6 40 44 84-6M132 38l-20 88M198 132l28-72" stroke-width="3" opacity=".9"/><path d="M58 34l54 92M50 88l82-50M106 188l92-56M6 128l106-2" stroke-width="1.500" opacity=".6"/></g><path d="M58 34l74 4-20 88-62-38zM132 38l44-26 50 48-28 72-86-6z" fill="#fff" opacity=".1"/></svg>`;

  /* hull points, as small helmets */
  const helm = on =>
    `<svg class="helm${on ? ' on' : ''}" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M3 15a11 11 0 0 1 22 0v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="${on ? CORAL : '#33525c'}"/><circle cx="14" cy="14" r="6.500" fill="${on ? SUN : '#1d3a44'}"/><circle cx="14" cy="14" r="4.200" fill="#062c36"/>${on ? '<path d="M11.500 13q.6-2 2.500-2.300" stroke="#fff" stroke-width="1.500" fill="none" stroke-linecap="round"/>' : '<path d="M8 3l5 8-3 4 6 3-2 6" stroke="#8fb0b4" stroke-width="1.800" fill="none"/>'}</svg>`;

  Object.assign(g, { CORES, pip, bust, orb, captain, crab, scout, clam, crack, helm, gearArt });
})(globalThis);

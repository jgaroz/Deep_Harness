/* The world behind everything: one tall ocean of cut paper, drawn on a canvas and seen through a camera.
   World y grows downwards: S = water line, A = top of zone 0, B = height of a zone, H = total height. */
(function (g) {
  const cv = document.getElementById('sea'),
    c = cv.getContext('2d'),
    calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0,
    V = 0,
    R = 1,
    H = 6000,
    S = 400,
    A = 700,
    B = 1000,
    cam = 0,
    goal = null,
    t = 0,
    last = 0,
    dirty = true;
  const INK = '#07313b',
    FOAM = '#fffaf0',
    CORAL = '#ff5a3c',
    RED = '#d9422a',
    SUN = '#ffd166',
    GOLD = '#e0a92e';

  /* ── color: every zone has its own sheet of water ── */
  const RAMP = [
    [
      [84, 206, 200],
      [26, 146, 168],
    ],
    [
      [20, 122, 160],
      [18, 88, 140],
    ],
    [
      [42, 80, 158],
      [24, 46, 104],
    ],
    [
      [80, 52, 134],
      [44, 26, 80],
    ],
    [
      [122, 36, 60],
      [58, 16, 32],
    ],
  ];
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
    rgb = (a, o = 1) => `rgba(${a.map(Math.round).join()},${o})`;
  const edge = z => A + B * z - 96,
    zoneAt = y => {
      let z = 0;
      while (z < 4 && y > edge(z + 1)) z++;
      return z;
    };
  function water(y) {
    const z = zoneAt(y),
      a = z ? edge(z) : S,
      b = z < 4 ? edge(z + 1) : H;
    return mix(RAMP[z][0], RAMP[z][1], cl((y - a) / (b - a)));
  }

  const rnd = s => {
    const x = Math.sin(s * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const noise = (x, s) => {
    const i = Math.floor(x),
      f = x - i,
      u = f * f * (3 - 2 * f);
    return rnd(i + s * 57) * (1 - u) + rnd(i + 1 + s * 57) * u;
  };
  function path(fn, fill) {
    c.beginPath();
    fn();
    c.fillStyle = fill;
    c.fill();
  }
  const P2 = {}; /* cached svg paths */
  const f = (d, fill) => {
    c.fillStyle = fill;
    c.fill(P2[d] || (P2[d] = new Path2D(d)));
  };
  const l = (d, col, w) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.stroke(P2[d] || (P2[d] = new Path2D(d)));
  };
  const dot = (x, y, r, col) => path(() => c.arc(x, y, Math.max(0, r), 0, 7), col);
  const oval = (x, y, a, b, col, q = 0) => path(() => c.ellipse(x, y, a, b, q, 0, 7), col);
  function at(x, y, s, r, fn) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    c.scale(s[0] ?? s, s[1] ?? s);
    fn();
    c.restore();
  }
  function glow(x, y, r, col, a) {
    const q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, rgb(col, a));
    q.addColorStop(1, rgb(col, 0));
    c.fillStyle = q;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* svg characters reused as sprites */
  const SPR = {};
  function sprite(name, svg, w, h) {
    const im = new Image();
    im.onload = () => {
      const o = document.createElement('canvas');
      o.width = w * 2;
      o.height = h * 2;
      o.getContext('2d').drawImage(im, 0, 0, w * 2, h * 2);
      SPR[name] = [o, w, h];
      dirty = true;
    };
    im.src =
      'data:image/svg+xml,' +
      encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `));
  }
  const put = (n, x, y, k = 1) => {
    const s = SPR[n];
    if (s)
      c.drawImage(
        s[0],
        x - (s[1] * Math.abs(k)) / 2,
        y - (s[2] * Math.abs(k)) / 2,
        s[1] * Math.abs(k),
        s[2] * Math.abs(k),
      );
  };
  if (g.captain) {
    sprite('captain', captain('calm'), 58, 64);
    sprite('crab', crab('sure'), 96, 90);
    [0, 1, 2, 3].forEach(i => sprite('sub' + i, scout(i), 78, 58));
    sprite('bottle', PROP.bottle(''), 36, 63);
  }

  /* ── the lamp: follows the pointer, or rests on Pip ── */
  const lamp = { x: 0, y: 0, tx: 0, ty: 0, free: true, home: null };
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerType === 'touch') return;
      lamp.free = false;
      lamp.tx = e.clientX;
      lamp.ty = e.clientY;
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    lamp.free = true;
  });
  const near = (x, y, r) => {
    const d = Math.hypot(x - lamp.x, y - lamp.y);
    return d < r ? 1 - d / r : 0;
  };

  /* ── lettering: ink above the water, foam and refraction below it ── */
  let title = null,
    face = '"Arial Black", sans-serif';
  document.fonts
    ?.load?.('100px "Bowlby One"', 'DEPHARNS')
    .then(a => {
      if (a.length) {
        face = '"Bowlby One", "Arial Black", sans-serif';
        lettering();
      }
    })
    .catch(() => {});
  function lettering() {
    if (!W) return;
    const o = document.createElement('canvas'),
      q = o.getContext('2d'),
      slim = W < 720;
    q.font = '100px ' + face;
    const left = Math.max(W * 0.05, 18) - 4,
      want = slim ? W - 78 - left : Math.min(W * 0.56, 860),
      size = Math.min((want / q.measureText('HARNESS').width) * 100, slim ? Math.min(110, V * 0.135) : V * 0.25);
    q.font = `${size}px ${face}`;
    const m = q.measureText('H'),
      cap = m.actualBoundingBoxAscent,
      w = q.measureText('HARNESS').width + 20,
      gap = cap * 0.2,
      h = cap * 2 + gap + 16;
    const make = (ink, side, side2) => {
      const k = document.createElement('canvas');
      k.width = w * R;
      k.height = h * R;
      const p = k.getContext('2d');
      p.scale(R, R);
      p.font = `${size}px ${face}`;
      p.textBaseline = 'alphabetic';
      const d = Math.max(3, cap * 0.07);
      for (let i = d; i > 0; i -= 0.5) {
        p.fillStyle = side;
        p.fillText('DEEP', 4 + i, 4 + cap + i);
        p.fillStyle = side2 || side;
        p.fillText('HARNESS', 4 + i, 4 + cap * 2 + gap + i);
      }
      p.fillStyle = ink;
      p.fillText('DEEP', 4, 4 + cap);
      p.fillText('HARNESS', 4, 4 + cap * 2 + gap);
      return k;
    };
    title = {
      x: left,
      w,
      h,
      cap,
      top: slim ? S + 30 : S + cap * 0.42 - cap * 2 - gap - 4,
      up: make(INK, '#ff5a3c'),
      down: make('#f4fffb', '#0c7f8c'),
    };
    dirty = true;
  }
  function drawTitle() {
    if (!title) return;
    const y = title.top - cam,
      line = Math.max(S, title.top) - cam;
    if (y + title.h < 0) return;
    const { x, w, h, up, down, cap } = title,
      cut = cl(S - title.top, 0, h),
      amp = cl(cap / 105, 0.3, 1);
    if (cut > 0) c.drawImage(up, 0, 0, up.width, cut * R, x, y, w, cut);
    for (let s = cut; s < h; s += 1.5) {
      const d = s - cut,
        n = Math.min(1.5, h - s);
      c.drawImage(
        down,
        0,
        s * R,
        down.width,
        n * R,
        x + (Math.sin(s * 0.16 + t * 2.1) * (1.5 + Math.min(d, 46) * 0.1) + Math.sin(s * 0.07 - t * 1.3) * 2.5) * amp,
        line + d * 1.04,
        w,
        n * 1.04 + 0.7,
      );
    }
  }

  /* ── creatures, drawn around 0,0 and facing right ── */
  function fish(a, b, k) {
    const w = Math.sin(k) * 4;
    path(() => {
      c.moveTo(-11, 0);
      c.lineTo(-24, -10 + w);
      c.quadraticCurveTo(-19, w * 0.5, -24, 10 + w);
    }, b);
    path(() => {
      c.moveTo(18, 0);
      c.quadraticCurveTo(4, -13, -13, 0);
      c.quadraticCurveTo(4, 13, 18, 0);
    }, a);
    path(() => {
      c.moveTo(18, 0);
      c.quadraticCurveTo(4, 13, -13, 0);
      c.quadraticCurveTo(4, 5, 18, 0);
    }, b);
    dot(10, -2.5, 2.2, '#fff');
    dot(10.6, -2.5, 1.2, INK);
  }
  function clown(k) {
    const w = Math.sin(k) * 5;
    path(() => {
      c.moveTo(-18, 0);
      c.lineTo(-34, -13 + w);
      c.quadraticCurveTo(-28, w * 0.5, -34, 13 + w);
    }, '#db6430');
    f('M26 0C14-20-12-18-20 0-12 18 14 20 26 0z', '#ff8a4c');
    f('M26 0C14 20-12 18-20 0-8 8 12 8 26 0z', '#db6430');
    f('M8-14.500c5 9 5 20 0 29l-7 .8c5-10 5-20 0-30.500zM-9-12.500c4 8 4 17 0 25l-5-3.500c3-6 3-12 0-18z', FOAM);
    dot(17, -4, 3.4, '#fff');
    dot(18, -4, 1.9, INK);
  }
  function turtle(k) {
    const q = Math.sin(k) * 0.5;
    at(-44, 12, 1, 0.3 - q * 0.5, () => f('M6-4C-14-2-32 8-40 24c18 4 36-4 46-14z', '#57a884'));
    f('M58 2C74-14 96-14 98 0c1 12-16 18-34 14z', '#7ccfa4');
    f('M64 14c18 4 35-2 34-14-6 8-22 8-36 6z', '#57a884');
    dot(86, -4, 3.6, INK);
    dot(87, -5, 1.2, '#fff');
    f('M-64 6C-52-52 44-56 64 6z', '#2f8a68');
    f('M22-38C46-32 58-16 64 6H20c12-14 12-30 2-44z', '#226c54');
    f('M-62 5h125c-14 18-108 20-125 0z', '#ffe0a6');
    f('M-34-14l10-14h16l8 14-9 13h-17zM8-16l7-13 15 2 9 13-8 12H16zM-14-34l8-6h12l6 5-6 5H-8z', '#58b488');
    at(24, 8, 1, 0.5 + q, () => f('M-12-4C-4 20-14 46-34 66 0 62 20 36 16 0z', '#7ccfa4'));
  }
  function manta(a, b, k) {
    const w = Math.sin(k) * 16;
    path(() => {
      c.moveTo(60, 0);
      c.quadraticCurveTo(30, -18, -10, -74 + w);
      c.quadraticCurveTo(-12, -30, -40, -6);
      c.lineTo(-128, 2);
      c.lineTo(-40, 6);
      c.quadraticCurveTo(-12, 30, -10, 74 - w);
      c.quadraticCurveTo(30, 18, 60, 0);
    }, a);
    path(() => {
      c.moveTo(60, 0);
      c.quadraticCurveTo(30, 18, -10, 74 - w);
      c.quadraticCurveTo(-12, 30, -40, 6);
      c.lineTo(-128, 2);
      c.closePath();
    }, b);
    path(() => {
      c.moveTo(54, -7);
      c.quadraticCurveTo(76, -14, 78, -4);
      c.lineTo(58, -2);
      c.moveTo(54, 7);
      c.quadraticCurveTo(76, 14, 78, 4);
      c.lineTo(58, 2);
    }, a);
    dot(48, -10, 2.5, '#fff');
    dot(48, 10, 2.5, '#fff');
  }
  function whale(k) {
    const w = Math.sin(k) * 14,
      a = '#2f6fb0',
      b = '#235791';
    path(() => {
      c.moveTo(-200, -6 + w * 0.4);
      c.bezierCurveTo(-226, -40 + w, -258, -58 + w, -290, -52 + w);
      c.bezierCurveTo(-276, -22 + w, -254, -2 + w, -232, 4 + w * 0.7);
      c.bezierCurveTo(-254, 18 + w, -268, 36 + w, -272, 56 + w);
      c.bezierCurveTo(-240, 52 + w, -210, 30 + w, -196, 12 + w * 0.4);
    }, b);
    path(() => {
      c.moveTo(232, 6);
      c.bezierCurveTo(226, -66, 110, -92, 6, -70);
      c.bezierCurveTo(-84, -50, -144, -22, -208, -8 + w * 0.4);
      c.lineTo(-204, 12 + w * 0.4);
      c.bezierCurveTo(-120, 40, 0, 74, 90, 68);
      c.bezierCurveTo(172, 64, 230, 48, 232, 6);
    }, a);
    path(() => {
      c.moveTo(232, 6);
      c.bezierCurveTo(196, 26, 120, 22, 66, 34);
      c.bezierCurveTo(10, 46, -60, 42, -130, 28);
      c.bezierCurveTo(-56, 58, 20, 74, 90, 68);
      c.bezierCurveTo(172, 64, 230, 48, 232, 6);
    }, '#dceaf0');
    l('M214 32C170 42 120 40 78 50M200 44c-34 8-74 8-112 14M176 54c-24 4-48 6-74 8', '#a9c6d6', 3.5);
    path(() => {
      c.moveTo(74, 44);
      c.bezierCurveTo(56, 86, 14, 112 + w, -26, 112 + w);
      c.bezierCurveTo(-10, 82, 8, 58, 24, 46);
    }, b);
    dot(156, 2, 7, FOAM);
    dot(158, 2, 4, INK);
    l('M145-10q10-6 20 0', b, 4);
    f('M60-79c20-2 40 0 58 6l-10 8c-14-6-32-8-50-7z', b);
  }
  function shark(k) {
    const w = Math.sin(k) * 9;
    path(() => {
      c.moveTo(-84, 0);
      c.lineTo(-128, -46 + w);
      c.quadraticCurveTo(-112, w * 0.4, -120, 26 + w);
    }, '#54739a');
    f('M92-2C60-30-20-32-92-2-20 26 60 26 92-2z', '#7f9dc2');
    f('M92-2C60 26-20 26-92-2-10 12 50 12 92-2z', '#e6eef4');
    f('M6-22L-14-62c20 4 40 20 48 42zM10 16l-26 38c24-2 44-14 52-34z', '#54739a');
    f('M80-26h16l6 24-6 24H80l6-24z', '#7f9dc2');
    dot(91, -20, 3, INK);
    dot(91, 16, 3, INK);
    l('M44-10v14M36-10v14M28-10v14', '#54739a', 3);
  }
  function jelly(col, dark, k) {
    const s = 1 + Math.sin(k) * 0.09;
    c.lineCap = 'round';
    for (let i = -3; i < 4; i++) {
      c.beginPath();
      c.moveTo(i * 9, 4);
      for (let j = 1; j < 8; j++) c.lineTo(i * 9 * s + Math.sin(k * 0.8 + j * 0.8 + i) * 6, 4 + j * (i % 2 ? 13 : 20));
      c.strokeStyle = i % 2 ? col : dark;
      c.globalAlpha = 0.75;
      c.lineWidth = i % 2 ? 4 : 2.5;
      c.stroke();
    }
    c.globalAlpha = 1;
    path(() => {
      c.moveTo(-40 * s, 6);
      c.bezierCurveTo(-40 * s, -50 / s, 40 * s, -50 / s, 40 * s, 6);
      for (let i = 3; i > -3; i--) c.quadraticCurveTo((i - 0.5) * 13.3 * s, 15, (i - 1) * 13.3 * s, 6);
    }, col);
    path(() => {
      c.moveTo(8, -36 / s);
      c.bezierCurveTo(30, -34 / s, 40 * s, -20, 40 * s, 6);
      c.quadraticCurveTo(33 * s, 15, 26 * s, 6);
      c.bezierCurveTo(28, -10, 22, -28, 8, -36 / s);
    }, dark);
    dot(-10, -8, 3.4, INK);
    dot(8, -8, 3.4, INK);
    l('M-5 0q4 4 8 0', INK, 2.5);
    oval(-20, -22, 6, 9, 'rgba(255,255,255,.7)', 0.7);
  }
  function angler(k) {
    const b = Math.sin(k) * 5;
    at(-100, -74, 1, 0, () => {
      c.beginPath();
      c.moveTo(98, 34);
      c.bezierCurveTo(100, -8, 142, -14, 162, 8 + b);
      c.strokeStyle = '#4b3570';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.stroke();
      f('M74 38l-8-24 20 14 6-20 18 22z', '#33224f');
      at(36, 84, [1, 1 + Math.sin(k * 2) * 0.16], 0, () => f('M2 2L-34-30c10 20 10 42 0 62z', '#33224f'));
      f('M30 86C34 44 74 24 114 30c30 4 50 20 58 42l-38 14 44 14c-12 26-42 42-80 40C58 138 26 120 30 86z', '#4b3570');
      f('M98 140c38 2 68-14 80-40l-14-5c-10 22-36 32-62 32-28 0-52-8-68-24 8 22 34 35 64 37z', '#33224f');
      f('M172 72l-38 14 44 14c-6 12-14 20-26 27-22-6-42-18-48-38 16-14 46-22 68-17z', '#150a26');
      f(
        'M115 80l5 10 6-12zM131 76l7 17 8-19zM150 72l6 15 9-15zM118 104l5-11 8 16zM133 113l3-18 11 23zM152 122l1-17 11 8z',
        FOAM,
      );
      dot(106, 58, 13, SUN);
      dot(109, 58, 6.5, '#150a26');
      l('M90 44q12-10 28 0', '#33224f', 6);
      f('M72 96c-18 2-28 12-30 28 18 2 30-6 36-18z', '#33224f');
      glow(164, 16 + b, 96, [255, 224, 150], 0.6);
      dot(164, 16 + b, 10, '#fff3cf');
    });
  }
  function squid(k) {
    c.lineCap = 'round';
    for (let i = -3; i < 4; i++) {
      c.beginPath();
      c.moveTo(-28, i * 5);
      c.bezierCurveTo(
        -62,
        i * 10,
        -92,
        i * 8 + Math.sin(k + i) * 12,
        -128 - (i % 2) * 28,
        i * 12 + Math.sin(k + i) * 18,
      );
      c.strokeStyle = i % 2 ? '#ff9fb2' : '#d9708a';
      c.lineWidth = 8;
      c.stroke();
    }
    f('M100 0C82-46 60-46 40-34v68C60 46 82 46 100 0z', '#d9708a');
    f('M96 0C44-36-14-28-38-18c-8 10-8 26 0 36 24 10 82 18 134-18z', '#ff9fb2');
    f('M96 0C44 36-14 28-38 18c-4-5-6-11-6-18C0 14 50 14 96 0z', '#d9708a');
    dot(-20, -4, 10, '#fff');
    dot(-23, -3, 5, INK);
  }
  function snail(k) {
    /* the snailfish, the deepest fish ever filmed */
    const w = Math.sin(k) * 8;
    path(() => {
      c.moveTo(40, -2);
      c.bezierCurveTo(34, -26, 2, -24, -14, -12);
      c.bezierCurveTo(-46, -4 + w, -70, w, -104, -4 - w);
      c.bezierCurveTo(-70, 10 + w, -40, 12 + w, -10, 16);
      c.bezierCurveTo(16, 24, 40, 18, 40, -2);
    }, '#ffd3cf');
    path(() => {
      c.moveTo(40, -2);
      c.bezierCurveTo(26, 12, -20, 8, -104, -4 - w);
      c.bezierCurveTo(-70, 10 + w, -40, 12 + w, -10, 16);
      c.bezierCurveTo(16, 24, 40, 18, 40, -2);
    }, '#f2a7a9');
    dot(24, -8, 3.4, INK);
    l('M28 4q5 1 8-2', INK, 2.5);
    f('M6 4c-6 10-16 14-26 14 2-8 10-16 20-18z', '#e58b92');
  }
  function octopus(k, X, Y) {
    const w = i => Math.sin(k + i) * 8;
    c.lineCap = 'round';
    for (const i of [-3, -2, -1, 1, 2, 3]) {
      c.beginPath();
      c.moveTo(i * 11, 26);
      c.bezierCurveTo(i * 26, 70, i * 44 + w(i), 40, i * 40 + w(i), 78 - Math.abs(i) * 6);
      c.quadraticCurveTo(i * 40 + w(i) + i * 2, 96 - Math.abs(i) * 6, i * 32 + w(i), 88 - Math.abs(i) * 5);
      c.strokeStyle = i % 2 ? '#ff9c6e' : '#db6a44';
      c.lineWidth = 15;
      c.stroke();
    }
    f('M-46-14C-46-60-20-80 0-80s46 20 46 66C46 6 36 24 20 36h-40C-36 24-46 6-46-14z', '#ff9c6e');
    f('M12-78c20 6 34 28 34 64 0 20-10 38-26 50H4C28 8 30-46 12-78z', '#db6a44');
    dot(-16, -14, 14, '#fff');
    dot(18, -14, 14, '#fff');
    const dx = cl((lamp.x - X) / 90, -6, 6),
      dy = cl((lamp.y - Y) / 90, -6, 6);
    dot(-16 + dx, -14 + dy, 7, INK);
    dot(18 + dx, -14 + dy, 7, INK);
    l('M-8 12q9 7 18 0', INK, 4);
    oval(-20, -50, 11, 7, 'rgba(255,255,255,.55)', -0.5);
  }

  /* z = zone, q = 0..1 down the zone, x = 0..1 across, v = drift, p = parallax, s = scale */
  const LIFE = [],
    life = (z, q, x, v, p, s, d, o = {}) => LIFE.push({ z, q, x, v, p, s, d, ...o });
  for (let i = 0; i < 18; i++)
    life(
      0,
      0.1 + rnd(i) * 0.13,
      0.35 + rnd(i + 9) * 0.3,
      0.016,
      1,
      0.6 + rnd(i + 3) * 0.5,
      k => (i % 4 ? fish('#ffd166', '#e0a92e', k * 8 + i) : fish('#fffaf0', '#e8cfae', k * 8 + i)),
      { shy: 1 },
    );
  for (let i = 0; i < 11; i++)
    life(
      0,
      0.74 + rnd(i + 40) * 0.13,
      0.35 + rnd(i + 49) * 0.24,
      -0.013,
      1,
      0.55 + rnd(i + 43) * 0.45,
      k => fish('#ff8f70', '#d9653f', k * 7 + i),
      { shy: 1 },
    );
  life(0, 0.5, 0.1, 0.0065, 0.9, 0.95, k => turtle(k * 1.6), { bob: 10 });
  life(0, 0.97, 0.7, -0.008, 0.8, 0.8, k => manta('#2b86a8', '#1d6c8c', k * 1.3));
  life(1, 0.74, 0.1, 0.0055, 0.62, 1.15, k => whale(k * 0.9));
  life(1, 0.5, 0.8, -0.009, 0.85, 0.8, k => shark(k * 2.4));
  for (let i = 0; i < 24; i++)
    life(
      1,
      0.82 + rnd(i + 70) * 0.1,
      0.4 + rnd(i + 79) * 0.25,
      -0.018,
      0.95,
      0.4 + rnd(i + 73) * 0.3,
      k => fish('#a9dcff', '#5fa9d6', k * 10 + i),
      { shy: 1 },
    );
  [
    [2, 0.1, 0.52, 0.8, 0],
    [2, 0.3, 0.92, 1.15, 1],
    [2, 0.5, 0.47, 0.7, 1],
    [2, 0.93, 0.46, 1, 0],
    [3, 0.1, 0.93, 0.9, 1],
  ].forEach(([z, q, x, s, i], n) =>
    life(
      z,
      q,
      x,
      0,
      0.92,
      s,
      k => {
        glow(0, 0, 110, i ? [255, 159, 178] : [143, 245, 220], 0.32);
        i ? jelly('#ff9fb2', '#d9708a', k * 1.5 + n) : jelly('#8ff5dc', '#4fc9b3', k * 1.5 + n);
      },
      { bob: 26, r: 0.1 },
    ),
  );
  life(2, 0.74, 0.2, 0.006, 1, 1, k => angler(k * 1.5));
  life(3, 0.5, 0.5, 0.007, 0.85, 0.95, k => squid(k * 2));
  life(4, 0.42, 0.8, -0.0045, 1, 0.7, k => angler(k * 1.7 + 2));
  life(4, 0.7, 0.3, 0.006, 1, 0.9, k => snail(k * 3));
  life(4, 0.82, 0.7, -0.005, 1, 0.65, k => snail(k * 3 + 2));
  [
    [0.36, 0.5, 0.01, 0],
    [0.44, 0.9, -0.012, 2],
    [0.7, 0.4, 0.009, 1],
    [0.9, 0.8, -0.01, 3],
  ].forEach(([q, x, v, i]) =>
    life(
      3,
      q,
      x,
      v,
      1,
      0.85,
      () => {
        path(() => {
          c.moveTo(30, -7);
          c.lineTo(230, -54);
          c.lineTo(230, 48);
          c.lineTo(30, 9);
        }, 'rgba(255,241,184,.13)');
        put('sub' + i, 0, 0);
      },
      { bob: 8 },
    ),
  );

  /* ── places, drawn from the left wall at 0,0 with y going up ── */
  const ledge = (w, h, a, b) => {
    path(() => {
      c.moveTo(-40, -6);
      c.quadraticCurveTo(w * 0.3, -20, w * 0.55, -4);
      c.quadraticCurveTo(w * 0.8, 6, w, 2);
      c.quadraticCurveTo(w * 0.96, h * 0.3, w * 0.7, h * 0.42);
      c.quadraticCurveTo(w * 0.4, h * 0.6, -40, h);
    }, b);
    path(() => {
      c.moveTo(-40, -8);
      c.quadraticCurveTo(w * 0.3, -22, w * 0.55, -6);
      c.quadraticCurveTo(w * 0.8, 4, w, 0);
      c.quadraticCurveTo(w * 0.8, 26, w * 0.5, 22);
      c.quadraticCurveTo(w * 0.2, 18, -40, 40);
    }, a);
  };
  function branch(x, y, len, dir, w, col, sway) {
    const ex = x + Math.cos(dir + sway) * len,
      ey = y + Math.sin(dir + sway) * len;
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(ex, ey);
    c.stroke();
    if (w > 6) {
      branch(ex, ey, len * 0.74, dir - 0.5, w * 0.74, col, sway);
      branch(ex, ey, len * 0.74, dir + 0.42, w * 0.74, col, sway);
    }
  }
  const PLACE = [
    {
      z: 0,
      q: 0.84,
      d(k) {
        /* reef */
        const sw = Math.sin(k * 0.9) * 0.03;
        f('M30 0C20-90 60-170 118-168s92 84 76 168z', '#a98be0');
        f('M118-168c58 2 92 84 76 168h-44c14-60 6-126-32-168z', '#7f61b8');
        l('M112 0V-140M112-30L64-110M112-40l52-76M112-60L88-140M112-64l28-74', '#7f61b8', 5);
        branch(40, 0, 52, -1.7, 17, '#d9566f', sw * 1.2);
        branch(34, 0, 52, -1.8, 17, '#ff7f93', sw);
        ledge(470, 170, '#ffd9a0', '#dfa066');
        f('M196 0c0-44 30-66 64-66s66 22 66 66z', '#ffd166');
        f('M272-65c32 4 54 26 54 65h-40c6-24 2-48-14-65z', '#e0a92e');
        l('M214-8c4-22 14-34 26-40M236-2c0-24 10-40 24-50M262 0c-2-20 2-40 10-54M288-2c0-18-2-34-10-46', '#e0a92e', 4);
        [
          [346, 66, 26],
          [374, 92, 28],
          [404, 54, 24],
        ].forEach(([x, h, w]) => {
          path(() => c.roundRect(x, -h, w, h + 6, [w / 2, w / 2, 4, 4]), '#ff8a4c');
          path(() => c.roundRect(x + w * 0.55, -h + 4, w * 0.45, h, [w / 2, w / 2, 4, 4]), '#db6430');
          oval(x + w / 2, -h + 7, w * 0.32, 5, '#8a3357');
        });
        for (let i = -4; i < 5; i++) {
          c.strokeStyle = i % 2 ? '#8ff5dc' : '#4fc9b3';
          c.lineWidth = 10;
          c.beginPath();
          c.moveTo(150 + i * 7, 0);
          c.quadraticCurveTo(150 + i * 11, -26, 150 + i * 13 + Math.sin(k * 1.5 + i) * 7, -46 - (4 - Math.abs(i)) * 6);
          c.stroke();
        }
        at(
          160 + Math.sin(k * 0.7) * 40,
          -96 + Math.sin(k * 1.3) * 9,
          [Math.cos(k * 0.7) < 0 ? -0.8 : 0.8, 0.8],
          0,
          () => clown(k * 9),
        );
        f('M440-14l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z', CORAL);
      },
    },
    {
      z: 1,
      q: 0.93,
      d(k, s, y) {
        /* kelp forest and octopus */
        for (let i = 0; i < 11; i++) kelp(14 + i * 40 + rnd(i) * 16, 0, 250 + rnd(i + 5) * 330, i, k, i % 3 === 0);
        ledge(480, 180, '#3aa79a', '#1f7a7e');
        at(310, -76, 0.9, 0, () => octopus(k * 1.1, 310 * s, y - 80 * s));
        for (let i = 0; i < 5; i++) kelp(30 + i * 34, 4, 90 + rnd(i + 25) * 110, i + 4, k, true);
        put('bottle', 432, -22, 0.8);
      },
    },
    {
      z: 2,
      q: 0.88,
      d(k) {
        /* wreck */
        l('M132-60L96-300M244-70l26-190', '#33418a', 12);
        f('M98-292l96 34-84 40zM268-246l-62 26 54 30z', '#5d6fc0');
        l('M96-300l150 190M270-250L330-90', '#5d6fc0', 3);
        f('M-40-40L40-96l330 12c40 0 60-20 70-52l18 6C452-60 430 0 380 18H-40z', '#2c397c');
        f('M-40-40L40-96l330 12c40 0 60-20 70-52l18 6c-2 22-8 42-18 60C330-34 120-48-40-6z', '#4759ab');
        l('M-20-30C120-52 300-40 420-58', '#8494dc', 4);
        f('M150-86l10-44h90l14 48z', '#5d6fc0');
        f('M210-130h40l14 48h-40z', '#4759ab');
        const lit = Math.sin(k * 7) > -0.82 && Math.sin(k * 2.3) > -0.6;
        for (let i = 0; i < 6; i++) {
          dot(40 + i * 56, -36 - i * 2, 13, SUN);
          dot(40 + i * 56, -36 - i * 2, 9, i === 3 && lit ? '#fff1b8' : '#141b42');
        }
        if (lit) glow(208, -42, 70, [255, 225, 140], 0.4);
        f('M296-26l30-10 14 20 26-6 10 24-60 20-30-12z', '#101637');
        f('M182-128h16v-22h26v22', '#33418a');
        ledge(520, 190, '#3f56a6', '#273a80');
        f('M430-2c0-24 14-34 34-34s34 10 34 34z', '#a05a2c');
        f('M430-2h68v24h-68z', '#7c4120');
        dot(450, -4, 7, SUN);
        dot(464, -8, 8, SUN);
        dot(478, -4, 7, GOLD);
      },
    },
    {
      z: 3,
      q: 0.86,
      d(k) {
        /* deep station */
        l('M70 0V-40M150 0V-40M250 0V-40M400 0V-40', '#5a4a94', 12);
        l('M120-70H380', '#8a7cc8', 28);
        l('M120-62H380', '#6a5ba6', 12);
        l('M262-150V-268M262-236l22-18', '#cfc8f2', 5);
        const on = Math.sin(k * 3) > 0;
        if (on) glow(262, -272, 60, [255, 90, 60], 0.7);
        dot(262, -272, 7, on ? '#ffb7a6' : CORAL);
        const dome = (x, r, lamp) => {
          path(() => {
            c.arc(x, -36, r, Math.PI, 0);
            c.closePath();
          }, '#c3bbee');
          path(() => {
            c.moveTo(x + r * 0.25, -36 - r * 0.97);
            c.arc(x, -36, r, -1.32, 0);
            c.lineTo(x + r * 0.45, -36);
            c.quadraticCurveTo(x + r * 0.75, -36 - r * 0.6, x + r * 0.25, -36 - r * 0.97);
          }, '#9489cc');
          path(() => c.roundRect(x - r - 8, -44, r * 2 + 16, 18, 6), CORAL);
          path(() => c.roundRect(x + r * 0.4, -44, r * 0.6 + 8, 18, [0, 6, 6, 0]), RED);
          lamp.forEach(([a, b, s]) => {
            glow(x + a, b, s * 3, [255, 214, 120], 0.35);
            dot(x + a, b, s + 4, INK);
            dot(x + a, b, s, SUN);
          });
        };
        dome(84, 58, [
          [-22, -62, 9],
          [14, -62, 9],
        ]);
        dome(262, 122, [
          [-60, -76, 14],
          [0, -76, 14],
          [60, -76, 14],
          [-28, -120, 11],
          [28, -120, 11],
        ]);
        dome(414, 46, [[-6, -58, 9]]);
        ledge(520, 190, '#8a63bd', '#5f3f94');
        f('M470-6l10-40 12 40zM484-4l16-26 8 28z', '#8ff5dc');
        f('M484-22l6 18h-4zM500-30l8 28h-8z', '#4fc9b3');
        glow(488, -24, 60, [143, 245, 220], 0.35);
      },
    },
    {
      z: 4,
      q: 0.52,
      d(k) {
        /* whale fall */
        for (let i = 0; i < 9; i++) {
          const x = 60 + i * 38,
            h = 130 - Math.abs(i - 3.5) * 17;
          c.lineCap = 'round';
          c.strokeStyle = '#c79c94';
          c.lineWidth = 12;
          c.beginPath();
          c.moveTo(x, -h);
          c.bezierCurveTo(x + 44, -h * 0.9, x + 40, -h * 0.2, x + 10, 0);
          c.stroke();
          c.strokeStyle = '#f6dfd2';
          c.lineWidth = 10;
          c.beginPath();
          c.moveTo(x, -h);
          c.bezierCurveTo(x - 24, -h * 0.8, x - 30, -h * 0.2, x - 6, 4);
          c.stroke();
        }
        l('M20-70C100-146 260-166 400-40', '#f6dfd2', 18);
        l('M24-62C104-138 260-158 402-32', '#c79c94', 5);
        f('M392-60c30-22 78-16 98 14 4 14-6 22-20 22-24 14-60 18-82 6z', '#f6dfd2');
        f('M398-28c30 8 66 2 92-14 2 12-8 18-20 18-24 14-60 18-76 4z', '#c79c94');
        dot(430, -42, 9, '#3a0f1d');
        ledge(530, 190, '#a84a3e', '#702a30');
        if (SPR.crab) put('crab', 236 + Math.sin(k * 0.5) * 60, -30 + Math.abs(Math.sin(k * 5)) * -3, 0.74);
      },
    },
  ];
  function kelp(x, y, L, i, k, hi) {
    const a = hi ? '#46bcae' : '#1d8a92',
      b = hi ? '#2a978f' : '#136f7c',
      n = Math.round(L / 34);
    let px = x,
      py = y;
    c.lineCap = 'round';
    for (let j = 1; j <= n; j++) {
      const nx = x + Math.sin(k * 0.7 + j * 0.45 + i) * j * 2.7,
        ny = y - (L * j) / n;
      c.strokeStyle = b;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(nx, ny);
      c.stroke();
      const s = j % 2 ? 1 : -1;
      oval(nx + s * 15, ny - 4, 18, 6.5, s > 0 ? a : b, -s * 0.5);
      px = nx;
      py = ny;
    }
    oval(px, py - 14, 6, 17, a);
  }

  /* ── layers ── */
  function wave(y, j, fill, bottom) {
    path(() => {
      c.moveTo(0, bottom);
      for (let x = 0; x <= W + 24; x += 24)
        c.lineTo(x, y + Math.sin(x * 0.0065 + j * 1.9 + t * 0.25) * 15 + Math.sin(x * 0.017 - t * 0.2 + j * 3) * 6);
      c.lineTo(W + 24, bottom);
    }, fill);
  }
  function sea() {
    for (let z = 0; z < 5; z++) {
      const a = (z ? edge(z) : S) - cam,
        b = Math.min(V + 2, (z < 4 ? edge(z + 1) : H) - cam + 90),
        full = (z < 4 ? edge(z + 1) : H) - cam;
      if (full < -20 || a > V + 70) continue;
      const q = c.createLinearGradient(0, a, 0, full);
      q.addColorStop(0, rgb(RAMP[z][0]));
      q.addColorStop(1, rgb(RAMP[z][1]));
      if (!z) {
        c.fillStyle = q;
        c.fillRect(0, Math.max(0, a - 6), W, b - Math.max(0, a - 6));
      } else
        for (let j = 0; j < 3; j++)
          wave(a - 60 + j * 30, j + z, j < 2 ? rgb(mix(RAMP[z - 1][1], RAMP[z][0], (j + 1) / 3)) : q, b);
    }
  }
  function sky() {
    const y = S - cam;
    if (y < -30) return;
    const x = W * (W < 720 ? 0.62 : 0.8),
      r = cl(Math.min(W, V) * 0.12, 46, 104),
      sy = y - r * (W < 720 ? 1.5 : 1.25);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, Math.max(0, y + 8));
    c.clip();
    c.fillStyle = '#ff8b70';
    c.fillRect(0, 0, W, y + 8);
    ['#ff9b7c', '#ffad88', '#ffc096', '#ffd2a7', '#ffe2bb'].forEach((q, i) =>
      dot(x, sy, r * (6.4 - i * 1.15) + Math.sin(t * 0.5 + i) * 3, q),
    );
    dot(x, sy, r, '#fff6dc');
    [
      [0.06, 0.5, 1.1, '#ffe9d2'],
      [0.42, 0.84, 0.75, '#ffd9bd'],
      [0.9, 0.64, 0.9, '#ffe9d2'],
      [0.24, 0.72, 0.6, '#ffd9bd'],
    ].forEach(([cx, h, s, q]) => {
      const X = ((cx * W + t * 4 * s) % (W + 320)) - 110,
        Y = y - (S - 20) * h;
      path(() => {
        c.moveTo(X - 90 * s, Y + 20 * s);
        c.arc(X - 50 * s, Y, 26 * s, Math.PI * 0.7, Math.PI * 1.8);
        c.arc(X, Y - 18 * s, 38 * s, Math.PI * 1.15, Math.PI * 1.9);
        c.arc(X + 56 * s, Y + 2 * s, 24 * s, Math.PI * 1.3, Math.PI * 0.4);
        c.closePath();
      }, q);
    });
    for (let i = 0; i < 5; i++) {
      const X = (((i * 0.13 + 0.3) * W + t * 16) % (W + 80)) - 40,
        Y = y - S * (0.62 + rnd(i) * 0.2) + Math.sin(t + i) * 8,
        w = 7 + Math.sin(t * 5 + i * 2) * 4;
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(X - 13, Y - w);
      c.quadraticCurveTo(X - 6, Y - w - 1, X, Y);
      c.quadraticCurveTo(X + 6, Y - w - 1, X + 13, Y - w);
      c.stroke();
    }
    [
      ['#f0957c', 46, 0.005, 3],
      ['#dc7568', 26, 0.009, 7],
    ].forEach(([q, h, s, n]) =>
      path(() => {
        c.moveTo(0, y + 10);
        for (let X = 0; X <= W + 40; X += 40) c.lineTo(X, y - 8 - noise(X * s, n) * h);
        c.lineTo(W + 40, y + 10);
      }, q),
    );
    c.restore();
  }
  /* f = -1: crane on the left, over the open water. On phones it hangs over the right margin, clear of the text */
  const shipAt = () => {
    const slim = W < 720,
      s = slim ? cl(Math.min(W / 700, V / 960), 0.5, 0.7) : cl(Math.min(W / 1400, V / 620), 0.6, 0.98),
      f = slim ? 1 : -1,
      x = slim ? W - 26 - 176 * s : W * 0.79;
    return { x, y: S - 13, s, f, tip: [x + 176 * f * s, S - 128 * s] };
  };
  function ship() {
    const o = shipAt(),
      y = o.y - cam;
    if (y < -60) return;
    at(o.x, y + Math.sin(t * 1.1) * 3, [o.f * o.s, o.s], Math.sin(t * 0.8) * -0.014, () => {
      for (let j = 0; j < 5; j++) {
        const k = (t * 0.16 + j / 5) % 1;
        c.globalAlpha = 0.75 * (1 - k);
        dot(-40 - k * 70 - Math.sin(k * 6) * 6, -186 - k * 120, 9 + k * 26, '#fff1df');
      }
      c.globalAlpha = 1;
      f('M-56-184h30v46h-30z', CORAL);
      f('M-44-184h18v46h-18z', RED);
      f('M-56-172h30v10h-30z', FOAM);
      f('M-98-134h96v56h-96z', FOAM);
      f('M-98-134h34v56h-34z', '#ead3b0');
      f('M-106-142h112v11h-112z', INK);
      f('M-90-124h34v26h-34zM-48-124h38v26h-38z', '#0b4a56');
      f('M-122-84h146v52h-146z', FOAM);
      f('M-122-84h48v52h-48z', '#ead3b0');
      [-100, -68, -36, -4].forEach(x => {
        dot(x, -58, 11, SUN);
        dot(x, -58, 7.5, '#0b4a56');
      });
      c.save();
      c.scale(o.f, 1);
      put('captain', -30 * o.f, -108, 0.52);
      c.restore();
      f('M-48-101h38v5h-38z', FOAM);
      f('M-204-40L206-50c-14 46-34 70-60 80h-306c-26-8-40-34-44-70z', FOAM);
      f('M-198-14L198-22c-14 28-30 44-52 52h-306c-20-6-32-22-38-44z', CORAL);
      f('M-198-14L-30-17l-26 47h-104c-20-6-32-22-38-44z', RED);
      l('M-190-24L200-34', INK, 4);
      f('M-168-56h34v14h-34z', SUN);
      l('M30-46h150M40-46v-22h130v18M84-68v20M128-68v20', INK, 4);
      l('M88-50L104-152 176-128M128-50L104-152', INK, 9);
      dot(104, -152, 9, SUN);
      l('M-26-184v-34', INK, 4);
      at(-26, -216, [1, 1 + Math.sin(t * 4) * 0.1], 0, () => f('M0 0c-14-6-24 6-40 0v24c16 6 26-6 40 0z', SUN));
    });
  }
  function rays() {
    const y = S - cam;
    if (cam > A + B * 1.1) return;
    for (let i = 0; i < 6; i++) {
      const x = W * (0.1 + i * 0.19) + Math.sin(t * 0.3 + i * 2) * 26,
        w = 40 + rnd(i) * 90,
        L = B * 1.1 + rnd(i + 5) * 400,
        q = c.createLinearGradient(0, y, 0, y + L);
      q.addColorStop(0, 'rgba(255,255,240,.26)');
      q.addColorStop(1, 'rgba(255,255,240,0)');
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w * 2.2 - L * 0.28, y + L);
      c.lineTo(x - L * 0.28, y + L);
      c.fill();
    }
  }
  function surface() {
    const y = S - cam;
    if (y < -40) return;
    const top = (x, j) => y + j * 8 - 4 + Math.sin(x * 0.016 + t * (1.2 - j * 0.25) + j * 2) * 5;
    for (let j = 0; j < 2; j++)
      path(() => {
        for (let x = 0; x <= W + 16; x += 16) c.lineTo(x, top(x, j));
        for (let x = W + 16; x >= 0; x -= 16) c.lineTo(x, top(x, j) + 7 + Math.sin(x * 0.03 + t + j) * 2.5);
      }, ['#fffaf0', '#a5efe2'][j]);
  }
  function cliffs(p, seed, dark, reach) {
    const step = 26,
      off = cam * p;
    for (const side of [0, 1]) {
      const pts = [];
      for (let y = -step; y <= V + step; y += step) {
        const wy = Math.floor((y + off) / step) * step,
          sy = wy - off,
          wd = cam + sy,
          d = side ? cl((wd - S - 60) / 500) : Math.max(cl((wd - S - 60) / 500) * 0.24, cl((wd - A - 270) / 460)),
          squeeze = cl((cam + sy - A - B * 4) / B) * 0.7;
        pts.push([
          ((noise(wy * 0.0042, seed + side * 9) * 0.7 + noise(wy * 0.019, seed + side * 5 + 2) * 0.3) * reach +
            squeeze * reach) *
            d *
            Math.min(W, 1500) *
            0.2,
          sy,
        ]);
      }
      const base = water(cam + V / 2),
        col = mix(base, [6, 14, 38], dark);
      path(() => {
        c.moveTo(side ? W + 4 : -4, -step);
        pts.forEach(q => c.lineTo(side ? W - q[0] : q[0], q[1]));
        c.lineTo(side ? W + 4 : -4, V + step);
      }, rgb(col));
      c.beginPath();
      pts.forEach(q => c.lineTo(side ? W - q[0] : q[0], q[1]));
      c.strokeStyle = rgb(mix(col, [255, 255, 255], 0.13));
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.stroke();
    }
  }
  /* shy eyes in the dark: the lamp shows who they belong to */
  const EYES = Array.from({ length: 26 }, (_, i) => {
    const side = rnd(i + 330) > 0.5 ? 1 : 0;
    return {
      z: 2 + (i % 3),
      q: side ? rnd(i + 300) : 0.42 + rnd(i + 300) * 0.52,
      side,
      x: 0.01 + rnd(i + 360) * 0.11,
      n: i,
    };
  });
  function eyes() {
    for (const e of EYES) {
      const y = A + B * (e.z + e.q) - cam;
      if (y < -30 || y > V + 30) continue;
      const x = e.side ? W * (1 - e.x) - 10 : W * e.x + 10,
        k = near(x, y, 230),
        shut = Math.sin(t * 0.9 + e.n * 2) > 0.96;
      if (k > 0) {
        c.globalAlpha = cl(k * 2.2);
        const q = ['#8ff5dc', '#ff9fb2', '#ffd166'][e.n % 3],
          d = ['#4fc9b3', '#d9708a', '#e0a92e'][e.n % 3];
        for (const s of [-1, 0, 1]) {
          c.strokeStyle = d;
          c.lineWidth = 5;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(x + s * 9, y + 12);
          c.lineTo(x + s * 12 + Math.sin(t * 6 + s) * 2, y + 24);
          c.stroke();
        }
        oval(x, y + 3, 21, 17, q);
        path(() => {
          c.ellipse(x, y + 3, 21, 17, 0, -0.9, 1.9);
          c.quadraticCurveTo(x + 12, y + 4, x + 13, y - 10);
        }, d);
        c.globalAlpha = 1;
      }
      if (!shut)
        for (const s of [-7, 7]) {
          dot(x + s, y, 5, '#fff6d8');
          dot(x + s + cl((lamp.x - x) / 100, -2, 2), y + cl((lamp.y - y) / 100, -2, 2), 2.4, INK);
        }
    }
  }
  function floor() {
    const y = H - cam;
    if (y > V + 460) return;
    const k = cl(W / 1100, 0.5, 1.05);
    glow(W * 0.5, y - 60, Math.min(W * 0.7, 760), [255, 110, 60], 0.5);
    [
      [0.1, 1],
      [0.24, 0.62],
      [0.79, 0.7],
      [0.92, 1.1],
    ].forEach(([x, s], i) => {
      const X = W * x,
        h = 170 * s * k;
      for (let j = 0; j < 7; j++) {
        const q = (t * 0.12 + j / 7 + i * 0.3) % 1;
        c.fillStyle = `rgba(40,12,22,${0.55 * (1 - q)})`;
        c.beginPath();
        c.arc(X + Math.sin(q * 5 + i) * 18 * q, y - 60 - h - q * 240, 12 + q * 42, 0, 7);
        c.fill();
      }
      glow(X, y - 60 - h, 80 * s, [255, 170, 90], 0.7);
      path(() => {
        c.moveTo(X - 52 * s, y);
        c.quadraticCurveTo(X - 18 * s, y - h * 0.6, X - 17 * s, y - 56 - h);
        c.lineTo(X + 15 * s, y - 60 - h);
        c.quadraticCurveTo(X + 22 * s, y - h * 0.5, X + 58 * s, y);
      }, '#4a1424');
      path(() => {
        c.moveTo(X + 15 * s, y - 60 - h);
        c.quadraticCurveTo(X + 22 * s, y - h * 0.5, X + 58 * s, y);
        c.lineTo(X + 22 * s, y);
        c.quadraticCurveTo(X + 6 * s, y - h * 0.5, X + 3 * s, y - 59 - h);
      }, '#8a2c34');
      path(() => c.ellipse(X - 1, y - 58 - h, 16 * s, 5, -0.06, 0, 7), '#ffb347');
      for (let j = 0; j < 6; j++) {
        const wx = X + (j - 2.5) * 21 * s,
          wh = (40 + rnd(j + i * 7) * 40) * k,
          sw = Math.sin(t * 1.4 + j) * 4;
        c.lineCap = 'round';
        c.strokeStyle = '#ffe3d0';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(wx, y - 6);
        c.quadraticCurveTo(wx, y - wh * 0.6, wx + sw, y - wh);
        c.stroke();
        c.strokeStyle = CORAL;
        c.lineWidth = 11;
        c.beginPath();
        c.moveTo(wx + sw, y - wh);
        c.lineTo(wx + sw * 1.3, y - wh - 12);
        c.stroke();
      }
    });
    /* something lives at the bottom, and it is looking at you */
    const w = Math.min(330, W * 0.4),
      h = w * 0.44,
      X = W / 2,
      Y = y - h * 0.72,
      wake = cl((V - (y - 330)) / 260),
      blink = Math.sin(t * 0.7) > 0.985 ? 0.08 : 1,
      o = calm.matches ? wake : wake * blink,
      a = Math.atan2(lamp.y - Y, lamp.x - X),
      m = Math.min(1, Math.hypot(lamp.x - X, lamp.y - Y) / 420),
      ex = X + Math.cos(a) * m * w * 0.28,
      ey = Y + Math.sin(a) * m * h * 0.2;
    path(() => {
      c.moveTo(X - w * 1.35, y + 30);
      c.quadraticCurveTo(X - w * 0.8, Y - h * 1.35, X, Y - h * 1.35);
      c.quadraticCurveTo(X + w * 0.8, Y - h * 1.35, X + w * 1.35, y + 30);
    }, '#3a1020');
    path(() => {
      c.moveTo(X + w * 1.35, y + 30);
      c.quadraticCurveTo(X + w * 0.8, Y - h * 1.35, X, Y - h * 1.35);
      c.quadraticCurveTo(X + w * 0.62, Y - h * 0.9, X + w * 0.92, y + 30);
    }, '#2a0b18');
    c.lineCap = 'round';
    for (const s of [1.16, 1.08]) {
      c.strokeStyle = '#5a1a30';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(X - w * s, Y + 4);
      c.quadraticCurveTo(X, Y - h * (s * 2 - 0.35), X + w * s, Y + 4);
      c.stroke();
    }
    c.save();
    c.beginPath();
    c.moveTo(X - w, Y);
    c.quadraticCurveTo(X, Y - h * 1.5 * o, X + w, Y);
    c.quadraticCurveTo(X, Y + h * 1.3 * o, X - w, Y);
    c.fillStyle = '#ffb347';
    c.fill();
    c.clip();
    c.fillStyle = 'rgba(217,112,44,.75)';
    c.fillRect(X - w, Y - h, w * 2, h * 0.72);
    dot(ex, ey, h * 0.62, RED);
    c.strokeStyle = '#ff8a4c';
    c.lineWidth = h * 0.09;
    c.beginPath();
    c.arc(ex, ey, h * 0.47, 0, 7);
    c.stroke();
    oval(ex, ey, h * 0.14, h * 0.5, '#14060c');
    dot(ex - h * 0.22, ey - h * 0.26, h * 0.12, '#fff6dc');
    c.restore();
    path(() => {
      c.moveTo(0, y + 20);
      for (let x = 0; x <= W + 30; x += 30) {
        const d = Math.abs(x - X) / w;
        c.lineTo(x, y - 12 - noise(x * 0.012, 8) * 26 * cl(d));
      }
      c.lineTo(W + 30, y + 400);
      c.lineTo(0, y + 400);
    }, '#1c0810');
  }

  const snow = Array.from({ length: 90 }, (_, i) => ({
      x: rnd(i + 1),
      y: rnd(i + 200),
      r: 0.8 + rnd(i + 400) * 2,
      p: 0.4 + rnd(i + 600) * 0.9,
    })),
    bubbles = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (document.hidden || !W) return;
    if (goal !== null) {
      const d = goal - cam;
      if (Math.abs(d) < 0.5 || calm.matches) {
        cam = goal;
        goal = null;
      } else cam += d * Math.min(1, dt * 2.6);
      dirty = true;
    }
    if (lamp.free) {
      lamp.tx = lamp.home ? lamp.home[0] : W * 0.5;
      lamp.ty = lamp.home ? cl(lamp.home[1] - cam, -200, V + 200) : V * 0.5;
    }
    if (calm.matches && !dirty) return;
    dirty = false;
    if (!calm.matches) t += dt;
    const e = calm.matches ? 1 : Math.min(1, dt * 7);
    lamp.x += (lamp.tx - lamp.x) * e;
    lamp.y += (lamp.ty - lamp.y) * e;
    c.setTransform(R, 0, 0, R, 0, 0);
    sky();
    sea();
    rays();
    cliffs(0.6, 4, 0.22, 1.15);
    for (const o of LIFE) if (o.p < 0.9) one(o);
    cliffs(1, 1, 0.4, 0.8);
    const k = cl(W / 1240, 0.4, 1.06);
    for (const o of PLACE) {
      const y = A + B * (o.z + o.q) - cam;
      if (y < -230 || y - 660 * k > V) continue;
      at(0, y, k, 0, () => o.d(t, k, y));
    }
    for (const o of LIFE) if (o.p >= 0.9) one(o);
    floor();
    /* darkness, with a pool of lamp light */
    const mid = cam + V / 2,
      dark = cl((mid - edge(1) - B * 0.4) / (B * 0.9));
    if (dark > 0) {
      const r = Math.max(W, V) * 0.85,
        q = c.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, r);
      q.addColorStop(0, `rgba(255,240,200,${0.13 * dark})`);
      q.addColorStop(0.16, `rgba(20,14,50,${0.02 * dark})`);
      q.addColorStop(0.42, `rgba(8,8,30,${0.3 * dark})`);
      q.addColorStop(1, `rgba(4,4,20,${0.62 * dark})`);
      c.fillStyle = q;
      c.fillRect(0, 0, W, V);
      eyes();
    }
    for (const p of snow) {
      const y = ((((p.y * V * 1.2 - cam * p.p * 0.7 + t * 9 * p.p) % (V * 1.2)) + V * 1.2) % (V * 1.2)) - V * 0.1,
        x = p.x * W + Math.sin(t * 0.3 + p.y * 20) * 12;
      if (cam + y < S + 26) continue;
      const n = dark > 0.2 ? near(x, y, 260) : 0;
      dot(x, y, p.r + n * 1.8, n ? `rgba(143,245,220,${0.35 + n * 0.6})` : 'rgba(255,255,245,.42)');
    }
    for (let i = bubbles.length; i--;) {
      const b = bubbles[i];
      b.y -= b.v * dt;
      b.x += Math.sin(t * 5 + b.p) * 0.6;
      b.l -= dt;
      if (b.l < 0) {
        bubbles.splice(i, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, b.l * 1.6);
      dot(b.x, b.y, b.r, 'rgba(255,255,255,.22)');
      c.strokeStyle = 'rgba(255,255,255,.85)';
      c.lineWidth = Math.max(1.4, b.r * 0.16);
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, 7);
      c.stroke();
      dot(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, '#fff');
      c.globalAlpha = 1;
    }
    ship();
    drawTitle();
    surface();
  }
  function one(o) {
    let y = V / 2 + (A + B * (o.z + o.q) - cam - V / 2) * o.p + (o.bob ? Math.sin(t * 0.5 + o.x * 9) * o.bob : 0);
    if (y < -300 || y > V + 300) return;
    const span = W + 760,
      s = o.s * cl(W / 1150, 0.55, 1);
    let x = o.v ? ((((o.x * W + t * o.v * 1400 + 380) % span) + span) % span) - 380 : o.x * W;
    if (o.shy) {
      const dx = x - lamp.x,
        dy = y - lamp.y,
        d = Math.hypot(dx, dy) || 1;
      if (d < 120 && !lamp.free) {
        const q = (1 - d / 120) * 62;
        x += (dx / d) * q;
        y += (dy / d) * q;
      }
    }
    at(x, y, [o.v < 0 ? -s : s, s], o.r ? Math.sin(t * 0.4) * o.r : 0, () => o.d(t));
  }
  function size() {
    R = Math.min(devicePixelRatio || 1, 1.75);
    W = cv.clientWidth;
    V = cv.clientHeight;
    cv.width = W * R;
    cv.height = V * R;
    lettering();
    dirty = true;
  }
  new ResizeObserver(size).observe(cv);
  size();
  requestAnimationFrame(frame);

  g.Ocean = {
    /* set the water line first: returns where the lettering ends */
    line(s) {
      S = s;
      lettering();
      return title ? title.top + title.h : S + 40;
    },
    world(a, b, h) {
      A = a;
      B = b;
      H = h;
      dirty = true;
    },
    tip: () => shipAt().tip,
    look(y) {
      cam = y;
      goal = null;
      dirty = true;
    },
    drift(y) {
      goal = y;
    },
    get cam() {
      return cam;
    },
    home(x, y) {
      lamp.home = [x, y];
    },
    puff(x, y, n = 12) {
      if (calm.matches) return;
      for (let i = 0; i < n; i++)
        bubbles.push({
          x: x + (Math.random() - 0.5) * (60 + n * 5),
          y: y + (Math.random() - 0.5) * 50,
          r: 3 + Math.random() * Math.random() * 20,
          v: 70 + Math.random() * 170,
          l: 1 + Math.random() * 1.7,
          p: Math.random() * 9,
        });
    },
    css: y => rgb(water(y)),
  };
})(globalThis);

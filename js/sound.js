/* Small synthesized sounds. Nothing is loaded and nothing plays before the first click. */
(function (g) {
  let ax,
    on = true;
  const ctx = () => {
    ax = ax || new (g.AudioContext || g.webkitAudioContext)();
    if (ax.state === 'suspended') ax.resume();
    return ax;
  };
  function tone(f, d, type = 'sine', v = 0.12, to, wait = 0) {
    if (!on) return;
    try {
      const a = ctx(),
        o = a.createOscillator(),
        q = a.createGain(),
        s = a.currentTime + wait;
      o.type = type;
      o.frequency.setValueAtTime(f, s);
      if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
      q.gain.setValueAtTime(0.0001, s);
      q.gain.exponentialRampToValueAtTime(v, s + 0.015);
      q.gain.exponentialRampToValueAtTime(0.0001, s + d);
      o.connect(q).connect(a.destination);
      o.start(s);
      o.stop(s + d + 0.02);
    } catch {
      /* no audio: play on in silence */
    }
  }
  let hiss;
  function noise(d, from, to, v = 0.1, wait = 0) {
    if (!on) return;
    try {
      const a = ctx(),
        s = a.currentTime + wait;
      if (!hiss) {
        hiss = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
        const c = hiss.getChannelData(0);
        for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
      }
      const n = a.createBufferSource(),
        f = a.createBiquadFilter(),
        q = a.createGain();
      n.buffer = hiss;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(from, s);
      f.frequency.exponentialRampToValueAtTime(to, s + d);
      q.gain.setValueAtTime(0.0001, s);
      q.gain.exponentialRampToValueAtTime(v, s + 0.04);
      q.gain.exponentialRampToValueAtTime(0.0001, s + d);
      n.connect(f).connect(q).connect(a.destination);
      n.start(s);
      n.stop(s + d + 0.05);
    } catch {
      /* same */
    }
  }
  g.Sound = {
    set(v) {
      on = v;
    },
    tap: () => tone(520, 0.07, 'sine', 0.06, 700),
    clank: () => {
      tone(330, 0.09, 'triangle', 0.1, 210);
      tone(1240, 0.05, 'square', 0.018, 900);
    },
    good: () => {
      tone(560, 0.12, 'sine', 0.1, 840);
      tone(840, 0.16, 'sine', 0.08, 1100, 0.08);
    },
    bad: () => {
      tone(170, 0.32, 'triangle', 0.2, 70);
      noise(0.28, 2600, 300, 0.11);
    },
    ask: () => {
      tone(980, 0.5, 'sine', 0.08, 940);
      tone(980, 0.5, 'sine', 0.06, 940, 0.16);
    },
    dive: () => {
      noise(1.1, 2400, 160, 0.16);
      [0, 0.1, 0.22, 0.36].forEach((w, i) => tone(300 + i * 90, 0.12, 'sine', 0.05, 700, w));
    },
    pearl: i => tone(660 + i * 180, 0.5, 'triangle', 0.09, 670 + i * 180),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, 0, i * 0.11)),
  };
})(globalThis);

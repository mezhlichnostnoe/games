// Звуки новых событий: рёв боссов, гроза, отрыв вагона, звёзды, топка. Временные: появится в sound.js звук с тем же именем (Sound.knows ответит true), и здешний замолчит сам.
// Всё считается на лету, без файлов. Noise.make(ctx, out, имя) рисует звук в любой контекст: так его проверяют без колонок (qa/noise3d.cjs).
window.Noise = (() => {
  'use strict';
  const { random, min, max, tanh } = Math, R = (a, b) => a + random() * (b - a), banks = new WeakMap();
  // Белый и глухой шум, кривая перегруза для рёва
  function bank(ctx) {
    let b = banks.get(ctx); if (b) return b; const n = Math.floor(ctx.sampleRate * 2), white = ctx.createBuffer(1, n, ctx.sampleRate), brown = ctx.createBuffer(1, n, ctx.sampleRate), w = white.getChannelData(0), d = brown.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { w[i] = random() * 2 - 1; v = v * 0.985 + w[i] * 0.12; d[i] = v; }
    const curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = tanh((i / 128 - 1) * 3);
    const drift = ctx.createBuffer(1, n, ctx.sampleRate), g = drift.getChannelData(0), hop = ctx.sampleRate / 60; let from = 0, to = random() * 2 - 1; for (let i = 0, j = 0; i < n; i++, j++) { if (j >= hop) { j -= hop; from = to; to = random() * 2 - 1; } g[i] = from + (to - from) * j / hop; } // drift: случайное дрожание, 60 перемен в секунду
    b = { white, brown, drift, curve }; banks.set(ctx, b); return b;
  }
  // Путь: число или [доля времени, значение, доля, значение, ...]
  const run = (p, path, t, len, k = 1) => { if (typeof path === 'number') return p.setValueAtTime(path * k, t); p.setValueAtTime(path[1] * k, t); for (let i = 2; i < path.length; i += 2) p.exponentialRampToValueAtTime(max(0.01, path[i + 1] * k), t + path[i] * len); };
  // Один голос. wave: white, brown или форма волны. f: частота (у шума частота фильтра). cut: [вид фильтра, путь, острота]. am и fm: [сколько раз в секунду, глубина, форма]. env: громкость по времени, без неё удар с затуханием
  function voice(ctx, out, t0, o, k, loud) {
    const b = bank(ctx), t = t0 + (o.at || 0), end = t + o.len, noisy = o.wave === 'white' || o.wave === 'brown', wobble = (spec, to, depth) => { let m; const d = ctx.createGain(); if (spec[2] === 'drift') { m = ctx.createBufferSource(); m.buffer = b.drift; m.loop = true; m.playbackRate.value = spec[0] / 60; } else { m = ctx.createOscillator(); m.type = spec[2] || 'sine'; m.frequency.value = spec[0]; } d.gain.value = depth; m.connect(d).connect(to); if (spec[2] === 'drift') m.start(t, random() * 1.5); else m.start(t); m.stop(end + 0.03); };
    let src, node; if (noisy) { src = ctx.createBufferSource(); src.buffer = b[o.wave]; src.loop = true; src.start(t, random() * 1.5); } else { src = ctx.createOscillator(); src.type = o.wave; run(src.frequency, o.f, t, o.len, k); if (o.fm) wobble(o.fm, src.frequency, o.fm[1]); src.start(t); }
    src.stop(end + 0.03); node = src;
    if (o.drive) { const g = ctx.createGain(), s = ctx.createWaveShaper(); g.gain.value = o.drive; s.curve = b.curve; node.connect(g).connect(s); node = s; }
    const cut = o.cut || (noisy && o.f ? ['bandpass', o.f, o.q] : null); if (cut) { const f = ctx.createBiquadFilter(); f.type = cut[0]; f.Q.value = cut[2] || 0.8; run(f.frequency, cut[1], t, o.len); node.connect(f); node = f; }
    // Пасть: несколько призвуков сразу, по ним ухо узнаёт живой голос
    if (o.forms) { const sum = ctx.createGain(); for (const [path, q, part] of o.forms) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; g.gain.value = part; run(f.frequency, path, t, o.len); node.connect(f).connect(g).connect(sum); } node = sum; }
    if (o.dull) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = o.dull; node.connect(f); node = f; }
    if (o.am) { const g = ctx.createGain(); g.gain.value = 1 - o.am[1] / 2; wobble(o.am, g.gain, o.am[1] / 2); node.connect(g); node = g; }
    const g = ctx.createGain(), v = o.vol * loud; g.gain.setValueAtTime(0, t);
    if (o.env) for (let i = 0; i < o.env.length; i += 2) g.gain.linearRampToValueAtTime(o.env[i + 1] * v, t + o.env[i] * o.len); else { g.gain.linearRampToValueAtTime(v, t + min(0.006, o.len * 0.2)); g.gain.exponentialRampToValueAtTime(v * 0.004, end); }
    g.gain.linearRampToValueAtTime(0, end + 0.015); node.connect(g).connect(out);
  }
  // Эхо: одно на все звуки
  const rooms = new WeakMap(); function room(ctx, out) {
    let r = rooms.get(ctx); if (r) return r; const n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(1, n, ctx.sampleRate), d = ir.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { const u = i / n, a = 0.5 - 0.42 * u; v += a * (random() * 2 - 1 - v); d[i] = i < ctx.sampleRate * 0.03 ? 0 : v * Math.exp(-5.2 * u); }
    r = ctx.createConvolver(); r.buffer = ir; r.connect(out); rooms.set(ctx, r); return r;
  }
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)), ROAR = [0, 0, 0.06, 1, 0.55, 0.85, 1, 0];
  // Железо: негармонические призвуки
  const metal = (hz, vol, at = 0, len = 0.6) => [1, 1.5, 2.12, 3.31, 4.62].map((m, i) => ({ wave: 'sine', f: hz * m, len: len / (1 + i * 0.35), vol: vol / (1 + i * 0.3), at }));
  // Скрип под нагрузкой: редкие толчки раскачивают железо
  const groan = (vol, len, at = 0, hz = 1) => [{ wave: 'sawtooth', f: [0, 62 * hz, 0.3, 134 * hz, 0.6, 88 * hz, 1, 158 * hz], len, at, vol, fm: [18, 30, 'drift'], forms: [[930 * hz, 15, 1], [1740 * hz, 14, 0.9], [2870 * hz, 12, 0.6]], env: [0, 0, 0.12, 0.8, 0.5, 1, 0.85, 0.7, 1, 0] }];
  // Голос твари: рваная связка, пасть раскрывается и закрывается, внизу дыхание и гул. f: высота, mouth: насколько велика пасть (меньше число, больше зверь)
  const beast = ({ f, len, vol, mouth = 1, rough = 30, tear = 0.28, hiss = 0.5, deep = 0.5, at = 0, env = [0, 0, 0.07, 0.75, 0.24, 1, 0.6, 0.8, 1, 0] }) => {
    const top = max(...f.filter((_, i) => i % 2)), open = [0, 340 * mouth, 0.26, 780 * mouth, 0.65, 640 * mouth, 1, 300 * mouth], wide = [0, 880 * mouth, 0.26, 1420 * mouth, 0.65, 1210 * mouth, 1, 820 * mouth], forms = [[open, 3.2, 1], [wide, 4.5, 0.55], [2300 * mouth, 3, 0.07]], dull = 2100 + 500 * mouth;
    return [{ wave: 'sawtooth', f, len, at, vol, fm: [rough, top * tear, 'drift'], drive: 1.5, forms, dull, env }, { wave: 'sawtooth', f: f.map((v, i) => (i % 2 ? v * 1.047 : v)), len, at, vol: vol * 0.7, fm: [rough * 1.4, top * tear * 1.2, 'drift'], drive: 1.5, forms, dull, env },
      { wave: 'white', len, at, vol: vol * hiss, forms, dull, am: [rough * 1.2, 0.8, 'drift'], env }, { wave: 'sawtooth', f: f.map((v, i) => (i % 2 ? v / 2 : v)), len, at, vol: vol * deep, fm: [rough * 0.7, top * tear * 0.4, 'drift'], cut: ['lowpass', 300 * mouth + 120], env }];
  };
  // Волк: чистый голос с надломом в начале и медленным спуском
  const wolf = (m, at, vol, len) => { const f = [0, 240 * m, 0.07, 390 * m, 0.16, 560 * m, 0.34, 612 * m, 0.52, 575 * m, 0.7, 590 * m, 0.88, 430 * m, 1, 270 * m], env = [0, 0, 0.08, 0.6, 0.22, 1, 0.62, 0.8, 1, 0]; return [[1, 1], [2, 0.42], [3, 0.2], [4, 0.07]].map(([h, p]) => ({ wave: 'sine', f: f.map((v, i) => (i % 2 ? v * h : v)), len, at, vol: vol * p, fm: [9, 13 * m * h, 'drift'], am: [17, 0.45, 'drift'], env })).concat({ wave: 'white', f: f.map((v, i) => (i % 2 ? v * 2 : v)), q: 4, len, at, vol: vol * 0.7, env }, { wave: 'sawtooth', f: f.map((v, i) => (i % 2 ? v / 2 : v)), len, at, vol: vol * 0.3, fm: [24, 30 * m, 'drift'], cut: ['lowpass', 850], env }); };
  const KIT = {
    // ---------- Гроза и особые ночи ----------
    thunder: () => [...times(3, i => ({ wave: 'white', f: [0, R(3800, 5200), 1, 900], q: 0.6, len: 0.09, vol: 0.5, at: i * R(0.035, 0.06) })), { wave: 'white', f: [0, 1300, 1, 170], len: 0.55, vol: 0.55 },
      { wave: 'brown', len: 2.7, vol: 1, cut: ['lowpass', [0, 420, 0.3, 190, 1, 70]], env: [0, 0, 0.015, 1, 0.14, 0.55, 0.27, 0.95, 0.42, 0.4, 0.58, 0.62, 0.78, 0.22, 1, 0] }, { wave: 'sine', f: [0, 74, 1, 30], len: 1.3, vol: 0.4 }],
    charge: () => [{ wave: 'sawtooth', f: [0, 52, 1, 118], len: 2.1, vol: 0.34, cut: ['bandpass', [0, 500, 1, 2900], 3], am: [47, 0.8, 'square'], env: [0, 0, 0.8, 1, 0.96, 1, 1, 0] }, { wave: 'white', f: [0, 2300, 1, 7200], q: 3, len: 2.1, vol: 0.24, am: [31, 0.9, 'square'], env: [0, 0, 0.9, 1, 1, 0] },
      ...times(12, (i, u) => ({ wave: 'white', cut: ['highpass', 4600], len: 0.018, vol: 0.12 + u * 0.12, at: Math.sqrt(u) * 1.9 + R(0, 0.08) }))],
    omen: () => [...[196, 207.6, 293.7].map((f, i) => ({ wave: 'triangle', f, len: 2.9, vol: 0.075, fm: [4.6 + i * 0.4, 2.4], env: [0, 0, 0.35, 1, 0.6, 0.7, 1, 0] })), { wave: 'white', f: [0, 420, 0.45, 1500, 1, 380], q: 2.2, len: 2.8, vol: 0.11, env: [0, 0, 0.4, 1, 1, 0] },
      ...[110, 221, 277.5, 441, 661].map((f, i) => ({ wave: 'sine', f, len: 2.4 / (1 + i * 0.3), vol: 0.12 / (1 + i * 0.45), at: 0.05 }))],
    caw: () => [0, 0.3, 0.58].flatMap((at, i) => [{ wave: 'sawtooth', f: [0, 470 - i * 25, 0.18, 590, 1, 400], forms: [[1150, 4, 1], [1900, 5, 0.75], [2900, 6, 0.35]], am: [62, 0.7, 'triangle'], drive: 2.4, len: 0.2, vol: 0.3 - i * 0.07, at }, { wave: 'white', f: [0, 1700, 1, 1200], len: 0.17, vol: 0.13, at }]),
    howl: () => [...wolf(0.9, 0, 0.17, 1.7), ...wolf(1.14, 0.42, 0.11, 1.35), ...wolf(0.77, 0.7, 0.11, 1.6), ...wolf(1.32, 1.05, 0.07, 1.1), ...wolf(0.98, 1.3, 0.06, 1.2)],
    starFall: () => [{ wave: 'sine', f: [0, 2350, 1, 860], len: 1.25, vol: 0.05, fm: [11, 34], env: [0, 0, 0.25, 1, 1, 0] }, { wave: 'sine', f: [0, 3130, 1, 1180], len: 1.1, vol: 0.026, at: 0.06, env: [0, 0, 0.3, 1, 1, 0] }, { wave: 'white', f: [0, 6400, 1, 2100], q: 4, len: 1.25, vol: 0.1, env: [0, 0, 0.35, 1, 1, 0] }],
    starHit: () => [...[1046.5, 1318.5, 1568, 2093, 2637].map((f, i) => ({ wave: 'sine', f, len: 0.7 - i * 0.05, vol: 0.085 - i * 0.008, at: i * 0.04 })), { wave: 'white', cut: ['highpass', 4200], len: 0.13, vol: 0.2 }, { wave: 'sine', f: [0, 190, 1, 60], len: 0.18, vol: 0.28 }],
    // ---------- Боссы ----------
    broken: () => [{ wave: 'white', f: [0, 1200, 1, 190], len: 0.13, vol: 0.42 }, { wave: 'sine', f: [0, 175, 1, 55], len: 0.2, vol: 0.36 }, { wave: 'triangle', f: 659.3, len: 0.16, vol: 0.13, at: 0.02 }, { wave: 'triangle', f: 987.8, len: 0.46, vol: 0.14, at: 0.1 }, { wave: 'sine', f: 1975.5, len: 0.34, vol: 0.04, at: 0.1 }],
    giantRoar: () => [...beast({ f: [0, 74, 0.2, 142, 0.6, 118, 1, 58], len: 2.2, vol: 0.5, mouth: 0.84, rough: 31, tear: 0.3, hiss: 0.28, deep: 0.6 }), ...beast({ f: [0, 60, 0.3, 96, 1, 47], len: 2, vol: 0.24, mouth: 0.62, rough: 22, hiss: 0.2, at: 0.06 })],
    wyrmRoar: () => [...beast({ f: [0, 210, 0.16, 520, 0.5, 440, 0.8, 300, 1, 150], len: 1.8, vol: 0.4, mouth: 1.5, rough: 40, tear: 0.24, hiss: 0.4, deep: 0.4 }), ...beast({ f: [0, 120, 0.2, 205, 1, 84], len: 1.7, vol: 0.32, mouth: 1, rough: 36, tear: 0.32, hiss: 0.3, at: 0.04 })],
    mireRoar: () => [...beast({ f: [0, 58, 0.3, 104, 0.7, 86, 1, 48], len: 2.2, vol: 0.52, mouth: 0.66, rough: 15, tear: 0.55, hiss: 0.3, deep: 0.6 }), ...times(9, () => { const f = R(110, 240); return { wave: 'sine', f: [0, f, 1, f * 1.8], len: R(0.05, 0.1), vol: R(0.2, 0.34), at: R(0.1, 1.8) }; })],
    lordRise: () => [...[98, 103.8, 146.8, 155.6, 220.4].map((f, i) => ({ wave: 'sawtooth', f, len: 2.9, vol: 0.07, fm: [5 + i, 2.4, 'drift'], cut: ['lowpass', [0, 220, 0.35, 900, 1, 240]], env: [0, 0, 0.32, 1, 0.7, 0.7, 1, 0] })), { wave: 'white', f: [0, 320, 0.98, 2300, 1, 500], q: 1.1, len: 0.95, vol: 0.2, env: [0, 0, 0.95, 1, 1, 0] },
      { wave: 'sine', f: [0, 84, 1, 26], len: 1.7, vol: 0.4, at: 0.94 }, ...beast({ f: [0, 82, 0.2, 158, 0.6, 122, 1, 56], len: 1.9, vol: 0.46, mouth: 0.9, rough: 30, tear: 0.32, hiss: 0.3, deep: 0.6, at: 0.92 })],
    bossHurt: () => [...beast({ f: [0, 150, 0.14, 262, 0.5, 190, 1, 74], len: 1.25, vol: 0.46, mouth: 1.05, rough: 38, tear: 0.36, hiss: 0.8 }), { wave: 'sine', f: [0, 128, 1, 38], len: 0.34, vol: 0.4 }],
    bossDie: () => [...beast({ f: [0, 150, 0.1, 238, 0.45, 142, 1, 34], len: 2.3, vol: 0.48, mouth: 0.95, rough: 30, tear: 0.36, hiss: 0.35, env: [0, 0, 0.05, 1, 0.5, 0.75, 1, 0] }), { wave: 'sine', f: [0, 94, 1, 27], len: 1, vol: 0.5, at: 1.6 }, { wave: 'brown', len: 1.2, vol: 0.8, at: 1.6, cut: ['lowpass', [0, 520, 1, 80]] }],
    bossWake: () => [...[0, 0.3, 0.74, 1.04].map((at, i) => ({ wave: 'sine', f: [0, 78, 1, 36], len: 0.2, vol: i % 2 ? 0.42 : 0.6, at })), { wave: 'sawtooth', f: [0, 38, 1, 47], len: 1.4, vol: 0.26, fm: [9, 6], cut: ['lowpass', [0, 150, 1, 420], 2], env: [0, 0, 0.85, 1, 1, 0] }],
    bossRise: () => [{ wave: 'sine', f: [0, 96, 1, 25], len: 1.6, vol: 0.42 }, { wave: 'white', f: [0, 1700, 1, 160], len: 0.35, vol: 0.4 }, ...beast({ f: [0, 90, 0.18, 205, 0.55, 168, 1, 58], len: 2.6, vol: 0.5, mouth: 0.95, rough: 34, tear: 0.36, hiss: 0.35, deep: 0.6, at: 0.1 }), ...beast({ f: [0, 190, 0.22, 400, 0.6, 310, 1, 120], len: 2.2, vol: 0.2, mouth: 1.35, rough: 42, tear: 0.3, hiss: 0.3, at: 0.3 })],
    iceWall: () => [...times(13, (i, u) => ({ wave: 'white', f: R(3300, 7000), q: 2.4, len: R(0.03, 0.08), vol: 0.2 + u * 0.18, at: 0.72 * Math.sqrt(u) + R(0, 0.03) })), { wave: 'brown', len: 1.05, vol: 0.85, cut: ['lowpass', [0, 130, 0.8, 330, 1, 120]], env: [0, 0, 0.7, 1, 1, 0] }, ...[2093, 2637, 3322].map((f, i) => ({ wave: 'sine', f, len: 0.55, vol: 0.045, at: 0.74 + i * 0.03 }))],
    breath: () => [{ wave: 'white', len: 1.8, vol: 0.52, cut: ['lowpass', [0, 320, 0.25, 1700, 0.7, 1200, 1, 300]], am: [16, 0.4], env: [0, 0, 0.12, 1, 0.7, 0.8, 1, 0] }, { wave: 'brown', len: 1.8, vol: 0.7, cut: ['lowpass', 260], env: [0, 0, 0.12, 1, 0.7, 0.8, 1, 0] }, { wave: 'white', cut: ['highpass', 3400], len: 1.6, vol: 0.09, am: [23, 0.6], env: [0, 0, 0.2, 1, 0.7, 0.7, 1, 0] }],
    grip: () => [{ wave: 'white', f: [0, 900, 1, 170], len: 0.17, vol: 0.62 }, { wave: 'sine', f: [0, 165, 1, 44], len: 0.26, vol: 0.44 }, ...times(5, (i, u) => ({ wave: 'white', f: [0, R(420, 700), 1, R(900, 1500)], q: 4, len: 0.075, vol: 0.24, at: 0.07 + u * 0.24 })), ...groan(0.9, 0.75, 0.22, 0.8)],
    eyes: () => [...[0, 0.42, 0.8].map((at, i) => ({ wave: 'white', len: 0.95, vol: 0.5 - i * 0.08, at, forms: [[[0, 600, 0.4, 1000, 1, 450], 6, 0.8], [[0, 1700, 0.4, 1250, 1, 1900], 8, 1], [3100, 7, 0.5]], am: [13, 0.8, 'drift'], env: [0, 0, 0.3, 1, 1, 0] })), ...[233.1, 246.9].map((f, i) => ({ wave: 'triangle', f: [0, f, 1, f * 0.9], len: 1.9, vol: 0.06, fm: [6 + i, 5, 'drift'], env: [0, 0, 0.5, 1, 1, 0] }))],
    // ---------- Вагоны и дорога ----------
    creak: () => [{ wave: 'white', f: [0, 2400, 1, 500], len: 0.1, vol: 0.4 }, ...metal(311, 0.07, 0, 0.5), ...groan(0.9, 1.2, 0.05), ...groan(0.5, 0.7, 0.4, 1.4)],
    uncouple: () => [{ wave: 'white', f: [0, 2900, 1, 500], len: 0.13, vol: 0.55 }, { wave: 'triangle', f: [0, 210, 1, 48], len: 0.3, vol: 0.42 }, ...metal(523, 0.11), ...metal(392, 0.08, 0.13, 0.8), ...times(8, (i, u) => ({ wave: 'white', f: R(3000, 5200), q: 3, len: 0.035, vol: 0.2 * (1 - u * 0.6), at: 0.22 + u * 0.5 + R(0, 0.03) })), { wave: 'white', len: 1.1, vol: 0.26, at: 0.2, cut: ['lowpass', [0, 1000, 1, 130]] }],
    coupled: () => [{ wave: 'triangle', f: [0, 200, 1, 56], len: 0.26, vol: 0.42 }, { wave: 'white', f: [0, 2100, 1, 380], len: 0.12, vol: 0.44 }, ...metal(440, 0.09, 0.01, 0.7), { wave: 'triangle', f: 659.3, len: 0.35, vol: 0.09, at: 0.12 }],
    rockfall: () => [{ wave: 'brown', len: 1.2, vol: 1, cut: ['lowpass', [0, 460, 1, 110]], am: [16, 0.6, 'drift'] }, ...times(12, (i, u) => { const big = R(0.4, 1); return { wave: 'brown', len: 0.12 + big * 0.16, vol: 1.1 * big * (1 - u * 0.4), at: u * 0.8 + R(0, 0.06), cut: ['lowpass', [0, 1500 - big * 700, 1, 120]] }; }), ...times(5, () => ({ wave: 'white', f: R(1300, 2300), q: 1.6, len: 0.05, vol: 0.12, at: R(0, 0.7) })), { wave: 'sine', f: [0, 86, 1, 34], len: 0.4, vol: 0.4 }],
    rubble: () => [...times(8, (i, u) => ({ wave: 'white', f: [0, R(420, 1000), 1, R(130, 240)], q: 1.4, len: R(0.05, 0.12), vol: R(0.26, 0.44) * (1 - u * 0.45), at: u * 0.44 + R(0, 0.04) })), ...times(3, i => ({ wave: 'white', f: R(2600, 4300), q: 2, len: 0.04, vol: 0.24, at: i * R(0.05, 0.12) })), { wave: 'sine', f: [0, 120, 1, 45], len: 0.22, vol: 0.32 }],
    dent: () => [{ wave: 'sine', f: [0, 118, 1, 29], len: 0.5, vol: 0.56 }, { wave: 'white', f: [0, 1500, 1, 110], len: 0.55, vol: 0.6 }, ...metal(233, 0.12, 0.01, 0.7), ...groan(0.6, 0.55, 0.16)],
    cannon: () => [{ wave: 'white', cut: ['highpass', 2600], len: 0.035, vol: 0.4 }, { wave: 'sine', f: [0, 155, 1, 32], len: 0.6, vol: 0.56 }, { wave: 'white', len: 0.5, vol: 0.6, cut: ['lowpass', [0, 2600, 1, 120]] }, { wave: 'brown', len: 1.3, vol: 0.6, cut: ['lowpass', [0, 300, 1, 70]] }],
    overheat: () => [{ wave: 'white', cut: ['highpass', 2500], len: 0.95, vol: 0.3, am: [21, 0.35], env: [0, 0, 0.04, 1, 0.6, 0.7, 1, 0] }, { wave: 'sine', f: [0, 1420, 0.2, 2080, 1, 1650], len: 0.8, vol: 0.09, fm: [9, 32], env: [0, 0, 0.08, 1, 1, 0] }, ...metal(277, 0.08, 0, 0.5)],
    fullSteam: () => [{ wave: 'white', f: [0, 1500, 0.3, 4200, 1, 1800], q: 0.6, len: 1.1, vol: 0.32, env: [0, 0, 0.05, 1, 1, 0] }, ...[523.3, 659.3, 784, 1046.5].flatMap((f, i) => [{ wave: 'triangle', f, len: 0.95 - i * 0.08, vol: 0.12, at: i * 0.075 }, { wave: 'sine', f: f * 2, len: 0.5, vol: 0.035, at: i * 0.075 }])],
    // Эти три есть и в sound.js, но там они вышли бледно
    boss: () => beast({ f: [0, 96, 0.2, 196, 0.55, 158, 1, 62], len: 1.3, vol: 0.46, mouth: 0.95, rough: 33, tear: 0.32, hiss: 0.32, deep: 0.6 }),
    explode: () => [{ wave: 'sine', f: [0, 138, 1, 29], len: 0.6, vol: 0.5 }, { wave: 'white', len: 0.5, vol: 0.5, cut: ['lowpass', [0, 2700, 0.3, 700, 1, 110]] }, { wave: 'brown', len: 1.1, vol: 0.6, cut: ['lowpass', [0, 360, 1, 75]] }, ...times(4, () => ({ wave: 'white', f: R(700, 1700), q: 1.8, len: R(0.03, 0.06), vol: 0.14, at: R(0.16, 0.6) }))],
    crash: () => [{ wave: 'white', f: [0, 1500, 1, 190], len: 0.22, vol: 0.46 }, { wave: 'sine', f: [0, 116, 1, 40], len: 0.3, vol: 0.38 }, ...metal(277, 0.06, 0, 0.4), ...times(5, (i, u) => ({ wave: 'white', f: [0, R(500, 1150), 1, R(180, 300)], q: 1.5, len: R(0.05, 0.1), vol: 0.32 * (1 - u * 0.5), at: 0.05 + u * 0.3 + R(0, 0.03) }))],
    // ---------- Топка, погоня, проигрыш ----------
    furnace: () => [{ wave: 'white', len: 0.42, vol: 0.5, cut: ['lowpass', [0, 240, 0.3, 1250, 1, 220]], env: [0, 0, 0.18, 1, 1, 0] }, { wave: 'sine', f: [0, 98, 1, 46], len: 0.2, vol: 0.38 }, ...times(4, () => ({ wave: 'white', f: R(2600, 5200), q: 3, len: 0.025, vol: 0.12, at: R(0.05, 0.3) }))],
    boost: () => [...[0, 0.24, 0.44, 0.6, 0.73, 0.84, 0.94].map((at, i) => ({ wave: 'white', f: [0, 560 + i * 40, 1, 190], len: 0.13, vol: 0.46, at })), { wave: 'white', len: 1.3, vol: 0.26, cut: ['lowpass', [0, 220, 0.8, 2500, 1, 700]], env: [0, 0, 0.75, 1, 1, 0] }, { wave: 'sawtooth', f: [0, 62, 0.8, 99, 1, 92], len: 1.3, vol: 0.2, cut: ['lowpass', [0, 260, 0.8, 620, 1, 300]], env: [0, 0, 0.6, 1, 1, 0] }],
    gnaw: () => times(3, i => ({ wave: 'white', f: [0, R(750, 1300), 1, R(350, 600)], q: 2.2, len: R(0.03, 0.055), vol: R(0.7, 1), at: i * R(0.05, 0.08) })),
    gift: () => [{ wave: 'white', f: [0, 700, 1, 200], len: 0.12, vol: 0.34 }, ...[880, 1174.7, 1480].map((f, i) => ({ wave: 'sine', f, len: 0.55, vol: 0.075, at: 0.09 + i * 0.07 }))],
    blackout: () => [{ wave: 'white', f: [0, 1900, 1, 300], len: 0.09, vol: 0.46 }, { wave: 'sawtooth', f: [0, 205, 1, 26], len: 1.8, vol: 0.24, cut: ['lowpass', [0, 1000, 1, 90]], env: [0, 0, 0.03, 1, 0.6, 0.7, 1, 0] }, { wave: 'sine', f: [0, 103, 1, 24], len: 1.8, vol: 0.34, env: [0, 0, 0.03, 1, 1, 0] }, { wave: 'brown', len: 2, vol: 0.4, cut: ['lowpass', [0, 500, 1, 90]], env: [0, 0, 0.3, 1, 1, 0] }],
    swarm: () => [...times(5, (i, u) => { const f = R(105, 170); return beast({ f: [0, f, 0.2, f * 1.6, 1, f * 0.6], len: R(0.45, 0.8), vol: 0.26, at: u * 1 + R(0, 0.1), mouth: R(0.95, 1.2), rough: 36, tear: 0.34, hiss: 0.3, deep: 0.3 }); }).flat(), ...times(6, (i, u) => ({ wave: 'white', f: R(500, 1000), q: 2.2, len: 0.045, vol: 0.3, at: 0.1 + u * 1.3 + R(0, 0.1) }))],
  };
  // make рисует звук целиком. Высота каждый раз чуть другая, чтобы повтор не резал слух
  const WET = { howl: 1, caw: 0.9, thunder: 0.7, omen: 0.5, giantRoar: 0.6, wyrmRoar: 0.6, mireRoar: 0.4, lordRise: 0.5, bossHurt: 0.45, boss: 0.4, explode: 0.35, bossDie: 0.6, bossRise: 0.6, rockfall: 0.5, cannon: 0.7, uncouple: 0.45, dent: 0.3, starHit: 0.4, starFall: 0.4, fullSteam: 0.35, iceWall: 0.35, eyes: 0.6, breath: 0.25, broken: 0.2 }; // сколько эха
  const LOUD = { boss: 0.75, explode: 0.5, crash: 0.9, thunder: 0.5, omen: 0.75, howl: 0.75, giantRoar: 0.6, wyrmRoar: 0.8, mireRoar: 0.8, lordRise: 0.62, bossDie: 0.55, bossWake: 0.6, bossRise: 0.64, iceWall: 0.5, breath: 0.6, rockfall: 0.42, cannon: 0.52, dent: 0.7, blackout: 0.5, overheat: 0.75 }; // громче прежних звуков только рёв
  const make = (ctx, out, name, t = ctx.currentTime) => { const k = R(0.955, 1.045), loud = LOUD[name] || 1, wet = WET[name], to = ctx.createGain(); to.connect(out); if (wet) { const send = ctx.createGain(); send.gain.value = wet; to.connect(send).connect(room(ctx, out)); } for (const o of KIT[name]()) voice(ctx, to, t, o, k, loud); };

  // ---------- Подключение к window.Sound ----------
  const S = window.Sound, old = S && { ...S }, own = n => !!(old.knows && old.knows(n)), LIMIT = { boss: 0.4, explode: 0.14, crash: 0.13, gnaw: 0.17, furnace: 0.2, broken: 0.25, thunder: 0.3, starFall: 0.5, creak: 0.5, rockfall: 0.3, rubble: 0.12, cannon: 0.2, bossHurt: 1, howl: 1.5 };
  let ctx = null, bus, master, tune, fx, level = [1, 1], shower = null, wetness = 0, muted = false, paused = false, live = []; const last = new Map();
  function gate() { if (!ctx) return; master.gain.value = muted || paused ? 0 : 0.76; if (paused) ctx.suspend().catch(() => {}); else if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  function unlock() {
    if (ctx) { if (!paused && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; } const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    try { ctx = new Audio(); [bus, master] = chain(ctx); [tune, fx] = level.map(v => { const g = ctx.createGain(); g.gain.value = v; g.connect(bus); return g; }); gate(); if (window.Score) window.Score.attach(ctx, tune); setTimeout(() => { bank(ctx); room(ctx, fx); if (wetness) S.rain(wetness); }, 80); } catch { ctx = null; } // шумы и эхо готовим заранее, чтобы первый рёв не дёрнул картинку
  }
  // Тот же выход, что в sound.js: сжатие пиков и общая громкость
  function chain(ctx) { const bus = ctx.createDynamicsCompressor(), master = ctx.createGain(); bus.threshold.value = -15; bus.knee.value = 10; bus.ratio.value = 6; bus.attack.value = 0.003; bus.release.value = 0.16; bus.connect(master).connect(ctx.destination); master.gain.value = 0.76; return [bus, master]; }
  if (S) Object.assign(S, {
    knows: n => own(n) || Object.hasOwn(KIT, n),
    play(n, d) { if (own(n) || !Object.hasOwn(KIT, n)) return old.play(n, d); if (!ctx || muted || paused || ctx.state !== 'running') return; const t = ctx.currentTime; if (t - (last.has(n) ? last.get(n) : -10) < (LIMIT[n] || 0.1)) return; live = live.filter(e => e > t); if (live.length > 7 && !WET[n]) return; live.push(t + 1); last.set(n, t); make(ctx, fx, n); }, // сразу много звуков: мелкие пропускаем
    // Дождь: ровный шорох, громкость от 0 до 1
    rain(a) { wetness = a; if (!ctx) return; if (!shower && a > 0.02) { const n = ctx.createBufferSource(), hi = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = bank(ctx).white; n.loop = true; hi.type = 'highpass'; hi.frequency.value = 700; lo.type = 'lowpass'; lo.frequency.value = 4200; g.gain.value = 0; n.connect(hi).connect(lo).connect(g).connect(fx); n.start(); shower = g; } if (shower) shower.gain.setTargetAtTime(a * 0.034, ctx.currentTime, 0.6); },
    volume(m, s) { level = [m, s]; old.volume && old.volume(m, s); if (ctx) { tune.gain.value = m; fx.gain.value = s; } },
    unlock() { old.unlock && old.unlock(); unlock(); }, setMuted(v) { muted = !!v; old.setMuted && old.setMuted(v); gate(); }, pause() { paused = true; old.pause && old.pause(); gate(); }, resume() { paused = false; old.resume && old.resume(); gate(); },
  });
  return { NAMES: Object.keys(KIT), make, chain };
})();

// Запасная музыка боссов, рассвета и меню. Считается кодом, без файлов: у каждого босса свой темп, лад и голоса. Есть запись в tracks.js (Sound.scenes), и здешняя молчит, не считается и не занимает память. Играет у пятого босса, записи для него нет, и везде, если tracks.js не загрузился.
// Рисуется заранее в отдельном потоке, к выходу босса дорожка уже готова. Потока не дали или не успели: играет прежняя музыка погони. Проверка без колонок: qa/noise3d.cjs
window.Score = (() => {
  'use strict';
  // Функция уходит в отдельный поток текстом, поэтому снаружи ничего не берёт. main: сама музыка, heat: накал поверх неё, когда босс почти побит. Обе в два канала и одной длины
  function compose(kind, SR) {
    const { PI, sin, exp, tanh, floor, min, max, pow, tan, abs, sqrt, round } = Math, TAU = PI * 2; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    const hz = n => 440 * pow(2, (n - 69) / 12), PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, note = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
    const CH = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], dim: [0, 3, 6], sus: [0, 5, 7], add: [0, 4, 7, 14] }, chord = s => { const m = /^([A-G][#b]?)(.*)$/.exec(s), r = note(m[1] + '0') - 12; return { r: ((r % 12) + 12) % 12, set: CH[m[2]] }; };
    const over = (c, lo, i) => { const all = []; for (let o = 0; o < 9; o++) for (const x of c.set) all.push(c.r + 12 * o + x); all.sort((a, b) => a - b); const k = all.findIndex(n => n >= lo); return all[k + i]; }, low = (c, lo) => { let n = c.r; while (n < lo) n += 12; return n; };
    const song = SONGS()[kind], step = 60 / song.bpm / song.div, bar = step * song.steps, N = round(bar * song.bars * SR), hiss = new Float32Array(SR * 2 | 0); for (let i = 0; i < hiss.length; i++) hiss[i] = rnd() * 2 - 1;
    const desk = () => ({ l: new Float32Array(N), r: new Float32Array(N), dl: new Float32Array(N), dr: new Float32Array(N), send: new Float32Array(N), kicks: [] }), main = desk(), heat = song.heat ? desk() : null; let on = main;
    // ---------- Голоса ----------
    const saw = (p, dt) => { let v = 2 * p - 1; if (p < dt) { p /= dt; v -= p + p - p * p - 1; } else if (p > 1 - dt) { p = (p - 1) / dt; v -= p * p + p + p + 1; } return v; };
    // Тон из расстроенных пил. cut: [низ, размах, подъём, спад] фильтра, forms: пасть хора или гобоя, from: откуда скользит нота
    function tone(t, len, n, vol, o) {
      const f0 = hz(n), A = max(1, (o.a || 0.004) * SR), L = len * SR, r = o.r || 0.06, total = floor(L + r * 5 * SR), dc = exp(-1 / ((o.d || 0.2) * SR)), rc = exp(-1 / (r * SR)), s = o.s === undefined ? 0.6 : o.s, det = o.det || [0], K = det.length, ph = det.map(() => rnd()), mul = det.map(c => pow(2, c / 1200)), wide = o.wide === undefined ? 0.7 : o.wide;
      const pl = det.map((_, i) => sqrt(min(1, max(0, 0.5 - (o.pan || 0) / 2 - (K > 1 ? (i / (K - 1) - 0.5) * wide : 0))))), pr = pl.map(v => sqrt(1 - v * v)), [c0, c1, ca, cd] = o.cut || [900, 0, 0, 1], q = 1 / (o.q || 0.8), forms = o.forms, send = o.send || 0, drive = o.drive || 0, sub = o.sub || 0, vib = o.vib || [0, 0, 0], st = floor(t * SR) + N * 4, F = forms ? forms.map(([f, fq, g]) => { const w = tan(PI * f / SR), k = 1 / fq, a1 = 1 / (1 + w * (w + k)); return { a1, a2: w * a1, a3: w * w * a1, k, g, l1: 0, l2: 0, r1: 0, r2: 0 }; }) : null;
      let amp = 0, l1 = 0, l2 = 0, r1 = 0, r2 = 0, a1 = 0, a2 = 0, a3 = 0, dt = f0 / SR, sp = 0; const { l, r: rr, send: sd } = on, g = vol / sqrt(K);
      for (let i = 0; i < total; i++) {
        if (!(i & 15)) {
          const x = i / SR; let f = f0; if (o.from) f *= pow(2, (o.from / 12) * exp(-x / (o.glide || 0.05))); if (vib[1]) f *= 1 + vib[1] * min(1, x / (vib[2] || 0.01)) * sin(TAU * vib[0] * x); dt = f / SR;
          const w = tan(PI * min(SR * 0.42, c0 + c1 * (x < ca ? x / ca : exp(-(x - ca) / cd))) / SR); a1 = 1 / (1 + w * (w + q)); a2 = w * a1; a3 = w * a2;
        }
        if (i < A) amp += 1 / A; else if (i < L) amp = s + (amp - s) * dc; else amp *= rc;
        let x = 0, y = 0; for (let k = 0; k < K; k++) { let p = ph[k]; const d = dt * mul[k], v = o.pulse ? saw(p, d) - saw((p + o.pulse) % 1, d) : saw(p, d); x += v * pl[k]; y += v * pr[k]; p += d; ph[k] = p >= 1 ? p - 1 : p; }
        if (sub) { sp += dt; if (sp >= 1) sp -= 1; const v = sin(TAU * sp) * sub * K; x += v * 0.7; y += v * 0.7; }
        if (F) { let sx = 0, sy = 0; for (const f of F) { let v3 = x - f.l2, v1 = f.a1 * f.l1 + f.a2 * v3, v2 = f.l2 + f.a2 * f.l1 + f.a3 * v3; f.l1 = 2 * v1 - f.l1; f.l2 = 2 * v2 - f.l2; sx += v1 * f.k * f.g; v3 = y - f.r2; v1 = f.a1 * f.r1 + f.a2 * v3; v2 = f.r2 + f.a2 * f.r1 + f.a3 * v3; f.r1 = 2 * v1 - f.r1; f.r2 = 2 * v2 - f.r2; sy += v1 * f.k * f.g; } x = sx; y = sy; }
        let v3 = x - l2, v1 = a1 * l1 + a2 * v3, v2 = l2 + a2 * l1 + a3 * v3; l1 = 2 * v1 - l1; l2 = 2 * v2 - l2; x = v2; v3 = y - r2; v1 = a1 * r1 + a2 * v3; v2 = r2 + a2 * r1 + a3 * v3; r1 = 2 * v1 - r1; r2 = 2 * v2 - r2; y = v2;
        if (drive) { x = tanh(x * drive); y = tanh(y * drive); }
        const j = (st + i) % N, e = amp * g; x *= e; y *= e; l[j] += x; rr[j] += y; sd[j] += (x + y) * send;
      }
    }
    // Орган и колокол: синусы. parts: [кратность, громкость, спад]
    function sines(t, len, n, vol, parts, o = {}) {
      const st = floor(t * SR) + N * 4, { l, r, send: sd } = on, pan = o.pan || 0, gl = sqrt(0.5 - pan / 2), gr = sqrt(0.5 + pan / 2), total = floor((len + (o.r || 0.05) * 6) * SR), A = max(1, (o.a || 0.002) * SR), rc = exp(-1 / ((o.r || 0.05) * SR)); let env = 0; const f0 = hz(n), S = parts.map(([m, v, d]) => ({ c: 2 * Math.cos(TAU * f0 * m / SR), y1: 0, y2: -sin(TAU * f0 * m / SR), v, k: d ? exp(-1 / (d * SR)) : 1 })).filter((_, i) => f0 * parts[i][0] < SR * 0.45);
      for (let i = 0; i < total; i++) { let x = 0; for (const q of S) { const y = q.c * q.y1 - q.y2; q.y2 = q.y1; q.y1 = y; x += y * q.v; q.v *= q.k; } if (i < A) env += 1 / A; else if (i > len * SR) env *= rc; x *= vol * env * (o.trem ? 1 + 0.12 * sin(TAU * 5.6 * i / SR) : 1); const j = (st + i) % N; l[j] += x * gl; r[j] += x * gr; sd[j] += x * (o.send || 0); }
    }
    // Удар: тело с падающей высотой, призвуки кожи, шлепок
    function drum(t, f, vol, o = {}) {
      const d = o.d || 0.3, total = floor(d * 6 * SR), st = floor((t + R(-0.002, 0.002)) * SR) + N * 4, { dl, dr, send: sd } = on, pan = o.pan || 0, gl = sqrt(0.5 - pan / 2), gr = sqrt(0.5 + pan / 2), drop = o.drop || 1.1, dk = exp(-1 / ((o.dt || 0.02) * SR)), e1 = exp(-1 / (d * SR)), e2 = exp(-1 / (d * 0.42 * SR)), en = exp(-1 / ((o.nd || 0.018) * SR)), nv = o.noise === undefined ? 0.5 : o.noise, lp = 1 - exp(-TAU * (o.nf || 1800) / SR); let p = 0, p2 = 0, a = 1, b = 1, c = 1, bend = drop, z = 0, k = floor(rnd() * hiss.length); const skin = o.skin || 0.34;
      for (let i = 0; i < total; i++) { const ff = f * (1 + bend) / SR; bend *= dk; p += ff; p2 += ff * 1.59; z += lp * (hiss[k] - z); if (++k >= hiss.length) k = 0; let x = sin(TAU * p) * a + sin(TAU * p2) * b * skin + z * c * nv * 1.6; a *= e1; b *= e2; c *= en; x = tanh(x * 1.5) * vol * min(1, i / 24); const j = (st + i) % N; dl[j] += x * gl; dr[j] += x * gr; sd[j] += x * (o.send === undefined ? 0.3 : o.send); }
      if (o.duck) on.kicks.push(t);
    }
    // Шум: щётка, тарелка, шипение. band: [частота, острота], hp: только верх
    function dust(t, d, vol, f, o = {}) {
      const total = floor(d * 6 * SR), st = floor((t + R(-0.002, 0.002)) * SR) + N * 4, { dl, dr, send: sd } = on, pan = o.pan || 0, gl = sqrt(0.5 - pan / 2), gr = sqrt(0.5 + pan / 2), e = exp(-1 / (d * SR)), A = max(1, (o.a || 0.001) * SR), q = 1 / (o.q || 0.7); let a = 0, l1 = 0, l2 = 0, a1 = 0, a2 = 0, a3 = 0, k = floor(rnd() * hiss.length);
      for (let i = 0; i < total; i++) { if (!(i & 31)) { const w = tan(PI * min(SR * 0.44, f * pow(o.to || 1, i / total)) / SR); a1 = 1 / (1 + w * (w + q)); a2 = w * a1; a3 = w * a2; } const n = hiss[k]; if (++k >= hiss.length) k = 0; const v3 = n - l2, v1 = a1 * l1 + a2 * v3, v2 = l2 + a2 * l1 + a3 * v3; l1 = 2 * v1 - l1; l2 = 2 * v2 - l2; let x = o.band ? v1 * q : n - q * v1 - v2; if (i < A) a += 1 / A; else a *= e; if (o.am) x *= max(0, sin(TAU * o.am * i / SR)); x *= a * vol; const j = (st + i) % N; dl[j] += x * gl; dr[j] += x * gr; sd[j] += x * (o.send === undefined ? 0.15 : o.send); }
    }
    // Гитарная струна: щипок бежит по кольцу и глохнет, как настоящий
    function pick(t, n, vol, pan = 0, ring = 1) {
      const L = SR / hz(n) - 0.5, len = floor(L), frac = L - len, ap = (1 - frac) / (1 + frac), buf = new Float32Array(len), hit = max(1, floor(len * 0.17)), st = floor(t * SR) + N * 4, total = floor(2.6 * ring * SR), { l, r, send: sd } = on, gl = sqrt(0.5 - pan / 2), gr = sqrt(0.5 + pan / 2), keep = pow(0.001, 1 / (hz(n) * 2.9 * ring)); let z = 0, k = floor(rnd() * hiss.length), p = 0, x1 = 0, y1 = 0, b1 = 0, b2 = 0, prev = 0;
      for (let i = 0; i < len; i++) { z += 0.24 * (hiss[(k + i) % hiss.length] - z); buf[i] = z * 1.5; } const raw = buf.slice(); for (let i = 0; i < len; i++) buf[i] -= raw[(i + len - hit) % len] * 0.9;
      const w = 2 * sin(PI * 118 / SR); for (let i = 0; i < total; i++) { const v = buf[p], a = (v + prev) * 0.5; prev = v; const y = ap * a + x1 - ap * y1; x1 = a; y1 = y; buf[p] = y * keep; if (++p >= len) p = 0; b1 += w * (v - b1 * 0.35 - b2); b2 += w * b1; const x = (v + b1 * 0.5) * vol * min(1, (total - i) / 2400); const j = (st + i) % N; l[j] += x * gl; r[j] += x * gr; sd[j] += x * 0.7; }
    }
    // ---------- Инструменты ----------
    const S3 = [-9, 0, 9], S5 = [-13, 1, 12], AH = [[620, 7, 1], [1080, 9, 0.7], [2650, 12, 0.35]], OH = [[400, 7, 1], [760, 9, 0.6], [2500, 12, 0.18]];
    const I = {
      kick: (t, v = 1) => drum(t, 50, 0.5 * v, { d: 0.12, drop: 4.2, dt: 0.022, noise: 0.9, nf: 3600, nd: 0.007, send: 0.05, duck: 1 }),
      taiko: (t, v = 1, pan = 0, f = 72) => drum(t, f * 1.12, 0.46 * v, { d: 0.22, drop: 1.1, dt: 0.03, skin: 0.75, noise: 1, nf: 1900, nd: 0.022, pan, send: 0.4 }),
      tom: (t, f, v = 1, pan = 0) => drum(t, f, 0.5 * v, { d: 0.16, drop: 0.7, dt: 0.02, noise: 0.45, nf: 2400, nd: 0.012, pan, send: 0.26 }),
      stomp: (t, v = 1) => { drum(t, 41, 0.62 * v, { d: 0.42, drop: 3, dt: 0.045, noise: 1, nf: 900, nd: 0.06, send: 0.42, duck: 1 }); drum(t + 0.03, 76, 0.42 * v, { d: 0.26, skin: 0.8, noise: 1.1, nf: 1700, nd: 0.05, send: 0.6 }); },
      snare: (t, v = 1) => { dust(t, 0.075, 0.48 * v, 1900, { band: 1, q: 0.6, send: song.room > 3 ? 0.7 : 0.35 }); dust(t, 0.05, 0.22 * v, 5200, { send: 0.2 }); drum(t, 184, 0.4 * v, { d: 0.06, drop: 0.5, noise: 0.2, send: 0.2 }); },
      brush: (t, v = 1, pan = 0.15) => dust(t, 0.016 + 0.014 * v, 0.23 * v, 4300, { pan, send: 0.08 }),
      crash: (t, v = 1) => { dust(t, 0.55, 0.3 * v, 4200, { a: 0.003, send: 0.35, pan: -0.25 }); dust(t, 0.8, 0.16 * v, 7600, { a: 0.003, send: 0.3, pan: 0.3 }); },
      rise: (t, len, v = 1) => dust(t, len / 6, 0.13 * v, 700, { a: len * 0.97, band: 1, q: 1.2, to: 9, send: 0.4 }),
      rail: (t, v = 1, f = 74, pan = 0.35) => sines(t, 0.02, f, 0.15 * v, [[1, 1, 0.32], [2.76, 0.7, 0.2], [5.4, 0.45, 0.11], [1.47, 0.4, 0.26], [3.9, 0.35, 0.14]], { r: 0.35, pan, send: 0.5 }),
      bass: (t, len, n, v = 1) => tone(t, len, n, 0.34 * v, { a: 0.003, d: 0.12, s: 0.6, r: 0.022, det: [-5, 5], cut: [300, 2100, 0.004, 0.08], q: 1.2, sub: 0.2, drive: 2.2, wide: 0.25, send: 0.03 }),
      spic: (t, n, v = 1, pan = 0) => tone(t + R(0, 0.006), 0.055, n, 0.46 * v, { a: 0.006, d: 0.09, s: 0.25, r: 0.05, det: S3, cut: [800, 2300, 0.006, 0.06], pan, wide: 0.6, send: 0.34 }),
      long: (t, len, n, v = 1) => tone(t, len, n, 0.27 * v, { a: 0.09, d: 0.6, s: 0.85, r: 0.16, det: [-15, -6, 7, 16], cut: [1300, 700, 0.3, 1.2], q: 0.6, vib: [5.4, 0.004, 0.4], wide: 1, send: 0.55 }),
      horn: (t, len, n, v = 1) => tone(t, len, n, 0.34 * v, { a: 0.034, d: 0.3, s: 0.74, r: 0.1, det: [-9, -2, 7], cut: [380, 1250 * v, 0.08, 0.6], q: 0.75, from: -0.7, glide: 0.022, vib: [5, 0.0035, 0.5], drive: 0.8, wide: 0.55, send: 0.42 }),
      braam: (t, n, v = 1, len = 1.5) => { for (const [k, u] of [[0, 1], [7, 0.55], [12, 0.75]]) tone(t, len, n + k, 0.44 * v * u, { a: 0.03, d: 0.9, s: 0.35, r: 0.3, det: S5, cut: [190, 2800, 0.09, 0.55], q: 1.2, from: -0.5, glide: 0.05, drive: 2.1, sub: k ? 0 : 0.2, wide: 0.85, send: 0.4 }); },
      choir: (t, len, n, v = 1, oh) => tone(t, len, n, 0.62 * v, { a: 0.16, d: 0.8, s: 0.9, r: 0.24, det: S5, forms: oh ? OH : AH, cut: [3800, 0, 0, 1], vib: [5.1, 0.006, 0.3], wide: 1, send: 0.6 }),
      reed: (t, len, n, v = 1, from = 0) => tone(t, len, n, 0.38 * v, { a: 0.022, d: 0.3, s: 0.8, r: 0.05, det: [-4, 4], pulse: 0.27, forms: [[950, 3, 1], [2350, 6, 0.75], [3700, 8, 0.3]], cut: [5200, 0, 0, 1], from, glide: 0.045, vib: [5.9, 0.011, 0.35], wide: 0.3, send: 0.42 }),
      organ: (t, len, n, v = 1, pan = 0) => sines(t, len, n, 0.07 * v, [[1, 1], [2, 0.8], [3, 0.42], [4, 0.5], [6, 0.24], [8, 0.2], [0.5, 0.5]], { a: 0.012, r: 0.05, pan, trem: 1, send: 0.5 }),
      bell: (t, n, v = 1, pan = 0) => sines(t, 0.02, n, 0.12 * v, [[1, 1, 0.75], [2, 0.55, 0.5], [2.76, 0.42, 0.3], [5.4, 0.2, 0.13], [0.5, 0.25, 1]], { r: 0.8, pan, send: 0.7 }),
      tower: (t, n, v = 1) => sines(t, 0.05, n, 0.3 * v, [[0.5, 0.6, 2.6], [1, 1, 1.9], [1.2, 0.55, 1.3], [1.5, 0.4, 1.2], [2, 0.7, 0.9], [2.66, 0.4, 0.5], [4.1, 0.25, 0.25]], { r: 1.8, send: 0.5 }),
      howl: (t, len, n, v = 1) => tone(t, len, n, 0.3 * v, { a: 0.4, d: 1, s: 0.9, r: 0.35, det: [-6, 7], forms: [[hz(n) * 1.02, 5, 1], [hz(n) * 2.1, 6, 0.22]], cut: [1500, 0, 0, 1], from: -7, glide: 0.24, vib: [4.6, 0.012, 0.8], wide: 0.8, send: 0.9 }),
      frog: (t, v = 1, f = 640, pan = -0.4) => dust(t, 0.05, 4 * v, f, { band: 1, q: 5, am: 44, to: 0.7, pan, send: 0.3 }),
      guitar: (t, n, v = 1, pan = 0) => pick(t, n, 0.62 * v, pan),
      bubble: (t, f, pan) => drum(t, f, 0.22, { d: 0.035, drop: -0.55, dt: 0.03, noise: 0, pan, send: 0.5 }),
      hissing: (t, v = 1) => dust(t, 0.11, 0.3 * v, 5600, { a: 0.4, send: 0.4, pan: -0.3 }),
      pluck: (t, n, v = 1, pan = 0) => tone(t, 0.02, n, 0.42 * v, { a: 0.002, d: 0.3, s: 0, r: 0.38, det: [-3, 3], cut: [300, 3200, 0.001, 0.09], pan, wide: 0.5, send: 0.4 }),
    };
    // ---------- Ноты ----------
    const at = (b, s) => b * bar + s * step, every = (from, to, f) => { for (let b = from; b < to; b++) f(b, chord(song.chords[b % song.chords.length])); };
    // Мелодия строкой: нота:длина в шагах, r пауза
    const line = (b, str, f) => { let s = 0; for (const w of str.split(/[\s|]+/)) { if (!w) continue; const [n, d] = w.split(':'); if (n !== 'r') f(at(b, s), d * step, note(n)); s += +d; } };
    const hits = (b, str, f) => { for (let i = 0; i < str.length; i++) if (str[i] !== '.') f(at(b, i), str[i] / 9, i); };
    song.write(I, { at, bar, step, every, line, hits, over, low, note, R, to: d => { on = d ? heat : main; } });
    // ---------- Сведение: эхо, провал под бочкой, мягкий потолок ----------
    const LINES = [1021, 1187, 1361, 1523, 1741, 1907, 2087, 2311].map(n => floor(n * SR / 32000)), rt = song.room || 2.4;
    function finish(d) {
      const { l, r, dl, dr, send } = d, rings = LINES.map(n => new Float32Array(n)), pos = LINES.map(() => 0), z = new Float32Array(8), g = LINES.map(n => pow(10, -3 * n / SR / rt)), damp = 1 - exp(-TAU * 4200 / SR), pre = floor(0.018 * SR), warm = min(N, floor(2 * SR)), o = new Float32Array(8); let lo = 0;
      for (let i = -warm; i < N; i++) { const x0 = send[(i - pre + N * 4) % N]; lo += 0.03 * (x0 - lo); const x = (x0 - lo) * 0.5; let sum = 0; for (let k = 0; k < 8; k++) { const v = rings[k][pos[k]]; z[k] += damp * (v - z[k]); o[k] = z[k] * g[k]; sum += o[k]; } sum *= 0.25; for (let k = 0; k < 8; k++) { rings[k][pos[k]] = o[k] - sum + (k & 1 ? -x : x); if (++pos[k] >= rings[k].length) pos[k] = 0; } if (i >= 0) { l[i] += (o[0] + o[2] - o[4] + o[6]) * 0.55; r[i] += (o[1] - o[3] + o[5] + o[7]) * 0.55; } }
      // Музыка чуть приседает под бочку, и удар слышно
      const duck = new Float32Array(N).fill(1); for (const t of d.kicks) { const st = floor(t * SR) + N * 4, n = floor(0.3 * SR); for (let i = 0; i < n; i++) { const j = (st + i) % N, v = 1 - 0.42 * exp(-i / (0.075 * SR)) * min(1, i / 60); if (v < duck[j]) duck[j] = v; } }
      let sum = 0, y1 = 0, y2 = 0, x1 = 0, z1 = 0; const a = 1 / (1 + TAU * 180 / SR); for (let i = 0; i < N; i++) { l[i] = l[i] * duck[i] + dl[i]; r[i] = r[i] * duck[i] + dr[i]; const x = (l[i] + r[i]) / 2; y1 = a * (y1 + x - x1); x1 = x; y2 = a * (y2 + y1 - z1); z1 = y1; sum += y2 * y2; } return sqrt(sum / N);
    }
    const low1 = 1 - TAU * 34 / SR, k = 0.105 / max(1e-6, finish(main)); if (heat) finish(heat);
    for (const d of heat ? [main, heat] : [main]) for (const c of [d.l, d.r]) { let hp = 0, prev = 0; for (let i = 0; i < N; i++) { const x = c[i] * k; hp = low1 * (hp + x - prev); prev = x; c[i] = tanh(hp * 1.05) * 0.92 * (song.once ? min(1, (N - i) / (3.4 * SR)) ** 1.5 : 1); } }
    return { len: N, main: [main.l, main.r], heat: heat && [heat.l, heat.r], once: !!song.once };
    // ---------- Партитуры ----------
    // div: шагов в доле, steps: шагов в такте. p: инструменты (очередь), a: разметка тактов
    function SONGS() {
      const w = s => s.trim().split(/[\s|]+/), TRAIN = '6354835463548355'; // TRAIN: щётки стучат, как колёса по стыкам
      return {
        // Вожак: галоп стаи, рога и вой
        alpha: { bpm: 150, div: 4, steps: 16, bars: 24, room: 2.2, heat: 1, chords: w('Dm Dm Bb C Dm Dm Gm A | Dm Dm Bb C Dm F Gm A | Bb C Dm F Gm Gm A A'), write(p, a) {
          const { at, step, every, line, hits, over, low, note, to } = a;
          every(0, 24, (b, c) => { const end = b % 8 === 7, root = low(c, 31);
            hits(b, end ? '9..7..8.9...9...' : '9.....7.9..7....', (t, v) => p.kick(t, v)); hits(b, end ? '9..7..7.' : '9..6..5.8..6..57', (t, v, i) => p.taiko(t, v * 0.66, i % 4 ? 0.3 : -0.25, i % 4 ? 92 : 76)); if (end) hits(b, '........66778899', (t, v, i) => p.tom(t, 210 - (i - 8) * 15, v, (i - 11) / 7));
            hits(b, '....9.......9...', (t, v) => p.snare(t, v)); hits(b, TRAIN, (t, v, i) => p.brush(t, v, i % 2 ? 0.35 : -0.2)); if (b % 8 === 0) p.crash(at(b, 0), b ? 0.8 : 1);
            hits(b, '9.679.679.679.67', (t, v, i) => p.bass(t, step * (i % 4 ? 0.8 : 1.6), root + (i === 15 && b % 2 ? 2 : 0), v * 0.85));
            const k = [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 2, 4, 2]; hits(b, '9546854695468567', (t, v, i) => p.spic(t, over(c, 57, k[i]), v * (b < 8 ? 0.58 : 0.48), i % 2 ? 0.45 : 0.15)); if (b > 7) hits(b, '9...7...8...7...', (t, v) => p.spic(t, root + 12, v, -0.5)); });
          for (const [b, n] of [[0, 38], [8, 38], [16, 34], [22, 33]]) p.braam(at(b, 0), n, 0.8, 1.2);
          const A = 'D4:6 E4:2 F4:8 | E4:2 D4:2 A3:12 | Bb3:6 C4:2 D4:8 | E4:6 D4:2 C4:8 | D4:6 E4:2 F4:4 A4:4 | G4:2 F4:2 D4:12 | G4:6 F4:2 E4:4 D4:4 | E4:8 C#4:8', A2 = 'D4:6 E4:2 F4:8 | E4:2 D4:2 A3:12 | Bb3:6 C4:2 D4:8 | E4:6 F4:2 G4:8 | A4:6 G4:2 F4:4 A4:4 | C5:6 A4:2 F4:8 | Bb4:6 A4:2 G4:4 F4:4 | E4:4 G4:4 C#5:8', B = 'D5:12 C5:4 | C5:8 G4:8 | A4:12 G4:2 F4:2 | A4:8 C5:8 | Bb4:12 A4:4 | G4:8 D5:8 | C#5:12 Bb4:4 | A4:14 r:2';
          line(0, A, (t, d, n) => p.horn(t, d * 0.94, n, 0.8)); line(8, A2, (t, d, n) => { p.horn(t, d * 0.94, n, 0.85); p.long(t, d, n + 12, 0.42); }); line(16, B, (t, d, n) => { p.horn(t, d * 0.94, n, 0.9); p.horn(t, d * 0.94, n - 12, 0.6); p.long(t, d, n, 0.6); });
          for (const [b, s, n, l] of [[3, 6, 'E4', 22], [7, 4, 'A4', 24], [13, 10, 'C5', 20], [20, 8, 'G4', 26]]) p.howl(at(b, s), step * l, note(n), 0.55); p.rise(at(6, 0), step * 32, 0.8); p.rise(at(22, 0), step * 32, 1);
          to(1); every(0, 24, (b, c) => { hits(b, '7575857575758578', (t, v, i) => p.tom(t, [132, 104, 118, 92][i % 4], v * 0.8, i % 2 ? 0.55 : -0.55)); hits(b, '..7...7...7...7.', (t, v) => p.brush(t, v * 1.6, 0.5)); for (let i = 0; i < 16; i++) p.spic(at(b, i), over(c, 74, i % 4 === 3 ? 1 : 0), i % 4 ? 0.36 : 0.52, i % 2 ? 0.7 : -0.7); });
        } },
        // Великан: полтемпа, шаги, лёд и низкий хор
        giant: { bpm: 84, div: 4, steps: 16, bars: 12, room: 3.2, heat: 1, chords: w('Cm Cm Ab Ab Fm Fm G G Cm Ab Fm G'), write(p, a) {
          const { at, step, bar, every, line, hits, over, low, to } = a;
          every(0, 12, (b, c) => { const root = low(c, 31), end = b % 4 === 3;
            hits(b, end ? '9.......8.....7.' : '9.......8.......', (t, v) => p.stomp(t, v * 0.9)); hits(b, '....9.......9...', (t, v, i) => { p.snare(t, v * (b % 2 && i > 8 ? 0.95 : 0.75)); p.rail(t, v * 0.8, b % 2 ? 91 : 86, 0.4); }); hits(b, b % 2 ? '..4..45...4.4.55' : '......5..4..5..4', (t, v, i) => p.taiko(t, v * 0.8, i % 4 ? 0.4 : -0.4, 92)); if (end) hits(b, '..........677889', (t, v, i) => p.tom(t, 150 - (i - 10) * 12, v, (i - 12) / 5));
            hits(b, '9..7..8.9..7..86', (t, v, i) => p.bass(t, step * 1.7, root + (i === 15 ? 1 : 0), v * 0.95)); [0, 2, 4, 3, 5, 4, 2, 1].forEach((k, i) => p.bell(at(b, i * 2), over(c, 72, k), i % 4 ? 0.62 : 0.85, i % 2 ? 0.5 : -0.5));
            for (let i = 0; i < 3; i++) p.choir(at(b, 0), bar * 0.93, over(c, 48, i), 0.42, 1); hits(b, '5353635353536356', (t, v, i) => p.spic(t, over(c, 48, i % 4 === 2 ? 2 : 0), v * 0.62, -0.4)); });
          for (const [b, n] of [[0, 36], [4, 41], [8, 36]]) { p.braam(at(b, 0), n, 1, 2); p.crash(at(b, 0), 0.8); }
          line(0, 'C4:12 D4:4 | Eb4:8 C4:8 | Ab3:12 C4:4 | Bb3:4 C4:4 Eb4:8 | F4:12 Eb4:4 | C4:8 Ab3:8 | B3:12 D4:4 | G4:14 r:2 | C5:8 G4:8 | Eb5:8 C5:8 | F4:8 Ab4:8 | G4:8 B4:8', (t, d, n) => { p.horn(t, d * 0.95, n, 0.92); p.horn(t, d * 0.95, n - 12, 0.7); if (t > at(8, 0) - 0.1) p.choir(t, d * 0.95, n, 0.5); });
          p.rise(at(7, 0), step * 16, 1); p.rise(at(11, 0), step * 16, 1);
          to(1); every(0, 12, (b, c) => { hits(b, '7455745574557478', (t, v, i) => p.tom(t, [110, 88, 98, 80][i % 4], v * 0.9, i % 2 ? 0.5 : -0.5)); for (let i = 0; i < 32; i++) p.spic(at(b, i / 2), over(c, 72, i % 8 > 5 ? 1 : 0), i % 4 ? 0.3 : 0.5, i % 2 ? 0.7 : -0.7); });
        } },
        // Змей: восточный лад, счёт 3+3+2, шипение и гобой, который скользит между нотами
        wyrm: { bpm: 156, div: 4, steps: 16, bars: 24, room: 2, heat: 1, chords: w('E E F E E E Dm E | E E F E E Am Dm E | Am Am F F Dm Dm E E'), write(p, a) {
          const { at, step, every, line, hits, over, low, note, to } = a, WIND = [0, 1, 4, 1, 0, 1, 0, -2, 0, 1, 4, 5, 4, 1, 0, 1];
          every(0, 24, (b, c) => { const root = low(c, 33), isE = c.r === 4, end = b % 8 === 7;
            hits(b, '9.....8.9.......', (t, v) => p.kick(t, v)); hits(b, end ? '9..8..8.9..8..99' : '9..7..7.8..7..7.', (t, v, i) => p.taiko(t, v * 0.85, i % 2 ? 0.35 : -0.3, i % 8 ? 96 : 74)); hits(b, '...7..9....7.89.', (t, v, i) => p.tom(t, i % 8 === 6 ? 330 : 290, v * 0.5, 0.45)); if (end) hits(b, '........67788999', (t, v, i) => p.tom(t, 140 + (i - 8) * 22, v * 0.9, (i - 11) / 6));
            hits(b, '9574956495749564', (t, v, i) => p.brush(t, v * 1.15, i % 2 ? -0.5 : 0.5)); hits(b, '....8.......8...', (t, v) => p.snare(t, v * 0.48)); if (b % 8 === 0) p.crash(at(b, 0), 0.85); if (b % 4 === 3) p.hissing(at(b, 6), 0.9);
            hits(b, '9..9..9.9..9..98', (t, v, i) => p.bass(t, step * (i % 8 === 6 ? 1.5 : 2.2), root + (i === 15 ? 1 : 0), v)); const k = [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 4, 3, 2]; hits(b, '9559559695595597', (t, v, i) => p.spic(t, isE ? 64 + WIND[i] : over(c, 62, k[i]), v * 0.66, i % 2 ? 0.4 : -0.1)); });
          for (const [b, n] of [[0, 40], [8, 40], [16, 33], [22, 40]]) p.braam(at(b, 0), n, 0.75, 1.1); p.braam(at(2, 0), 41, 0.5, 0.9); p.braam(at(10, 0), 41, 0.5, 0.9);
          const A = 'E4:6 F4:2 G#4:8 | A4:2 G#4:2 F4:4 E4:8 | F4:6 E4:2 D4:4 C4:4 | B3:14 r:2 | E4:4 G#4:4 B4:8 | C5:2 B4:2 A4:2 G#4:2 A4:4 F4:4 | D4:4 F4:4 A4:4 G#4:2 F4:2 | E4:14 r:2', A2 = 'E4:6 F4:2 G#4:8 | A4:2 G#4:2 F4:4 E4:8 | F4:6 G#4:2 A4:4 C5:4 | B4:14 r:2 | E5:6 D5:2 B4:8 | C5:2 B4:2 A4:4 C5:4 E5:4 | F5:4 D5:4 A4:4 G#4:2 F4:2 | E4:14 r:2', B = 'A4:12 B4:4 | C5:8 A4:8 | C5:12 D5:4 | C5:4 A4:4 F4:8 | D5:12 C5:4 | A4:8 F4:8 | G#4:12 A4:4 | B4:8 D5:8';
          let last = 0; const reed = (up, v) => (t, d, n) => { p.reed(t, d * 0.97, n + up, v, last ? Math.max(-4, Math.min(4, last - n)) : 0); last = n; };
          line(0, A, reed(12, 0.58)); line(8, A2, (t, d, n) => { p.reed(t, d * 0.97, n + 12, 0.42, -1); p.horn(t, d * 0.94, n, 0.85); }); line(16, B, (t, d, n) => { p.horn(t, d * 0.95, n, 0.9); p.long(t, d, n + 12, 0.62); }); p.rise(at(6, 0), step * 32, 0.8); p.rise(at(22, 0), step * 32, 1);
          to(1); every(0, 24, (b, c) => { hits(b, '8558558685585589', (t, v, i) => p.tom(t, [190, 150, 170][i % 3], v * 0.75, i % 2 ? 0.55 : -0.55)); for (let i = 0; i < 16; i++) p.spic(at(b, i), over(c, 76, i % 3 === 2 ? 1 : 0), i % 3 ? 0.34 : 0.52, i % 2 ? 0.7 : -0.7); });
        } },
        // Болотник: ленивые триоли, жабы, пузыри и кривая мелодия
        mire: { bpm: 108, div: 3, steps: 12, bars: 16, room: 2.6, heat: 1, chords: w('Gm Gm Eb D Gm Gm Cm D Eb Eb Gm Gm Cm D Gm D'), write(p, a) {
          const { at, step, bar, every, line, hits, over, low, note, to, R } = a;
          every(0, 16, (b, c) => { const root = low(c, 31), end = b % 8 === 7;
            hits(b, '9....69.....', (t, v) => p.kick(t, v)); hits(b, end ? '9..8..9.7889' : '9....67...6.', (t, v, i) => p.taiko(t, v * 0.9, i % 2 ? 0.3 : -0.3, i % 6 ? 92 : 68)); hits(b, '...9.....9..', (t, v) => { p.snare(t, v * 0.62); p.tom(t, 240, v * 0.8, 0.2); }); hits(b, '7.47.47.47.5', (t, v, i) => p.brush(t, v, i % 2 ? 0.4 : -0.3)); hits(b, '..5..8..5..8', (t, v, i) => p.frog(t, v * 0.8, i % 6 === 5 ? 520 : 760, i < 6 ? -0.55 : 0.55)); if (b % 8 === 0) p.crash(at(b, 0), 0.7);
            const log = [[0, 'G2'], [2, 'Bb2'], [3, 'D3'], [5, 'Db3'], [6, 'C3'], [8, 'Bb2'], [9, 'G2'], [11, 'F2']]; for (const [s, n] of log) p.tom(at(b, s), 440 * Math.pow(2, (note(n) - 57) / 12), 0.36, s % 2 ? 0.6 : -0.6);
            const walk = c.r === 7 ? [0, 0, 6, 5] : [0, 0, 7, 0]; [[0, 2.6], [5, 0.9], [6, 2.6], [11, 0.9]].forEach(([s, l], i) => p.bass(at(b, s), step * l, root + walk[i], i % 2 ? 0.75 : 1)); for (let i = 0; i < 3; i++) p.bubble(at(b, R(0, 12)), R(240, 620), R(-0.7, 0.7));
            for (const [s, k] of [[1, 0], [2, 1], [4, 2], [5, 1], [7, 0], [8, 1], [10, 2], [11, 3]]) p.spic(at(b, s), over(c, 55, k), 0.5, s % 2 ? 0.5 : -0.2); });
          const A = 'G3:5 Bb3:1 Db4:3 C4:3 | Bb3:2 A3:1 Bb3:3 G3:6 | G3:5 Bb3:1 Eb4:3 D4:3 | F#3:3 A3:3 D4:6 | G3:5 Bb3:1 Db4:3 C4:3 | D4:2 Db4:1 D4:3 G4:6 | Eb4:5 D4:1 C4:3 Eb4:3 | D4:3 C4:3 A3:6', B = 'G4:9 F4:3 | Eb4:6 Bb3:6 | D4:9 C4:3 | Bb3:6 G3:6 | C4:3 Eb4:3 G4:6 | F#4:3 A4:3 D4:6 | G4:11 r:1 | F#4:6 D4:6';
          line(0, A, (t, d, n) => { p.reed(t, d * 0.9, n, 0.85, 1.2); p.horn(t, d * 0.9, n - 12, 0.9); }); line(8, B, (t, d, n) => { p.horn(t, d * 0.94, n, 0.95); p.horn(t, d * 0.94, n - 12, 0.75); p.reed(t, d * 0.92, n + 12, 0.42, 1); }); every(8, 16, (b, c) => { for (let i = 0; i < 3; i++) p.choir(at(b, 0), bar * 0.94, over(c, 50, i), 0.4, 1); });
          for (const [b, n] of [[0, 43], [4, 43], [8, 39], [12, 36]]) p.braam(at(b, 0), n, 0.7, 1.4); p.rise(at(7, 0), bar, 0.9); p.rise(at(15, 0), bar, 0.9);
          to(1); every(0, 16, (b, c) => { hits(b, '756856756867', (t, v, i) => p.tom(t, [130, 104, 92][i % 3], v * 0.85, i % 2 ? 0.5 : -0.5)); for (let i = 0; i < 24; i++) p.spic(at(b, i / 2), over(c, 74, i % 6 > 3 ? 1 : 0), i % 6 ? 0.3 : 0.5, i % 2 ? 0.7 : -0.7); });
        } },
        // Хозяин Мглы: орган, хор и колокол. Сначала тяжёлый полушаг, к концу полный ход. На второй жизни игра поднимает дорожку на полтона
        dark: { bpm: 150, div: 4, steps: 16, bars: 24, room: 2.8, heat: 1, chords: w('Dm Bb Gm A Dm Bb Eb A | Dm Bb Gm A Dm F Eb A | Bb C Dm Dm Eb Eb A A'), write(p, a) {
          const { at, step, bar, every, line, hits, over, low, to } = a, RUN = [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 2, 4, 2];
          // Тяжёлое вступление: шаг, эхо, орган держит аккорды
          every(0, 8, (b, c) => { const root = low(c, 31); p.stomp(at(b, 0), 0.95); hits(b, b % 4 === 3 ? '........9.678889' : '..........5.7.8.', (t, v, i) => (i === 8 ? p.snare(t, 1) : p.taiko(t, v * 0.7, i % 4 ? 0.35 : -0.35, i % 4 ? 96 : 80))); if (b % 4 !== 3) p.snare(at(b, 8), 0.9);
            hits(b, '9.5.6.5.7.5.6.5.', (t, v) => p.bass(t, step * 1.5, root, v * 0.75)); for (let i = 0; i < 3; i++) p.organ(at(b, 0), bar * 0.94, over(c, 62, i), 0.5, (i - 1) * 0.5); p.organ(at(b, 0), bar * 0.94, root + 12, 0.7); });
          every(8, 24, (b, c) => { const root = low(c, 31), end = b % 8 === 7, full = b > 15;
            hits(b, full ? '9.....7.8..7....' : '9.....7.........', (t, v) => p.kick(t, v * 1.25)); hits(b, full ? '....9.......9...' : '........9.......', (t, v) => p.snare(t, v)); hits(b, end ? '9..7..9.67788999' : '8..5..6.....5.6.', (t, v, i) => p.taiko(t, v * 0.68, i % 2 ? 0.35 : -0.35, i % 4 ? 96 : 76)); if (full) hits(b, '7.5.7.5.7.5.7.5.', (t, v) => p.brush(t, v, 0.35));
            hits(b, '9.6.7.6.8.6.7.67', (t, v) => p.bass(t, step * 1.4, root, v * 0.85)); hits(b, '9546854695468567', (t, v, i) => p.spic(t, over(c, 57, RUN[i]), v * 0.52, i % 2 ? 0.5 : -0.5));
            if (full) for (let i = 0; i < 2; i++) p.organ(at(b, 0), bar * 0.94, over(c, 62, i), 0.4, i ? 0.5 : -0.5); else for (const q of [0, 6, 12]) for (let i = 0; i < 3; i++) p.organ(at(b, q), step * (q === 12 ? 3 : 4), over(c, 62, i), 0.46, (i - 1) * 0.5); });
          // Беглый пассаж органа закрывает каждую восьмёрку
          for (const b of [3, 7, 15]) line(b, 'r:8 A5:1 G5:1 F5:1 E5:1 D5:1 C#5:1 Bb4:1 A4:1', (t, d, n) => p.organ(t, d * 0.95, n, 0.8));
          for (const [b, v] of [[0, 0.8], [4, 0.6], [8, 0.8], [12, 0.55], [16, 0.8], [20, 0.6]]) p.tower(at(b, 0), 62, v); for (const b of [0, 8, 16]) p.crash(at(b, 0), 0.9); for (const [b, n] of [[0, 38], [8, 38], [16, 34], [20, 39]]) p.braam(at(b, 0), n, 0.62, 1.2);
          const A = 'D4:12 C#4:4 | D4:8 F4:8 | Bb3:12 A3:4 | A3:8 C#4:6 r:2 | D4:12 E4:4 | F4:8 D4:8 | Eb4:8 G4:8 | A4:6 r:10', A2 = 'D4:12 C#4:4 | D4:8 F4:8 | G4:12 F4:4 | E4:8 C#4:8 | A4:12 G4:4 | F4:4 G4:4 A4:8 | Bb4:12 G4:4 | A4:6 r:10', B = 'D5:12 C5:4 | E5:8 C5:8 | D5:12 E5:4 | F5:14 r:2 | Eb5:12 D5:4 | Bb4:8 G4:8 | A4:14 r:2 | C#5:8 E5:8';
          line(0, A, (t, d, n) => { p.choir(t, d * 0.96, n, 0.6, 1); p.horn(t, d * 0.95, n - 12, 0.6); }); line(8, A2, (t, d, n) => { p.horn(t, d * 0.95, n, 1); p.horn(t, d * 0.95, n - 12, 0.6); }); line(16, B, (t, d, n) => { p.choir(t, d * 0.96, n, 0.62); p.horn(t, d * 0.95, n - 12, 0.95); p.long(t, d, n, 0.55); }); p.rise(at(6, 0), step * 32, 0.8); p.rise(at(14, 0), step * 32, 1); p.rise(at(22, 0), step * 32, 1.1);
          to(1); every(0, 24, (b, c) => { hits(b, '7575757575757577', (t, v, i) => p.tom(t, [126, 100, 112, 90][i % 4], v * 0.85, i % 2 ? 0.55 : -0.55)); for (let i = 0; i < 16; i++) p.spic(at(b, i), over(c, 74, [0, 1, 2, 1][i % 4]), i % 4 ? 0.4 : 0.55, i % 2 ? 0.7 : -0.7); });
        } },
        // Меню: гитара у ночной дороги, тихие струнные и далёкий рожок
        menu: { bpm: 76, div: 4, steps: 16, bars: 12, room: 3.2, chords: w('Dm Dm Bb F Gm Dm Eb A Dm Bb Gm A'), write(p, a) {
          const { at, step, bar, every, line, hits, over, low, R } = a; every(0, 12, (b, c) => { [0, 2, 3, 4, 5, 4, 3, 2].forEach((k, i) => p.guitar(at(b, i * 2) + R(0, 0.012), over(c, 45, k), (i % 4 ? 0.58 : 0.8) * R(0.82, 1), i % 2 ? 0.3 : -0.3)); p.guitar(at(b, 0), low(c, 36), 1); p.guitar(at(b, 8), low(c, 36) + 7, 0.7); for (let i = 0; i < 3; i++) p.long(at(b, 0), bar * 0.97, over(c, 53, i), b < 4 ? 0.4 : 0.55); });
          line(4, 'D5:6 C5:2 Bb4:8 | A4:12 F4:4 | G4:8 Bb4:8 | A4:14 r:2 | D4:6 E4:2 F4:8 | F4:4 D4:4 Bb3:8 | G4:6 F4:2 E4:4 D4:4 | C#4:14 r:2', (t, d, n) => p.horn(t, d * 0.96, n, 0.62)); p.tower(at(0, 0), 62, 0.4); p.tower(at(8, 0), 62, 0.4); for (const [b, s, n] of [[3, 8, 72], [7, 8, 76], [11, 8, 69]]) p.bell(at(b, s), n, 0.2, b % 4 === 1 ? 0.5 : -0.5);
        } },
        // Рассвет: гитара, тёплые струнные, та же мелодия в мажоре. Последние такты пустые: там тает эхо
        dawn: { bpm: 80, div: 4, steps: 16, bars: 6, once: 1, room: 3, chords: w('D G Asus D D D'), write(p, a) {
          const { at, step, bar, every, line, over, low } = a; every(0, 4, (b, c) => { [0, 2, 3, 4, 5, 4, 3, 2].forEach((k, i) => p.pluck(at(b, i * 2), over(c, 50, k), i % 4 ? 0.6 : 0.85, i % 2 ? 0.35 : -0.25)); for (let i = 0; i < 3; i++) p.long(at(b, 0), bar * (b === 3 ? 1.5 : 0.96), over(c, 55, i), 0.55); p.pluck(at(b, 0), low(c, 36), 0.9); });
          line(0, 'F#4:6 G4:2 A4:8 | B4:6 A4:2 G4:8 | E4:4 F#4:4 A4:8 | D5:26', (t, d, n) => { p.horn(t, d * 0.96, n, 0.5); p.long(t, d, n + 12, 0.45); }); for (const [b, s, n] of [[0, 8, 81], [1, 8, 83], [2, 8, 88], [3, 0, 90], [3, 4, 93], [3, 8, 98]]) p.bell(at(b, s), n, 0.26, s % 8 ? 0.4 : -0.3);
        } },
        // Босс побеждён: медь, хор, колокола
        win: { bpm: 104, div: 4, steps: 16, bars: 6, once: 1, room: 3.2, chords: w('Bb C D D D D'), write(p, a) {
          const { at, step, bar, every, line, hits, over, low } = a; every(0, 3, (b, c) => { const l = b === 2 ? 1.8 : 0.96; for (let i = 0; i < 4; i++) p.choir(at(b, 0), bar * l, over(c, 57, i), 0.36); for (let i = 0; i < 3; i++) p.long(at(b, 0), bar * l, over(c, 62, i), 0.6); p.braam(at(b, 0), low(c, 34), 0.75, b === 2 ? 2 : 1); p.stomp(at(b, 0), 0.9); if (b < 2) hits(b, '..6.7.6.8.789999', (t, v, i) => p.taiko(t, v * 0.8, i % 2 ? 0.4 : -0.4, 90)); [0, 1, 2, 3, 4, 3, 2, 1].forEach((k, i) => p.spic(at(b, i * 2), over(c, 69, k), 0.7, i % 2 ? 0.6 : -0.6)); });
          p.crash(0, 1); p.crash(at(2, 0), 1); p.tower(at(2, 0), 62, 1); p.tower(at(2, 8), 69, 0.6); line(0, 'Bb3:4 D4:4 F4:8 | C4:4 E4:4 G4:8 | A4:4 F#4:4 D5:22', (t, d, n) => { p.horn(t, d * 0.94, n, 1); p.horn(t, d * 0.94, n - 12, 0.8); }); [86, 90, 93, 98].forEach((n, i) => p.bell(at(2, 2 + i * 2), n, 0.24, i % 2 ? 0.5 : -0.5));
        } },
      };
    }
  }
  // ---------- Живая часть. Контекст и выход даёт noise.js, поэтому пауза и кнопка звука действуют сами ----------
  const SR = 24000, SCENE = { dawn: 'dawn', win: 'dawn', menu: 'menu' }, LEVEL = { dawn: 0.2, win: 0.27, menu: 0.17 }, HOT = 0.58, ready = new Map(), BOSS = ['alpha', 'giant', 'wyrm', 'mire', 'dark'], theirs = kind => { const has = (window.Sound && window.Sound.scenes) || []; return has.includes(SCENE[kind] || 'boss') || (!SCENE[kind] && has.includes('boss' + (BOSS.indexOf(kind) + 1))); }; // theirs: в sound.js есть запись лучше, общая или своя для босса
  let ctx = null, out = null, queue = [], busy = '', now = null, asked = null, off = typeof Worker !== 'function' || (navigator.hardwareConcurrency || 4) < 3, url = ''; // на двух ядрах расчёт мешал бы самой игре
  // Дорожки считаются по одной. Поток не запустился: больше не пробуем
  function pump() {
    queue = queue.filter(k => !theirs(k)); if (busy || off || !ctx || !queue.length) return; const kind = busy = queue.shift(); let w = null;
    const done = s => { if (w) w.terminate(); busy = ''; if (!s) { off = true; return; } const buf = a => { const b = ctx.createBuffer(2, s.len, SR); a.forEach((c, i) => b.copyToChannel(c, i)); return b; }; ready.set(kind, { main: buf(s.main), heat: s.heat && buf(s.heat), once: s.once }); if (asked && asked.kind === kind) { const a = asked; asked = null; if (performance.now() < a.till) start(kind, a.o); } pump(); };
    try { url = url || URL.createObjectURL(new Blob([`const compose = ${compose}; onmessage = e => { const s = compose(e.data, ${SR}); postMessage(s, [...s.main, ...(s.heat || [])].map(a => a.buffer)); };`], { type: 'text/javascript' })); w = new Worker(url); w.onmessage = e => done(e.data); w.onerror = e => { if (e.preventDefault) e.preventDefault(); done(null); }; w.postMessage(kind); } catch { done(null); }
  }
  function prepare(kind) { for (const k of ready.keys()) if (theirs(k) && !(now && now.kind === k)) ready.delete(k); if (off || theirs(kind) || ready.has(kind) || busy === kind || queue.includes(kind)) return; if (!SCENE[kind]) { for (const k of ready.keys()) if (SCENE[k] !== 'dawn') ready.delete(k); queue = queue.filter(k => SCENE[k] === 'dawn'); } queue.push(kind); pump(); } // в памяти только один босс
  function start(kind, o) {
    const s = ready.get(kind), t = ctx.currentTime + 0.02, g = ctx.createGain(), hot = ctx.createGain(), rate = o.rate || 1, list = [[s.main, g], [s.heat, hot]].filter(q => q[0]).map(([b, to]) => { const n = ctx.createBufferSource(); n.buffer = b; n.loop = !s.once; n.playbackRate.value = rate; n.connect(to); n.start(t); return n; });
    hot.connect(g); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(LEVEL[kind] || 0.215, t + (kind === 'menu' ? 0.8 : 0.03)); hot.gain.value = (o.heat || 0) * HOT; now = { kind, g, hot, list, heat: o.heat || 0, rate }; if (o.start) o.start();
  }
  // o.start зовём, когда музыка и правда пошла. Опоздавшую на рассвет дорожку не включаем, а меню ждёт первого касания: до него браузер молчит
  function play(kind, o = {}) { if (kind === 'menu' && now && now.kind === kind) return; stop(kind === 'menu' ? 1.2 : 0.3); if (off || theirs(kind)) return; if (ctx && ready.has(kind)) return start(kind, o); asked = { kind, o, till: kind === 'menu' ? Infinity : performance.now() + (SCENE[kind] ? 900 : 30000) }; prepare(kind); }
  // sink: дорожка тонет вместе с упавшим боссом
  function stop(sec = 0.5, sink) { asked = null; if (!now) return; const t = ctx.currentTime, { g, list, rate } = now; now = null; g.gain.setTargetAtTime(0, t, sec / 3); for (const n of list) { if (sink) n.playbackRate.setTargetAtTime(rate * 0.45, t, sec * 0.6); n.stop(t + sec * 2); } }
  const settle = () => { if (!now || SCENE[now.kind] !== 'dawn') stop(0.8); }; // рассветная дорожка пусть доиграет, остальные на дороге не нужны
  function heat(k) { if (!now || Math.abs(k - now.heat) < 0.04) return; now.heat = k; now.hot.gain.setTargetAtTime(k * HOT, ctx.currentTime, 0.7); }
  return { compose, prepare, play, stop, settle, heat, attach(c, o) { ctx = c; out = o; pump(); }, get state() { return { off, busy, ready: [...ready.keys()], kind: now ? now.kind : '', heat: now ? now.heat : 0, rate: now ? now.rate : 0, asked: asked ? asked.kind : '' }; } };
})();
if (typeof module !== 'undefined') module.exports = window.Score;

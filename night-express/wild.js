// Живой лес: ёлки и сосны из веток с хвоей, мох на болотных деревьях, ветер. Рисунки веток рисуются здесь же, картинок в файлах нет.
// Подменяет деревья в Arts.wood(местность). Ветер и время идут через Arts.U.t.
(function () {
  'use strict';
  const Arts = window.Arts, T = window.THREE; if (!Arts || !Arts.rich) return;
  const { sin, cos, PI, max, min, abs, floor, pow } = Math, U = Arts.U; U.t = U.t || { value: 0 }; U.wind = { value: 1 };
  let seed = 11; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
  const small = (navigator.deviceMemory || 8) <= 3, SIDE = small ? 512 : 1024;

  // ---------- Лист рисунков: 4 ветки сверху (густая, редкая, лохматая, мох), снизу кора и шишки ----------
  // look: { deep, mid, tip, snow, bark }. Каждая ветка растёт снизу вверх листа
  // Рисуется шагами (yield), чтобы в меню готовить листы понемногу и не ронять кадры: boughs рисует сразу весь, brew по кусочку
  function boughs(look, t = new T.CanvasTexture(document.createElement('canvas'))) { const job = sheet(look, t); let r; do r = job.next(); while (!r.done); return t; }
  const shades = new Map(), mix = (a, b, k) => { const q = Math.round(k * 40), key = a + b + q; let s = shades.get(key); if (!s) shades.set(key, s = new T.Color(a).lerp(new T.Color(b), q / 40).getStyle()); return s; };
  function* sheet(look, t, slow) { // slow: рисует процессор, медленнее, зато ровными шажками
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d', { willReadFrequently: !!slow }); x.lineCap = 'round'; shades.clear();
    const needles = (px, py, ang, len, thick, shade) => { // лапка: стебелёк и хвоя по бокам
      const n = floor(len / 2.3), dx = cos(ang), dy = sin(ang); if (len > 58) for (let q = 1; q < 6; q++) { const k = q / 6.2; for (const s of [-1, 1]) needles(px + dx * len * k, py + dy * len * k, ang + s * rnd(0.6, 0.85), len * (0.46 - 0.30 * k) * rnd(0.8, 1.15), thick * 0.72, shade * 0.8); } x.strokeStyle = mix(look.bark, look.deep, 0.4); x.lineWidth = thick * 0.34; x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx * len, py + dy * len); x.stroke();
      for (let i = 0; i < n; i++) { const k = i / n, ax = px + dx * len * k, ay = py + dy * len * k, l = thick * (1.15 - 0.55 * k) * rnd(0.7, 1.2); for (const s of [-1, 1]) { const a = ang + s * rnd(0.55, 0.95); x.strokeStyle = mix(mix(look.deep, look.mid, rnd()), look.tip, k * k * 0.75 * shade + rnd(0.14)); x.lineWidth = rnd(1.1, 2.1); x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + cos(a) * l, ay + sin(a) * l); x.stroke(); } }
      if (look.snow) for (let i = 0; i < n * 0.5; i++) { const k = rnd(0.12, 0.98); x.fillStyle = mix('#cfe0f2', '#f4f8ff', rnd()); x.beginPath(); x.ellipse(px + dx * len * k + rnd(-2, 2), py + dy * len * k + rnd(-3, 2), rnd(3, thick * 0.42), rnd(2, thick * 0.26), ang, 0, 7); x.fill(); }
    };
    const branch = function* (ox, dense, wide, droop) { // ветка в колонке 256×640
      const cx = ox + 128, H = 612; let sx = cx; const at = k => [cx + sin(k * 2.4 + ox) * 9, 640 - 10 - H * k];
      const N = dense; for (let i = N; i >= 0; i--) { const k = i / N, [px, py] = at(k * 0.94), l = wide * pow(sin(PI * min(1, 0.16 + k * 0.80)), 0.8) * (1 - k * 0.42); for (const s of [-1, 1]) { if (rnd() < droop) continue; const a = -PI / 2 + s * (1.02 - k * 0.38 + rnd(-0.13, 0.13)); needles(px, py, a, l * rnd(0.78, 1.1), 12, 1); } yield; }
      x.strokeStyle = look.bark; x.lineWidth = 7; x.beginPath(); x.moveTo(...at(0)); for (let k = 0.1; k <= 0.9; k += 0.1) x.lineTo(...at(k)); x.stroke(); needles(...at(0.7), -PI / 2, H * 0.27, 13, 1);
    };
    const twigs = (ox, wild) => { // веер голых прутьев
      const go = (px, py, a, l, w) => { if (l < 11) return; const bx = px + cos(a) * l * 0.5 + rnd(-3, 3), by = py + sin(a) * l * 0.5, ex = px + cos(a) * l, ey = py + sin(a) * l; x.strokeStyle = mix(look.bark, look.pale || '#8a7664', rnd(0.5)); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(bx, by, ex, ey); x.stroke();
        if (look.snow && w > 1.6) { x.strokeStyle = '#e6eefb'; x.lineWidth = w * 0.6; x.beginPath(); x.moveTo(px - 1, py - w * 0.45); x.quadraticCurveTo(bx - 1, by - w * 0.45, ex - 1, ey - w * 0.45); x.stroke(); }
        const n = l > 60 ? 3 : 2; for (let i = 0; i < n; i++) go(px + (ex - px) * rnd(0.45, 1), py + (ey - py) * rnd(0.45, 1), a + rnd(-wild, wild), l * rnd(0.52, 0.78), max(1.1, w * 0.62)); };
      go(ox + 128, 636, -PI / 2, 190, 8); go(ox + 128, 500, -PI / 2 + 0.2, 180, 6); go(ox + 126, 440, -PI / 2 - 0.25, 170, 5); go(ox + 128, 330, -PI / 2, 150, 4);
    };
    x.save(); for (let i = 0; i < 4; i++) { x.save(); x.beginPath(); x.rect(i * 256 + 2, 0, 252, 640); x.clip(); if (look.bare && i < 3) twigs(i * 256, 0.6 + i * 0.12); else if (i === 0) yield* branch(0, 19, 126, 0.0); if (i === 1) yield* branch(256, 15, 124, 0.08); if (i === 2) yield* branch(512, 16, 112, 0.18); yield;
      if (i === 3) for (let j = 0; j < 46; j++) { const px = 768 + 20 + rnd(216), top = rnd(30), l = rnd(180, 600); x.strokeStyle = mix(look.deep, look.moss || look.tip, rnd(0.2, 1)); x.lineWidth = rnd(2, 5); x.beginPath(); x.moveTo(px, top); x.bezierCurveTo(px + rnd(-14, 14), top + l * 0.3, px + rnd(-16, 16), top + l * 0.6, px + rnd(-12, 12), top + l); x.stroke(); for (let q = 0; q < l; q += 14) { const s = rnd() < 0.5 ? -1 : 1; x.lineWidth = rnd(1.5, 3); x.beginPath(); x.moveTo(px, top + q); x.lineTo(px + s * rnd(5, 13), top + q + rnd(4, 15)); x.stroke(); } }
      x.restore(); } x.restore();
    // кора: снизу полоса 1024×360
    x.fillStyle = look.bark; x.fillRect(0, 660, 1024, 364); for (let i = 0; i < 2600; i++) { const px = rnd(1024), py = 660 + rnd(364), h = rnd(8, 46); x.strokeStyle = mix(look.bark, rnd() < 0.55 ? '#0d0908' : look.pale || '#8a7664', rnd(0.15, 0.6)); x.lineWidth = rnd(1, 4.5); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd(-4, 4), py + h); x.stroke(); if (i % 200 === 199) yield; }
    if (look.snow) for (let i = 0; i < 260; i++) { x.fillStyle = '#e4eefb'; x.beginPath(); x.ellipse(rnd(1024), 660 + rnd(364), rnd(2, 9), rnd(4, 22), 0, 0, 7); x.fill(); }
    // цвет растекается под прозрачное, чтобы у хвои не было тёмной каймы
    const deep = new T.Color(look.mid).convertLinearToSRGB(); const band = slow ? 130 : 650; for (let y = 0; y < 650; y += band) { yield; const d = x.getImageData(0, y, 1024, band), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = deep.r * 255; p[i + 1] = deep.g * 255; p[i + 2] = deep.b * 255; p[i + 3] = 1; } x.putImageData(d, 0, y); } yield;
    let pic = c; if (SIDE < 1024) { pic = document.createElement('canvas'); pic.width = pic.height = SIDE; pic.getContext('2d').drawImage(c, 0, 0, SIDE, SIDE); }
    t.dispose(); t.image = pic; t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = small ? 1 : 4;
  }
  // Пустой лист: рисунок появится, когда поезд доедет до местности (ready). Пять местностей сразу задерживали бы запуск почти на секунду
  function later() { const c = document.createElement('canvas'); c.width = c.height = 1; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = small ? 1 : 4; return t; }
  // Материал ветки: мягкие края (доля пикселя), хвоя просвечивает против луны, ветер качает кончики
  function leafMat(map, thick = 1.5) {
    const mat = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.34, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: U.t, uWind: U.wind, uMoonC: U.moonCol, uMoonAt: U.moonAt, uLeaf: U.leaf });
      s.vertexShader = 'uniform float uT, uWind; varying float vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vLeaf = step(uv.y, .64); float ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23, tall = position.y * position.y * .0022, out1 = length(position.xz) * vLeaf, gust = .6 + .4 * sin(uT * .6 + instanceMatrix[3].x * .05);
        transformed.x -= uWind * gust * (tall * (1.1 + sin(uT * 1.1 + ph)) + out1 * .035 * sin(uT * 2.9 + ph + position.y * 1.7)); transformed.y += uWind * gust * out1 * .05 * sin(uT * 2.3 + ph + position.x * 2. + position.y);`);
      s.fragmentShader = 'uniform float uLeaf; uniform vec3 uMoonC, uMoonAt; varying float vLeaf; float leafMip = 0.;\n#define THICK ' + thick.toFixed(2) + '\n' + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 px = vMapUv * vec2(textureSize(map, 0)); leafMip = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))))); }`)
        .replace('#include <alphatest_fragment>', `{ // вблизи чёткий край, вдали доля пикселя: ветка редеет, а не слипается в сплошной лист
          float a = diffuseColor.a, sharp = smoothstep(alphaTest, alphaTest + max(fwidth(a), .02), a), thin = clamp(a * THICK + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .24, 0., 1.);
          diffuseColor.a = mix(sharp, thin, smoothstep(.6, 2.2, leafMip) * vLeaf); if (THICK < 1.) diffuseColor.rgb *= mix(1., .55, vLeaf * smoothstep(.4, 2., leafMip)); if (diffuseColor.a < uLeaf) discard; }`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', `{ vec3 md = normalize((viewMatrix * vec4(uMoonAt, 0.)).xyz); outgoingLight += diffuseColor.rgb * uMoonC * vLeaf * (.05 + .30 * pow(max(dot(normalize(-vViewPosition), md), 0.), 3.)); }\n#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'leaf' + thick; return mat;
  }

  // ---------- Сборка дерева ----------
  function maker() {
    const pos = [], nor = [], uv = [], col = [], idx = [], few = []; // few: те же точки, но втрое меньше треугольников, для низкой графики
    const v = (p, n, u, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(...u); col.push(c, c, c); return pos.length / 3 - 1; };
    return {
      // Ветка домиком: стебель выше, края свисают. h: высота, a: куда, len, wide, lift, drop: подъём у ствола и провис на конце, kind: рисунок
      bough(h, a, len, wide, lift, drop, kind, dark = 1, bend = 0) {
        const dx = cos(a), dz = sin(a), S = 3, rows = []; for (let j = 0; j <= S; j++) { const k = j / S, r = len * k, y = h + lift * len * k - drop * len * k * k, w = wide * (0.72 + 0.28 * k), sag = wide * 0.34 * (0.5 + 0.5 * k), t = bend * k * k, cx = dx * r - dz * t, cz = dz * r + dx * t, c = dark * (0.42 + 0.58 * k);
          rows.push([-1, 0, 1].map(s => v([cx - dz * w * s, y - sag * abs(s), cz + dx * w * s], [dx * 0.75 - dz * s * 0.5, 0.75, dz * 0.75 + dx * s * 0.5], [(kind + 0.5 + s * 0.485) / 4, 0.62 - 0.6 * k], c * (s ? 1 : 0.86)))); }
        for (let j = 0; j < S; j++) for (let i = 0; i < 2; i++) { const p = rows[j][i], q = rows[j][i + 1], r = rows[j + 1][i], t = rows[j + 1][i + 1]; idx.push(p, r, q, q, r, t); }
        for (let i = 0; i < 2; i++) few.push(rows[0][i], rows[S][i], rows[0][i + 1], rows[0][i + 1], rows[S][i], rows[S][i + 1]);
      },
      // Полоса мха свисает с ветки
      hang(x, y, z, a, wide, len) { const dx = cos(a), dz = sin(a), ids = []; for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) ids.push(v([x + dx * wide * s, y - len * k, z + dz * wide * s], [dx * 0.2, 0.6, dz + 0.4], [(3.5 + s * 0.48) / 4, 0.01 + 0.62 * k], 0.75 + 0.25 * k)); for (const to of [idx, few]) to.push(ids[0], ids[2], ids[1], ids[1], ids[2], ids[3]); },
      // Ствол и голые сучья: точки [x, y, z, радиус]
      limb(Q, seg = 6, dark = 1, turn = 3) {
        const P = []; Q.forEach((a, i) => { const b = Q[i + 1]; if (!b) return P.push(a); const n = max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.9)); for (let j = 0; j < n; j++) P.push(a.map((v0, c) => v0 + (b[c] - v0) * j / n)); });
        const rows = P.map(([x, y, z, r], j) => { const p0 = P[max(0, j - 1)], p1 = P[min(P.length - 1, j + 1)], d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], l = Math.hypot(...d) || 1, [dx, dy, dz] = d.map(q => q / l), up = abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
          let sx = up[1] * dz - up[2] * dy, sy = up[2] * dx - up[0] * dz, sz = up[0] * dy - up[1] * dx; const sl = Math.hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl; const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx, row = [];
          for (let i = 0; i <= seg; i++) { const q = i / seg * PI * 2, c = cos(q), k = sin(q), nx = sx * c + tx * k, ny = sy * c + ty * k, nz = sz * c + tz * k; row.push(v([x + nx * r, y + ny * r, z + nz * r], [nx, ny + 0.12, nz], [i / seg * turn / 4, j % 2 ? 0.67 : 0.99], dark * (0.6 + 0.4 * min(1, y / 2.5)))); } return row; });
        for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const p = rows[j][i], q = rows[j][i + 1], r = rows[j + 1][i], t = rows[j + 1][i + 1]; idx.push(p, q, r, q, t, r); }
        for (let j = 0; j < rows.length - 1; j += 2) { const a = rows[j], b = rows[min(j + 2, rows.length - 1)]; for (let i = 0; i < seg; i++) few.push(a[i], a[i + 1], b[i], a[i + 1], b[i + 1], b[i]); }
      },
      // Веер прутьев на конце сука
      fan([x, y, z], [dx, dy, dz], len, wide, kind, c = 1) { const l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, rows = []; for (let j = 0; j < 3; j++) { const k = j / 2, r = len * k; rows.push([-1, 1].map(s => v([x + dx * r + sx * wide * s, y + dy * r - 0.12 * len * k * k, z + dz * r + sz * wide * s], [dx * 0.6, 0.8, dz * 0.6], [(kind + 0.5 + s * 0.485) / 4, 0.62 - 0.6 * k], c))); } for (let j = 0; j < 2; j++) idx.push(rows[j][0], rows[j + 1][0], rows[j][1], rows[j][1], rows[j + 1][0], rows[j + 1][1]); few.push(rows[0][0], rows[2][0], rows[0][1], rows[0][1], rows[2][0], rows[2][1]); },
      stick(a, h, len, r, up) { const dx = cos(a), dz = sin(a), n = 3, A = [], B = []; for (let i = 0; i < n; i++) { const q = i / n * PI * 2, ox = -dz * cos(q) * r, oy = sin(q) * r, oz = dx * cos(q) * r; A.push(v([ox, h + oy, oz], [ox, oy + 0.01, oz], [0.1 + i * 0.05, 0.7], 0.6)); B.push(v([dx * len + ox * 0.25, h + up * len + oy * 0.25, dz * len + oz * 0.25], [ox, oy + 0.01, oz], [0.1 + i * 0.05, 0.9], 0.8)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(A[i], B[i], A[j], A[j], B[i], B[j]); } few.push(A[0], B[0], A[1]); },
      build() { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(idx); const l = g.light = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(few); return g; },
    };
  }
  // Ель: ярусы лап от земли до макушки
  function fir(H, wide, { bare = 0.10, droop = 0.40, step = 0.40, gaps = 0.04, lean = 0 } = {}) {
    const m = maker(), n = floor(H * (1 - bare) / step); m.limb([[0, -0.2, 0, 0.27 * H / 8], [0, 0.35, 0, 0.16 * H / 8], [lean * 0.3, H * 0.45, 0, 0.095 * H / 8], [lean, H * 0.97, 0, 0.015]], 7);
    for (let i = 0; i < 6; i++) m.stick(rnd(6.28), rnd(0.5, H * bare + 1.2), rnd(0.4, 0.95), 0.028, rnd(-0.25, 0.1));
    for (let i = 0; i < n; i++) { const k = i / (n - 1), y = H * bare + 0.35 + k * (H * (1 - bare) - 0.6), L = wide * pow(1 - k, 0.82) * rnd(0.86, 1.1) + 0.26, c = max(4, Math.round(7.2 - k * 3.4)), a0 = rnd(6.28); for (let j = 0; j < c; j++) { if (rnd() < gaps) continue; m.bough(y + rnd(-0.12, 0.12), a0 + j / c * PI * 2 + rnd(-0.2, 0.2), L * rnd(0.74, 1.16), L * 0.46 + 0.10, 0.10, droop * (1 - k * 0.55) + rnd(0.1), rnd() < 0.62 ? 0 : rnd() < 0.6 ? 1 : 2, 0.62 + 0.38 * k + rnd(-0.12, 0.08), rnd(-0.12, 0.12)); } }
    for (let j = 0; j < 5; j++) m.fan([lean, H * (0.86 + 0.02 * j), 0], [cos(j * 1.26) * 0.32, 1, sin(j * 1.26) * 0.32], 0.62, 0.15, 1, 1); return m.build();
  }
  // Сосна: высокий голый ствол, шапка лап наверху
  function pine(H) {
    const m = maker(), b1 = rnd(-0.35, 0.35); m.limb([[0, -0.2, 0, 0.34], [0, 0.4, 0, 0.23], [b1, H * 0.4, 0.1, 0.17], [b1 * 0.4, H * 0.72, 0, 0.12], [b1 * 1.2, H * 0.97, 0, 0.03]], 7, 1.25);
    for (let i = 0; i < 9; i++) m.stick(rnd(6.28), H * rnd(0.22, 0.62), rnd(0.4, 1.3), 0.035, rnd(-0.1, 0.3));
    for (let i = 0; i < 11; i++) { const k = i / 10, y = H * (0.56 + 0.41 * k), L = (2.2 - 1.2 * k) * rnd(0.75, 1.15), c = 6; for (let j = 0; j < c; j++) m.bough(y + rnd(-0.25, 0.25), rnd(6.28), L * rnd(0.7, 1.15), L * 0.50, rnd(0.2, 0.5), rnd(0.25, 0.55), rnd() < 0.4 ? 2 : rnd() < 0.5 ? 1 : 0, 0.6 + 0.4 * k, rnd(-0.3, 0.3)); } return m.build();
  }

  // Сухое дерево: ствол ломается и ветвится, на концах прутья. moss: с сучьев свисает мох
  function bare(H, { r = 0.24, gnarl = 0.35, spread = 0.75, rise = 0.35, kids = 3, depth = 3, twig = 1, moss = 0, lean = 0, roots = 4, snap = 0, seg = 7 } = {}) {
    const m = maker(), put = (p, d, len, rad, lvl) => {
      const n = lvl ? 3 : 4, P = [[...p, rad]]; let q = p, dir = d; for (let i = 1; i <= n; i++) { dir = [dir[0] + rnd(-gnarl, gnarl), dir[1] + rnd(-gnarl, gnarl) * 0.5 + (lvl ? rise * 0.22 : 0.05), dir[2] + rnd(-gnarl, gnarl)]; const l = Math.hypot(...dir); dir = dir.map(t => t / l); q = q.map((t, c) => t + dir[c] * len / n); P.push([...q, rad * (1 - 0.62 * i / n)]); }
      m.limb(P, max(4, seg - lvl * 2), 1, lvl ? 1 : 2); const top = lvl >= depth - 1;
      if (moss && lvl) for (let i = 0; i < moss; i++) { const t = P[1 + floor(rnd(n))]; m.hang(t[0], t[1], t[2], rnd(6.28), rnd(0.18, 0.42), rnd(0.7, 2.1)); }
      if (top) { if (twig) for (let i = 0; i < 2; i++) m.fan(P[n - i].slice(0, 3), [dir[0] + rnd(-0.4, 0.4), dir[1] + rnd(-0.2, 0.4), dir[2] + rnd(-0.4, 0.4)], len * rnd(0.8, 1.3) * twig, len * 0.34 * twig, floor(rnd(3)), 0.9); return; }
      if (!lvl && snap) return; const c = kids + (lvl ? 0 : 1); for (let i = 0; i < c; i++) { const at = P[max(1, n - floor(i * n / c * 0.8))], a = i / c * 6.28 + rnd(1), k = spread * rnd(0.7, 1.25); put(at.slice(0, 3), [dir[0] * 0.5 + cos(a) * k, rise + rnd(0.5), dir[2] * 0.5 + sin(a) * k], len * rnd(0.42, 0.66), at[3] * rnd(0.55, 0.75), lvl + 1); }
    };
    for (let i = 0; i < roots; i++) { const a = i / roots * 6.28 + rnd(0.5), l = r * rnd(2.6, 4.2); m.limb([[0, r * 1.6, 0, r * 0.62], [cos(a) * l * 0.45, r * 0.55, sin(a) * l * 0.45, r * 0.42], [cos(a) * l, -0.12, sin(a) * l, r * 0.12]], 5, 0.7, 1); }
    put([0, -0.15, 0], [lean, 1, rnd(-0.1, 0.1)], H * 0.52, r, 0); if (snap) for (let i = 0; i < 5; i++) { const a = i * 1.26; m.stick(a, H * 0.5, rnd(0.1, 0.28), r * 0.22, rnd(1.5, 3)); } return m.build();
  }

  const LOOK = {
    dry: { deep: '#15110f', mid: '#2c2420', tip: '#5a4c40', bark: '#241d1a', pale: '#75695f', bare: 1 },
    drysnow: { deep: '#1a1819', mid: '#35322f', tip: '#6a6866', bark: '#2b2727', pale: '#8f8d90', bare: 1, snow: 1 },
    burn: { deep: '#0a0808', mid: '#171212', tip: '#3a302c', bark: '#120e0e', pale: '#4a403b', bare: 1 },
    dead: { deep: '#1c1720', mid: '#3d3447', tip: '#7c7088', bark: '#393042', pale: '#a79db2', bare: 1 },
    forest: { deep: '#0b1a15', mid: '#1b352a', tip: '#4a6b4c', bark: '#2b241f', pale: '#6a6058' },
    snow: { deep: '#12262c', mid: '#24434a', tip: '#5f8590', bark: '#3b3330', pale: '#8d8a8c', snow: 1 },
    swamp: { deep: '#1a2414', mid: '#33432a', tip: '#66753a', moss: '#75834a', bark: '#262519', pale: '#6d6f4c', bare: 1 },
  }, mats = {}, matOf = loc => mats[loc] || (mats[loc] = leafMat(later(), LOOK[loc].bare ? 0.62 : 1.5)), drawn = {};
  // Лист местности. ready: нужен прямо сейчас, brew: рисуем заранее, пока stay() говорит «ещё в меню», не дольше 5 мс за кадр. show отправляет готовый лист на видеокарту
  const jobs = {}, turn = (n, ms) => { const j = jobs[n] = jobs[n] || { it: sheet(LOOK[n], matOf(n).map, ms < 99), seed: 4001 + n.length * 977 }, was = seed, t0 = performance.now(); let r; seed = j.seed; do r = j.it.next(); while (!r.done && performance.now() - t0 < ms); j.seed = seed; seed = was; if (r.done) { drawn[n] = 1; delete jobs[n]; } return r.done; };
  const sheets = loc => [loc, SNAG[loc] && SNAG[loc][0]].filter(n => LOOK[n] && !drawn[n]);
  function ready(loc) { for (const n of sheets(loc)) turn(n, Infinity); }
  function brew(stay, show) { return new Promise(done => { const go = () => { if (!stay()) return done(); const n = ['snow', 'burn', 'swamp', 'dead', 'forest'].flatMap(sheets)[0]; if (!n) return done(); if (turn(n, 5)) show(matOf(n).map); requestAnimationFrame(go); }; requestAnimationFrame(go); }); }
  // Породы у местности: [доля, форма]
  const KINDS = {
    forest: () => [[0.42, fir(7.6, 2.15)], [0.33, fir(6.2, 1.9, { bare: 0.05, step: 0.5 })], [0.25, pine(9.6)]],
    snow: () => [[0.45, fir(7.2, 1.85, { droop: 0.7, step: 0.6, lean: -0.5 })], [0.35, fir(5.4, 1.6, { droop: 0.75, bare: 0.03 })], [0.20, pine(8.8)]],
    burn: () => [[0.4, bare(7.4, { r: 0.26, kids: 2, spread: 0.6, depth: 3, twig: 0.7 })], [0.35, bare(9.2, { r: 0.22, kids: 3, spread: 0.45, depth: 2, twig: 0.9, gnarl: 0.16 })], [0.25, bare(6, { r: 0.3, snap: 1, gnarl: 0.14 })]],
    swamp: () => [[0.4, bare(7.2, { r: 0.42, kids: 3, moss: 3, gnarl: 0.4, spread: 0.95, rise: 0.25, roots: 7, lean: 0.12 })], [0.35, bare(8.6, { r: 0.34, moss: 4, gnarl: 0.24, roots: 6, spread: 0.8 })], [0.25, bare(5.4, { r: 0.36, moss: 2, lean: 0.45, gnarl: 0.45, roots: 6 })]],
    dead: () => [[0.4, bare(7, { r: 0.36, gnarl: 0.55, spread: 1.05, rise: 0.12, kids: 3 })], [0.35, bare(8.4, { r: 0.3, gnarl: 0.42, spread: 0.9, rise: 0.3, lean: -0.25 })], [0.25, bare(5.2, { r: 0.4, gnarl: 0.6, spread: 1.2, rise: 0, lean: 0.3 })]],
  };
  // Сухостой: отдельно стоящие коряги
  const SNAG = {
    forest: ['dry', () => [[0.6, bare(5.2, { r: 0.22 })], [0.4, bare(5, { r: 0.3, snap: 1, gnarl: 0.12 })]]], snow: ['drysnow', () => [[0.6, bare(5, { r: 0.2, lean: -0.3 })], [0.4, bare(4.6, { r: 0.28, snap: 1, gnarl: 0.12 })]]],
    burn: ['burn', () => [[1, bare(3.6, { r: 0.24, snap: 1, gnarl: 0.2, lean: 0.2 })]]], swamp: ['swamp', () => [[1, bare(4, { r: 0.3, moss: 2, gnarl: 0.5, lean: 0.4, roots: 6 })]]], dead: ['dead', () => [[1, bare(3.8, { r: 0.26, gnarl: 0.7, spread: 1.1, rise: 0.05 })]]],
  };
  const was = Arts.wood, kept = {}; Arts.wood = (loc, plain) => { if (!plain && kept[loc]) return kept[loc]; const o = kept[loc] = was(loc, plain); const make = (list, mat) => list.map(([share, solid]) => ({ share, solid, mat })); if (KINDS[loc]) o.trees = make(KINDS[loc](), matOf(loc)); if (SNAG[loc]) o.snags = make(SNAG[loc][1](), matOf(SNAG[loc][0])); return o; };
  // Поросль: ёлочки по пояс и кусты прутьев
  const bush = o => bare(1.7, { r: 0.045, kids: 5, depth: 2, spread: 1.1, rise: 0.5, gnarl: 0.3, roots: 0, twig: 1.5, seg: 5, ...o });
  const YOUNG = {
    forest: () => [fir(2.3, 0.95, { bare: 0.02, step: 0.24, droop: 0.3 }), fir(1.5, 0.75, { bare: 0, step: 0.2, droop: 0.25 })], snow: () => [fir(2.1, 0.8, { bare: 0.02, step: 0.26, droop: 0.65 }), fir(1.3, 0.62, { bare: 0, step: 0.2, droop: 0.6 })],
    burn: () => [bush({ kids: 3, twig: 0.8 }), bare(2.2, { r: 0.11, snap: 1, gnarl: 0.2 })], swamp: () => [bush({ moss: 1 }), bare(2.4, { r: 0.12, moss: 2, gnarl: 0.5, lean: 0.4, roots: 5 })], dead: () => [bush({ gnarl: 0.6, rise: 0.2 }), bare(2.3, { r: 0.13, gnarl: 0.65, spread: 1.1, rise: 0.05 })],
  }, young = {}; for (const loc in YOUNG) young[loc] = YOUNG[loc]().map(solid => ({ solid, mat: matOf(loc) }));
  window.Wild = { ready, brew, young, maker, matOf, leafMat, boughs, rnd };
})();

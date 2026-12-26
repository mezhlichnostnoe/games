// Ущелье под мостом: рваные каменные стены, осыпи и река на дне. На гари вместо воды течёт лава. Gorge(ширина, местность) отдаёт { rock, piers, river, deep }, x от 0 до ширины
window.Gorge = (() => {
  'use strict';
  const T = window.THREE, kept = {}, hills = {}, { sin, floor, abs, min, max, hypot, sqrt, PI } = Math;
  const TONE = { forest: ['#5d6470', '#454c58', '#6b6a66'], snow: ['#6a7486', '#525c70', '#7c828c'], burn: ['#4a3f3c', '#302826', '#5a4640'], swamp: ['#565e54', '#3e463e', '#686752'], dead: ['#5c5268', '#443b52', '#6c6074'] };
  const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, soft = (a, b) => { const x = floor(a), y = floor(b), u = a - x, v = b - y, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (hash(x, y) * (1 - p) + hash(x + 1, y) * p) * (1 - q) + (hash(x, y + 1) * (1 - p) + hash(x + 1, y + 1) * p) * q; };
  const step = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, DEEP = -25;
  // Сетка точек превращается в камень. k: какой стороной наружу, low: где темнее всего
  function sheet(grid, k, tone, low, o) {
    const c = tone.map(t => new T.Color(t)), J = grid.length, I = grid[0].length, { pos, col, nor } = o;
    // Нормали: наполовину гладкие, наполовину по граням. Камень выходит сколотым, но без ровных плоскостей
    const V = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l * k); };
    const near = (j, i) => grid[min(J - 1, max(0, j))][min(I - 1, max(0, i))], even = grid.map((row, j) => row.map((_, i) => unit(cross(V(near(j, i - 1), near(j, i + 1)), V(near(j - 1, i), near(j + 1, i))))));
    // Цвет: пласты породы, пятна и потёки
    const shade = grid.map((row, j) => row.map((p, i) => { const layer = soft(p[1] / 1.5 + soft((p[2] + p[0]) / 9, 4) * 2.4, 5), spot = soft((p[2] + p[0]) / 5, p[1] / 4), run = soft((p[2] + p[0]) / 0.9, p[1] / 14), t = c[0].clone().lerp(c[1], step(0.35, 0.75, spot)).lerp(c[2], step(0.55, 0.8, layer) * 0.8), l = (0.62 + 0.34 * layer + 0.30 * run + (hash(i, j) - 0.5) * 0.16) * (0.5 + 0.5 * step(low, low + 22, p[1])); return [t.r * l, t.g * l, t.b * l]; }));
    const put = (...q) => { const at3 = q.map(([j, i]) => grid[j][i]), flat = unit(cross(V(at3[0], at3[1]), V(at3[0], at3[2]))); for (const n of k > 0 ? [0, 1, 2] : [0, 2, 1]) { const [j, i] = q[n]; pos.push(...grid[j][i]); col.push(...shade[j][i]); nor.push(...even[j][i].map((v, a) => v * 0.68 + flat[a] * 0.32)); } };
    for (let j = 0; j < J - 1; j++) for (let i = 0; i < I - 1; i++) { const a = [j, i], b = [j, i + 1], d = [j + 1, i], e = [j + 1, i + 1]; if ((i + j) % 2) { put(a, b, d); put(b, e, d); } else { put(a, b, e); put(a, e, d); } }
  }
  // Стена: столбы и уступы породы. k: в какую сторону смотрит
  function wall(at, k, tone, o) {
    const Z = []; for (let z = -210; z < -46; z += 7) Z.push(z); for (let z = -46; z < 46; z += 0.8) Z.push(z); for (let z = 46; z <= 210; z += 7) Z.push(z);
    // [отступ от края, высота, насколько рваная]
    const P = [[-4.4, -1.1, 0], [-2.9, -0.42, 0.35], [-1.7, -0.2, 0.5], [-0.7, -0.24, 0.6], [0.3, -0.75, 0.8]]; for (let y = -1.6; y > -17; y -= 0.95) P.push([0.5 + -y * 0.16, y, 1]); for (let i = 1; i <= 6; i++) P.push([3.4 + i * 1.75, -17 - i * 1.5, 0.75]);
    const grid = P.map(([x, y, r], j) => Z.map((z, i) => {
      const seed = at * 3 + (k > 0 ? 0 : 57), under = 1 - step(3, 5.5, abs(z)), zz = z + (hash(i + seed, j) - 0.5) * 0.8;
      const column = hash(floor(zz / 4.3 + seed + soft(y / 6, seed) * 1.2), 3) * 1.9, block = hash(floor(zz / 2.1 + seed), floor(y / 2.6 + hash(floor(zz / 2.1), 9))) * 1.15, bend = (soft(z / 17 + seed, 1) - 0.5) * 5.2, chip = hash(i * 1.7 + seed, j * 2.3) * 0.5;
      const out = (bend * step(0, -9, y) + (column + block + chip) * step(0.6, -3, y)) * r - (hash(i + seed, j * 5) - 0.4) * 0.9 * (j < 5 && j > 0 ? 1 : 0) * (1 - under), up = j && j < 5 ? (hash(i + seed, j) - 0.42) * 0.85 * (1 - under) - under * 0.55 : j ? (hash(i, j + seed) - 0.5) * 0.7 : 0;
      return [at + k * (x + out), y + up, zz];
    }));
    sheet(grid, k, tone, DEEP, o);
  }
  // Каменный устой, на который опирается мост
  function pier(at, k, pos, col) { const s = window.Kit.make(); for (let r = 0; r < 7; r++) for (let i = 0; i < 4; i++) s.box(1.5 - r * 0.02, 0.86, 1.32, ['#6a6660', '#5c5953', '#77726a'][floor(hash(r, i + at) * 3)], { x: at + k * (0.1 + hash(i, r) * 0.08), y: -0.66 - r * 0.9, z: -2.06 + i * 1.36 + (r % 2 ? 0.3 : 0) }); return s.build(); }
  function water(wide, hot, ice) {
    const m = new T.MeshLambertMaterial({ color: '#0c1a24' }), F = window.Arts.U;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uNoise: F.noise, uT: F.t, uMoon: F.moonCol, uTop: F.top, uLow: F.low }); s.vertexShader = 'varying vec3 vAt; varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'uniform sampler2D uNoise; uniform float uT; uniform vec3 uMoon, uTop, uLow; varying vec3 vAt; varying vec2 vQ; float gHeat = 0.;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        float mid = abs(vQ.x) / ${(wide / 2).toFixed(1)}, rush = 1. - mid * .55; vec2 f = vec2(vQ.x, vQ.y - uT * ${hot ? '1.1' : '5.2'} * 1.);
        vec4 a = texture2D(uNoise, f * vec2(.055, .021) + .1), b = texture2D(uNoise, f * vec2(.17, .06) + a.rg * .09), d = texture2D(uNoise, vec2(vQ.x * .41, (vQ.y - uT * ${hot ? '1.4' : '7.5'}) * .10) + b.rg * .12);
        ${hot ? `float crust = smoothstep(.40, .62, a.r * .45 + b.g * .40 + d.r * .15 + mid * mid * .18), seam = smoothstep(.07, .0, abs(b.r - .5)); gHeat = clamp((1. - crust) * 1.1 + seam * .55, 0., 1.3) * (.8 + .2 * sin(uT * 1.3 + a.g * 20.)); outgoingLight = vec3(.018, .012, .010) * (.5 + d.g) + mix(vec3(.9, .10, .01), vec3(4.6, 1.5, .22), gHeat * gHeat * .7) * gHeat;`
          : `vec3 V = normalize(vAt - cameraPosition), N = normalize(vec3((b.r - .5) * .55 + (d.r - .5) * .4, 1., (b.g - .5) * .35 + (d.g - .5) * .25)), r = reflect(V, N); r.y = abs(r.y); float spark = pow(max(dot(r, normalize(vec3(-.52, .50, -.69))), 0.), 60.);
        float foam = smoothstep(.60, .78, d.g * .5 + b.r * .3 + a.g * .2 + mid * mid * .16) + smoothstep(.72, 1., mid + (b.g - .5) * .35) * .8; outgoingLight = mix(uLow, uTop, r.y) * (.55 + .5 * a.r) + vec3(.004, .016, .022) + uMoon * (spark * .5 + clamp(foam, 0., 1.) * (.045 + .05 * d.r));
        ${ice ? 'float floe = smoothstep(.50, .53, texture2D(uNoise, f * .05).r * .7 + mid * .28); outgoingLight = mix(outgoingLight, uMoon * (.16 + .08 * b.r) * vec3(.8, .95, 1.1), floe);' : ''}`}
        #include <opaque_fragment>${hot ? '\n gl_FragColor.a = 1. - .5 * min(gHeat, 1.);' : ''}`);
    };
    m.customProgramCacheKey = () => 'river' + hot + ice; const g = new T.PlaneGeometry(wide, 420, 1, 1).rotateX(-PI / 2); return new T.Mesh(g, m);
  }
  const bake = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.col, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.nor, 3)); const mark = new Uint8Array(o.pos.length / 3 * 4); for (let i = 0; i < mark.length; i += 4) mark[i] = 10; g.setAttribute('mark', new T.BufferAttribute(mark, 4)); return g; };
  // Скала вдоль дороги: x от 0 до len, подножие у z = -12. Сложена уступами, на полках лежит снег, мох или пепел
  function cliff(len, loc) {
    const X = [], o = { pos: [], col: [], nor: [] }, rows = []; for (let x = -10; x <= len + 10; x += 0.85) X.push(x);
    for (let t = 0; t < 8; t++) for (const [h, shelf] of [[0, 1], [0.1, 0], [0.4, 0], [0.72, 0], [0.96, 0]]) rows.push([t, h, shelf]); rows.push([8, 0, 1], [8, 0.2, 5], [8, -0.4, 9]);
    const line = (t, x) => (t ? t * 3.3 + (soft(x / 8, t * 3) - 0.5) * 3.2 + (soft(x / 2.6, t * 5) - 0.5) * 0.9 : -0.6), depth = (t, x) => { let d = 0; for (let q = 1; q <= t; q++) d += 0.25 + 2.3 * step(0.35, 0.8, soft(x / 6.5, q * 11)); return d; };
    const grid = rows.map(([t, h, shelf], j) => X.map((x, i) => {
      const end = step(-10, 10, x) * step(len + 10, len - 10, x), lo = line(t, x), y = (lo + (line(t + 1, x) - lo) * h) * (0.55 + 0.6 * soft(x / 19, 2)) * end, xx = x + (hash(i, t) - 0.5) * 0.3;
      const face = (soft(xx / 2.4 + t * 3.7, t) - 0.5) * 2.2 + (soft(xx / 7, 40 + t * 0.4) - 0.5) * 4.6, crack = step(0.70, 0.86, soft(xx / 1.25 + t * 1.3, 20 + (t >> 1))) * 1.3 * (h > 0.05 && h < 0.9 ? 1 : 0.4), rough = (soft(xx * 1.1, y * 1.1) - 0.5) * 0.8;
      return [xx, y, -13 - depth(t, x) * end - y * 0.12 - (face - rough) * min(1, 0.3 + y / 4) - crack - (shelf > 1 ? shelf : 0) + (h === 0.96 ? 0.35 : 0)];
    }));
    sheet(grid, 1, TONE[loc] || TONE.forest, -10, o); return bake(o);
  }
  // Гора, сквозь которую идёт туннель: лицом к -x, арки в точках holes по z, tall: высота. У арки камень прячется за кладку, дальше нависает уступами, по краям сходит в землю
  function mount(loc, holes, tall) {
    const key = loc + holes.length + tall; if (hills[key]) return hills[key];
    const o = { pos: [], col: [], nor: [] }, N = 7, lo = min(...holes), hi = max(...holes), Z = [], rows = [], RING = 5.05, AXIS = 3.64;
    for (let z = lo - 48; z <= hi + 44;) { Z.push(z); z += min(...holes.map(h => abs(z - h))) < 17 ? 0.8 : 1.4; }
    for (let t = 0; t < N; t++) for (const q of [[0, 1], [0.1, 0], [0.4, 0], [0.72, 0], [0.96, 0]]) rows.push([t, ...q]); rows.push([N, 0, 1], [N, 0.2, 6], [N, -0.8, 13]);
    const line = (t, z) => (t ? t * 3.3 + (soft(z / 8, t * 3 + 50) - 0.5) * 3.2 + (soft(z / 2.6, t * 5 + 50) - 0.5) * 0.9 : -0.6), depth = (t, z) => { let d = 0; for (let q = 1; q <= t; q++) d += 0.3 + 2.4 * step(0.35, 0.8, soft(z / 6.5, q * 11 + 60)); return d; };
    const foot = z => max(-0.6, ...holes.map(h => (abs(z - h) < RING ? AXIS + sqrt(RING * RING - (z - h) * (z - h)) : -0.6))), away = (z, y) => min(...holes.map(h => hypot(z - h, max(0, y - AXIS))));
    const grid = rows.map(([t, h, shelf], j) => Z.map((z, i) => {
      const end = step(lo - 48, lo - 13, z) * step(hi + 44, hi + 12, z), over = 1 - step(5, 13, away(z, 0)), up = tall / (N * 3.3) * ((0.74 + 0.5 * soft(z / 12, 7)) * (1 - over) + (1.02 + 0.16 * soft(z / 5, 9)) * over) * end, a = line(t, z), raw = (a + (line(t + 1, z) - a) * h) * (a > 0 || h > 0 ? up : 1);
      const y = max(raw, foot(z)), zz = z + (hash(i, t) - 0.5) * 0.3, hold = step(5.4, 9.5, away(z, y));
      const face = (soft(zz / 2.4 + t * 3.7, t + 70) - 0.5) * 2.2 + (soft(zz / 7, 90 + t * 0.4) - 0.5) * 4.2, crack = step(0.70, 0.86, soft(zz / 1.25 + t * 1.3, 80 + (t >> 1))) * 1.3 * (h > 0.05 && h < 0.9 ? 1 : 0.4), rough = (soft(zz * 1.1, y * 1.1) - 0.5) * 0.8;
      return [0.12 + hold * (depth(t, z) * end + y * 0.12 + (face - rough) * min(1, 0.3 + max(0, y) / 4) + crack) + (shelf > 1 ? shelf : 0) - (h === 0.96 ? 0.35 : 0) * hold, y, z + (zz - z) * hold];
    }));
    sheet(grid, 1, (TONE[loc] || TONE.forest).map(c => new T.Color(c).multiplyScalar(0.74)), -10, o); return hills[key] = bake(o);
  }
  return Object.assign((wide, loc) => {
    if (!kept[loc]) {
      const tone = TONE[loc] || TONE.forest, o = { pos: [], col: [], nor: [] }; wall(0, 1, tone, o); wall(wide, -1, tone, o);
      kept[loc] = { rock: bake(o), piers: [pier(0, 1), pier(wide, -1)], river: water(wide - 14, loc === 'burn' ? 1 : 0, loc === 'snow' ? 1 : 0), deep: DEEP };
    }
    return kept[loc];
  }, { cliff, mount, rivers: wide => [[0, 0], [1, 0], [0, 1]].map(([hot, ice]) => water(wide - 14, hot, ice)) }); // rivers: образцы воды, чтобы видеокарта подготовила её при загрузке
})();

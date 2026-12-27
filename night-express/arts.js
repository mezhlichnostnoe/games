// Модели мастерской art/ (Blender) из art.js: поезд, дома и предметы на одном листе краски, живые существа со скелетом и готовыми движениями.
// Подменяет одноимённые функции Models. Чего в art.js нет, то остаётся прежним. Собирает art.js скрипт art/pack.py.
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, A = window.ART; if (!A) { window.Arts = null; return; }
  const { min, max, floor } = Math, D = A.m, has = n => Object.hasOwn(D, n);
  const small = (navigator.deviceMemory || 8) <= 3;

  // Лунная кайма по краю силуэта: одинаковая у всех раскрашенных моделей, землю и дым не трогает
  T.ShaderLib.lambert.fragmentShader = T.ShaderLib.lambert.fragmentShader.replace('#include <opaque_fragment>', `#if defined(USE_MAP) && defined(USE_COLOR)
    float rim = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 2.6);
    #ifdef LIVE
      rim = rim * 1.9 + .05;
    #endif
    outgoingLight += rim * vec3(.30, .38, .52) * (.12 + diffuseColor.rgb * .8) * max(0., normal.y * .6 + .55);
  #endif
  #include <opaque_fragment>`);

  // ---------- Краска ----------
  const blank = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); return () => c; })();
  const waits = [], pause = () => new Promise(ok => { if (document.hidden) setTimeout(ok, 0); else requestAnimationFrame(() => ok()); });
  // Листы краски в полный размер или вполовину: на низкой графике и слабых устройствах половина бережёт память видеокарты
  const HALF = 0.5, papers = []; let cut = small ? HALF : 1;
  // get: откуда взять рисунок. В сборке крупная краска приезжает после первого кадра: сначала мелкая копия, потом load() подменяет её
  function paint(get, whole) {
    const t = new T.Texture(blank()); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = small ? 1 : 4; t.needsUpdate = true;
    let im = null, was = '';
    t.load = () => {
      const src = get(); if (!src || src === was) return Promise.resolve(); was = src; const pic = new Image(), done = new Promise(ok => { pic.onload = pic.onerror = ok; }); pic.src = src;
      return done.then(() => (pic.decode && pic.width ? pic.decode().catch(() => {}) : 0)).then(() => { if (!pic.width) return console.error('краска не открылась'); im = pic; t.cut = 0; t.fit(); });
    };
    t.fit = () => {
      const k = whole ? 1 : cut; if (!im || t.cut === k) return; t.cut = k; let pic = im;
      if (k < 1) { pic = document.createElement('canvas'); pic.width = im.width * k; pic.height = im.height * k; pic.getContext('2d').drawImage(im, 0, 0, pic.width, pic.height); }
      t.dispose(); t.image = pic; t.needsUpdate = true;
    };
    t.ready = t.load(); papers.push(t); waits.push(t.ready); return t;
  }
  function fit(half) { const c = small || half ? HALF : 1; if (c === cut) return; cut = c; for (const t of papers) t.fit(); }
  const mini = A.mini || [], atlas = paint(() => A.atlas || mini[0]), pages = [0, 1].map(i => paint(() => (A.sheets || [])[i] || mini[i + 1]));

  // ---------- Шум: один бесшовный рисунок на всё. r: облака с ровной раскладкой, g: другие облака, b: крупа ----------
  const noise = (() => {
    const N = 256, data = new Uint8Array(N * N * 4); let seed = 77; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const cloud = () => { const out = new Float32Array(N * N); let amp = 1; for (const c of [4, 8, 16, 32, 64]) { const v = Float32Array.from({ length: c * c }, rnd), st = c / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x * st, fy = y * st, ix = floor(fx), iy = floor(fy), a = fx - ix, b = fy - iy, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), x1 = (ix + 1) % c, y1 = (iy + 1) % c; out[y * N + x] += amp * ((v[iy * c + ix] * (1 - u) + v[iy * c + x1] * u) * (1 - w) + (v[y1 * c + ix] * (1 - u) + v[y1 * c + x1] * u) * w); } amp *= 0.55; } return out; };
    for (let ch = 0; ch < 2; ch++) { const f = cloud(), lo = f.reduce((a, b) => min(a, b)), k = 65535 / (f.reduce((a, b) => max(a, b)) - lo), order = Uint32Array.from(f, (v, i) => ((v - lo) * k | 0) * 65536 + i).sort(); order.forEach((v, rank) => { data[(v & 65535) * 4 + ch] = rank / (N * N) * 255; }); }
    for (let i = 0; i < N * N; i++) { data[i * 4 + 2] = rnd() * 255; data[i * 4 + 3] = 255; }
    const t = new T.DataTexture(data, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  // ---------- Материалы: металл, краска, доски, ткань… Каждая грань помнит, из чего она. Чёткий рисунок и рельеф кладутся поверх листа краски ----------
  const TILES = 9, tiles = (() => {
    const N = small ? 256 : 512, t = new T.DataArrayTexture(new Uint8Array(N * N * TILES * 4).fill(128), N, N, TILES); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 1 : 4; t.needsUpdate = true;
    t.load = () => { if (!A.tiles || t.got) return Promise.resolve(); t.got = true; const calm = t.calm, im = new Image(), done = new Promise(ok => { im.onload = im.onerror = ok; }); im.src = A.tiles; return done.then(async () => {
      if (!im.width) { console.error('материалы не открылись'); return; }
      const c = document.createElement('canvas'); c.width = N; c.height = N * TILES; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, N, N * TILES); const src = x.getImageData(0, 0, N, N * TILES).data, out = t.image.data, n1 = N - 1;
      // r: рисунок, g и b: наклон рельефа вдоль рисунка и поперёк, a: рисунок помягче, для пятен
      for (let l = 0; l < TILES; l++) { if (calm) await pause(); const o = l * N * N, h = (a, b) => src[(o + (b & n1) * N + (a & n1)) * 4]; for (let y = 0; y < N; y++) for (let q = 0; q < N; q++) { const i = (o + y * N + q) * 4, v = src[i], a = h(q - 1, y), b = h(q + 1, y), d = h(q, y - 1), e = h(q, y + 1); out[i] = v; out[i + 1] = max(0, min(255, 128 + (b - a) * 0.8)); out[i + 2] = max(0, min(255, 128 + (e - d) * 0.8)); out[i + 3] = (v * 2 + a + b + d + e + h(q - 3, y) + h(q + 3, y) + h(q, y - 3) + h(q, y + 3)) / 10; } }
      t.needsUpdate = true;
    }); }; waits.push(t.load()); t.calm = true; return t; // приехали после первого кадра: считаем по слою за кадр
  })();
  // Общие ручки света: их каждый кадр крутит look.js. fine: 0 только рисунок, 1 рельеф и блеск. wet: насколько мокро. post: светят ли фонари у дороги
  const U = { noise: { value: noise }, tiles: { value: tiles }, map2: { value: pages[0] || atlas }, map3: { value: pages[1] || atlas }, fine: { value: 0 }, wet: { value: 0.7 }, leaf: { value: 0.08 }, post: { value: 0 }, hole: { value: new T.Vector2(1, 0) }, cover: { value: new T.Vector4(0, 0, 0, 0) }, moonCol: { value: new T.Color() }, moonAt: { value: new T.Vector3(-0.52, 0.5, -0.69).normalize() }, top: { value: new T.Color() }, low: { value: new T.Color() } };
  const PAGED = `#ifdef USE_MAP
    { vec2 px = dFdx(vMapUv), py = dFdy(vMapUv); diffuseColor *= vMark.y < .5 ? textureGrad(map, vMapUv, px, py) : vMark.y < 1.5 ? textureGrad(map2, vMapUv, px, py) : textureGrad(map3, vMapUv, px, py); }
  #endif\n`;
  const RICH = `
    uniform sampler2D map2, map3, uNoise; uniform highp sampler2DArray uTiles; uniform vec4 uCover; uniform float uFine, uWet, uPost; uniform vec3 uMoonC, uMoonAt, uTop, uLow;
    flat varying vec2 vMark; varying vec3 vOwn, vUp;
    vec2 gDent = vec2(0.); float gRough = .8, gLay = 0.; vec3 gSpec = vec3(.03);
    vec2 layOn(vec3 p, float ax, float k) { vec2 q = ax < .5 ? p.zy : ax < 1.5 ? p.xz : p.xy; return k > 3.5 && k < 4.5 && ax > .5 || k > 2.5 && k < 3.5 && ax < .5 ? q.yx : q; }
    float shard(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(l + v); float a = max(r * r, .02), a2 = a * a, nh = max(dot(n, h), 0.), lh = max(dot(l, h), .1), d = nh * nh * (a2 - 1.) + 1.; return min(a2 / (12.566 * d * d * lh * lh * (r + .5)), 60.); }
  `;
  const DETAIL = `
    float kd = vMark.x;
    if (kd > .5) {
      vec3 n0 = abs(normalize(vUp)), ox = dFdx(vOwn), oy = dFdy(vOwn); float a1 = n0.y > n0.x && n0.y > n0.z ? 1. : n0.x > n0.z ? 0. : 2., a2 = a1 == 1. ? (n0.x > n0.z ? 0. : 2.) : a1 == 0. ? (n0.y > n0.z ? 1. : 2.) : (n0.y > n0.x ? 1. : 0.);
      float w1 = a1 < .5 ? n0.x : a1 < 1.5 ? n0.y : n0.z, w2 = a2 < .5 ? n0.x : a2 < 1.5 ? n0.y : n0.z, mixed = .5 - .5 * smoothstep(.0, .22, w1 - w2);
      float layer = kd > 11.5 ? 0. : kd < 2.5 ? kd - 1. : kd < 5.5 ? 2. : kd - 3., big = kd < 1.5 ? 1.6 : kd < 2.5 ? 1.5 : kd < 5.5 ? 1.15 : kd < 6.5 ? .6 : kd < 7.5 ? .9 : kd < 8.5 ? .7 : kd < 9.5 ? .7 : kd < 10.5 ? 1.5 : kd < 11.5 ? 1.7 : 1.1;
      vec2 u1 = layOn(vOwn, a1, kd), x1 = layOn(ox, a1, kd), y1 = layOn(oy, a1, kd); vec2 fl = vec2(1., -1.) / big; vec4 t = textureGrad(uTiles, vec3(u1 * fl, layer), x1 * fl, y1 * fl); vec2 s1 = (t.gb - .502) * vec2(1., -1.); gDent = vec2(dot(s1, x1), dot(s1, y1));
      if (mixed > .01) { vec2 u2 = layOn(vOwn, a2, kd), x2 = layOn(ox, a2, kd), y2 = layOn(oy, a2, kd); vec4 q = textureGrad(uTiles, vec3(u2 * fl + .37, layer), x2 * fl, y2 * fl); vec2 s2 = (q.gb - .502) * vec2(1., -1.); gDent = mix(gDent, vec2(dot(s2, x2), dot(s2, y2)), mixed); t = mix(t, q, mixed); }
      float amp = kd < 1.5 ? 1.5 : kd < 2.5 ? 1.35 : kd < 5.5 ? 2.0 : kd < 6.5 ? 1.5 : kd < 10.5 ? 1.7 : kd < 11.5 ? 1.8 : 1.0, d = t.r - .5; vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(.3, .59, .11));
      vec4 cl = texture2D(uNoise, u1 * .115 + layer * .17), cl2 = texture2D(uNoise, u1 * .53 + .4); float blot = cl.r * .62 + cl2.g * .38;
      c *= max(.12, 1. + d * amp * 1.9); gRough = .82; gSpec = vec3(.035);
      if (kd < 1.5) { // железо: ржа живёт у швов и в царапинах, чистое место холодно блестит
        float rust = smoothstep(.55, .63, blot * .86 + (.5 - t.a) * 1.1 + .06), edge = smoothstep(.47, .55, blot * .86 + (.5 - t.a) * 1.1 + .06) - rust; vec3 iron = mix(vec3(lum), c, .55); c = mix(iron * 1.05, vec3(.135, .046, .017) * (.35 + 1.5 * t.r) * (.5 + 5. * min(lum, .12)), rust * .8); c *= 1. - edge * .35; gRough = mix(.50 - d * .4 + .22 * (cl2.r - .5), .9, rust); gSpec = mix(vec3(.085) + c * .8, vec3(.025), rust); }
      else if (kd < 2.5) { // краска: лак держит блик, на облупленном видно грунт
        float peel = smoothstep(.60, .635, blot * .80 + d * .85 + .035); c = mix(c, vec3(lum * .55 + .012) * vec3(1.05, .92, .82) * (.6 + t.r), peel * .78); gRough = mix(.34 - d * .3, .85, peel); gSpec = mix(vec3(.055), vec3(.03), peel); }
      else if (kd < 5.5) { gRough = .70 - d * .4; gSpec = vec3(.04); c = mix(c, vec3(lum) * vec3(.92, .98, 1.05), smoothstep(.55, .9, blot) * .5); }
      else if (kd < 6.5) gRough = .93; else if (kd < 7.5) gRough = .72; else if (kd < 8.5) gRough = .55; else if (kd < 9.5) { gRough = .52; gSpec = vec3(.05); } else if (kd < 10.5) gRough = .78; else if (kd < 11.5) { gRough = .5; gSpec = vec3(.05); }
      else { float dull = smoothstep(.5, .72, blot); c = mix(c, vec3(lum) * vec3(.62, .60, .42), dull * .6); gRough = .28 + .32 * dull - d * .3; gSpec = c * 2.2 + .06; } // латунь
      if (uWet > 0.) { // дождь прошёл: сверху плёнка воды и лужицы, по бокам потёки
        float flat1 = smoothstep(.55, .95, normalize(vUp).y), run = a1 == 1. ? 0. : smoothstep(.60, .78, texture2D(uNoise, vec2(u1.x * .9 + layer, vOwn.y * .06)).r) * .8, soak = clamp(max(flat1 * smoothstep(.30, .52, blot - d * .5), run), 0., 1.) * uWet * (kd > 5.5 && kd < 7.5 ? .4 : 1.);
        c *= 1. - .34 * soak; gRough = mix(gRough, .15, soak * .86); gSpec = max(gSpec, vec3(.045) * soak); gDent *= 1. - .55 * soak * flat1; }
      if (uCover.a > 0.) { // снег, пепел или мох ложатся на всё, что смотрит вверх; на поезде их сдувает
        float up1 = (vec4(normalize(vNormal), 0.) * viewMatrix).y, lie = smoothstep(.52, .80, up1 + (blot - .5) * .55 + d * .25) * uCover.a * (vMark.y > .5 && vMark.y < 1.5 ? .34 : 1.) * (kd > 5.5 && kd < 9.5 && kd != 8. ? .4 : 1.); c = mix(c, uCover.rgb * (.55 + .9 * t.r), lie); gRough = mix(gRough, .8, lie); gSpec = mix(gSpec, vec3(.03), lie); gDent *= 1. - .5 * lie; }
      gLay = kd < 5.5 && kd > 2.5 ? .55 : kd > 11.5 ? .3 : .42; diffuseColor.rgb = c;
    }\n`;
  // Низкая графика: один рисунок материала и то, что лежит сверху. Без рельефа, ржавчины и блеска
  const PLAIN = `
    float kd = vMark.x;
    if (kd > .5) {
      vec3 n1 = normalize(vUp), n0 = abs(n1); float ax = n0.y > n0.x && n0.y > n0.z ? 1. : n0.x > n0.z ? 0. : 2., layer = kd > 11.5 ? 0. : kd < 2.5 ? kd - 1. : kd < 5.5 ? 2. : kd - 3., big = kd < 1.5 ? 1.6 : kd < 2.5 ? 1.5 : kd < 5.5 ? 1.15 : kd < 6.5 ? .6 : kd < 9.5 ? .75 : kd < 11.5 ? 1.6 : 1.1;
      vec2 fl = vec2(1., -1.) / big; float t = textureGrad(uTiles, vec3(layOn(vOwn, ax, kd) * fl, layer), layOn(dFdx(vOwn), ax, kd) * fl, layOn(dFdy(vOwn), ax, kd) * fl).r; diffuseColor.rgb *= max(.2, 1. + (t - .5) * 2.8);
      if (uCover.a > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, uCover.rgb * (.55 + .9 * t), smoothstep(.52, .80, (vec4(normalize(vNormal), 0.) * viewMatrix).y) * uCover.a * (vMark.y > .5 && vMark.y < 1.5 ? .34 : 1.) * (kd > 5.5 && kd < 9.5 && kd != 8. ? .4 : 1.));
    }\n`;
  let plain = false; // true: материалы собираются по короткому рецепту
  const BUMP = `#include <normal_fragment_maps>
    if (uFine > .5 && vMark.x > .5) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (gDent.x * r1 + gDent.y * r2); normal = normalize(abs(det) * normal + g * gLay); }\n`;
  const GLOSS = `
    if (uFine > .5 && vMark.x > .5) {
      vec3 V = normalize(vViewPosition), rv = reflect(-V, normal), rw = normalize((vec4(rv, 0.) * viewMatrix).xyz), at = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz, nw = (vec4(normal, 0.) * viewMatrix).xyz; float nv = max(dot(normal, V), 0.), smooth1 = 1. - gRough, bake = clamp(dot(diffuseColor.rgb, vec3(3.)) + .25, .3, 1.);
      vec3 sky = mix(uLow, uTop, smoothstep(.0, .8, rw.y)) * 1.7; float wood1 = .10 + .22 * texture2D(uNoise, vec2(rw.x * .9 + at.x * .011, .3)).r; sky *= mix(.22, 1., smoothstep(wood1 - .05 - gRough * .4, wood1 + .06 + gRough * .4, rw.y)); float m = max(dot(rw, uMoonAt), 0.); sky += uMoonC * (pow(m, mix(260., 6., sqrt(gRough))) * mix(1.5, .05, gRough));
      vec3 F = gSpec + (max(vec3(smooth1), gSpec) - gSpec) * pow(1. - nv, 5.); outgoingLight += sky * F * bake * smoothstep(1.1, .25, gRough) + reflectedLight.directSpecular;
      if (uPost > 0.) { vec3 to = vec3(30. * floor(at.x / 30. + .5) - at.x, 3.05 - at.y, 3.4 - at.z); float d2 = dot(to, to); vec3 L = to / sqrt(d2), warm1 = vec3(1., .56, .22) * uPost * smoothstep(190., 20., d2) * 26. / (3. + d2); outgoingLight += warm1 * max(dot(nw, L), 0.) * (diffuseColor.rgb * .32 + gSpec * shard(nw, normalize(cameraPosition - at), L, max(gRough, .2))); }
    }
    #include <opaque_fragment>`;
  // Общая покраска: три листа и материалы. Живым рисунок берётся из позы покоя, поэтому не плывёт
  function rich(mat, lit = true) {
    const was = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
    mat.onBeforeCompile = (s, r) => {
      was.call(mat, s, r); Object.assign(s.uniforms, { map2: U.map2, map3: U.map3, uNoise: U.noise, uTiles: U.tiles, uFine: U.fine, uWet: U.wet, uPost: U.post, uCover: U.cover, uMoonC: U.moonCol, uMoonAt: U.moonAt, uTop: U.top, uLow: U.low });
      s.vertexShader = 'attribute vec4 mark; flat varying vec2 vMark; varying vec3 vOwn, vUp;\n' + s.vertexShader.replace('void main() {', 'void main() {\nvMark = mark.xy; vOwn = position; vUp = normal;');
      s.fragmentShader = RICH + s.fragmentShader.replace('#include <map_fragment>', PAGED + (!lit ? '' : plain ? PLAIN : DETAIL));
      if (lit && !plain) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', BUMP).replace('#include <opaque_fragment>', GLOSS)
        .replace('#include <lights_lambert_pars_fragment>', T.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n\tif (uFine > .5 && dotNL > 0.) reflectedLight.directSpecular += irradiance * gSpec * .55 * shard(geometryNormal, geometryViewDir, directLight.direction, gRough);'));
    };
    const name = k0.call(mat) + 'rich' + lit; mat.customProgramCacheKey = () => name + (plain ? '-' : ''); const copy = mat.clone; mat.clone = function () { return rich(copy.call(mat), lit); }; mat.needsUpdate = true; return mat;
  }

  // ---------- Разбор ----------
  const store = {}, common = A.tables && window.Unpack ? window.Unpack.tables(A.tables) : null;
  // Сжатая модель (art/squeeze.cjs, распаковка в unpack.js). Нормали и краска лежат компактно: видеопамяти нужно вдвое меньше
  function slim(n, d) {
    const u = window.Unpack(window.Unpack.bytes(d.z), d, common), N = u.n, at = d.at || [0, 0, 1, 1], uv = new Uint16Array(N * 2), mark = new Uint8Array(N * 4), g = 65535 / d.grid; d.z = '';
    for (let i = 0; i < N; i++) { uv[i * 2] = min(65535, Math.round(at[0] * 65535 + u.tex[i * 2] * at[2] * g)); uv[i * 2 + 1] = min(65535, Math.round(at[1] * 65535 + (d.grid - u.tex[i * 2 + 1]) * at[3] * g)); if (u.kinds) mark[i * 4] = u.kinds[i]; mark[i * 4 + 1] = d.page || 0; }
    const attr = { position: new T.BufferAttribute(u.pos, 3), normal: new T.BufferAttribute(u.nor, 4, true), uv: new T.BufferAttribute(uv, 2, true), mark: new T.BufferAttribute(mark, 4) };
    if (d.bones) { attr.boneAt = new T.BufferAttribute(u.si, 4); attr.boneBy = new T.BufferAttribute(u.sw, 4, true); } else attr.color = new T.BufferAttribute(new Uint8Array(N * 3).fill(255), 3, true);
    return { attr, idx: u.idx, poses: u.poses };
  }
  const cutUp = (n, d, attr, idx) => { const part = (a, b) => { if (!b) return null; const g = new T.BufferGeometry(); for (const k in attr) g.setAttribute(k, attr[k]); g.setIndex(new T.BufferAttribute(idx.slice(a, a + b), 1)); g.name = n; return g; }; return (store[n] = { d, solid: part(0, d.solid), glow: part(d.solid, d.glow) }); };
  // Модель ещё в пути: в сцене стоит пустая форма того же размера, а feed() дозаполнит её и всех, кто с неё списан (follow)
  const late = new Map(), follow = (n, fn) => { const l = late.get(n); if (l) l.push(fn); };
  function hollow(n, d) {
    const low = new T.Vector3(...d.lo), box = new T.Box3(low, low.clone().add(new T.Vector3(...d.span))), attr = { position: new T.BufferAttribute(new Float32Array(9), 3), normal: new T.BufferAttribute(new Int8Array(12), 4, true), uv: new T.BufferAttribute(new Uint16Array(6), 2, true), mark: new T.BufferAttribute(new Uint8Array(12), 4) };
    if (d.bones) { attr.boneAt = new T.BufferAttribute(new Uint8Array(12), 4); attr.boneBy = new T.BufferAttribute(new Uint8Array(12), 4, true); } else attr.color = new T.BufferAttribute(new Uint8Array(9), 3, true);
    const r = cutUp(n, d, attr, new Uint16Array(0)); for (const g of [r.solid, r.glow]) if (g) { g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); } if (d.bones) r.poses = new Uint16Array(d.rows * d.bones.length * 12);
    late.set(n, [u => { const pour = (g, a, b) => { if (g) { copy(g, { attributes: u.attr, index: new T.BufferAttribute(u.idx.slice(a, a + b), 1) }); g.boundingBox = g.boundingSphere = null; } }; pour(r.solid, 0, d.solid); pour(r.glow, d.solid, d.glow); if (u.poses) r.poses.set(u.poses); }]); return r;
  }
  const copy = (g, from) => { for (const k in from.attributes) g.setAttribute(k, from.attributes[k]); g.setIndex(from.index); return g; };
  // Приехала ещё часть моделей и краски: раздаём по нескольку за кадр. Обещание сбывается, когда всё разложено
  async function feed() {
    let t0 = performance.now(); for (const [n, jobs] of [...late]) { const d = D[n]; if (!d.z) continue; const u = slim(n, d); late.delete(n); for (const f of jobs) f(u); if (performance.now() - t0 > 6) { await pause(); t0 = performance.now(); } }
    for (const t of papers) await t.load(); await tiles.load();
  }
  function open(n) {
    if (store[n]) return store[n];
    const d = D[n]; if (!d.z && !d.d) return hollow(n, d); if (d.z) { const u = slim(n, d), r = cutUp(n, d, u.attr, u.idx); if (u.poses) r.poses = u.poses; return r; }
    const s = atob(d.d), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); d.d = '';
    const N = d.n, q = new Uint16Array(u8.buffer, 0, N * 3), nq = new Int8Array(u8.buffer, N * 6, N * 3), uvAt = N * 9, dv = new DataView(u8.buffer), rig = !!d.bones;
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), at = d.at || [0, 0, 1, 1];
    for (let i = 0; i < N * 3; i++) { pos[i] = d.lo[i % 3] + q[i] / 65535 * d.span[i % 3]; nor[i] = nq[i] / 127; }
    for (let i = 0; i < N; i++) { uv[i * 2] = at[0] + dv.getUint16(uvAt + i * 4, true) / 65535 * at[2]; uv[i * 2 + 1] = at[1] + (1 - dv.getUint16(uvAt + i * 4 + 2, true) / 65535) * at[3]; }
    let o = uvAt + N * 4, si, sw; if (rig) { si = u8.slice(o, o + N * 4); sw = u8.slice(o + N * 4, o + N * 8); o += N * 8; } o = Math.ceil(o / 4) * 4;
    const mark = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { mark[i * 4] = d.kinds ? u8[o + i] : 0; mark[i * 4 + 1] = d.page || 0; } if (d.kinds) o = Math.ceil((o + N) / 4) * 4;
    const I = d.wide ? Uint32Array : Uint16Array, idx = new I(u8.buffer, o, d.solid + d.glow); o = Math.ceil((o + idx.byteLength) / 4) * 4;
    const attr = { position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 3), uv: new T.BufferAttribute(uv, 2), mark: new T.BufferAttribute(mark, 4) };
    if (rig) { attr.boneAt = new T.BufferAttribute(si, 4); attr.boneBy = new T.BufferAttribute(sw, 4, true); } else attr.color = new T.BufferAttribute(new Float32Array(N * 3).fill(1), 3);
    const r = cutUp(n, d, attr, idx);
    if (rig) r.poses = new Uint16Array(u8.buffer.slice(o, o + d.rows * d.bones.length * 24));
    return r;
  }
  // Готовая неподвижная модель: { solid, glow, ...точки из мастерской }
  const LOST = ['d', 'z', 'step', 'grid', 'n', 'lo', 'span', 'at', 'wide', 'img', 'clips', 'rows', 'heads', 'bones', 'kinds', 'page'];
  const still = n => { const r = open(n), extra = {}; for (const k in r.d) if (!LOST.includes(k) && k !== 'solid' && k !== 'glow') extra[k] = r.d[k]; return { ...extra, solid: r.solid, glow: r.glow }; };

  // ---------- Живые: позы всех кадров лежат в картинке, видеокарта смешивает соседние ----------
  const HEAD = `attribute vec4 boneAt; attribute vec4 boneBy; attribute vec4 pose; uniform highp sampler2D poses;
    mat3x4 bend() { mat3x4 m = mat3x4(0.); int a = int(pose.x), b = int(pose.y); for (int i = 0; i < 4; i++) { float w = boneBy[i]; if (w < .01) continue; int c = int(boneAt[i]) * 3;
      for (int r = 0; r < 3; r++) m[r] += w * mix(texelFetch(poses, ivec2(c + r, a), 0), texelFetch(poses, ivec2(c + r, b), 0), pose.z); } return m; }\n`;
  function bones(mat, tex) {
    mat.onBeforeCompile = s => {
      s.uniforms.poses = { value: tex };
      s.vertexShader = HEAD + s.vertexShader.replace('void main() {', 'void main() {\nmat3x4 bent = bend();').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal) * mat3(bent);').replace('#include <begin_vertex>', 'vec3 transformed = vec4(position, 1.) * bent;');
    };
    mat.customProgramCacheKey = () => 'bones' + mat.type; mat.defines = { ...mat.defines, LIVE: 1 }; return mat;
  }
  const kits = {};
  function kit(n) {
    if (kits[n]) return kits[n]; const r = open(n), w = r.d.bones.length * 3, tex = new T.DataTexture(r.poses, w, r.d.rows, T.RGBAFormat, T.HalfFloatType); tex.needsUpdate = true; follow(n, () => { tex.needsUpdate = true; });
    const map = paint(() => r.d.img, 1);
    const k = kits[n] = { ...r, tex, map, solidMat: bones(new T.MeshLambertMaterial({ map }), tex), glowMat: bones(new T.MeshBasicMaterial({ map, fog: false }), tex), shade: bones(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), tex) };
    return k;
  }
  const one = new T.Color(1, 1, 1);
  // cap существ одной породы одним вызовом отрисовки. set(i, матрица, движение, секунды, цвет, видны ли глаза)
  class Pack {
    constructor(n, cap = 1) {
      const k = this.kit = kit(n); this.cap = cap; this.clips = k.d.clips; this.pose = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.pose.setUsage(T.DynamicDrawUsage); this.o = new T.Group();
      const make = (geo, mat) => { const g = copy(new T.BufferGeometry(), geo); g.name = geo.name; follow(geo.name, () => copy(g, geo)); g.setAttribute('pose', this.pose); const im = new T.InstancedMesh(g, mat, cap); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; for (let i = 0; i < cap; i++) { im.setMatrixAt(i, new T.Matrix4()); im.setColorAt(i, one); } this.o.add(im); return im; };
      this.body = make(k.solid, k.solidMat.clone()); rich(bones(this.body.material, k.tex)); this.body.castShadow = this.body.receiveShadow = true; this.body.customDepthMaterial = k.shade;
      this.eyes = k.glow ? make(k.glow, k.glowMat) : null;
    }
    // Строки поз для движения clip в секунду t
    row(clip, t, i = 0) { const [a, n, loop] = this.clips[clip] || Object.values(this.clips)[0], f = max(0, t) * 20, p = loop ? f % n : min(f, n - 1.001), k = floor(p); this.pose.setXYZW(i, a + k, a + (loop ? (k + 1) % n : min(n - 1, k + 1)), p - k, 0); }
    // Переход: доля k движения b поверх движения a (между двумя кадрами)
    blend(a, ta, b, tb, k, i = 0) { const row = (c, t) => { const [s, n, loop] = this.clips[c], f = Math.round(max(0, t) * 20); return s + (loop ? f % n : min(n - 1, f)); }; this.pose.setXYZW(i, row(a, ta), row(b, tb), k, 0); }
    set(i, m, clip, t, color, eyes = m) { this.body.setMatrixAt(i, m); this.row(clip, t, i); this.body.setColorAt(i, color || one); if (this.eyes) this.eyes.setMatrixAt(i, eyes); }
    show(n) { this.body.count = n; if (this.eyes) this.eyes.count = n; this.pose.needsUpdate = true; for (const im of [this.body, this.eyes]) if (im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    // Одноцветные светящиеся глаза вместо раскрашенных
    glare(mat) { return bones(mat, this.kit.tex); }
    // Где сейчас кость: матрица движения точки из позы покоя, для вещей в руках
    bone(name, out, i = 0) {
      const b = this.kit.d.bones.indexOf(name), w = this.kit.d.bones.length * 12, P = this.kit.poses, A0 = this.pose.getX(i), B0 = this.pose.getY(i), k = this.pose.getZ(i), h = T.DataUtils.fromHalfFloat, v = [];
      for (let j = 0; j < 12; j++) v.push(h(P[A0 * w + b * 12 + j]) * (1 - k) + h(P[B0 * w + b * 12 + j]) * k);
      return out.set(...v, 0, 0, 0, 1);
    }
  }

  // ---------- Подмена моделей ----------
  const old = { ...M }, over = (fn, pick) => { const was = M[fn]; M[fn] = (...a) => { const n = pick(...a), made = n && has(n) ? still(n) : null; return made || (was ? was(...a) : null); }; };
  if (has('loco')) M.loco = () => { const d = still('loco'); if (has('rod')) d.rod = still('rod').solid; else delete d.rods; return d; };
  over('wagon', () => 'wagon');
  over('car', kind => (kind === 'plain' ? 'wagon' : 'wagon_' + kind));
  if (has('wheelbig')) { const at = { wheelbig: 0.72, wheelsmall: 0.45 }; M.wheel = r => { const n = r > 0.6 ? 'wheelbig' : 'wheelsmall', g = still(n).solid, k = r / at[n]; return Math.abs(k - 1) < 0.01 ? g : g.clone().scale(k, k, 1); }; }
  // ---------- Люди: сами ходят и дышат. clip: что делать (idle, run, work, wave, drag), иначе по движению; at: точное место в движении, секунды ----------
  const folk = [], spot = new T.Vector3();
  function person(role) {
    const g = new T.Group(), p = new Pack(role, 1); g.add(p.o); p.body.setMatrixAt(0, new T.Matrix4()); p.show(1); g.limbs = []; g.live = p; g.seed = folk.length * 1.7; g.speed = 0; folk.push(g); return g;
  }
  function live(dt, clock) {
    for (const g of folk) {
      if (!g.visible || !g.parent) continue; if (g.was && dt > 0) { const v = spot.copy(g.position).sub(g.was).setY(0).length() / dt; g.speed += ((v > 14 ? 0 : v) - g.speed) * min(1, dt * 12); } (g.was || (g.was = new T.Vector3())).copy(g.position);
      if (g.at !== undefined && g.clip) { g.live.row(g.clip, g.at); g.live.pose.needsUpdate = true; continue; }
      const c = g.clip && g.clip !== 'idle' ? g.clip : g.live.clips.run ? null : 'idle', k = min(1, g.speed / 3); g.run = ((g.run || 0) + dt * min(1.6, g.speed / 5));
      if (c) g.live.row(c, clock + g.seed); else g.live.blend('idle', clock + g.seed, 'run', g.run, k); g.live.pose.needsUpdate = true;
    }
  }
  over('upgrade', (kind, lvl) => kind + min(3, lvl));
  over('gear', (id, tier) => id + tier); { const was = M.gear; M.gear = (id, tier) => (id === 'hands' && has('driver') ? null : was(id, tier)); }
  const HOUSE = { coal: 'coalhouse', shop: 'house', forge: 'forge', depot: 'depot' };
  over('building', id => HOUSE[id]); { const was = M.building; M.building = id => { const d = was(id); if (d.footprint) d.size = d.footprint; return d; }; }
  over('module', (type, lvl) => type + lvl);
  over('prop', kind => kind);
  over('loot', kind => kind);
  over('road', kind => kind);
  over('event', kind => kind); over('find', kind => (kind === 'door' ? 'safedoor' : kind)); over('trophy', i => 'trophy' + i); over('yard', (role, lit) => 'yard_' + role + '_' + (lit ? 1 : 0));
  { const was = M.heap; M.heap = loc => (has('heap_' + loc + '_0') ? [0, 1, 2].map(i => still('heap_' + loc + '_' + i)) : was ? was(loc) : null); }
  over('rider', () => null); { const was = M.rider; M.rider = role => (has('p_' + role) ? { live: 'p_' + role } : was(role)); }
  // Природа местности: дерево, коряга, камень
  // Погода на домах: снег, мох, копоть и иней ложатся на то, что смотрит вверх. up: множитель краски сверху, all: общий тон, from: с какого наклона
  const SKY = { snow: { up: [6.4, 7.4, 8.6], all: [0.95, 1, 1.1], from: 0.45 }, burn: { up: [0.7, 0.55, 0.5], all: [0.86, 0.74, 0.7], from: 0.2 }, swamp: { up: [1.02, 1.5, 0.86], all: [0.84, 0.95, 0.84], from: 0.35 }, dead: { up: [1.7, 1.25, 2.5], all: [0.92, 0.85, 1.05], from: 0.35 } };
  function weather(geo, loc) {
    const w = SKY[loc]; if (!w) return geo; const g = new T.BufferGeometry(), dress = () => { const nor = geo.attributes.normal, pos = geo.attributes.position, c = new Float32Array(nor.count * 3); copy(g, geo);
    for (let i = 0; i < nor.count; i++) { const k = 0; for (let j = 0; j < 3; j++) c[i * 3 + j] = w.all[j] * (1 - k) + w.up[j] * k; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); }; dress(); if (geo.boundingSphere) { g.boundingSphere = geo.boundingSphere.clone(); g.boundingBox = geo.boundingBox; } follow(geo.name, () => { dress(); g.boundingSphere = g.boundingBox = null; }); return g;
  }
  const wood = (loc, plain) => { const o = {}; for (const k of ['tree', 'snag', 'rock']) o[k] = has(loc + '_' + k) ? still(loc + '_' + k) : plain[k]; return o; };
  if (M.workshop && has('larmor1')) { const was = M.workshop.locoArmor; M.workshop.locoArmor = n => (has('larmor' + n) ? still('larmor' + n) : was(n)); }

  const sheets = {}, sheet = n => sheets[n] || (A.ground && n in A.ground ? (sheets[n] = paint(() => A.ground[n], 1), sheets[n].wrapS = sheets[n].wrapT = T.RepeatWrapping, sheets[n]) : null);

  // Несколько неподвижных моделей одним куском: [имя, { x, y, z, ry, sx, sy, sz, c }]. Из камней так сложены скалы.
  function pile(list) {
    const pos = [], nor = [], uv = [], col = [], mark = [], idx = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), nm = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
    for (const [n, o] of list) {
      const r = still(n); m.compose(new T.Vector3(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, 0)), new T.Vector3(o.sx, o.sy, o.sz)); nm.getNormalMatrix(m); c.set(o.c || '#fff');
      for (const g of [r.solid, r.glow]) {
        if (!g) continue; const at = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.mark;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); uv.push(U.getX(i), U.getY(i)); mark.push(K.getX(i), K.getY(i), 0, 0); col.push(c.r, c.g, c.b); }
        for (const i of g.index.array) idx.push(at + i);
      }
    }
    const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setAttribute('mark', new T.BufferAttribute(new Uint8Array(mark), 4)); g.setIndex(idx); return g;
  }
  window.Arts = { rich, fit, feed, picture: n => paint(() => (A.ui || {})[n], 1), get late() { return late.size; }, mode: yes => { if (yes !== undefined) plain = yes; return plain; }, U, noise, pages, pile, weather, sheet, has, still, old, atlas, Pack, ready: Promise.all(waits), waits, person, live, wood, bones };
})();

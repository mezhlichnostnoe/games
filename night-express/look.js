// Образец «погоня в лесу»: земля с лужами и канавами, живые окна вагонов, мягкий свет и туман, заметные твари.
// Включается и выключается на ходу: look.set(true | false). Без этого файла игра рисует всё как раньше.
// main.js создаёт Look(g) один раз и зовёт paint, render, resize, fell, fall, corpse.
(function () {
  'use strict';
  const { min, max, abs, sin, cos, floor, PI, hypot } = Math;
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const hash = n => { const s = sin(n * 12.9898 + 4.1) * 43758.5453; return s - floor(s); };

  window.Look = g => {
    const { T, scene, camera, renderer, train, wagons, belts, Belt, scenery, ground, bed, rails, moon, hemi, warm, beam, FOE, LOC, CAR_X, LEN, ROOF, cars, puff, burst, play, track, haloTex, trainGlow, glowMat, solidMat, R } = g;
    const Arts = window.Arts, S = () => g.S(), CARS = CAR_X.length; let on = false;
    const U = { look: { value: 0 }, t: { value: 0 }, noise: { value: null }, moonDir: { value: new T.Vector3(-120, 92, -225).normalize() }, moonCol: { value: new T.Color() }, top: { value: new T.Color() }, low: { value: new T.Color() }, nose: { value: 0 }, side: { value: null }, lampK: { value: Array(CARS).fill(1) }, cars: { value: 0 }, rain: { value: 0 }, town: { value: 1e6 }, zone: { value: 0 }, mix: { value: new T.Vector4(0.6, 0.55, 0, 1) }, moss: { value: new T.Vector3(0.55, 0.92, 0.5) } };

    // ---------- Шум: один бесшовный рисунок на всё. r: облака со ровной раскладкой, g: другие облака, b: крупа ----------
    U.noise = Arts.U.noise; U.top = Arts.U.top; U.low = Arts.U.low; U.moonCol = Arts.U.moonCol; U.t = Arts.U.t || (Arts.U.t = U.t); const F = Arts.U;
    const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };

    // Свечение: светящийся материал помечает себя прозрачностью кадра, по этой метке строится мягкий ореол
    const wrap = (mat, key, fn) => { const was = mat.onBeforeCompile, k0 = mat.customProgramCacheKey; mat.onBeforeCompile = (s, r) => { was.call(mat, s, r); fn(s); }; const name = k0.call(mat) + key; mat.customProgramCacheKey = () => name + (Arts.mode() ? '-' : ''); mat.needsUpdate = true; return mat; };
    const shine = (mat, power) => wrap(mat, 'shine' + power, s => { s.uniforms.uLook = U.look; s.fragmentShader = 'uniform float uLook;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = 1. - uLook * ${power.toFixed(2)};`); });
    { const gl = renderer.getContext(), real = gl.blendFuncSeparate.bind(gl); gl.blendFuncSeparate = (a, b, c, d) => (a === gl.SRC_ALPHA && b === gl.ONE ? real(a, b, gl.ZERO, gl.ONE) : real(a, b, c, d)); } // сияние поверх метки её не стирает
    shine(glowMat, 0.55); shine(trainGlow, 0.45);

    // ---------- Земля ----------
    // Высота земли: канавы вдоль насыпи и мелкие кочки. Одна формула здесь и в шейдере.
    const HILL = `float landAt(vec2 p) { float a = abs(p.y), out1 = smoothstep(2.3, 3.2, a) * smoothstep(30., 38., abs(p.x - uTown)); float k = (a - 4.75 - .4 * sin(p.x * .11 + p.y * .05)) / .8;
      return out1 * (-.46 * exp(-k * k) * (.84 + .16 * sin(p.x * .23)) + (.09 * sin(p.x * .31 + p.y * .22) * sin(p.y * .37 - p.x * .13) + .045 * sin(p.x * 1.3) * sin(p.y * 1.1 + 2.)) * smoothstep(5., 7., a)); }\n`;
    const landAt = (x, z) => { const a = abs(z), o = smooth(2.3, 3.2, a) * smooth(30, 38, abs(x - U.town.value)), k = (a - 4.75 - 0.4 * sin(x * 0.11 + z * 0.05)) / 0.8; return o * (-0.46 * Math.exp(-k * k) * (0.84 + 0.16 * sin(x * 0.23)) + (0.09 * sin(x * 0.31 + z * 0.22) * sin(z * 0.37 - x * 0.13) + 0.045 * sin(x * 1.3) * sin(z * 1.1 + 2)) * smooth(5, 7, a)); };
    const LUM = 'vec3(.3, .59, .11)', LAMPS = 30; // фонари у дороги стоят через 30 метров
    const soilMat = new T.MeshLambertMaterial({ color: '#fff' });
    soilMat.customProgramCacheKey = () => 'soil' + (Arts.mode() ? '-' : '');
    soilMat.onBeforeCompile = s => {
      scenery.ground.onBeforeCompile(s);
      Object.assign(s.uniforms, { uTown: U.town, uNoise: U.noise, uT: U.t, uMoonDir: U.moonDir, uMoon: U.moonCol, uTop: U.top, uLow: U.low, uNose: U.nose, uSide: U.side, uLampK: U.lampK, uCars: U.cars, uZone: U.zone, uMix: U.mix, uMoss: U.moss, uLook: U.look, uCov: F.cover, uRain: U.rain });
      s.vertexShader = 'uniform float uTown; varying float vH; varying vec3 vAt;\n' + HILL + s.vertexShader.replace('vLand = (modelMatrix * vec4(position, 1.)).xz;', 'vLand = (modelMatrix * vec4(position, 1.)).xz; vH = landAt(vLand); transformed.y += max(vH, -.27); vAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = (Arts.mode() ? '#define LITE\n' : '') + `uniform float uZone, uLook, uRain; uniform vec4 uMix, uCov; uniform vec3 uMoss; float gHot = 0.; uniform float uTown, uT, uNose, uLampK[${CARS}], uCars; uniform sampler2D uNoise, uSide; uniform vec3 uMoonDir, uMoon, uTop, uLow; varying float vH; varying vec3 vAt;\n` + HILL + `vec2 rings(vec2 p) { vec2 n = vec2(0.); for (int i = 0; i < 2; i++) { vec2 u = p * (1.9 + float(i) * .6) + float(i) * .37, c = floor(u), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3))) + float(i) * 7.) * 43758.5453); float t = fract(uT * 1.25 + h.x * 7. + h.y * 3.); vec2 d = fract(u) - .5 - (h - .5) * .5; float l = length(d), w = sin((l - t * .42) * 42.) * exp(-abs(l - t * .42) * 20.) * (1. - t); n += d / max(l, .02) * w; } return n; }\n` + s.fragmentShader
        .replace('diffuseColor.rgb *= land;', `
        float az = abs(q.y), wild = 1. - k; vec2 fine = q / 2.6 + .11; vec3 mean = texture2D(soil, q, 9.).rgb; float meanL = max(.004, dot(mean, ${LUM}));
        vec3 near = texture2D(soil, fine).rgb; float grit = dot(near, ${LUM}) / meanL;
        land *= mix(vec3(1.), clamp(near / max(mean, .004), .25, 2.6), .62 * wild);
        vec4 n1 = texture2D(uNoise, q / 41. + .2), n2 = texture2D(uNoise, q / 9.3 + .61), n3 = texture2D(uNoise, q / 26. + .37);
        float mud = smoothstep(.52, .74, n1.g + (n2.g - .5) * .5) * wild; land = mix(land, meanL * gain * vec3(.62, .47, .37) * (.55 + .45 * grit), mud * uMix.x);   // голая сырая земля
        float moss = smoothstep(.6, .85, n1.r + (n2.r - .5) * .55) * wild * (1. - mud); land = mix(land, meanL * gain * uMoss * (.4 + .6 * grit), moss * uMix.y);
        float pool = n3.r * .74 + n2.g * .20 + n1.r * .06, wetAt = .80 + uMix.z - .05 * smoothstep(6., 3.2, az);
        float open1 = smoothstep(2.5, 3.3, az) * wild, deep = smoothstep(-.15, -.21, vH + (n2.r - .5) * .06) * uMix.w;
        float water = max(smoothstep(wetAt, wetAt + .022, pool) * open1, deep), damp = max(smoothstep(wetAt - .13, wetAt, pool) * open1, smoothstep(-.02, -.2, vH));
        if (uZone > .5 && uZone < 1.5) { float crust = smoothstep(.35, .7, n2.r * .5 + n1.r * .5), lee = smoothstep(.02, -.2, vH); land = mix(land, vec3(.40, .50, .68) * (.80 + .28 * grit), (.55 + .3 * crust) * wild * (1. - mud * .5)); land *= 1. - .25 * lee; } // чистый снег
        if (uZone > 1.5 && uZone < 2.5) { float ash = smoothstep(.45, .75, n3.g * .6 + n2.r * .4) * wild; land = mix(land, vec3(.085, .078, .076) * (.4 + .8 * grit), ash * .8); vec4 cr = texture2D(uNoise, q / 6.1 + .13); float vein = smoothstep(.030, .0, abs(cr.r - .5) + (n2.b - .5) * .012), beat = .45 + .55 * sin(uT * 1.1 + n2.g * 25.); gHot = vein * smoothstep(.60, .80, n1.r * .7 + n3.r * .3) * beat * wild * smoothstep(2.6, 3.6, az); land *= 1. - .7 * smoothstep(.10, .0, abs(cr.r - .5)) * smoothstep(.5, .8, n1.r) * wild; }
        if (uZone > 3.5) { vec4 cr = texture2D(uNoise, q / 5.3 + .47); float c1 = abs(cr.g - .5), c2 = abs(texture2D(uNoise, q / 2.7 + .2).r - .5); land *= 1. - (.62 * smoothstep(.028, .004, c1) + .35 * smoothstep(.03, .004, c2)) * wild; gHot = smoothstep(.016, .0, c1) * smoothstep(.62, .85, n3.g * .6 + n1.r * .4) * (.5 + .5 * sin(uT * .8 + n2.g * 21.)) * wild * .8; }
        float joint = 0., stoneL = 1.; // мостовая: камни разного тона, в швах мох, снег или пепел, местами лужи
        if (k > .001) { vec3 cob = texture2D(stone, q / 5.5).rgb; float cm = max(.004, dot(texture2D(stone, q / 5.5, 8.).rgb, ${LUM})); stoneL = dot(cob, ${LUM}) / cm; joint = smoothstep(.80, .45, stoneL);
          float worn = smoothstep(.30, .72, n1.g * .5 + n2.r * .5), one = texture2D(uNoise, floor(q / vec2(.55, .37) + .5 * step(.5, fract(q.y / .74))) * .137).g; vec3 c2 = vec3(cm) * mix(vec3(1.), cob / max(dot(cob, ${LUM}), .004), .75) * pow(stoneL, 1.5) * yard.z * mix(.36, .72, worn) * (.72 + .56 * one);
          float lie = smoothstep(.40, .66, n2.r * .55 + n3.g * .45 + (uCov.a - .7) * .25); c2 = mix(c2, uCov.rgb * (.45 + .7 * grit) * (uZone > .5 && uZone < 1.5 ? .42 : 1.), clamp(joint * (.35 + .65 * lie) + lie * lie * (uZone > .5 && uZone < 1.5 ? .85 : .28), 0., 1.) * min(1., uCov.a + .35)); land = mix(land, c2, k);
          float tp = smoothstep(.565, .60, n3.r * .45 + n2.g * .40 + n1.b * .05 + (1. - min(stoneL, 1.)) * .22 - .02 * uMix.z) * k * (uZone > 1.5 && uZone < 2.5 ? 0. : 1.); water = max(water, tp); damp = max(damp, tp); }
        land *= 1.12 - .42 * damp; float dip = smoothstep(.0, -.3, vH); land *= 1. - .12 * dip;
        diffuseColor.rgb *= land;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef LITE
        { vec2 e = vec2(.05, 0.); float h0 = dot(texture2D(soil, fine).rgb, vec3(1.)), hx = dot(texture2D(soil, fine + e.xy / 2.6).rgb, vec3(1.)), hz = dot(texture2D(soil, fine + e.yx / 2.6).rgb, vec3(1.));
          vec2 slope = vec2(landAt(q + vec2(.2, 0.)) - landAt(q - vec2(.2, 0.)), landAt(q + vec2(0., .2)) - landAt(q - vec2(0., .2))) / .4 + vec2(hx - h0, hz - h0) / max(.02, meanL * 3.) * .62 * wild * (1. - .7 * damp);
          if (k > .001) { vec2 g1 = vec2(.045, 0.), cu = q / 5.5; float c0 = dot(texture2D(stone, cu).rgb, vec3(1.)); slope += vec2(dot(texture2D(stone, cu + g1.xy / 5.5).rgb, vec3(1.)) - c0, dot(texture2D(stone, cu + g1.yx / 5.5).rgb, vec3(1.)) - c0) * 2.1 * k * (1. - water); }
          normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1., -slope.y)), 0.)).xyz); }
#endif
`)
        .replace('#include <opaque_fragment>', `
        { // свет из окон ложится на землю длинными пятнами: луч от лампы в вагоне через окно до земли
          float rel = uNose - q.x; vec3 warmth = vec3(0.);
#ifdef LITE
          { float past = max(max(6.5 - rel, rel - 7.5 - uCars * ${LEN.toFixed(1)}), 0.); if (az < 17.) warmth += vec3(1., .50, .17) * .62 * smoothstep(1.5, 3.4, az) / (1. + az * az * .045) * exp(-past * past * .12); }
#else
          float s1 = 1.35 / max(az, 1.4);
          if (az > 1.6 && az < 17.) for (int i = 0; i < ${CARS}; i++) { if (float(i) >= uCars) break; float xl = 10.8 + ${LEN.toFixed(1)} * float(i), hx = xl + (rel - xl) * s1, hy = 3.05 * (1. - s1); if (abs(hx - xl) > 3.7) continue;
            float lit = texture2D(uSide, vec2((hx + 2.) / 44., .5 + hy / 10.), 1.2).r, far = az * az + (rel - xl) * (rel - xl) * .35; warmth += vec3(1., .50, .17) * lit * uLampK[i] * 6. / (1. + far * .085); }
#endif
          float lx = q.x - ${LAMPS}. * floor(q.x / ${LAMPS}. + .5), ld = lx * lx + (q.y - 3.4) * (q.y - 3.4); warmth += vec3(1., .6, .25) * 2.6 / pow(1. + ld * .22, 1.6);
          outgoingLight += diffuseColor.rgb * warmth;
          if (k > .001) { // мокрый камень блестит под фонарями и луной
            vec3 V = normalize(vAt - cameraPosition), rr = reflect(V, normalize((vec4(normal, 0.) * viewMatrix).xyz)), sp = uMoon * pow(max(dot(rr, normalize(vec3(-.52, .50, -.69))), 0.), 22.) * .11;
            for (int i = 0; i < 3; i++) { vec3 d = vec3(uTown + (i == 0 ? -11. : i == 1 ? 1. : 12.), 4.2, i == 1 ? -13. : -9.) - vAt; float D = dot(d, d); sp += vec3(1., .58, .26) * pow(max(dot(rr, d / sqrt(D)), 0.), 26.) * 34. / (D + 18.); }
            outgoingLight += sp * k * (.25 + .75 * smoothstep(.35, .68, n2.g)) * (1. - joint) * (uZone > .5 && uZone < 2.5 ? .45 : 1.); }
          if (water > .003) { // лужа: небо, луна, чёрные ели и поезд с горящими окнами
            vec2 w1 = texture2D(uNoise, q / vec2(3.4, 2.1) + vec2(uT * .04, uT * .03)).rg - .5, w2 = texture2D(uNoise, q / vec2(.9, .5) - vec2(uT * .10, uT * .07)).rg - .5; vec3 N = normalize(vec3(w1.x * .030 + w2.x * .022, 1., w1.y * .045 + w2.y * .035));
            if (uRain > .02 && length(vAt - cameraPosition) < 46.) { vec2 rg = rings(q) * uRain * .30; N = normalize(N + vec3(rg.x, 0., rg.y)); }
            vec3 V = normalize(vAt - cameraPosition), r = reflect(V, N); r.y = abs(r.y) + .01; vec3 sky = mix(uLow, uTop, smoothstep(.0, .8, r.y)) * 2.1 + uMoon * .012;
            float cl = texture2D(uNoise, r.xz / (r.y + .25) * .16 + uT * .002).r; sky *= .65 + .8 * cl;
            float line = .20 + .26 * texture2D(uNoise, vec2(q.x * .021 + r.x * .7, .3)).r * abs(fract(q.x * .37 + r.x * 6.) - .5) * 2.; sky *= mix(.42, 1., smoothstep(line - .03, line + .07, r.y));
            vec3 md = normalize(vec3(-.52, .50, -.69)); float m = max(dot(r, md), 0.); sky += uMoon * (pow(m, 700.) * 2.2 + pow(m, 50.) * .40 + pow(m, 7.) * .13);
#ifndef LITE
            if (q.y * r.z < 0.) { vec4 c = vec4(0.); vec3 fire = vec3(0.); float roll = texture2D(uNoise, gl_FragCoord.xy / 256.).b; // отражение поезда: огни вытягиваются в дорожки
              for (int j = 0; j < 5; j++) { float up = r.y + (float(j) - 2. + (roll - .5) * .6) * .05; float st = (sign(q.y) * 1.4 - q.y) / r.z; vec3 h = vAt + vec3(r.x, up, r.z) * st; vec2 uv = vec2((uNose + 2. - h.x) / 44., h.y / 10.); if (uv.x < 0. || uv.x > 1. || uv.y > .49 || uv.y < 0.) continue;
                vec4 a = texture2D(uSide, uv, 1.3); int i = int(clamp((uNose - 7. - h.x) / ${LEN.toFixed(1)}, 0., ${(CARS - 1).toFixed(1)})); c += a * .2; fire += vec3(1.45, .56, .14) * texture2D(uSide, uv + vec2(0., .5), 1.6).r * uLampK[i] * .2; }
              sky = mix(sky, sky * .28 + c.rgb * .4, c.a) + fire * fire * 1.6 + fire * 1.3; }
#endif
            for (int i = 0; i < 3; i++) sky += vec3(1., .62, .26) * k * pow(max(dot(r, normalize(vec3(uTown + (i == 0 ? -11. : i == 1 ? 1. : 12.), 4.4, i == 1 ? -13. : -9.) - vAt)), 0.), 420.) * 5.;
            vec3 post = normalize(vec3(-lx, 2.6, 3.4 - q.y)); float pk = max(dot(r, post), 0.); sky += vec3(1., .55, .20) * (pow(pk, 900.) * 2.2 + pow(pk, 90.) * .16);
            if (uZone > .5 && uZone < 1.5) { vec4 ic = texture2D(uNoise, q / 3.1); float frost = smoothstep(.35, .75, ic.g), line1 = smoothstep(.02, .0, abs(ic.r - .5)); sky = mix(sky, vec3(.30, .40, .56) * (uMoon * .22 + .10), .30 + .45 * frost) + uMoon * .10 * line1; } // лёд с трещинами
            if (uZone > 2.5 && uZone < 3.5) { vec4 wd = texture2D(uNoise, q / 4.7 + uT * .001), wf = texture2D(uNoise, q / .55); float weed = smoothstep(.50, .56, wd.g * .75 + wf.r * .25) * smoothstep(.0, .5, water); water *= 1. - .92 * weed; outgoingLight = mix(outgoingLight, outgoingLight * vec3(.9, 1.5, .5) + vec3(.004, .011, .002) * wf.g, weed); } // ряска
            float fres = .46 + .54 * pow(1. - r.y, 3.); outgoingLight = mix(outgoingLight, sky * fres + diffuseColor.rgb * .08, water);
          }
        }
        if (uZone > .5 && uZone < 1.5) { vec3 V = normalize(vAt - cameraPosition); float gr = texture2D(uNoise, q * 1.9).b * texture2D(uNoise, q * .73 + V.xz * .4).b; outgoingLight += uMoon * smoothstep(.90, .97, gr) * .55 * wild * (1. - water); }
        gHot *= 1. - water; outgoingLight += gHot * (uZone > 3. ? vec3(1.1, .28, 2.2) : vec3(3.4, .62, .06));
        #include <opaque_fragment>
        gl_FragColor.a = 1. - uLook * .5 * min(gHot, 1.);`);
    };
    const land = (() => {
      const xs = [], zs = []; for (let x = -210; x < -56; x += 14) xs.push(x); for (let x = -56; x <= 56; x += 0.5) xs.push(x); for (let x = 70; x <= 210; x += 14) xs.push(x);
      const half = [0, 2.2]; for (let z = 2.5; z < 7; z += 0.3) half.push(z); for (let z = 7; z < 22; z += 1) half.push(z); half.push(24, 28, 34, 44, 60, 90, 140, 210); for (const z of half) { if (z) zs.unshift(-z); zs.push(z); }
      const pos = [], idx = [], W = xs.length; for (const z of zs) for (const x of xs) pos.push(x, 0, z); for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx);
      const m = new T.Mesh(geo, soilMat); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m;
    })();

    // Бок поезда рисунком: нижняя половина отражается в лужах, верхняя: только окна, их свет ложится на землю
    const sidePx = 1024 / 44, side = canvasTex(1024, 256, () => 0); U.side.value = side; side.generateMipmaps = true; side.minFilter = T.LinearMipmapLinearFilter;
    const COACH = ['coach_a', 'coach_c', 'coach_b'], PAINT = { coach_a: '#4a0d14', coach_b: '#1f2f2a', coach_c: '#3a2416' }; let sideKey = '';
    function drawSide(list) {
      const key = list.map(c => (c ? c.name + c.gone.join('') : '-')).join(); if (key === sideKey) return; sideKey = key;
      const x = side.image.getContext('2d'); x.clearRect(0, 0, 1024, 256); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 128); const box = (rel, y, w, h, c, base) => { x.fillStyle = c; x.fillRect((rel + 2 - w / 2) * sidePx, base - (y + h / 2) * 25.6, w * sidePx, h * 25.6); };
      box(4.2, 2, 7.6, 1.7, '#1b1210', 256); box(5.6, 2.4, 2.9, 2.6, '#2a120e', 256); box(1.6, 4, 0.7, 1.3, '#14100f', 256); box(4.4, 0.7, 8, 0.9, '#0c0908', 256); box(5.6, 2.9, 0.9, 0.7, '#ffb45a', 256); box(5.6, 2.9, 0.9, 0.7, '#a00', 128);
      list.forEach((c, i) => {
        if (!c) return; const at = -CAR_X[i]; box(at, 2, 7.1, 2.3, PAINT[c.name] || '#2c2430', 256); box(at, 3.3, 7.3, 0.35, '#1a1412', 256); box(at, 0.65, 6.6, 0.5, '#0c0908', 256);
        c.panes.forEach((p, k) => { if (c.gone[k]) return; box(at - p[0], p[1], p[2], p[3], '#6b3a14', 256); box(at - p[0], p[1], p[2], p[3], p[4] === 4 ? '#500' : p[4] === 2 ? '#a00' : '#f00', 128); });
      });
      side.needsUpdate = true;
    }

    // ---------- Трава: качается от ветра и от проходящего поезда ----------
    const blades = (n, tall, wide, tip, seed, root = '#141d1c', curl = 0) => {
      const pos = [], nor = [], col = [], idx = [], a = new T.Color(root), b = new T.Color(tip), c = new T.Color();
      for (let i = 0; i < n; i++) {
        const q = hash(seed + i * 3.1) * PI * 2, d = hash(seed + i * 7.7) * 0.34, h = tall * (0.55 + 0.6 * hash(seed + i * 1.9)), lean = 0.18 + hash(seed + i * 5.3) * 0.5, w = wide * (0.7 + 0.6 * hash(seed + i)), dx = cos(q), dz = sin(q), at = pos.length / 3;
        for (let j = 0; j <= 3; j++) { const k = j / 3, x = dx * (d + lean * h * k * k), z = dz * (d + lean * h * k * k), y = h * k * (1 - 0.22 * lean * k - curl * k * k), ww = w * (1 - k * 0.92); for (const s of [-1, 1]) { pos.push(x - dz * ww * s, y, z + dx * ww * s); nor.push(dx * 0.35, 0.9, dz * 0.35); c.copy(a).lerp(b, k * k * 0.9 + 0.1 * hash(i)); col.push(c.r, c.g, c.b); } }
        for (let j = 0; j < 3; j++) { const o = at + j * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      const geo = new T.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) geo.setAttribute(k, new T.Float32BufferAttribute(v, 3)); geo.setIndex(idx); return geo;
    };
    const cx = { value: 0 }, turf = [];
    // Каждый куст травы сам переносится вперёд в видеокарте: процессор ничего не пересчитывает
    function meadow(loc, geo, count, len, place, tint) {
      const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), im = new T.InstancedMesh(geo, mat, count), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
      for (let i = 0; i < count; i++) { const o = place(i); m.compose(new T.Vector3(o.x, -0.04, o.z), q.setFromEuler(e.set(0, R(6.28), 0)), new T.Vector3(o.s, o.s * R(0.8, 1.25), o.s)); im.setMatrixAt(i, m); im.setColorAt(i, new T.Color(tint[floor(R(tint.length))]).multiplyScalar(R(0.75, 1.25))); }
      mat.onBeforeCompile = s => { Object.assign(s.uniforms, { uCx: cx, uT: U.t, uNose: U.nose, uTown: U.town, uNoise: U.noise, uHole: F.hole });
        s.vertexShader = 'uniform vec2 uHole; uniform float uCx, uT, uNose, uTown; uniform sampler2D uNoise;\n' + HILL + s.vertexShader.replace('#include <project_vertex>', `vec4 at = instanceMatrix * vec4(transformed, 1.); float bx = instanceMatrix[3].x, home = bx + floor((uCx - bx) / ${len.toFixed(1)} + .5) * ${len.toFixed(1)}; at.x += home - bx; vec2 root = vec2(home, instanceMatrix[3].z);
          float up = position.y * position.y * 1.4, gust = texture2D(uNoise, vec2(root.x * .021 - uT * .11, root.y * .03)).r - .35, near = exp(-pow(abs(root.y) * .22, 2.)) * smoothstep(-3., 2., uNose - root.x) * smoothstep(52., 34., uNose - root.x);
          at.x += up * (gust * .55 + sin(uT * 3.1 + root.x * 1.7 + root.y) * .05 + near * .5 * (.6 + .4 * sin(uT * 19. + root.x * 3.))); at.z += up * (near * .35 * sign(root.y) + cos(uT * 2.3 + root.x) * .04); at.y += landAt(root); if (landAt(root) < -.2 || abs(root.x - uTown) < 33. && root.y < 0. && root.y > -31.) at.y -= 5.; if (home > uHole.x - .8 && home < uHole.y + .8) at.y -= 90.;
          vec4 mvPosition = viewMatrix * modelMatrix * at; gl_Position = projectionMatrix * mvPosition;`).replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP) || defined(USE_SHADOWMAP) || NUM_SPOT_LIGHT_COORDS > 0\nvec4 worldPosition = modelMatrix * at;\n#endif'); };
      im.frustumCulled = false; im.receiveShadow = true; im.visible = false; im.loc = loc; scene.add(im); turf.push(im); return im;
    }
    const sideZ = (near, far, front) => { const k = Math.pow(R(), 1.7); return R() < 0.55 ? -(near + k * (far - near)) : near + k * ((front || far) - near); };
    const open = (near, far, front, a, b) => () => ({ x: R(96), z: sideZ(near, far, front), s: R(a, b) }), bank = () => ({ x: R(96), z: (R() < 0.5 ? -1 : 1) * (4.75 + (R() < 0.5 ? -1 : 1) * R(0.55, 1.1)), s: R(0.7, 1.2) });
    meadow('forest', blades(11, 0.62, 0.035, '#6d8f7c', 3), 2300, 96, () => ({ x: R(96), z: sideZ(2.7, 26, 19), s: R(0.7, 1.35) }), ['#fff', '#cfe0c4', '#b8c8d8', '#d8cfae']);
    meadow('forest', blades(7, 1.25, 0.03, '#8d8a62', 40), 330, 96, bank, ['#fff', '#e8d8a8', '#b0b890']); // осока у канав
    meadow('snow', blades(5, 0.8, 0.02, '#b8ab8c', 51, '#5a5348'), 620, 96, open(2.8, 26, 19, 0.5, 1.2), ['#fff', '#d8d0c0', '#c8d4e4']); meadow('snow', blades(6, 1.3, 0.024, '#c4b48c', 66, '#54493a'), 220, 96, bank, ['#fff', '#e8dcc0']);
    meadow('burn', blades(7, 0.5, 0.03, '#4a2c1c', 71, '#0b0908'), 1300, 96, open(2.7, 26, 19, 0.6, 1.2), ['#fff', '#a89890', '#ffb890']); meadow('burn', blades(4, 1.0, 0.03, '#2a1c18', 77, '#080606'), 260, 96, bank, ['#fff', '#c0a8a0']);
    meadow('swamp', blades(12, 0.75, 0.04, '#86994a', 81, '#141c10'), 2200, 96, open(2.7, 26, 19, 0.7, 1.4), ['#fff', '#dce8a0', '#a8c890', '#e0c888']); meadow('swamp', blades(9, 1.7, 0.032, '#9a9a52', 88, '#1a2012'), 620, 96, () => ({ ...bank(), s: R(0.7, 1.3) }), ['#fff', '#e8d890', '#b8c080']);
    meadow('dead', blades(10, 0.6, 0.032, '#9c86b4', 91, '#1c1526', 0.35), 1500, 96, open(2.7, 26, 19, 0.7, 1.3), ['#fff', '#d8c0f0', '#c0b0c8']); meadow('dead', blades(6, 1.2, 0.03, '#b49ac8', 97, '#1e1628', 0.25), 260, 96, bank, ['#fff', '#e0c8e8']);

    // ---------- Обломки и кусты вдоль дороги ----------
        const junkMat = solidMat, litter = [];
    let LAND = 'forest'; const strew = (name, count, len, place, shadow = true) => { if (!Arts.has(name)) return null; const b = new Belt(Arts.still(name), count, len, place, shadow, LAND); for (const im of b.meshes) { im.castShadow = shadow; im.receiveShadow = true; } b.hide(true); b.small = true; belts.push(b); litter.push(b); return b; };
    const both = (a, b) => (R() < 0.5 ? -1 : 1) * R(a, b), far1 = () => R(0, 190);
    strew('g_fern', 190, 190, () => ({ x: far1(), y: -0.05, z: sideZ(5.9, 30, 19), s: R(0.7, 1.35), r: R(6.28), wild: 1 }));
    strew('g_bush', 54, 190, () => ({ x: far1(), y: -0.05, z: sideZ(6.6, 34, 24), s: R(0.7, 1.4), h: R(0.8, 1.15), r: R(6.28), wild: 1 }));
    strew('g_stump', 15, 190, () => ({ x: far1(), y: -0.03, z: sideZ(6.8, 26, 13), s: R(0.8, 1.25), r: R(6.28), wild: 1 }));
    strew('g_log', 15, 190, () => ({ x: far1(), y: -0.04, z: sideZ(7, 26, 14), s: R(0.8, 1.35), r: R(6.28), wild: 1 }));
    strew('g_sleepers', 9, 190, i => ({ x: i * 21 + R(8), y: 0, z: i % 3 ? -R(6.9, 7.6) : R(6.6, 7.2), s: R(0.85, 1), r: R(-0.25, 0.25), wild: 1 }));
    strew('g_rails', 11, 190, i => ({ x: i * 17 + R(6), y: 0, z: both(2.75, 3.05), s: R(0.8, 1), r: R(-0.08, 0.08), wild: 1 }));
    strew('g_junk', 24, 190, () => ({ x: far1(), y: -0.02, z: R() < 0.5 ? both(2.7, 3.3) : sideZ(6.4, 18, 11), s: R(0.6, 1.05), r: R(6.28), wild: 1 }));
    strew('g_axle', 8, 190, i => ({ x: i * 24 + R(9), y: -0.05, z: i % 2 ? -R(6.6, 9) : R(6.6, 9.5), s: R(0.9, 1.1), r: R(6.28), wild: 1 }));
    strew('g_km', 4, 200, i => ({ x: i * 50 + 22, y: 0, z: 2.75, s: 1, r: 0, wild: 1 }));
    strew('g_grave', 6, 190, i => ({ x: i * 31 + R(12), y: 0, z: i % 2 ? -R(7, 13) : R(7, 11), s: R(0.95, 1.1), r: R(6.28), wild: 1 }));
    strew('g_wreck', 2, 210, i => ({ x: i * 105 + 40, y: -0.15, z: i ? 11.5 : -9.6, s: 1, r: 0.32 + i * 2.6, wild: 1 }));
    // Остальные местности: своё у дороги и одно большое здание вдали
    const near = (a, b, c) => () => ({ x: far1(), y: -0.05, z: sideZ(a, b, c), s: R(0.75, 1.3), r: R(6.28), wild: 1 }), steady = (n, a, b, len = 200) => i => ({ x: i * (len / n) + R(len / n * 0.5), y: -0.05, z: (i % 2 ? -1 : 1) * R(a, b), s: R(0.9, 1.15), r: R(-0.6, 0.6) + (i % 2 ? 0 : PI), wild: 1 });
    const common = rail => { strew('g_junk', 14, 190, () => ({ x: far1(), y: -0.02, z: R() < 0.5 ? both(2.7, 3.3) : sideZ(6.4, 18, 11), s: R(0.6, 1.05), r: R(6.28), wild: 1 })); strew('g_rails', rail, 190, i => ({ x: i * 190 / rail + R(6), y: 0, z: both(2.75, 3.05), s: R(0.8, 1), r: R(-0.08, 0.08), wild: 1 })); strew('g_km', 4, 200, i => ({ x: i * 50 + 22, y: 0, z: 2.75, s: 1, r: 0, wild: 1 })); strew('g_axle', 5, 190, i => ({ x: i * 38 + R(9), y: -0.05, z: i % 2 ? -R(6.6, 9) : R(6.6, 9.5), s: R(0.9, 1.1), r: R(6.28), wild: 1 })); };
    LAND = 'snow'; common(8); strew('s_drift', 46, 190, near(5.9, 30, 22)); strew('s_fence', 9, 198, i => ({ x: i * 22 + R(6), y: -0.05, z: i % 3 ? -R(7.5, 11) : R(8, 11), s: R(0.9, 1.1), r: R(-0.2, 0.2), wild: 1 })); strew('s_cross', 4, 200, steady(4, 7, 11)); strew('s_sled', 5, 200, steady(5, 6.6, 9)); strew('s_deer', 5, 200, steady(5, 6.4, 9.5));
    LAND = 'burn'; common(12); strew('f_ash', 34, 190, near(6, 26, 20)); strew('f_beams', 24, 190, near(6.6, 28, 20)); strew('f_stove', 6, 204, i => ({ x: i * 34 + R(10), y: 0, z: i % 3 === 2 ? R(15, 19) : -R(9, 17), s: 1, r: R(-0.5, 0.5), wild: 1 })); strew('f_cart', 7, 200, steady(7, 6.8, 10)); strew('f_bones', 9, 200, steady(9, 6.4, 11)); strew('g_wreck', 2, 210, i => ({ x: i * 105 + 40, y: -0.15, z: i ? 12 : -9.8, s: 1, r: 0.32 + i * 2.6, wild: 1 }));
    LAND = 'swamp'; common(6); strew('w_reed', 96, 190, () => ({ x: far1(), y: -0.1, z: R() < 0.4 ? both(4.6, 5.6) : sideZ(6.2, 30, 20), s: R(0.6, 1.05), r: R(6.28), wild: 1 })); strew('g_fern', 70, 190, near(6, 28, 19)); strew('g_log', 14, 190, near(6.8, 24, 14)); strew('w_boat', 6, 204, steady(6, 6.8, 10, 204)); strew('w_dock', 7, 203, i => ({ x: i * 29 + R(8), y: -0.1, z: i % 2 ? -R(7.4, 10) : R(8, 10), s: 1, r: R(-0.5, 0.5), wild: 1 })); strew('w_cross', 4, 200, steady(4, 8, 11)); strew('w_totem', 8, 200, i => ({ x: i * 25 + R(6), y: 0, z: i % 2 ? -R(5.9, 7) : R(6, 7), s: 1, r: i % 2 ? 0 : PI, wild: 1 }));
    LAND = 'dead'; common(9); strew('d_thorn', 34, 190, near(6.4, 30, 20)); strew('g_grave', 16, 190, () => ({ x: far1(), y: 0, z: sideZ(6.6, 20, 14), s: R(0.95, 1.15), r: R(6.28), wild: 1 })); strew('g_bush', 34, 190, near(6.4, 30, 20)); strew('d_ribs', 4, 208, i => ({ x: i * 52 + R(14), y: 0, z: i % 2 ? R(12, 15) : -R(9.5, 13), s: R(0.95, 1.25), r: R(-0.5, 0.5), wild: 1 })); strew('d_skull', 4, 200, i => ({ x: i * 50 + R(12), y: 0, z: i % 2 ? -R(8.5, 13) : R(9.5, 12), s: R(0.8, 1.15), r: i % 2 ? R(-0.6, 0.6) : PI + R(-0.6, 0.6), wild: 1 })); strew('d_slab', 9, 198, steady(9, 7, 12)); strew('d_hand', 7, 203, steady(7, 7, 12));
    // Большое здание местности: стоит за деревьями раз в 240 метров, под ним лес расступается
    const HOUSE_AT = 150, HOUSE_LEN = 240, HOUSES = { forest: 'h_forest', snow: 'h_snow', burn: 'h_burn', swamp: 'h_swamp', dead: 'h_dead' };
    // Молодая поросль на открытой стороне: ниже поезда, обзор не закрывает
    if (window.Wild) for (const loc in Wild.young) for (const [i, t] of Wild.young[loc].entries()) { const b = new Belt(t, i ? 26 : 44, 190, () => ({ x: far1(), y: -0.04, z: 12.5 + Math.pow(R(), 1.4) * 23, s: R(0.55, 1.15), h: R(0.85, 1.2), r: R(6.28), wild: 1 }), true, loc); b.hide(true); belts.push(b); litter.push(b); }
    for (const loc in HOUSES) { LAND = loc; strew(HOUSES[loc], 1, HOUSE_LEN, () => ({ x: HOUSE_AT, y: -0.1, z: -29, s: 1.25, r: 0, wild: 1 })); }
    g.zone.wild = (x, z) => z < -20 && z > -38 && abs(x - HOUSE_AT - Math.round((x - HOUSE_AT) / HOUSE_LEN) * HOUSE_LEN) < 12.5 && z !== -29;
    LAND = undefined; strew('g_pole', 7, 210, i => ({ x: i * 30 + 15, y: 0, z: -6.7, s: 1, r: 0, wild: 1 }));
    // Провода между столбами: четыре нити с провисом
    { const pos = [], idx = [], nor = [], col = [], uv = [], K = 10; for (const [y, z] of [[7.33, 1.03], [7.33, -1.03], [6.62, 0.78], [6.62, -0.78]]) { const at = pos.length / 3; for (let j = 0; j <= K; j++) { const k = j / K, yy = y - 4 * 0.75 * k * (1 - k) * (1 + 0.2 * z); for (const [dy, dz] of [[0.034, 0], [-0.02, 0.03], [-0.02, -0.03]]) { pos.push(k * 30, yy + dy, z + dz); nor.push(0, 1, 0); col.push(1, 1, 1); uv.push(0, 0); } } for (let j = 0; j < K; j++) for (let s = 0; s < 3; s++) { const o = at + j * 3, a = o + s, b = o + (s + 1) % 3; idx.push(a, b, a + 3, b, b + 3, a + 3); } }
      const geo = new T.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(k, new T.Float32BufferAttribute(v, n)); geo.setIndex(idx);
      const b = new Belt({ solid: geo }, 7, 210, i => ({ x: i * 30 + 15, y: 0, z: -6.7, s: 1, r: 0, wild: 1 }), false); b.meshes[0].material = new T.MeshLambertMaterial({ color: '#14171d', emissive: '#05070b' }); b.meshes[0].receiveShadow = false; b.hide(true); belts.push(b); litter.push(b); }

    // ---------- Окна: за стеклом стена, лампа, люди и занавески, всё сдвигается, когда смотришь под углом ----------
    const folk = canvasTex(1024, 208, x => {
      const body = (cx, w, top, c = '#20140e') => { const q = x.createLinearGradient(0, top, 0, 208); q.addColorStop(0, '#5a3a24'); q.addColorStop(0.35, c); q.addColorStop(1, '#0c0705'); x.fillStyle = q; x.beginPath(); x.moveTo(cx - w, 208); x.bezierCurveTo(cx - w, top + 30, cx - w * 0.75, top + 8, cx - 11, top); x.lineTo(cx + 11, top); x.bezierCurveTo(cx + w * 0.75, top + 8, cx + w, top + 30, cx + w, 208); x.fill(); };
      const face = (cx, y, r, c = '#7a5234') => { const q = x.createRadialGradient(cx - r * 0.3, y - r * 0.6, 1, cx, y, r * 1.5); q.addColorStop(0, '#c08a5a'); q.addColorStop(0.5, c); q.addColorStop(1, '#20120b'); x.fillStyle = q; x.beginPath(); x.ellipse(cx, y, r * 0.8, r, 0, 0, 7); x.fill(); x.fillRect(cx - 7, y + r * 0.7, 14, 16); x.fillStyle = '#140b07'; for (const s of [-1, 1]) x.fillRect(cx + s * r * 0.34 - 3, y - 3, 6, 4); x.fillRect(cx - 5, y + r * 0.48, 10, 2); };
      const hat = (c, pts) => { x.fillStyle = c; x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.fill(); };
      const at = i => i * 128 + 64; let c;
      c = at(0); body(c, 46, 96); face(c, 66, 25); hat('#1a1016', [[c - 25, 50], [c - 30, 30], [c + 30, 30], [c + 25, 50], [c + 34, 56], [c - 6, 56]]); x.fillStyle = '#c99a45'; x.fillRect(c - 4, 36, 8, 6); // проводник
      c = at(1); body(c, 42, 100, '#2a1216'); x.fillStyle = '#6a2a22'; x.beginPath(); x.ellipse(c, 70, 30, 36, 0, 0, 7); x.fill(); hat('#4a1a18', [[c - 24, 88], [c, 118], [c + 24, 88]]); face(c, 72, 21); // платок
      c = at(2); body(c, 52, 98); face(c, 70, 25); x.fillStyle = '#241710'; x.beginPath(); x.ellipse(c, 92, 20, 20, 0, 0, 7); x.fill(); hat('#33241a', [[c - 32, 62], [c - 30, 26], [c + 30, 26], [c + 32, 62], [c + 22, 52], [c - 22, 52]]); // ушанка и борода
      c = at(3); body(c, 30, 140, '#1c1a20'); face(c, 116, 21); x.fillStyle = '#2a190f'; x.beginPath(); x.arc(c, 108, 23, PI, 0); x.fill(); // ребёнок
      c = at(4); x.strokeStyle = '#120c0a'; x.lineWidth = 7; x.beginPath(); x.moveTo(c + 40, 208); x.lineTo(c + 30, 14); x.stroke(); body(c, 48, 98, '#22231a'); face(c, 68, 24); hat('#2a2c20', [[c - 24, 52], [c - 14, 26], [c + 28, 34], [c + 24, 52]]); // солдат с винтовкой
      c = at(5); body(c, 38, 100, '#141a22'); x.fillStyle = '#1c100a'; x.beginPath(); x.ellipse(c, 58, 26, 27, 0, 0, 7); x.ellipse(c + 4, 28, 14, 12, 0, 0, 7); x.fill(); face(c, 70, 21); // узел волос
      c = at(6); body(c, 46, 98); face(c, 72, 24); x.fillStyle = '#16100e'; x.beginPath(); x.ellipse(c, 46, 25, 24, 0, PI, 0); x.fill(); x.fillRect(c - 38, 46, 76, 7); x.fillStyle = '#d8d0c0'; x.fillRect(c - 12, 86, 24, 4); // котелок и усы
      c = at(7); body(c, 46, 100, '#241c14'); x.fillStyle = '#5a4632'; x.beginPath(); x.ellipse(c, 66, 28, 34, 0, 0, 7); x.fill(); face(c, 68, 20); x.fillStyle = '#8a7358'; x.beginPath(); x.ellipse(c + 8, 160, 30, 20, -0.4, 0, 7); x.fill(); face(c + 28, 146, 11); // мать с младенцем
    }); folk.generateMipmaps = true; folk.minFilter = T.LinearMipmapLinearFilter;
    const paneMat = () => new T.ShaderMaterial({ uniforms: { t: U.t, look: U.look, noise: U.noise, folk: { value: folk }, power: { value: 1 }, hp: { value: 1 }, panic: { value: 0 }, seed: { value: 0 }, eye: { value: new T.Vector3() }, moon: U.moonCol },
      vertexShader: 'attribute vec4 box; attribute vec3 kind; varying vec3 vP; varying vec4 vB; varying vec3 vK; void main(){ vP = position; vB = box; vK = kind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t, look, power, hp, panic, seed; uniform vec3 eye, moon; uniform sampler2D folk, noise; varying vec3 vP; varying vec4 vB; varying vec3 vK;
        float h1(float n){ return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
        void main(){
          vec2 q = (vP.xy - vB.xy) / vB.zw; vec3 d = normalize(vP - eye); float inn = max(.16, -d.z * vK.y); vec2 par = d.xy / inn; float kind = vK.x;
          vec2 wall = vP.xy + par * 1.25, bulb = vP.xy + par * .7, man = vP.xy + par * .36; wall.y = max(wall.y, .9);
          float every = kind > 2.5 ? 2.9 : 2.2, sway = sin(t * 2.1 + seed) * .05 + sin(t * 9.) * panic * .12, ln = (floor(wall.x / every) + .5) * every;
          vec3 base = kind < 1.5 ? vec3(.62, .20, .11) : kind < 2.5 ? vec3(.40, .32, .16) : vec3(.46, .27, .13);
          float board = .72 + .28 * smoothstep(.02, .07, abs(fract(wall.x / .31) - .5)); board *= .8 + .4 * texture2D(noise, wall * vec2(.12, .9)).r; float wl = length((wall - vec2(ln + sway, 2.72)) * vec2(.85, 1.));
          vec3 col = base * board * (.42 + 2.6 / (1. + wl * wl * 3.2)); if (wall.y < 1.75) col *= .45; if (kind > 1.5 && kind < 2.5) { vec2 c = fract(wall / vec2(.36, .3)); col *= .35 + .8 * step(.1, c.x) * step(.12, c.y) * h1(floor(wall.x / .36) + floor(wall.y / .3) * 7. + seed); }
          float b2 = length((bulb - vec2((floor(bulb.x / every) + .5) * every + sway, 2.70)) * vec2(1., .72)); col += vec3(1., .62, .24) * (.10 / (.05 + b2 * b2 * 7.)) + vec3(1.9, 1.35, .7) * smoothstep(.115, .05, b2);
          float cell = kind > 2.5 ? .50 : .72, crowd = kind < 1.5 ? .5 : kind < 2.5 ? .34 : .86, id = floor(man.x / cell), hs = h1(id + seed * 3.7); // люди
          if (hs < crowd) { float bob = sin(t * (1.1 + hs) + id * 2.) * .018 + sin(t * 7.7 + id) * .008, duck = panic * (.30 + .12 * h1(id + 3.)); vec2 m = vec2(fract(man.x / cell + sin(t * .7 + id) * .03), (man.y - 1.78 - bob + duck) / .98); if (m.y > 0. && m.y < 1.) { vec4 f = texture2D(folk, vec2((floor(h1(id * 5.1 + seed) * 7.99) + clamp(m.x, .02, .98)) / 8., m.y)); col = mix(col, f.rgb * (.22 + .5 / (1. + wl * wl * 3.)), f.a); } }
          if (kind < 1.5) { float w = .30 + .16 * h1(vK.z * 91.) + sin(t * 1.3 + vK.z * 30.) * .02, e = abs(q.x + par.x * .06), fold = .55 + .45 * sin((q.x + q.y * .06) * 34.); float cur = smoothstep(1. - w - .05, 1. - w, e + .12 * q.y * q.y); col = mix(col, vec3(.80, .09, .07) * fold * (.5 + .5 * (1. - abs(q.y))), cur); col = mix(col, vec3(.72, .42, .12) * (.5 + .5 * fold), smoothstep(.80, .84, q.y)); }
          if (kind > 3.5) col *= .5;
          float grime = texture2D(noise, vP.xy * .7 + seed).r; col *= .62 + .5 * grime; col *= 1. - .45 * pow(max(abs(q.x), abs(q.y)), 7.);
          col *= power * 1.05;
          float broke = step(hp, vK.z * .86 + .06); // стекло разбито: рваные края, внутри темнее
          vec2 sh = vP.xy * 5.; float ang = atan(q.y, q.x), jag = .62 + .24 * h1(floor(ang * 2.6) + vK.z * 60.) + .10 * h1(floor(ang * 6.) + 9.); float hole = step(length(q), jag), crack = smoothstep(.04, .0, abs(fract(ang * 1.7 + vK.z * 5.) - .5) * length(q));
          vec3 refl = moon * .09 * smoothstep(.2, 1., q.y - q.x * .4 + .3) + moon * .05; float sheen = 1. - broke * hole; col = mix(col, col * .42, broke * hole); col += refl * sheen * (.55 + .9 * step(.5, broke)); col += moon * .30 * broke * (1. - hole) * crack;
          gl_FragColor = vec4(col * vec3(1.45, .98, .50), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a = 1. - look * .5 * clamp(power, 0., 1.) * (1. - .6 * broke * hole);
        }` });
    const paneGeo = panes => {
      const pos = [], box = [], kind = [], idx = []; panes.forEach(([x, y, w, h, k], n) => { for (const s of [1, -1]) { const a = pos.length / 3, hs = 0.03 + 0.97 * hash(n * 2.7 + (s > 0 ? 0 : 50) + x); for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + dx * w / 2, y + dy * h / 2, s * 1.335); box.push(x, y, w / 2, h / 2); kind.push(k, s, hs); } if (s > 0) idx.push(a, a + 1, a + 2, a, a + 2, a + 3); else idx.push(a, a + 2, a + 1, a, a + 3, a + 2); } });
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('box', new T.Float32BufferAttribute(box, 4)); q.setAttribute('kind', new T.Float32BufferAttribute(kind, 3)); q.setIndex(idx); return q;
    };
    const coachGlow = shine(glowMat.clone(), 0.7), coachDef = {}, defOf = n => coachDef[n] || (coachDef[n] = (() => { const d = Arts.still(n); d.window = paneGeo(d.panes); return d; })());
    function coach(name, seed) {
      const d = defOf(name), o = new T.Group(), body = new T.Mesh(d.solid, junkMat), glow = new T.Mesh(d.glow, coachGlow), win = new T.Mesh(d.window, paneMat()); body.castShadow = body.receiveShadow = true; win.material.uniforms.seed.value = seed; o.add(body, glow, win); o.name = name; o.win = win.material.uniforms; o.def = d; return o;
    }
    // Каждый обычный вагон получает свой вид и держит его, пока цел. Свет мигает, когда вагон ранен
    const eyeAt = new T.Vector3(), looks = new Map(); let known = [];
    const lookOf = (c, i) => { let o = looks.get(c); if (!o) looks.set(c, o = { name: COACH[i % COACH.length], seed: R(40), gone: [], dim: 1 }); return o; };
    function dress(dt) {
      const s = S(), t = g.clock(), lamp = trainGlow.color.r, list = [];
      wagons.forEach((w, i) => {
        const c = s.cars[i], plain = on && c && c.kind === 'plain', info = plain ? lookOf(c, i) : null; w.children[0].visible = w.children[1].visible = !plain;
        if (w.coach && (!plain || w.coach.of !== c)) { w.remove(w.coach); w.coach = null; }
        if (!on || !c) { U.lampK.value[i] = 0; if (on) list.push(null); return; }
        const k = c.hp / c.max; let power = lamp; if (k < 0.62) { const bad = 1 - k / 0.62, n = sin(t * 23 + i * 9) + sin(t * 37.3 + i) + sin(t * 5.1 + i * 4); if (n > 2.1 - bad * 2.3) power *= 0.16; power *= 1 - bad * 0.35; } if (c.hurt > 0.2) power *= 0.45 + 0.55 * abs(sin(t * 61)); if (c.loose) power *= sin(t * 40) > 0.3 ? 0.5 : 0.04;
        const l = info || lookOf(c, i); l.dim = lerp(l.dim, power, 1 - Math.exp(-dt * 30)); U.lampK.value[i] = l.dim;
        if (!plain) { list.push({ name: c.kind, panes: [[-2, 2.4, 1, 0.7, 1], [0, 2.4, 1, 0.7, 1], [2, 2.4, 1, 0.7, 1]], gone: [] }); return; }
        if (!w.coach) { w.coach = coach(info.name, info.seed); w.coach.of = c; w.add(w.coach); }
        const u = w.coach.win, d = w.coach.def; u.power.value = l.dim; u.hp.value = k; info.scare = max(0, (info.scare || 0) - dt * 0.5); if (c.hurt > 0.3) info.scare = min(1, info.scare + dt * 6); u.panic.value = info.scare; w.updateWorldMatrix(true, false); u.eye.value.copy(w.worldToLocal(eyeAt.copy(camera.position)));
        d.panes.forEach((p, n) => { const hs = 0.03 + 0.97 * hash(n * 2.7 + p[0]), broke = k <= hs * 0.86 + 0.06; if (broke && !info.gone[n] && dt) { // лопнуло окно со стороны камеры: осколки наружу
          const x = w.position.x + train.group.position.x + p[0], z = track(x); burst(x, p[1], z + 1.45, 9, { g: 13, color: '#a8c4dc', a: 0.16, b: 0.05, life: 0.8, vx: train.v * 0.7 }, 3); for (let j = 0; j < 7; j++) puff(x + R(-0.3, 0.3), p[1] + R(-0.2, 0.2), z + 1.4, { spark: true, color: '#cfe6ff', a: 0.12, b: 0.02, life: 0.5, vx: train.v * 0.7, vy: R(0, 2.5), vz: R(1, 4), g: 6 }); } info.gone[n] = broke; });
        if (info.name === 'coach_c' && !g.still() && R() < dt * 7) puff(w.position.x + train.x, 4.6, track(train.x) - 0.85, { a: 0.16, b: 0.95, life: 1.3, vx: train.v * 0.35, vy: R(1, 1.9), vz: -1.5, color: '#59606e' });
        list.push({ name: info.name, panes: d.panes, gone: info.gone });
      });
      if (!on) return; U.cars.value = s.cars.length; drawSide(list);
      // Оторванный вагон улетает в том же виде
      for (const w of cars.wrecks) if (!w.dressed) { w.dressed = true; const lost = known.find(c => !s.cars.includes(c) && looks.has(c)); if (lost && w.kind === 'plain') { const l = looks.get(lost), o = coach(l.name, l.seed), shell = w.o.children[0]; looks.delete(lost); o.win.hp.value = 0.12; o.win.power.value = 0.12; shell.children[0].visible = shell.children[1].visible = false; shell.add(o); } }
      known = s.cars.slice();
    }

    // ---------- Твари: лунный контур, распад, следы, пар, пыль ----------
    const rimMoon = { value: new T.Color('#9fc0ff') };
    const vivid = mat => wrap(mat, 'vivid', s => {
      Object.assign(s.uniforms, { uLook: U.look, uRot: U.noise, uRim: rimMoon }); s.vertexShader = 'varying vec3 vObj; varying float vRot;\n' + s.vertexShader.replace('mat3x4 bent = bend();', 'mat3x4 bent = bend(); vObj = position; vRot = pose.w;');
      s.fragmentShader = 'uniform float uLook; uniform sampler2D uRot; uniform vec3 uRim; varying vec3 vObj; varying float vRot;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `if (uLook > 0.) {
          vec3 nw = normalize((vec4(normal, 0.) * viewMatrix).xyz); float face = max(dot(normalize(vViewPosition), normal), 0.), edge = pow(1. - face, 2.1), lit = smoothstep(-.35, .75, dot(nw, normalize(vec3(-.45, .62, -.64))));
          outgoingLight += uRim * edge * (.10 + 1.25 * lit) * .85; float bot = smoothstep(.1, -.9, nw.y); outgoingLight *= 1. - .35 * bot;
          if (vRot > 0.) { float n = texture2D(uRot, vObj.xy * .55 + vObj.z * .41).r * .8 + texture2D(uRot, vObj.zy * 1.7).g * .2, left = n - vRot * 1.08; if (left < 0.) discard; outgoingLight = mix(outgoingLight * (1. - .75 * smoothstep(.35, .0, left)), vec3(3.4, .62, .05), smoothstep(.07, .012, left)); } }
        #include <opaque_fragment>`); });
    for (const f of Object.values(FOE)) if (f.live) { vivid(f.live.body.material); if (f.live.eyes) shine(f.live.eyes.material, 0.92); }
    // Следы лап: отпечатки остаются на земле и уходят назад
    const PRINTS = 300, pawTex = canvasTex(64, 64, x => { x.fillStyle = '#fff'; for (const [a, b, r, q] of [[26, 32, 12, 1.15], [46, 20, 5.5, 1.4], [51, 30, 5.5, 1.5], [50, 41, 5.5, 1.4], [42, 49, 5, 1.3]]) { x.beginPath(); x.ellipse(a, b, r * q, r, 0, 0, 7); x.fill(); } }), prints = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: pawTex, color: '#04060a', transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), PRINTS);
    prints.frustumCulled = false; prints.visible = false; prints.instanceMatrix.setUsage(T.DynamicDrawUsage); { const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < PRINTS; i++) prints.setMatrixAt(i, z); } scene.add(prints); let printAt = 0;
    const m1 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler(), v1 = new T.Vector3(), s1 = new T.Vector3();
    const HEAD = { walker: [0.75, 1.25, 1], runner: [1.05, 0.95, 1], brute: [1.5, 1.9, 1.8], spitter: [0.8, 1.4, 1], bomber: [0.9, 1, 1], shaman: [0.7, 1.7, 1], boss: [3.2, 3.2, 3] }; // пасть: впереди, высота, размер облачка
    function trails(dt) {
      if (!dt || g.quality() > 1) return;
      for (const f of g.foes()) {
        if (f.hp <= 0 || f.ride || !HEAD[f.type]) continue; const vx = f.lx === undefined ? train.v : clamp((f.x - f.lx) / dt, -30, 40); f.lx = f.x; if (abs(f.x - train.x + 12) > 42) continue;
        const [fw, hy, big] = HEAD[f.type], s = f.big || (f.gold ? 1.7 : 1), dx = cos(f.rot), dz = -sin(f.rot), foot = floor(f.ph / PI), heavy = f.type === 'brute' || f.type === 'boss';
        if (foot !== f.foot && f.cling <= 0 && f.y < 0.3) { f.foot = foot; const sd = (foot % 2 ? 1 : -1) * 0.16 * big * s, px = f.x + dz * sd, pz = f.z - dx * sd, h = landAt(px, pz), sz = (heavy ? 0.85 : 0.42) * s;
          if (abs(pz) > 2.2) { if (h > -0.2) { prints.setMatrixAt(printAt++ % PRINTS, m1.compose(v1.set(px, h + 0.02, pz), q1.setFromEuler(e1.set(0, f.rot, 0)), s1.set(sz, 1, sz))); prints.instanceMatrix.needsUpdate = true; }
            const wet = h < -0.2, n = heavy ? 3 : 1; for (let i = 0; i < n; i++) puff(px - dx * 0.2 + R(-0.2, 0.2), 0.15, pz + R(-0.2, 0.2), { a: 0.1 * big, b: (wet ? 0.35 : 0.62) * big * s, life: R(0.4, 0.75), vx: vx * R(0.12, 0.3), vy: R(0.4, 1.1), color: wet ? '#7f93b4' : '#4d463f' }); if (heavy || wet) for (let i = 0; i < 3; i++) puff(px, 0.2, pz, { g: 12, color: wet ? '#8fb0d8' : '#3a2f27', a: wet ? 0.07 : 0.13, b: 0.03, life: 0.6, vx: vx * 0.4 + R(-1, 1), vy: R(2, 3.6), vz: R(-1.4, 1.4) }); } }
        if ((f.breath = (f.breath === undefined ? R(1.1) : f.breath) - dt) < 0) { f.breath = f.cling > 0 ? R(0.35, 0.6) : R(0.55, 1.05); for (let i = 0; i < 2; i++) puff(f.x + dx * fw * s, f.y + hy * s, f.z + dz * fw * s, { a: 0.07 * big, b: 0.42 * big * s, life: R(0.55, 0.85), vx: vx * R(0.78, 0.92) + dx * 0.8, vy: R(0.25, 0.6), vz: dz * 0.8, color: '#a9bcd8' }); }
      }
    }
    // Гибель: рядовая тварь тлеет и рассыпается угольками, бегун катится и бьётся на кости, громила валится набок
    const DIES = { walker: { life: 1.75, from: 0.32, to: 1.65 }, runner: { life: 0.95, from: 2, to: 3 }, brute: { life: 2.6, from: 1.25, to: 2.5 }, other: { life: 1.35, from: 0.4, to: 1.3 } };
    function fell(b) {
      if (!on || b.huge || !FOE[b.type].live) return; const d = DIES[b.type] || DIES.other; b.look = { d, kind: DIES[b.type] ? b.type : 'other', side: R() < 0.5 ? -1 : 1, bounce: 0 }; b.life = d.life;
      if (b.look.kind === 'walker') { b.vy = min(b.vy, 2.6); b.spin = 0; } if (b.look.kind === 'brute') { b.vy = 0; b.spin = 0; b.vx = train.v * 0.82; b.vz *= 0.35; } if (b.look.kind === 'runner') { b.spin = -R(11, 15); b.vx = train.v * R(0.72, 0.9); b.vy = R(2.6, 4); }
    }
    function fall(b, dt) {
      const l = b.look; if (!l) return false; const k = l.kind, slow = 1 - Math.exp(-(k === 'brute' ? 2.1 : 2.8) * dt); b.x += b.vx * dt; b.z += b.vz * dt;
      if (k === 'walker' || k === 'other') { // подкашивается, падает мордой вперёд, тлеет
        const down = smooth(0.05, 0.5, b.t); b.y += b.vy * dt; b.vy -= 17 * dt; const low = lerp(b.mid * b.s, b.floor, down); if (b.y < low) { b.y = low; b.vy = 0; if (down > 0.6) { b.vx = lerp(b.vx, 0, slow * 1.6); b.vz = lerp(b.vz, 0, slow); if (!b.landed) { b.landed = true; burst(b.x, 0.15, b.z, 4, { a: 0.2, b: 0.9, color: '#4d463f', vx: b.vx * 0.4 }, 1.6); } } } b.tilt = -1.42 * down; b.roll = l.side * 0.35 * down;
        if (b.t > l.d.from && R() < dt * 34) puff(b.x + R(-0.6, 0.6), b.y + R(-0.1, 0.5), b.z + R(-0.4, 0.4), { spark: true, color: R() < 0.5 ? '#ff6a1c' : '#ffb045', a: R(0.05, 0.12), b: 0.01, life: R(0.6, 1.3), vx: b.vx * 0.6 + R(-0.6, 0.6), vy: R(1, 3.2), vz: R(-0.7, 0.7) }); if (b.t > l.d.from && R() < dt * 9) puff(b.x, b.y + 0.3, b.z, { a: 0.15, b: 0.9, life: 1, vx: b.vx * 0.4, vy: R(0.8, 1.6), color: '#2b2a33' });
      } else if (k === 'runner') { // кубарем, на втором ударе разлетается костями
        b.vy -= 19 * dt; b.y += b.vy * dt; b.tilt += b.spin * dt; if (b.y < b.floor && b.vy < 0) { b.y = b.floor; l.bounce++; b.vy = -b.vy * 0.55 + 0.6; b.vx *= 0.8; burst(b.x, 0.15, b.z, 3, { a: 0.2, b: 0.8, color: '#4d463f', vx: b.vx * 0.4 }, 1.6); if (l.bounce === 2) shatter(b); }
        if (b.t > b.life - 0.06 && !b.gone) shatter(b);
      } else { // громила: колени, потом на бок всей тушей
        const f = smooth(0.12, 0.95, b.t), slam = f * f; b.roll = l.side * 1.42 * slam + sin(b.t * 16) * 0.05 * (1 - f); b.tilt = -0.18 * f; b.y = lerp(b.mid * b.s, b.floor * 1.25, slam); b.vx = lerp(b.vx, 0, b.landed ? slow * 1.8 : slow * 0.4); b.vz = lerp(b.vz, 0, slow);
        if (f === 1 && !b.landed) { b.landed = true; g.shake(0.42); play('ram'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; puff(b.x + cos(a), 0.2, b.z + sin(a), { a: 0.4, b: 2.1, life: R(0.8, 1.3), color: '#565049', vx: b.vx * 0.5 + cos(a) * R(3, 5), vy: R(0.3, 1.1), vz: sin(a) * R(3, 5) }); } burst(b.x, 0.3, b.z, 14, { g: 14, color: '#3a2f27', a: 0.26, b: 0.06, vx: b.vx * 0.6, vy: 5 }, 6); }
        if (b.t > l.d.from && R() < dt * 26) puff(b.x + R(-1.2, 1.2), b.y + R(0, 0.8), b.z + R(-0.8, 0.8), { a: 0.3, b: 1.6, life: 1.2, vx: b.vx * 0.4, vy: R(0.9, 2), color: '#1d1c25' }); if (b.t > l.d.from && R() < dt * 30) puff(b.x + R(-1.2, 1.2), b.y + R(0, 0.7), b.z + R(-0.8, 0.8), { spark: true, color: '#ff7a24', a: 0.13, b: 0.02, life: 1, vx: b.vx * 0.6, vy: R(1, 3) });
      }
      return true;
    }
    function shatter(b) { b.gone = true; b.t = b.life; burst(b.x, 0.5, b.z, 13, { g: 15, color: '#b9ad94', a: 0.27, b: 0.12, life: 0.95, vx: b.vx * 0.75, vy: R(3, 5) }, 4.5); burst(b.x, 0.5, b.z, 5, { g: 15, color: '#3a2622', a: 0.22, b: 0.06, life: 0.8, vx: b.vx * 0.7 }, 4); burst(b.x, 0.5, b.z, 5, { a: 0.4, b: 1.5, color: '#3c3940', vx: b.vx * 0.5 }, 2.4); burst(b.x, 0.6, b.z, 6, { spark: true, color: '#ff5a2a', a: 0.14, b: 0.02, vx: b.vx * 0.7 }, 3); play('snap'); }
    const zero = new T.Matrix4().makeScale(0, 0, 0), m2 = new T.Matrix4(), tone = new T.Color();
    function corpse(b, L, i) {
      const l = b.look; if (!l) return false; const c = b.t < 0.06 ? 7 : 1, [r, gg, bb] = b.tint, len = L.clips.run[1] / 20, k = clamp((b.t - l.d.from) / (l.d.to - l.d.from), 0, 1);
      m1.compose(v1.set(b.x, b.y, b.z), q1.setFromEuler(e1.set(b.roll, b.rot, b.tilt, 'YXZ')), s1.setScalar(b.s)).multiply(m2.makeTranslation(0, -b.mid, 0));
      L.set(i, m1, 'run', (b.ph + min(b.t, l.kind === 'brute' ? 0.9 : 0.45) * 16) / (PI * 2) * len, tone.setRGB(c * r, c * gg, c * bb), b.t > 0.35 ? zero : m1); L.pose.setW(i, k); return true;
    }

    // ---------- Кадр: сцена в свой холст, потом туман, тени в углах, ореолы и цвет ----------
    const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null), quadScene = new T.Scene(); quad.frustumCulled = false; quadScene.add(quad);
    const pass = (uniforms, fragmentShader, extra) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 uv1; void main(){ uv1 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, ...extra });
    const fine = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), soft = fine ? T.HalfFloatType : T.UnsignedByteType, target = (type = soft) => new T.WebGLRenderTarget(4, 4, { type, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter });
    const stage = new T.WebGLRenderTarget(4, 4, { samples: 4, type: T.UnsignedByteType, depthBuffer: true, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); const deep = stage.depthTexture; stage.isXRRenderTarget = true; stage.texture.colorSpace = T.SRGBColorSpace; stage.texture.internalFormat = 'RGBA8'; // цвета считаются так же, как для экрана: картинка игры внутри холста та же самая
    const air = target(), MIPS = 5, down = Array.from({ length: MIPS }, () => target()), up = Array.from({ length: MIPS - 1 }, () => target());
    const cam = { inv: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, px: { value: new T.Vector2() } };
    const WORLD = 'uniform sampler2D depth; uniform mat4 inv; vec3 world(vec2 u){ vec4 p = inv * vec4(u * 2. - 1., texture2D(depth, u).r * 2. - 1., 1.); return p.xyz / p.w; }\n';
const SOFT = `vec4 edge(sampler2D s, vec2 u, vec2 p) { // сглаживание краёв по готовой картинке: почти ничего не стоит
      vec4 m = texture2D(s, u); const vec3 L = vec3(.3, .59, .11); float a = dot(texture2D(s, u + vec2(-p.x, -p.y)).rgb, L), b = dot(texture2D(s, u + vec2(p.x, -p.y)).rgb, L), c = dot(texture2D(s, u + vec2(-p.x, p.y)).rgb, L), d = dot(texture2D(s, u + p).rgb, L), e = dot(m.rgb, L), lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
      if (hi - lo < max(.018, hi * .10)) return m; vec2 v = vec2((c + d) - (a + b), (a + c) - (b + d)); v = clamp(v / (min(abs(v.x), abs(v.y)) + max((a + b + c + d) * .03125, .0078)), -8., 8.) * p;
      vec3 q = .5 * (texture2D(s, u - v / 6.).rgb + texture2D(s, u + v / 6.).rgb), r = q * .5 + .25 * (texture2D(s, u - v * .5).rgb + texture2D(s, u + v * .5).rgb); float l = dot(r, L); return vec4(l < lo || l > hi ? q : r, m.a); }\n`;
    const airMat = pass({ depth: { value: stage.depthTexture }, inv: cam.inv, eye: cam.eye, px: cam.px, noise: U.noise, t: U.t, nose: U.nose, cars: U.cars, hole: Arts.U.hole, full: { value: 1 }, near: { value: 1 } }, WORLD + `uniform vec2 hole; uniform vec3 eye; uniform vec2 px; uniform float t, nose, cars, full, near; uniform sampler2D noise; varying vec2 uv1;
      void main(){ vec3 p = world(uv1), v = p - eye; float dist = length(v), rnd = texture2D(noise, gl_FragCoord.xy / 256.).b; float ao = 1.;
        if (full > .5 && dist < 90.) { // тени в углах: сколько соседей нависает над точкой
          vec3 a1 = world(uv1 + vec2(px.x, 0.)) - p, a2 = p - world(uv1 - vec2(px.x, 0.)), b1 = world(uv1 + vec2(0., px.y)) - p, b2 = p - world(uv1 - vec2(0., px.y)); vec3 n = normalize(cross(dot(a1, a1) < dot(a2, a2) ? a1 : a2, dot(b1, b1) < dot(b2, b2) ? b1 : b2)); if (dot(n, v) > 0.) n = -n;
          float sum = 0., r0 = clamp(.95 / dist * near, .004, .12); for (int i = 0; i < 11; i++) { float f = (float(i) + rnd) / 11., a = float(i) * 2.399 + rnd * 6.283; vec3 q = world(uv1 + vec2(cos(a), sin(a) * px.y / px.x) * r0 * (.12 + f * .88)) - p; float d2 = dot(q, q); sum += max(0., dot(q, n) - .035 - dist * .0012) / (d2 + .06) * step(d2, 5.); } ao = clamp(1. - sum * .23, 0., 1.); ao = mix(ao, 1., smoothstep(55., 90., dist)); }
        float fog = 0., lit = 0.; const float TOP = 3.4; vec3 q = p; if (dist > 140.) q = eye + v * (140. / dist); vec3 w = q - eye; // слои тумана у земли
        if (q.y < TOP) { float t0 = eye.y > TOP ? (eye.y - TOP) / max(.001, eye.y - q.y) : 0., len = length(w) * (1. - t0) / 7.; for (int i = 0; i < 7; i++) { vec3 s = eye + w * mix(t0, 1., (float(i) + rnd) / 7.); float y = max(s.y, 0.);
            float c = texture2D(noise, s.xz * vec2(.018, .034) + vec2(t * .008, y * .05)).r * .62 + texture2D(noise, s.xz * vec2(.061, .09) - vec2(t * .017, t * .006)).g * .38; float bank = smoothstep(4., 13., abs(s.z)) * .75 + .25; float den = smoothstep(.46, .84, c + .10 * bank) * exp(-y * .95) * bank * len; if (s.x > hole.x && s.x < hole.y) den *= s.y > 0. ? .30 : .05 + .16 * smoothstep(-13., -25., s.y); fog += den; // над ущельем туман редеет, у воды снова гуще
           
            float dx = max(max(s.x - nose, nose - 6.5 - cars * ${LEN.toFixed(1)} - s.x), 0.), dz = max(abs(s.z) - 1.3, 0.), dy = s.y - 2.2; lit += (den * 1.3 + exp(-y * .6) * len * .05) / (1. + dx * dx * .25 + dz * dz * .16 + dy * dy * .3); } }
        gl_FragColor = vec4(ao, 1. - exp(-fog * .62), 1. - exp(-lit * .16), dist); }`);
    const brightMat = pass({ src: { value: stage.texture }, px: { value: new T.Vector2() } }, 'uniform sampler2D src; uniform vec2 px; varying vec2 uv1; vec3 pick(vec2 u){ vec4 c = texture2D(src, u); float l = max(c.r, max(c.g, c.b)); return min(c.rgb * (1. - c.a) * 2.6 + c.rgb * smoothstep(.72, 1., l) * .55, vec3(4.)); } void main(){ gl_FragColor = vec4((pick(uv1 + px * vec2(.5, .5)) + pick(uv1 + px * vec2(-.5, .5)) + pick(uv1 + px * vec2(.5, -.5)) + pick(uv1 + px * vec2(-.5, -.5))) * .25, 1.); }');
    const downMat = pass({ src: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D src; uniform vec2 px; varying vec2 uv1; void main(){ vec3 c = texture2D(src, uv1).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(src, uv1 + px * vec2(i < 2 ? 1. : -1., i % 2 == 0 ? 1. : -1.)).rgb; gl_FragColor = vec4(c / 8., 1.); }');
    const upMat = pass({ src: { value: null }, add: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, 'uniform sampler2D src, add; uniform vec2 px; uniform float k; varying vec2 uv1; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(src, uv1 + px * vec2(x, y)).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * k + texture2D(add, uv1).rgb, 1.); }');
    // Цвет кадра у местности: shade, оттенок теней, light, оттенок света, sat, насыщенность, fog, цвет дымки
    const GRADE = { forest: { shade: '#0a1c2a', light: '#fff0d2', sat: 1.12, fog: '#5f7f98' }, snow: { shade: '#101f3a', light: '#f4faff', sat: 1.04, fog: '#8fa9c8' }, burn: { shade: '#26100c', light: '#ffe2bc', sat: 1.1, fog: '#7a5648' }, swamp: { shade: '#07201a', light: '#f2ffd6', sat: 1.08, fog: '#5d8a74' }, dead: { shade: '#1a0d2c', light: '#ffe6f0', sat: 1.1, fog: '#7a68a0' } };
    const lastMat = pass({ src: { value: stage.texture }, air: { value: air.texture }, glow: { value: up[0].texture }, px: cam.px, noise: U.noise, t: U.t, shade: { value: new T.Color() }, light: { value: new T.Color() }, mist: { value: new T.Color() }, sat: { value: 1 }, haze: { value: 1 }, day: { value: 0 }, soft: { value: 0 } }, SOFT + `uniform float soft; uniform sampler2D src, air, glow, noise; uniform vec2 px; uniform vec3 shade, light, mist; uniform float t, sat, haze, day; varying vec2 uv1;
      void main(){ vec4 s = soft > .5 ? edge(src, uv1, px * .5) : texture2D(src, uv1); vec3 c = s.rgb; float bright = 1. - s.a;
        if (haze > 0.) { vec4 m = texture2D(air, uv1), sum = vec4(0.); float ws = 0.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec4 a = texture2D(air, uv1 + (vec2(x, y) - .5) * px); float w = 1. / (.02 + abs(a.w - m.w) / (.3 + m.w * .03)); sum += a * w; ws += w; } sum /= ws;
          c *= mix(vec3(1.), mix(shade * .9 + .06, vec3(1.), sum.x), 1. - bright); c = mix(c, mist * (1. + day), sum.y * .70 * haze * (1. - bright * .7)); c += vec3(1., .54, .20) * sum.z * .52 * haze * (1. - c * .6); }
        vec3 b = texture2D(glow, uv1).rgb; b = b / (1. + b * .35); c = 1. - (1. - min(c, 1.)) * (1. - min(b * .55, .92));
        float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat); c = mix(c, c * light, smoothstep(.25, .8, l)); c += shade * pow(1. - min(l, 1.), 5.) * .20; c = mix(c, c * c * (3. - 2. * c), .16);
        vec2 v = uv1 - .5; c *= 1. - dot(v, v) * .26; float g = texture2D(noise, gl_FragCoord.xy / 256. + fract(vec2(t * 7.13, t * 3.77))).b - .5; c += g * (.018 + .02 * (1. - l));
        gl_FragColor = vec4(c, 1.); }`);
    // Низкая графика: только сглаживание и цвет местности
    const flatMat = pass({ src: { value: stage.texture }, px: cam.px, shade: lastMat.uniforms.shade, light: lastMat.uniforms.light, sat: lastMat.uniforms.sat }, SOFT + `uniform sampler2D src; uniform vec2 px; uniform vec3 shade, light; uniform float sat; varying vec2 uv1;
      void main(){ vec3 c = edge(src, uv1, px * .5).rgb; float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat); c = mix(c, c * light, smoothstep(.25, .8, l)); c += shade * pow(1. - min(l, 1.), 5.) * .20; c = mix(c, c * c * (3. - 2. * c), .16); vec2 v = uv1 - .5; gl_FragColor = vec4(c * (1. - dot(v, v) * .26), 1.); }`);
    const blit = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(quadScene, quadCam); };
    const size = new T.Vector2();
    function resize() {
      renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; if (!w || !h) return; const q = g.quality(), many = q ? 0 : 4; if (stage.samples !== many) { stage.dispose(); stage.samples = many; stage.depthTexture = q ? null : deep; } Arts.U.leaf.value = q ? 0.5 : 0.08; lastMat.uniforms.soft.value = q ? 1 : 0; stage.setSize(w, h); /* глубина нужна только туману высокой графики */ const hw = max(1, w >> 1), hh = max(1, h >> 1); air.setSize(hw, hh); cam.px.value.set(1 / hw, 1 / hh); airMat.uniforms.near.value = h / w > 1 ? 1.7 : 1; brightMat.uniforms.px.value.set(1 / w, 1 / h); down.forEach((r, i) => r.setSize(max(1, hw >> i), max(1, hh >> i))); up.forEach((r, i) => r.setSize(max(1, hw >> i), max(1, hh >> i)));
    }
    function render() {
      if (!on) return false; const q = g.quality();
      renderer.setRenderTarget(stage); renderer.render(scene, camera); if (q > 1) { blit(flatMat, null); return true; }
      if (!q) { cam.eye.value.copy(camera.position); cam.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); blit(airMat, air); }
      blit(brightMat, down[0]); for (let i = 1; i < MIPS; i++) { downMat.uniforms.src.value = down[i - 1].texture; downMat.uniforms.px.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); blit(downMat, down[i]); }
      for (let i = MIPS - 2; i >= 0; i--) { const from = i === MIPS - 2 ? down[MIPS - 1] : up[i + 1]; upMat.uniforms.src.value = from.texture; upMat.uniforms.add.value = down[i].texture; upMat.uniforms.px.value.set(1 / from.width, 1 / from.height); upMat.uniforms.k.value = 0.86; blit(upMat, up[i]); }
      blit(lastMat, null); return true;
    }

    // Видеокарта готовит все материалы заранее и параллельно: иначе первый кадр замирает на несколько секунд
    function prepare() {
      const q = g.quality(), jobs = []; for (const t of [Arts.atlas, ...Arts.pages]) jobs.push(t.ready.then(() => new Promise(ok => setTimeout(() => { renderer.initTexture(t); ok(); }, 0)))); // листы краски по одному
      renderer.setRenderTarget(stage); jobs.push(renderer.compileAsync(scene, camera));
      for (const [mat, to] of q > 1 ? [[flatMat, null]] : [...(q ? [] : [[airMat, air]]), [brightMat, down[0]], [downMat, down[1]], [upMat, up[0]], [lastMat, null]]) { quad.material = mat; renderer.setRenderTarget(to); jobs.push(renderer.compileAsync(quadScene, quadCam)); }
      renderer.setRenderTarget(null); return Promise.all(jobs);
    }
    // В городе и в депо на три лампы больше, и видеокарте нужны другие версии тех же материалов. Готовим их в фоне, пока игрок в меню
    function prepareLamps(lit) { const was = lit.visible; lit.visible = true; renderer.setRenderTarget(stage); const job = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); lit.visible = was; return job; }
    // Собрать материал мало: по-настоящему видеокарта разогревает его при первом рисовании. Пока игрок в меню, рисуем депо, а потом город вместе с поездом, по нескольку предметов за кадр, в уголок 4×4 того же буфера: у другого буфера были бы другие материалы
    const eye = new T.PerspectiveCamera(); eye.layers.set(5);
    function heat(place) {
      const list = [], lamps = [], known = new Set(); scene.traverse(o => { if (o.isLight) lamps.push(o); }); place.traverse(o => { if (o.isMesh || o.isSprite) list.push(o); });
      scene.traverseVisible(o => { if (!o.isMesh && !o.isSprite || list.includes(o)) return; for (const m of [].concat(o.material)) { const k = m.uuid + !!o.isInstancedMesh + o.receiveShadow; if (!known.has(k)) { known.add(k); if (!list.includes(o)) list.push(o); } } });
      return new Promise(done => { const turn = () => {
        const part = list.splice(0, 5); if (!part.length || !on || g.mode() !== 'menu') return done(); const was = place.visible, cull = part.map(o => o.frustumCulled), n = part.map(o => o.count), shown = [], auto = renderer.shadowMap.autoUpdate;
        place.visible = true; for (const o of [...part, ...lamps]) o.layers.enable(5); for (const o of part) { o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) { shown.push(q); q.visible = true; } }
        renderer.shadowMap.autoUpdate = false; stage.viewport.set(0, 0, 4, 4); stage.scissor.set(0, 0, 4, 4); stage.scissorTest = true; renderer.setRenderTarget(stage); renderer.render(scene, eye); stage.scissorTest = false; stage.viewport.set(0, 0, stage.width, stage.height); stage.scissor.set(0, 0, stage.width, stage.height); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto;
        for (const o of [...part, ...lamps]) o.layers.disable(5); part.forEach((o, i) => { o.frustumCulled = cull[i]; if (o.isInstancedMesh) o.count = n[i]; }); for (const q of shown) q.visible = false; place.visible = was; requestAnimationFrame(turn);
      }; requestAnimationFrame(turn); });
    }

    // ---------- Включение и каждый кадр ----------
    // mix: голая земля, мох, порог луж (меньше: больше воды), вода в канавах. cover: что лежит сверху на всех предметах, последнее число: сколько
    const ZONES = { forest: { id: 0, mix: [0.6, 0.55, 0, 1], moss: [0.55, 0.92, 0.5], cover: [0.05, 0.075, 0.03, 0.4], wet: 0.75 }, snow: { id: 1, mix: [0.18, 0, 0.04, 1], moss: [1, 1, 1], cover: [0.46, 0.55, 0.70, 1], wet: 0.25 }, burn: { id: 2, mix: [0.45, 0.6, 0.3, 0], moss: [0.3, 0.26, 0.25], cover: [0.07, 0.062, 0.06, 0.6], wet: 0.12 }, swamp: { id: 3, mix: [0.5, 0.85, -0.16, 1], moss: [0.5, 0.68, 0.38], cover: [0.046, 0.064, 0.03, 0.62], wet: 1 }, dead: { id: 4, mix: [0.5, 0.5, 0.05, 1], moss: [1.05, 0.72, 1.3], cover: [0.075, 0.055, 0.10, 0.35], wet: 0.6 } };
    // Свет местности не должен красить всё в один цвет: приглушаем оттенок, настроение остаётся в небе и дымке
    { const gray = new T.Color(), hush = { burn: [0.5, 0.45, 0.22], swamp: [0.42, 0.42, 0.25], dead: [0.5, 0.5, 0.3], snow: [0.12, 0.12, 0] }; for (const loc in hush) { const c = LOC[loc].c; [['moon', 0], ['hemi', 1], ['fog', 2], ['low', 2]].forEach(([k, i]) => { const l = c[k].r * 0.3 + c[k].g * 0.59 + c[k].b * 0.11; c[k].lerp(gray.setRGB(l * 0.98, l, l * 1.06), hush[loc][i]); }); } }
    const life = window.Life && window.Life({ T, scene, train, landAt, U, R, voice: g.voice, townX: g.townX, mode: g.mode, day: g.dawn });
    if (life && window.Lords) { const was = window.Lords.build; window.Lords.build = (...a) => { const rig = was(...a); if (rig && rig.fire) life.lava(rig.fire); return rig; }; }
    const railMat = rails[0].material, railWas = [railMat.color.clone(), railMat.emissive.clone()], oldGrass = belts.find(b => b.items.length === 420);
    function set(yes) {
      on = !!yes; U.look.value = on ? 1 : 0; if (!on) F.fine.value = F.post.value = 0; land.visible = on; ground.visible = !on; prints.visible = on; for (const m of turf) m.visible = on; for (const b of litter) b.hide(!on); if (oldGrass) oldGrass.hide(on);
      railMat.color.copy(on ? new T.Color('#8fa0b8') : railWas[0]); railMat.emissive.copy(on ? new T.Color('#1a2638') : railWas[1]); dress(0);
    }
    let grown = ''; function paint(dt) {
      if (window.Wild && grown !== S().loc) { grown = S().loc; window.Wild.ready(grown); }
      if (!on) return; const x = ground.position.x, C = scenery.skyMat.uniforms, G = GRADE[S().loc] || GRADE.forest; U.t.value = g.clock() % 600; U.nose.value = train.x; U.town.value = g.townX(); cx.value = x; land.position.x = x; U.top.value.copy(C.top.value); U.low.value.copy(C.low.value); U.moonCol.value.copy(moon.color); F.fine.value = g.quality() < 2 ? 1 : 0; F.post.value = 1; rimMoon.value.copy(moon.color).lerp(tone.set('#7fa8ff'), 0.45).multiplyScalar(0.95);
      const Z = ZONES[S().loc] || ZONES.forest; const inside = g.inside(); land.visible = prints.visible = !inside; ground.visible = inside; if (oldGrass) oldGrass.hide(true); for (const m of turf) { m.visible = m.loc === S().loc && !inside; m.count = floor(m.instanceMatrix.count * [1, 0.8, 0.45, 0.2][g.quality()]); } // в депо пол, а не поляна
      U.zone.value = Z.id; U.mix.value.set(...Z.mix); U.moss.value.set(...Z.moss); F.cover.value.set(...Z.cover); U.rain.value = g.rain(); F.wet.value = min(1, Z.wet + U.rain.value * 0.35); if (life) life.paint(dt);
      hemi.intensity *= 1.12; moon.intensity *= 1.22; for (const w of warm) w.intensity *= 1.25; beam.material.uniforms.k.value *= 0.9;
      const u = lastMat.uniforms; u.shade.value.setStyle(G.shade, T.LinearSRGBColorSpace); u.light.value.setStyle(G.light, T.LinearSRGBColorSpace); u.mist.value.setStyle(G.fog, T.LinearSRGBColorSpace); u.sat.value = G.sat; u.day.value = g.dawn(); u.haze.value = g.quality() ? 0 : 1;
      dress(dt); trails(dt);
    }
    return { get on() { return on; }, set, paint, render, prepare, prepareLamps, heat, resize, fell, fall, corpse, ready: Arts.ready, landAt, coach, stage, U, life };
  };
})();

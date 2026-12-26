// Краски: рисованные покрытия, общий свет и видимость во всех материалах.
(function () {
  'use strict';
  const T = window.THREE, MAXR = 10; let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- рисованные покрытия ----------
  function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  const shade = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
  const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
  // Плитка: фаска, блик, прожилки, у кухонной ромб в углах.
  const tiles = (S, n, pick, dots) => canvas(S, S, (g, w, h) => {
    const q = S / n, m = q * 0.022; g.fillStyle = '#4c5553'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = pick(i, j), t = 0.9 + rnd() * 0.16, x = i * q + m, y = j * q + m, L = q - 2 * m, k = g.createLinearGradient(x, y, x + L, y + L); k.addColorStop(0, shade(c, t * 1.1)); k.addColorStop(0.5, shade(c, t)); k.addColorStop(1, shade(c, t * 0.88)); g.fillStyle = k; g.beginPath(); g.roundRect(x, y, L, L, q * 0.04); g.fill();
      g.save(); g.clip(); for (let r = 0; r < 4; r++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '40,50,50'},${0.05 + rnd() * 0.08})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); const a = y + rnd() * L; g.moveTo(x, a); g.bezierCurveTo(x + L * 0.3, a + rnd() * 60 - 30, x + L * 0.6, a + rnd() * 60 - 30, x + L, a + rnd() * 80 - 40); g.stroke(); } g.restore();
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + q * 0.04, y, L - q * 0.08, q * 0.018); g.fillRect(x, y + q * 0.04, q * 0.018, L - q * 0.08); g.fillStyle = 'rgba(20,30,30,.24)'; g.fillRect(x + q * 0.04, y + L - q * 0.02, L - q * 0.08, q * 0.02); g.fillRect(x + L - q * 0.02, y + q * 0.04, q * 0.02, L - q * 0.08); }
    if (dots) for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const r = q * 0.13; g.fillStyle = '#4c5553'; for (const [e, c] of [[r, '#4c5553'], [r * 0.82, shade(0xc4643f, 0.95)]]) { g.fillStyle = c; g.beginPath(); g.moveTo(i * q, j * q - e); g.lineTo(i * q + e, j * q); g.lineTo(i * q, j * q + e); g.lineTo(i * q - e, j * q); g.fill(); } }
  });
  const TEX = {
    rug: () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const k = 176 + ((x / 4 + y / 4) % 2) * 34 + rnd() * 34 | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, y, 4, 3); } }),
    wood: () => canvas(1024, 1024, (g, w, h) => {
      const n = 8, H = h / n; for (let r = 0; r < n; r++) { const first = -rnd() * 300; let x = first; while (x < w) {
        const L = Math.min(300 + rnd() * 320, x + 620 > w + first ? 1e9 : 1e9), len = L > 1e8 ? 300 + rnd() * 320 : L, tone = 0.74 + rnd() * 0.36, y0 = r * H, q = g.createLinearGradient(0, y0, 0, y0 + H); q.addColorStop(0, shade(0xc58448, tone * 1.1)); q.addColorStop(0.12, shade(0xb9793f, tone)); q.addColorStop(0.88, shade(0xae7039, tone)); q.addColorStop(1, shade(0x8c5528, tone)); g.fillStyle = q; g.fillRect(x, y0, len, H);
        g.save(); g.beginPath(); g.rect(x, y0, len, H); g.clip(); for (let i = 0; i < 15; i++) { const y = y0 + rnd() * H, b = rnd() * 12 - 6; g.strokeStyle = `rgba(${rnd() < 0.7 ? '58,26,8' : '236,170,104'},${0.07 + rnd() * 0.15})`; g.lineWidth = 0.8 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + b, x + len * 0.65, y - b, x + len, y + b * 0.4); g.stroke(); }
        if (rnd() < 0.3) { const kx = x + len * (0.2 + rnd() * 0.6), ky = y0 + H * (0.3 + rnd() * 0.4); for (let i = 5; i > 0; i--) { g.strokeStyle = `rgba(56,24,8,${0.42 - i * 0.055})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(kx, ky, i * 5.5, i * 2.6, 0, 0, 7); g.stroke(); } } g.restore();
        g.fillStyle = 'rgba(34,14,4,.8)'; g.fillRect(x, y0, 3, H); g.fillStyle = 'rgba(255,210,150,.16)'; g.fillRect(x + 3, y0, 2, H); g.fillStyle = 'rgba(30,12,4,.55)'; for (const yy of [0.22, 0.78]) { g.beginPath(); g.arc(x + 13, y0 + H * yy, 2.6, 0, 7); g.fill(); } x += len; }
      g.fillStyle = 'rgba(34,14,4,.8)'; g.fillRect(0, r * H, w, 3); g.fillStyle = 'rgba(255,214,160,.14)'; g.fillRect(0, r * H + 3, w, 2); } }),
    tile: () => tiles(1024, 4, (i, j) => ((i + j) % 2 ? 0xd9cdb2 : 0x5a878b), true),
    bath: () => tiles(1024, 8, (i, j) => ((i % 4 === 0 && j % 4 === 0) || (i % 4 === 2 && j % 4 === 2) ? 0x2f7f9c : (i + j) % 2 ? 0xb9c9ca : 0x9fbec5), false),
    grass: () => canvas(512, 512, (g, w, h) => { g.fillStyle = '#3f7a45'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const r = 40 + rnd() * 70, x = rnd() * w, y = rnd() * h, k = g.createRadialGradient(x, y, 0, x, y, r), c = rnd() < 0.5 ? '90,150,70' : '30,80,55'; k.addColorStop(0, `rgba(${c},.28)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.setTransform(1, 0, 0, 1, 0, 0); } for (let i = 0; i < 5200; i++) { g.strokeStyle = rnd() < 0.5 ? 'rgba(120,180,90,.35)' : 'rgba(20,60,40,.35)'; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 4 - 2, y - 4 - rnd() * 6); g.stroke(); } }),
    stone: () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#6d6a66'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const x = i * 128 + (r % 2) * 64, y = r * 64; g.fillStyle = shade(0xb0a99c, 0.82 + rnd() * 0.3); g.beginPath(); g.roundRect(x + 4, y + 4, 120, 56, 10); g.fill(); } speck(g, w, h, 500, 0.05); }),
    drive: () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#7d7f84'; g.fillRect(0, 0, w, h); speck(g, w, h, 2600, 0.08); g.strokeStyle = 'rgba(40,42,48,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }),
    road: () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#3d4149'; g.fillRect(0, 0, w, h); speck(g, w, h, 4200, 0.07); }),
    roof: (tone = 0x8d4b52) => canvas(512, 512, (g, w, h) => { g.fillStyle = shade(tone, 0.28); g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = -1; i < 8; i++) { const x = i * 64 + (r % 2) * 32 + 2, y = r * 64, k = 0.7 + rnd() * 0.5, q = g.createLinearGradient(0, y, 0, y + 60); q.addColorStop(0, shade(tone, k * 0.7)); q.addColorStop(0.75, shade(tone, k)); q.addColorStop(1, shade(tone, k * 1.35)); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, 60, 60, [4, 4, 24, 24]); g.fill(); } speck(g, w, h, 900, 0.05); }),
    concrete: () => canvas(512, 512, (g, w, h) => { g.fillStyle = '#8b8d92'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const r = 30 + rnd() * 80, x = rnd() * w, y = rnd() * h, k = g.createRadialGradient(x, y, 0, x, y, r), c = rnd() < 0.5 ? '60,62,70' : '170,172,178'; k.addColorStop(0, `rgba(${c},.16)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); } speck(g, w, h, 2600, 0.07); g.strokeStyle = 'rgba(40,42,50,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(40,42,50,.3)'; g.lineWidth = 1.4; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += rnd() * 50 - 25, y += rnd() * 50 - 18); g.stroke(); } }),
    check: () => tiles(1024, 4, (i, j) => ((i + j) % 2 ? 0xe9e6df : 0x2c3038), false),
    marble: () => tiles(1024, 2, (i, j) => ((i + j) % 2 ? 0xe9e4d8 : 0xdcd5c6), true),
    deck: () => canvas(512, 512, (g, w, h) => { const n = 8, H = h / n; for (let r = 0; r < n; r++) { const k = 0.8 + rnd() * 0.32, y = r * H; g.fillStyle = shade(0xa8794c, k); g.fillRect(0, y, w, H); for (let i = 0; i < 12; i++) { g.strokeStyle = `rgba(60,34,16,${0.08 + rnd() * 0.16})`; g.lineWidth = 1 + rnd() * 1.6; const a = y + rnd() * H; g.beginPath(); g.moveTo(0, a); g.bezierCurveTo(w * 0.3, a + 5, w * 0.7, a - 5, w, a); g.stroke(); } g.fillStyle = 'rgba(16,10,6,.9)'; g.fillRect(0, y, w, 6); g.fillStyle = 'rgba(255,220,170,.18)'; g.fillRect(0, y + 6, w, 3); g.fillStyle = 'rgba(40,40,46,.8)'; for (const x of [18, w / 2 + 18]) for (const e of [0.3, 0.75]) { g.beginPath(); g.arc(x, y + H * e, 3.4, 0, 7); g.fill(); } } }),
  };

  // ---------- общая добавка к материалам ----------
  const U = {
    uSize: { value: new T.Vector2(34, 28) }, uVis: { value: null }, uLamp: { value: null }, uBox: { value: new T.Vector4() }, uReveal: { value: 0 }, uIn: { value: 0 }, uMe: { value: new T.Vector3() }, uTime: { value: 0 },
    uNoise: { value: new T.Vector4(0, 0, 1, 0) }, uNoiseOn: { value: 1 }, uRings: { value: Array.from({ length: MAXR }, () => new T.Vector4()) }, uRingC: { value: Array.from({ length: MAXR }, () => new T.Vector3()) },
    uAO: { value: null }, uBlob: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, uLP: { value: Array.from({ length: 7 }, () => new T.Vector4()) }, uGloss: { value: 1 },
    uPolice: { value: new T.Vector3() }, uLid: { value: 0 },
    uOff: { value: new T.Vector3() }, uReg: { value: new T.Vector4(0, 34, 1.7, 0) }, uGone: { value: 0 }, uEye: { value: 0.9 }, // этаж: сдвиг его участка на общей сетке, границы участка, растворён ли он; высота глаз
  };
  const VERT = `uniform vec3 uOff; varying vec3 vW; varying vec3 vWN; varying vec3 vExt; attribute vec3 ext;`;
  const VERT2 = `
    vec4 wp4 = vec4(transformed, 1.); vec3 wn3 = objectNormal;
    #ifdef USE_INSTANCING
      wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
    #endif
    vW = (modelMatrix * wp4).xyz + uOff; vWN = normalize(mat3(modelMatrix) * wn3); vExt = ext;`;
  const FRAG = `varying vec3 vW; varying vec3 vWN; varying vec3 vExt;
    uniform vec2 uSize; uniform sampler2D uVis, uLamp, uAO; uniform vec4 uBlob[6], uLP[7]; uniform float uGloss; uniform vec4 uBox, uNoise, uReg; uniform vec3 uOff; uniform float uGone, uEye, uReveal, uIn, uTime, uNoiseOn, uLid; uniform vec3 uMe, uPolice; uniform vec4 uRings[${MAXR}]; uniform vec3 uRingC[${MAXR}];
    #ifdef CHAR
      uniform float uFade; uniform vec3 uFlash;
    #endif
    #ifdef HOT
      uniform float uHot;
    #endif
    #ifdef STAIR
      uniform vec4 uStair;
    #endif
    float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float lum(vec3 c) { return max(c.r, max(c.g, c.b)); }
    float edgeGlow = 0.;
    float melt(vec2 p, vec2 c, float t) { float k = min(1., distance(p, c) / 24.) * .9 + vn(p * 1.1) * .07 + vn(p * 4.) * .03 - t * 1.1 + .05; if (k < 0.) discard; return smoothstep(.035, .0, k) * step(.001, t) * .35; }`;
  const HEAD = `
    #if defined(WALL) || defined(CUT) || defined(PANEL)
      float raise = vExt.z < 0. ? 0. : smoothstep(.05, .8, uMe.z - vExt.z) * uIn;
      #ifdef CUT
        if (vW.y > mix(3.2, mix(.6, 2.02, raise), uReveal)) discard;
      #else
        if (vW.y > mix(3.2, mix(1.12, 2.02, raise), uReveal)) discard;
      #endif
    #endif
    #ifdef ROOF
      edgeGlow = melt(vW.xz, uMe.xz, max(uReveal, uGone));
    #else
      if (uGone > .001) edgeGlow = melt(vW.xz, uMe.xz, uGone);
    #endif
    #ifdef STAIR
      if (vW.y > mix(3.4, .8, uStair.w)) discard;
    #endif
    #ifdef LID
      { float k = vn(vW.xy * 3.) * .8 + .1; if (k < uLid * 1.1 - .05) discard; edgeGlow = smoothstep(.06, .0, k - uLid * 1.1 + .05) * step(.001, uLid) * .3; }
    #endif
    #ifdef LEAF
      { vec3 P = cameraPosition + (vW - cameraPosition) * ((cameraPosition.y - uEye) / max(.5, cameraPosition.y - vW.y)); vec2 q = step(uBox.xy - .3, P.xz) * step(P.xz, uBox.zw + .3);
        float gone = max(smoothstep(2.3, 1.3, distance(P.xz, uMe.xz)) * step(uMe.z, vW.z), q.x * q.y * uIn * uReveal) * smoothstep(.5, 1., vW.y) * .9; if (gone > .02 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) < gone) discard; }
    #endif
    #ifdef CHAR
      if (uFade < .995 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) > uFade) discard;
    #endif`;
  const TAIL = `
    vec3 N = normalize(vWN); vec2 nP = vW.xz + N.xz * .26;
    #ifdef STAIR
      vec2 upP = vec2(nP.x + uStair.z, min(nP.y, uStair.y)) / uSize; nP.y = max(nP.y, uStair.x); float upK = smoothstep(.9, 2.3, vW.y);
    #endif
    vec2 luv = nP / uSize; vec2 edge = vec2(smoothstep(uReg.x, uReg.x + uReg.z, nP.x) * smoothstep(uReg.y, uReg.y - uReg.z, nP.x), smoothstep(0., .05, luv.y) * smoothstep(0., .05, 1. - luv.y));
    vec3 lampC = texture2D(uLamp, luv).rgb * edge.x * edge.y;
    float inBox = smoothstep(.4, .6, texture2D(uLamp, luv).a) * step(uReg.x, nP.x) * step(nP.x, uReg.y);
    float seen = mix(1., texture2D(uVis, luv).r, inBox * uReveal);
    #ifdef STAIR
      lampC = mix(lampC, texture2D(uLamp, upP).rgb, upK); inBox = 1.; seen = mix(1., max(texture2D(uVis, luv).r, texture2D(uVis, upP).r), uReveal);
    #endif
    vec3 alb = diffuseColor.rgb;
    #ifdef WALL
      { float along = abs(N.x) > .5 ? vW.z : vW.x; float side = step(abs(N.y), .5);
        if (vExt.y > .5 && vExt.y < 1.5) alb *= 1. + side * (.09 * sign(sin(along * 15.7)) * step(1.0, vW.y) - .22 * step(vW.y, .98) + .3 * smoothstep(.03, .0, abs(vW.y - 1.)));
        else if (vExt.y > 1.5 && vExt.y < 2.5) alb *= 1. - side * .35 * smoothstep(.035, .0, abs(fract(vW.y / .22) - .06) * .22) ;
        else if (vExt.y > 8.5) { // простые обои над панелью: 9 ромбики с точкой, 10 полосы, 11 гладкая краска над плиткой
          float sh = clamp(texture2D(uAO, nP / uSize).r / .72, 0., 1.), p = 0.; vec2 q;
          if (vExt.y < 9.5) { q = vec2(along / .3, vW.y / .3); vec2 c = abs(fract(q) - .5); float d = c.x + c.y, e = length(fract(q + .5) - .5); p = .16 * (smoothstep(.02, .012, abs(d - .5)) + smoothstep(.09, .075, e) - .55 * smoothstep(.05, .04, e)) + .1 * smoothstep(.07, .055, length(c)); }
          else if (vExt.y < 10.5) { float f = fract(along / .24); p = .09 * step(.5, f) - .045 + .1 * smoothstep(.016, .008, abs(abs(f - .75) - .17)) + .13 * smoothstep(.03, .018, length(vec2((f - .25) * .24, (fract(vW.y / .12) - .5) * .12))); }
          else p = .05 * (vn(vec2(along, vW.y) * 3.) - .5) + .03 * (vn(vec2(along, vW.y) * 40.) - .5);
          alb *= 1. + side * (p + .025 * (vn(vec2(along * 110., vW.y * 6.)) - .5)); alb *= mix(1., mix(sh, 1., smoothstep(.2, 2.2, vW.y) * .7), side); alb *= 1. - side * .28 * smoothstep(.09, .0, vW.y - .88); }
        else if (vExt.y > 7.5) { // шёлковые обои: полосы с узором, тень от соседних стен и мебели
          vec2 q = vec2(along / .34, vW.y / .34); float st = step(.5, fract(q.x)), sil = .03 * (vn(vec2(along * 130., vW.y * 5.)) - .5); vec2 c = vec2(abs(fract(q.x * 2.) - .5) * .17, abs(fract(q.y + .5 * step(1., mod(q.x, 2.))) - .5) * .34);
          float d = c.x * 1.5 + c.y, m = smoothstep(.062, .056, d) - smoothstep(.040, .034, d) + smoothstep(.022, .016, d) + smoothstep(.016, .011, length(c - vec2(0., .088))) + smoothstep(.012, .008, length(c - vec2(.026, .064)));
          alb *= 1. + side * (sil + .07 * st - .035 + .26 * m * st + .10 * smoothstep(.006, .003, abs(abs(fract(q.x * 2.) - .5) * .17 - .076)));
          float sh = clamp(texture2D(uAO, nP / uSize).r / .72, 0., 1.); alb *= mix(1., mix(sh, 1., smoothstep(.2, 2.2, vW.y) * .7), side); alb *= 1. - side * .28 * smoothstep(.09, .0, vW.y - .88); }
        else if (vExt.y > 6.5) { vec2 q = abs(fract(vec2(along, vW.y) / .4) - .5); float m = max(q.x, q.y), a = step(q.y, q.x); vec2 f = fract(vec2(along, vW.y) / .4) - .5; float up2 = step(.5, fract(floor(along / .4) * .5 + floor(vW.y / .4) * .5)); float t = fract((up2 > .5 ? f.x : f.y) * 5.); alb *= 1. - side * (.42 * smoothstep(.18, .5, abs(t - .5)) + .35 * smoothstep(.46, .5, m) + 0. * a); }
        else if (vExt.y > 5.5) { float c = fract(along / .42), g2 = smoothstep(.09, .06, abs(c - .5)); alb *= 1. + side * (.16 * g2 - .34 * smoothstep(.03, .0, abs(abs(c - .5) - .1)) + .05 * (vn(vec2(along * 18., vW.y * 1.3)) - .5)); }
        else if (vExt.y > 4.5) { float row = floor(vW.y / .13), sh = .5 * step(.5, fract(row * .5)); vec2 q = vec2(along / .36 + sh, vW.y / .13), f = fract(q); float mo = max(step(f.x, .045), step(f.y, .12)), v = h21(floor(q) + 3.7); alb = mix(alb, mix(alb * (.78 + .4 * v), vec3(.62, .58, .53), mo), side); }
        else if (vExt.y > 3.5) { float up = step(1., vW.y); vec2 q = vec2(along / .34, vW.y / .4), c = abs(fract(q + vec2(0., .5 * step(.5, fract(q.x * .5)))) - .5); float d = c.x + c.y * 1.1; alb *= 1. + side * up * (.2 * smoothstep(.2, .15, d) - .1 * smoothstep(.05, .0, abs(d - .3)) + .05 * sign(sin(along * 9.24))); vec2 b = abs(fract(vec2(along / .62, .5)) - .5); alb *= 1. + side * (1. - up) * (-.16 - .3 * smoothstep(.03, .0, abs(max(b.x, abs(vW.y - .52) * .9) - .4)) ) + side * .4 * smoothstep(.035, .0, abs(vW.y - 1.)); }
        else if (vExt.y > 2.5) { vec2 q = fract(vec2(along, vW.y) / .2); alb *= 1. - side * .3 * step(vW.y, 1.42) * max(step(q.x, .07), step(q.y, .07)) + side * .12 * step(1.42, vW.y); } }
    #endif
    #ifdef PANEL
      { float sh = clamp(texture2D(uAO, nP / uSize).r / .72, 0., 1.); alb *= mix(sh, 1., smoothstep(0., 1.6, vW.y) * .6); }
    #endif
    #ifdef FLOOR
      alb *= mix(1., texture2D(uAO, vW.xz / uSize).r, edge.x * edge.y); for (int i = 0; i < 6; i++) alb *= 1. - uBlob[i].w * smoothstep(uBlob[i].z, uBlob[i].z * .15, distance(vW.xz, uBlob[i].xy));
    #endif
    vec3 base = outgoingLight; float wrap = .62 + .38 * max(N.y, 0.);
    #ifdef WALL
      base *= alb / max(diffuseColor.rgb, vec3(.03)); // узор стены виден и в лунном свете, а не только под лампой
    #endif
    #if !defined(FLOOR) && !defined(WALL) && !defined(ROOF)
      { vec2 s = .34 / uSize, gr = vec2(lum(texture2D(uLamp, luv + vec2(s.x, 0.)).rgb) - lum(texture2D(uLamp, luv - vec2(s.x, 0.)).rgb), lum(texture2D(uLamp, luv + vec2(0., s.y)).rgb) - lum(texture2D(uLamp, luv - vec2(0., s.y)).rgb));
        vec3 Ld = normalize(vec3(gr.x, length(gr) * .75 + .03, gr.y)); wrap = mix(.36, 1.22, smoothstep(-.55, 1., dot(N, Ld)));
        
        #ifndef RICH
          alb *= mix(1., .62 + .38 * smoothstep(0., .5, vW.y), inBox);
        #endif
      }
    #endif
    base += reflectedLight.directDiffuse * inBox * uReveal * vec3(.1, .22, .6);
    base += alb * lampC * wrap * .86;
    base += alb * inBox * uReveal * (vec3(.12, .15, .27) * (.75 + .25 * N.y) + vec3(.2, .17, .2) * smoothstep(3.6, .2, distance(vW.xz, uMe.xz)));
    base += alb * (uPolice.x * vec3(1.6, .1, .12) * smoothstep(-.6, 1., N.x + N.y * .5) + uPolice.y * vec3(.1, .25, 1.9) * smoothstep(-.6, 1., -N.x + N.y * .5)) * (1. - inBox * .8);
    base += diffuseColor.rgb * vExt.x * 2.2;
    #ifdef RICH
      { // блики по виду материала: 1 дерево, 2 ткань, 3 металл, 4 лак и пластик, 5 лист, 6 бархат, 7 бумага
        float k = floor(vExt.y + .5); vec3 V = normalize(cameraPosition + uOff - vW), R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.), fr = pow(1. - nv, 3.);
        vec2 g = k == 1. ? vec2(22., .3) : k == 3. ? vec2(46., 1.7) : k == 4. ? vec2(90., 1.3) : k == 5. ? vec2(14., .3) : k == 7. ? vec2(12., .1) : vec2(8., .04); float sh = k == 6. ? .75 : k == 2. ? .35 : 0., s = 0.;
        if (uGloss > 0.) for (int i = 0; i < 7; i++) if (uLP[i].w > 0.) { vec3 l = uLP[i].xyz - vW; s += uLP[i].w * pow(max(dot(N, normalize(normalize(l) + V)), 0.), g.x) * smoothstep(7., 1., length(l)); }
        vec3 tone = k == 3. ? alb * 1.8 : vec3(1.); base += lampC * tone * s * g.y + lampC * alb * fr * sh * 1.6;
        base += tone * (k == 3. || k == 4. ? 1. : k == 1. ? .35 : 0.) * vec3(.10, .15, .3) * smoothstep(.1, .95, R.y) * (.25 + fr) * (.4 + .6 * inBox * uReveal); }
    #endif
    #ifdef CHAR
      { float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.4); base += rim * (vec3(.2, .27, .5) + lampC * .28) * (.45 + .55 * alb); base = base * .74 + uFlash; seen = 1.; }
    #endif
    vec3 ink = alb * vec3(.05, .07, .135) + vec3(.004, .007, .018) + alb * lampC * .2;
    outgoingLight = mix(ink, base, seen);
    #ifdef HOT
      outgoingLight += diffuseColor.rgb * uHot + pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.) * vec3(1., .78, .3) * (uHot * 1.6 + .16) * mix(.35, 1., seen);
    #endif
    #if defined(WALL) || defined(SOLID)
      if (!gl_FrontFacing) { // срез стены или колонны светлый, если видно хоть одну из комнат рядом: так все стены одного тона
        seen = 0.; for (int i = 0; i < 4; i++) { vec2 q = (vW.xz + (i < 2 ? vec2(i == 0 ? .26 : -.26, 0.) : vec2(0., i == 2 ? .26 : -.26))) / uSize; seen = max(seen, mix(1., texture2D(uVis, q).r, smoothstep(.4, .6, texture2D(uLamp, q).a) * uReveal)); }
        outgoingLight = CAP * (.8 + .2 * uReveal); }
    #endif
    #ifdef FLOOR
      if (uGloss > 0. && vExt.y < .5) { vec3 Rv = reflect(normalize(vW - uOff - cameraPosition), vec3(0., 1., 0.)); float sp = 0.; for (int i = 0; i < 7; i++) if (uLP[i].w > 0.) { float k = max(dot(Rv, normalize(uLP[i].xyz - vW)), 0.); sp += uLP[i].w * (pow(k, 26.) * .3 + pow(k, 180.) * .8); }
        outgoingLight += lampC * sp * (.35 + 1.5 * alb.g) * inBox * seen * uGloss; }
    #endif
    #if defined(FLOOR) || defined(RING)
      { vec2 d2 = vW.xz - uNoise.xy; float d = length(d2), r = uNoise.z, w = .045 + .012 * r; vec3 col = mix(vec3(.25, 1.05, .9), vec3(1.7, .22, .12), uNoise.w);
        float line = smoothstep(w, w * .25, abs(d - r)), rip = fract(uTime * .8), inner = step(d, r) * (.09 / (1. + r * .55) + .16 * pow(d / max(r, .1), 5.) + .16 * smoothstep(.16, .0, abs(d - r * rip)) * (1. - rip));
        outgoingLight += col * (line * .95 + inner) * uNoiseOn;
        for (int i = 0; i < ${MAXR}; i++) { float a = uRings[i].w; if (a > .003) { float q = distance(vW.xz, uRings[i].xy), R = uRings[i].z; outgoingLight += uRingC[i] * a * (smoothstep(.075, .02, abs(q - R)) + .12 * step(q, R)); } } }
    #endif
    outgoingLight += vec3(.35, .8, 1.6) * edgeGlow * 1.6;
    #include <opaque_fragment>`;
  const keys = {};
  function lit(def = {}, o = {}) {
    const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)); m.defines = Object.assign({}, m.defines); if (def.WALL) m.defines.CAP = window.Rich.on ? 'mix(vec3(.035, .045, .085), vec3(.115, .135, .215), seen)' : 'mix(vec3(.10, .16, .3), vec3(.42, .52, .78), seen)'; if (def.SOLID) m.defines.CAP = 'mix(vec3(.04, .05, .09), vec3(.25, .27, .35), seen)'; for (const d of Object.keys(def)) m.defines[d] = 1;
    m.userData.u = {}; const lv = window.Paint.at || {}; if (def.CHAR) Object.assign(m.userData.u, { uFade: { value: 1 }, uFlash: { value: new T.Vector3() } }); if (def.HOT) m.userData.u.uHot = { value: 0 };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, lv, m.userData.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT + (def.WIND ? '\nuniform float uTime;' : '')).replace('#include <project_vertex>', (def.WIND ? 'transformed.x += sin(uTime * 1.7 + instanceMatrix[3].x * .9 + instanceMatrix[3].z * .6) * .05 * transformed.y * transformed.y * 9.;\n' : '') + '#include <project_vertex>' + VERT2);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('void main() {', 'void main() {' + HEAD).replace('#include <opaque_fragment>', TAIL);
    };
    const key = 'lit' + Object.keys(def).sort().join(); m.customProgramCacheKey = () => key; keys[key] = 1; return m;
  }
  // Геометрия без готового атрибута ext получает нули.
  function ext(g, wz = -1) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 2] = wz; g.setAttribute('ext', new T.BufferAttribute(a, 3)); if (!g.attributes.color) { const c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(c, 3)); } return g; }
  // Пустые карты света и видимости: всё видно, ламп нет.
  const px = (a, f, t) => { const m = new T.DataTexture(a, 1, 1, f, t); m.needsUpdate = true; return m; };
  const blank = { vis: px(new Uint8Array([255]), T.RedFormat, T.UnsignedByteType), lamp: px(new Uint16Array(4), T.RGBAFormat, T.HalfFloatType), ao: px(new Uint8Array([255, 255, 255, 255]), T.RGBAFormat, T.UnsignedByteType) }; U.uVis.value = blank.vis; U.uLamp.value = blank.lamp; U.uAO.value = blank.ao;
  // Свой набор у каждого этажа. Пока Paint.at указывает на набор, новые материалы берут значения из него.
  const layer = () => ({ uOff: { value: new T.Vector3() }, uReg: { value: new T.Vector4(0, 34, 1.7, 0) }, uReveal: { value: 0 }, uGone: { value: 0 }, uMe: { value: new T.Vector3() } });
  window.Paint = { at: null, layer, U, MAXR, TEX, lit, ext, canvas, blank };
})();

// Вид мира: земля с рисунком, булыжник города, небо с облаками, горы и лес на горизонте, туман у земли, дым и искры.
// main.js создаёт Scenery(T, scene, haloTex) и каждый кадр зовёт paint.
(function () {
  'use strict';
  window.Scenery = (T, scene, haloTex) => {
    const Arts = window.Arts, { sin, cos, abs, min, max, PI, floor } = Math;
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; };
    // Клуб дыма: много мягких пятен
    const smokeTex = canvas(128, 128, x => { for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), 0.8) * 34, r = 12 + rnd() * 18, px = 64 + cos(a) * d, py = 64 + sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, r), v = floor(150 + rnd() * 105); g.addColorStop(0, `rgba(${v},${v},${v},.2)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
    smokeTex.colorSpace = T.SRGBColorSpace;

    // ---------- Земля: рисунок берётся по месту в мире, два масштаба вместе прячут повторы ----------
    const plain = (() => { const t = canvas(4, 4, x => { x.fillStyle = '#777'; x.fillRect(0, 0, 4, 4); }); t.colorSpace = T.SRGBColorSpace; return t; })();
    const sheets = {}, sheet = n => sheets[n] || (sheets[n] = (Arts && Arts.sheet(n)) || plain);
    const soil = { value: plain }, stone = { value: plain }, yard = { value: new T.Vector3(1e6, 0, 0) }, gain = { value: new T.Color(1, 1, 1) };
    function worldly(mat, body, uniforms) {
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = 'varying vec2 vLand;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.)).xz;');
        s.fragmentShader = 'varying vec2 vLand; uniform sampler2D soil, stone; uniform vec3 yard, gain;\n' + s.fragmentShader.replace('#include <map_fragment>', body);
      }; return mat;
    }
    const ground = worldly(new T.MeshLambertMaterial({ color: '#fff' }), `vec2 q = vLand; vec3 a = texture2D(soil, q / 8.).rgb, b = texture2D(soil, vec2(q.y, -q.x) / 21. + .37).rgb; float n = texture2D(soil, q / 67.).g / max(.004, texture2D(soil, q / 67., 9.).g);
      vec3 land = mix(a, b, .42) * gain * clamp(.55 + n * .45, .5, 1.6);
      float d = max(abs(q.x - yard.x) - 29., abs(q.y + 15.5) - 13.5) + (texture2D(soil, q / 11.).g / max(.004, texture2D(soil, q / 11., 9.).g) - 1.) * 2.4; float k = 1. - smoothstep(-1.6, 1.2, d);
      if (k > .001) land = mix(land, texture2D(stone, q / 5.5).rgb * yard.z, k);
      land *= 1. - .45 * exp(-pow(abs(q.y) / 3.1, 4.));
      diffuseColor.rgb *= land;`, { soil, stone, yard, gain });
    const bedSoil = { value: plain }, bed = worldly(new T.MeshLambertMaterial({ color: '#fff' }), 'diffuseColor.rgb *= mix(texture2D(soil, vLand / 2.6).rgb, texture2D(soil, vLand.yx / 6.1).rgb, .3) * 2.6;', { soil: bedSoil, stone, yard, gain });

    // ---------- Небо ----------
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() }, moon: { value: new T.Color() }, t: { value: 0 }, cloud: { value: 1 } },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, low, moon; uniform float t, cloud; varying vec3 p;
        float h(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y); }
        void main(){ vec3 d = normalize(p); vec3 c = mix(low, top, smoothstep(-.02, .5, d.y));
          vec2 q = d.xz / (max(d.y, 0.) + .16) * 1.7 + vec2(t * .012, 0.); float f = n(q) * .5 + n(q * 2.1 + 3.) * .27 + n(q * 4.3 + 7.) * .15 + n(q * 8.7) * .08;
          float m = smoothstep(.42, .78, f) * smoothstep(.015, .16, d.y) * cloud; float near = pow(max(0., dot(d, normalize(vec3(-120., 92., -225.)))), 9.);
          c = mix(c, mix(low * .42, low * .7 + moon * (.05 + .3 * near), f * .9), m * .8); c += moon * near * .07;
          gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}`,
    });
    // Горы и ельник: рисованные силуэты на двух кольцах и дымка перед ними
    const band = (draw, r, h, y) => { const tex = canvas(2048, 256, draw); tex.wrapS = T.RepeatWrapping; tex.repeat.x = r > 230 ? 2 : 3; const m = new T.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false, side: T.BackSide }), o = new T.Mesh(new T.CylinderGeometry(r, r, h, 48, 1, true), m); o.position.y = y + h / 2; return o; };
    // Зубчатые хребты: ломаный шум, левые склоны светлее (там луна), книзу тают в дымке
    const hills = band((x, w, h) => {
      for (const [base, amp, lit, dim] of [[92, 112, 200, 158], [52, 78, 255, 196]]) {
        const oct = [7, 17, 41, 97].map(n => Array.from({ length: n }, () => rnd())), at = i => { let v = 0, a = 0.56; for (const k of oct) { const u = ((i / w % 1) + 1) % 1 * k.length, q = floor(u), f = u - q; v += (k[q] * (1 - f) + k[(q + 1) % k.length] * f) * a; a *= 0.46; } return v; };
        for (let i = 0; i < w; i++) {
          const v = at(i), top = h - base - (v * 1.25 - 0.28) * amp, up = at(i + 14) - at(i - 14), wob = at(i * 3) * 0.3, c = floor(dim + (lit - dim) * min(1, max(0, 0.5 + up * 5)) * 0.75), g = x.createLinearGradient(0, top, 0, top + 60);
          g.addColorStop(0, `rgb(${c},${c},${c})`); g.addColorStop(0.35 + wob, `rgb(${(c + dim) >> 1},${(c + dim) >> 1},${(c + dim) >> 1})`); g.addColorStop(1, `rgb(${dim},${dim},${dim})`); x.fillStyle = g; x.fillRect(i, top, 1, h - top);
        }
      }
    }, 262, 92, -14);
    const woods = band((x, w, h) => {
      for (const [n, a, b, shade] of [[210, 70, 100, 255], [170, 46, 84, 170]]) for (let i = 0; i < n; i++) {
        const cx = (i + rnd()) / n * w, t = a + rnd() * (b - a) * (0.7 + 0.3 * sin(cx / w * PI * 10)), wd = 9 + rnd() * 8; x.fillStyle = `rgb(${shade},${shade},${shade})`;
        for (const off of [-w, 0, w]) { x.beginPath(); x.moveTo(cx + off, h - t); for (let j = 1; j <= 6; j++) { const yy = h - t + t * j / 6, r = wd * j / 6; x.lineTo(cx + off + r, yy); x.lineTo(cx + off + r * 0.6, yy - 2); } x.lineTo(cx + off, h); for (let j = 6; j >= 1; j--) { const yy = h - t + t * j / 6, r = wd * j / 6; x.lineTo(cx + off - r * 0.6, yy - 2); x.lineTo(cx + off - r, yy); } x.fill(); }
        x.fillRect(0, h - a * 0.55, w, h);
      }
    }, 214, 58, -14);
    const haze = band((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 206, 44, -14);
    hills.renderOrder = -9; woods.renderOrder = -8; haze.renderOrder = -7;

    // ---------- Туман у земли ----------
    const mists = Array.from({ length: 11 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, fog: false, opacity: 0.1 })); s.scale.set(15 + rnd() * 13, 3 + rnd() * 2.4, 1); s.home = [rnd() * 84, 0.5 + rnd() * 1.2, i % 4 ? -5 - rnd() * 22 : 7 + rnd() * 7]; s.v = 0.4 + rnd() * 0.7; s.dim = 0.6 + rnd() * 0.5; scene.add(s); return s; });

    // ---------- Дым, искры и обломки ----------
    // Плоские клубы всегда повёрнуты к камере; прозрачность лежит в третьем столбце матрицы
    function boards(tex, count, add) {
      const m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: !add, blending: add ? T.AdditiveBlending : T.NormalBlending });
      m.onBeforeCompile = s => {
        s.vertexShader = 'varying float vFade;\n' + s.vertexShader.replace('#include <project_vertex>', 'vFade = instanceMatrix[2].z; vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); mvPosition.xy += mat2(instanceMatrix[0].xy, instanceMatrix[1].xy) * position.xy; gl_Position = projectionMatrix * mvPosition;');
        s.fragmentShader = 'varying float vFade;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
      };
      const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, count); im.frustumCulled = false; im.count = 0; im.renderOrder = add ? 4 : 3; for (let i = 0; i < count; i++) im.setColorAt(i, new T.Color(1, 1, 1)); scene.add(im); return im;
    }
    const smoke = boards(smokeTex, 220), sparks = boards(haloTex, 220, true), chips = new T.InstancedMesh(new T.BoxGeometry(1, 0.34, 0.26), new T.MeshLambertMaterial(), 220);
    chips.frustumCulled = false; chips.count = 0; chips.castShadow = true; for (let i = 0; i < 220; i++) chips.setColorAt(i, new T.Color(1, 1, 1)); scene.add(chips);
    const mt = new T.Matrix4(), qt = new T.Quaternion(), et = new T.Euler(), vt = new T.Vector3(), st = new T.Vector3(), ct = new T.Color();
    function flat(im, n, p, s, a, turn) { const c = cos(turn) * s, d = sin(turn) * s; mt.set(c, -d, 0, p.x, d, c, 0, p.y, 0, 0, a, p.z, 0, 0, 0, 1); im.setMatrixAt(n, mt); }
    function drawPuffs(puffs, tint) {
      let a = 0, b = 0, c = 0;
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i], k = p.t / p.life;
        if (p.spark) { if (b >= 220) continue; flat(sparks, b, p, (p.a + (p.b - p.a) * k) * 3.1 + 0.06, min(1, (1 - k) * 2.2), 0); sparks.setColorAt(b++, ct.set(p.color)); }
        else if (p.g > 0) { if (c >= 220) continue; const s = (p.a + (p.b - p.a) * k) * (k > 0.7 ? (1 - k) / 0.3 : 1); mt.compose(vt.set(p.x, p.y, p.z), qt.setFromEuler(et.set(p.r * 3 + p.t * 7, p.r + p.t * 5, p.t * 4)), st.setScalar(s)); chips.setMatrixAt(c, mt); chips.setColorAt(c++, ct.set(p.color).multiplyScalar(0.7 * p.tone)); }
        else { if (a >= 220) continue; flat(smoke, a, p, (max(p.a, p.b * 0.35) + (max(p.b, p.a * 0.9) - p.a) * Math.sqrt(k)) * 2, min(1, k * 9) * (1 - k) * 0.62, p.r + p.t * 0.5 * (p.r > 3 ? 1 : -1)); smoke.setColorAt(a++, ct.set(p.color).multiplyScalar(p.tone).multiply(tint)); }
      }
      smoke.count = a; sparks.count = b; chips.count = c; for (const im of [smoke, sparks, chips]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    }

    const GAIN = { forest: [2.3, 2.7, 2.6], snow: [0.62, 0.62, 0.62], burn: [2.3, 2.1, 2.2], swamp: [1.9, 1.9, 1.9], dead: [1.35, 1.35, 1.35] }, dusk = new T.Color(); let now = '';
    return {
      ground, bed, skyMat, sky: [hills, woods, haze], hills, drawPuffs, smokeTex, soil, gain,
      // loc: местность, c: цвета кадра { fog, moon }, x: середина кадра, townX: где город, day: доля рассвета, low: слабое устройство
      paint(loc, fog, ridge, moon, clock, x, townX, day, low) {
        if (loc !== now) { now = loc; soil.value = sheet('ground_' + loc); bedSoil.value = sheet('gravel'); stone.value = sheet('cobble'); gain.value.setRGB(...(Arts && Arts.has('loco') ? GAIN[loc] : [1, 1, 1])); }
        yard.value.set(abs(townX - x) < 160 ? townX : 1e6, 0, 1.5 + (loc === 'snow' ? 0.8 : 0));
        skyMat.uniforms.moon.value.copy(moon); skyMat.uniforms.t.value = clock; skyMat.uniforms.cloud.value = 1 - day * 0.35;
        hills.material.color.copy(ridge); woods.material.color.copy(ridge).lerp(fog, 0.35).multiplyScalar(0.72); haze.material.color.copy(fog);
        dusk.copy(fog).lerp(moon, 0.3 + day * 0.4);
        for (const s of mists) { s.visible = !low; const [hx, y, z] = s.home, w = 84, px = hx - clock * s.v; s.position.set(x + ((((px - x) % w) + w * 1.5) % w) - w / 2, y, z); s.material.color.copy(dusk); s.material.opacity = 0.16 * s.dim * (1 - day * 0.5); }
      },
    };
  };
})();

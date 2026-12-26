// Стоянка над ночным городом: фургон с откинутым бортом, вор на подножке. Фон меню, заказов и прокачки.
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, PI = Math.PI, { U, TEX, lit, blank } = window.Paint, Actor = window.Actor;
  const mix = (a, b, k) => a + (b - a) * k, damp = (k, dt) => 1 - Math.exp(-k * dt), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), W = 30, D = 20, X = 15, Z = 10; // размеры площадки и место фургона
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const NOISE = 'float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}';

  class Base {
    constructor(view) {
      this.view = view; this.scene = new T.Scene(); this.scene.fog = new T.Fog(0x141a3c, 26, 90); this.cam = new T.PerspectiveCamera(30, 1.6, 0.3, 200); this.rcam = new T.PerspectiveCamera(); this.t = 0; this.page = 'title'; this.look = 0; this.px = this.py = 0; this.now = null; this.sig = '';
      const moon = this.moon = new T.DirectionalLight(0xa9c2ff, 1.5); moon.position.set(X + 9, 15, Z + 9); moon.target.position.set(X, 0, Z); moon.castShadow = true; const c = moon.shadow.camera; c.left = -11; c.right = 11; c.top = 9; c.bottom = -7; c.near = 2; c.far = 44; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; moon.shadow.radius = 2.4; this.scene.add(moon, moon.target, new T.HemisphereLight(0x6a7ad0, 0x3a2c40, 0.75));
      this.light(); this.sky(); this.place(); this.pet();
      this.me = new Actor('thief', this.scene); this.bits();
    }
    // Свет площадки: тёплый из кузова, пятно фонаря, цветные лампочки.
    light() {
      const nx = 150, nz = 100, B = new Uint16Array(nx * nz * 4), h = T.DataUtils.toHalfFloat, L = [[X + 1.6, Z + 0.1, 1.9, 1.15, 0.78, 0.42], [X - 0.2, Z + 0.1, 1.5, 0.75, 0.72, 0.6], [X + 1, Z + 2.6, 4.2, 0.62, 0.4, 0.2], [6.9, Z + 1.7, 5.2, 0.95, 0.62, 0.3], [21.6, Z + 1.1, 3.4, 0.6, 0.36, 0.28], [24.4, Z - 0.6, 3.2, 0.3, 0.4, 0.5]];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) / nx * W, z = (j + 0.5) / nz * D, c = [0, 0, 0]; for (const [lx, lz, R, r, g, b] of L) { const q = Math.max(0, 1 - ((x - lx) ** 2 + (z - lz) ** 2) / (R * R)), k = q * q; c[0] += r * k; c[1] += g * k; c[2] += b * k; } const o = (j * nx + i) * 4; for (let q = 0; q < 3; q++) B[o + q] = h(c[q]); }
      const t = this.lampTex = new T.DataTexture(B, nx, nz, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    }
    bind() { U.uSize.value.set(W, D); U.uReg.value.set(0, W, 1.5, 0); U.uEye.value = 0.9; U.uVis.value = blank.vis; U.uLamp.value = this.lampTex; U.uAO.value = blank.ao; U.uReveal.value = U.uIn.value = U.uNoiseOn.value = U.uLid.value = 0; U.uPolice.value.set(0, 0, 0); for (let i = 0; i < 4; i++) U.uBlob.value[i].w = 0; for (const r of U.uRings.value) r.w = 0; }
    // Небо, луна и три ряда домов: ближние двигаются быстрее дальних.
    sky() {
      const s = this.scene, add = (cv, w, h, x, y, z, { order = 0, ...o } = {}) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial(Object.assign({ map: t, transparent: true, fog: false, depthWrite: false }, o))); m.position.set(x, y, z); m.renderOrder = -10 + order; s.add(m); return m; }, make = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
      add(make(1024, 512, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#070b22'); q.addColorStop(0.35, '#121a48'); q.addColorStop(0.58, '#2a2a68'); q.addColorStop(0.72, '#5a3b78'); q.addColorStop(0.82, '#8a4c74'); q.addColorStop(1, '#3a2850'); g.fillStyle = q; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * (0.35 + rnd() * 0.3), r = 60 + rnd() * 120, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(170,110,190,.13)'); k.addColorStop(1, 'rgba(170,110,190,0)'); g.fillStyle = k; g.setTransform(1, 0, 0, 0.32, 0, y * 0.68); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.setTransform(1, 0, 0, 1, 0, 0); }
      }), 260, 130, X, 27, -78, { transparent: false });
      // звёзды мерцают
      const n = 420, P = new Float32Array(n * 3), K = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = X + (rnd() - 0.5) * 210; P[i * 3 + 1] = 12 + rnd() * 66; P[i * 3 + 2] = -76; K[i] = rnd(); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); sg.setAttribute('k', new T.BufferAttribute(K, 1)); const st = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'attribute float k;uniform float uTime;varying float o;void main(){o=(.25+.75*k*k)*(.6+.4*sin(uTime*(1.+k*3.)+k*40.))*smoothstep(8.,40.,position.y);gl_PointSize=1.5+3.*k*k*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float o;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.85,.92,1.2)*o*smoothstep(.5,.1,r)*1.3,1.);}' })); st.renderOrder = -9; st.frustumCulled = false; s.add(st);
      this.disc = add(make(512, 512, (g, w) => { const c = w / 2, q = g.createRadialGradient(c, c, 60, c, c, c); q.addColorStop(0, 'rgba(200,214,255,.55)'); q.addColorStop(0.35, 'rgba(150,170,255,.16)'); q.addColorStop(1, 'rgba(120,140,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.fillStyle = '#fdf6dc'; g.beginPath(); g.arc(c, c, 92, 0, 7); g.fill(); g.save(); g.clip(); for (const [x, y, r] of [[-34, -20, 24], [22, 14, 30], [-10, 44, 16], [44, -40, 14], [-56, 26, 12], [6, -56, 12]]) { g.fillStyle = 'rgba(196,186,170,.5)'; g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); } g.restore(); }), 24, 24, X + 3, 16.5, -74, { order: 1, color: new T.Color(1.35, 1.35, 1.35) });
      const row = (w, h, base, tone, lights, lo, hi, step, tops = []) => make(w, h, (g) => {
        let x = -20; while (x < w) { const bw = step * (0.6 + rnd() * 0.9), bh = h * (lo + rnd() * (hi - lo)), y = h - bh, q = g.createLinearGradient(0, y, 0, h); q.addColorStop(0, tone[0]); q.addColorStop(1, tone[1]); g.fillStyle = q; g.fillRect(x, y, bw, bh); const cap = rnd() < 0.4, top = { x: x + bw * 0.48 + 1.5, y: cap ? y - 14 : y, roof: y }; tops.push(top); if (cap) g.fillRect(x + bw * 0.2, y - 14, bw * 0.4, 16); if (rnd() < 0.3) g.fillRect(x + bw * 0.48, y - 44, 3, 46); if (rnd() < 0.2) { top.y = y - 25; g.beginPath(); g.moveTo(x, y); g.lineTo(x + bw / 2, y - 26); g.lineTo(x + bw, y); g.fill(); }
          const cw = base, ch = base * 1.35, on = 0.16 + rnd() * 0.3; for (let yy = y + ch; yy < h - 4; yy += ch * 1.75) for (let xx = x + cw * 0.7; xx < x + bw - cw * 1.3; xx += cw * 1.7) { if (rnd() > on) continue; g.fillStyle = lights[Math.floor(rnd() * lights.length)]; g.globalAlpha = 0.45 + rnd() * 0.55; g.fillRect(xx, yy, cw, ch); g.globalAlpha = 1; } x += bw + (rnd() < 0.3 ? step * 0.25 : 1); }
      }); const WIN = ['#ffd27a', '#ffb85c', '#ffe9b0', '#9fd6ff', '#ff9a6a', '#ffd27a'];
      // Вышки с красными огнями рисуются на том же холсте, что и дальние дома, от настоящей крыши: иначе они повисают в воздухе.
      const tops = [], far = row(4096, 1024, 6, ['#3b2f66', '#8a4f7e'], WIN, 0.2, 0.62, 86, tops), fg = far.getContext('2d'); this.beacons = [];
      for (const [wx, tall] of [[-7, 84], [-17, 70], [36, 88], [58, 74]]) {
        const px = (wx / 190 + 0.5) * 4096, r = tops.filter(q => !q.used && Math.abs(q.x - px) < 130).sort((a, b) => a.y - b.y)[0]; if (!r) continue; r.used = true; const up = r.y - tall;
        fg.strokeStyle = fg.fillStyle = '#2c2356'; fg.lineWidth = 2; fg.fillRect(r.x - 8, r.y - 4, 16, r.roof - r.y + 8); fg.beginPath(); for (const k of [-1, 1]) { fg.moveTo(r.x + k * 6, r.y); fg.lineTo(r.x + k * 1.2, up); } for (let i = 0; i < 6; i++) { const a = i / 6, c = (i + 1) / 6, k = i % 2 ? 1 : -1, half = q => 6 - 4.8 * q; fg.moveTo(r.x - k * half(a), r.y - tall * a); fg.lineTo(r.x + k * half(c), r.y - tall * c); } fg.stroke(); fg.fillRect(r.x - 1.5, up - 8, 3, 10);
        const m = new T.Mesh(new T.SphereGeometry(0.17, 8, 6), new T.MeshBasicMaterial({ color: 0xff2020, fog: false })); m.position.set(X + (r.x / 4096 - 0.5) * 190, 5 + (0.5 - (up - 8) / 1024) * 47, -65.9); s.add(m); this.beacons.push(m);
      }
      add(far, 190, 47, X, 5, -66, { order: 2 }); add(row(4096, 1024, 8, ['#241f4e', '#553a70'], WIN, 0.16, 0.6, 118), 150, 37, X + 8, 1.5, -52, { order: 3 }); add(row(4096, 1024, 11, ['#131635', '#2a2252'], WIN, 0.1, 0.48, 150), 116, 29, X - 6, -2, -38, { order: 4 });
    }
    // Асфальт с лужами, ограждение, фонарь, вещи вокруг фургона.
    place() {
      const s = this.scene, add = (b, m = lit()) => { const o = new T.Mesh(b.build ? b.build() : b, m); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
      const g = new T.PlaneGeometry(80, 26); g.rotateX(-PI / 2); g.translate(X, 0, Z + 7.4); this.refl = { value: null };
      this.floor = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uTime: U.uTime, asph: { value: TEX.road() }, lamp: { value: this.lampTex }, refl: this.refl, on: { value: 1 }, rm: { value: new T.Matrix4() } }, vertexShader: 'varying vec3 w;varying vec4 c;uniform mat4 rm;void main(){w=position;c=rm*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: NOISE + `varying vec3 w;varying vec4 c;uniform sampler2D asph,lamp,refl;uniform float uTime,on;
        void main(){vec2 p=w.xz;float n=vn(p*vec2(.34,.6)+3.)*.72+vn(p*vec2(1.1,1.7)+9.)*.28,pud=smoothstep(.56,.62,n),damp=smoothstep(.42,.6,n);vec3 a=texture2D(asph,p/3.4).rgb;vec2 lu=p/vec2(${W}.,${D}.);vec2 e=smoothstep(vec2(0.),vec2(.06),lu)*smoothstep(vec2(0.),vec2(.06),1.-lu);vec3 L=texture2D(lamp,lu).rgb*e.x*e.y;
        float ln=step(abs(fract((p.x+1.9)/7.6)-.5)*7.6,.055)*step(${Z - 2.2},p.y)*step(p.y,${Z + 3.6});a=mix(a,vec3(.62,.6,.5),ln*(.55+.3*vn(p*7.)));a*=1.-.45*damp;
        vec3 V=normalize(cameraPosition-w);float f=pow(1.-clamp(V.y,0.,1.),3.);vec2 rp=(vec2(vn(p*9.+uTime*.5),vn(p*9.+40.-uTime*.4))-.5)*mix(.05,.006,pud);vec2 uv=c.xy/c.w+rp;vec3 r=texture2D(refl,uv).rgb;r=mix(vec3(.05,.05,.12),r,on);
        vec3 q=a*(vec3(.12,.14,.33)+L*1.25);q=mix(q,q*.3+r*(.28+.72*f),pud*.95)+r*(1.-pud)*(.03+.2*f)*(.4+damp);float far=smoothstep(26.,60.,distance(cameraPosition,w));gl_FragColor=vec4(mix(q,vec3(.03,.03,.09),far),1.);}` })); this.floor.frustumCulled = false; s.add(this.floor);
      const sh = new T.PlaneGeometry(26, 14); sh.rotateX(-PI / 2); this.shade = new T.Mesh(sh, new T.ShadowMaterial({ color: 0x02030c, opacity: 0.55 })); this.shade.position.set(X, 0.006, Z + 1); this.shade.receiveShadow = true; s.add(this.shade);
      const b = M.make(); for (let x = -20; x < 52; x += 2) b.box(0.13, 0.95, 0.13, 0x8d93a6, { x, y: 0.47, z: Z - 5.3, r: 0.02 }); for (const y of [0.78, 0.62, 0.46]) b.box(74, 0.1, y === 0.62 ? 0.05 : 0.08, y === 0.62 ? 0x9aa2b8 : 0xb9c0d2, { x: X, y, z: Z - 5.2, r: 0.02 }); for (let x = -19; x < 52; x += 4) b.box(0.1, 0.07, 0.03, x % 8 ? 0xffb547 : 0xff5a4a, { x, y: 0.62, z: Z - 5.13, r: 0.008, glow: 0.5 }); // отражатели
      const RR = window.Rich, yr = []; for (let i = 0; i < 16; i++) { const q = [-14 + i * 3.9 + rnd() * 1.4, Z - 6.5 - rnd(), 0.8 + rnd() * 0.5]; if (RR.has('bush')) yr.push({ k: 'bush', x: q[0], z: q[1], ry: i, sx: q[2], sy: q[2], sz: q[2] }); else M.Y.bush(b, ...q); } for (const [x, z, k] of [[-1.5, Z - 7.4, 1.5], [3, Z - 8.4, 1.2], [27.6, Z - 7.2, 1.55], [32.5, Z - 8.5, 1.3], [38, Z - 7, 1.6], [-7, Z - 7, 1.4]]) { if (RR.has('tree')) { yr.push({ k: 'tree', x, y: -0.6, z, ry: x, sx: k, sy: k, sz: k }); continue; } const q = M.make(); M.Y.tree(q, k, Math.round(x * 3), true); b.put(q, x, -0.6, z); }
      if (RR.has('y_streetlamp')) yr.push({ k: 'y_streetlamp', x: 6.9, z: Z - 1.6 }); else { const q = M.make(); M.Y.streetlamp(q); b.put(q, 6.9, 0, Z - 1.6, 0); } this.view.garland(b, [[X + 3.7, Z - 0.2], [X + 7.4, Z - 1.2], [X + 11.4, Z - 0.4]]);
      const put = (k, w, d, x, z, a, st) => { if (RR.has('f_' + k)) { yr.push({ k: 'f_' + k, x, z, ry: a, c: RR.skin(k, st) }); return; } const q = M.make(); M.F[k](q, w, d); if (st) M.skin(q, k, st); b.put(q, x, 0, z, a); }; put('crates', 1.1, 0.8, X + 4.3, Z - 1.1, 0.2); put('tyres', 0.8, 0.8, X - 4.4, Z - 1.5, 0); put('gardenset', 1.9, 1.6, X + 6.6, Z + 1.3, 0.35); if (yr.length) add(RR.merge(yr), RR.mat({}, { side: T.DoubleSide }));
      for (const [x, z, a] of [[X - 3.9, Z + 1.35, 0.3], [X + 3.6, Z + 1.5, 1]]) b.cyl(0.03, 0.15, 0.46, 18, 0xff7a3a, { x, y: 0.26, z }).cyl(0.082, 0.107, 0.1, 18, 0xf6f2ea, { x, y: 0.27, z }).box(0.36, 0.04, 0.36, 0xe0622a, { x, y: 0.02, z, ry: a, r: 0.015 }); // конусы
      { const q = M.make(); q.box(0.05, 2.3, 0.05, 0x7d8496, { y: 1.15 }).box(1.0, 0.62, 0.05, 0x2f6f80, { y: 2.05, r: 0.05 }).box(0.92, 0.54, 0.06, 0x24586a, { y: 2.05, r: 0.05 }).add(M.shapes.crescent(0.16, 0.05), 0xffe08a, { x: -0.22, y: 2.05, z: 0.04, glow: 0.5 }); for (let i = 0; i < 3; i++) q.box(0.36, 0.045, 0.01, 0xf4f1ea, { x: 0.18, y: 2.18 - i * 0.13, z: 0.036, r: 0, glow: 0.15 }); b.put(q, X - 6.2, 0, Z - 3.6, 0.25); } // указатель
      add(b);
    }
    // Рыжий кот на крыше кабины.
    pet() {
      const F = 0xe8923e, F2 = 0xc86f28, C2 = 0xf8ead2, g = this.cat = new T.Group(), part = (b, x, y, z) => { const o = new T.Group(), m = new T.Mesh(b.build(), lit()); m.castShadow = true; o.add(m); o.position.set(x, y, z); g.add(o); return o; }, b = M.make();
      b.pad(0.26, 0.36, 0.3, F, { y: 0.17, z: -0.03 }).pad(0.17, 0.26, 0.12, C2, { y: 0.17, z: 0.09 }).pad(0.2, 0.2, 0.24, F, { x: 0.07, y: 0.09, z: 0 }).pad(0.2, 0.2, 0.24, F, { x: -0.07, y: 0.09, z: 0 }); for (const s of [-1, 1]) b.pill(0.036, 0.16, F, { x: s * 0.055, y: 0.12, z: 0.12 }).pad(0.08, 0.05, 0.1, C2, { x: s * 0.055, y: 0.025, z: 0.15 }); for (let i = 0; i < 3; i++) b.box(0.24, 0.022, 0.2, F2, { y: 0.16 + i * 0.065, z: -0.08, r: 0.01 }); part(b, 0, 0, 0);
      const h = M.make(); h.orb(0.13, F, { sx: 1.12, sy: 0.95 }).pad(0.13, 0.08, 0.08, C2, { y: -0.045, z: 0.1 }).orb(0.016, 0xd9657a, { y: -0.012, z: 0.137 }); for (const s of [-1, 1]) h.cyl(0, 0.055, 0.1, 5, F, { x: s * 0.085, y: 0.125, z: 0, rz: -s * 0.25 }).cyl(0, 0.03, 0.06, 5, 0xf2a9a0, { x: s * 0.083, y: 0.115, z: 0.02, rz: -s * 0.25 }).orb(0.026, 0xd6ff7a, { x: s * 0.055, y: 0.025, z: 0.108, sz: 0.6, glow: 0.7 }).orb(0.013, 0x14121c, { x: s * 0.055, y: 0.025, z: 0.122, sx: 0.55 }); for (const s of [-1, 1]) for (const y of [-0.04, -0.06]) h.box(0.12, 0.004, 0.004, 0xffffff, { x: s * 0.12, y, z: 0.11, rz: s * (y + 0.05) * 6, r: 0 }); for (let i = -1; i < 2; i++) h.box(0.02, 0.012, 0.07, F2, { x: i * 0.035, y: 0.108, z: 0.06, r: 0.004, rx: 0.4 }); this.catH = part(h, 0, 0.42, 0.04);
      const t = M.make(); t.tube([[0, 0, 0], [0.1, 0, -0.02], [0.22, 0.03, 0], [0.3, 0.12, 0.02], [0.32, 0.24, 0.03]], 0.032, F).orb(0.035, C2, { x: 0.32, y: 0.25, z: 0.03 }); this.catT = part(t, 0.06, 0.05, -0.12); this.scene.add(g);
    }
    bits() { // мотыльки у лампочек
      const n = 12, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -0.012, 0, 0.034, 0.02, 0, 0.026, -0.018, 0, 0, -0.012, 0, -0.026, -0.018, 0, -0.034, 0.02, 0], 3)); const m = this.moths = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffe9bd, side: T.DoubleSide }), n); m.frustumCulled = false; this.scene.add(m); this.m4 = new T.Matrix4();
    }
    // Фургон перестраивается, когда купили краску, инструмент или появился трофей.
    dress() {
      const s = JSON.stringify(this.view.gear); if (s === this.sig) return; this.sig = s; if (this.van) { this.scene.remove(this.van); this.van.traverse(o => o.material && o.material.dispose()); }
      this.van = this.view.van(true); this.van.position.set(X, 0, Z); for (const q of this.van.userData.leaf) q.rotation.y = 0; this.scene.add(this.van); this.cat.position.set(X - 1.5, 2.6, Z + 0.35);
    }
    size(w, h) { this.asp = w / h; this.h = h; this.cam.aspect = this.asp; this.now = null; const q = this.view.quality, k = q === 2 ? 0.6 : 0.35, pr = this.view.r.getPixelRatio(); if (this.rt) this.rt.dispose(); this.rt = new T.WebGLRenderTarget(Math.max(2, Math.round(w * pr * k)), Math.max(2, Math.round(h * pr * k)), { type: T.HalfFloatType }); this.refl.value = this.rt.texture; }
    thin(q) { const s = this.moon.shadow; s.mapSize.setScalar(q === 2 ? 2048 : 1024); if (s.map) { s.map.dispose(); s.map = null; } }
    // Куда смотрит камера на каждой странице: центр кадра и сколько метров должно влезть.
    aim() {
      const a = this.asp, tall = a < 0.95, P = tall ? { title: [X, 0.1, 6.7, 15], orders: [X - 0.2, 1.75, 3.2, 9], shop: [X + 0.9, -0.4, 5.2, 12] } : { title: [X - 1.6, 1.62, 10.1, 11], orders: [X + 0.1, 1.72, 3.9, 8], shop: [X - 2.4, 1.62, 11.7, 11] }, [x, y, w, d] = P[this.page] || P.orders;
      const hh = Math.max(w / a, this.page === 'orders' ? 2.1 : 4.6); return { x, y, d, cy: tall ? 2.6 : this.page === 'orders' ? 1.95 : 2.05, fov: Math.min(74, 2 * Math.atan(hh / 2 / d) * 180 / PI) };
    }
    update(dt, m) {
      const t = this.t += dt, c = this.cam; U.uTime.value = t; this.dress(); const g = this.aim(), n = this.now || (this.now = Object.assign({}, g)), k = damp(3.4, dt); for (const q in g) n[q] += (g[q] - n[q]) * k; this.px += ((m ? m.x : 0) - this.px) * damp(3, dt); this.py += ((m ? m.y : 0) - this.py) * damp(3, dt);
      c.fov = n.fov; c.position.set(n.x + this.px * 0.55 + Math.sin(t * 0.21) * 0.16, n.cy - this.py * 0.18 + Math.sin(t * 0.33) * 0.05, Z + 0.98 + n.d); c.lookAt(n.x + this.px * 0.12, n.y, Z + 0.4); c.updateProjectionMatrix();
      this.look += (clamp((m ? m.x : 0) * 1.1 + 0.28 * Math.sin(t * 0.4), -0.9, 0.9) - this.look) * damp(4, dt); const desk = this.page === 'orders'; if (desk !== this.desk) { this.desk = desk; this.me.seenPos = null; } this.me.update(desk ? { x: X - 1.02, z: Z - 0.2, a: PI + 0.25, speed: 0, sit: true, look: this.look * 0.4, mood: 'focus' } : { x: X + 0.35, z: Z + 0.82, a: 0, speed: 0, sit: true, dangle: true, look: this.look, mood: 'smug' }, dt); this.me.g.position.y += desk ? 0.42 : 0.22;
      this.catH.rotation.set(0.08 * Math.sin(t * 0.7), 0.5 * Math.sin(t * 0.37) + this.px * 0.4, 0.06 * Math.sin(t * 0.9)); this.catT.rotation.z = 0.25 * Math.sin(t * 1.4) + 0.12 * Math.sin(t * 2.9); this.purr = Math.max(0, (this.purr || 0) - dt * 1.6); this.cat.scale.set(1 + 0.1 * Math.sin(this.purr * 9) * this.purr, 1 - 0.14 * Math.sin(this.purr * 9) * this.purr, 1); this.catH.rotation.x -= 0.35 * this.purr;
      if (this.popT > 0) { this.popT = Math.max(0, this.popT - dt * 1.3); const o = this.popK && this.van.children.find(q => q.userData.tool === this.popK), e = Math.sin((1 - this.popT) * PI); if (o) { if (!o.userData.s) { o.userData.s = o.scale.x; o.userData.y = o.position.y; } o.scale.setScalar(o.userData.s * (1 + 0.5 * e)); o.position.y = o.userData.y + 0.12 * e; } }
      this.beacons.forEach((b, i) => b.material.color.setRGB(Math.sin(t * 2.2 + i * 1.7) > 0.2 ? 5 : 0.4, 0.05, 0.05)); for (let i = 0; i < 12; i++) { const a = t * (0.9 + (i % 5) * 0.23) + i * 2.1, near = i % 3; this.m4.makeScale(0.25 + 0.75 * Math.abs(Math.sin(t * 13 + i * 1.3)), 1, 1).setPosition((near ? X + 0.5 : 6.6) + Math.sin(a) * (0.35 + (i % 4) * 0.12), (near ? 2.35 : 3.3) + Math.sin(a * 1.7 + i) * 0.22, (near ? Z + 1.2 : Z - 0.8) + Math.cos(a * 1.2) * 0.3); this.moths.setMatrixAt(i, this.m4); } this.moths.instanceMatrix.needsUpdate = true;
    }
    // Кот: попали ли по нему на экране.
    hitCat(mx, my) { const v = new T.Vector3().copy(this.cat.position); v.y += 0.28; v.project(this.cam); const x = (v.x + 1) / 2 * this.view.w, y = (1 - v.y) / 2 * this.h; if (Math.hypot(x - mx, y - my) > Math.max(34, this.h * 0.055)) return false; this.purr = 1; return true; }
    pop(k) { this.popK = k; this.popT = 1; } // купленная вещь подпрыгивает на полке
    // Отражение для луж: второй кадр из-под земли. На слабых устройствах выключено.
    before(r) {
      const on = this.view.quality > 0 ? 1 : 0, c = this.cam, q = this.rcam, u = this.floor.material.uniforms; u.on.value = on; if (!on) return;
      c.updateMatrixWorld(); const e = c.matrixWorld.elements; q.position.set(e[12], -e[13], e[14]); q.up.set(e[4], -e[5], e[6]); q.lookAt(e[12] - e[8], -(e[13] - e[9]), e[14] - e[10]); q.projectionMatrix.copy(c.projectionMatrix); q.projectionMatrixInverse.copy(c.projectionMatrixInverse); q.updateMatrixWorld(); q.matrixWorldInverse.copy(q.matrixWorld).invert();
      u.rm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(q.projectionMatrix).multiply(q.matrixWorldInverse); this.floor.visible = this.shade.visible = false; r.setRenderTarget(this.rt); r.render(this.scene, q); this.floor.visible = this.shade.visible = true; r.shadowMap.autoUpdate = false; this.after = true;
    }
  }
  window.Base = Base;
})();

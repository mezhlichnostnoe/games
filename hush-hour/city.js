// Город (уровни 5–10): соседние дома и тротуар вместо сада, вывеска и навесы на крыше, стекло витрин, лучи лазеров.
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI, U = window.Paint.U, C3 = (r, g, b) => new T.Vector3(r, g, b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), rand = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const GLASS = { jcounter: [0.63, 0.97, 0.06], jtower: [0.89, 1.49, 0.05], tcounter: [0.63, 0.97, 0.06], ttower: [0.89, 1.49, 0.05], mcounter: [0.63, 0.97, 0.06], mtower: [0.89, 1.49, 0.05], ocounter: [0.63, 0.97, 0.06], otower: [0.89, 1.49, 0.05], dcounter: [0.63, 0.97, 0.06], dtower: [0.89, 1.49, 0.05] }, FLAT = k => k.endsWith('counter'); // где у мебели стекло: низ, верх, отступ от края

  // ---------- улица ----------
  // Дома стоят вплотную: ряд за магазином, по одному двору слева и справа, дальше вдоль дороги. С юга домов нет, там камера.
  function yard(V) {
    const h = V.house, RR = window.Rich, K = ['c_cafe', 'c_books', 'c_flora'], put = list => { const l = list.filter(o => RR.has(o.k)); if (l.length) V.mesh(RR.merge(l), RR.mat(), false); }, W = h.W;
    put(dress([0, 1, 2, 3].map(i => ({ k: K[(i + 1) % 3], x: -5.6 + i * 6.05, z: -2.1, a: 0 })))); put(dress([0, 1, 2, 3].map(i => ({ k: K[(i + 2) % 3], x: 18.6 + i * 6.05, z: -2.1, a: 0 }))));
    put(dress([{ k: 'c_flora', x: 0.25, z: 4.1, a: 1 }, { k: 'c_cafe', x: 0.25, z: 10.2, a: 1 }, { k: 'c_books', x: -0.2, z: 18.2, a: 0 }, { k: 'c_cafe', x: -6.3, z: 18.2, a: 0 }]));
    put(dress([{ k: 'c_books', x: W - 0.05, z: 4.1, a: 3 }, { k: 'c_flora', x: W - 0.05, z: 10.2, a: 3 }, { k: 'c_cafe', x: W + 0.6, z: 18.2, a: 0 }, { k: 'c_books', x: W + 6.7, z: 18.2, a: 0 }]));
    const list = []; for (const t of h.levels[0].things) if (t.k === 'tree') list.push({ k: 'c_grate', x: (t.r[0] + t.r[2]) / 2, z: (t.r[1] + t.r[3]) / 2, a: 0 });
    for (const [x, s] of [[3.6, 'base'], [27.4, 'navy']]) { const o = RR.thing({ k: 'car', s, a: 1, r: [x, 30, x + 3.8, 32] }); if (o) { o.a = 1; o.sx = o.sz = 1; list.push(o); } } put(list);
    for (let i = 0; i < 6; i++) V.ground([19.4, 22.95 + i * 0.86, 22.4, 23.38 + i * 0.86], 'road', 6, 0.018, new T.Color(0xf4f0e6).multiplyScalar(4)); // переход
  }
  // Плоские крыши соседей: бак, уголок отдыха, фонарь, блоки. Точки в осях дома, высота — верх его кровли.
  const TOP = { c_cafe: [8.66, [['c_tank', -1.6, 1.2, 0], ['c_light', 1.6, 1.25, 0, 0.88]], [['c_deck', 1.5, 1.2, 0, 0.9], ['c_ac', -1.65, 1.2, 1]]], c_books: [6.46, [['c_deck', 1.5, 1.2, 0, 0.9], ['c_ac', -1.65, 1.2, 0]], [['c_tank', 1.75, 1.2, 0], ['c_light', -1.5, 1.25, 0, 0.88]]], c_flora: [7.79, [['c_light', -0.75, 0.75, 0], ['c_ac', -1.2, -0.95, 0]], [['c_deck', -0.6, 0.7, 0], ['c_ac', -1.3, -1.1, 0], ['c_ac', 1.75, 0.6, 1, 0.9]]] };
  const dress = list => { const seen = {}, out = []; for (const o of list) { const R = TOP[o.k], c = Math.cos(o.a * PI / 2), s = Math.sin(o.a * PI / 2); for (const [k, x, z, a, q = 1] of R[1 + (seen[o.k] = (seen[o.k] || 0) + 1) % 2]) out.push({ k, x: o.x + x * c + z * s, y: R[0], z: o.z - x * s + z * c, a: (o.a + a) % 4, sx: q, sy: q, sz: q }); } return list.concat(out); };
  // Вывеска, навесы и всё, что стоит на крыше. Тает вместе с крышей.
  function roof(V, L, sheet) {
    const h = V.house, RR = window.Rich, own = h.city; if (!own || !RR.has('c_sign')) return;
    // У магазина свои вывеска, навесы и вещи на крыше: sign [вещь, этаж, x, y, размер], awn — навес над окнами, tops — что стоит на кровле каждого этажа.
    if (own.sign) { const B = L.q.box, dx = L.q.dx, list = [], S = own.sign; if (S[1] === L.i) list.push({ k: S[0], x: S[2] + dx, y: S[3], z: B[3] + 0.1, a: 0, sx: S[4], sy: S[4], sz: S[4] }); if (!L.i && own.porch) for (const d of V.plan.doors) if (d.id === 'front') list.push({ k: own.porch[0], x: d.x, z: B[3] + 0.02, a: 0, sx: own.porch[1] }); if (!L.i && own.awn) for (const w of V.plan.windows) if (w.dir === 'h' && !w.up && w.z > B[3] - 0.5) list.push({ k: own.awn, x: w.x, z: B[3] + 0.02, a: 0, sx: (w.to - w.from + 0.5) / 3 }); for (const [k, x, z, a, q = 1, y = 2.97] of own.tops[L.i] || []) list.push({ k, x: x + dx, y, z, a, sx: q, sy: q, sz: q }); if (list.length) L.roof.push(V.mesh(RR.merge(list), RR.mat({ ROOF: 1 }, { side: T.DoubleSide }), false)); return; }
    if (L.i) return; const B = h.box, list = [], d = V.plan.doors.find(q => q.id === 'front'), cx = (B[0] + B[2]) / 2;
    list.push({ k: 'c_sign', x: d.x, y: 3, z: B[3] + 0.1, a: 0, sx: 1.25, sy: 1.25, sz: 1.25 }); for (const w of V.plan.windows) if (w.dir === 'h' && w.z > B[3] - 0.5) list.push({ k: 'c_awn', x: w.x, z: B[3] + 0.02, a: 0, sx: ((w.to - w.from) + 0.5) / 3 });
    list.push({ k: 'c_light', x: cx - 6, y: 2.97, z: 11, a: 0 }, { k: 'c_light', x: cx + 6.4, y: 2.97, z: 11, a: 0 }, { k: 'c_ac', x: cx - 7.4, y: 2.97, z: 5.6, a: 0 }, { k: 'c_ac', x: cx - 5.4, y: 2.97, z: 5.6, a: 0 }, { k: 'c_ac', x: cx + 7.6, y: 2.97, z: 5.4, a: 1 });
    L.roof.push(V.mesh(RR.merge(list), RR.mat({ ROOF: 1 }, { side: T.DoubleSide }), false));
  }

  // ---------- витрины ----------
  const PANE = { transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'attribute vec3 rim;varying vec3 p,n,w,r;void main(){p=position;n=normal;r=rim;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 p,n,w,r;uniform float uTime,arc,hole,hot,dx;uniform vec3 at;uniform sampler2D uVis;uniform vec2 uSize;
      void main(){float v=mix(.3,1.,smoothstep(.15,.7,texture2D(uVis,vec2(w.x+dx,w.z)/uSize).r));vec3 V=normalize(cameraPosition-w);float f=pow(1.-abs(dot(V,normalize(n))),3.);
        #ifdef SHARD
        float e=min(r.x,min(r.y,r.z)),k=smoothstep(.09,.02,e);gl_FragColor=vec4(mix(vec3(.55,.8,.95),vec3(1.05,1.25,1.35),k),(.2+.25*f+.6*k+.5*pow(max(0.,sin(uTime*1.7+w.x*9.+w.z*13.)),30.))*v);
        #else
        float s=(p.x*.8-p.z*.6+p.y*1.1)*1.35+cameraPosition.x*.05,b=fract(s);b=smoothstep(.0,.03,b)*smoothstep(.2,.17,b)+.6*smoothstep(.26,.28,b)*smoothstep(.33,.31,b);float e=min(r.x,r.y),k=smoothstep(.022,.008,e),a=.055+.3*f+.15*b+.5*k;vec3 c=mix(vec3(.6,.84,1.),vec3(1.05,1.2,1.3),max(b*.5,k));
        float d=length(p-at),R=.17;if(hole>.5){if(d<R)discard;float g=smoothstep(R+.022,R+.006,d);a+=.8*g;c=mix(c,vec3(1.25,1.4,1.5),g);}
        else if(arc>0.){vec3 q=p-at;float t=abs(normalize(n).y)>.5?atan(q.x,-q.z):abs(normalize(n).z)>.5?atan(q.x,q.y):atan(q.z,q.y);t=t/6.2832+.5;float g=smoothstep(.016,.004,abs(d-R));if(t<arc){a+=.9*g;c=mix(c,vec3(1.3,1.5,1.6),g);}float o=arc-t;if(o>0.&&o<.06){a+=g*2.;c+=vec3(1.6,1.1,.5)*g;}}
        gl_FragColor=vec4(c+hot*vec3(.12,.2,.25),a*v);
        #endif
      }` };
  const paneMat = (def, dx) => new T.ShaderMaterial({ ...PANE, defines: def || {}, uniforms: { uTime: U.uTime, uVis: U.uVis, uSize: U.uSize, arc: { value: 0 }, hole: { value: 0 }, hot: { value: 0 }, at: { value: C3(0, 0, 0) }, dx: { value: dx } } });
  // Коробка из пяти граней без дна. rim — расстояния до краёв грани в метрах: по ним светятся кромки.
  function box5(w, y0, y1, d) {
    const P = [], N = [], R = [], h = y1 - y0, face = (o, a, b, la, lb, n) => { for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push(o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v); N.push(...n); R.push(u * la, v * lb, 0); } }, x = w / 2, z = d / 2;
    face([-x, y0, z], [w, 0, 0], [0, h, 0], w, h, [0, 0, 1]); face([x, y0, -z], [-w, 0, 0], [0, h, 0], w, h, [0, 0, -1]); face([x, y0, z], [0, 0, -d], [0, h, 0], d, h, [1, 0, 0]); face([-x, y0, -z], [0, 0, d], [0, h, 0], d, h, [-1, 0, 0]); face([-x, y1, z], [w, 0, 0], [0, 0, -d], w, d, [0, 1, 0]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('rim', new T.BufferAttribute(new Float32Array(R), 3)); g.userData.size = [w, d]; return g;
  }
  // Осколки: зубцы по краям рамы, россыпь на бархате и на полу вокруг.
  function shards(w, y0, d, seed) {
    const r = rand(seed * 977 + 13), P = [], N = [], R = [], tri = (a, b, c) => { P.push(...a, ...b, ...c); const u = C3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(C3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(); for (let i = 0; i < 3; i++) N.push(u.x, u.y, u.z); R.push(1, 0, 0, 0, 1, 0, 0, 0, 1); };
    const edge = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.13); for (let i = 0; i < n; i++) { if (r() < 0.22) continue; const a = i / n, b = (i + 1.15) / n, m = a + (b - a) * (0.2 + r() * 0.6), t = 0.05 + r() * r() * 0.24, k = (r() - 0.5) * 0.05, at = (q, y, o = 0) => [x0 + (x1 - x0) * q + o * (z1 - z0) / L, y, z0 + (z1 - z0) * q + o * (x1 - x0) / L]; tri(at(a, y0), at(Math.min(1, b), y0), at(m, y0 + t, k)); } }, x = w / 2, z = d / 2; edge(-x, z, x, z); edge(x, -z, -x, -z); edge(x, z, x, -z); edge(-x, -z, -x, z);
    const flat = (X, Y, Z, s) => { const a = r() * 6.3, p = [0, 1, 2].map(i => { const q = a + i * 2.1 + (r() - 0.5) * 0.9, l = s * (0.5 + r() * 0.7); return [X + Math.sin(q) * l, Y + r() * 0.018, Z + Math.cos(q) * l]; }); tri(...p); };
    for (let i = 0; i < 16; i++) flat((r() - 0.5) * (w - 0.2), y0 + 0.03, (r() - 0.5) * (d - 0.2), 0.05 + r() * 0.04); for (let i = 0; i < 46; i++) { const a = r() * 6.3, k = 0.12 + r() * r() * 0.7; const X = clamp(Math.sin(a) * 9, -x, x) + Math.sin(a) * k, Z = clamp(Math.cos(a) * 9, -z, z) + Math.cos(a) * k; flat(X, 0.035, Z, 0.035 + r() * 0.06); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('rim', new T.BufferAttribute(new Float32Array(R), 3)); return g;
  }
  function cases(V, L) {
    const all = V.house.things.filter(t => GLASS[t.k]); if (!all.length) return; V.jars = V.jars || []; for (const t of L.q.things) { const g = GLASS[t.k]; if (!g) continue; const turned = t.a % 2, w = (turned ? t.r[3] - t.r[1] : t.r[2] - t.r[0]) - g[2], d = (turned ? t.r[2] - t.r[0] : t.r[3] - t.r[1]) - g[2], m = new T.Mesh(box5(w, g[0], g[1], d), paneMat(null, L.q.dx)); m.position.set((t.r[0] + t.r[2]) / 2, 0, (t.r[1] + t.r[3]) / 2); m.rotation.y = t.a * PI / 2; m.renderOrder = 4; V.into.add(m); V.jars.push({ id: all.indexOf(t), t, m, w, d, g, L, into: V.into }); }
  }
  // Место, где режут стекло: у прилавка сверху, у куба сбоку, всегда со стороны вора.
  function spotOf(J, p) { const c = Math.cos(J.m.rotation.y), s = Math.sin(J.m.rotation.y), X = p.x - J.m.position.x, Z = p.z - J.m.position.z, x = X * c - Z * s, z = X * s + Z * c, W = J.w / 2, D = J.d / 2; if (FLAT(J.t.k)) return C3(clamp(x, -W + 0.24, W - 0.24), J.g[1], clamp(z, -D + 0.22, D - 0.22)); return Math.abs(x) > Math.abs(z) ? C3(Math.sign(x) * W, 1.16, 0) : C3(0, 1.16, Math.sign(z) * D); }
  function smash(V, J) { const c = J.m.position; J.m.visible = false; J.bits = new T.Mesh(shards(J.w, J.g[0], J.d, J.id + 1), paneMat({ SHARD: 1 }, J.L.q.dx)); J.bits.position.copy(c); J.bits.rotation.copy(J.m.rotation); J.bits.renderOrder = 4; J.into.add(J.bits); }
  function reset(V) { for (const J of V.jars || []) { J.was = null; J.m.visible = true; J.m.material.uniforms.hole.value = 0; J.m.material.uniforms.arc.value = 0; for (const k of ['bits', 'disc']) if (J[k]) { J[k].removeFromParent(); J[k].geometry.dispose(); J[k].material.dispose(); J[k] = null; } } for (const D of V.rays || []) { D.k = 0; D.hot = 0; } }
  function opened(V, J, how) {
    J.was = how; if (how === 'smash') { smash(V, J); return; } const u = J.m.material.uniforms; if (!u.arc.value) u.at.value.copy(spotOf(J, V.sim.p)); u.hole.value = 1; u.arc.value = 0;
    const g = new T.CircleGeometry(0.165, 30), n = g.attributes.position.count, q = new Float32Array(n * 3).fill(1); for (let i = 1; i < n; i++) q[i * 3] = 0; g.setAttribute('rim', new T.BufferAttribute(q, 3)); g.rotateX(-PI / 2); const m = J.disc = new T.Mesh(g, paneMat({ SHARD: 1 }, J.L.q.dx)), top = FLAT(J.t.k), a = u.at.value, side = a.x > 0 ? -1 : 1, o = top ? C3(a.x + side * 0.42, J.g[1] + 0.012, a.z) : C3(a.x * 1.9 + (a.x ? 0 : 0.3), 0.035, a.z * 1.9 + (a.x ? 0.3 : 0)); m.position.copy(o.applyAxisAngle(C3(0, 1, 0), J.m.rotation.y).add(J.m.position)); m.renderOrder = 4; J.into.add(m); // вырезанный кружок лежит рядом
  }

  // ---------- лазеры ----------
  const RAY = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec2 e;uniform vec3 a,b;uniform float wd,floor_;varying vec2 u;varying vec3 w;varying float len;void main(){len=length(b-a);vec3 d=(b-a)/len,p=mix(a,b,e.x);u=e;w=p;vec4 q=modelMatrix*vec4(p,1.);vec3 v=normalize(cameraPosition-q.xyz),o=floor_>.5?normalize(vec3(-d.z,0.,d.x)):normalize(cross(d,v));q.xyz+=o*e.y*wd;w+=o*e.y*wd;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 u;varying vec3 w;varying float len;uniform float uTime,k,hot,near,wd,floor_,low;uniform sampler2D uVis;uniform vec2 uSize;
      void main(){float v=smoothstep(.1,.6,texture2D(uVis,w.xz/uSize).r),y=abs(u.y),m=u.x*len,end=min(m,len-m),c,flick=1.+hot*sin(uTime*44.)*.6;vec3 q;
        if(floor_>.5){float dash=smoothstep(.2,.3,abs(fract(m*1.6-uTime*.35)-.5));c=smoothstep(.07,.03,y)*(.25+.55*dash)+exp(-y*4.2)*.22*(1.+near);q=mix(vec3(1.5,.16,.1),vec3(1.5,.8,.12),low);if(low>.5)c=exp(-y*y*7.)*(.34+.2*near)+exp(-y*y*160.)*.3;}
        else{float dust=.8+.2*sin(m*23.+uTime*2.)*sin(m*7.-uTime*3.1);c=exp(-y*y*900.)*1.9*dust+exp(-y*9.)*(.32+.3*near+.5*hot)+exp(-(y*y*wd*wd+end*end)*260.)*2.2;q=mix(mix(vec3(2.1,.12,.08),vec3(2.1,1.05,.1),low),mix(vec3(2.4,1.3,1.1),vec3(2.5,2.1,1.2),low),exp(-y*y*2600.));}
        gl_FragColor=vec4(q*c*k*v*flick*(1.-smoothstep(.75,1.,y)),1.);}` };
  function rays(V, L) {
    const h = V.house, RR = window.Rich, P = V.plan, posts = []; for (const q of h.lasers || []) {
      if (P.regOf(q.spin ? q.x0 : (q.x0 + q.x1) / 2) !== L.i) continue; if (q.on) { window.VaultView.veil(V, q, L, posts); continue; } const low = q.T ? 1 : 0, y = low ? 0.3 : 1.3, l = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), dx = (q.x1 - q.x0) / l, dz = (q.z1 - q.z0) / l, g = new T.BufferGeometry(); g.setAttribute('e', new T.BufferAttribute(new Float32Array([0, -1, 1, -1, 1, 1, 0, -1, 1, 1, 0, 1]), 2)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(18), 3));
      const mk = (fl, wd) => { const f = fl ? 0 : 0.11, m = new T.Mesh(g, new T.ShaderMaterial({ ...RAY, uniforms: { uTime: U.uTime, uVis: U.uVis, uSize: U.uSize, a: { value: C3(q.x0 + dx * f, fl ? 0.045 : y, q.z0 + dz * f) }, b: { value: C3(q.x1 - dx * f, fl ? 0.045 : y, q.z1 - dz * f) }, wd: { value: wd }, floor_: { value: fl }, low: { value: low }, k: { value: 0 }, hot: { value: 0 }, near: { value: 0 } } })); m.frustumCulled = false; m.renderOrder = fl ? 3 : 6; m.visible = false; V.into.add(m); return m; };
      const D = { id: q.id, L, beam: mk(0, 0.34), mark: mk(1, low ? 0.62 : 0.42), k: 0, hot: 0, low }; (V.rays = V.rays || []).push(D); const ry = Math.atan2(dx, dz); if (low) { slider(V, q, D, posts, ry); continue; } posts.push({ k: 'laserpost', x: q.x0, z: q.z0, ry }, { k: 'laserpost', x: q.x1, z: q.z1, ry: ry + PI });
    }
    if (posts.length && RR.has('laserpost')) V.mesh(RR.merge(posts.filter(o => RR.has(o.k))), RR.mat(), false);
  }
  // Жёлтый луч: рельсы на полу и каретки на них, или кольцо с излучателем вокруг алтаря. Двигаются вместе с лучом из правил.
  function slider(V, q, D, posts, ry) {
    const RR = window.Rich, head = k => { const m = new T.Mesh(RR.geo(k), RR.mat()); m.castShadow = true; m.frustumCulled = false; V.into.add(m); return m; }; D.heads = []; if (q.spin) { if (RR.has('spinhead')) { const m = head('spinhead'), k = q.spin / 0.8; m.position.set(q.x0, 0, q.z0); m.scale.set(k, 1, k); D.ring = m; } if (q.lim && RR.has('beamhead')) { const n = Math.round(q.lim * 18), R = q.lim + 0.06; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI; posts.push({ k: 'beamrail', x: q.x0 + Math.sin(t) * R, z: q.z0 + Math.cos(t) * R, ry: t, sx: 2 * PI * R / n * 1.04 }); } D.tail = head('beamhead'); D.tailR = R; } return; } if (!RR.has('beamhead')) return;
    const go = q.go || q.goz || 0, l = Math.abs(go) + 0.3, a = q.go ? 0 : 1; for (const [x, z] of [[q.x0, q.z0], [q.x1, q.z1]]) posts.push({ k: 'beamrail', x: x + (q.go || 0) / 2, z: z + (q.goz || 0) / 2, a, sx: l }); const h0 = head('beamhead'), h1 = head('beamhead'); h0.rotation.y = ry; h1.rotation.y = ry + PI; D.heads.push(h0, h1);
  }
  function tick(V, dt) {
    const s = V.sim, p = s.p, play = V.mode === 'play'; for (const D of V.rays || []) {
      const q = s.lasers.find(o => o.id === D.id); if (!q) continue; const on = play && D.L.i === V.act && D.L.rev > 0.25 && s.beamOn(q) ? 1 : 0; D.k += (on - D.k) * damp(on ? 5 : 14, dt); D.hot += ((q.rest > 5 ? 1 : 0) - D.hot) * damp(9, dt); const near = p.crouch && !D.low ? 0 : clamp(1.6 - s.far(q, p.x, p.z), 0, 1); D.near = (D.near || 0) + (near - (D.near || 0)) * damp(8, dt);
      if (D.low) { const l = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) || 1, dx = (q.x1 - q.x0) / l, dz = (q.z1 - q.z0) / l; if (D.ring) D.ring.rotation.y = q.a; if (D.tail) { D.tail.position.set(D.ring.position.x + Math.sin(q.a) * D.tailR, 0, D.ring.position.z + Math.cos(q.a) * D.tailR); D.tail.rotation.y = q.a + PI; } for (const [i, h] of D.heads.entries()) h.position.set(i ? q.x1 : q.x0, 0, i ? q.z1 : q.z0); for (const m of [D.beam, D.mark]) { const u = m.material.uniforms, f = m === D.beam ? 0.08 : 0, e = D.ring ? 0.14 : 0; u.a.value.x = q.x0 + dx * (f - e); u.a.value.z = q.z0 + dz * (f - e); u.b.value.x = q.x1 - dx * (D.ring ? 0 : f); u.b.value.z = q.z1 - dz * (D.ring ? 0 : f); } }
      for (const m of [D.beam, D.mark]) { m.visible = D.k > 0.01; const u = m.material.uniforms; u.k.value = D.k; u.hot.value = D.hot; u.near.value = D.near; }
    }
    const act = p.act && p.act.goal && p.act.goal.kind === 'cut' ? p.act : null; for (const J of V.jars || []) {
      const c = s.cases[J.id], u = J.m.material.uniforms; if (!c) continue; if (c.open !== J.was && c.open) opened(V, J, c.open); J.m.visible = !c.open || c.open === 'cut'; if (J.L.rev < 0.02 && J.L.i !== V.act) continue;
      const cut = act && act.goal.c === c ? clamp(act.t / act.goal.time, 0.01, 1) : 0; if (cut && !u.arc.value) u.at.value.copy(spotOf(J, p)); if (!c.open) u.arc.value = cut; const aim = V.aimCase === c.id ? 1 : 0; u.hot.value += (aim - u.hot.value) * damp(8, dt); if (cut && Math.random() < dt * 26) { const a = (cut - 0.5) * 2 * PI, o = u.at.value.clone(); if (FLAT(J.t.k)) { o.x += Math.sin(a) * 0.17; o.z -= Math.cos(a) * 0.17; } o.applyAxisAngle(C3(0, 1, 0), J.m.rotation.y).add(J.m.position); V.burst(o.x, o.y, o.z, 1, 0xfff0b0, 0.7, 0.022, 0.9, 0.3); }
    }
  }
  window.City = { yard, roof, cases, rays, tick, reset, GLASS };
})();

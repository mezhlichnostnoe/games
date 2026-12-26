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
  const blank = () => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); return c; };
  const waits = [];
  function paint(src, cut) {
    const t = new T.Texture(blank()); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = small ? 1 : 4; t.needsUpdate = true;
    const im = new Image(), done = new Promise(ok => { im.onload = im.onerror = ok; }); im.src = src;
    t.ready = done.then(() => {
      if (!im.width) { console.error('краска не открылась'); return; }
      let pic = im; if (cut < 1) { pic = document.createElement('canvas'); pic.width = im.width * cut; pic.height = im.height * cut; pic.getContext('2d').drawImage(im, 0, 0, pic.width, pic.height); }
      t.dispose(); t.image = pic; t.needsUpdate = true;
    }); waits.push(t.ready); return t;
  }
  const atlas = paint(A.atlas, small ? 0.5 : 1);

  // ---------- Разбор ----------
  const store = {};
  function open(n) {
    if (store[n]) return store[n];
    const d = D[n], s = atob(d.d), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); d.d = '';
    const N = d.n, q = new Uint16Array(u8.buffer, 0, N * 3), nq = new Int8Array(u8.buffer, N * 6, N * 3), uvAt = N * 9, dv = new DataView(u8.buffer), rig = !!d.bones;
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), at = d.at || [0, 0, 1, 1];
    for (let i = 0; i < N * 3; i++) { pos[i] = d.lo[i % 3] + q[i] / 65535 * d.span[i % 3]; nor[i] = nq[i] / 127; }
    for (let i = 0; i < N; i++) { uv[i * 2] = at[0] + dv.getUint16(uvAt + i * 4, true) / 65535 * at[2]; uv[i * 2 + 1] = at[1] + (1 - dv.getUint16(uvAt + i * 4 + 2, true) / 65535) * at[3]; }
    let o = uvAt + N * 4, si, sw; if (rig) { si = u8.slice(o, o + N * 4); sw = u8.slice(o + N * 4, o + N * 8); o += N * 8; } o = Math.ceil(o / 4) * 4;
    const I = d.wide ? Uint32Array : Uint16Array, idx = new I(u8.buffer, o, d.solid + d.glow); o = Math.ceil((o + idx.byteLength) / 4) * 4;
    const attr = { position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 3), uv: new T.BufferAttribute(uv, 2) };
    if (rig) { attr.boneAt = new T.BufferAttribute(si, 4); attr.boneBy = new T.BufferAttribute(sw, 4, true); } else attr.color = new T.BufferAttribute(new Float32Array(N * 3).fill(1), 3);
    const part = (a, b) => { if (!b) return null; const g = new T.BufferGeometry(); for (const k in attr) g.setAttribute(k, attr[k]); g.setIndex(new T.BufferAttribute(idx.slice(a, a + b), 1)); return g; };
    const r = store[n] = { d, solid: part(0, d.solid), glow: part(d.solid, d.glow) };
    if (rig) r.poses = new Uint16Array(u8.buffer.slice(o, o + d.rows * d.bones.length * 24));
    return r;
  }
  // Готовая неподвижная модель: { solid, glow, ...точки из мастерской }
  const LOST = ['d', 'n', 'lo', 'span', 'at', 'wide', 'img', 'clips', 'rows', 'heads', 'bones'];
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
    if (kits[n]) return kits[n]; const r = open(n), w = r.d.bones.length * 3, tex = new T.DataTexture(r.poses, w, r.d.rows, T.RGBAFormat, T.HalfFloatType); tex.needsUpdate = true;
    const map = paint(r.d.img, 1);
    const k = kits[n] = { ...r, tex, map, solidMat: bones(new T.MeshLambertMaterial({ map }), tex), glowMat: bones(new T.MeshBasicMaterial({ map, fog: false }), tex), shade: bones(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), tex) };
    return k;
  }
  const one = new T.Color(1, 1, 1);
  // cap существ одной породы одним вызовом отрисовки. set(i, матрица, движение, секунды, цвет, видны ли глаза)
  class Pack {
    constructor(n, cap = 1) {
      const k = this.kit = kit(n); this.cap = cap; this.clips = k.d.clips; this.pose = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.pose.setUsage(T.DynamicDrawUsage); this.o = new T.Group();
      const make = (geo, mat) => { const g = new T.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.setIndex(geo.index); g.setAttribute('pose', this.pose); const im = new T.InstancedMesh(g, mat, cap); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; for (let i = 0; i < cap; i++) { im.setMatrixAt(i, new T.Matrix4()); im.setColorAt(i, one); } this.o.add(im); return im; };
      this.body = make(k.solid, k.solidMat.clone()); bones(this.body.material, k.tex); this.body.castShadow = this.body.receiveShadow = true; this.body.customDepthMaterial = k.shade;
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
      const c = g.clip && g.clip !== 'idle' ? g.clip : null, k = min(1, g.speed / 3); g.run = ((g.run || 0) + dt * min(1.6, g.speed / 5));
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
  const SKY = { snow: { up: [6.4, 7.4, 8.6], all: [0.95, 1, 1.1], from: 0.45 }, burn: { up: [0.7, 0.55, 0.5], all: [0.86, 0.74, 0.7], from: 0.2 }, swamp: { up: [1.1, 2.3, 0.9], all: [0.82, 1, 0.84], from: 0.35 }, dead: { up: [1.7, 1.25, 2.5], all: [0.92, 0.85, 1.05], from: 0.35 } };
  function weather(geo, loc) {
    const w = SKY[loc]; if (!w) return geo; const g = new T.BufferGeometry(), nor = geo.attributes.normal, pos = geo.attributes.position, c = new Float32Array(nor.count * 3); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
    for (let i = 0; i < nor.count; i++) { const y = pos.getY(i), patch = 0.72 + 0.28 * Math.sin(pos.getX(i) * 1.7 + pos.getZ(i) * 2.3), k = min(1, max(0, (nor.getY(i) - w.from) / 0.25)) * patch * min(1, max(0, (y - 0.12) * 4)); for (let j = 0; j < 3; j++) c[i * 3 + j] = w.all[j] * (1 - k) + w.up[j] * k; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
  }
  const wood = (loc, plain) => { const o = {}; for (const k of ['tree', 'snag', 'rock']) o[k] = has(loc + '_' + k) ? still(loc + '_' + k) : plain[k]; return o; };
  if (M.workshop && has('larmor1')) { const was = M.workshop.locoArmor; M.workshop.locoArmor = n => (has('larmor' + n) ? still('larmor' + n) : was(n)); }

  const sheets = {}, sheet = n => sheets[n] || (A.ground && A.ground[n] ? (sheets[n] = paint(A.ground[n], 1), sheets[n].wrapS = sheets[n].wrapT = T.RepeatWrapping, sheets[n]) : null);

  // Несколько неподвижных моделей одним куском: [имя, { x, y, z, ry, sx, sy, sz, c }]. Из камней так сложены скалы.
  function pile(list) {
    const pos = [], nor = [], uv = [], col = [], idx = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), nm = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
    for (const [n, o] of list) {
      const r = still(n); m.compose(new T.Vector3(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, 0)), new T.Vector3(o.sx, o.sy, o.sz)); nm.getNormalMatrix(m); c.set(o.c || '#fff');
      for (const g of [r.solid, r.glow]) {
        if (!g) continue; const at = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); uv.push(U.getX(i), U.getY(i)); col.push(c.r, c.g, c.b); }
        for (const i of g.index.array) idx.push(at + i);
      }
    }
    const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
  }
  window.Arts = { pile, weather, sheet, has, still, old, atlas, Pack, ready: Promise.all(waits), waits, person, live, wood, bones };
})();

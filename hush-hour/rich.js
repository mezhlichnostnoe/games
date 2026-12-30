// Модели из Blender (meshes.js, собираются в art/): распаковка, перекраска, общая картинка с тенями и рисунком материалов, расстановка по дому.
(function () {
  'use strict';
  const T = window.THREE, D = window.MESH, off = /[?&]look=old\b/.test(location.search), on = !!D && !off, TOP = 1.6, raws = {}, geos = {}, maps = [], Pack = window.Pack; let gl = null; const wait = [], pics = [];
  const dec = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), LUT = Float32Array.from({ length: 256 }, (_, i) => dec(i / 255));

  // Распаковка deflate без ожидания: вещь нужна сразу, пока строится дом.
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function tree(len) { const cnt = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + cnt[i - 1]; for (let i = 0; i < len.length; i++) if (len[i]) sym[at[len[i]]++] = i; return { cnt, sym }; }
  let fixed = null;
  function inflate(src, p, out) {
    let buf = 0, nb = 0, o = 0; const bits = n => { while (nb < n) { buf |= src[p++] << nb; nb += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; nb -= n; return v; }, code = t => { let c = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { if (!nb) { buf = src[p++]; nb = 8; } c |= buf & 1; buf >>>= 1; nb--; const n = t.cnt[l]; if (c - first < n) return t.sym[idx + c - first]; idx += n; first = (first + n) << 1; c <<= 1; } throw new Error('deflate'); };
    for (let last = 0; !last;) { last = bits(1); const type = bits(2); if (!type) { buf = nb = 0; const n = src[p] | (src[p + 1] << 8); p += 4; out.set(src.subarray(p, p + n), o); p += n; o += n; continue; } let L, Q;
      if (type === 1) { if (!fixed) { const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); fixed = [tree(l), tree(new Uint8Array(30).fill(5))]; } [L, Q] = fixed; }
      else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3); const C = tree(cl), l = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = code(C); if (s < 16) { l[i++] = s; continue; } const v = s === 16 ? l[i - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) l[i++] = v; } L = tree(l.subarray(0, hl)); Q = tree(l.subarray(hl)); }
      for (;;) { const s = code(L); if (s < 256) { out[o++] = s; continue; } if (s === 256) break; const n = LB[s - 257] + bits(LE[s - 257]), d = code(Q), back = DB[d] + bits(DE[d]); for (let i = 0; i < n; i++, o++) out[o] = out[o - back]; } }
    return out;
  }
  const VOID = { n: 3, pos: new Float32Array(9), nor: new Float32Array(9), uv: new Float32Array(6), pi: new Uint16Array(3), pal: new Uint8Array(5), np: 1, idx: new Uint16Array(3) }; // вместо вещи, которую ещё не загрузили
  // Вещь без цвета: точки, нормали, место на картинке, номера красок. Цвет подставляется при расстановке.
  const note = window.USES; // для qa/helpers/uses.cjs: какие модели и полы кому нужны
  function raw(k) {
    if (note) note.add(k); if (raws[k]) return raws[k]; const q = D.at[k]; if (!Pack.has(q.f)) { console.warn('модель не загружена', k); Pack.load(q.f); return VOID; } const n = q.v, ni = q.i, B = inflate(Pack.bytes(q.f), q.o, new Uint8Array(ni * 2 + n * 14 + q.p * 5)); let p = 0; const plane = m => { const a = new Uint16Array(m); for (let i = 0; i < m; i++) a[i] = B[p + i] | (B[p + m + i] << 8); p += m * 2; return a; }, un = a => { let v = 0; const r = new Int32Array(a.length); for (let i = 0; i < a.length; i++) { const z = a[i]; v += z & 1 ? -((z + 1) >> 1) : z >> 1; r[i] = v; } return r; };
    const ic = plane(ni), idx = new Uint16Array(ni); for (let i = 0, top = 0; i < ni; i++) { const c = ic[i]; idx[i] = top - c; if (!c) top++; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), [W, H] = D.sizes[q.g || 0], shift = 2 * Math.min(3, q.g || 0); for (let a = 0; a < 3; a++) { const v = un(plane(n)); for (let i = 0; i < n; i++) pos[i * 3 + a] = q.lo[a] + v[i] / 16383 * q.d[a]; } const u = un(plane(n)), v = un(plane(n)); for (let i = 0; i < n; i++) { uv[i * 2] = (u[i] / 8 + q.a[0]) / W + shift; uv[i * 2 + 1] = (v[i] / 8 + q.a[1]) / H; }
    for (let i = 0; i < n; i++) { let x = B[p + i] / 127.5 - 1, y = B[p + n + i] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; } p += n * 2;
    const pi = plane(n), pal = B.slice(p, p + q.p * 5); return (raws[k] = { n, pos, nor, uv, pi, pal, np: q.p, idx: k === 'column' ? hollow(idx, pos) : idx });
  }
  // Желобки колонны — отдельные трубки. Их половина, утопленная внутрь ствола, видна на срезе полосами, поэтому такие грани выбрасываем.
  function hollow(idx, P) {
    const r = []; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, x = (P[a] + P[b] + P[c]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3, uy = P[b + 1] - P[a + 1], vy = P[c + 1] - P[a + 1], nx = uy * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * vy, nz = (P[b] - P[a]) * vy - uy * (P[c] - P[a]); if (y > 0.34 && y < 2.36 && nx * x + nz * z < 0) continue; r.push(idx[i], idx[i + 1], idx[i + 2]); }
    return new Uint16Array(r);
  }
  // Краски вещи. c — замена цветов { было: стало } из данных дома.
  function paint(g, c) { const a = new Float32Array(g.np * 5); for (let i = 0; i < g.np; i++) { let h = (g.pal[i * 5] << 16) | (g.pal[i * 5 + 1] << 8) | g.pal[i * 5 + 2]; if (c && c[h] !== undefined) h = c[h]; a[i * 5] = LUT[h >> 16]; a[i * 5 + 1] = LUT[(h >> 8) & 255]; a[i * 5 + 2] = LUT[h & 255]; a[i * 5 + 3] = g.pal[i * 5 + 4] / 100; a[i * 5 + 4] = g.pal[i * 5 + 3]; } return a; }
  // Картина слеплена с началом в центре, а добыча стоит на своей нижней кромке и чуть меньше.
  const FIT = { gpic0: [0.76, 0.34], gpic1: [0.76, 0.34], gpic2: [0.76, 0.34], gpic3: [0.76, 0.34] };
  function geo(k, c) {
    const id = c ? k + JSON.stringify(c) : k; if (geos[id]) return geos[id]; const g = raw(k), fit = FIT[k], pos = fit ? Float32Array.from(g.pos, (v, i) => v * fit[0] + (i % 3 === 1 ? fit[1] : 0)) : g.pos, n = g.n, a = paint(g, c), col = new Float32Array(n * 3), ex = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const w = g.pi[i] * 5; col[i * 3] = a[w]; col[i * 3 + 1] = a[w + 1]; col[i * 3 + 2] = a[w + 2]; ex[i * 3] = a[w + 3]; ex[i * 3 + 1] = a[w + 4]; ex[i * 3 + 2] = -1; }
    const o = new T.BufferGeometry(); for (const [name, b, s] of [['position', pos, 3], ['normal', g.nor, 3], ['color', col, 3], ['ext', ex, 3], ['uv', g.uv, 2]]) o.setAttribute(name, new T.BufferAttribute(b, s)); o.setIndex(new T.BufferAttribute(g.idx, 1)); o.userData.keep = o.userData.rich = true; o.userData.k = k; return g === VOID ? o : (geos[id] = o);
  }

  // Картинка приходит чуть позже геометрии: до этого вещи просто без теней.
  const came = {};
  function atlas(pg = 0) { if (maps[pg]) return maps[pg]; const im = new Image(), map = maps[pg] = new T.Texture(), src = 'atlas' + (pg ? pg + 1 : ''); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; im.onload = async () => { try { map.image = await createImageBitmap(im, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); map.flipY = false; } catch { map.image = im; } if (maps[pg] !== map) return; map.needsUpdate = true; if (gl) gl.initTexture(map); came[pg] = true; for (const f of late.splice(0)) f(); if (!pg || pg > 2) { pics[pg] = im; for (const f of wait.splice(0)) f(); } }; Pack.after([src], () => { if (maps[pg] === map) im.src = Pack.url(src); }); return map; }
  // У каждого места в городе своя страница картинки. На видеокарте живёт только одна: при смене дома прошлая убирается.
  // Рисунок картины живёт не в красках, а на своей странице общей картинки. Когда страница пришла, можно снимать значок.
  const late = [], onPage = (k, f) => { if (!on || !D.at[k]) return; const pg = D.at[k].g || 0, run = () => (came[pg] ? f(maps[pg], 2 * Math.min(3, pg)) : late.push(run)); run(); };
  const BOOK = { value: null }, pages = k => { const i = (D && D.books || []).indexOf(k); return i < 0 ? 0 : 3 + i; };
  // Модели других мест из памяти убираются: при возвращении они снова распакуются из своей пачки.
  function forget(id) { const own = new Set([...(D.need.menu || []), ...(D.need[id] || [])]); for (const k in raws) if (!own.has(D.at[k].f)) delete raws[k]; for (const q in geos) if (!own.has(D.at[geos[q].userData.k].f)) { geos[q].dispose(); delete geos[q]; } }
  function book(id) { if (on && D.need[id]) forget(id); const pg = pages(id); if (!on || !pg) return; for (let i = 3; i < 3 + D.books.length; i++) if (i !== pg && maps[i]) { maps[i].dispose(); maps[i] = pics[i] = null; } BOOK.value = atlas(pg); }
  const booked = id => { const pg = pages(id); return !on || !pg || !!pics[pg]; };
  // Пока открыто меню, картинка распаковывается и уходит на видеокарту, чтобы вход в дом не замирал.
  const warm = r => { gl = r; if (on) { atlas(); atlas(1); atlas(2); } };
  const turn = o => (o.ry === undefined ? (o.a || 0) * Math.PI / 2 : o.ry);
  // Мягкие тени вещей на полу: штампы из общей картинки поверх карты теней. S — точек на метр.
  function stamp(g, S, list, done) { atlas(); const leaf = k => { const p = D.at[k].g || 0; return p > 2 ? p : 0; }, need = [...new Set(list.filter(o => D.at[o.k] && D.at[o.k].s).map(o => leaf(o.k)))], run = () => { if (need.some(p => !pics[p])) { wait.push(run); return; } const all = need.map(p => pics[p]); g.save(); g.globalCompositeOperation = 'multiply'; for (const o of list) { const s = D.at[o.k] && D.at[o.k].s; if (!s) continue; const r = turn(o), c = Math.cos(r) * S, q = Math.sin(r) * S, X = o.sx || 1, Z = o.sz || 1; g.setTransform(c * X, -q * X, q * Z, c * Z, o.x * S, o.z * S); for (let i = 0; i < 2; i++) g.drawImage(all[need.indexOf(leaf(o.k))], s[0], s[1], s[2], s[3], s[4], s[5], s[6] - s[4], s[7] - s[5]); } g.restore(); done(); }; run(); }
  // Бесшовная картинка пола из meshes.js.
  function floor(k) { if (note) note.add('floors.' + k); const im = new Image(), t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; im.onload = () => { t.needsUpdate = true; }; im.src = Pack.url('floors.' + k); return t; }
  // Карта неровностей того же пола: r и g — наклон, b — высота.
  const bumps = {}; function bump(k) { if (!on || !D.img['bumps.' + k]) return null; if (note) note.add('bumps.' + k); if (bumps[k]) return bumps[k]; const im = new Image(), t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = 8; im.onload = () => { t.needsUpdate = true; }; im.src = Pack.url('bumps.' + k); return (bumps[k] = t); }
  // Много вещей → одна сетка. Каждая: { k, x, y, z, a — четверть оборота или угол ry, sx, sy, sz — растяжение, c — замена цветов, wz — координата стены }.
  function merge(list) {
    const src = list.map(o => raw(o.k)), nv = src.reduce((s, g) => s + g.n, 0), ni = src.reduce((s, g) => s + g.idx.length, 0), out = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), color: new Float32Array(nv * 3), ext: new Float32Array(nv * 3), uv: new Float32Array(nv * 2) }, idx = new Uint32Array(ni); let v = 0, t = 0;
    list.forEach((o, q) => { const g = src[q], n = g.n, P = g.pos, N = g.nor, A = paint(g, o.c), r = turn(o), c = Math.cos(r), s = Math.sin(r), X = o.sx || 1, Y = o.sy || 1, Z = o.sz || 1, wz = o.wz === undefined ? -1 : o.wz;
      const F = o.fit, soft = (q, a, b) => { const k = Math.max(0.08, q < 0 ? -a : b); return k > 2 ? q : k * Math.tanh(q / k); }; // листья цветка сминаются о стену, а не проходят сквозь неё
      for (let i = 0; i < n; i++) { const j = i * 3, w = (v + i) * 3, e = g.pi[i] * 5; let px = P[j] * X * c + P[j + 2] * Z * s, pz = -P[j] * X * s + P[j + 2] * Z * c; if (F && P[j + 1] > 0.32) { px = soft(px, F[0], F[1]); pz = soft(pz, F[2], F[3]); } out.position[w] = px + o.x; out.position[w + 1] = P[j + 1] * Y + (o.y || 0); out.position[w + 2] = pz + o.z; out.normal[w] = N[j] * c + N[j + 2] * s; out.normal[w + 1] = N[j + 1]; out.normal[w + 2] = -N[j] * s + N[j + 2] * c; out.color[w] = A[e]; out.color[w + 1] = A[e + 1]; out.color[w + 2] = A[e + 2]; out.ext[w] = A[e + 3]; out.ext[w + 1] = A[e + 4]; out.ext[w + 2] = wz; }
      out.uv.set(g.uv, v * 2); const I = g.idx; for (let i = 0; i < I.length; i++) idx[t + i] = I[i] + v; v += n; t += I.length; });
    const g = new T.BufferGeometry(); for (const k in out) g.setAttribute(k, new T.BufferAttribute(out[k], k === 'uv' ? 2 : 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
  }
  // Вещи со второй и третьей страницы картинки помечены сдвигом u на 2 и на 4: материал один, а листов три.
  const mat = (def, o) => { const m = window.Paint.lit(Object.assign({ RICH: 1 }, def), Object.assign({ map: atlas(), color: new T.Color(TOP, TOP, TOP) }, o)); m.userData.u.uMap2 = { value: atlas(1) }; m.userData.u.uMap3 = { value: atlas(2) }; m.userData.u.uMap4 = BOOK; return m; };
  const has = k => on && !!D.at[k];

  // ---------- что из игры какой вещью стало ----------
  // Мебель растягивается под место в доме: ширина и глубина образца.
  const SIZE = { counter: [3.2, 0.65], fridge: [0.8, 0.75], fridge2: [1, 0.75], table: [1.8, 1], tvstand: [2.4, 0.5], sofa: [2.2, 1], bookcase: [1.4, 0.4], lowshelf: [1.8, 0.4], island: [2.2, 0.9], sink: [0.7, 0.55], shower: [1.1, 0.85], tub: [1.7, 0.8], desk: [1.5, 0.7], closet: [1.3, 0.65], wardrobe: [1.4, 0.7], dresser: [1.6, 0.5], nightstand: [0.5, 0.5], bed: [2, 2.3], phonetable: [0.8, 0.4], safe: [0.8, 0.6], washer: [0.65, 0.65], fireplace: [1.8, 0.5], pooltable: [2.4, 1.4], winerack: [1.4, 0.45], boiler: [0.9, 0.7], clock: [0.5, 0.35], vitrine: [2, 0.5], bench: [3, 0.7], pedestal: [0.8, 0.8], gardenset: [2, 1.6], costumes: [1.4, 0.6], chester: [2.2, 1], retro: [2.2, 1], cloud: [2.2, 1], goldtable: [1.4, 0.6], cratetable: [1.4, 0.6], glowtable: [1.4, 0.6], marblefire: [1.8, 0.5], jcounter: [2, 0.8], jtower: [0.8, 0.8], jwall: [2, 0.4], jtill: [1.6, 0.8], jbench: [1.6, 0.8], jpress: [0.8, 0.6], jkiln: [0.8, 0.8], jdepot: [2, 0.4], jshow: [2, 0.6] };
  // Родня: новые диваны и кресла красятся по таблицам обычных.
  const KIN = { chester: 'sofa', retro: 'sofa', cloud: 'sofa', wing: 'armchair', beanbag: 'armchair', rocker: 'armchair', recliner: 'armchair' };
  // Узкий вариант той же вещи запечён отдельно: растянутые инструменты и костюмы выглядят кривыми. [имя, ширина, от какой ширины брать обычный]
  const SLIM = { bench: ['f_bench2', 1.7, 2.3], costumes: ['f_costumes2', 0.8, 1.1] };
  // Краски из таблицы перекраски → краски модели, где они отличаются.
  const SAME = { sofa: [0x24607c, 0x2f7f9c, 0x173f55, 0xf0b13c, 0xc8483c], armchair: [0xb57a1e, 0xe0a233, 0x7f5212, 0x2c5f80] };
  const skin = (k, s) => { k = KIN[k] || k; const S = window.Models.skins[k]; if (!S || !s || !S[s]) return undefined; const c = {}; (SAME[k] || S.base).forEach((h, i) => { if (S[s][i] !== undefined) c[h] = S[s][i]; }); return c; };
  const tint = (h, k) => new T.Color(h).multiplyScalar(k).getHex(), LOOT = { bigtv: 1, console: 1, vr: 1 }; for (const k of 'crown skull goldmic belt cup3 foilhat radio orb pocket cuckoo vase bustg ingot collar rings bracelet pearls moongem egg scales swatch goldphone vacuum gamepc hoverb printer3 smartfridge bigspk projector vinyl proto goldrock spacehelm satell rover moonrock chip brief bigcoin award cradle goldclub bonsai mask scarab ankh amphora dinoegg helmet chalice amethyst meteorite catstat papyrus ammonite pigold goldbars coinsack cashbrick bonds gemtray goldscale elephant gramoph samovar violin chessset typewr rockhorse dragvase stampbook sailship comic retrocam carpetr teaset ducks plunger sockbox catalog gpic0 gpic1 gpic2 gpic3'.split(' ')) if (has(k)) LOOT[k] = 1; // эти слеплены в Blender целиком
  // Вещь дома → описание для merge.
  function thing(t) { const e = SLIM[t.k], W = t.a % 2 ? t.r[3] - t.r[1] : t.r[2] - t.r[0]; if (e && W < e[2] && has(e[0])) return { k: e[0], x: (t.r[0] + t.r[2]) / 2, z: (t.r[1] + t.r[3]) / 2, a: t.a, sx: W / e[1], sz: 1, c: skin(t.k, t.s) }; const k = has(t.k) ? t.k : has('f_' + t.k) ? 'f_' + t.k : has('y_' + t.k) ? 'y_' + t.k : null; if (!k) return null; const w = t.r[2] - t.r[0], d = t.r[3] - t.r[1], s = SIZE[t.k]; return { k, x: (t.r[0] + t.r[2]) / 2, z: (t.r[1] + t.r[3]) / 2, a: t.a, sx: s ? (t.a % 2 ? d : w) / s[0] : 1, sz: s ? (t.a % 2 ? w : d) / s[1] : 1, c: skin(t.k, t.s) }; }
  const loot = k => k === 'ledger' ? loot('catalog') : (LOOT[k] ? has(k) && k : has('l_' + k) && 'l_' + k) || null;
  const paints = (D && D.paints) || {}; for (const p of window.TOOLS.paints) if (p.id !== 'teal' && !paints[p.id]) paints[p.id] = { 0x2f6f80: p.c[0], 0x3f8a99: p.c[1], 0xf2b23e: p.c[2] }; // краски за награды не запечены, их набираем из тех же трёх цветов
  window.Rich = { on, book, booked, onPage, has, geo, merge, mat, stamp, floor, bump, warm, thing, loot, skin, tint, paints, raw };
})();

// Зелень: кроны, кусты, трава, плющ и опавшие листья из картинок веток (art/flora.py). Каждая карточка — ветка целиком, поэтому крона пышная, а точек мало.
(function () {
  'use strict';
  const T = window.THREE, R = window.Rich, D = window.MESH, on = R.on && !!(D && D.img.flora), COLS = 4, ROWS = 3, TWIG = 0, TWIG2 = 1, PINE = 2, BOX = 3, GRASS = 4, MEADOW = 5, IVY = 6, BED = 7, BLOOM = 8, FALLEN = 9, MOSS = 10, FERN = 11; let map = null;
  const rand = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647), V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  function sheet() { if (map) return map; const im = new Image(); map = new T.Texture(); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; im.onload = () => { map.image = im; map.needsUpdate = true; }; im.src = window.Pack.url('flora'); return map; }
  const cell = (i, m = 0.006) => { const u = (i % COLS) / COLS, v = 1 - (Math.floor(i / COLS) + 1) / ROWS; return [u + m, v + m, u + 1 / COLS - m, v + 1 / ROWS - m]; };
  // Набор карточек одной сеткой. sway — насколько вершину качает ветер.
  class Leaves {
    constructor() { this.wz = -1; this.p = []; this.n = []; this.c = []; this.u = []; this.e = []; this.i = []; }
    // Карточка: низ в точке b, вдоль up и right, нормали считает nf(точка), яркость — cf(высота 0…1).
    card(b, up, right, k, nf, cf, sway = [0, 1], flip = false) {
      const o = this.p.length / 3, [u0, v0, u1, v1] = cell(k); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const s = i - 0.5, x = b.x + up.x * j + right.x * s, y = b.y + up.y * j + right.y * s, z = b.z + up.z * j + right.z * s, n = nf(x, y, z), c = cf(j, y); this.p.push(x, y, z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.u.push((i ^ flip) ? u1 : u0, j ? v1 : v0); this.e.push(0, sway[j], this.wz); }
      this.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
    // Крона из шаров-облаков: ветки снаружи смотрят от середины, внутри темнее, сверху светлее.
    crown(cx, cy, cz, blobs, n, size, kinds, tint, r, low = 0.4) {
      const all = blobs.reduce((s, b) => s + b[3] ** 2, 0); let lo = 1e9, hi = -1e9; for (const b of blobs) { lo = Math.min(lo, b[1] - b[3]); hi = Math.max(hi, b[1] + b[3]); } const C = V(0, (lo * 0.6 + hi * 0.4), 0);
      blobs.forEach((b, q) => { const k = Math.round(n * b[3] ** 2 / all), B = V(b[0], b[1], b[2]); for (let i = 0; i < k; i++) {
        const t = (i + 0.5) / k, y = 1 - 1.86 * t, h = Math.sqrt(Math.max(0, 1 - y * y)), f = i * 2.39996 + q * 1.7, d = V(Math.cos(f) * h, y, Math.sin(f) * h), rr = b[3] * (0.62 + 0.4 * r()), p = B.clone().addScaledVector(d, rr); if (blobs.some((e, m) => m !== q && p.distanceTo(V(e[0], e[1], e[2])) < e[3] * 0.62)) continue;
        const s = size * (0.8 + 0.45 * r()), tilt = V(r() - 0.5, r() * 0.7 - 0.1, r() - 0.5).multiplyScalar(1.1), face = d.clone().add(tilt).normalize(), a = V(r() - 0.5, r() * 0.9, r() - 0.5).addScaledVector(d, 0.35), right = a.cross(face).normalize(), up = face.clone().cross(right).normalize().negate(), out = p.clone().sub(C).length(), hh = (p.y - lo) / (hi - lo), br = (0.42 + 0.5 * hh + 0.24 * (rr / b[3] - 0.62) / 0.4) * (0.86 + 0.28 * r()), col = tint(r, hh); void out;
        const base = p.clone().addScaledVector(up, -s * 0.5); base.x += cx; base.y += cy; base.z += cz; this.card(base, up.multiplyScalar(s), right.multiplyScalar(s), kinds[(i * 7 + q) % kinds.length], (x, yy, z) => V(x - cx - b[0] * 0.75, (yy - cy - b[1] * 0.8) + 0.18, z - cz - b[2] * 0.75).normalize(), () => [col[0] * br, col[1] * br, col[2] * br], [0.35, 1], r() < 0.5); } });
    }
    tree(x, z, s, i, paint) {
      const r = rand(101 + i * 77 + Math.round(x * 13 + z * 7)); for (let q = 0; q < 4; q++) r(); const warm = (i * 5) % 7 === 3, k = i % 3, B = [[0, 2.9, 0, 1.05]]; for (let q = 0; q < 6; q++) { const a = q * 1.047 + r() * 0.5, d = 0.85 + r() * 0.3; B.push([Math.sin(a) * d, 2.35 + (q % 3) * 0.42 + r() * 0.2, Math.cos(a) * d, 0.62 + r() * 0.2]); }
      const tint = paint ? (r2, h) => paint(r2, h, i) : (r2, h) => (warm ? [1.35 + r2() * 0.5, 0.74 + r2() * 0.2, 0.34] : [0.78 + 0.4 * r2() + h * 0.1, 0.96 + r2() * 0.16, 0.72 + r2() * 0.2]); this.crown(x, 0, z, B.map(b => b.map(v => v * s)), 340, 0.72 * s, k ? [TWIG2, TWIG] : [TWIG, TWIG, TWIG2], tint, r, 0.4); return { k: 'bole', x, z, ry: i * 1.9 + x, sx: s, sy: s, sz: s };
    }
    pine(x, z, s, i, paint) {
      const pc = paint ? paint(rand(9 + i * 7), 0.5, i) : [1, 1, 1], frost = pc[0] > 1.5;
      const r = rand(301 + i * 31), n = 11; for (let q = 0; q < n; q++) { const t = q / (n - 1), y = (0.75 + t * 3.1) * s, L = (1.28 * (1 - t) + 0.24) * s, m = Math.round(9 - t * 4); for (let j = 0; j < m; j++) { const a = (j + 0.5 * (q % 2)) / m * Math.PI * 2 + r() * 0.3, c = Math.cos(a), e = Math.sin(a), dr = 0.32 + 0.2 * r(), up = V(e, -dr, c).normalize().multiplyScalar(L * (0.9 + r() * 0.25)), right = V(c, 0, -e).multiplyScalar(L * 0.95), b0 = 0.4 + 0.45 * t, g = 0.85 + r() * 0.25; this.card(V(x, y, z), up, right, PINE, () => V(e * 0.6, 0.8, c * 0.6), v => { const w = (b0 + 0.38 * v) * g; return frost ? [w * pc[0] * 0.55, w * pc[1] * 0.75, w * pc[2] * 0.42] : [w * 0.95 * pc[0], w * pc[1], w * 0.95 * pc[2]]; }, [0, 0.8], r() < 0.5); } }
      for (let j = 0; j < 3; j++) { const a = j * 1.047, L = 0.8 * s; this.card(V(x, 3.6 * s, z), V(0, L, 0), V(Math.cos(a) * L * 0.6, 0, Math.sin(a) * L * 0.6), PINE, () => V(0, 1, 0), () => [0.95, 1, 0.95], [0.6, 1]); } return { k: 'bolep', x, z, ry: i, sx: s, sy: s, sz: s };
    }
    bush(x, z, s, kind = 0, paint) {
      const r = rand(17 + Math.round(Math.abs(x * 131 + z * 57))); for (let q = 0; q < 3; q++) r(); const B = []; for (let q = 0; q < 4; q++) { const a = q * 1.7 + r(); B.push([Math.sin(a) * 0.24, 0.3 + (q % 2) * 0.12, Math.cos(a) * 0.2, 0.32 + r() * 0.06]); }
      const c = 0.82 + r() * 0.3; this.crown(x, 0, z, B.map(b => b.map(v => v * s)), 74, 0.42 * s, kind === 1 ? [BLOOM, BLOOM, BOX] : kind === 2 ? [TWIG2] : [BOX], r2 => { if (paint) { const q = paint(r2, 0.5, 0); return [q[0] * c, q[1], q[2]]; } return [c * (0.8 + r2() * 0.3), 0.96, 0.74 + r2() * 0.2]; }, r);
    }
    // Пучок: карточки крест-накрест, чуть развалены. h — высота, w — ширина.
    tuft(x, y, z, h, w, k, tint, r, n = 3, spread = 0.35) {
      const a0 = r() * 3.14; for (let j = 0; j < n; j++) { const a = a0 + j * Math.PI / n, c = Math.cos(a), s = Math.sin(a), l = (r() - 0.5) * spread, t = 0.86 + r() * 0.28; this.card(V(x + s * l * 0.1, y, z + c * l * 0.1), V(s * l * h, h, c * l * h), V(c * w, 0, -s * w), k, () => UP, v => { const g = (v ? 1.12 : 0.5) * t; return [tint[0] * g, tint[1] * g, tint[2] * g]; }, [0, 1], r() < 0.5); }
    }
    // Лежит на земле: листья, мох, папоротник.
    flat(x, y, z, w, k, a, g = 1, dome = 0) { const c = Math.cos(a) * w, s = Math.sin(a) * w, b = V(x + s / 2, y, z + c / 2); this.card(b, V(-s, dome, -c), V(c, 0, -s), k, () => UP, () => [g, g, g], [0, 0]); }
    // Стена плюща: прямоугольник на стене, нормаль (nx, nz).
    ivy(x, y, z, w, h, nx, nz, r) { const X = -nz, Z = nx, n = Math.max(1, Math.round(w / 0.7)), m = Math.max(1, Math.round(h / 0.7)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i + 0.5) / n - 0.5 + (r() - 0.5) * 0.2 / n, top = 1 - Math.abs(u) * 0.9 - r() * 0.25; if ((j + 0.5) / m > top) continue; for (let q = 0; q < 2; q++) { const s = 0.98 + r() * 0.3, d = 0.03 + q * 0.055 + r() * 0.03, px = x + X * u * w + nx * d, pz = z + Z * u * w + nz * d, py = y + j / m * h - 0.05, g = 0.72 + 0.42 * q * (0.8 + r() * 0.3); this.card(V(px, py, pz), V(nx * 0.06, s, nz * 0.06), V(X * s, 0, Z * s), IVY, () => V(nx, 0.5, nz).normalize(), () => [g * 0.74, g * 0.76, g * 0.5], [0, 0.15], r() < 0.5); } } }
    build() { const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['ext', this.e, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s)); g.setIndex(new T.BufferAttribute(new Uint32Array(this.i), 1)); return g; }
    get size() { return this.i.length / 6; }
  }
  const mat = (def, o) => window.Paint.lit(Object.assign({ FOLI: 1 }, def), Object.assign({ map: sheet(), side: T.DoubleSide, alphaTest: 0.5, alphaToCoverage: true }, o));
  window.Flora = { on, Leaves, mat, sheet, rand, K: { TWIG, TWIG2, PINE, BOX, GRASS, MEADOW, IVY, BED, BLOOM, FALLEN, MOSS, FERN } };
})();

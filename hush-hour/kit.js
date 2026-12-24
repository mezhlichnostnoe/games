// Конструктор моделей: много простых тел → одна геометрия. Цвет, свечение (glow) и рисунок (pat) лежат в вершинах.
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), nm = new T.Matrix3(), v = new T.Vector3();

  // Коробка со скруглёнными рёбрами: на гранях появляются блики.
  function rounded(w, h, d, r) {
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, edge = 0.5 - 1e-6;
    r = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
      // середина грани остаётся плоской, края уходят в скругление
      v.set(Math.abs(x) >= edge ? sx : 0, Math.abs(y) >= edge ? sy : 0, Math.abs(z) >= edge ? sz : 0).normalize();
      P.setXYZ(i, (w / 2 - r) * sx + v.x * r, (h / 2 - r) * sy + v.y * r, (d / 2 - r) * sz + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }

  // Подушка: шар, растянутый к углам.
  function cushion(w, h, d, sq = 0.45) { const g = new T.SphereGeometry(1, Math.max(w, d) > 0.6 ? 26 : 18, Math.max(w, d) > 0.6 ? 14 : 10), P = g.attributes.position, f = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, f(x, sq) * w / 2, f(y, 0.85) * h / 2, f(z, sq) * d / 2); } g.computeVertexNormals(); return g; }

  // Прядь волос или лист: заострённое тело вдоль +y, кончик изогнут к +z.
  function horn(r, len, bend, leaf) { const g = new T.SphereGeometry(1, leaf ? 8 : 9, 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = (y + 1) / 2, k = Math.sqrt(Math.max(1e-6, 1 - y * y)), q = leaf ? r * Math.sin(PI * Math.min(1, t * 0.96 + 0.02)) ** 0.8 : r * (1 - t) ** 0.62 * Math.min(1, 0.45 + t * 3.2); P.setXYZ(i, P.getX(i) / k * q, t * len, P.getZ(i) / k * q * (leaf ? 0.14 : 0.85) + bend * t * t); } g.computeVertexNormals(); return g; }

  // Пышная крона: шар с буграми, сверху светлее.
  function puff(r, seed) { const g = new T.SphereGeometry(r, r > 0.5 ? 20 : 13, r > 0.5 ? 14 : 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r, k = 0.93 + 0.17 * Math.abs(Math.sin(x * 4.1 + seed) * Math.sin(y * 4.6 + seed * 2) + Math.sin(z * 4.3 - seed) * 0.6) - 0.05 * Math.sin(x * 9 + y * 7 + z * 8 + seed); P.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); return g; }

  class Builder {
    constructor() { this.parts = []; }
    // o: x y z, rx ry rz, s или sx sy sz, glow — свечение, pat — рисунок для стен, wz — координата стены для среза
    add(geo, color, o = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, s = o.s || 1, n = g.attributes.position.count;
      e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ');
      m.compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), q.setFromEuler(e), new T.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
      if (o.flat) g.computeVertexNormals();
      const P = g.attributes.position, N = g.attributes.normal, tc = o.tint && new T.Color(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ext = new Float32Array(n * 3);
      nm.getNormalMatrix(m); c.set(color);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, i * 3); if (tc && i % 3 === 0) { const j = i; tc.set(o.tint((P.getX(j) + P.getX(j + 1) + P.getX(j + 2)) / 3, (P.getY(j) + P.getY(j + 1) + P.getY(j + 2)) / 3, (P.getZ(j) + P.getZ(j + 1) + P.getZ(j + 2)) / 3)); } (tc || c).toArray(col, i * 3);
        ext[i * 3] = o.glow || 0; ext[i * 3 + 1] = o.pat || 0; ext[i * 3 + 2] = o.wz === undefined ? -1 : o.wz;
      }
      this.parts.push({ pos, nor, col, ext }); return this;
    }
    box(w, h, d, color, o = {}) { return this.add(o.r <= 0.008 ? new T.BoxGeometry(w, h, d) : rounded(w, h, d, o.r || Math.min(0.035, Math.min(w, h, d) * 0.3)), color, o); }
    cyl(a, b, h, n, color, o) { return this.add(new T.CylinderGeometry(a, b, h, n), color, o); }
    ball(r, color, o) { return this.add(new T.SphereGeometry(r, 14, 10), color, o); }
    orb(r, color, o) { return this.add(new T.SphereGeometry(r, r > 0.2 ? 28 : r > 0.12 ? 22 : r > 0.04 ? 14 : r > 0.024 ? 10 : 8, r > 0.2 ? 20 : r > 0.12 ? 14 : r > 0.04 ? 10 : r > 0.024 ? 7 : 5), color, o); }
    lathe(pts, n, color, o) { return this.add(new T.LatheGeometry(pts, n), color, o); }
    pad(w, h, d, color, o) { return this.add(cushion(w, h, d, o && o.sq), color, o); }
    horn(r, len, bend, color, o) { return this.add(horn(r, len, bend, o && o.leaf), color, o); }
    tube(pts, r, color, o) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 4, r, 7), color, o); }
    puff(r, color, o = {}) { const lo = new T.Color(color).multiplyScalar(0.62), hi = new T.Color(color).lerp(new T.Color(0x78d070), 0.24), c2 = new T.Color(); return this.add(puff(r, (o.x || 0) * 3 + (o.y || 0) * 5 + (o.z || 0)), color, Object.assign({ tint: (x, y) => c2.copy(lo).lerp(hi, Math.min(1, Math.max(0, y / r * 0.55 + 0.5))) }, o)); }
    pill(r, len, color, o) { return this.add(new T.CapsuleGeometry(r, len, 4, 10), color, o); }
    rock(r, color, o) { return this.add(new T.IcosahedronGeometry(r, (o && o.det) || 0), color, Object.assign({ flat: true }, o)); }
    ring(r, t, color, o) { return this.add(new T.TorusGeometry(r, t, 6, 18), color, o); }
    prism(w, h, d, color, o) { // двускатная крыша, конёк вдоль x
      const x = w / 2, z = d / 2, V = [[-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0], [x, 0, -z], [-x, 0, -z]], f = [0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3, 5, 4, 1, 5, 1, 0], g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(f.flatMap(i => V[i])), 3)); g.computeVertexNormals(); return this.add(g, color, o);
    }
    paint(from, fn) { for (let i = from; i < this.parts.length; i++) fn(this.parts[i]); return this; }
    build() {
      const n = this.parts.reduce((a, p) => a + p.pos.length, 0), g = new T.BufferGeometry();
      for (const [name, key] of [['position', 'pos'], ['normal', 'nor'], ['color', 'col'], ['ext', 'ext']]) { const a = new Float32Array(n); let at = 0; for (const p of this.parts) { a.set(p[key], at); at += p[key].length; } g.setAttribute(name, new T.BufferAttribute(a, 3)); }
      return g;
    }
    // Собрать часть другого конструктора со сдвигом и поворотом.
    put(other, x, y, z, ry = 0, s = 1) {
      m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), new T.Vector3(s, s, s)); const k = m.clone(); nm.getNormalMatrix(k); const N = nm.clone();
      for (const p of other.parts) {
        const pos = p.pos.slice(), nor = p.nor.slice();
        for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(k).toArray(pos, i); v.fromArray(nor, i).applyMatrix3(N).normalize().toArray(nor, i); }
        this.parts.push({ pos, nor, col: p.col, ext: p.ext });
      }
      return this;
    }
  }
  window.Kit = { make: () => new Builder(), rounded, cushion };
})();

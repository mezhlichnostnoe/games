// Конструктор низкополигональных моделей: много простых тел → одна геометрия с цветом в вершинах (один вызов отрисовки).
(function () {
  'use strict';
  if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // Safari до 15.4: на нём держатся sound.js и noise.js
  const T = window.THREE;
  const q = new T.Quaternion(), e = new T.Euler(), m = new T.Matrix4(), c = new T.Color();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  class Builder {
    constructor() { this.parts = []; }
    // o: x,y,z положение; rx,ry,rz поворот; s или sx,sy,sz масштаб; vary разброс оттенка граней
    add(geo, color, o = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      e.set(o.rx || 0, o.ry || 0, o.rz || 0);
      const s = o.s || 1;
      m.compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), q.setFromEuler(e), new T.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
      g.applyMatrix4(m);
      g.computeVertexNormals();
      const n = g.attributes.position.count, col = new Float32Array(n * 3), vary = o.vary === undefined ? 0.09 : o.vary;
      for (let i = 0; i < n; i += 3) {
        c.set(color).multiplyScalar(1 - vary + rnd() * vary * 2);
        for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
      }
      this.parts.push({ pos: g.attributes.position.array, nor: g.attributes.normal.array, col, kind: o.kind || 0 }); // kind: материал для Arts.rich, 10 камень и лёд
      return this;
    }
    box(w, h, d, color, o) { return this.add(new T.BoxGeometry(w, h, d), color, o); }
    cyl(r1, r2, h, n, color, o) { return this.add(new T.CylinderGeometry(r1, r2, h, n), color, o); }
    cone(r, h, n, color, o) { return this.add(new T.ConeGeometry(r, h, n), color, { kind: 10, ...o }); }
    ball(r, color, o) { return this.add(new T.IcosahedronGeometry(r, 1), color, o); }
    // Глыба: шар, сколотый плоскостями, поэтому каждая своей формы
    rock(r, color, o) {
      const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position, v = new T.Vector3(), cuts = Array.from({ length: 8 }, () => [new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), r * (0.62 + rnd() * 0.25)]);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(1.12 + 0.1 * Math.sin(v.x * 5.1 / r + v.y * 3.7 / r) * Math.sin(v.z * 4.3 / r + 1)); for (const [n, h] of cuts) { const k = v.dot(n) - h; if (k > 0) v.addScaledVector(n, -k * 0.9); } p.setXYZ(i, v.x, v.y, v.z); }
      return this.add(g, color, { kind: 10, ...o });
    }
    ring(r, tube, color, o) { return this.add(new T.TorusGeometry(r, tube, 5, 14), color, o); }
    // Двускатная крыша: ширина по x, высота, глубина по z, конёк вдоль x.
    prism(w, h, d, color, o) {
      const x = w / 2, z = d / 2, g = new T.BufferGeometry();
      const v = [[-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0], [x, 0, -z], [-x, 0, -z]];
      const f = [0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3, 5, 4, 1, 5, 1, 0];
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(f.flatMap(i => v[i])), 3));
      return this.add(g, color, o);
    }
    build() {
      const total = this.parts.reduce((a, p) => a + p.pos.length, 0), g = new T.BufferGeometry();
      for (const [name, key] of [['position', 'pos'], ['normal', 'nor'], ['color', 'col']]) {
        const a = new Float32Array(total);
        let at = 0;
        for (const p of this.parts) { a.set(p[key], at); at += p[key].length; }
        g.setAttribute(name, new T.BufferAttribute(a, 3));
      }
      if (this.parts.some(p => p.kind)) { const mark = new Uint8Array(total / 3 * 4); let at = 0; for (const p of this.parts) for (let i = 0; i < p.pos.length / 3; i++, at += 4) mark[at] = p.kind; g.setAttribute('mark', new T.BufferAttribute(mark, 4)); }
      return g;
    }
  }
  window.Kit = { make: () => new Builder(), rnd };
})();

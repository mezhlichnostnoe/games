// Облегчение кадра без потери вида: невидимые грани, куски дома вне экрана, тени неподвижных вещей.
(function () {
  'use strict';
  const T = window.THREE;
  // Камера всегда смотрит с юга и сверху. Крайние направления от вещи к камере: наклон от 5 до 86 градусов, вбок до 40. Грань, отвёрнутая от всех четырёх, не видна никогда.
  const EYES = []; for (const x of [-0.84, 0.84]) for (const e of [5, 86]) { const a = e * Math.PI / 180; EYES.push([x, Math.sin(a), Math.cos(a)]); }
  // Номера граней, которые камера может увидеть, разложенные по клеткам двора: чужой угол дома видеокарта не считает.
  function split(g, cell, cut) {
    const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3, bins = new Map(); let left = 0;
    for (let i = 0; i < n; i += 3) {
      const ia = I ? I[i] : i, ib = I ? I[i + 1] : i + 1, ic = I ? I[i + 2] : i + 2, a = ia * 3, b = ib * 3, c = ic * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      if (cut) { const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (EYES.every(e => nx * e[0] + ny * e[1] + nz * e[2] <= 0)) continue; }
      const k = cell ? Math.floor((P[a] + P[b] + P[c]) / 3 / cell) * 1000 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / cell) : 0; let q = bins.get(k); if (!q) bins.set(k, q = []); q.push(ia, ib, ic); left += 3;
    }
    return { bins: [...bins.values()], left, n };
  }
  const part = (g, list) => { const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new T.BufferAttribute(new Uint32Array(list), 1)); const P = g.attributes.position.array, b = new T.Box3(), v = new T.Vector3(); for (const i of list) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new T.Sphere()); return o; };
  // Неподвижная сетка дома → несколько кусков. Куски — дети первого: видимость и место у них общие.
  function mesh(o, cell = 9) {
    const g = o.geometry, m = o.material; if (!o.isMesh || o.isInstancedMesh || Array.isArray(m) || g.userData.keep || !g.attributes.position || !o.frustumCulled) return; const tris = (g.index ? g.index.count : g.attributes.position.count) / 3; if (tris < 700) return;
    const cut = m.side === T.FrontSide && !m.transparent, r = split(g, tris > 5000 ? cell : 0, cut); if (!r.left || (r.bins.length < 2 && r.left > r.n * 0.95)) return; if (cut) m.shadowSide = T.DoubleSide;
    r.bins.forEach((b, i) => { const q = part(g, b); if (!i) { o.geometry = q; return; } const c = new T.Mesh(q, m); c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.renderOrder = o.renderOrder; o.add(c); });
  }

  // Тени: всё неподвижное рисуется один раз и хранится, каждый кадр поверх копии дорисовываются только люди, двери и прочее, что двигается.
  class Shade {
    constructor(r) {
      this.r = r; const S = r.shadowMap, draw = S.render; S.render = (lights, scene, cam) => { if (S.autoUpdate === false && !S.needsUpdate || !lights.length) return; const l = lights[0]; if (lights.length > 1 || this.off) { draw.call(S, lights, scene, cam); return; } this.run(l, scene, cam, () => draw.call(S, lights, scene, cam)); };
    }
    run(l, scene, cam, draw) {
      const r = this.r, sh = l.shadow; let D = l.userData.shade; if (!D) { D = l.userData.shade = { live: new WeakSet(), seen: new Map(), rt: null, map: null }; l.addEventListener('dispose', () => { if (D.rt) D.rt.dispose(); D.rt = null; }); }
      const still = [], live = []; let fresh = !D.rt || !sh.map || D.map !== sh.map || sh.map.width !== D.rt.width || sh.map.width !== sh.mapSize.x;
      scene.traverseVisible(o => {
        if (!o.castShadow || !o.isMesh) return; if (D.live.has(o)) { live.push(o); return; } const e = o.matrixWorld.elements, v = o.geometry.attributes.position ? o.geometry.attributes.position.version : 0; let s = D.seen.get(o);
        if (!s) { D.seen.set(o, s = { e: e.slice(), v, g: o.geometry }); fresh = true; } else if (s.v !== v || s.g !== o.geometry || s.e.some((x, i) => Math.abs(x - e[i]) > 1e-5)) { D.live.add(o); D.seen.delete(o); live.push(o); fresh = true; return; }
        s.on = D.n; still.push(o);
      });
      if (still.length !== D.count) fresh = true; D.count = still.length; if (D.seen.size > still.length) for (const o of [...D.seen.keys()]) if (!still.includes(o)) D.seen.delete(o);
      const all = r.info.render; void all;
      if (fresh) { for (const o of live) o.castShadow = false; draw(); for (const o of live) o.castShadow = true; if (D.rt && D.rt.width !== sh.map.width) { D.rt.dispose(); D.rt = null; } if (!D.rt) { const w = sh.map.width, t = D.rt = new T.WebGLRenderTarget(w, w); t.depthTexture = new T.DepthTexture(w, w, T.UnsignedIntType); t.depthTexture.format = T.DepthFormat; r.initRenderTarget(t); } D.map = sh.map; this.copy(sh.map, D.rt); }
      else this.copy(D.rt, sh.map);
      if (!live.length) return; const clear = r.clear; r.clear = () => {}; for (const o of still) o.castShadow = false; try { draw(); } finally { r.clear = clear; for (const o of still) o.castShadow = true; }
    }
    copy(a, b) { const r = this.r, gl = r.getContext(), P = r.properties, st = r.state, was = r.getRenderTarget(); st.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(a).__webglFramebuffer); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(b).__webglFramebuffer); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, a.width, a.height, 0, 0, b.width, b.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); r.setRenderTarget(was); }
  }
  window.Lean = { mesh, split, Shade };
})();

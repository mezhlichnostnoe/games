// Закрытые ящики и ячейки на экране: закрытый и вскрытый вид, крышка при вскрытии подскакивает, в одном ящике сидит кот. Правила в crates.js.
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI, K = window.Crates.CRATE.kinds, OPEN = { bbox0: 'bbox1' }, opened = k => OPEN[k] || k + 'o', own = k => !!K[k] && window.Rich.has(k);
  function build(V, L) {
    if (!L.i) V.boxes = []; const RR = window.Rich; for (const t of L.q.things) if (own(t.k)) {
      const m = new T.Mesh(RR.geo(t.k), RR.mat({ HOT: 1 })), g = new T.Group(); m.castShadow = m.receiveShadow = true; g.position.set((t.r[0] + t.r[2]) / 2, 0, (t.r[1] + t.r[3]) / 2); g.rotation.y = t.a * PI / 2; g.add(m); V.into.add(g); V.boxes.push({ t, L, g, m, open: false, pop: 0, cat: null });
    }
  }
  // Новая ночь: все ящики снова закрыты.
  function reset(V) { for (const b of V.boxes || []) { b.c = (V.sim.crates || []).find(c => c.t === b.t) || null; b.open = false; b.pop = 0; b.m.geometry = window.Rich.geo(b.t.k); b.m.scale.set(1, 1, 1); b.m.position.y = 0; if (b.cat) { b.cat.removeFromParent(); b.cat.material.dispose(); b.cat = null; } } }
  function tick(V, dt) {
    const t = V.t; for (const b of V.boxes || []) {
      const c = b.c, u = b.m.material.userData.u; if (!c) continue; const hot = V.boxHot === c; u.uHot.value += ((hot ? 0.2 + 0.1 * Math.sin(t * 7) : c.known && !c.open && c.l ? 0.05 + 0.04 * Math.sin(t * 2 + c.id) : 0) - u.uHot.value) * Math.min(1, dt * 12);
      if (c.open && !b.open) { b.open = true; b.pop = 1; b.m.geometry = window.Rich.geo(opened(b.t.k)); if (c.cat) { const at = window.Paint.at; window.Paint.at = b.L.un; b.cat = new T.Mesh(window.Rich.geo('boxcat'), window.Rich.mat()); window.Paint.at = at; b.cat.castShadow = true; b.g.add(b.cat); } }
      if (b.pop > 0) { b.pop = Math.max(0, b.pop - dt * 2.6); const k = Math.sin((1 - b.pop) * PI * 3) * b.pop * 0.09; b.m.scale.set(1 + k, 1 - k, 1 + k); }
      else if (V.sim.p.act && V.sim.p.act.goal.cr === c && !c.open) b.m.rotation.z = Math.sin(t * 38) * 0.008; else b.m.rotation.z = 0; // ящик дрожит под ломиком
      if (b.cat) { const up = 1 - b.pop, y = c.y - 0.06; b.cat.position.y = y - 0.34 * (1 - Math.min(1, up * 1.6)); b.cat.scale.set(1.15, 1.15 * (1 + 0.025 * Math.sin(t * (c.pet ? 7 : 2.4))), 1.15); b.cat.rotation.y = c.pet ? Math.sin(t * 3) * 0.12 : Math.atan2(V.sim.p.x - c.x, V.sim.p.z - c.z) - b.g.rotation.y; b.cat.rotation.z = c.pet ? Math.sin(t * 3.4) * 0.06 : 0; }
    }
  }
  window.Boxes = { own, build, reset, tick };
})();

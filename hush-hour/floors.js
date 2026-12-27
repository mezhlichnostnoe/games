// Этажи. В файле дома второй этаж и подвал описаны в тех же метрах, что и первый. Здесь они раскладываются по общей сетке: каждый этаж получает свой участок справа от улицы, и правила, свет и поиск пути работают на нём как обычно. Участки сшивает лестница.
(function (root) {
  'use strict';
  const C = 0.2, near = v => Math.round(v / C) * C;
  // dx: на сколько участок сдвинут вправо от настоящего места; y: высота пола.
  function unfold(h) {
    if (h.levels) return h;
    const base = { i: 0, id: '', y: 0, dx: 0, x0: 0, x1: h.W, box: h.box, room0: 0, rooms: h.rooms, walls: h.walls, things: h.things, rugs: h.rugs, lamps: h.lamps, bulbs: h.bulbs, roofs: h.roofs, style: {} };
    h.levels = [base]; h.GW = h.W; h.stairs = h.stairs || [];
    for (const F of h.floors || []) {
      const box = F.box || h.box, x0 = h.GW, dx = near(x0 - (box[0] - 1)), X = x => Math.round((x + dx) * 1e4) / 1e4, rect = r => [X(r[0]), r[1], X(r[2]), r[3], ...r.slice(4)];
      const list = {
        rooms: (F.rooms || []).map(r => ({ ...r, r: rect(r.r) })),
        walls: (F.walls || []).map(w => (w.dir === 'h' ? { ...w, from: X(w.from), to: X(w.to), open: w.open.map(o => ({ ...o, from: X(o.from), to: X(o.to) })) } : { ...w, at: X(w.at) })),
        things: (F.things || []).map(t => ({ ...t, r: rect(t.r), ...(t.hide ? { hide: { ...t.hide, x: X(t.hide.x) } } : {}) })),
        rugs: (F.rugs || []).map(rect), lamps: (F.lamps || []).map(l => ({ ...l, x: X(l.x) })), bulbs: (F.bulbs || []).map(b => [b[0], X(b[1]), ...b.slice(2)]),
      };
      const L = { i: h.levels.length, id: F.id, y: F.y, dx, x0, x1: Math.round((x0 + box[2] - box[0] + 2) * 1e4) / 1e4, box, room0: h.rooms.length, roofs: F.roofs || [], style: F.style || {}, ...list }; h.levels.push(L); h.GW = L.x1;
      for (const k in list) h[k] = h[k].concat(list[k]);
      const at = p => [X(p[0]), ...p.slice(1)], pt = o => ({ ...o, x: X(o.x) });
      h.creaks = h.creaks.concat((F.creaks || []).map(rect)); h.big = h.big.concat((F.big || []).map(pt)); h.jewel = h.jewel.concat((F.jewel || []).map(at)); h.places = h.places.concat((F.places || []).map(at)); if (F.route) h.route = (h.route || []).concat(F.route.map(at)); for (const k of ['cams', 'motions']) if (F[k]) h[k] = (h[k] || []).concat(F[k].map(pt)); if (F.lasers) h.lasers = (h.lasers || []).concat(F.lasers.map(q => ({ ...q, x0: X(q.x0), x1: X(q.x1) })));
      h.beds = { ...h.beds }; for (const k in F.beds || {}) h.beds[k] = { ...pt(F.beds[k]), out: pt(F.beds[k].out) }; h.spots = { ...h.spots }; for (const k in F.spots || {}) h.spots[k] = pt(F.spots[k]);
      for (const q of F.roomKeys || []) { const mine = (h.roomKeys = (h.roomKeys || []).slice()).findIndex(o => o.door === q.door), a = q.at.map(at); if (mine < 0) h.roomKeys.push({ door: q.door, at: a }); else h.roomKeys[mine] = { door: q.door, at: h.roomKeys[mine].at.concat(a) }; }
      if (F.safe) h.safe = { ...pt(F.safe), loot: F.safe.loot.map(pt), notes: [] }; if (F.notes) h.notes = (h.notes || []).concat(F.notes.map(at)); // записка с кодом может лежать на любом этаже
      h.ajar = (h.ajar || []).concat(F.ajar || []);
    }
    // Лестница идёт вдоль дома, верхним концом на север: так её видно с камеры. Нижняя половина принадлежит нижнему этажу, верхняя верхнему.
    h.stairs = h.stairs.map((q, i) => { const lo = h.levels.find(l => l.id === (q.lo || '')), hi = h.levels.find(l => l.id === (q.hi || '')); return { ...q, i, lo: lo.i, hi: hi.i, mid: near((q.r[1] + q.r[3]) / 2), rise: hi.y - lo.y }; });
    return h;
  }
  root.unfold = unfold; if (typeof module !== 'undefined') module.exports = unfold;
})(typeof window === 'undefined' ? globalThis : window);

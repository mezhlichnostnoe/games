// Закрытые ящики (склад аукциона) и ячейки (банк). Снаружи не видно, что внутри: можно вскрывать наугад, найти каталог или купить сканер.
// Каждую ночь лоты раскладываются заново: крупная вещь не попадёт в маленький ящик, главный лот всегда лежит в хранилище.
(function (root) {
  'use strict';
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // time — сколько секунд вскрывать без отмычек, noise — шум ломика, pop — треск крышки, meow — кот, scan — сколько секунд сканер думает над ящиком.
  // kinds: [самая крупная вещь, которая влезает, высота соломы, действие]
  const CRATE = { time: 6, noise: 2.8, pop: 3.4, meow: 6.5, pet: 1.2, scan: 0.55, reach: 0.95, kinds: { boxs: [1, 0.55, 'uncrate'], boxm: [2, 0.7, 'uncrate'], boxl: [3, 0.95, 'uncrate'], bbox0: [1, 0.72, 'unbox'] } };
  const shuffle = (S, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(S.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // C: {rich — комната хранилища, on — этаж книги, best — лоты хранилища, pool — остальные лоты, cat — есть ли кот, book — где лежит каталог}
  function fill(S, put) {
    const H = S.house, C = H.crates; S.crates = []; S.book = false; S.told = new Set(); if (!C) return;
    for (const t of H.things) { const K = CRATE.kinds[t.k]; if (K) { const x = (t.r[0] + t.r[2]) / 2, z = (t.r[1] + t.r[3]) / 2; S.crates.push({ id: S.crates.length, t, kind: t.k, fit: K[0], y: K[1], act: K[2], x, z, a: t.a, reg: S.plan.regOf(x), room: S.plan.roomAt(x, z), open: false, known: false, missed: false, l: null, cat: false, scan: 0 }); } }
    const rich = c => H.rooms[c.room - 1] && H.rooms[c.room - 1].id === C.rich, lay = (list, items) => { for (const it of shuffle(S, items).sort((a, b) => b.size - a.size)) { const free = list.filter(c => !c.l && !c.cat && c.fit >= it.size); if (!free.length) continue; const c = S.pick(free); put({ ...it, safe: true, crate: c }, c.x, c.z, c.y, c.a); c.l = S.loot[S.loot.length - 1]; } };
    const best = [...(C.best || [])], pool = [...C.pool]; for (const it of shuffle(S, best.filter(l => !l.trophy)).slice(0, C.swap || 0)) { const same = pool.filter(l => l.size === it.size && l.cost > 3000 && !best.includes(l)); if (!same.length) continue; const o = S.pick(same); best[best.indexOf(it)] = o; pool[pool.indexOf(o)] = it; } // swap — сколько дорогих лотов этой ночью лежит не в хранилище
    lay(S.crates.filter(rich), best); if (C.cat) { const free = S.crates.filter(c => !rich(c) && c.fit === 2); if (free.length) S.pick(free).cat = true; } lay(S.crates.filter(c => !rich(c)), pool);
    const b = S.pick(C.book); put({ k: C.bookk || 'catalog', cost: 0, size: 0, t: 0.5, tells: true }, b[0] + (H.levels[C.on || 0] || { dx: 0 }).dx, b[1], b[2], b[3]); // on — на каком этаже кабинет с книгой
  }
  const edge = (p, c) => [clamp(p.x, c.t.r[0] + 0.15, c.t.r[2] - 0.15), clamp(p.z, c.t.r[1] + 0.15, c.t.r[3] - 0.15)]; // до ящика можно дотянуться с любой стороны
  function near(S, add, out) {
    const p = S.p; if (out) return; for (const c of S.crates) {
      if (c.open && (!c.cat || c.pet) || Math.abs(c.x - p.x) > 2 || Math.abs(c.z - p.z) > 2) continue; const [x, z] = edge(p, c); if (!S.plan.clear(p.x, p.z, x, z, 2, 2)) continue;
      if (c.open) add('y' + c.id, 'pet', x, z, CRATE.reach, CRATE.pet, { cr: c, y: c.y + 0.3 }); else add('y' + c.id, c.act, x, z, CRATE.reach, CRATE.time * S.k.pick, { cr: c, y: c.y + 0.1, noise: CRATE.noise * S.k.hush, bias: 0.1 });
    }
  }
  function open(S, c) {
    c.open = c.known = true; S.stat.crates = (S.stat.crates || 0) + 1; const r = CRATE.pop * S.k.hush; S.noise(c.x, c.z, r); S.loud(r); if (c.l) { c.l.safe = false; c.l.spot = c.l.seen = true; }
    S.emit('crate', { c, x: c.x, z: c.z }); if (c.cat) { S.noise(c.x, c.z, CRATE.meow, 1.1); S.loud(CRATE.meow); S.emit('meow', { c, x: c.x, z: c.z }); }
  }
  function pet(S, c) { c.pet = true; S.stat.cat = 1; S.emit('pet', { c, x: c.x, z: c.z }); }
  function book(S, l) { S.book = true; for (const c of S.crates) c.known = true; S.emit('book', { l }); }
  // Сканер сам просвечивает ящики рядом. Сквозь стены не берёт.
  function scan(S, dt) {
    const r = S.k.scan, p = S.p; if (!r || p.hidden || !S.crates.length) return; for (const c of S.crates) if (!c.known && c.reg === S.plan.regOf(p.x) && hyp(c.x - p.x, c.z - p.z) < r && S.plan.clear(p.x, p.z, c.x, c.z, 2, 2)) { c.scan += dt; if (c.scan >= CRATE.scan) { c.known = true; S.emit('scan', { c, x: c.x, z: c.z }); return; } }
  }
  const clue = (S, sees) => { for (const c of S.crates) if (c.open && !c.missed && !S.told.has(c.room) && sees(c.x, c.z, 1.6)) return { kind: 'crate', cr: c, x: c.x, z: c.z }; return null; };
  const miss = (S, c) => { S.told.add(c.room); for (const q of S.crates) if (q.open && q.room === c.room) q.missed = true; }; // вскрытые ящики одной комнаты — одна улика
  root.Crates = { CRATE, edge, fill, near, open, pet, book, scan, clue, miss }; if (typeof module !== 'undefined') module.exports = root.Crates;
})(typeof window === 'undefined' ? globalThis : window);

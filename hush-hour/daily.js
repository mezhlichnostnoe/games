// Заказы дня: после банка каждый день три знакомых места, у каждого своё условие и премия. Выбор зависит только от даты, поэтому у всех игроков он одинаковый.
(function (root) {
  'use strict';
  const O = root.ORDERS || require('./orders.js'), HOMES = O.levels.slice(0, 4).flatMap(l => l.ids), TOWN = O.levels.slice(4).flatMap(l => l.ids), star = id => O.houses[id].stars;
  // Сколько минут дают в заказе «на скорость».
  const MINUTES = { pond: 3, garage: 3, keeper: 3, owl: 3, coach: 3, prepper: 4, clocker: 4, magician: 5, rock: 4, chef: 4, streamer: 5, mansion: 6, jewel: 6, tech: 6, museum: 6, office: 9, depot: 8, bank: 8 };
  const SLOTS = [
    { ids: HOMES.filter(id => star(id) < 5), twists: ['bare', 'ears', 'dark', 'rush'], pay: 5000 },
    { ids: HOMES.filter(id => star(id) === 5), twists: ['ears', 'dark', 'rush', 'unseen'], pay: 9000 },
    { ids: TOWN, twists: ['guards', 'rush', 'unseen', 'ears'], pay: 15000 },
  ];
  const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, num = k => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5);
  // Места идут по кругу в перемешанном порядке: одно и то же не выпадает два дня подряд. Условия в один день не повторяются.
  // На больших картах со спешкой или лишним охранником денег просят меньше: всё вынести не успеть.
  const goalOf = (id, T) => (star(id) === 5 && MINUTES[id] > 4 && (T === 'rush' || T === 'guards') ? 0.7 : 1);
  const hash = n => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; }, mixed = (a, seed) => a.map((v, i) => [hash(seed * 131 + i + 7), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const place = (S, n, s) => { const L = S.ids.length, turn = Math.floor(n / L), row = mixed(S.ids, turn * 17 + s), prev = mixed(S.ids, (turn - 1) * 17 + s); if (row[0] === prev[L - 1]) [row[0], row[1]] = [row[1], row[0]]; return row[n % L]; };
  function today(k = key()) { const n = num(k), used = []; return SLOTS.map((S, s) => { const id = place(S, n, s), T = mixed(id === 'mansion' ? ['guards', ...S.twists] : S.twists, n * 31 + s).find(t => !used.includes(t)); used.push(T); return { n: s, id, twist: T, pay: S.pay, min: MINUTES[id], goal: goalOf(id, T) }; }); }
  const left = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d; // сколько миллисекунд до новых заказов
  const isOpen = done => !!(done.bank && done.bank.win);
  function restore(o) { const v = o && typeof o === 'object' ? o : {}, k = key(); return { day: k, done: v.day === k && Array.isArray(v.done) ? [...new Set(v.done.filter(n => n === 0 || n === 1 || n === 2))] : [] }; }

  // ---------- что условие меняет в ночи ----------
  const TORCH = 5.8;
  const TWIST = {
    bare: { up: true }, // без инструментов
    ears: { start(S) { S.k.step *= 1.4; S.k.hush *= 1.25; } }, // шаги и возня слышны дальше
    // Света нет во всём доме: камеры и датчики молчат, зато жильцы то и дело встают и ходят с фонариками.
    dark: { start(S) { S.power = false; for (const l of S.light.lamps) if (!l.city && !l.fire) S.light.set(l.id, false); for (const f of S.folk) { if (!f.f.torch) f.f = { ...f.f, torch: TORCH, half: 0.5 }; if (f.nap < 1e8) f.nap *= 0.4; f.naps = f.naps.map(v => v * 0.6); } } },
    // Ещё один охранник ходит по тому же маршруту навстречу первому.
    guards: { cast(H, folk) { const g = folk.find(q => q.kind === 'guard' && H.beds[q.at].trip), b = g && H.beds[g.at]; if (!b) return folk; const t = b.trip.filter(k => H.spots[k] && !H.spots[k].yard).reverse(), s = H.spots[t[0]]; return [...folk, { kind: 'guard', at: g.at, nap: [8, 12], naps: g.naps, bed: { ...b, x: s.x, z: s.z, a: s.a, glow: null, trip: [...t.slice(1), ...b.trip.filter(k => !t.includes(k)), t[0]], out: { x: s.x, z: s.z } } }]; } },
    rush: { start(S, sec) { S.limit = sec || 240; } },
    unseen: {}, // премия только за ночь, когда никто не заметил
  };
  const paid = (job, sim, r) => (r.win && (job.twist !== 'unseen' || !sim.stat.noticed) ? job.pay : 0);
  root.Daily = { slots: SLOTS, minutes: MINUTES, twists: TWIST, key, today, left, isOpen, restore, paid, goalOf };
  if (typeof module !== 'undefined') module.exports = root.Daily;
})(typeof window === 'undefined' ? globalThis : window);

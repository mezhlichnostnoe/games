// Достижения, костюмы вора и наградные краски. Здесь только правила и числа, тексты лежат в words2.js.
(function (root) {
  'use strict';
  const O = root.ORDERS || require('./orders.js'), TOOLS = root.TOOLS || require('./tools.js');
  const HOMES = O.levels.slice(0, 4).flatMap(l => l.ids), TOWN = O.levels.slice(4).flatMap(l => l.ids), ALL = [...HOMES, ...TOWN];

  // ---------- счётчики ----------
  // Всё, что игра помнит между ночами ради достижений.
  const COUNTS = ['sum', 'wish', 'calm', 'ghost', 'clean', 'close', 'fast', 'one', 'beams', 'ko', 'dodge', 'ear', 'smash', 'bust', 'cat', 'purr', 'three'];
  const sane = n => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0), won = (s, ids) => ids.filter(id => s.done[id] && s.done[id].win).length, mark = (s, ids, f) => ids.filter(id => s.done[id] && f(s.done[id].marks || [])).length, lv = (s, k) => TOOLS.level(s.up, k);

  // id, раздел, значок, сколько нужно, как посчитать, награда. secret — условие видно только после открытия.
  const LIST = [
    { id: 'first', g: 'way', i: 't_bag', n: 1, v: s => won(s, ALL), cash: 300 },
    { id: 'five', g: 'way', i: 'f_vest', n: 5, v: s => won(s, ALL), cash: 1000 },
    { id: 'homes', g: 'way', i: 'crown', n: HOMES.length, v: s => won(s, HOMES), paint: 'neon' },
    { id: 'town', g: 'way', i: 'moongem', n: 1, v: s => won(s, TOWN), cash: 2500 },
    { id: 'bank', g: 'way', i: 'pigold', n: 1, v: s => won(s, ['bank']), suit: 'gala' },
    { id: 'all', g: 'way', i: 'goldbars', n: ALL.length, v: s => won(s, ALL), cash: 15000 },
    { id: 'shelf', g: 'way', i: 'elephant', n: 10, v: s => s.trophies.length, paint: 'royal' },
    { id: 'pro', g: 'way', i: 't_picks', n: 1, v: s => TOOLS.names.filter(k => lv(s, k) === 3).length, cash: 2000 },
    { id: 'gear', g: 'way', i: 'toolbox', n: TOOLS.names.length, v: s => TOOLS.names.filter(k => lv(s, k) === 3).length, paint: 'chrome' },
    { id: 'rich', g: 'way', i: 'coinsack', n: 100000, v: s => s.cnt.sum, cash: 3000, money: true },
    { id: 'tycoon', g: 'way', i: 'cashbrick', n: 500000, v: s => s.cnt.sum, cash: 10000, money: true },

    { id: 'ghost', g: 'style', i: 't_shoes', n: 1, v: s => s.cnt.ghost, cash: 2000 },
    { id: 'unseen', g: 'style', i: 'foilhat', n: HOMES.length, v: s => mark(s, HOMES, m => m[2]), suit: 'ghost' },
    { id: 'calm', g: 'style', i: 'teaset', n: 10, v: s => s.cnt.calm, paint: 'melon' },
    { id: 'clean', g: 'style', i: 'vacuum', n: 1, v: s => s.cnt.clean, cash: 2500 },
    { id: 'close', g: 'style', i: 't_radio', n: 1, v: s => s.cnt.close, cash: 1500 },
    { id: 'fast', g: 'style', i: 'sneakers', n: 1, v: s => s.cnt.fast, cash: 2500 },
    { id: 'one', g: 'style', i: 't_straps', n: 1, v: s => s.cnt.one, cash: 1000 },
    { id: 'wish', g: 'style', i: 'secrets', n: 10, v: s => s.cnt.wish, cash: 2000 },
    { id: 'beams', g: 'style', i: 't_suit', n: 5, v: s => s.cnt.beams, suit: 'ninja' },
    { id: 'marks', g: 'style', i: 'award', n: 6, v: s => mark(s, ALL, m => m[0] && m[1] && m[2]), cash: 3000 },
    { id: 'legend', g: 'style', i: 'cup3', n: ALL.length, v: s => mark(s, ALL, m => m[0] && m[1] && m[2]), suit: 'gold' },

    { id: 'ko', g: 'fun', i: 't_gloves', n: 20, v: s => s.cnt.ko, cash: 1500 },
    { id: 'dodge', g: 'fun', i: 'belt', n: 10, v: s => s.cnt.dodge, cash: 1000 },
    { id: 'ear', g: 'fun', i: 'goldrec', n: 3, v: s => s.cnt.ear, cash: 1500 },
    { id: 'smash', g: 'fun', i: 'rings', n: 5, v: s => s.cnt.smash, cash: 1000 },
    { id: 'bust', g: 'fun', i: 'f_guard', n: 10, v: s => s.cnt.bust, suit: 'runaway' },
    { id: 'cat', g: 'fun', i: 'catstat', n: 1, v: s => s.cnt.cat, cash: 1500, secret: true },
    { id: 'purr', g: 'fun', i: 'orb', n: 10, v: s => s.cnt.purr, cash: 300, secret: true },
    { id: 'three', g: 'fun', i: 'cuckoo', n: 1, v: s => s.cnt.three, cash: 300, secret: true },
  ], GROUPS = ['way', 'style', 'fun'];
  // Полка трофеев: что лежит и где это взять.
  const SHELF = [['guitar', 'rock'], ['pan', 'chef'], ['goldmic', 'streamer'], ['skull', 'mansion'], ['moongem', 'jewel'], ['proto', 'tech'], ['mask', 'museum'], ['goldrock', 'office'], ['elephant', 'depot'], ['pigold', 'bank']];
  const FAST = 240, CLOSE = 3; // секунд на дело пять звёзд; за сколько секунд до полиции надо уехать

  // Пустое место в сохранении. Старым сохранениям заработанное считаем по кошельку и покупкам.
  function restore(b, o) {
    const c = o && o.cnt && typeof o.cnt === 'object' ? o.cnt : null; b.cnt = {}; for (const k of COUNTS) b.cnt[k] = c ? sane(c[k]) : 0;
    if (!c && b.cash !== undefined) { b.cnt.sum = b.cash + TOOLS.names.reduce((s, k) => s + TOOLS.list[k].cost.slice(0, lv(b, k)).reduce((x, y) => x + y, 0), 0) + (b.paints || []).reduce((s, id) => s + ((TOOLS.paints.find(p => p.id === id) || {}).cost || 0), 0); }
    const list = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && ok(x)))] : []);
    b.feats = list(o && o.feats, id => LIST.some(f => f.id === id)); b.suits = ['night', ...list(o && o.suits, id => id !== 'night' && SUITS.some(q => q.id === id))]; b.suit = b.suits.includes(o && o.suit) ? o.suit : 'night'; return b;
  }
  // Итог ночи: r — sim.result().
  function night(s, sim, r) {
    const c = s.cnt, H = sim.house, st = sim.stat, five = H.stars === 5, add = (k, ok) => { if (ok) c[k]++; };
    c.sum += r.sum; add('bust', !r.away); add('wish', r.wish > 0); add('ghost', five && r.stars[2]); add('calm', r.win && !st.ko); add('clean', r.away && r.total > 0 && r.money >= r.total); add('close', r.away && r.money > 0 && sim.police && sim.police.t <= CLOSE); add('fast', r.win && five && sim.t <= FAST); add('one', r.win && st.trips === 1); add('beams', r.win && !!H.city && !st.laser);
  }
  const now = (s, f) => Math.min(f.n, f.v(s)), ready = s => LIST.filter(f => !s.feats.includes(f.id) && f.v(s) >= f.n);
  // Выдаёт награды за всё, что уже выполнено, и возвращает список открытого.
  function claim(s) { const got = ready(s); for (const f of got) { s.feats.push(f.id); if (f.cash) s.cash += f.cash; if (f.paint && !s.paints.includes(f.paint)) s.paints.push(f.paint); if (f.suit && !s.suits.includes(f.suit)) s.suits.push(f.suit); } return got; }
  const of = (kind, id) => LIST.find(f => f[kind] === id); // за что дают эту краску или костюм

  // ---------- костюмы ----------
  // m — ткань, t — полосы и повязка, k — маска и подошвы (если их надо перекрасить).
  const SUITS = [{ id: 'night' }, { id: 'runaway', m: 0xf07a22, t: 0xf4ecd8 }, { id: 'ghost', m: 0xb4c2dc, t: 0x57dcc0, k: 0x3b4a70 }, { id: 'ninja', m: 0x2b2d38, t: 0xf0353f }, { id: 'gala', m: 0x262b3d, t: 0xf6f1e4, k: 0x101320 }, { id: 'gold', m: 0xe0a326, t: 0x8a2f3c, k: 0x3a2616 }];
  const rgb = h => [h >> 16, (h >> 8) & 255, h & 255], hex = a => a.reduce((s, v) => (s << 8) | Math.max(0, Math.min(255, Math.round(v))), 0), lum = c => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
  const TRIM = { 0xff8927: 1, 0xff8b28: 1, 0xff932a: 1.03, 0xffbc53: 1.12, 0xffcf78: 1.16, 0xc34a22: 0.62, 0xea6422: 0.8, 0xe87c23: 0.9, 0xe97c23: 0.9, 0xec7e23: 0.9, 0xd89546: 0.86 };
  const lift = (c, k) => (k <= 1 ? c.map(v => v * k) : c.map(v => v + (255 - v) * Math.min(0.75, (k - 1) * 0.55)));
  const maps = {};
  // Замена цветов для костюма: синяя ткань получает новый цвет со своими складками, оранжевые полосы — свой, лицо и кеды не меняются.
  function dye(id) {
    const S = SUITS.find(q => q.id === id); if (!S || S.m === undefined || !root.Rich || !root.Rich.has('t_body')) return undefined; if (maps[id]) return maps[id]; const d = {}, m = rgb(S.m), t = rgb(S.t), base = lum(rgb(0x303b5b));
    for (const k of ['head', 'lid', 'tail', 'body', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) if (root.Rich.has('t_' + k)) { const P = root.Rich.raw('t_' + k).pal; for (let i = 0; i < P.length; i += 5) { const h = (P[i] << 16) | (P[i + 1] << 8) | P[i + 2], c = rgb(h), l = lum(c); if (TRIM[h]) d[h] = hex(lift(t, TRIM[h])); else if (c[2] > c[0] + 6 && c[2] >= c[1]) { if (l < 0.125) { if (S.k !== undefined) d[h] = hex(rgb(S.k).map(v => v * Math.max(0.7, l / 0.11))); } else d[h] = hex(lift(m, l < base ? 0.62 + 0.38 * l / base : 1 + (l / base - 1) * 0.42)); } } }
    return (maps[id] = d);
  }
  root.Feats = { list: LIST, groups: GROUPS, shelf: SHELF, suits: SUITS, counts: COUNTS, restore, night, now, claim, ready, of, dye, homes: HOMES, town: TOWN, all: ALL, FAST, CLOSE };
  if (typeof module !== 'undefined') module.exports = root.Feats;
})(typeof window === 'undefined' ? globalThis : window);

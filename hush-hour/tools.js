// Прокачка: что продаётся в грузовике и как это меняет правила. Числа для баланса только здесь.
(function (root) {
  'use strict';
  // cost: цена ступеней 1…3, остальное — значения для ступеней 0…3
  const TOOLS = {
    bag: { cost: [1450, 8400, 38000], bag: [6, 8, 10, 12] },
    shoes: { cost: [2050, 7200, 30000], step: [1, 0.86, 0.74, 0.62] },
    picks: { cost: [1100, 6300, 26000], pick: [1, 0.68, 0.48, 0.32], hush: [1, 0.85, 0.7, 0.55], ear: [1, 1.2, 1.4, 1.7], lift: [7.5, 6.6, 5.8, 5] }, // ear: дольше длится щелчок сейфа; lift: сколько секунд поднимать рольставню
    scope: { cost: [1800, 7500, 32000] }, // 1 — замки, датчики, щиток; 2 — вход, оставленный хозяевами; 3 — самое ценное и ключи
    jam: { cost: [2650, 8100, 32000], jam: [0, 1, 2, 4] },
    gloves: { cost: [2300, 7800, 30000], hearts: [4, 5, 6, 7], ko: [1, 1.2, 1.4, 1.7] },
    radio: { cost: [3100, 10200, 42000], police: [0, 7, 14, 22], near: [1, 0.88, 0.76, 0.62] },
    // Напольная глушилка: одна на ночь. time — сколько секунд работает, reach — на сколько метров вокруг. from — с какого уровня продаётся, раньше на ней плашка
    hum: { from: 4, cost: [16000, 26000, 44000], time: [0, 20, 25, 30], reach: [0, 5, 6.2, 7.5] },
    cutter: { from: 5, cost: [18000, 30000, 48000], cut: [0, 5, 3.4, 2.2] }, // стеклорез: сколько секунд вырезать стекло витрины. Без него витрину можно только разбить
    // Грузовые ремни: крупная вещь (3 места и больше) занимает меньше мест, а полный мешок меньше тормозит и шумит.
    straps: { from: 6, cost: [20000, 34000, 52000], strap: [0, 1, 1, 2], haul: [1, 0.75, 0.5, 0.35] },
    // Костюм ниндзя: вприсядку вор движется быстрее, а шумит так же.
    suit: { from: 7, cost: [24000, 40000, 60000], creep: [1, 1.15, 1.3, 1.45] },
    // Копировщик карточек: открывает дверь по карточке без самой карточки. clone — сколько секунд, ноль — не куплен.
    cloner: { from: 8, cost: [28000, 46000, 70000], clone: [0, 9, 6, 3.5] },
    // Сканер ящиков: на сколько метров вокруг вора видно, что лежит в закрытых ящиках и ячейках.
    scanner: { from: 9, cost: [30000, 50000, 75000], scan: [0, 2.4, 3.6, 5.2] },
  };
  const NAMES = Object.keys(TOOLS), lvl = (up, k) => Math.max(0, Math.min(3, (up && up[k]) | 0));
  // Краска для фургона: main, second, stripe.
  const PAINTS = [
    { id: 'teal', cost: 0, c: [0x2f6f80, 0x3f8a99, 0xf2b23e] }, { id: 'milk', cost: 2500, c: [0xe6dcc4, 0xf3ecd9, 0xd9573f] }, { id: 'pink', cost: 5000, c: [0xd9688f, 0xec8aa9, 0xf6e7c6] },
    { id: 'lime', cost: 9000, c: [0x6f9f3c, 0x8cbd4f, 0x2c3a2a] }, { id: 'night', cost: 16000, c: [0x2a2c46, 0x3b3f63, 0x8f7bff] }, { id: 'gold', cost: 50000, c: [0xd39a2c, 0xf0bf4e, 0x3a2a1c] },
    // Эти краски не продаются, их дают за награды (feats.js).
    { id: 'neon', cost: 0, feat: true, c: [0x5b2c9e, 0x7c47cf, 0x2ff0c8] }, { id: 'melon', cost: 0, feat: true, c: [0x2f8f52, 0x57b56c, 0xff5468] }, { id: 'royal', cost: 0, feat: true, c: [0x8d1f3c, 0xb23350, 0xf2c14e] }, { id: 'chrome', cost: 0, feat: true, c: [0x93a1b8, 0xc9d4e4, 0x2f7dff] },
  ];
  function tune(up) {
    const v = (k, f) => TOOLS[k][f][lvl(up, k)];
    return { bag: v('bag', 'bag'), step: v('shoes', 'step'), pick: v('picks', 'pick'), hush: v('picks', 'hush'), ear: v('picks', 'ear'), lift: v('picks', 'lift'), scope: lvl(up, 'scope'), jam: v('jam', 'jam'), hearts: v('gloves', 'hearts'), ko: v('gloves', 'ko'), police: v('radio', 'police'), near: v('radio', 'near'), humT: v('hum', 'time'), humR: v('hum', 'reach'), cut: v('cutter', 'cut'), strap: v('straps', 'strap'), haul: v('straps', 'haul'), creep: v('suit', 'creep'), clone: v('cloner', 'clone'), scan: v('scanner', 'scan') };
  }
  root.TOOLS = { list: TOOLS, names: NAMES, paints: PAINTS, tune, level: lvl, price: (up, k) => TOOLS[k].cost[lvl(up, k)], from: k => TOOLS[k].from || 1 };
  if (typeof module !== 'undefined') module.exports = root.TOOLS;
})(typeof window === 'undefined' ? globalThis : window);

// Прокачка: что продаётся в грузовике и как это меняет правила. Числа для баланса только здесь.
(function (root) {
  'use strict';
  // cost: цена ступеней 1…3, остальное — значения для ступеней 0…3
  const TOOLS = {
    bag: { cost: [1200, 5600, 19000], bag: [6, 8, 10, 12] },
    shoes: { cost: [1700, 4800, 15000], step: [1, 0.86, 0.74, 0.62] },
    picks: { cost: [900, 4200, 13000], pick: [1, 0.68, 0.48, 0.32], hush: [1, 0.85, 0.7, 0.55], ear: [1, 1.2, 1.4, 1.7], lift: [7.5, 6.6, 5.8, 5] }, // ear: дольше длится щелчок сейфа; lift: сколько секунд поднимать рольставню
    scope: { cost: [1500, 5000, 16000] }, // 1 — замки, датчики, щиток; 2 — вход, оставленный хозяевами; 3 — самое ценное и ключи
    jam: { cost: [2200, 5400, 16000], jam: [0, 1, 2, 4] },
    gloves: { cost: [1900, 5200, 15000], hearts: [4, 5, 6, 7], ko: [1, 1.2, 1.4, 1.7] },
    radio: { cost: [2600, 6800, 21000], police: [0, 7, 14, 22], near: [1, 0.88, 0.76, 0.62] },
  };
  const NAMES = Object.keys(TOOLS), lvl = (up, k) => Math.max(0, Math.min(3, (up && up[k]) | 0));
  // Краска для фургона: main, second, stripe.
  const PAINTS = [
    { id: 'teal', cost: 0, c: [0x2f6f80, 0x3f8a99, 0xf2b23e] }, { id: 'milk', cost: 2500, c: [0xe6dcc4, 0xf3ecd9, 0xd9573f] }, { id: 'pink', cost: 5000, c: [0xd9688f, 0xec8aa9, 0xf6e7c6] },
    { id: 'lime', cost: 9000, c: [0x6f9f3c, 0x8cbd4f, 0x2c3a2a] }, { id: 'night', cost: 16000, c: [0x2a2c46, 0x3b3f63, 0x8f7bff] }, { id: 'gold', cost: 50000, c: [0xd39a2c, 0xf0bf4e, 0x3a2a1c] },
  ];
  function tune(up) {
    const v = (k, f) => TOOLS[k][f][lvl(up, k)];
    return { bag: v('bag', 'bag'), step: v('shoes', 'step'), pick: v('picks', 'pick'), hush: v('picks', 'hush'), ear: v('picks', 'ear'), lift: v('picks', 'lift'), scope: lvl(up, 'scope'), jam: v('jam', 'jam'), hearts: v('gloves', 'hearts'), ko: v('gloves', 'ko'), police: v('radio', 'police'), near: v('radio', 'near') };
  }
  root.TOOLS = { list: TOOLS, names: NAMES, paints: PAINTS, tune, level: lvl, price: (up, k) => TOOLS[k].cost[lvl(up, k)] };
  if (typeof module !== 'undefined') module.exports = root.TOOLS;
})(typeof window === 'undefined' ? globalThis : window);

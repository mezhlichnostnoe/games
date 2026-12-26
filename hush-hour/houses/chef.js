// 2 уровень, 5★: дом шеф-повара. Наверху большая кухня и гостиная с камином, внизу подвал: кинозал, погреб, бильярдная и кабинет с сейфом. Новое: сейф. Код лежит на записке где-то в доме, или его можно подобрать на слух.
// Хозяин ночью стоит у плиты и стережёт золотую сковороду. Отойдёт к погребу или к камину — сковорода без присмотра. Под шум вытяжки он слышит хуже.
// Подвал (floors) описан в тех же метрах, что и первый этаж. Раскладывает их floors.js.
(function (root) {
  'use strict';
  const H = {
    id: 'chef', level: 2, stars: 5, lockup: 'shut', W: 34, D: 28, box: [6, 3.6, 28.2, 15.2], target: 4800, jewelCost: 520, mid: { x: 16.4, z: 10 },
    style: { out: 0xb5573f, pat: 5, trim: 0xf4ecdc, shutter: [0x2f4a43, 0x44665c], roof: 0x3f4a55, door: 0x2f4a43, fence: [0x4a443f, 0x3a3531], gable: 0xf1e6cf, stair: 0x7a4a2c, runner: 0x2f5f56 },
    roofs: [[6, 3.6, 28.2, 15.2, 3, 'x']], chimney: [22.9, 8.5, 6.9],
    rooms: [
      { id: 'kitchen', r: [6.2, 3.8, 14.2, 9], floor: 'check', paint: 0xb8674a, pat: 3, rich: true, cur: [0xf6efe0, 0xc9543c] },
      { id: 'dining', r: [6.2, 9.2, 14.2, 15], floor: 'dark', paint: 0x6f8f72, pat: 1, rich: true, cur: [0xc9543c, 0xf0d9a4] },
      { id: 'back', r: [14.4, 3.8, 18.6, 9], floor: 'tile', paint: 0xb09a78, pat: 1 },
      { id: 'foyer', r: [14.4, 9.2, 18.6, 15], floor: 'dark', paint: 0xc99a5c, pat: 1, rich: true },
      { id: 'living', r: [18.8, 8.6, 28, 15], floor: 'wood', paint: 0x4f7a78, pat: 1, rich: true, cur: [0xd9a441, 0xf6e8c8] },
      { id: 'master', r: [18.8, 3.8, 24.4, 8.4], floor: 'carpet', paint: 0x7a5a72, pat: 4, rich: true, cur: [0x8e3b46, 0xe5c063] },
      { id: 'bath', r: [24.6, 3.8, 28, 8.4], floor: 'bath', paint: 0x8fb8b0 },
    ],
    walls: [
      { dir: 'h', at: 3.6, from: 6, to: 28.2, open: [{ t: 'win', id: 'wKitchen', from: 7.4, to: 9 }, { t: 'door', id: 'back', from: 15, to: 16, lock: true }, { t: 'win', id: 'wMaster', from: 19.4, to: 20.8, alarm: true }, { t: 'win', id: 'wBath', from: 25, to: 25.8, small: true }] },
      { dir: 'h', at: 15, from: 6, to: 28.2, open: [{ t: 'win', id: 'wDining', from: 8.4, to: 11 }, { t: 'door', id: 'front', from: 16, to: 17, lock: true }, { t: 'win', id: 'wLivingS', from: 19.8, to: 22.2, alarm: true }, { t: 'win', id: 'wLivingS2', from: 24, to: 26.4, alarm: true }] },
      { dir: 'v', at: 6, from: 3.6, to: 15.2, open: [{ t: 'win', id: 'wDiningW', from: 12.6, to: 14 }] },
      { dir: 'v', at: 28, from: 3.6, to: 15.2, open: [{ t: 'win', id: 'wLivingE', from: 10.2, to: 12, alarm: true }] },
      { dir: 'v', at: 14.2, from: 3.8, to: 15, open: [{ t: 'door', id: 'dKitchen', from: 7.4, to: 8.4 }, { t: 'arch', id: 'aDining', from: 11, to: 13 }] },
      { dir: 'v', at: 18.6, from: 3.8, to: 15, open: [{ t: 'door', id: 'dMaster', from: 3.9, to: 4.9 }, { t: 'arch', id: 'aLiving', from: 11, to: 13 }] },
      { dir: 'h', at: 9, from: 6.2, to: 18.6, open: [{ t: 'arch', id: 'aKitchen', from: 8, to: 9.8 }, { t: 'door', id: 'dBack', from: 15, to: 16 }] },
      { dir: 'h', at: 8.4, from: 18.8, to: 28, open: [{ t: 'door', id: 'dMasterL', from: 19, to: 20 }] },
      { dir: 'v', at: 24.4, from: 3.8, to: 8.4, open: [{ t: 'door', id: 'dBath', from: 6.2, to: 7.2 }] },
    ],
    stairs: [{ r: [17.4, 5, 18.6, 8.6], lo: 'down' }],
    things: [
      { k: 'counter', r: [9.8, 3.8, 13, 4.45], h: 0.92, a: 0, s: 'navy' }, { k: 'fridge2', r: [13.1, 3.8, 14.1, 4.55], h: 1.9, a: 0 }, { k: 'island', r: [8.8, 6.2, 11, 7.1], h: 0.92, a: 0 }, { k: 'stool', r: [9.2, 7.25, 9.6, 7.65], h: 0.7, a: 2 }, { k: 'stool', r: [10.2, 7.25, 10.6, 7.65], h: 0.7, a: 2 }, { k: 'lowshelf', r: [6.2, 5.2, 6.6, 7], h: 0.85, a: 1, s: 'plain' }, { k: 'plant', r: [6.3, 3.9, 6.9, 4.5], h: 1.3, a: 0 }, { k: 'vitrine', r: [11.4, 8.5, 13.4, 9], h: 1.9, a: 2, s: 'dark' },
      { k: 'table', r: [8.6, 11.5, 11, 12.6], h: 0.76, a: 0 }, { k: 'chair', r: [8.9, 11.05, 9.35, 11.5], h: 0.5, a: 0, s: 'teal' }, { k: 'chair', r: [10.2, 11.05, 10.65, 11.5], h: 0.5, a: 0, s: 'teal' }, { k: 'chair', r: [8.9, 12.6, 9.35, 13.05], h: 0.5, a: 2, s: 'teal' }, { k: 'chair', r: [10.2, 12.6, 10.65, 13.05], h: 0.5, a: 2, s: 'teal' }, { k: 'dresser', r: [11, 9.2, 12.6, 9.7], h: 0.9, a: 0, s: 'dark' }, { k: 'clock', r: [13.7, 9.3, 14.2, 9.65], h: 1.95, a: 0 }, { k: 'plant', r: [13.5, 14.3, 14.1, 14.9], h: 1.3, a: 0 }, { k: 'closet', r: [6.2, 9.8, 6.85, 11.1], h: 2, a: 1, hide: { x: 7.2, z: 10.45 } },
      { k: 'lowshelf', r: [14.4, 4.8, 14.8, 6.6], h: 0.85, a: 1, s: 'bare' },
      { k: 'phonetable', r: [14.4, 13.5, 14.8, 14.3], h: 0.78, a: 1 }, { k: 'closet', r: [17.95, 13.4, 18.6, 14.7], h: 2, a: 3, s: 'black', hide: { x: 17.6, z: 14.05 } }, { k: 'plant', r: [17.9, 9.45, 18.5, 10.05], h: 1.3, a: 0 },
      { k: 'fireplace', r: [22, 8.6, 23.8, 9.1], h: 1.12, a: 0 }, { k: 'bookcase', r: [20.4, 8.6, 21.8, 9], h: 1.9, a: 0, s: 'plain' }, { k: 'bookcase', r: [24, 8.6, 25.4, 9], h: 1.9, a: 0 }, { k: 'coffeetable', r: [22.2, 10.5, 23.6, 11.1], h: 0.4, a: 0 }, { k: 'sofa', r: [21.8, 11.9, 24, 12.9], h: 0.86, a: 2, s: 'wine' }, { k: 'armchair', r: [20, 10.2, 21, 11.2], h: 0.86, a: 1, s: 'mustard' }, { k: 'armchair', r: [24.9, 10.2, 25.9, 11.2], h: 0.86, a: 3, s: 'mustard' }, { k: 'sidetable', r: [24.1, 12.15, 24.65, 12.7], h: 0.52, a: 0 }, { k: 'vitrine', r: [27.5, 12.5, 28, 14.5], h: 1.9, a: 3, s: 'dark' }, { k: 'dresser', r: [26, 8.6, 27.6, 9.1], h: 0.9, a: 0, s: 'dark' }, { k: 'plant', r: [18.9, 14.3, 19.5, 14.9], h: 1.3, a: 0 },
      { k: 'bed', r: [21.6, 3.8, 23.6, 6.1], h: 0.62, a: 0, s: 'wine' }, { k: 'nightstand', r: [21, 3.8, 21.5, 4.3], h: 0.55, a: 0 }, { k: 'nightstand', r: [23.7, 3.8, 24.2, 4.3], h: 0.55, a: 0 }, { k: 'dresser', r: [20.4, 7.9, 22, 8.4], h: 0.9, a: 2, s: 'dark' }, { k: 'wardrobe', r: [22.4, 7.7, 23.8, 8.4], h: 2, a: 2, s: 'wine', hide: { x: 23.1, z: 7.35 } },
      { k: 'tub', r: [26.2, 3.8, 27.9, 4.6], h: 0.6, a: 0 }, { k: 'toilet', r: [27.35, 5.4, 28, 5.95], h: 0.5, a: 3 }, { k: 'sink', r: [24.6, 4.8, 25.15, 5.5], h: 0.85, a: 1, s: 'black' }, { k: 'shower', r: [27.15, 7.2, 28, 8.3], h: 2, a: 3, s: 'mint', hide: { x: 26.75, z: 7.75 } }, { k: 'washer', r: [24.7, 7.75, 25.35, 8.4], h: 0.88, a: 2 },
      // двор
      { k: 'tree', r: [4.2, 9.6, 4.7, 10.1], h: 5, a: 0, s: 0.8 }, { k: 'tree', r: [30, 2.6, 30.5, 3.1], h: 5, a: 0, s: 1.15 }, { k: 'tree', r: [4.4, 18.4, 4.9, 18.9], h: 5, a: 0, s: 1.1 }, { k: 'tree', r: [11.4, 2, 11.9, 2.5], h: 5, a: 0, s: 0.95 }, { k: 'tree', r: [23, 18.6, 23.5, 19.1], h: 5, a: 0, s: 0.85 },
      { k: 'gardenset', r: [8, 17.4, 10, 19], h: 0.8, a: 0 }, { k: 'grill', r: [18.4, 1.9, 19.2, 2.5], h: 1, a: 0 }, { k: 'grill', r: [19.4, 1.9, 20.2, 2.5], h: 1, a: 0 }, { k: 'gnome', r: [13.6, 17.8, 13.9, 18.1], h: 0.6, a: 0 }, { k: 'bin', r: [13.6, 2, 14.3, 2.7], h: 1, a: 0 }, { k: 'car', r: [26.6, 16.5, 28.6, 20.3], h: 1.4, a: 0 },
      { k: 'mailbox', r: [17.8, 20.3, 18.1, 20.6], h: 1.1, a: 0 }, { k: 'truck', r: [10.2, 22.7, 15.8, 24.9], h: 2.6, a: 3 }, { k: 'streetlamp', r: [18.3, 21.3, 18.5, 21.5], h: 5, a: 0 }, { k: 'streetlamp', r: [6.3, 21.3, 6.5, 21.5], h: 5, a: 0 },
    ],
    bushes: [[7.2, 16, 0.75], [12.4, 16, 0.8], [18.8, 16, 0.75], [23.2, 16, 0.75], [27.6, 15.9, 0.7], [5.1, 5, 0.75], [5.1, 7.4, 0.7], [10.4, 2.8, 0.7], [21.8, 2.8, 0.75], [24, 2.8, 0.8], [29.1, 5, 0.75], [29.1, 13.6, 0.75]],
    flowers: [[8.4, 11, 15.5], [19.8, 22.2, 15.5], [24, 26.4, 15.5]],
    fence: [[3.2, 1, 31.2, 1], [3.2, 1, 3.2, 20.8], [31.2, 1, 31.2, 20.8], [3.2, 20.8, 15.5, 20.8], [17.5, 20.8, 25.8, 20.8], [29.4, 20.8, 31.2, 20.8]],
    paths: [[15.7, 15.2, 17.3, 21.4, 'stone'], [26, 16, 29.2, 21.4, 'drive'], [14.7, 1.4, 16.3, 3.6, 'stone'], [17.8, 1.4, 20.8, 2.9, 'stone']],
    street: { walk: [0, 21.2, 34, 22.4], road: [0, 22.4, 34, 28] },
    rugs: [[8, 10.7, 11.6, 13.4, 0x8e3b46], [15.6, 12, 17.4, 14.6, 0x2f5f56], [21.4, 9.9, 24.4, 11.8, 0x9a5a35], [21, 6.3, 24, 7.5, 0x5f4a7a], [8.6, 7.8, 11, 8.3, 0x3f6f5a]],
    creaks: [[15, 9.4, 15.9, 10.1], [12.2, 7.4, 13.1, 8.1], [19, 9.2, 19.9, 9.9], [12, 11.4, 12.9, 12.1], [25.2, 12.4, 26.1, 13.1], [20, 5.6, 20.9, 6.3]],
    lamps: [
      { id: 'kitchen', room: 'kitchen', x: 9.9, z: 6.6, color: [1, 0.78, 0.48], R: 8, k: 1.4 }, { id: 'dining', room: 'dining', x: 9.8, z: 12, color: [1, 0.72, 0.42], R: 7.5, k: 1.45 }, { id: 'back', room: 'back', x: 16, z: 6.4, color: [1, 0.8, 0.54], R: 6, k: 1.25 }, { id: 'foyer', room: 'foyer', x: 16.5, z: 12, color: [1, 0.76, 0.46], R: 7, k: 1.35 },
      { id: 'living', room: 'living', x: 24.37, z: 12.4, color: [1, 0.68, 0.38], R: 7.5, k: 1.4 }, { id: 'master', room: 'master', x: 21.25, z: 4.1, color: [1, 0.68, 0.42], R: 7, k: 1.35 }, { id: 'bath', room: 'bath', x: 26.2, z: 6.2, color: [0.85, 0.95, 1], R: 5.5, k: 1.3 },
      { id: 'stove', room: null, x: 10.8, z: 4.9, color: [1, 0.7, 0.34], R: 5.6, k: 1.15, gloss: 0.3 }, { id: 'fire', room: null, x: 22.9, z: 9.6, color: [1, 0.5, 0.2], R: 5.4, k: 1.15, fire: true, gloss: 0.6 },
      { id: 'street1', room: null, x: 18.4, z: 22.3, color: [1, 0.72, 0.36], R: 8.5, k: 1.7, city: true }, { id: 'street2', room: null, x: 6.4, z: 22.3, color: [1, 0.72, 0.36], R: 8, k: 1.5, city: true }, { id: 'truck', room: null, x: 16.7, z: 23.8, color: [1, 0.74, 0.42], R: 4.8, k: 1.3, city: true }, { id: 'porch', room: null, x: 16.5, z: 15.9, color: [1, 0.7, 0.38], R: 4.5, k: 1.05 },
      { id: 'flS', room: null, x: 13, z: 15.7, color: [1, 0.96, 0.84], R: 8, k: 2.5 }, { id: 'flE', room: null, x: 28.6, z: 8.6, color: [1, 0.96, 0.84], R: 7.5, k: 2.5 }, { id: 'flN', room: null, x: 17.4, z: 3.1, color: [1, 0.96, 0.84], R: 7.5, k: 2.5 },
    ],
    bulbs: [['kitchen', 9.9, 2.3, 6.65, 0.24, 0xffcf8a], ['dining', 9.8, 2.3, 12, 0.26, 0xffcf8a], ['back', 16, 2.3, 6.4, 0.18, 0xffd79a], ['foyer', 16.5, 2.3, 12, 0.22, 0xffd79a], ['bath', 26.2, 2.3, 6.2, 0.2, 0xe6f7ff], ['living', 24.37, 0.86, 12.35, 0.14, 0xffb765], ['master', 21.25, 0.82, 4, 0.12, 0xffb87c], ['stove', 10.76, 1.55, 4.1, 0.07, 0xffd08a], ['fire', 22.9, 0.2, 8.84, 0.09, 0xff7a2a], ['porch', 16.5, 2.35, 15.45, 0.13, 0xffc070], ['flS', 13, 2.43, 15.56, 0.17, 0xfff4d6], ['flE', 28.56, 2.43, 8.6, 0.17, 0xfff4d6], ['flN', 17.4, 2.43, 3.24, 0.17, 0xfff4d6]],
    truck: { drop: { x: 16.8, z: 23.7, r: 1.35 }, cab: { x: 11.6, z: 22.25 }, start: { x: 17.6, z: 21.9 } },
    phone: { x: 14.6, z: 13.9, a: 1, stand: { x: 15.25, z: 13.9, a: 3 } },
    boxes: { wire: { x: 5.85, z: 8.4, a: 3, stand: { x: 5.4, z: 8.4, a: Math.PI / 2 } }, power: { x: 28.35, z: 6.6, a: 1, stand: { x: 28.75, z: 6.6, a: -Math.PI / 2 } } },
    // Западная сторона остаётся тёмной: у окон столовой и кухни датчиков нет, но и повар рядом.
    floods: [{ id: 'flS', x: 13, z: 15.35, a: 0, r: 4.8, look: [9.7, 14.3] }, { id: 'flE', x: 28.35, z: 8.6, a: 1, r: 4.4, look: [27.3, 11] }, { id: 'flN', x: 17.4, z: 3.45, a: 2, r: 4.4, look: [20, 4.6] }],
    keys: [{ id: 'mat', x: 16.5, z: 15.75 }, { id: 'pot', x: 16.6, z: 3.1 }],
    exit: { x: 30.6, z: 21.8 }, giftWins: ['wDining', 'wDiningW'], ajar: ['dKitchen', 'dMaster', 'dMasterL', 'dBath'],
    beds: {
      // stand: стоит, а не сидит; use: что у него нельзя украсть незаметно. Вещь с пометкой dear: хозяин сразу звонит в полицию. late: сюда он заходит только с третьей прогулки, чтобы вскрытый сейф не заметили в первые минуты
      stove: { x: 10.7, z: 4.85, a: 2, y: 0, stand: true, use: 'pan', glow: 'stove', ear: 0.6, pose: 'cook', trip: ['cellar', 'fire', 'dining'], out: { x: 11, z: 5.3 } },
      master: { x: 22.6, z: 4.9, a: 0, y: 0.62, out: { x: 21.05, z: 5.2 }, lie: true, yawn: ['bath', 'kitchen'] },
    },
    folk: [{ kind: 'chef', at: 'stove', nap: [35, 50], naps: [40, 60] }, { kind: 'burly', at: 'master', nap: [160, 230], naps: [140, 200] }, { kind: 'thin', at: 'cinema', nap: [50, 75], naps: [60, 90] }],
    spots: { kitchen: { x: 13.6, z: 5, a: 2 }, fire: { x: 22.9, z: 9.75, a: 2 }, dining: { x: 11.8, z: 10.1, a: 2 }, bath: { x: 25.6, z: 5.2, a: 3 }, living: { x: 26.6, z: 9.6, a: 2 }, foyer: { x: 16.5, z: 11, a: 0 } },
    big: [
      { k: 'pan', x: 10.63, z: 4.24, y: 0.94, a: 0, size: 2, cost: 900, t: 1.1, trophy: true, dear: true },
      { k: 'mixer', x: 12.6, z: 4.1, y: 0.92, a: 0, size: 2, cost: 220, t: 0.9 }, { k: 'coffee', x: 6.45, z: 5.6, y: 0.85, a: 1, size: 2, cost: 240, t: 0.9 },
      { k: 'silver', x: 12.8, z: 8.73, y: 0.98, a: 2, size: 1, cost: 260, t: 0.6 }, { k: 'goldrec', x: 27.73, z: 13, y: 0.98, a: 3, size: 2, cost: 430, t: 1.2 }, { k: 'camera', x: 27.73, z: 13.9, y: 0.98, a: 3, size: 1, cost: 280, t: 0.6 }, { k: 'globe', x: 26.5, z: 8.85, y: 0.9, a: 0, size: 2, cost: 330, t: 0.7 },
    ],
    jewel: [[23.95, 4.05, 0.55, 0], [20.8, 8.15, 0.9, 2]], roomKeys: [],
    small: [{ k: 'watch', cost: 260 }, { k: 'silver', cost: 210 }, { k: 'wallet', cost: 140 }, { k: 'phones', cost: 150 }, { k: 'cup', cost: 190 }, { k: 'tablet', cost: 280 }, { k: 'perfume', cost: 130 }, { k: 'camera', cost: 210 }, { k: 'pig', cost: 140 }],
    places: [[9.4, 6.6, 0.92, 0], [10.6, 6.6, 0.92, 0], [9.8, 12, 0.76, 0], [11.4, 9.45, 0.9, 0], [14.6, 6.2, 0.85, 1], [14.6, 14.1, 0.78, 1], [23.2, 10.8, 0.4, 0], [27.2, 8.85, 0.9, 0], [21.6, 8.15, 0.9, 2]],
    notes: [[6.4, 6.6, 0.85, 1], [12.2, 9.45, 0.9, 0], [14.6, 5.2, 0.85, 1], [22.5, 10.8, 0.4, 0], [21.2, 8.15, 0.9, 2]],
    // ---------- подвал ----------
    floors: [{
      id: 'down', y: -2.95, box: [9, 4.6, 25.2, 14.6], style: { out: 0x8f8a82, pat: 6 },
      rooms: [
        { id: 'cellar', r: [9.2, 4.8, 15, 9.4], floor: 'concrete', paint: 0x8a6a52, pat: 6 },
        { id: 'office', r: [9.2, 9.6, 15, 14.4], floor: 'dark', paint: 0x3f5f56, pat: 1 },
        { id: 'lobby', r: [15.2, 4.8, 18.6, 10.4], floor: 'tile', paint: 0xa89a80, pat: 6 },
        { id: 'cinema', r: [18.8, 4.8, 25, 10.4], floor: 'carpet', paint: 0x5a3a4f, pat: 4 },
        { id: 'billiard', r: [15.2, 10.6, 25, 14.4], floor: 'dark', paint: 0x3f6f5a, pat: 1 },
      ],
      walls: [
        { dir: 'h', at: 4.6, from: 9, to: 25.2, open: [] }, { dir: 'h', at: 14.4, from: 9, to: 25.2, open: [] }, { dir: 'v', at: 9, from: 4.6, to: 14.6, open: [] }, { dir: 'v', at: 25, from: 4.6, to: 14.6, open: [] },
        { dir: 'v', at: 15, from: 4.8, to: 14.4, open: [{ t: 'door', id: 'bCellar', from: 7, to: 8 }, { t: 'door', id: 'bOffice', from: 12, to: 13 }] },
        { dir: 'v', at: 18.6, from: 4.8, to: 10.4, open: [{ t: 'door', id: 'bCinema', from: 9.2, to: 10.2 }] },
        { dir: 'h', at: 9.4, from: 9.2, to: 15, open: [{ t: 'door', id: 'bCelOff', from: 10.4, to: 11.4 }] },
        { dir: 'h', at: 10.4, from: 15.2, to: 25, open: [{ t: 'arch', id: 'bArch', from: 15.6, to: 17.2 }, { t: 'door', id: 'bCinBil', from: 23, to: 24 }] },
      ],
      things: [
        { k: 'boiler', r: [15.5, 4.8, 16.4, 5.5], h: 1.7, a: 0 }, { k: 'crates', r: [15.2, 8.6, 15.9, 9.8], h: 0.9, a: 1 },
        { k: 'winerack', r: [9.8, 4.8, 11.2, 5.25], h: 1.5, a: 0 }, { k: 'winerack', r: [11.3, 4.8, 12.7, 5.25], h: 1.5, a: 0 }, { k: 'winerack', r: [12.8, 4.8, 14.2, 5.25], h: 1.5, a: 0 }, { k: 'winerack', r: [9.2, 5.9, 9.65, 7.3], h: 1.5, a: 1 }, { k: 'bench', r: [11.2, 6.7, 12.9, 7.4], h: 0.9, a: 0 }, { k: 'lowshelf', r: [12.2, 9, 14, 9.4], h: 0.85, a: 2, s: 'bare' }, { k: 'crates', r: [9.2, 7.9, 9.9, 9.1], h: 0.9, a: 1 },
        { k: 'safe', r: [13.7, 9.6, 14.5, 10.2], h: 0.9, a: 0 }, { k: 'desk', r: [11.7, 9.6, 13.2, 10.3], h: 0.76, a: 0 }, { k: 'deskchair', r: [12.2, 10.45, 12.7, 10.9], h: 0.5, a: 2 }, { k: 'bookcase', r: [9.2, 11, 9.6, 12.4], h: 1.9, a: 1, s: 'plain' }, { k: 'closet', r: [9.2, 12.9, 9.85, 14.2], h: 2, a: 1, s: 'black', hide: { x: 10.2, z: 13.55 } }, { k: 'armchair', r: [11.6, 13.3, 12.6, 14.3], h: 0.86, a: 2, s: 'rust' }, { k: 'plant', r: [14.3, 13.7, 14.9, 14.3], h: 1.3, a: 0 },
        { k: 'tvstand', r: [20.4, 4.8, 23, 5.3], h: 0.5, a: 0, s: 'black' }, { k: 'coffeetable', r: [21, 6.6, 22.4, 7.2], h: 0.4, a: 0 }, { k: 'sofa', r: [20.6, 8, 22.8, 9], h: 0.86, a: 2, s: 'wine' }, { k: 'sidetable', r: [23, 8.2, 23.55, 8.75], h: 0.52, a: 0 }, { k: 'armchair', r: [19.2, 7.2, 20.2, 8.2], h: 0.86, a: 2, s: 'rust' }, { k: 'plant', r: [24.3, 4.9, 24.9, 5.5], h: 1.3, a: 0 }, { k: 'closet', r: [24.35, 6.4, 25, 7.7], h: 2, a: 3, s: 'black', hide: { x: 24, z: 7.05 } },
        { k: 'pooltable', r: [18.4, 11.8, 20.8, 13.2], h: 0.85, a: 0 }, { k: 'vitrine', r: [24.5, 11.8, 25, 13.8], h: 1.9, a: 3, s: 'dark' }, { k: 'dresser', r: [21, 10.6, 22.6, 11.1], h: 0.9, a: 0, s: 'dark' }, { k: 'stool', r: [22, 13.7, 22.4, 14.1], h: 0.7, a: 0 }, { k: 'stool', r: [22.8, 13.7, 23.2, 14.1], h: 0.7, a: 0 }, { k: 'plant', r: [15.3, 13.7, 15.9, 14.3], h: 1.3, a: 0 },
      ],
      rugs: [[19.8, 5.9, 23.4, 7.8, 0x3a2f5a], [11.3, 10.9, 13.7, 12.6, 0x8e3b46], [17.8, 11.4, 21.4, 13.6, 0x7a3f3a]],
      creaks: [],
      lamps: [
        { id: 'cellar', room: 'cellar', x: 12, z: 7, color: [1, 0.68, 0.36], R: 6.5, k: 1.3 }, { id: 'office', room: 'office', x: 12.95, z: 9.8, color: [0.72, 1, 0.66], R: 6.5, k: 1.35 }, { id: 'lobby', room: 'lobby', x: 16.4, z: 7.6, color: [1, 0.82, 0.56], R: 6.5, k: 1.3 }, { id: 'cinema', room: 'cinema', x: 23.27, z: 8.47, color: [1, 0.6, 0.46], R: 7, k: 1.2 }, { id: 'billiard', room: 'billiard', x: 19.6, z: 12.5, color: [0.9, 1, 0.78], R: 7, k: 1.45 },
        { id: 'film', room: null, x: 21.7, z: 5.6, color: [0.5, 0.62, 1], R: 6.4, k: 1.1, tv: true },
      ],
      bulbs: [['cellar', 12, 2.3, 7, 0.18, 0xffc88a], ['lobby', 16.4, 2.3, 7.6, 0.18, 0xffe0b0], ['billiard', 19.6, 2.2, 12.5, 0.26, 0xe8ffd0], ['office', 12.95, 1.03, 9.8, 0.08, 0x9dff9a], ['cinema', 23.27, 0.86, 8.42, 0.14, 0xffa880]],
      beds: { cinema: { x: 21.7, z: 8.45, a: 2, y: 0.42, use: 'bigtv', glow: 'film', ear: 0.7, stroll: ['billiard', 'office', 'lobby', 'cellar'], late: 'office', out: { x: 21.7, z: 7.6 } } },
      spots: { cellar: { x: 12, z: 5.75, a: 2 }, billiard: { x: 21.8, z: 11.5, a: 2 }, lobby: { x: 16.4, z: 9.6, a: 0 }, office: { x: 12.4, z: 11.4, a: 2 } },
      big: [
        { k: 'bigtv', x: 21.7, z: 5.02, y: 0.5, a: 0, size: 4, cost: 860, t: 2.2, glow: 'film' }, { k: 'console', x: 20.65, z: 5.05, y: 0.5, a: 0, size: 1, cost: 240, t: 0.5 }, { k: 'vr', x: 21.4, z: 6.9, y: 0.4, a: 0, size: 1, cost: 300, t: 0.4 },
        { k: 'cheese', x: 11.7, z: 7.05, y: 0.9, a: 0, size: 2, cost: 340, t: 0.8 }, { k: 'caviar', x: 12.8, z: 9.2, y: 0.85, a: 2, size: 1, cost: 360, t: 0.6 },
        { k: 'laptop', x: 12.3, z: 10, y: 0.76, a: 0, size: 2, cost: 430, t: 0.6 }, { k: 'robot', x: 24.73, z: 12.3, y: 0.98, a: 3, size: 1, cost: 290, t: 0.8 }, { k: 'watch', x: 24.73, z: 13.2, y: 0.98, a: 3, size: 1, cost: 380, t: 0.5 }, { k: 'boombox', x: 21.4, z: 10.85, y: 0.9, a: 0, size: 2, cost: 190, t: 0.7 },
      ],
      jewel: [], places: [[12.5, 7.05, 0.9, 0], [13.5, 9.2, 0.85, 2], [22.2, 10.85, 0.9, 0], [23.4, 8.62, 0.52, 0]],
      notes: [[22, 6.9, 0.4, 0], [21.8, 10.85, 0.9, 0], [13.2, 9.2, 0.85, 2]],
      safe: { x: 14.1, z: 9.9, a: 0, loot: [{ k: 'gold', x: 13.95, z: 9.9, y: 0.12, size: 2, cost: 980, t: 0.8 }, { k: 'recipe', x: 14.22, z: 9.92, y: 0.44, size: 1, cost: 720, t: 0.5 }, { k: 'cash', x: 13.95, z: 9.92, y: 0.44, size: 1, cost: 520, t: 0.5 }] },
      ajar: ['bCellar', 'bCinema', 'bCinBil'],
    }],
  };
  (root.HOUSES = root.HOUSES || {}).chef = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

// 5 уровень «Город», 5★: ювелирный магазин. Витрины под стеклом, первые лазеры и трое охранников: один ходит, один дремлет в дежурке, один сидит у камер внизу.
// Кругом город: тротуар вместо травы, соседние дома вместо забора. Трофей «Голубая луна» стоит в хранилище за лучами.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'jewel', level: 5, stars: 5, lockup: 'shut', siren: 'police', city: true, price: 0.5, box: [5, 3.4, 29, 14.8], target: 20000, jewelCost: 2600, mid: { x: 15, z: 8 },
    style: { out: 0xc9b795, pat: 12, trim: 0xe6dcc6, shutter: [0x24405e, 0x34587c], roof: 0x55617a, door: 0x24405e, fence: [0x2c3344, 0x232938], gable: 0xc9b795, stair: 0xe9e2d2, runner: 0x8e2440, modern: true, canopy: 0x24405e, bare: true, panel: 'wains' },
    roofs: [[5, 3.4, 29, 14.8, 0.6, 'flat']],
    rooms: [
      { id: 'salon', r: [5.2, 8.4, 19.4, 14.6], floor: 'ivory', paint: 0x2f6f78, pat: 1, rich: true, cur: [0x8e2440, 0xe5c063] },
      { id: 'viproom', r: [19.6, 8.4, 28.8, 14.6], floor: 'herr', paint: 0x8a3350, pat: 1, rich: true, cur: [0x24405e, 0xe5c063] },
      { id: 'jworks', r: [5.2, 3.6, 12.4, 8.2], floor: 'terra', paint: 0xb98a52, pat: 3, cur: [0xf4efe2, 0x2f6f78] },
      { id: 'back', r: [12.6, 3.6, 18.2, 8.2], floor: 'moro', paint: 0x8fa3a8, pat: 3 },
      { id: 'duty', r: [18.4, 3.6, 23.4, 8.2], floor: 'pine', paint: 0x5a7a8f, pat: 3, cur: [0xd9a24a, 0x7d4a2c] },
      { id: 'boss', r: [23.6, 3.6, 28.8, 8.2], floor: 'herr', paint: 0x3f6a58, pat: 1, rich: true, cur: [0x8e2440, 0xe5c063] },
    ],
    walls: `h 3.4 5 29: win wWorks 7.4 9.2; door back 13.4 14.4 lock; win wDuty 20.2 21.6; win wBoss 25.4 27.2 alarm
      h 14.6 5 29: win wShowW 6.4 9.4 alarm tall; door front 11.8 12.8 lock; win wShowE 15.2 18.2 alarm tall; win wVip 22.8 25.8 alarm
      v 5 3.4 14.8: win wWest 10.6 12 alarm
      v 28.8 3.4 14.8: win wEast 10.8 12.4 alarm
      h 8.2 5.2 28.8: door dWorks 6 7; door dBack 14.6 15.6; door dDuty 20.6 21.6; door dBoss 26.6 27.6 room=boss
      v 19.4 8.4 14.6: arch aVip 10.4 12.8
      v 12.4 3.6 8.2: door dWork2 5.6 6.6
      v 18.2 3.6 8.2: door dGuard 3.6 4.6
      v 23.4 3.6 8.2: door dBoss2 5.4 6.4 room=boss`,
    stairs: [{ r: [17, 4.6, 18.2, 8.2], lo: 'down' }],
    things: `jshow 5.3,13.9 1.8; jshow 8.7,13.9 1.2; jshow 14.7,13.9 1.2; jshow 17.5,13.9 1.6
      jcounter 7,10.2; jcounter 9.6,10.2; jcounter 15,10.2; jcounter 17.2,10.2 1.6; jtower 12,10.6; jwall 8.2,8.4; jwall 10.6,8.4; jwall 15.7,8.4 1.2; jpouf 8.2,12; jpouf 16.3,12; closet:black 5.2,12.4,1; plant 18.7,8.5; plant 18.75,13; clock 12.8,8.4
      jcounter 21,10.2,1 1.6; jcounter 26.8,10.2,1 2; jtower 23.8,10.4; chester:royal 21.6,13.4,2; wing:royal 24.4,13.5,2; jwall 23.2,8.4 1.8; closet:black 27.1,14,2; bust 19.7,13.9; bust 28.2,8.5; phonetable 19.6,9.2,1
      jbench 6.1,3.6; jbench 9.4,3.6; jpress 11.6,3.6; jkiln 5.2,3.7,1; jbench 5.2,5.6,1 1.4; table 8.4,6 1.8x0.8; stool 6.7,4.5,2; stool 10,4.6,2; lowshelf:plain 8.4,7.8,2
      locker 12.6,6.8,1; lowshelf:bare 15.2,3.6 1.4; plant 12.7,3.7; c_cartons 15.4,6.9
      armchair:navy 19,5.4,1; sofa:leather 18.5,7.1,2; fridge 22.6,3.6; counter:navy 20.2,3.6 1.4; table 21.2,5.6 1x1; jcooler 23,6.8,3; stool 21.4,6.8,2
      desk 25.6,5.4 1.6; armchair:leather 26,4.2; bookcase 23.6,3.6; bookcase:plain 28.4,3.7,3; plant 28,7.4; filecab 24.4,7.6,2; vitrine:dark 25,3.6 1.2
      c_board 13.6,15.6; c_bollard 7,19.6; c_bollard 8.8,19.6; c_bollard 10.6,19.6; c_bollard 13.9,19.6; c_bollard 19.8,19.6; c_bollard 24.6,19.6; c_bollard 27,19.6; c_bollard 29.4,19.6; c_news 20.4,19.4; c_hydrant 4.2,19.8; c_clock 22.4,17.4; gbench 9.2,16.8; gbench 18.2,16.8; gbench 25,16.8; topiary 27.6,16.5; car:navy 25,23,1; c_dump 9.2,1.5; c_cartons 11.2,1.7; bin 19.4,1.6`,
    trees: [[5.4, 17.4, 0.8], [15.8, 17.6, 0.75], [29.9, 17, 0.8]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 23.2, lot: [3.2, 1, 31.2], paths: [[11.2, 14.8, 13.4, 21.2, 'terra']], creaks: [], rugs: [],
    lamps: `salon 12.3,11.6 up white 11 1.2; viproom 24.2,11.6 up amber 9 1.5; jworks 8.8,5.8 up white 7.4 1.35; back 15,5.6 up soft 6 1.3; duty 20.8,6 up cold 6.4 1.25; boss 26.4,5.8 up amber 6.4 1.35`,
    floods: 'flN N 11.2 4.8 13.4,5; flE E 7 4.6 27.6,6', glows: [{ id: 'cityA', room: null, x: 4.2, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 12.3, z: 16, color: [0.5, 0.85, 1], R: 5, k: 0.8, city: true }, { id: 'showW', room: null, x: 7.9, z: 15.8, color: [1, 0.82, 0.54], R: 4.6, k: 0.85, city: true }, { id: 'showE', room: null, x: 16.7, z: 15.8, color: [1, 0.82, 0.54], R: 4.6, k: 0.85, city: true }], wire: 'W 7', power: 'E 5', pot: [12.4, 2.7],
    giftWins: ['wWorks', 'wDuty'], ajar: ['dWorks', 'dBack', 'dDuty', 'dWork2', 'dGuard'], exit: { x: 30.4, z: 21.8 },
    cams: 'camSalon 5.35,8.55,0.5 arc=0.65 r=8 T=9', motions: '',
    lasers: 'lzArch 19.5,10.4 19.5,12.8; lzVip 26.2,8.4 26.2,14.6',
    beds: {
      hall: { x: 15.6, z: 12.4, a: 1, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['vip1', 'back1', 'yardN', 'low1', 'sal1', 'sal2'], out: { x: 15.6, z: 12.4 } },
      nap: { x: 19.55, z: 5.9, a: 1, y: 0.46, ear: 0.5, doze: true, pose: 'doze', trip: ['coffee', 'works1', 'back1'], out: { x: 20.3, z: 5.9 } },
    },
    folk: [{ kind: 'guard', at: 'hall', nap: [26, 36], naps: [26, 38] }, { kind: 'guard', at: 'nap', nap: [190, 250], naps: [170, 230] }, { kind: 'guard', at: 'desk', nap: [100, 140], naps: [100, 140] }],
    spots: 'sal1 8.2,11.6,2; sal2 16.6,11.6,2; vip1 23,12.4,2; works1 9.2,5.4,0; back1 14.6,5.2,0; coffee 20.8,4.7,2 long; yardN 14,2.2,2 yard',
    big: `collar 7.55,10.6,0.65 $2600 s1 t0.6; rings 8.4,10.6,0.65 $1900 t0.5; bracelet 10.1,10.6,0.65 $1700 t0.5; collar 10.95,10.6,0.65 $2700 t0.6; pearls 15.55,10.6,0.65 $2100 t0.5; rings 16.4,10.6,0.65 $2000 t0.5; watch 17.65,10.6,0.65 $1600 t0.5; bracelet 18.3,10.6,0.65 $1800 t0.5
      egg 12.4,11,0.93 $5200 s2 t1; collar 21.4,10.65,0.65,1 $3000 t0.6; pearls 21.4,11.4,0.65,1 $2500 t0.5; collar 27.2,10.7,0.65,3 $3300 t0.6; rings 27.2,11.6,0.65,3 $2800 t0.5; egg 24.2,10.8,0.93 $5600 s2 t1
      scales 6.7,4.0,0.87 $900 s2 t0.7; pearls 9.0,6.4,0.76 $1500 t0.5; laptop 26.2,5.7,0.76,2 $1200 s2 t0.6; vase 25.7,3.85,0.98 $1700 s2 t0.9; coffee 20.8,3.9,0.92 $620 s2 t0.9; radio 21.7,6,0.76 $700 s2 t0.9`,
    jewel: '24.75,7.9,1,2; 9.3,8,0.85,2', small: 'watch 980; pocket 1300; wallet 620; cash 1500; tablet 860; camera 860; phones 620; perfume 620; cup 720; pocket 1100',
    places: '9.6,6.3,0.76,0; 9.9,3.95,0.87,0; 5.55,6.4,0.87,1; 9.2,8,0.85,2; 15.6,3.8,0.85,0; 21.5,5.8,0.76,0; 26.9,5.6,0.76,0; 19.8,9.8,0.78,1; 20.5,3.9,0.92,0; 5.55,6.0,0.87,1; 16.2,3.8,0.85,0',
    notes: '26.6,5.85,0.76,2; 21.9,6.4,0.76,0; 9.9,8,0.85,2', roomKeys: { dBoss: '15.9,3.8,0.85,0; 21.4,6.3,0.76,0' },
    floors: [{
      id: 'down', y: -2.95, box: [8.8, 3.4, 26.2, 14.8], style: { out: 0x9a958a, pat: 12 },
      rooms: [
        { id: 'lobby', r: [14.2, 3.6, 19.2, 10.2], floor: 'ivory', paint: 0xa8a08c, pat: 6 },
        { id: 'depot', r: [9, 3.6, 14, 10.2], floor: 'grid', paint: 0x6f7f8f, pat: 6 },
        { id: 'watchroom', r: [9, 10.4, 19.2, 14.6], floor: 'tile', paint: 0x4a5f78, pat: 6 },
        { id: 'gemvault', r: [19.4, 3.6, 26, 14.6], floor: 'nero', paint: 0x4a4a78, pat: 1, rich: true },
      ],
      walls: `h 3.4 8.8 26.2
        h 14.6 8.8 26.2
        v 8.8 3.4 14.8
        v 26 3.4 14.8
        v 14 3.6 10.2: door bDepot 8.4 9.4
        v 19.2 3.6 14.6: door bGem 8.8 9.8 room=gemvault
        h 10.2 9 19.2: door bWatch2 10.4 11.4; door bWatch 15.4 16.4`,
      things: `plant 14.3,3.7; gbench 14.3,5.4,1; knight 18.4,3.7; rope 17.6,9.7
        jdepot 9,3.6; jdepot 11.2,3.6 1.4; jdepot 9,5.8,1; safe 13.4,3.6,3; table 10.7,6 1.6x0.8; crates 12.75,7.4; filecab 9,8.6,1
        spydesk 12.4,10.4; deskchair 13.15,11.45,2; locker:dark 9,11.8,1; locker:dark 9,13.2,1; counter:navy 14.6,13.95,2 2; jcooler 18.8,12.4,3; armchair:navy 10.8,13.4,2; plant 18.5,13.9
        jtower 22.2,12.6; jcounter 20.2,4.4; jcounter 23.4,4.4; jtower 20,6.6; jtower 24.8,6.6; jdepot 25.6,8.3,3; jpouf 22.2,8.4; bust 19.5,13.8; bust 25.3,13.8`,
      rugs: [[21, 11.4, 24.2, 14.4, 0x2f4a7a, 'rugking'], [15, 8.6, 17, 10, 0x8e2440]],
      lamps: `lobby 16,7.6 up white 7 1.3; depot 11.4,6 up cold 6.6 1.25; watchroom 15.4,12.4 up cold 8 1.05; gemvault 22.6,9 up white 11 1.25`,
      glows: [{ id: 'spy', room: null, x: 13.4, z: 11.6, color: [0.45, 0.85, 1], R: 5.6, k: 1.15, gloss: 0.3 }],
      cams: 'camLobby 19.05,10.05,2.5 arc=0.65 r=6.6 T=8 ph=6', motions: 'motDepot 13.85,10.05,2.5 r=5.4 half=0.8 ph=2',
      lasers: 'lzA 19.4,11 26,11; lzB 19.4,7.9 26,7.9; lzC 22.8,3.6 22.8,7.9; lzD 19.4,12.2 21.8,14.6; lzE 26,12.2 23.6,14.6',
      beds: { desk: { x: 13.4, z: 11.75, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['depR', 'lobR', 'back1'], out: { x: 14, z: 12.4 } } },
      spots: 'depR 11.8,8.2,2; lobR 15.8,8.4,0; low1 16.8,11.8,0',
      big: `moongem 22.6,13,0.93 $16000 s3 t2 trophy dear; collar 20.75,4.8,0.65 $3600 t0.6; bracelet 21.6,4.8,0.65 $2400 t0.5; pearls 23.95,4.8,0.65 $3000 t0.5; rings 24.8,4.8,0.65 $3200 t0.5; egg 20.4,7,0.93 $6200 s2 t1; collar 25.2,7,0.93 $4200 t0.6
        cash 11.2,6.35,0.76 $2400 t0.5; tablet 15.2,14.2,0.92,2 $860 t0.5; radio 16,14.25,0.92,2 $700 s2 t0.9`,
      places: '11.8,6.5,0.76,0; 15.7,14.2,0.92,2; 14.8,14.3,0.92,2', notes: '16.3,14.1,0.92,2; 11,6.5,0.76,0; 14.3,10.75,0.76,0',
      safe: { x: 13.7, z: 4, a: 3, loot: 'cash 13.68,3.82,0.44,3 $3000 t0.5; jewel 13.7,4.15,0.44,3 $3400 t0.5; pocket 13.68,4,0.12,3 $2100 t0.5' }, roomKeys: { bGem: '13.9,10.75,0.76,0; 15.4,14.25,0.92,2' }, ajar: ['bDepot', 'bWatch', 'bWatch2'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).jewel = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

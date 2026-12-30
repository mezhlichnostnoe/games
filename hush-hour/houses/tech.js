// 6 уровень «Город», 5★: магазин техники. Новое здесь: ночной робот-патруль на колёсах. Он не слышит, зато видит, и у него свой аккумулятор.
// Добыча крупная и тяжёлая: унести много за раз нельзя, маршрут робота придётся выучить. Трофей «Робот будущего» стоит наверху в зале новинок за лучами.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'tech', level: 6, stars: 5, lockup: 'shut', siren: 'police', price: 0.62, box: [5, 3.4, 29, 15.2], target: 30000, jewelCost: 1500, mid: { x: 15, z: 8 },
    city: { sign: ['c_tsign', 1, 14.9, 0.42, 1.05], awn: 'c_led', porch: ['c_led', 0.62], tops: { 0: [['c_solar', 7, 6.2, 0], ['c_solar', 7, 9.4, 0], ['c_ac', 9.7, 5.2, 0], ['c_light', 7.6, 13.1, 0]], 1: [['c_dish', 27.4, 5.4, 0], ['c_solar', 14, 6.4, 0], ['c_solar', 18, 6.4, 0], ['c_ac', 23.4, 5.2, 0], ['c_ac', 25.4, 5.2, 0], ['c_light', 16.4, 11.6, 0], ['c_light', 24.6, 11.6, 0]] } },
    style: { out: 0xdfe6ee, pat: 12, trim: 0x2b3d63, shutter: [0x2b3d63, 0x3d5688], roof: 0x4a5a78, door: 0x1f86b8, fence: [0x2c3344, 0x232938], gable: 0xdfe6ee, stair: 0xe8edf2, runner: 0x1f86b8, leaf: 'doorg', modern: true, canopy: 0x2b3d63, bare: true },
    roofs: [[5, 3.4, 11, 15.2, 0.6, 'flat']],
    rooms: [
      { id: 'shop', r: [5.2, 8.6, 19.8, 15], floor: 'show', paint: 0x3a78b0, pat: 6, cur: [0x1f3a5c, 0x38c6e0] },
      { id: 'arena', r: [20, 8.6, 28.8, 15], floor: 'neon', paint: 0x5b449c, pat: 5, cur: [0x3a2a70, 0xff5fb0] },
      { id: 'repair', r: [5.2, 3.6, 10.2, 8.4], floor: 'rubber', paint: 0xd58a45, pat: 6, cur: [0xf4efe2, 0xd9743a] },
      { id: 'back', r: [10.4, 3.6, 13.4, 8.4], floor: 'rubber', paint: 0x6f9fb0, pat: 6 },
      { id: 'stock', r: [13.6, 3.6, 22.8, 8.4], floor: 'concrete', paint: 0x7f9ab0, pat: 6 },
      { id: 'post', r: [23, 3.6, 28.8, 8.4], floor: 'pine', paint: 0x4f8a86, pat: 3, cur: [0xd9a24a, 0x7d4a2c] },
    ],
    walls: `h 3.4 5 29: win wRepair 7.4 9; door back 11.4 12.4 lock; door load 18.4 19.6 lock; win wPost 24.6 26.2 small
      h 15 5 29: win wShowW 6.4 9.6 alarm tall; door front 12.2 13.2 lock; win wShowE 15.2 18.4 alarm tall; win wArena 22.6 25.8 alarm tall
      v 5 3.4 15.2: win wWest 11.4 12.8 alarm
      v 28.8 3.4 15.2: win wEast 11.4 12.8; win wEast2 5 6.2 alarm
      h 8.4 5.2 28.8: door dBack 12.1 13.1; arch aStock 14.2 16.2; door dPost 25.4 26.4
      v 19.8 8.6 15: arch aArena 12.6 14.6
      v 10.2 3.6 8.4: door dRepair 5.4 6.4
      v 13.4 3.6 8.4: door dStock 6.9 7.9
      v 22.8 3.6 8.4: door dGuard 5.8 6.8`,
    stairs: [{ r: [18.6, 8.6, 19.8, 12.2], hi: 'up' }],
    things: `washrow 5.4,8.6; tvwall 7.8,8.6; totem 11.1,8.65; closet:black 16.7,8.6; isle 6.3,10.7; lapisle 9.5,10.7; lapisle 6.3,12.9; isle 9.5,12.9; cashdesk 14.5,10.8; tcounter 14.7,13.2; tcounter 16.9,13.2; tgate 11.9,14.05; tgate 13.3,14.05; plant 5.25,14.35; plant 19.15,14.35
      simrig 20.5,8.75; simrig 22.9,8.75; vrpod 26.8,8.8; gamedesk 21.9,11.8; gamedesk 23.5,11.8; gamedesk 25.1,11.8; deskchair 22.45,12.7,2; gamechair 24,12.75,2; deskchair 25.65,12.7,2; arcade 28,10.55,3; gamechair 27.9,13.7,3; pouf6 26.4,14.05; closet:black 20,10.7,1
      fixbench 5.4,3.6; fixbench 5.2,5.6,1; stockrack 9.7,6.4,3; table 7.1,5.9 1.6x0.8; stool 7.7,6.9; filecab 9.3,3.6; lowshelf:plain 6.4,8,2; plant 5.3,7.7
      locker 12.75,3.7,3; phonetable 10.4,4,1; c_cartons 10.5,7.5
      stockrack 13.7,3.6; stockrack 15.8,3.6; stockrack 20.2,3.6; palletlow 17.4,5.2; palletlow 20.3,5.3; boxpile 13.7,5,1; boxpile 21.5,7.3; robodock 17.55,7.85,2; c_cartons 20.05,7.55
      spydesk 25.4,3.6; deskchair 26.15,4.65,2; fridge 23.05,3.6; counter:navy 23.1,7.75,2 1.9; locker:dark 28.15,6.6,3; armchair:navy 27.7,3.75; table 27,5.9,1 1x0.8; jcooler 28.4,8,2
      c_mascot 9.75,16.2; c_board 14.2,16.2; c_scoot 26.4,16; c_scoot 26.4,17; c_bollard 7,19.6; c_bollard 8.8,19.6; c_bollard 10.6,19.6; c_bollard 14.4,19.6; c_bollard 19.8,19.6; c_bollard 24.6,19.6; c_bollard 27,19.6; c_bollard 29.4,19.6; c_news 21.4,19.4; c_hydrant 4.2,19.8; c_clock 21.4,17.2; gbench 6.6,17.2; gbench 17.4,17.2; car:base 25,23,1; c_dump 14.2,1.5; c_cartons 16.4,1.7; c_cartons 20.2,1.7; bin 9.6,1.6`,
    trees: [[5.4, 17.8, 0.8], [15.9, 17.8, 0.75], [29.9, 17.2, 0.8], [23.6, 17.6, 0.7]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 23.2, lot: [3.2, 1, 31.2], paths: [[11.4, 15.2, 14, 21.2, 'stone']], creaks: [], rugs: [],
    lamps: `shop 12.4,12 up white 11 1.2; arena 24.2,12.4 up violet 8.4 1.5; repair 7.6,6.4 up amber 6.6 1.3; back 11.8,6 up soft 5 1.25; stock 18,6 up cold 8.4 1.2; post 26,6 up amber 6.4 1.3`,
    floods: 'flN N 14 4.8 13.6,5; flE E 9.6 4.6 27.6,6',
    glows: [{ id: 'spy', room: null, x: 26.4, z: 4.8, color: [0.45, 0.85, 1], R: 5, k: 1.15, gloss: 0.3 }, { id: 'bench', room: null, x: 7, z: 5.2, color: [1, 0.8, 0.5], R: 4.2, k: 1.05 }, { id: 'doorB', room: null, x: 11.9, z: 4.6, color: [1, 0.8, 0.5], R: 3.6, k: 0.95 }, { id: 'tvs', room: null, x: 9.3, z: 9.7, color: [0.4, 0.75, 1], R: 4.6, k: 0.75 }, { id: 'neonC', room: null, x: 21.4, z: 12.2, color: [0.2, 0.75, 1], R: 4.6, k: 0.8 }, { id: 'neonM', room: null, x: 27, z: 11.4, color: [1, 0.3, 0.75], R: 4.8, k: 0.8 }, { id: 'dock', room: null, x: 18, z: 7.2, color: [0.25, 0.9, 1], R: 2.6, k: 0.7 },
      { id: 'cityA', room: null, x: 4.2, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 14.6, z: 16.6, color: [0.25, 0.8, 1], R: 5.4, k: 0.95, city: true }, { id: 'showW', room: null, x: 8, z: 16.2, color: [0.6, 0.86, 1], R: 4.8, k: 0.85, city: true }, { id: 'showA', room: null, x: 24.2, z: 16.2, color: [1, 0.4, 0.85], R: 5, k: 0.9, city: true }],
    burn: ['bench', 'doorB', 'halo', 'tvs', 'neonC', 'neonM', 'dock', 'novel', 'film'], wire: 'W 6.4', power: 'E 8', pot: [10.4, 2.7],
    giftWins: ['wRepair', 'wEast'], ajar: ['dRepair', 'dStock', 'dBack', 'dGuard'], exit: { x: 30.4, z: 21.8 },
    cams: 'camShop 5.4,15,2.5 arc=0.6 r=8 T=9', motions: '',
    bots: [{ id: 'bot', dock: [18, 7.25], r: 5.2, route: '18,7.1; 15.2,7 s; 15.2,9.7; 13.4,9.9; 12.6,12.3 s; 5.75,12.3 s; 18.2,12.45; 19.3,12.95; 20.9,13.55 s; 24.6,14.1 s; 20.9,13.55; 19.3,12.95; 18.2,12.45; 13.5,12.3; 13.4,9.9; 15.2,9.7; 15.3,6.9; 18.2,6.8 s; 21.3,6.8 s' }],
    beds: {
      hall: { x: 17.4, z: 12.3, a: 1, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['stock1', 'land1', 'fut1', 'yardN', 'shop2', 'aren1', 'shop1'], out: { x: 17.4, z: 12.3 } },
      nap: { x: 28.2, z: 14.05, a: 3, y: 0.46, ear: 0.5, doze: true, pose: 'doze', trip: ['aren1', 'stock1', 'shop2'], out: { x: 27.3, z: 13.4 } },
      desk: { x: 26.4, z: 4.95, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['coffee', 'stock1', 'land1'], out: { x: 26.4, z: 5.6 } },
    },
    folk: [{ kind: 'guard', at: 'hall', nap: [24, 34], naps: [24, 36] }, { kind: 'guard', at: 'nap', nap: [180, 240], naps: [160, 220] }, { kind: 'guard', at: 'desk', nap: [100, 140], naps: [100, 140] }],
    spots: 'shop1 9,12.3,0; shop2 17.6,12.6,2; aren1 26.6,12.9,2; stock1 17,7,0; coffee 24,7.2,0 long; yardN 13.4,2.3,2 yard',
    big: `swatch 6.64,11.2,0.92 $1050 t0.5; tablet 8.36,11.2,0.92 $1100 t0.4; laptop 9.84,11.2,0.92 $1700 s2 t0.7; laptop 11.56,11.2,0.92 $1650 s2 t0.7; laptop 6.64,13.4,0.92 $1600 s2 t0.7; laptop 8.36,13.4,0.92 $1750 s2 t0.7; camera 9.84,13.4,0.92 $1450 t0.4; swatch 11.56,13.4,0.92 $1150 t0.5
      phones 15.2,13.6,0.65 $1500 t0.5; swatch 16.1,13.6,0.65 $1900 t0.5; swatch 17.5,13.6,0.65 $2000 t0.5; goldphone 18.35,13.6,0.65 $3400 t0.5; cash 15.1,11.2,1.06 $1300 t0.5; vacuum 12.5,9,0.02 $900 s2 t0.8
      gamepc 21.5,12.2,0.02 $3200 s3 t1.2; gamepc 27.1,12.2,0.02 $3400 s3 t1.2; vr 27.6,9.6,0.14 $1900 s2 t0.7; hoverb 20.4,14.6,0.02,1 $2600 s2 t0.8
      printer3 5.65,6.5,0.89,1 $2900 s3 t1.2; gamepc 8.3,6.25,0.76 $2700 s3 t1.2; vacuum 7.4,3.95,0.02 $850 s2 t0.8
      smartfridge 17.9,5.7,0.12 $9500 s6 t2.4 dear; bigspk 20.55,5.8,0.12 $2300 s3 t1.2; bigspk 21.1,5.8,0.12 $2300 s3 t1.2; projector 22.1,7.75,0.92 $2700 s2 t0.8; printer3 14.2,5.6,0.92,1 $2800 s3 t1.2
      coffee 23.7,8.05,0.92,2 $700 s2 t0.9; radio 27.4,6.5,0.76 $800 s2 t0.9; tablet 24.4,8,0.92,2 $900 t0.4`,
    jewel: '6.9,8.2,0.85,2; 27.5,6.5,0.76,0', small: 'watch 900; pocket 1100; wallet 640; cash 1300; tablet 900; camera 950; phones 700; phones 640; console 820; pocket 1000',
    places: '7.5,6.5,0.76,0; 5.55,6.9,0.89,1; 7.3,8.2,0.85,2; 6.7,8.2,0.85,2; 27.35,6.15,0.76,0; 23.4,8,0.92,2; 10.6,4.15,0.78,1; 5.6,5.95,0.89,1; 6.1,3.95,0.89,0; 24.75,8.05,0.92,2; 7.75,6.05,0.76,0',
    notes: '7.35,6.1,0.76,2; 27.5,6.85,0.76,0; 7.9,8.2,0.85,2', roomKeys: { dBoss: '10.6,4.55,0.78,1; 27.3,6.7,0.76,0; 6.4,3.95,0.89,0' },
    floors: [{
      id: 'up', y: 2.95, box: [11, 3.4, 29, 15.2], style: { out: 0xdfe6ee, pat: 12 }, roofs: [[11, 3.4, 29, 15.2, 0.6, 'flat']],
      rooms: [
        { id: 'audio', r: [11.2, 3.6, 15.6, 9.4], floor: 'herr', paint: 0xb04a5c, pat: 5, cur: [0x5a2438, 0xe5a24a] },
        { id: 'cinema', r: [11.2, 9.6, 15.6, 15], floor: 'carpet', tone: 0x7a3f6a, paint: 0x5a3f86, pat: 5, cur: [0x5a2438, 0xe5c063] },
        { id: 'landing', r: [15.8, 3.6, 21.2, 15], floor: 'show', paint: 0x2f8fa0, pat: 6, cur: [0x1f3a5c, 0x38c6e0] },
        { id: 'future', r: [21.4, 3.6, 28.8, 10.4], floor: 'neon', paint: 0x3f78c4, pat: 6, cur: [0x1f3a5c, 0x38c6e0] },
        { id: 'boss', r: [21.4, 10.6, 28.8, 15], floor: 'herr', paint: 0x37587a, pat: 1, rich: true, cur: [0x24405e, 0xe5c063] },
      ],
      walls: `h 3.4 11 29: win uAudio 12.4 14; win uLand 17.4 19.4; win uFut 23.6 26.6
        h 15 11 29: win uLand2 17.8 20.4; win uBoss 23.4 26.4
        v 11 3.4 15.2: win uWest 5.4 6.8
        v 28.8 3.4 15.2: win uEast 6 8; win uEast2 12 13.6
        v 15.6 3.6 15: door uAudioD 6.6 7.6; door uCinD 13 14
        h 9.4 11.2 15.6
        v 21.2 3.6 15: arch uFutA 5.4 7.4; door dBoss 12.4 13.4 room=boss
        h 10.4 21.4 28.8`,
      things: `audiowall 12.1,3.6; lowshelf:plain 15.2,4.4,3 1.6; sofa:plum 12.2,7.9,2; pouf6 13,6.2; plant 11.25,3.7; closet:walnut 11.2,5.9,1
        bigscreen 11.7,9.6; sofa:plum 12.2,12.2,2; chester:royal 12.2,13.9,2; table 11.25,10.9 0.8x0.8; plant 14.95,14.35
        totem 20.4,3.65; dronestand 17.5,5; pouf6 16.1,8.8; consolebar 15.8,10.4,1; modsofa 16.6,13.9,2; plant 15.9,14.35; closet:black 15.8,4.3,1
        ttower 25.6,6.4; ttower 27.9,3.75; ttower 27.9,9.4; tcounter 22.2,3.8; tcounter 24.6,9.55,2; dronestand 21.6,8.2
        desk 24.4,12.6 1.8; armchair:leather 24.8,11.3; bookcase 21.5,10.6; bookcase:plain 28.4,10.7,3; filecab 28.1,14.35,2; plant 21.5,14.3; aquarium 26.4,10.6; safe 23.2,10.6; wing:royal 22.2,13.9,2; halolamp 27.1,12.3`,
      rugs: [[23.6, 11.8, 27, 14.4, 0x2f4a7a, 'rugking']], creaks: [],
      lamps: `audio 13.4,6.4 up amber 6.4 1.35; cinema 13.4,12.2 up rose 6.4 1.2; landing 18.2,8 up white 9 1.25; future 25,7 up cold 8 1.2; boss 25,13 up amber 6.6 1.35`,
      glows: [{ id: 'halo', room: null, x: 26.4, z: 12.7, color: [1, 0.82, 0.54], R: 4.8, k: 1.15 }, { id: 'novel', room: null, x: 26, z: 6.8, color: [0.3, 0.8, 1], R: 5.4, k: 0.85 }, { id: 'film', room: null, x: 13.4, z: 11, color: [0.7, 0.6, 1], R: 3.6, k: 0.7 }],
      cams: 'camLand 21,14.8,2.45 arc=0.6 r=7.4 T=8 ph=4', motions: '',
      lasers: 'lzA 23.4,3.6 23.4,10.4; lzB 23.4,8.3 28.8,8.3; lzC 24.6,3.6 28.8,5.6',
      beds: {}, spots: 'land1 17.4,8,0; fut1 22.4,6.6,1',
      big: `proto 26,6.8,0.93 $15000 s4 t2 trophy dear; goldphone 28.3,4.15,0.93 $4600 t0.6; hoverb 28.3,9.8,0.93 $4200 s2 t0.8; swatch 22.7,4.2,0.65 $2400 t0.5; goldphone 23.6,4.2,0.65 $3600 t0.6; vr 25.1,9.95,0.65,2 $2900 s2 t0.7; swatch 26.1,9.95,0.65,2 $2500 t0.5
        bigspk 11.6,8.9,0.02,1 $2600 s3 t1.2; vinyl 15.2,5,0.86,3 $2400 s2 t0.8; projector 11.65,11.3,0.76 $3100 s2 t0.8; hoverb 20.8,12.2,0.02,1 $2300 s2 t0.8
        laptop 25,12.95,0.76 $1900 s2 t0.7; vase 28.5,14.65,1 $1600 s2 t0.9`,
      places: '25.7,12.85,0.76,0; 15.2,5.6,0.86,3; 11.5,11.1,0.76,0', notes: '15.2,4.75,0.86,3', jewel: '25.9,13,0.76,0',
      safe: { x: 23.6, z: 10.9, a: 0, loot: 'cash 23.45,10.92,0.44 $2400 t0.5; pocket 23.75,10.92,0.44 $2200 t0.5; goldphone 23.6,10.92,0.12 $2900 t0.5' }, ajar: ['uAudioD', 'uCinD'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).tech = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

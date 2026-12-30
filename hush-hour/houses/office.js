// 8 уровень «Город», 5★: офис миллиардера, который строит ракеты. Новое здесь: двери по карточке. Синяя карточка у дремлющего охранника, она открывает рабочие комнаты.
// Золотая у того, кто ходит: она открывает кабинет хозяина, а за кабинетом его личную коллекцию с золотой ракетой.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'office', level: 8, stars: 5, lockup: 'shut', siren: 'police', price: 0.76, box: [4.8, 3.2, 29.6, 15.2], target: 42000, jewelCost: 1800, mid: { x: 17, z: 8 },
    city: { sign: ['c_ofront', 0, 16.5, 0, 1], tops: { 1: [['c_heli', 24.6, 9, 0], ['c_solar', 8.4, 6, 0], ['c_solar', 11.4, 6, 0], ['c_ac', 15.4, 5, 0], ['c_ac', 17.4, 5, 0], ['c_dish', 7.4, 11.4, 0], ['c_light', 13.4, 13.6, 0], ['c_light', 19.6, 13.6, 0], ['c_light', 5.8, 13.8, 0], ['c_light', 28.6, 13.8, 0]] } },
    style: { out: 0xe6ebf1, pat: 13, trim: 0x37425a, shutter: [0x37425a, 0x4a5878], roof: 0x4a5878, door: 0x2c3240, fence: [0x2c3344, 0x232938], gable: 0xdfe6ee, stair: 0xe9e6de, runner: 0x2c4f8c, leaf: 'dooro', modern: true, canopy: 0x37425a, bare: true },
    roofs: [],
    rooms: [
      { id: 'lobby', r: [11.6, 8.4, 21.2, 15], floor: 'orbit', paint: 0xc9d4e2, pat: 6, cur: [0x2c4f8c, 0xffb27a] },
      { id: 'open', r: [5, 7.2, 11.4, 15], floor: 'office', paint: 0x8fc0c4, pat: 6, cur: [0xf4efe2, 0xe0813f] },
      { id: 'meet', r: [21.4, 9.2, 29.4, 15], floor: 'herr', paint: 0xe0a06a, pat: 3, cur: [0x2f5f6f, 0xf0d0a0] },
      { id: 'server', r: [5, 3.4, 11.4, 7], floor: 'grid', paint: 0x4a5f9a, pat: 6 },
      { id: 'back', r: [11.6, 3.4, 16.4, 8.2], floor: 'rubber', paint: 0x8fa0b8, pat: 6 },
      { id: 'post', r: [16.6, 3.4, 21.2, 8.2], floor: 'pine', paint: 0x4f8a86, pat: 3, cur: [0xd9a24a, 0x7d4a2c] },
      { id: 'lab', r: [21.4, 3.4, 29.4, 9], floor: 'labw', paint: 0xb8d6e6, pat: 6 },
    ],
    walls: `h 3.2 4.8 29.6: win wServ 6.4 7.4 small; door back 13.4 14.4 lock; win wBack 14.9 16.1; win wPost 18.4 20 small; win wLab 24.6 26 small
      h 15 4.8 29.6: win wOpen 6.2 9.6 alarm tall; win wLobL 14.4 15.6 alarm tall; door front 16 17 lock; win wLobR 17.4 18.6 alarm tall; win wMeet 23.2 27.6 alarm tall
      v 4.8 3.2 15.2: win wWest 10.6 12.4 alarm; win wWest2 7.8 9.2
      v 29.4 3.2 15.2: win wEast 10.8 12.4 alarm; win wLab2 5.6 7 small
      h 7 5 11.6: door dServer 8 9 room=server card=blue
      v 11.4 3.4 15: door dSide 7.3 8.15; arch aOpen 10.8 13
      h 8.2 11.6 21.4: door dBack 15.2 16.2; door dPost 17.8 18.8
      v 16.4 3.4 8.4: door dGuard 5.4 6.4
      v 21.2 3.4 15: door dMeet 12.8 13.8
      h 9 21.4 29.4: door dLab 24.8 25.8 room=lab card=blue`,
    stairs: [{ r: [20, 8.6, 21.2, 12.2], hi: 'up' }],
    things: `oreception 11.9,9.5; ochair 11.75,8.65; rocketbig 16.6,9.6; ogate 14.6,12.8; ogate 15.85,12.8; ogate 17.1,12.8; ogate 18.35,12.8; bench8 11.65,13.1,1; ofern 13.6,14.3; otower 19,10.4; osofa 18.9,14.05,2
      odesk 6,9,2; odesk2 6,9.8; odesk2 7.6,9,2; odesk 7.6,9.8; ochair 6.5,8.35; ochair 8.1,8.35; ochair 6.5,10.65,2; odesk2 6,12.1,2; odesk 6,12.9; odesk 7.6,12.1,2; odesk2 7.6,12.9; ochair 8.1,11.45; ochair 6.5,13.75,2; ochair 8.1,13.75,2; copier 9.35,7.25; locker:dark 5.05,7.25; whiteb 10.85,8.6,3
      meettable 24.2,11.3; ochair 24.5,10.65; ochair 25.4,10.65; ochair 26.3,10.65; ochair 24.5,12.65,2; ochair 25.4,12.65,2; ochair 26.3,12.65,2; aqua 26.9,9.25; obar 21.45,9.6,1; ofern 21.5,14.25; ofern 28.65,14.25; whiteb 28.85,12.5,3
      rack8 5.15,3.45; rack8 5.95,3.45; rack8 6.75,3.45; rack8 8.5,3.45; rack8 9.3,3.45; ups 10.3,3.45; otower 5.1,5.7; odesk2 10.55,5,3
      phonetable 11.65,4.2,1; locker 11.65,5.7,1; filecab 11.7,3.45; c_cartons 12.6,7.3; ofern 14,7.45; jcooler 15.95,3.5
      spydesk 17.6,3.45; deskchair 18.35,4.5,2; fridge 16.65,3.45; counter:navy 20.5,6.1,3 1.4; locker:dark 20.5,3.5,3; jcooler 16.65,4.6,1; copier 16.7,7.1,1
      suitrack 21.6,3.45; labbench 23.8,3.5; engine 27.5,3.6; satbig 26.8,7.4; labbench 21.45,5.8,1; stool 22.6,6.8; ocounter 24.4,5.9
      c_ototem 23,16.7; topiary 13.2,15.5; topiary 19,15.5; gbench 8.6,17.2; gbench 25.4,17.2; c_ocharge 28.4,18.4; c_ocharge 26.4,18.4; c_news 23.6,19.4; c_bollard 9,19.6; c_bollard 11,19.6; c_bollard 13,19.6; c_bollard 20.4,19.6; c_bollard 27.4,19.6; c_hydrant 4.2,19.8; car:navy 25,23,1; c_dump 16.8,1.5; c_cartons 19.6,1.6; c_cartons 22.2,1.6; bin 10.2,1.5; boxpile 12,1.2; c_scoot 24.4,1.5; palletlow 26.6,1.1; topiary 9,1.3; c_ocharge 28.6,1.4; gbench 6,1.2`,
    trees: [[4.4, 17.6, 0.8], [11.6, 18.6, 0.6], [21, 18.8, 0.6], [29.8, 17.2, 0.8]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 22.8, lot: [3.2, 1, 31.2], paths: [[14.2, 15.2, 18.8, 21.2, 'stone']], creaks: [],
    rugs: [[23.6, 10.4, 27.6, 13.5, 0xffffff, 'rugwave'], [15.5, 13.95, 17.5, 14.9, 0xffffff, 'rugorb'], [13.3, 4.1, 14.5, 7.5, 0x2c4f8c]],
    lamps: `lobby 16.6,11.6 up white 9.6 1.3; open 8.2,11.2 up warm 7 1.35; meet 25.4,12 up amber 7 1.3; server 8.2,5.4 up blue 5.6 1.3; back 14,5.8 up soft 5 1.25; post 18.9,5.8 up amber 6 1.3; lab 25.4,6.2 up cold 7 1.25`,
    floods: 'flN N 11.4 4.8 11,5; flE E 9.6 4.6 28.2,11',
    glows: [{ id: 'doorB', room: null, x: 13.9, z: 4.5, color: [1, 0.8, 0.5], R: 4, k: 1 }, { id: 'spy', room: null, x: 18.6, z: 4.7, color: [0.45, 0.85, 1], R: 5, k: 1.15, gloss: 0.3 }, { id: 'rock', room: null, x: 17.4, z: 10.8, color: [1, 0.78, 0.5], R: 4, k: 0.95 }, { id: 'racks', room: null, x: 7.2, z: 5, color: [0.4, 0.7, 1], R: 4.4, k: 1.15 }, { id: 'aqua', room: null, x: 27.8, z: 10.2, color: [0.4, 0.8, 1], R: 3.8, k: 1 }, { id: 'holo', room: null, x: 25.7, z: 11.8, color: [0.45, 0.8, 1], R: 3, k: 0.8 }, { id: 'desks', room: null, x: 7.6, z: 11.4, color: [0.55, 0.8, 1], R: 4.6, k: 0.75 }, { id: 'suits', room: null, x: 22.6, z: 4.7, color: [0.8, 0.92, 1], R: 3.4, k: 0.95 },
      { id: 'cityA', room: null, x: 4, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30.4, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 16.5, z: 16.8, color: [0.62, 0.86, 1], R: 6.4, k: 1.15, city: true }, { id: 'glassW', room: null, x: 8, z: 16.4, color: [0.7, 0.86, 1], R: 5, k: 0.9, city: true }, { id: 'glassE', room: null, x: 25.4, z: 16.4, color: [1, 0.8, 0.56], R: 5, k: 0.95, city: true }],
    burn: ['doorB', 'rock', 'racks', 'aqua', 'holo', 'desks', 'suits', 'bank', 'sky', 'altar', 'moon', 'caps'], wire: 'W 8.2', power: 'E 8', pot: [12.4, 2.5],
    giftWins: ['wBack', 'wWest2'], ajar: ['dBack', 'dPost', 'dMeet', 'dSide'], exit: { x: 30.4, z: 21.8 },
    cams: 'camLobby 21.05,8.5,-0.8 arc=0.55 r=7.6 T=9; camOpen 11.25,14.85,2.5 arc=0.5 r=6.4 T=7 ph=2', motions: '',
    lasers: 'lzS 5,5.1 10.5,5.1',
    beds: {
      hall: { x: 18.6, z: 9.2, a: 3, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['land1', 'lou1', 'land2', 'land3', 'lob1', 'open1', 'open2', 'meet1', 'lob2'], out: { x: 18.6, z: 9.2 } },
      nap: { x: 11.98, z: 14, a: 1, y: 0.42, ear: 0.5, doze: true, pose: 'doze', trip: ['open1', 'lob1', 'yardN'], out: { x: 12.6, z: 14 } },
      desk: { x: 18.6, z: 4.8, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['coffee', 'back1', 'meet1'], out: { x: 18.6, z: 5.4 } },
    },
    folk: [{ kind: 'guard', at: 'hall', card: 'gold', nap: [30, 40], naps: [26, 40] }, { kind: 'guard', at: 'nap', card: 'blue', nap: [180, 240], naps: [150, 210] }, { kind: 'guard', at: 'desk', nap: [90, 130], naps: [90, 130] }],
    spots: 'lob1 15.2,12.2,2; lob2 18.6,12.4,3; open1 9.9,11.2,3; open2 10.5,8.5,3; meet1 23,13.6,1; back1 14.4,5.4,2; coffee 17.7,5.6,0 long; yardN 12.4,2.3,2 yard',
    big: `satell 19.4,10.8,0.91 $3200 s2 t0.8; cash 12.2,9.75,0.77,2 $1300 t0.5
      laptop 7.26,9.28,0.77,2 $1300 t0.6; rover 8.86,13.44,0.77 $2300 s2 t0.8; cradle 7.94,9.26,0.77,2 $1000 t0.5; laptop 6.34,13.42,0.77 $1300 t0.6
      brief 24.98,11.62,0.77,2 $3600 s2 t0.8; coffee 21.8,11.32,0.95,1 $900 s2 t0.9; laptop 26.42,12.32,0.77 $1500 t0.6
      chip 5.35,6.1,0.91 $3400 t0.6; chip 5.7,6.1,0.91 $3000 t0.6; drone 11.05,6.25,0.77,3 $1900 s2 t0.8
      spacehelm 24.75,6.3,0.66 $3600 s2 t0.8; moonrock 25.4,6.3,0.66 $4200 t0.6; award 26.05,6.3,0.66 $2200 t0.5; satell 25.5,4.2,0.88 $3000 s2 t0.8; rover 22.12,6.5,0.88,1 $2700 s2 t0.8
      radio 20.82,6.5,0.93,3 $800 s2 t0.9; coffee 20.82,7.15,0.93,3 $700 s2 t0.9`,
    jewel: '14.6,9.75,0.77,2; 18.05,4,0.76,2', small: 'watch 950; pocket 1150; wallet 700; cash 1300; pocket 1050; award 1300; cradle 1100; bigcoin 1500; cash 1200; phones 900',
    places: '7.26,10.34,0.77,0; 7.94,10.32,0.77,0; 6.34,12.36,0.77,2; 8.86,12.38,0.77,2; 11.85,4.75,0.78,1; 19.4,4,0.76,2; 24.65,12.1,0.77,1; 12.2,3.8,1,0; 11.05,5.4,0.77,3',
    notes: '11.85,4.4,0.78,1; 19.05,4.05,0.76,2; 11.9,3.8,1,0', roomKeys: {},
    floors: [{
      id: 'up', y: 2.95, box: [4.8, 3.2, 29.6, 15.2], style: { out: 0xe6ebf1, pat: 13 }, roofs: [[4.8, 3.2, 29.6, 15.2, 0.6, 'flat']],
      rooms: [
        { id: 'landing', r: [14.4, 3.4, 21.2, 15], floor: 'orbit', paint: 0xc9d4e2, pat: 6, cur: [0x2c4f8c, 0xffb27a] },
        { id: 'lounge', r: [5, 9.4, 14.2, 15], floor: 'pine', paint: 0x8cc08a, pat: 3, cur: [0xf4efe2, 0x5a8a6a] },
        { id: 'acct', r: [5, 3.4, 14.2, 9.2], floor: 'office', paint: 0xd9b46a, pat: 6, cur: [0x2f5f6f, 0xf0d0a0] },
        { id: 'boss', r: [21.4, 6.4, 29.4, 15], floor: 'herr', paint: 0x3f5f8f, pat: 1, rich: true, cur: [0x24405e, 0xe5c063] },
        { id: 'coll', r: [21.4, 3.4, 29.4, 6.2], floor: 'granite', paint: 0x33427a, pat: 5 },
      ],
      walls: `h 3.2 4.8 29.6: win uLand 18.6 20.4
        h 15 4.8 29.6: win uLou 7 11.6; win uFront 15.4 17.6; win uBoss 23 27.8
        v 4.8 3.2 15.2: win uWest 11 13; win uWest2 5.6 7.2
        v 29.4 3.2 15.2: win uEast 9.6 12
        v 14.2 3.4 15: door dAcct 5.6 6.6 room=acct card=blue; arch uLounge 11 13.4
        h 9.2 5 14.4
        v 21.2 3.4 15: door dBoss 13.2 14.2 room=boss card=gold
        h 6.2 21.4 29.4: door dColl 22.2 23.2 room=coll card=gold`,
      things: `capsule 15.8,4.4; closet:walnut 18.7,3.45; osofa 14.5,8.2,1; otable 15.7,9.1,1; ofern 14.45,7.2; ofern 14.45,14.25; bench8 17,14.45,2; ofern 19.1,14.3; otower 17.6,8.6
        obar 5.3,9.45; ofern 7.7,9.45; pooltable 8.9,11.4; masschair 11.6,9.5; masschair 12.9,9.5; golfmat 5.3,14.1; arcade 10.6,9.45; ofern 13.45,14.25; otable 11.6,13.4
        filewall 5.1,3.45; filewall 7.2,3.45; filewall 11,3.45; moneybench 6.2,5.9; ochair 6.9,6.8,2; moneybench 9.4,5.9; ochair 10.1,6.8,2; odesk 5.05,7.2,1; ochair 5.95,7.7,3; filecab 9.4,3.5; ofern 13.4,8.4; locker:dark 13.5,3.6,3
        bossdesk 24.4,9,2; bosschair 25.2,8; oglobe 28.3,8.4; oshelf 27.35,6.45; golfmat 24.6,14.05; osofa 21.5,8.3,1; otable 22.7,9.1,1; masschair 27.4,11.4,3; ofern 21.5,7.45; ofern 28.6,14.2; safe 28.75,10.2,3; closet:walnut 21.45,10.8,1; otower 24.9,11.6
        rocketped 27.3,4; otower 24,3.5; otower 25.4,3.5; ocounter 21.5,3.45`,
      rugs: [[24, 8.8, 27.2, 10.9, 0x2c4f8c, 'rugking'], [15.7, 11, 19.5, 13.5, 0xffffff, 'rugorb'], [8.2, 10.9, 12, 13.3, 0xffffff, 'rugwave']], creaks: [],
      lamps: `landing 17.6,9.4 up white 9 1.3; lounge 9.6,12.2 up warm 7.6 1.35; acct 9.6,6.4 up amber 7.6 1.3; boss 25.4,10.8 up amber 7.4 1.35; coll 25.4,4.8 up blue 6 1.2`,
      glows: [{ id: 'sky', room: null, x: 25.4, z: 7.6, color: [0.6, 0.6, 1], R: 4.4, k: 1 }, { id: 'moon', room: null, x: 28.6, z: 9, color: [1, 0.92, 0.72], R: 3, k: 0.95 }, { id: 'altar', room: null, x: 28, z: 4.9, color: [1, 0.72, 0.36], R: 3.4, k: 1.15 }, { id: 'bank', room: null, x: 8.4, z: 6.2, color: [1, 0.86, 0.56], R: 4.8, k: 1.1 }, { id: 'caps', room: null, x: 16.8, z: 6.6, color: [0.5, 0.86, 1], R: 3.6, k: 0.95 }],
      cams: 'camUp 14.55,3.6,0.6 arc=0.5 r=7.4 T=8 ph=4', motions: '',
      lasers: 'lzC 23.7,3.4 23.7,6.2; lzD 26.8,3.4 26.8,6.2; glC 24.2,3.4 24.2,6.2 go=2.1 T=9',
      beds: {}, spots: 'land1 18.6,12.8,2; land2 19,5.2,1; lou1 10.2,13.9,3; land3 20.2,13.6,1',
      big: `goldrock 28.05,4.75,0.87 $24000 s3 t2 trophy dear; spacehelm 24.4,3.9,0.91 $5000 s2 t0.8; moonrock 25.8,3.9,0.91 $5600 t0.6; bigcoin 22,3.85,0.66 $3000 t0.6; satell 22.8,3.85,0.66 $4000 s2 t0.8
        spacehelm 18,9,0.91 $3400 s2 t0.8; award 16,9.6,0.42,1 $1500 t0.5
        brief 7.94,6.48,0.77 $4200 s2 t0.8; cash 6.64,6.55,0.77 $1700 t0.5; cash 9.84,6.55,0.77 $1700 t0.5; brief 11.14,6.48,0.77 $4000 s2 t0.8; laptop 5.57,8.46,0.77,1 $1300 t0.6
        goldclub 6.4,13.8,0.02 $2400 s2 t0.8; bonsai 12.2,13.7,0.42 $1900 s2 t0.8; coffee 5.78,9.8,0.95 $900 s2 t0.9
        goldclub 26.3,13.75,0.02 $2600 s2 t0.8; bonsai 24.66,9.5,0.77,2 $2200 s2 t0.8; cradle 26.15,9.33,0.77,2 $1400 t0.5; chip 25.1,12,0.91 $4400 t0.6; bigcoin 25.48,12,0.91 $2400 t0.6; award 23,9.6,0.42,1 $1500 t0.5`,
      places: '25.05,9.3,0.77,2; 26.55,9.35,0.77,2; 9.95,3.8,1,0', notes: '9.55,3.8,1,0', jewel: '5.45,7.5,0.77,1',
      safe: { x: 29.05, z: 10.6, a: 3, loot: 'cash 29.05,10.45,0.44 $2800 t0.5; bigcoin 29.05,10.75,0.44 $3200 t0.5; moongem 29.05,10.6,0.12 $3800 t0.5' }, ajar: [],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).office = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

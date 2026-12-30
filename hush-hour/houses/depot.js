// 9 уровень «Город», 5★: склад аукционного дома. Новое здесь: закрытые ящики. Что внутри, снаружи не видно: можно вскрывать наугад, найти каталог торгов наверху или купить сканер.
// Лоты каждую ночь лежат по-новому. Главный лот, золотой слон с часами, всегда в одном из больших ящиков хранилища за синей дверью. В одном из ящиков спит кот.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'depot', level: 9, stars: 5, lockup: 'shut', siren: 'police', price: 0.8, box: [4.8, 3.2, 29.6, 15.2], target: 50000, wishMin: 2200, jewelCost: 2000, mid: { x: 17, z: 8 },
    city: { sign: ['c_dfront', 0, 19.9, 0, 1], tops: { 0: [['c_dgate', 7.1, 15.3, 0, 1, 0], ['c_dgate', 14.6, 15.3, 0, 1, 0]], 1: [['c_dsaw', 7.2, 6.2, 0], ['c_dsaw', 11.4, 6.2, 0], ['c_dsaw', 15.6, 6.2, 0], ['c_dsaw', 7.2, 10.4, 0], ['c_dsaw', 11.4, 10.4, 0], ['c_dsaw', 15.6, 10.4, 0], ['c_tank', 26.8, 6.2, 0], ['c_ac', 22, 5.4, 0], ['c_ac', 22, 7.4, 0], ['c_light', 6, 13.9, 0], ['c_light', 13.5, 13.9, 0], ['c_light', 28.4, 13.9, 0], ['c_ac', 25.4, 11.4, 1]] } },
    style: { out: 0xb9573f, pat: 5, trim: 0xead9b8, shutter: [0x1f5a48, 0x2a7460], roof: 0x4a4a55, door: 0x1f5a48, fence: [0x2c3344, 0x232938], gable: 0xc9674c, stair: 0x8a5a38, runner: 0xa8323a, leaf: 'doordf', cards: { blue: 'doordb' }, modern: true, canopy: 0x1f5a48, bare: true },
    roofs: [],
    rooms: [
      { id: 'hall9', r: [5, 3.4, 17, 15], floor: 'dock', paint: 0xd9b78a, pat: 6 },
      { id: 'pack', r: [17.2, 3.4, 22.6, 9.2], floor: 'pine', paint: 0x8fbfa8, pat: 6 },
      { id: 'reg', r: [17.2, 9.4, 22.6, 15], floor: 'parq', paint: 0x3f7a66, pat: 1, rich: true, cur: [0xa8323a, 0xe5c063] },
      { id: 'cage', r: [22.8, 3.4, 29.4, 10.4], floor: 'granite', paint: 0x4a6494, pat: 6 },
      { id: 'post', r: [22.8, 10.6, 29.4, 15], floor: 'pine', paint: 0xc9945a, pat: 3, cur: [0x2f5f6f, 0xf0d0a0] },
    ],
    walls: `h 3.2 4.8 29.6: win wHallN 6.6 8.2; door back 13.4 14.4 lock; win wPack 18.8 20.2 small
      h 15 4.8 29.6: win wHallS 9.6 12 alarm tall; door front 19.4 20.4 lock; win wPostS 24.2 27.4 alarm
      v 4.8 3.2 15.2: win wWest 10.6 12.2 alarm; win wWest2 5 6.4
      v 29.4 3.2 15.2: win wEast 11.8 13.4 alarm
      v 17 3.4 15: door dPack 6.4 7.4; door dHall 12.8 13.8
      h 9.2 17.2 22.8: door dBackL 18.2 19.2
      v 22.6 3.4 15: door dCage 6.5 7.5 room=cage card=blue; door dPost 13.7 14.7
      h 10.4 22.8 29.4`,
    stairs: [{ r: [21.3, 9.6, 22.5, 13.2], hi: 'up' }],
    things: `wrack 5.05,7.1,1; wrackb 5.05,12.7,1; wrackc 8,5,3; wrackb 8.6,5,1; wrack 8,7,3; wrackc 8.6,7,1; wrackb 8,10.8,3; wrack 8.6,10.8,1; wrackb 12.2,5,3; wrack 12.8,5,1; wrackc 12.2,7,3; wrackb 12.8,7,1; wrack 12.2,10.8,3; wrackc 12.8,10.8,1
      palwrap 5.1,3.5; palwrap 9.7,3.5; palwrap 11,3.5; picstand 14.9,3.5; conveyor 16.1,8.4,3; forklift 14.3,12.5; statwrap 8.2,14,2; statwrap 12.4,14,2; statwrap 16,4.9,3
      boxl 10,5.3,1; boxm 9.25,8.9,1; boxs 11.4,7.6,3; boxs 7.25,6.2,3; boxm 5.1,9.4,1; boxl 13.5,5.1,1; boxs 13.5,7.7,1; boxm 9.3,11.4,1; boxs 11.4,11.8,3
      packtab 18.3,3.5; packtab 18.8,5.8,2; boxm 21.4,3.5; boxs 17.3,3.5,1; locker:dark 19.9,8.5,2; stool 19.6,5
      lotdesk 17.25,10.35; apalm 17.3,14.2; dtower 17.3,11.7,1
      meshrack 23.1,3.45; meshrack 24.8,3.45; meshrack 26.5,3.45; boxl 28.2,3.7,3; boxl 28.2,5.7,3; boxl 28.2,7.7,3; boxs 22.9,4.45,1; boxs 22.9,8.3,1; dtower 25.2,6.4
      spydesk 25.2,10.65; deskchair 25.95,11.7,2; fridge 28.5,10.65; phonetable 22.85,11.5,1; locker:dark 22.85,10.65; counter:navy 28.7,13.2,3 1.5; jcooler 27.7,10.7; filecab 22.9,12.6,1
      c_dtotem 23,16.7; topiary 16.4,15.5; topiary 22.6,15.5; gbench 25.6,17.2; c_dpal 9.4,16.4; c_dcart 11.2,17; c_news 27.6,19.4; c_bollard 9,19.6; c_bollard 11,19.6; c_bollard 13,19.6; c_bollard 25.4,19.6; c_hydrant 4.2,19.8; car:navy 25,23,1; c_dump 16.8,1.5; c_cartons 20.4,1.6; c_cartons 22.6,1.6; bin 9.6,1.5; c_dpal 11,1.2; c_dcart 24.6,1.4; c_dpal 27,1.1; topiary 7.9,1.3; c_dtruck 5.9,15.55`,
    trees: [[4.4, 17.6, 0.8], [29.8, 17.2, 0.8], [15, 18.8, 0.6], [23.8, 18.8, 0.6]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 22.8, lot: [3.2, 1, 31.2], paths: [[17.6, 15.2, 22.2, 21.2, 'stone'], [5.4, 15.2, 16.4, 21.2, 'stone']], creaks: [],
    rugs: [[18.4, 11.9, 21.1, 13.6, 0xffffff, 'rugauc'], [19.1, 14.05, 20.7, 14.9, 0xffffff, 'ruggrn'], [13.7, 9.1, 15.9, 12.3, 0xffffff, 'rugmark'], [5.9, 3.6, 7.9, 4.8, 0xffffff, 'rugmark']],
    lamps: `hall9 11,9.4 up amber 11 1.45; pack 19.8,6.6 up white 6.2 1.3; reg 19.4,12.4 up amber 6.6 1.35; cage 25.8,7 up blue 7 1.3; post 26,12.8 up warm 6.4 1.3`,
    floods: 'flN N 10.4 4.8 10.6,5; flE E 9.6 4.6 27.6,12',
    glows: [{ id: 'doorB', room: null, x: 13.9, z: 4.4, color: [1, 0.8, 0.5], R: 4, k: 1 }, { id: 'spy', room: null, x: 26.2, z: 11.9, color: [0.45, 0.85, 1], R: 5, k: 1.15, gloss: 0.3 }, { id: 'belt', room: null, x: 15.4, z: 9.8, color: [1, 0.72, 0.36], R: 4.6, k: 1 }, { id: 'aisle', room: null, x: 6.9, z: 9.4, color: [1, 0.74, 0.4], R: 5, k: 0.95 }, { id: 'aisle2', room: null, x: 10.6, z: 12.6, color: [1, 0.76, 0.46], R: 5, k: 0.95 }, { id: 'desk9', room: null, x: 19, z: 11.6, color: [1, 0.8, 0.5], R: 4.2, k: 1 }, { id: 'gold9', room: null, x: 27.4, z: 6.6, color: [1, 0.76, 0.4], R: 4.4, k: 1.15 }, { id: 'nets', room: null, x: 25.4, z: 4.8, color: [0.5, 0.76, 1], R: 4.6, k: 1.1 },
      { id: 'cityA', room: null, x: 4, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30.4, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 19.9, z: 16.8, color: [1, 0.82, 0.5], R: 6.6, k: 1.25, city: true }, { id: 'gateA', room: null, x: 7.1, z: 16.6, color: [1, 0.78, 0.46], R: 5, k: 1.05, city: true }, { id: 'gateB', room: null, x: 14.6, z: 16.6, color: [1, 0.78, 0.46], R: 5, k: 1.05, city: true }],
    burn: ['doorB', 'belt', 'aisle', 'aisle2', 'desk9', 'gold9', 'nets', 'stage', 'bids', 'glass9', 'clock9', 'tea', 'paint9', 'top9'], wire: 'W 8.2', power: 'E 8', pot: [12.6, 2.5],
    giftWins: ['wHallN', 'wWest2'], ajar: ['dPack', 'dHall', 'dBackL', 'dPost'], exit: { x: 30.4, z: 21.8 },
    crates: { rich: 'cage', cat: true, on: 1, swap: 2,
      best: 'elephant $30000 s3 t2 trophy; violin $7600 s2 t0.8; gramoph $6800 s2 t0.8; comic $6200 t0.6; stampbook $5800 t0.6',
      pool: 'rockhorse $6400 s3 t1.2; samovar $4400 s2 t0.8; dragvase $5200 s2 t0.8; sailship $4600 s2 t0.8; retrocam $4000 s2 t0.8; chessset $4400 t0.6; typewr $3600 t0.7; bigcoin $3400 t0.5; ducks $90 t0.6; plunger $60 t0.5; sockbox $40 t0.5',
      book: '26.35,5.75,0.78; 25.4,5.85,0.78; 28.85,4,0.95,3' },
    cams: 'camHall 16.85,3.55,-0.6 arc=0.5 r=7.6 T=9; camCage 29.25,10.25,2.55 arc=0.45 r=6.6 T=8 ph=2', motions: '',
    lasers: 'lzA 24.4,4.15 24.4,10.4; glB 25.6,7.4 28.1,7.4 goz=2 T=8; lzC 27.4,4.15 27.4,10.4',
    bots: [{ id: 'botHall', route: '11.7,4.5 stop; 6.5,4.5; 6.5,8.8; 7.2,10; 11.4,10.05 stop; 15.2,10; 15.2,4.6' }],
    beds: {
      hall: { x: 20.6, z: 13.8, a: 3, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['reg1', 'hall1', 'hall2', 'hall3', 'pack1', 'land1', 'auc1', 'auc2', 'vip1', 'reg1'], out: { x: 20.6, z: 13.8 } },
      desk: { x: 26.2, z: 12, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['coffee', 'reg1', 'pack1', 'yardN'], out: { x: 26.2, z: 12.6 } },
    },
    folk: [{ kind: 'guard', at: 'hall', nap: [30, 40], naps: [26, 40] }, { kind: 'guard', at: 'nap', card: 'blue', nap: [180, 240], naps: [150, 210] }, { kind: 'guard', at: 'desk', nap: [90, 130], naps: [90, 130] }],
    spots: 'reg1 19,13.4,3; hall1 14.6,9.9,3; hall2 7.2,10,1; hall3 10.6,13.4,2; pack1 20.4,7.6,1; coffee 28.2,12.8,1 long; yardN 14.2,2.3,2 yard',
    big: `dragvase 17.7,12.1,0.91,1 $3600 s2 t0.8; cash 18.3,10.7,1.1 $1300 t0.5; teaset 20.1,3.95,0.95 $2400 t0.6; laptop 19.4,6.25,0.95,2 $1500 t0.6
      bigcoin 25.42,6.8,0.91 $3400 t0.6; bustg 25.78,6.8,0.91 $3800 t0.6; carpetr 14.7,11.3,0.02,1 $3600 s3 t1
      radio 29,13.6,0.93,3 $800 s2 t0.9; retrocam 16,14.3,0.02,3 $3000 s2 t0.8`,
    jewel: '19.8,10.7,1.1; 25.6,11.05,0.76', small: 'watch 950; pocket 1150; wallet 700; cash 1300; pocket 1050; swatch 1200; bigcoin 1500; cash 1200; phones 900; pocket 980',
    places: '18.9,3.95,0.95,0; 20.7,6.25,0.95,2; 19.2,10.7,1.1; 26.9,11.05,0.76; 23.05,12.2,0.78,1; 23.2,12.95,1,1; 29,14.3,0.93,3',
    notes: '23.05,11.8,0.78,1; 26.6,11.05,0.76; 18.75,10.7,1.1', roomKeys: { dAuc: '19,10.7,1.1; 23.2,13.1,1,1; 27.1,11.1,0.76' },
    floors: [{
      id: 'up', y: 2.95, box: [4.8, 3.2, 29.6, 15.2], style: { out: 0xb9573f, pat: 5 }, roofs: [[4.8, 3.2, 29.6, 15.2, 0.6, 'flat']],
      rooms: [
        { id: 'auction', r: [5, 3.4, 17, 15], floor: 'parq', paint: 0xa83a40, pat: 1, rich: true, cur: [0x8f2430, 0xe5c063] },
        { id: 'art9', r: [17.2, 3.4, 22.6, 6.8], floor: 'bay', paint: 0xe0c08a, pat: 3, cur: [0xf4efe2, 0xe0813f] },
        { id: 'landing', r: [17.2, 7, 22.6, 15], floor: 'parq', paint: 0x3f7a66, pat: 1, rich: true, cur: [0xa8323a, 0xe5c063] },
        { id: 'aucboss', r: [22.8, 3.4, 29.4, 9], floor: 'herr', paint: 0x2f6a58, pat: 1, rich: true, cur: [0x24504a, 0xe5c063] },
        { id: 'vip', r: [22.8, 9.2, 29.4, 15], floor: 'parq', paint: 0x5f5a94, pat: 5, rich: true, cur: [0x4a3f7a, 0xf0d0a0] },
      ],
      walls: `h 3.2 4.8 29.6: win uArt 18.6 20.8; win uBossN 24.4 27.6
        h 15 4.8 29.6: win uAuc 6.4 9.4; win uAuc2 11.6 14.6; win uFront 18.4 20.6; win uVip 24.2 27.8
        v 4.8 3.2 15.2: win uWest 10.4 13
        v 29.4 3.2 15.2: win uEast 10.6 13
        v 17 3.4 15: arch aAuc 10.6 13.2; door dArt2 4.9 5.9
        h 6.8 17.2 22.8: door dArt 18.6 19.6
        v 22.6 3.4 15: door dAuc 7.9 8.9 room=aucboss; door dVip 13.7 14.7
        h 9 22.8 29.4`,
      things: `lectern 10.4,4.8; lotped 9.1,4.6; bigeasel 12.1,4.4; lotped 7.7,4.6; apalm 16.2,3.5; apalm 5.1,14.2; apalm 16.2,14.2
        arow 7.2,7.6,2; arow 10.4,7.6,2; arow 7.2,9.1,2; arow 10.4,9.1,2; arow 7.2,10.6,2; arow 10.4,10.6,2; arow 7.2,12.1,2; arow 10.4,12.1,2
        phonebar 5.1,6.6,1; dcounter 16.1,6.6,3; dtower 16.1,9,3; dcounter 5.1,10.4,1; abar 9.6,14.25,2
        solvent 17.3,3.45; restab 18.73,3.6; stool 19.03,4.8; boxm 21.7,3.6,3; boxs 21.75,4.95,3
        asofa 17.3,8,1; closet:walnut 19.9,7.05; statwrap 17.3,14,1; dtower 18.9,14.1
        aucdesk 25,5.4; aucchair 25.7,4.4; catshelf 22.9,3.45; planchest 28.55,3.5,3; safe 28.75,6.2,3; asofa 24.8,7.95,2; atable 25.4,7.1; apalm 27.4,8.25; dtower 28.5,5.1,3
        asofa 24.6,9.3; atable 25.2,10.6; asofa 28.4,11.2,3; piano 26.2,12.4; apalm 22.95,9.3; apalm 28.6,14.2; abar 22.9,10.9,1; statwrap 28.4,9.3`,
      rugs: [[8, 4, 13.6, 6.6, 0xffffff, 'rugauc'], [9.65, 7.2, 10.35, 13.6, 0xa8323a], [18.3, 10.7, 21, 13, 0xffffff, 'rugauc'], [24.4, 5, 27.8, 7, 0xffffff, 'ruggrn'], [24.4, 10, 27.6, 12, 0xffffff, 'rugauc']], creaks: [],
      lamps: `auction 10.4,8.6 up amber 11.5 1.55; art9 19.9,5.4 up white 5.4 1.3; landing 19.8,11.4 up amber 7 1.35; aucboss 26,6.4 up amber 6.6 1.35; vip 26,11.6 up rose 7 1.3`,
      glows: [{ id: 'stage', room: null, x: 10.6, z: 5, color: [1, 0.82, 0.52], R: 5.6, k: 1.3 }, { id: 'bids', room: null, x: 6.4, z: 4.8, color: [0.6, 1, 0.7], R: 3.6, k: 0.8 }, { id: 'glass9', room: null, x: 15.4, z: 8, color: [1, 0.84, 0.6], R: 4, k: 1 }, { id: 'clock9', room: null, x: 26, z: 5, color: [1, 0.78, 0.46], R: 4.2, k: 1 }, { id: 'tea', room: null, x: 24, z: 12, color: [1, 0.78, 0.6], R: 4, k: 0.9 }, { id: 'paint9', room: null, x: 20.2, z: 5, color: [1, 0.92, 0.74], R: 3.6, k: 1 }, { id: 'top9', room: null, x: 19.6, z: 9.4, color: [1, 0.8, 0.5], R: 4.4, k: 0.95 }],
      cams: 'camAuc 5.15,3.55,0.6 arc=0.45 r=7.6 T=9 ph=4; camBoss 29.25,8.85,2.6 arc=0.4 r=6 T=8 ph=1', motions: '',
      lasers: 'lzU 15.6,6.4 15.6,10',
      beds: { nap: { x: 12.46, z: 7.96, a: 2, y: 0.42, ear: 0.5, doze: true, pose: 'doze', trip: ['auc1', 'land1', 'auc2'], out: { x: 13.2, z: 8 } } }, spots: 'land1 19.6,10.2,1; auc1 14.6,8.6,3; auc2 6.6,9.8,1; auc3 10,6.7,2; vip1 24.8,12.8,1',
      big: `pocket 10.75,5.05,1.35 $2600 t0.5; gpic1 9.45,4.95,1 $4200 s2 t0.8; egg 8.05,4.95,1 $5000 t0.6
        gramoph 16.5,7.15,0.66,3 $4600 s2 t0.8; vase 16.5,8.05,0.66,3 $3200 t0.6; violin 16.5,9.4,0.91,3 $5200 s2 t0.8; teaset 5.5,10.95,0.66,1 $2800 t0.6; samovar 5.5,11.85,0.66,1 $3800 s2 t0.8; phones 5.5,8.6,0.95,1 $900 t0.5
        gpic2 19.9,4.05,0.9 $4600 s2 t0.8; chessset 19.3,14.5,0.91 $3400 t0.6; silver 11.2,14.6,0.9 $1700 s2 t0.8; carpetr 21.9,7.55,0.02,1 $3400 s3 t1
        typewr 25.6,5.9,0.78 $3200 t0.7; sailship 28.85,4.45,0.95,3 $3600 s2 t0.8; dragvase 28.9,5.5,0.91,3 $4000 s2 t0.8
        teaset 25.75,10.9,0.4 $2200 t0.6; rockhorse 27.2,14.4,0.02 $4200 s3 t1.2; samovar 23.22,11.4,0.9,1 $3400 s2 t0.8`,
      places: '26.75,6,0.78; 5.5,7.6,0.95,1; 10.4,14.6,0.9; 23.22,12.4,0.9,1; 20.6,3.95,0.9; 25.5,7.4,0.4', notes: '27,5.75,0.78; 28.9,3.9,0.95,3', jewel: '26.4,6.05,0.78',
      safe: { x: 29.05, z: 6.6, a: 3, loot: 'cash 29.05,6.45,0.44 $2800 t0.5; stampbook 29.05,6.75,0.44 $3400 t0.5; moongem 29.05,6.6,0.12 $3800 t0.5' }, ajar: [],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).depot = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

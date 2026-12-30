// 10 уровень, финал «Города», 5★: банк «Толстая свинка». Новое здесь: круглая дверь хранилища с колесом на четыре цифры и фиолетовые завесы, которые горят и гаснут.
// Наверху зал с мрамором и кассами, внизу лучевой зал, ячейки и само хранилище. Код двери на записке, книга ячеек в кабинете управляющего. Встречается всё, чему вор научился раньше.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'bank', level: 10, stars: 5, lockup: 'shut', siren: 'police', price: 0.86, box: [4.8, 3.2, 29.6, 15.2], target: 60000, wishMin: 2600, jewelCost: 2400, mid: { x: 16.6, z: 8 },
    city: { sign: ['c_bfront', 0, 16.2, 2.62, 1.05], tops: { 0: [['c_bstat', 16.2, 9.2, 0, 1.7], ['c_ac', 7, 5.4, 0], ['c_ac', 7, 7.4, 0], ['c_tank', 26.6, 6, 0], ['c_ac', 23.4, 5.4, 1], ['c_light', 12.4, 14.4, 0], ['c_light', 20, 14.4, 0], ['c_light', 5.8, 14.4, 0], ['c_light', 28.6, 14.4, 0]] } },
    style: { out: 0xf0e4c8, pat: 12, trim: 0x1f5a4a, shutter: [0x1f5a4a, 0x2a7460], roof: 0x3f5a58, door: 0x1f5a4a, fence: [0x2c3344, 0x232938], gable: 0xf0e4c8, stair: 0xe9dcc0, runner: 0x1f6b58, cards: { blue: 'doors', gold: 'doors' }, modern: true, canopy: 0x1f5a4a, bare: true },
    roofs: [[4.8, 3.2, 29.6, 15.2, 0.6, 'flat']],
    rooms: [
      { id: 'hall10', r: [10, 3.4, 22.4, 15], floor: 'bank', paint: 0xe2cfa4, pat: 1, rich: true, cur: [0x1f6b58, 0xe5c063] },
      { id: 'boss10', r: [5, 3.4, 9.8, 8.8], floor: 'herr', paint: 0x2f6a58, pat: 1, rich: true, cur: [0x24504a, 0xe5c063] },
      { id: 'vip10', r: [5, 9, 9.8, 15], floor: 'herr', paint: 0xb8743f, pat: 1, rich: true, cur: [0x1f6b58, 0xe5c063] },
      { id: 'serv10', r: [22.6, 3.4, 29.4, 10.4], floor: 'mint', paint: 0x8fb8a4, pat: 6 },
      { id: 'post', r: [22.6, 10.6, 29.4, 15], floor: 'pine', paint: 0x5a86a8, pat: 3, cur: [0x2f5f6f, 0xf0d0a0] },
    ],
    walls: `h 3.2 4.8 29.6: win wBoss 6.4 8.2; win wTel 12.8 14.4 small; door back 19.8 20.8 lock; win wServ 24.8 26.4 small
      h 15 4.8 29.6: win wVip 5.8 8.2 alarm tall; win wHallA 11.2 13.6 alarm tall; door front 15.7 16.7 lock; win wHallB 18.8 21.2 alarm tall; win wPostS 24.6 27.6 alarm
      v 4.8 3.2 15.2: win wWest 5.2 6.8; win wWest2 12.4 13.8 alarm
      v 29.4 3.2 15.2: win wEast 12 13.6 alarm
      v 9.8 3.4 15: door dBoss 7.2 8.2 room=boss10; arch aVip 10.8 12.8
      h 8.8 4.8 9.8
      v 22.4 3.4 15: door dServ 4 5 room=serv10 card=blue; door dPost 13.4 14.4
      h 10.4 22.4 29.4`,
    stairs: [{ r: [27.9, 4.8, 29.1, 8.4], lo: 'down' }],
    things: `bteller 11.4,6; bteller 13.8,6; bteller 16.2,6; bteller 18.6,6; bcol 12.4,8.6; bcol 19.2,8.6; bcol 12.4,12; bcol 19.2,12
      stool 12.4,5.1; stool 14.8,5.1; stool 17.2,5.1; bcart 10.2,3.6,1; bcoinm 11.2,3.5; bdepo 15.2,3.45; bcart 17.6,3.55; closet:walnut 21.7,5.3,3
      batm 10.05,13.9,1; binfo 10.05,8.6,1; bsofa 21.45,8.6,3; plant 21.7,14.2; plant 10.1,10.1; binfo 21.65,11.2,3
      bdesk 6.2,5.4; wing:leather 6.9,4.3; bookcase 5.05,3.45,1 1.6; lowshelf:plain 7.95,3.45 1.8; bsofa 6.4,7.8,2; plant 5.05,8.1
      bsofa 5.05,9.9,1; coffeetable:walnut 6.6,10.3,1; wing:green 8,9.3; plant 5.1,9.1; plant 5.1,14.2; bust 9.2,9.2; closet:walnut 8.4,14.3,2
      bmonwall 24.9,10.65; deskchair 25.85,11.7,2; fridge 28.6,10.65; phonetable 22.65,11.2,1; counter:navy 28.7,13.4,3 1.5; jcooler 27.7,10.7; filecab 22.7,12.4,1; locker:dark 23.4,14.3,2
      locker:navy 22.7,6.4,1; locker:navy 22.7,7.8,1; bcart 23.6,3.55; bcart 26.6,9.6,2; supplies 24.6,9.8,2; bench 25.6,3.5; washer 22.65,9.4,1
      c_bstat 11.4,16.6; c_bstat 19.7,16.6; topiary 14,15.5; topiary 17.6,15.5; c_bvan 25.6,15.9; gbench 6.6,16.8; c_news 23.6,19.4; c_bollard 9,19.6; c_bollard 11,19.6; c_bollard 13,19.6; c_bollard 19.8,19.6; c_bollard 21.8,19.6; c_hydrant 4.2,19.8; car:navy 27,23,1; c_dump 22.6,1.5; c_cartons 9.6,1.7; bin 11.6,1.5; topiary 7.9,1.3; c_clock 8.6,17.6`,
    trees: [[4.4, 17.2, 0.8], [30.2, 16.6, 0.8], [13.2, 18.4, 0.6], [22.6, 17.8, 0.6]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 22.4, lot: [3.2, 1, 31.2], paths: [[13.4, 15.2, 19, 21.2, 'stone']], creaks: [],
    rugs: [[14.4, 9.2, 18, 12.8, 0xffffff, 'bseal'], [15.4, 13.4, 17, 14.7, 0x1f6b58], [6, 4.9, 8.8, 7, 0x1f6b58], [5.7, 9.8, 8.1, 12.4, 0xa8323a]],
    lamps: `hall10 16.2,9.6 up amber 12.4 1.15; boss10 7.4,6 up amber 6.4 1.35; vip10 7.4,12 up amber 6.4 1.35; serv10 25.6,7 up white 7 1.35; post 26,12.8 up warm 6.4 1.3`,
    floods: 'flN N 10.4 4.8 10.6,5; flE E 9.6 4.6 27.6,12',
    glows: [{ id: 'spy', room: null, x: 26.1, z: 11.9, color: [0.45, 0.85, 1], R: 5, k: 1.15, gloss: 0.3 }, { id: 'tellA', room: null, x: 13.2, z: 6.9, color: [1, 0.76, 0.42], R: 4.2, k: 0.55 }, { id: 'tellB', room: null, x: 18.8, z: 6.9, color: [1, 0.76, 0.42], R: 4.2, k: 0.55 }, { id: 'seal', room: null, x: 16.2, z: 11.4, color: [1, 0.8, 0.5], R: 5, k: 0.42, gloss: 0.4 }, { id: 'atm', room: null, x: 11, z: 13.6, color: [0.5, 1, 0.8], R: 3.6, k: 0.9 }, { id: 'boss1', room: null, x: 6.6, z: 5.2, color: [1, 0.8, 0.5], R: 4.4, k: 1.1 }, { id: 'vip1', room: null, x: 8.4, z: 10, color: [1, 0.76, 0.5], R: 4, k: 0.95 }, { id: 'back10', room: null, x: 20.4, z: 4.4, color: [1, 0.82, 0.55], R: 4, k: 0.95 }, { id: 'serv1', room: null, x: 24.4, z: 6.4, color: [0.8, 1, 0.92], R: 4.6, k: 0.9 },
      { id: 'cityA', room: null, x: 4, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30.4, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 16.2, z: 16.8, color: [1, 0.82, 0.5], R: 7, k: 1.3, city: true }, { id: 'pigA', room: null, x: 12, z: 17.8, color: [1, 0.8, 0.45], R: 4.4, k: 1.05, city: true }, { id: 'pigB', room: null, x: 20.4, z: 17.8, color: [1, 0.8, 0.45], R: 4.4, k: 1.05, city: true }],
    burn: ['tellA', 'tellB', 'seal', 'atm', 'boss1', 'vip1', 'back10', 'serv1', 'land1', 'beamA', 'beamB', 'wheel', 'gold10', 'gold11', 'cells', 'cells2', 'coins'], wire: 'W 8.4', power: 'E 9.4', pot: [18.4, 2.5],
    giftWins: ['wBoss', 'wWest'], ajar: ['dPost'], exit: { x: 30.4, z: 21.8 },
    crates: { book: '7.5,5.75,0.77; 6.9,6.05,0.77; 8.3,3.65,0.85', bookk: 'ledger',
      pool: 'gemtray $7800 t0.6; bonds $6800 t0.5; stampbook $5200 t0.6; comic $5600 t0.6; moongem $7000 t0.5; bigcoin $3600 t0.5; goldscale $4600 t0.6; pearls $3800 t0.5; ducks $90 t0.6; sockbox $40 t0.5; plunger $60 t0.5' },
    cams: 'camHall 22.25,14.85,3.7 arc=0.5 r=7.6 T=9', motions: '',
    lasers: 'lzT 10.05,7.4 11.35,7.4; lzS 21.05,7.2 22.35,7.2',
    bots: [{ id: 'botHall', route: '14,8 stop; 18.4,8; 18.4,13.2; 16.2,13.4 stop; 14,13.2' }],
    beds: {
      hall: { x: 20.6, z: 10.6, a: 3, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['tel1', 'vip1', 'hall1', 'serv1', 'land1', 'beam1', 'cell1', 'land1', 'hall2'], out: { x: 20.6, z: 10.6 } },
      nap: { x: 8.5, z: 9.92, a: 0, y: 0.44, ear: 0.5, doze: true, pose: 'doze', trip: ['vip1', 'hall1', 'tel1'], out: { x: 8.5, z: 10.7 } },
      desk: { x: 26.1, z: 12, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['coffee', 'hall2', 'serv1', 'yardN'], out: { x: 26.1, z: 12.6 } },
    },
    folk: [{ kind: 'guard', at: 'hall', card: 'gold', nap: [30, 40], naps: [26, 40] }, { kind: 'guard', at: 'nap', card: 'blue', nap: [180, 240], naps: [150, 210] }, { kind: 'guard', at: 'desk', nap: [90, 130], naps: [90, 130] }],
    spots: 'tel1 13.6,4.9,0; vip1 8.8,12,3; hall1 14,14,2; hall2 18.4,9.6,3; serv1 25,7.4,1; coffee 28.2,12.8,1 long; yardN 14.2,2.3,2 yard',
    big: `cashbrick 12.2,6.2,0.9,2 $3400 s2 t0.8; coinsack 14.9,6.2,0.9,2 $3000 s2 t0.8; cashbrick 19.6,6.2,0.9,2 $3600 s2 t0.8; bonds 17.3,6.2,0.9,2 $2800 t0.6
      goldscale 8.3,5.7,0.77 $4200 t0.7; vase 9.3,3.65,0.85 $2600 s2 t0.8; stampbook 6.6,5.8,0.77 $3200 t0.6; samovar 6.9,10.55,0.4,1 $3000 s2 t0.8
      coinsack 24.1,3.85,0.95 $2800 s2 t0.8; laptop 28.9,14.2,0.92,3 $1500 t0.6; radio 28.9,13.7,0.92,3 $800 s2 t0.9; retrocam 6.9,11.32,0.4,1 $2600 s2 t0.8`,
    jewel: '7.2,5.7,0.77; 13.1,6.2,0.9', small: 'cash 1500; pocket 1250; cash 1300; watch 1100; wallet 800; bigcoin 1700; phones 900; cash 1400; swatch 1200; pocket 1000',
    places: '18.1,6.2,0.9,2; 15.6,6.2,0.9,2; 12.9,6.2,0.9,2; 7.7,6,0.77,2; 6.9,11.6,0.4,1; 22.95,11.7,0.78,1; 22.9,12.7,1,1; 27.1,9.9,0.95,2; 20.5,6.2,0.9,2',
    notes: '8.2,6.05,0.77,2; 6.6,6.05,0.77,2; 8.7,3.65,0.85', roomKeys: { dBoss: '22.85,11.4,0.78,1; 13.6,6.2,0.9,2; 6.9,10.95,0.4,1' },
    floors: [{
      id: 'down', y: -2.95, box: [4.8, 3.2, 29.6, 15.2], style: { out: 0x9a958a, pat: 12 },
      rooms: [
        { id: 'land10', r: [22.6, 3.4, 29.4, 10.4], floor: 'mint', paint: 0x8fb8a4, pat: 6 },
        { id: 'count10', r: [22.6, 10.6, 29.4, 15], floor: 'herr', paint: 0x4f8a6a, pat: 6 },
        { id: 'beam10', r: [10, 8.4, 22.4, 15], floor: 'nero', paint: 0x7584c4, pat: 1, rich: true },
        { id: 'cells10', r: [5, 3.4, 9.8, 15], floor: 'nero', paint: 0x4a7a86, pat: 6 },
        { id: 'vault10', r: [10, 3.4, 22.4, 8.2], floor: 'safe', paint: 0x7f94b4, pat: 6 },
      ],
      walls: `h 3.2 4.8 29.6
        h 15 4.8 29.6
        v 4.8 3.2 15.2
        v 29.4 3.2 15.2
        h 10.4 22.4 29.4: door dCount 24.2 25.2
        v 22.4 3.4 15: door dBeam 8.8 9.8 room=beam10 card=gold
        h 8.2 9.8 22.4: door dVault 15.2 17.2 round
        v 9.8 3.4 15: door dCells 12.6 13.6`,
      things: `bdepo 22.65,3.7,1; bcart 24.2,3.55; locker:navy 22.7,6.2,1; bench 26,3.5; supplies 26.6,9.8,2
        bcount 22.65,14.05,2; bcount 26,14.05,2; bcount 27.3,10.65; bcoinm 28.5,11.8,3; bcashpal 28.1,13.7,3; bcart 22.7,11.4,1; stool 24.2,13.4,2; stool 27,13.4,2; closet:navy 22.7,12.6,1
        bcol 12.2,8.75; bcol 19.4,8.75; bcol 12.2,13.7; bcol 19.4,13.7; bsofa 14.9,14,2; plant 10.1,8.5; plant 21.6,14.3
        bdepo 5.05,3.6,1; bdepo 5.05,5.65,1; bdepo 5.05,7.7,1; bdepo 5.05,9.75,1; bdepo 5.05,11.8,1; bbox0 9.05,3.7,3; bbox0 9.05,4.8,3; bbox0 9.05,5.9,3; bbox0 9.05,7,3; bbox0 9.05,8.1,3; bbox0 9.05,9.2,3
        bbox0 6.9,4.4,1; bbox0 6.9,5.5,1; bbox0 6.9,6.6,1; bbox0 6.9,7.7,1; bbox0 6.9,8.8,1; bench 6.6,14.3
        bpigped 15.45,4.75; bgoldpal 10.3,3.7,1; bgoldpal 10.3,6.6,1; bgoldpal 12.4,3.5; bcashpal 21.1,3.7,3; bcashpal 21.1,6.6,3; bcashpal 18.9,3.5; bdepo 14.15,3.45; bdepo 16.25,3.45; bcount 11.4,6.9,2; bcount 19,6.9,2`,
      rugs: [[14.9, 9.3, 17.5, 11.9, 0xffffff, 'bseal']], creaks: [],
      lamps: `land10 25.8,7 up white 7 1.35; count10 26,12.8 up warm 6.6 1.35; beam10 16.2,11.6 up blue 11.5 1.75; cells10 7.4,9 up white 9.4 1.3; vault10 16.2,5.8 up amber 11 1.6`,
      glows: [{ id: 'land1', room: null, x: 24.8, z: 7, color: [0.8, 1, 0.92], R: 4.6, k: 0.95 }, { id: 'wheel', room: null, x: 16.2, z: 9.4, color: [1, 0.82, 0.5], R: 4.6, k: 1.3, gloss: 0.5 }, { id: 'beamA', room: null, x: 20.4, z: 11.4, color: [0.66, 0.6, 1], R: 5, k: 1 }, { id: 'beamB', room: null, x: 11.8, z: 12, color: [0.66, 0.6, 1], R: 5, k: 1 }, { id: 'gold10', room: null, x: 13, z: 5.4, color: [1, 0.78, 0.36], R: 5.4, k: 1.35, gloss: 0.6 }, { id: 'gold11', room: null, x: 19.4, z: 5.4, color: [1, 0.8, 0.42], R: 5.4, k: 1.3, gloss: 0.6 }, { id: 'cells', room: null, x: 8, z: 6, color: [0.6, 0.95, 1], R: 5, k: 1 }, { id: 'cells2', room: null, x: 7.6, z: 12, color: [0.7, 0.9, 1], R: 5, k: 0.95 }, { id: 'coins', room: null, x: 27, z: 12.6, color: [1, 0.8, 0.46], R: 4.6, k: 1.05 }],
      cams: 'camCount 29.25,14.85,3.9 arc=0.45 r=6.4 T=8 ph=1; camCells 5.15,14.85,2.6 arc=0.45 r=7 T=9 ph=4', motions: '',
      lasers: 'cuA 21,8.5 21,14.9 on=2.2 off=2.2; cuB 18.6,8.5 18.6,14.9 on=2.2 off=2.2 ph=1.1; cuC 11.9,8.5 11.9,14.9 on=2 off=2.2 ph=0.4 go=-1.2 T=9; lzC 7.3,10.4 9.7,10.4; cuD 14.02,3.5 14.02,8.1 on=2.2 off=2.6; cuE 18.38,3.5 18.38,8.1 on=2.2 off=2.6 ph=2.4; glV 16.2,5.5 16.2,6.4 spin=0.9 lim=1.55 T=8',
      beds: {}, spots: 'land1 25,8,1; beam1 21.6,12.4,3; cell1 7.8,13.2,2',
      big: `pigold 16.2,5.5,0.86 $42000 s3 t2 trophy
        goldbars 11.9,7.35,0.77,2 $9800 s3 t1.2; goldbars 12.8,7.35,0.77,2 $9800 s3 t1.2; gemtray 19.6,7.35,0.77,2 $7600 t0.7; cashbrick 20.4,7.35,0.77,2 $6200 s2 t0.8; coinsack 14.7,7.6,0.02 $5200 s2 t0.8; bonds 17.75,7.6,0.02 $5600 t0.6; cashbrick 20.6,5.6,0.02,3 $6000 s2 t0.8; goldbars 11.3,5.6,0.02,1 $9400 s3 t1.2
        cashbrick 23.2,14.5,0.77,2 $4200 s2 t0.8; coinsack 26.6,14.5,0.77,2 $3800 s2 t0.8; bonds 28.3,11.1,0.77 $4000 t0.6; goldscale 27.7,11.1,0.77 $3600 t0.7`,
      places: '24.2,14.5,0.77,2; 27.4,14.5,0.77,2; 26.2,14.5,0.77,2', safe: { x: 16.2, z: 8.62, a: 0, door: 'dVault', room: 'vault10', loot: '' }, ajar: ['dCount', 'dCells'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).bank = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

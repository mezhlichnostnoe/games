// 3 уровень, 3★: дом параноика. Наверху обычный дом, внизу бункер с запасами. Новое: камеры.
// Хозяин в шапочке из фольги сидит в бункере перед экранами и ходит проверять запасы. Сосед спит наверху, лунатик бродит по первому этажу.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'prepper', level: 3, stars: 3, lockup: 'hand', box: [7, 3.8, 26.6, 14.8], target: 6200, jewelCost: 780, mid: { x: 16.6, z: 10 },
    style: { out: 0x7d8a68, pat: 6, trim: 0xe9e3d0, shutter: [0x3a4434, 0x4d5a45], roof: 0x5a4a40, door: 0x8a3f2f, fence: [0x6f6a5a, 0x5a5547], gable: 0xc9bf9f, stair: 0x6f4a30, runner: 0x4a5a3c },
    roofs: [[7, 3.8, 26.6, 14.8, 2.8, 'x']], chimney: [11.2, 7.4, 6.9],
    rooms: [
      { id: 'kitchen', r: [7.2, 4, 13, 8.8], floor: 'check', paint: 0xb89a5a, pat: 3, cur: [0xc9543c, 0xf0e2b8] },
      { id: 'back', r: [13.2, 4, 18.6, 8.8], floor: 'tile', paint: 0x9a9478, pat: 1 },
      { id: 'living', r: [7.2, 9, 15, 14.6], floor: 'dark', paint: 0x5f7a68, pat: 1, rich: true, cur: [0x8a5a3a, 0xe9d3a0] },
      { id: 'foyer', r: [15.2, 9, 18.6, 14.6], floor: 'dark', paint: 0xa8885a, pat: 1 },
      { id: 'master', r: [18.8, 4, 23.6, 8.8], floor: 'carpet', paint: 0x6a7a5c, pat: 4, cur: [0x4a5a3c, 0xd9c07a] },
      { id: 'bath', r: [23.8, 4, 26.4, 8.8], floor: 'bath', paint: 0x9ab8a8 },
      { id: 'radio', r: [18.8, 9, 26.4, 14.6], floor: 'wood', paint: 0x55707a, pat: 1, cur: [0x3a4434, 0xc9bf9f] },
    ],
    walls: `h 3.8 7 26.6: win wKitchen 8 9.4; door back 14 15 lock; win wMaster 19.4 20.6; win wBath 24.6 25.4 small
      h 14.6 7 26.6: win wLiving 8.6 11; door front 16 17 lock; win wRadio 20.4 22.8
      v 7 3.8 14.8: win wLivingW 10.6 12.2
      v 26.4 3.8 14.8: win wRadioE 10.8 12.4
      h 8.8 7.2 26.4: arch aKitchen 8.4 10.2; door dBack 15.6 16.6; door dMaster 19 20; door dBath 24.6 25.6
      v 13 4 8.8: door dKitchen 5 6
      v 18.6 4 8.8: door dMasterB 4 5
      v 23.6 4 8.8
      v 15 9 14.6: arch aLiving 10.8 12.6
      v 18.6 9 14.6: door dRadio 11 12`,
    stairs: [{ r: [17.4, 5, 18.6, 8.6], lo: 'down' }],
    things: `counter:red 9.6,4 2.55; fridge:retro 12.15,4; table 8.3,6.2 1.5x0.9; chair:mustard 7.8,6.45,1; chair:mustard 9.85,6.45,3; crates 11.7,8.1; plant 7.3,8.1
      closet:black 13.2,7,1; barrel 13.25,6.2
      phonetable 15.2,13.2,1; plant 17.9,9.5; closet:black 17.95,12.6,3
      tvstand:black 10.6,9; coffeetable 11.1,10.7; sofa:rust 10.7,12,2; armchair:leather 8.9,10.8,1; sidetable 13,12.2; bookcase:plain 13.3,9; lowshelf 7.2,12.6,1; plant 14.3,13.9
      bed:green 21.2,4; nightstand 20.65,4; wardrobe:oak 21.4,8.1,2; dresser:oak 18.8,6.1,1
      tub 25.6,4.6,3; sink:wood 23.8,5,1; toilet 23.8,6.2,1; shower:mint 25.55,7,3
      desk 21.2,9; deskchair 21.7,9.85,2; filecab 20.35,9; bookcase:plain 22.9,9; rack 18.8,12.6,1; crates 25.7,9.2,3; supplies 25.9,12.8,3; table 21.4,11.6 1.6x1
      barrel 11.6,2.2; barrel 12.3,2.3; crates 12.2,16.4; gardenset 7.6,17; grill 17.4,2; bin 9.4,2.2; gnome 14.4,18; gnome 14.8,18.5; car 26.8,16.6 2x3.9`,
    trees: [[4.4, 8.8, 1], [29.6, 3, 1.15], [4.6, 19, 0.95], [22.4, 18.4, 0.9], [19.6, 1.8, 1], [5.6, 2.2, 0.85]],
    bushes: [[7.8, 15.6, 0.8], [12.2, 15.6, 0.75], [14.8, 15.6, 0.7], [18.4, 15.6, 0.75], [24, 15.6, 0.8], [26, 15.6, 0.7], [6, 5, 0.75], [6, 7, 0.75], [27.6, 5, 0.75], [27.6, 13.4, 0.75], [18, 3, 0.7]],
    flowers: [[8.6, 11, 15.1]], gates: [[15.5, 17.5], [26, 29.6]],
    paths: [[15.7, 14.8, 17.3, 21.4, 'stone'], [26.2, 16.2, 29.4, 21.4, 'drive'], [13.7, 1.4, 15.3, 3.8, 'stone'], [16.8, 1.4, 18.8, 2.9, 'stone']],
    rugs: [[10.2, 10.2, 13.2, 11.8, 0x8a5a3a], [15.9, 12.2, 17.4, 14.3, 0x4a5a3c], [20.9, 11.2, 23.5, 13, 0x5a6f7a], [20.8, 6.5, 23.4, 7.6, 0x6f5a3a]],
    creaks: [[15.7, 9.2, 16.5, 9.9], [13.4, 4.6, 14.2, 5.3], [9, 9.2, 9.9, 9.9], [15.6, 11.2, 16.5, 11.9], [19.1, 7.7, 19.9, 8.4], [19.4, 10.9, 20.2, 11.6]],
    lamps: `kitchen 9.05,6.6 up warm 7.4 1.35; back 15.6,6.4 up soft 6 1.2; living 13.28,12.47 side amber 7.6 1.4; foyer 16.8,11.7 up soft 6.4 1.3; master 20.9,4.25 night amber 6.6 1.3; bath 25,6.4 up cold 5.2 1.3; radio 22.2,12.1 up green 7.6 1.4`,
    floods: 'flS S 13.4 4.8 12.4,13.8; flW W 6.6 4.4 8,5.4; flN N 22.4 4.6 21,7.4', wire: 'W 9.6', power: 'E 9.4', pot: [15.6, 3.3],
    giftWins: ['wKitchen', 'wLivingW', 'wRadio'], ajar: ['dKitchen', 'dBack', 'dMaster', 'dBath', 'dRadio'],
    cams: 'camFoyer 18.45,9.15,3.5 arc=0.7 r=5.8 T=8; camHall 13.35,8.65,1.5 arc=0.7 r=6 T=9 ph=3',
    beds: { master: { x: 22.2, z: 5.1, a: 0, y: 0.62, out: { x: 20.75, z: 5.4 }, lie: true, yawn: ['bath', 'kitchen'] }, roam: { x: 16.6, z: 10.2, a: 0, walk: true, out: { x: 16.6, z: 10.2 } } },
    folk: [{ kind: 'prepper', at: 'spy', nap: [55, 80], naps: [60, 90] }, { kind: 'vest', at: 'master', nap: [130, 190], naps: [120, 170] }, { kind: 'dreamer', at: 'roam' }],
    route: '16.6,10.2; 9.4,9.6; 9.3,7.6; 11.8,5.6; 9.6,12.6; 16.6,12.8; 20.6,11; 23.8,13.4; 24.6,7.8',
    spots: 'kitchen 10.8,5.4,2; bath 24.8,5.6,2; living 12,9.95,2; foyer 16.6,11,0; radio 21.9,10.8,2',
    big: `bigtv 11.8,9.22,0.5 $980 s4 t2.2; radio 21.6,9.35,0.76 $860 s2 t0.9; drone 22,12,0.76 $620 t0.6; coffee 10.2,4.3,0.92 $320 s2 t0.9; micro 11.3,4.3,0.92 $260 s2 t0.9; globe 20.7,9.3,1 $460 s2 t0.7; painting 17.4,9.06,1.25 $820 s2 t1.2; console 10.85,9.25,0.5 $320 t0.5`,
    jewel: '19.05,6.5,0.9,1; 20.9,4.42,0.55,0', roomKeys: { bStore: '19.05,7.3,0.9,1; 15.4,13.4,0.78,1; 8.8,6.6,0.76,0' },
    small: 'watch 420; silver 340; wallet 240; phones 280; cup 320; tablet 460; camera 420; perfume 220; robot 480; pig 230',
    places: '9.4,6.7,0.76,0; 12.3,8.45,0.9,2; 15.4,13.7,0.78,1; 11.5,10.95,0.4,0; 12.2,10.95,0.4,0; 7.4,13,0.85,1; 7.4,13.9,0.85,1; 21.8,12.4,0.76,0; 22.6,12.3,0.76,0; 24.08,5.35,0.85,1',
    floors: [{
      id: 'down', y: -2.95, box: [9, 4.4, 25, 14.6], style: { out: 0x7a786f, pat: 6 },
      rooms: [
        { id: 'store', r: [9.2, 4.6, 15, 9.2], floor: 'concrete', paint: 0x7a7a5c, pat: 6 },
        { id: 'gen', r: [9.2, 9.4, 15, 14.4], floor: 'concrete', tone: 0xb0a890, paint: 0x8a6f4a, pat: 6 },
        { id: 'lobby', r: [15.2, 4.6, 18.6, 10.2], floor: 'concrete', paint: 0x8f9284, pat: 6 },
        { id: 'bunker', r: [18.8, 4.6, 24.8, 10.2], floor: 'tile', paint: 0x4a5f68, pat: 6 },
        { id: 'bunk', r: [15.2, 10.4, 24.8, 14.4], floor: 'dark', paint: 0x6a7258, pat: 6 },
      ],
      walls: `h 4.4 9 25
        h 14.4 9 25
        v 9 4.4 14.6
        v 24.8 4.4 14.6
        v 15 4.6 14.4: door bStore 7 8 room=store; door bGen 12 13
        v 18.6 4.6 10.2: door bSpy 9 10
        h 9.2 9.2 15
        h 10.2 15.2 24.8: arch bArch 15.6 17.2; door bSpyBunk 22.8 23.8`,
      things: `barrel 15.25,6.75; crates 15.2,5.5,1
        spydesk 20.6,4.6; deskchair 21.35,5.65,2; filecab 19,4.6; supplies 23,4.6; closet:black 18.8,6,1; lowshelf:bare 24.4,6.6,3; table 20.9,7.8 1.5x0.9
        supplies 9.4,4.6; supplies 11.1,4.6; supplies 12.8,4.6; supplies 9.2,5.5,1; barrel 9.25,7.5; barrel 9.25,8.3; bench 11,6.8; crates 13.2,8.5
        generator 9.6,9.4; barrel 10.9,9.45; barrel 11.6,9.45; boiler 13.5,9.4; rack 9.2,11.2,1; locker:dark 9.2,13,1; bench 12,13.6,2
        bookcase:plain 18,10.4; supplies 20.4,10.4; table 19,12.1 1.8x1; stool 19.3,13.25,2; stool 20.2,13.25,2; crates 24.1,11.4,3; sofa:leather 21.8,13.3,2; plant 15.3,13.7`,
      rugs: [[20.4, 6.4, 22.9, 7.6, 0x4a5a3c], [18.6, 11.8, 21.2, 13.8, 0x7a4a34]],
      lamps: `store 12,6.2 up green 6.4 1.2; gen 12,11.6 up amber 6.6 1.2; lobby 16.2,7.4 up cold 6 1.2; bunker 23,8.4 up green 6 1.05; bunk 19.9,12.4 up warm 7 1.35`,
      glows: [{ id: 'spy', room: null, x: 21.6, z: 5.7, color: [0.45, 0.85, 1], R: 6, k: 1.15, gloss: 0.3 }],
      cams: 'camLobby 15.35,4.75,0.5 arc=0.7 r=6 T=8.5 ph=5',
      beds: { spy: { x: 21.6, z: 5.95, a: 2, y: 0.46, fwd: 0.13, use: 'laptop', glow: 'spy', ear: 0.8, pose: 'watch', stroll: ['store', 'gen', 'bunk', 'lobby'], out: { x: 22.3, z: 6.5 } } },
      spots: 'store 12.4,5.8,2; gen 10.6,10.6,2; bunk 21.6,11.4,2; lobby 16.4,9.4,0',
      big: `laptop 22,8.25,0.76 $780 s2 t0.6; foilhat 21.3,8.3,0.76 $640 t0.4; cash 11.5,7.15,0.9 $1500 t0.8; caviar 12.3,7.15,0.9 $440 t0.6; toolbox 12.6,13.95,0.9,2 $420 s2 t0.7; drill 13.35,13.95,0.9,2 $300 s1 t0.6; vr 24.6,7.1,0.85,3 $480 t0.4; telescope 23.6,12,0 $760 s3 t1.2`,
      places: '24.6,7.9,0.85,3; 19.5,12.6,0.76,0; 20.3,12.5,0.76,0; 13.8,8.85,0.9,2', ajar: ['bGen', 'bSpy', 'bSpyBunk'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).prepper = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);

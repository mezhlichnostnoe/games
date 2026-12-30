// 4 уровень, 1★: дом часовщика. Один этаж, датчики на окнах и камера у витрин. Новое: бой часов. Раз в полминуты все часы в доме бьют, и несколько секунд шагов почти не слышно.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'clocker', level: 4, stars: 1, chime: true, box: [5.4, 4, 28.2, 15], target: 7500, jewelCost: 1300, mid: { x: 16, z: 11 }, price: 0.95,
    style: { out: 0x7a5a48, pat: 5, trim: 0xefe3c8, shutter: [0x2f4a3f, 0x40614f], roof: 0x4a3f3a, door: 0x2f5a4a, fence: [0x3f3a34, 0x2f2b27], gable: 0xd9c49a },
    roofs: [[5.4, 4, 28.2, 15, 2.9, 'x']], chimney: [22.3, 8, 7],
    rooms: [
      { id: 'clockwork', r: [5.6, 4.2, 13, 9.4], floor: 'dark', paint: 0x6f8a7a, pat: 1, rich: true, cur: [0x2f4a3f, 0xe5c063] },
      { id: 'clocks', r: [5.6, 9.6, 13, 14.8], floor: 'dark', paint: 0x8a4f42, pat: 1, rich: true, cur: [0x7a2f36, 0xe5c063] },
      { id: 'kitchen', r: [13.2, 4.2, 18, 9.4], floor: 'check', paint: 0xc9a86a, pat: 3, rich: true },
      { id: 'foyer', r: [13.2, 9.6, 18, 14.8], floor: 'dark', paint: 0xb0905f, pat: 1, rich: true },
      { id: 'living', r: [18.2, 8.8, 28, 14.8], floor: 'wood', paint: 0x4f6f7f, pat: 1, rich: true, cur: [0x8e3b46, 0xf0d9a4] },
      { id: 'master', r: [18.2, 4.2, 23.8, 8.6], floor: 'carpet', paint: 0x7f6a86, pat: 4, rich: true, cur: [0x5a3a5f, 0xe5c063] },
      { id: 'bath', r: [24, 4.2, 28, 8.6], floor: 'bath', paint: 0x93b5ad },
    ],
    walls: `h 4 5.4 28.2: win wWork 6.4 8.4 alarm; door back 14 15 lock; win wMaster 19 20.4 alarm; win wBath 25 25.8 small
      h 14.8 5.4 28.2: win wClocks 7.4 10 alarm; door front 15.4 16.4 lock; win wLiving 19.8 22.4; win wLiving2 23.8 26.4 alarm
      v 5.4 4 15: win wClocksW 10.6 12.2 alarm
      v 28 4 15: win wLivingE 10.6 12.4
      h 9.4 5.6 18: door dWork 10.6 11.6; door dKitchen 14.6 15.6
      h 8.6 18.2 28: door dMaster 18.4 19.4; door dBath 25.6 26.6
      v 13 4.2 14.8: door dWorkKit 7.4 8.4; arch aClocks 11 13
      v 18 4.2 14.8: arch aLiving 11 13
      v 23.8 4.2 8.6: door dBathM 6.6 7.6`,
    things: `watchbench 9.4,4.2; deskchair 9.95,5.3,2; bench 11.2,4.2 1.6; rack 5.6,5.4,1; lowshelf:bare 5.6,7,1; closet:black 6.6,8.75,2; plant 12.3,8.7
      clock 6,9.6; clock 7.1,9.6; clock 8.2,9.6; clock 9.3,9.6; vitrine 8,11.7; vitrine:dark 5.6,12.8,1 1.8; plant 12.4,12; armchair:leather 11.1,13.6,2
      counter:navy 15.4,4.2 1.75; fridge:retro 17.18,4.2; table 15.2,6.6 1.4x0.9; chair:mustard 14.7,6.8,1; chair:mustard 16.65,6.8,3; lowshelf:plain 13.2,5.2,1
      phonetable 13.2,13.5,1; closet:black 17.35,13.2,3; plant 13.3,10.4; clock 13.4,9.65; clock 16.5,9.65
      fireplace 21.6,8.8; bookcase:plain 20.1,8.8; bookcase 23.5,8.8; sofa:leather 21.4,12,2; coffeetable 21.8,10.8; armchair:leather 19.4,10.6,1; armchair:leather 24.6,10.6,3; sidetable 23.7,12.2; dresser:dark 27.5,12.8,3; plant 27.3,8.9; plant 18.3,14.1
      bed:wine 20.9,4.2; nightstand 20.4,4.2; wardrobe:wine 21,7.9,2; dresser:dark 18.2,5.8,1
      tub 26.2,4.2; toilet 27.35,5.5,3; sink:black 24,4.6,1; shower:mint 27.15,6.8,3
      gardenset 7.6,17.2; gnome 13.4,17.6; bin 10.6,2.2; grill 17.6,2; car:black 26,16.6 2x4`,
    trees: [[3.7, 11.9, 1], [29.8, 6, 1.1], [4.2, 18.8, 1.05], [23, 18.4, 0.85], [12.2, 1.8, 0.95], [21.6, 1.8, 1]],
    bushes: [[6.4, 15.9, 0.8], [11, 15.9, 0.8], [13.2, 15.9, 0.7], [18.4, 15.9, 0.8], [23.1, 15.9, 0.75], [27.4, 15.9, 0.75], [4.6, 5.4, 0.75], [4.6, 7.4, 0.75], [9.6, 3.2, 0.7], [23, 3.2, 0.75], [29.2, 9, 0.75], [29.2, 13.6, 0.75]],
    flowers: [[7.4, 10, 15.3], [19.8, 22.4, 15.3], [23.8, 26.4, 15.3]], gates: [[14.9, 16.9], [25.4, 29]], mail: 17.2,
    paths: [[15.1, 15, 16.7, 21.4, 'stone'], [25.6, 16.3, 28.8, 21.4, 'drive'], [13.7, 1.4, 15.3, 4, 'stone'], [16.8, 1.4, 18.8, 2.9, 'stone']],
    rugs: [[21, 10.2, 24.2, 11.9, 0x8e3b46], [14.9, 12, 16.8, 14.3, 0x2f5a4a], [6.9, 10.8, 11.4, 13, 0x7a2f36], [8.6, 5.6, 11.6, 7.2, 0x4a5f4a], [19.6, 6.7, 23, 7.7, 0x5a3a5f]],
    creaks: [[14.6, 9.7, 15.5, 10.4], [10.7, 9.8, 11.6, 10.5], [18.5, 9, 19.3, 9.7], [18.4, 11.4, 19.2, 12.1], [12, 6.4, 12.8, 7.1], [16.4, 11.4, 17.3, 12.1]],
    lamps: `clockwork 9.4,7 up amber 7.4 0.95; clocks 9,12.6 up amber 7.4 1.45; kitchen 15.9,7 up warm 7 1.4; foyer 15.8,12 up warm 6.8 1.4; living 23.98,12.47 side amber 8 1.4; master 20.65,4.45 night amber 7 1.3; bath 25.8,6.4 up cold 5.6 1.3`,
    glows: [{ id: 'loupe', room: null, x: 10.2, z: 5.2, color: [1, 0.86, 0.56], R: 5, k: 1.3, gloss: 0.3 }, { id: 'fire', room: null, x: 22.5, z: 9.7, color: [1, 0.5, 0.2], R: 5.2, k: 1.1, fire: true, gloss: 0.6 }], bulbs: [['fire', 22.5, 0.2, 9.02, 0.09, 0xff7a2a]],
    floods: 'flS S 12.4 4.8 11.4,14.2; flN N 17.6 4.6 14.2,5.4; flE E 9.6 4.4 27.2,11.4', wire: 'W 9.6', power: 'E 8.8', pot: [15.6, 3.5],
    giftWins: ['wLiving', 'wLivingE'], ajar: ['dWork', 'dKitchen', 'dWorkKit', 'dMaster', 'dBathM'],
    cams: 'camClocks 12.85,14.65,2.5 arc=0.7 r=7 T=8.5; camFoyer 17.85,9.75,3.5 arc=0.65 r=5.6 T=8 ph=4',
    beds: {
      bench: { x: 10.2, z: 5.6, a: 2, y: 0.46, fwd: 0.06, use: 'pocket', glow: 'loupe', pose: 'repair', stroll: ['clocks', 'kitchen', 'living'], out: { x: 10.9, z: 6 } },
      master: { x: 21.9, z: 5.3, a: 0, y: 0.62, out: { x: 20.45, z: 5.6 }, lie: true, yawn: ['bath', 'kitchen'] },
      roam: { x: 20, z: 13.6, a: 0, walk: true, out: { x: 20, z: 13.6 } },
    },
    folk: [{ kind: 'clocker', at: 'bench', nap: [65, 90], naps: [70, 95] }, { kind: 'burly', at: 'master', nap: [170, 240], naps: [160, 220] }, { kind: 'dreamer', at: 'roam' }],
    route: '20,13.6; 26.6,13.8; 26.4,10.2; 20.6,10.4; 16.2,11; 15.4,8.6; 14.2,10.8',
    spots: 'clocks 8.6,10.7,2; kitchen 16.2,5.7,2; living 22.5,10.1,2; foyer 15.6,11,0; bath 25.4,5,3',
    big: `pocket 9.7,4.7,0.9 $1500 t0.6; cuckoo 11.9,4.26,1.3 $950 s2 t1.1; cuckoo 12.45,9.66,1.3 $950 s2 t1.1; pocket 8.5,11.95,0.98 $1200 t0.6; watch 9,11.95,0.98 $900 t0.5; watch 9.5,11.95,0.98 $820 t0.5; pocket 5.87,13.3,0.98,1 $1100 t0.6; gold 5.87,14,0.98,1 $1400 s2 t0.8
      painting 24.95,8.86,1.3 $1500 s2 t1.2; globe 27.75,13.2,0.9,3 $620 s2 t0.7; coffee 15.8,4.5,0.92 $420 s2 t0.9; toolbox 11.7,4.5,0.9 $460 s2 t0.7; bell 5.8,8.2,0.85,1 $700 t0.5; painting 14.4,9.66,1.3 $1100 s2 t1.2`,
    jewel: '18.45,6.2,0.9,1; 20.65,4.62,0.55,0',
    small: 'watch 640; silver 520; wallet 380; cup 460; tablet 620; perfume 380; camera 560; pig 360; phones 420',
    places: '15.6,6.9,0.76,0; 16.3,7.1,0.76,0; 13.4,5.6,0.85,1; 13.4,6.6,0.85,1; 13.4,14,0.78,1; 22.2,11.1,0.4,0; 22.9,11.1,0.4,0; 23.98,12.2,0.52,0; 27.75,14,0.9,3; 18.45,7,0.9,1; 5.8,7.4,0.85,1; 24.28,4.95,0.85,1; 16.6,4.5,0.92,0',
  });
  (root.HOUSES = root.HOUSES || {}).clocker = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
